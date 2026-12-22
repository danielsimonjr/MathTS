/**
 * Response surface and mixture experimental designs (MATLAB & Mathcad DOE parity).
 *
 * Implements:
 * - {@link bbdesign}, {@link boxbehnken} (Box-Behnken designs)
 * - {@link ccdesign}, {@link boxwilson} (Central Composite / Box-Wilson designs)
 * - {@link responseSurfaceDOE} (unified RSM builder)
 * - {@link mixtureDOE} (simplex-lattice, simplex-centroid, axial, and extreme-vertices mixture designs)
 */
import {
  assertDoeFiniteNumber,
  assertDoeNonNegativeInt,
  assertDoePositiveInt,
  makeInternalRng,
  type DoeSeed,
} from './helpers.js';
import { ff2n, fracfact, fracfactgen } from './factorial-designs.js';

/** Options for {@link bbdesign}. */
export interface BbDesignOptions {
  /** Number of center points `(0, ..., 0)` (defaults to standard Box-Behnken counts). */
  center?: number;
}

/** Standard Box-Behnken default center-point counts matching MATLAB `bbdesign`. */
function defaultBbCenter(n: number): number {
  if (n === 3) return 3;
  if (n === 4) return 3;
  if (n === 5) return 6;
  if (n === 6) return 6;
  if (n === 7) return 6;
  return Math.max(3, Math.ceil(n / 2));
}

/**
 * Generate a Box-Behnken response surface design for `numFactors >= 3` factors with levels
 * in `{-1, 0, +1}` (MATLAB `bbdesign`).
 *
 * Standard row counts with default center points:
 * - `n = 3`: 12 edge points + 3 center points = **15 rows**
 * - `n = 4`: 24 edge points + 3 center points = **27 rows**
 * - `n = 5`: 40 edge points + 6 center points = **46 rows**
 * - `n = 6`: 48 edge points (6 blocks of 3) + 6 center points = **54 rows**
 * - `n = 7`: 56 edge points (STS(7) Fano blocks) + 6 center points = **62 rows**
 *
 * @param numFactors - Number of factors (`>= 3`)
 * @param opts - Optional `{ center }` center-point count
 * @returns Box-Behnken design matrix (`N x numFactors`) in `{-1, 0, +1}`
 */
export function bbdesign(numFactors: number, opts?: BbDesignOptions): number[][] {
  const n = assertDoePositiveInt('bbdesign', 'numFactors', numFactors, 20);
  if (n < 3) {
    throw new RangeError('bbdesign: numFactors must be at least 3');
  }
  const nc =
    opts?.center === undefined
      ? defaultBbCenter(n)
      : assertDoeNonNegativeInt('bbdesign', 'center', opts.center);

  // Select BIBD / PBIBD factor blocks matching Box & Behnken (1960) and MATLAB bbdesign.
  let blocks: number[][];
  if (n === 6) {
    // Box & Behnken (1960) PBIBD: 6 triplets x 2^3 = 48 edge points.
    blocks = [
      [0, 1, 3],
      [1, 2, 4],
      [2, 3, 5],
      [0, 3, 4],
      [1, 4, 5],
      [0, 2, 5],
    ];
  } else if (n === 7) {
    // Steiner triple system STS(7) (Fano plane): 7 triplets x 2^3 = 56 edge points.
    blocks = [
      [0, 1, 3],
      [1, 2, 4],
      [2, 3, 5],
      [3, 4, 6],
      [4, 5, 0],
      [5, 6, 1],
      [6, 0, 2],
    ];
  } else {
    // All C(n, 2) factor pairs x 2^2 = 4 edge points per pair.
    blocks = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) blocks.push([i, j]);
    }
  }

  const out: number[][] = [];
  for (const active of blocks) {
    const sub = ff2n(active.length, { coded: true });
    for (const sRow of sub) {
      const row = new Array<number>(n).fill(0);
      for (let t = 0; t < active.length; t++) row[active[t]] = sRow[t];
      out.push(row);
    }
  }

  for (let c = 0; c < nc; c++) {
    out.push(new Array<number>(n).fill(0));
  }

  return out;
}

/** Options for {@link boxbehnken}. */
export interface BoxBehnkenOptions extends BbDesignOptions {
  /** Number of replicates (default `1`). */
  replicates?: number;
  /** Optional `[low, high]` bounds per factor to map `[-1, 1]` into natural units. */
  bounds?: readonly [number, number][];
  /** Randomize run order (default `false`). */
  randomize?: boolean;
  /** Seed for deterministic randomization. */
  seed?: DoeSeed;
}

/**
 * Generate a Box-Behnken response surface design with optional natural bounds, replicates,
 * and randomization (Mathcad `boxbehnken`).
 *
 * When called as `boxbehnken(n)`, produces the exact same coded design as {@link bbdesign}.
 *
 * @param numFactors - Number of factors (`>= 3`)
 * @param opts - Optional `{ center, replicates, bounds, randomize, seed }`
 * @returns Box-Behnken design matrix
 */
export function boxbehnken(numFactors: number, opts?: BoxBehnkenOptions): number[][] {
  const base = bbdesign(numFactors, { center: opts?.center });
  return postProcessRsm('boxbehnken', base, opts);
}

/** Central Composite Design geometry type. */
export type CcdType = 'circumscribed' | 'inscribed' | 'faced';

/** Options for {@link ccdesign}. */
export interface CcDesignOptions {
  /**
   * CCD geometry (default `'circumscribed'`):
   * - `'circumscribed'` (CCC): factorial at `±1`, axial at `±alpha`
   * - `'inscribed'` (CCI): scaled by `1 / alpha` so all points stay inside `[-1, 1]^n`
   * - `'faced'` (CCF): factorial at `±1`, axial at `±1` (`alpha = 1`)
   */
  type?: CcdType;
  /**
   * Axial star distance: `'rotatable'` (default: `n_f^(1/4)`), `'orthogonal'`, `'faced'` (`1`),
   * or an explicit positive number.
   */
  alpha?: 'rotatable' | 'orthogonal' | 'faced' | number;
  /**
   * Number of center points: explicit non-negative integer, or `'uniform'` (default, matching
   * MATLAB uniform-precision counts) or `'orthogonal'`.
   */
  center?: number | 'uniform' | 'orthogonal';
  /**
   * Optional fraction exponent `p` for the factorial block (`2^(n - p)` runs, default `0` for
   * full `2^n` when `n <= 4`, or `0` unless specified).
   */
  fraction?: number;
}

function defaultCcdCenter(n: number, nFact: number): number {
  if (n === 2) return 5;
  if (n === 3) return 6;
  if (n === 4) return 7;
  if (n === 5) return nFact <= 16 ? 6 : 10;
  return 8;
}

/**
 * Generate a Central Composite Design (CCD) for `numFactors >= 2` factors (MATLAB `ccdesign`).
 *
 * Combines a 2-level factorial (cube) block, `2 * numFactors` axial (star) points at `±alpha`,
 * and `center` center points at the origin.
 *
 * @param numFactors - Number of factors (`>= 2`)
 * @param opts - Optional `{ type, alpha, center, fraction }`
 * @returns CCD matrix of shape `(n_f + 2*numFactors + nc) x numFactors`
 */
export function ccdesign(numFactors: number, opts?: CcDesignOptions): number[][] {
  const n = assertDoePositiveInt('ccdesign', 'numFactors', numFactors, 15);
  if (n < 2) {
    throw new RangeError('ccdesign: numFactors must be at least 2');
  }

  const type: CcdType = opts?.type ?? 'circumscribed';
  if (type !== 'circumscribed' && type !== 'inscribed' && type !== 'faced') {
    throw new TypeError("ccdesign: type must be 'circumscribed', 'inscribed', or 'faced'");
  }

  const fracP =
    opts?.fraction === undefined
      ? 0
      : assertDoeNonNegativeInt('ccdesign', 'fraction', opts.fraction, n - 2);

  const factorial =
    fracP === 0
      ? ff2n(n, { coded: true })
      : fracfact(fracfactgen(n, n - fracP, n - fracP >= 4 ? 5 : 3));
  const nFact = factorial.length;

  let nc: number;
  if (typeof opts?.center === 'number') {
    nc = assertDoeNonNegativeInt('ccdesign', 'center', opts.center);
  } else if (opts?.center === 'orthogonal') {
    nc = Math.max(2, Math.ceil(n / 2) + 2);
  } else {
    nc = defaultCcdCenter(n, nFact);
  }

  let alpha: number;
  if (type === 'faced' || opts?.alpha === 'faced') {
    alpha = 1;
  } else if (typeof opts?.alpha === 'number') {
    alpha = assertDoeFiniteNumber('ccdesign', 'alpha', opts.alpha);
    if (alpha <= 0) throw new RangeError('ccdesign: alpha must be positive');
  } else if (opts?.alpha === 'orthogonal') {
    const N = nFact + 2 * n + nc;
    alpha = Math.sqrt(0.5 * (Math.sqrt(nFact * N) - nFact));
  } else {
    // Rotatable CCD default: alpha = n_f^(1/4).
    alpha = Math.pow(nFact, 0.25);
  }

  const out: number[][] = [];

  if (type === 'inscribed') {
    const invAlpha = 1 / alpha;
    for (const row of factorial) {
      out.push(row.map((v) => v * invAlpha));
    }
    for (let j = 0; j < n; j++) {
      const minus = new Array<number>(n).fill(0);
      minus[j] = -1;
      const plus = new Array<number>(n).fill(0);
      plus[j] = 1;
      out.push(minus, plus);
    }
  } else {
    for (const row of factorial) out.push(row.slice());
    for (let j = 0; j < n; j++) {
      const minus = new Array<number>(n).fill(0);
      minus[j] = -alpha;
      const plus = new Array<number>(n).fill(0);
      plus[j] = alpha;
      out.push(minus, plus);
    }
  }

  for (let c = 0; c < nc; c++) {
    out.push(new Array<number>(n).fill(0));
  }

  return out;
}

/** Options for {@link boxwilson}. */
export interface BoxWilsonOptions extends CcDesignOptions {
  /** Number of replicates (default `1`). */
  replicates?: number;
  /** Optional `[low, high]` bounds per factor to decode `[-1, 1]` into natural units. */
  bounds?: readonly [number, number][];
  /** Randomize run order (default `false`). */
  randomize?: boolean;
  /** Seed for deterministic randomization. */
  seed?: DoeSeed;
}

/**
 * Generate a Box-Wilson Central Composite Design with optional natural bounds, replicates,
 * and randomization (Mathcad `boxwilson`).
 *
 * @param numFactors - Number of factors (`>= 2`)
 * @param opts - Optional CCD and post-processing options
 * @returns Central Composite Design matrix
 */
export function boxwilson(numFactors: number, opts?: BoxWilsonOptions): number[][] {
  const base = ccdesign(numFactors, opts);
  return postProcessRsm('boxwilson', base, opts);
}

function postProcessRsm(
  fn: string,
  base: number[][],
  opts?: {
    replicates?: number;
    bounds?: readonly [number, number][];
    randomize?: boolean;
    seed?: DoeSeed;
  }
): number[][] {
  const k = base[0].length;
  const reps =
    opts?.replicates === undefined ? 1 : assertDoePositiveInt(fn, 'replicates', opts.replicates);

  let bounds: Array<[number, number]> | null = null;
  if (opts?.bounds !== undefined) {
    if (!Array.isArray(opts.bounds) || opts.bounds.length !== k) {
      throw new RangeError(`${fn}: bounds must have length ${k}`);
    }
    bounds = opts.bounds.map((pair, j) => {
      if (
        !Array.isArray(pair) ||
        pair.length !== 2 ||
        typeof pair[0] !== 'number' ||
        typeof pair[1] !== 'number' ||
        !Number.isFinite(pair[0]) ||
        !Number.isFinite(pair[1])
      ) {
        throw new RangeError(`${fn}: bounds[${j}] must be a [low, high] pair of finite numbers`);
      }
      return [pair[0], pair[1]];
    });
  }

  const out: number[][] = [];
  for (let rep = 0; rep < reps; rep++) {
    for (const row of base) {
      if (bounds !== null) {
        out.push(
          row.map((v, j) => {
            const [lo, hi] = bounds![j];
            return 0.5 * (lo + hi) + 0.5 * (hi - lo) * v;
          })
        );
      } else {
        out.push(row.slice());
      }
    }
  }

  if (opts?.randomize) {
    const rng = makeInternalRng(fn, opts.seed);
    for (let i = out.length - 1; i > 0; i--) {
      const j = rng.nextInt(i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
  }
  return out;
}

/** Response surface method selector for {@link responseSurfaceDOE}. */
export type ResponseSurfaceMethod = 'ccd' | 'boxbehnken';

/** Options for {@link responseSurfaceDOE}. */
export interface ResponseSurfaceDOEOptions extends BoxWilsonOptions {
  /** Design family: `'ccd'` (default) or `'boxbehnken'`. */
  method?: ResponseSurfaceMethod;
  /** Factor display names (defaults to `['X1', 'X2', ...]`). */
  factorNames?: readonly string[];
}

/** Result returned by {@link responseSurfaceDOE}. */
export interface ResponseSurfaceDOEResult {
  /** Design matrix in natural units (or coded units when `bounds` is omitted). */
  design: number[][];
  /** Coded design matrix. */
  codedDesign: number[][];
  /** Response surface method used (`'ccd'` or `'boxbehnken'`). */
  method: ResponseSurfaceMethod;
  /** Axial star distance `alpha` (for CCD; `1` for Box-Behnken). */
  alpha: number;
  /** Factor display names. */
  factorNames: string[];
  /** Total number of runs. */
  numRuns: number;
  /** Number of factors. */
  numFactors: number;
}

/**
 * Construct a structured Response Surface Methodology (RSM) experimental design object
 * supporting Central Composite (`'ccd'`) and Box-Behnken (`'boxbehnken'`) designs
 * (MATLAB `responseSurfaceDOE`).
 *
 * @param numFactors - Number of factors (`>= 2` for CCD, `>= 3` for Box-Behnken)
 * @param opts - RSM method, geometry, bounds, replicates, and randomization options
 * @returns Structured RSM DOE object
 */
export function responseSurfaceDOE(
  numFactors: number,
  opts?: ResponseSurfaceDOEOptions
): ResponseSurfaceDOEResult {
  const method: ResponseSurfaceMethod = opts?.method ?? 'ccd';
  if (method !== 'ccd' && method !== 'boxbehnken') {
    throw new TypeError("responseSurfaceDOE: method must be 'ccd' or 'boxbehnken'");
  }
  const baseCoded =
    method === 'boxbehnken'
      ? bbdesign(numFactors, { center: typeof opts?.center === 'number' ? opts.center : undefined })
      : ccdesign(numFactors, opts);
  const k = baseCoded[0].length;

  const factorNames =
    opts?.factorNames !== undefined
      ? [...opts.factorNames]
      : Array.from({ length: k }, (_, j) => `X${j + 1}`);
  if (factorNames.length !== k) {
    throw new RangeError(
      `responseSurfaceDOE: factorNames length (${factorNames.length}) must equal ${k}`
    );
  }

  // Infer effective alpha from max coordinate magnitude in coded design.
  let maxAbs = 0;
  for (const row of baseCoded) {
    for (const v of row) {
      const av = Math.abs(v);
      if (av > maxAbs) maxAbs = av;
    }
  }

  const reps =
    opts?.replicates === undefined
      ? 1
      : assertDoePositiveInt('responseSurfaceDOE', 'replicates', opts.replicates);

  const codedDesign: number[][] = [];
  for (let rep = 0; rep < reps; rep++) {
    for (const row of baseCoded) codedDesign.push(row.slice());
  }

  let design: number[][];
  if (opts?.bounds !== undefined) {
    if (!Array.isArray(opts.bounds) || opts.bounds.length !== k) {
      throw new RangeError(`responseSurfaceDOE: bounds must have length ${k}`);
    }
    const bounds = opts.bounds.map((pair, j) => {
      if (
        !Array.isArray(pair) ||
        pair.length !== 2 ||
        typeof pair[0] !== 'number' ||
        typeof pair[1] !== 'number' ||
        !Number.isFinite(pair[0]) ||
        !Number.isFinite(pair[1])
      ) {
        throw new RangeError(`responseSurfaceDOE: bounds[${j}] must be a [low, high] finite pair`);
      }
      return pair;
    });
    design = codedDesign.map((row) =>
      row.map(
        (v, j) => 0.5 * (bounds[j][0] + bounds[j][1]) + 0.5 * (bounds[j][1] - bounds[j][0]) * v
      )
    );
  } else {
    design = codedDesign.map((row) => row.slice());
  }

  if (opts?.randomize) {
    const rng = makeInternalRng('responseSurfaceDOE', opts.seed);
    for (let i = design.length - 1; i > 0; i--) {
      const j = rng.nextInt(i + 1);
      [design[i], design[j]] = [design[j], design[i]];
      [codedDesign[i], codedDesign[j]] = [codedDesign[j], codedDesign[i]];
    }
  }

  return {
    design,
    codedDesign,
    method,
    alpha: maxAbs,
    factorNames,
    numRuns: design.length,
    numFactors: k,
  };
}

// =============================================================================
// Mixture DOE (simplex-lattice, simplex-centroid, axial, extreme-vertices)
// =============================================================================

/** Mixture design family for {@link mixtureDOE}. */
export type MixtureDOEType = 'simplex-lattice' | 'simplex-centroid' | 'axial' | 'extreme-vertices';

/** Options for {@link mixtureDOE}. */
export interface MixtureDOEOptions {
  /**
   * Mixture design type (default `'simplex-lattice'`):
   * - `'simplex-lattice'`: `{q, m}` lattice with coordinates in `{0, 1/m, ..., 1}` summing to `1`
   * - `'simplex-centroid'`: all `2^q - 1` non-empty subset centroids
   * - `'axial'`: simplex-centroid augmented with axial check-blends `((q + 1)/(2q), 1/(2q), ...)`
   * - `'extreme-vertices'`: McLean-Anderson vertices + overall centroid for constrained bounds
   */
  type?: MixtureDOEType;
  /** Lattice degree `m` for `'simplex-lattice'` (default `2`). */
  degree?: number;
  /** Lower component proportion bounds `l_i >= 0` (length `q`, for `'extreme-vertices'` or scaling). */
  lowerBounds?: readonly number[];
  /** Upper component proportion bounds `u_i <= 1` (length `q`, for `'extreme-vertices'`). */
  upperBounds?: readonly number[];
  /** Include axial check blends on `'simplex-lattice'` or `'simplex-centroid'` (default `false`). */
  augmentAxial?: boolean;
  /** Component display names (defaults to `['X1', 'X2', ...]`). */
  componentNames?: readonly string[];
  /** Number of replicates (default `1`). */
  replicates?: number;
  /** Randomize run order (default `false`). */
  randomize?: boolean;
  /** Seed for deterministic randomization. */
  seed?: DoeSeed;
}

/** Result returned by {@link mixtureDOE}. */
export interface MixtureDOEResult {
  /** Mixture design matrix (`numRuns x numComponents`); every row satisfies `x_i >= 0` and `sum(x) = 1`. */
  design: number[][];
  /** Mixture design type used. */
  type: MixtureDOEType;
  /** Number of mixture components `q`. */
  numComponents: number;
  /** Total number of design points. */
  numRuns: number;
  /** Component display names. */
  componentNames: string[];
  /** Lattice degree `m` (when `type === 'simplex-lattice'`). */
  degree?: number;
}

/**
 * Generate a mixture experimental design on the unit simplex (`x_i >= 0`, `sum_i x_i = 1`)
 * or a constrained sub-simplex `l_i <= x_i <= u_i` (MATLAB `mixtureDOE`).
 *
 * @param numComponents - Number of mixture components `q >= 2`
 * @param opts - Mixture design type, degree, component bounds, names, replicates, and randomization
 * @returns Structured mixture DOE result
 */
export function mixtureDOE(numComponents: number, opts?: MixtureDOEOptions): MixtureDOEResult {
  const q = assertDoePositiveInt('mixtureDOE', 'numComponents', numComponents, 12);
  if (q < 2) {
    throw new RangeError('mixtureDOE: numComponents must be at least 2');
  }
  const type: MixtureDOEType = opts?.type ?? 'simplex-lattice';
  if (
    type !== 'simplex-lattice' &&
    type !== 'simplex-centroid' &&
    type !== 'axial' &&
    type !== 'extreme-vertices'
  ) {
    throw new TypeError(
      "mixtureDOE: type must be 'simplex-lattice', 'simplex-centroid', 'axial', or 'extreme-vertices'"
    );
  }

  const componentNames =
    opts?.componentNames !== undefined
      ? [...opts.componentNames]
      : Array.from({ length: q }, (_, i) => `X${i + 1}`);
  if (componentNames.length !== q) {
    throw new RangeError(
      `mixtureDOE: componentNames length (${componentNames.length}) must equal ${q}`
    );
  }

  let points: number[][] = [];
  let degree: number | undefined;

  if (type === 'simplex-lattice') {
    degree =
      opts?.degree === undefined
        ? 2
        : assertDoePositiveInt('mixtureDOE', 'degree', opts.degree, 20);
    const current = new Array<number>(q).fill(0);
    const recurse = (idx: number, remaining: number): void => {
      if (idx === q - 1) {
        current[idx] = remaining / degree!;
        points.push(current.slice());
        return;
      }
      for (let v = remaining; v >= 0; v--) {
        current[idx] = v / degree!;
        recurse(idx + 1, remaining - v);
      }
    };
    recurse(0, degree);
  } else if (type === 'simplex-centroid' || type === 'axial') {
    // All 2^q - 1 non-empty subsets sorted by subset cardinality 1..q.
    for (let card = 1; card <= q; card++) {
      const comb: number[] = [];
      const gen = (start: number): void => {
        if (comb.length === card) {
          const row = new Array<number>(q).fill(0);
          const w = 1 / card;
          for (const idx of comb) row[idx] = w;
          points.push(row);
          return;
        }
        for (let i = start; i <= q - (card - comb.length); i++) {
          comb.push(i);
          gen(i + 1);
          comb.pop();
        }
      };
      gen(0);
    }
    if (type === 'axial') {
      appendAxialCheckBlends(points, q);
    }
  } else {
    // McLean-Anderson extreme-vertices design for l_i <= x_i <= u_i, sum x_i = 1.
    const lower =
      opts?.lowerBounds !== undefined ? [...opts.lowerBounds] : new Array<number>(q).fill(0);
    const upper =
      opts?.upperBounds !== undefined ? [...opts.upperBounds] : new Array<number>(q).fill(1);
    if (lower.length !== q || upper.length !== q) {
      throw new RangeError(`mixtureDOE: lowerBounds and upperBounds must have length ${q}`);
    }
    let sumL = 0;
    let sumU = 0;
    for (let i = 0; i < q; i++) {
      assertDoeFiniteNumber('mixtureDOE', `lowerBounds[${i}]`, lower[i]);
      assertDoeFiniteNumber('mixtureDOE', `upperBounds[${i}]`, upper[i]);
      if (lower[i] < 0 || upper[i] > 1 || lower[i] > upper[i]) {
        throw new RangeError(
          `mixtureDOE: bounds for component ${i} must satisfy 0 <= lower <= upper <= 1`
        );
      }
      sumL += lower[i];
      sumU += upper[i];
    }
    if (sumL > 1 + 1e-12 || sumU < 1 - 1e-12) {
      throw new RangeError(
        'mixtureDOE: infeasible mixture constraints (sum(lower) <= 1 <= sum(upper))'
      );
    }
    points = mcleanAndersonVertices(lower, upper);
  }

  if (opts?.augmentAxial && type !== 'axial') {
    appendAxialCheckBlends(points, q);
  }

  // Apply lower-bound pseudocomponent L-simplex transform if lowerBounds provided for non-extreme-vertices.
  if (type !== 'extreme-vertices' && opts?.lowerBounds !== undefined) {
    const lower = opts.lowerBounds;
    if (lower.length !== q) {
      throw new RangeError(`mixtureDOE: lowerBounds must have length ${q}`);
    }
    let sumL = 0;
    for (let i = 0; i < q; i++) {
      assertDoeFiniteNumber('mixtureDOE', `lowerBounds[${i}]`, lower[i]);
      if (lower[i] < 0) throw new RangeError(`mixtureDOE: lowerBounds[${i}] must be >= 0`);
      sumL += lower[i];
    }
    if (sumL >= 1) {
      throw new RangeError('mixtureDOE: sum(lowerBounds) must be < 1 for L-simplex scaling');
    }
    const rem = 1 - sumL;
    points = points.map((row) => row.map((v, j) => lower[j] + rem * v));
  }

  const reps =
    opts?.replicates === undefined
      ? 1
      : assertDoePositiveInt('mixtureDOE', 'replicates', opts.replicates);
  const design: number[][] = [];
  for (let rep = 0; rep < reps; rep++) {
    for (const row of points) design.push(row.slice());
  }

  if (opts?.randomize) {
    const rng = makeInternalRng('mixtureDOE', opts.seed);
    for (let i = design.length - 1; i > 0; i--) {
      const j = rng.nextInt(i + 1);
      [design[i], design[j]] = [design[j], design[i]];
    }
  }

  return {
    design,
    type,
    numComponents: q,
    numRuns: design.length,
    componentNames,
    ...(degree !== undefined ? { degree } : {}),
  };
}

function appendAxialCheckBlends(points: number[][], q: number): void {
  const low = 1 / (2 * q);
  const high = (q + 1) / (2 * q);
  for (let i = 0; i < q; i++) {
    const row = new Array<number>(q).fill(low);
    row[i] = high;
    points.push(row);
  }
}

/** McLean & Anderson (1966) algorithm for extreme vertices of a constrained mixture simplex. */
function mcleanAndersonVertices(lower: readonly number[], upper: readonly number[]): number[][] {
  const q = lower.length;
  const tol = 1e-12;
  const seen = new Set<string>();
  const vertices: number[][] = [];

  const addVertex = (v: number[]): void => {
    const key = v.map((x) => Math.round(x * 1e10)).join(',');
    if (!seen.has(key)) {
      seen.add(key);
      vertices.push(v);
    }
  };

  // For each free component `freeIdx`, enumerate all 2^(q-1) boundary combinations of the other q-1 components.
  const nComb = 1 << (q - 1);
  for (let freeIdx = 0; freeIdx < q; freeIdx++) {
    for (let mask = 0; mask < nComb; mask++) {
      const x = new Array<number>(q);
      let sumOther = 0;
      let bit = 0;
      for (let j = 0; j < q; j++) {
        if (j === freeIdx) continue;
        const val = (mask & (1 << bit)) !== 0 ? upper[j] : lower[j];
        x[j] = val;
        sumOther += val;
        bit++;
      }
      const xFree = 1 - sumOther;
      if (xFree >= lower[freeIdx] - tol && xFree <= upper[freeIdx] + tol) {
        x[freeIdx] = Math.min(upper[freeIdx], Math.max(lower[freeIdx], xFree));
        addVertex(x);
      }
    }
  }

  if (vertices.length === 0) {
    throw new RangeError('mixtureDOE: no feasible extreme vertices for the given bounds');
  }

  // Append overall centroid of the extreme vertices if > 1 vertex.
  if (vertices.length > 1) {
    const centroid = new Array<number>(q).fill(0);
    for (const v of vertices) {
      for (let j = 0; j < q; j++) centroid[j] += v[j] / vertices.length;
    }
    addVertex(centroid);
  }
  return vertices;
}
