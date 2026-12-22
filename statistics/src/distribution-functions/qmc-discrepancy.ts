/**
 * Quasi-Monte Carlo discrepancy measures, domain scaling, and point-set optimization.
 *
 * Implements the free functions from `scipy.stats.qmc` (SciPy 1.18.1):
 * - {@link discrepancy} (`'CD'`, `'WD'`, `'MD'`, `'L2-star'`, plus `iterative` mode)
 * - {@link updateDiscrepancy} (incremental centered discrepancy update)
 * - {@link geometricDiscrepancy} (`'mindist'` and `'mst'` across standard or custom metrics)
 * - {@link scale} (affine map between `[0, 1]^d` and `[lBounds, uBounds]`)
 *
 * Plus internal optimization helpers (`optimizeRandomCD` and `optimizeLloyd`) shared
 * by the QMC engines in `./qmc.js`.
 */

import type { SeededRng } from '@danielsimonjr/mathts-core';

/** Discrepancy measure name matching `scipy.stats.qmc.discrepancy`. */
export type DiscrepancyMethod = 'CD' | 'WD' | 'MD' | 'L2-star';

/** Options for {@link discrepancy}. */
export interface DiscrepancyOptions {
  /**
   * When `true`, compute the discrepancy as if the sample had `n + 1` points,
   * preparing the result for incremental evaluation via {@link updateDiscrepancy}.
   * Defaults to `false`.
   */
  iterative?: boolean;
  /**
   * Discrepancy formula:
   * - `'CD'`: Centered discrepancy (squared, Zhou et al. 2013 Eq. 9; default)
   * - `'WD'`: Wrap-around discrepancy (squared, Zhou et al. 2013 Eq. 10)
   * - `'MD'`: Mixture discrepancy (squared, Zhou et al. 2013 Eq. 18)
   * - `'L2-star'`: L2-star discrepancy (unsquared root, Warnock 1972 Eq. 10)
   */
  method?: DiscrepancyMethod;
  /**
   * Worker count accepted for SciPy API compatibility (must be a positive integer or `-1`).
   * Defaults to `1`.
   */
  workers?: number;
}

/** Geometric discrepancy criterion matching `scipy.stats.qmc.geometric_discrepancy`. */
export type GeometricDiscrepancyMethod = 'mindist' | 'mst';

/**
 * Distance metric for {@link geometricDiscrepancy}: a built-in metric name or a
 * custom pairwise distance function `(u, v) => number`.
 */
export type GeometricDiscrepancyMetric =
  | 'euclidean'
  | 'cityblock'
  | 'chebyshev'
  | 'sqeuclidean'
  | ((u: readonly number[], v: readonly number[]) => number);

/** Options for {@link geometricDiscrepancy}. */
export interface GeometricDiscrepancyOptions {
  /** Geometric criterion: `'mindist'` (default) or `'mst'` (mean MST edge length). */
  method?: GeometricDiscrepancyMethod;
  /** Pairwise distance metric (default `'euclidean'`). */
  metric?: GeometricDiscrepancyMetric;
}

/** Options for {@link scale}. */
export interface ScaleOptions {
  /**
   * When `true`, map samples from `[lBounds, uBounds]` back to `[0, 1]^d`.
   * Defaults to `false`.
   */
  reverse?: boolean;
}

/**
 * Validate that `sample` is a non-empty rectangular 2-D array of finite numbers.
 *
 * @internal
 */
export function validateMatrix2D(
  sample: readonly (readonly number[])[],
  fn: string
): { n: number; d: number } {
  if (!Array.isArray(sample)) {
    throw new TypeError(`${fn}: sample must be a 2-D array of finite numbers`);
  }
  const n = sample.length;
  if (n === 0) {
    throw new RangeError(`${fn}: sample must be non-empty`);
  }
  const firstRow = sample[0];
  if (!Array.isArray(firstRow)) {
    throw new TypeError(`${fn}: sample must be a 2-D array of finite numbers`);
  }
  const d = firstRow.length;
  if (d === 0) {
    throw new RangeError(`${fn}: sample rows must have at least 1 dimension`);
  }
  for (let i = 0; i < n; i++) {
    const row = sample[i];
    if (!Array.isArray(row)) {
      throw new TypeError(`${fn}: sample row ${i} must be an array of numbers`);
    }
    if (row.length !== d) {
      throw new RangeError(
        `${fn}: sample must be rectangular (row ${i} has length ${row.length}, expected ${d})`
      );
    }
    for (let j = 0; j < d; j++) {
      const v = row[j];
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: sample[${i}][${j}] must be a number`);
      }
      if (!Number.isFinite(v)) {
        throw new RangeError(`${fn}: sample[${i}][${j}] must be finite (got ${v})`);
      }
    }
  }
  return { n, d };
}

/**
 * Validate that `sample` is a non-empty 2-D finite array with all coordinates in `[0, 1]`.
 *
 * @internal
 */
export function validateUnitHypercubeSample(
  sample: readonly (readonly number[])[],
  fn: string
): { n: number; d: number } {
  const { n, d } = validateMatrix2D(sample, fn);
  for (let i = 0; i < n; i++) {
    const row = sample[i];
    for (let j = 0; j < d; j++) {
      const v = row[j];
      if (v < 0 || v > 1) {
        throw new RangeError(
          `${fn}: sample is not in the unit hypercube [0, 1] (sample[${i}][${j}] = ${v})`
        );
      }
    }
  }
  return { n, d };
}

/**
 * Broadcast scalar or length-`d` bounds and verify every `lower[j] < upper[j]`.
 *
 * @internal
 */
export function validateBounds(
  lBounds: number | readonly number[],
  uBounds: number | readonly number[],
  d: number,
  fn: string
): { lower: number[]; upper: number[] } {
  const expand = (b: number | readonly number[], label: string): number[] => {
    if (typeof b === 'number') {
      if (!Number.isFinite(b)) {
        throw new RangeError(`${fn}: ${label} must be finite (got ${b})`);
      }
      return new Array<number>(d).fill(b);
    }
    if (!Array.isArray(b)) {
      throw new TypeError(`${fn}: ${label} must be a number or an array of numbers`);
    }
    if (b.length === 1) {
      const v = b[0];
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: ${label}[0] must be a number`);
      }
      if (!Number.isFinite(v)) {
        throw new RangeError(`${fn}: ${label}[0] must be finite (got ${v})`);
      }
      return new Array<number>(d).fill(v);
    }
    if (b.length !== d) {
      throw new RangeError(
        `${fn}: ${label} length ${b.length} does not match sample dimension ${d}`
      );
    }
    const out = new Array<number>(d);
    for (let j = 0; j < d; j++) {
      const v = b[j];
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: ${label}[${j}] must be a number`);
      }
      if (!Number.isFinite(v)) {
        throw new RangeError(`${fn}: ${label}[${j}] must be finite (got ${v})`);
      }
      out[j] = v;
    }
    return out;
  };

  const lower = expand(lBounds, 'lBounds');
  const upper = expand(uBounds, 'uBounds');
  for (let j = 0; j < d; j++) {
    if (!(lower[j] < upper[j])) {
      throw new RangeError(
        `${fn}: bounds are not consistent at dimension ${j}: lBounds (${lower[j]}) must be strictly less than uBounds (${upper[j]})`
      );
    }
  }
  return { lower, upper };
}

function validateWorkersOption(workers: number | undefined, fn: string): void {
  if (workers === undefined) return;
  if (typeof workers !== 'number') {
    throw new TypeError(`${fn}: workers must be an integer`);
  }
  if (!Number.isInteger(workers) || (workers < 1 && workers !== -1)) {
    throw new RangeError(`${fn}: workers must be a positive integer or -1 (got ${workers})`);
  }
}

/**
 * Centered discrepancy (squared) — Zhou et al. (2013) Eq. 9.
 */
function centeredDiscrepancy(
  sample: readonly (readonly number[])[],
  n: number,
  d: number,
  iterative: boolean
): number {
  const nn = iterative ? n + 1 : n;
  const t1 = (13 / 12) ** d;
  let sum1 = 0;
  let sum2 = 0;

  for (let i = 0; i < n; i++) {
    const xi = sample[i];
    let p1 = 1;
    let pDiag = 1;
    for (let k = 0; k < d; k++) {
      const di = Math.abs(xi[k] - 0.5);
      p1 *= 1 + 0.5 * di - 0.5 * di * di;
      pDiag *= 1 + di;
    }
    sum1 += p1;
    sum2 += pDiag;

    for (let j = i + 1; j < n; j++) {
      const xj = sample[j];
      let pPair = 1;
      for (let k = 0; k < d; k++) {
        const di = Math.abs(xi[k] - 0.5);
        const dj = Math.abs(xj[k] - 0.5);
        const dij = Math.abs(xi[k] - xj[k]);
        pPair *= 1 + 0.5 * di + 0.5 * dj - 0.5 * dij;
      }
      sum2 += 2 * pPair;
    }
  }

  return t1 - (2 / nn) * sum1 + sum2 / (nn * nn);
}

/**
 * Wrap-around discrepancy (squared) — Zhou et al. (2013) Eq. 10.
 */
function wrapAroundDiscrepancy(
  sample: readonly (readonly number[])[],
  n: number,
  d: number,
  iterative: boolean
): number {
  const nn = iterative ? n + 1 : n;
  const t1 = -((4 / 3) ** d);
  let sum2 = n * 1.5 ** d;

  for (let i = 0; i < n; i++) {
    const xi = sample[i];
    for (let j = i + 1; j < n; j++) {
      const xj = sample[j];
      let pPair = 1;
      for (let k = 0; k < d; k++) {
        const dij = Math.abs(xi[k] - xj[k]);
        pPair *= 1.5 - dij * (1 - dij);
      }
      sum2 += 2 * pPair;
    }
  }

  return t1 + sum2 / (nn * nn);
}

/**
 * Mixture discrepancy (squared) — Zhou et al. (2013) Eq. 18.
 */
function mixtureDiscrepancy(
  sample: readonly (readonly number[])[],
  n: number,
  d: number,
  iterative: boolean
): number {
  const nn = iterative ? n + 1 : n;
  const t1 = (19 / 12) ** d;
  const fiveThirds = 5 / 3;
  const fifteenEighths = 15 / 8;
  let sum1 = 0;
  let sum2 = 0;

  for (let i = 0; i < n; i++) {
    const xi = sample[i];
    let p1 = 1;
    let pDiag = 1;
    for (let k = 0; k < d; k++) {
      const di = Math.abs(xi[k] - 0.5);
      p1 *= fiveThirds - 0.25 * di - 0.25 * di * di;
      pDiag *= fifteenEighths - 0.5 * di;
    }
    sum1 += p1;
    sum2 += pDiag;

    for (let j = i + 1; j < n; j++) {
      const xj = sample[j];
      let pPair = 1;
      for (let k = 0; k < d; k++) {
        const di = Math.abs(xi[k] - 0.5);
        const dj = Math.abs(xj[k] - 0.5);
        const dij = Math.abs(xi[k] - xj[k]);
        pPair *= fifteenEighths - 0.25 * di - 0.25 * dj - 0.75 * dij + 0.5 * dij * dij;
      }
      sum2 += 2 * pPair;
    }
  }

  return t1 - (2 / nn) * sum1 + sum2 / (nn * nn);
}

/**
 * L2-star discrepancy (unsquared square root) — Warnock (1972) Eq. 10.
 */
function l2StarDiscrepancy(
  sample: readonly (readonly number[])[],
  n: number,
  d: number,
  iterative: boolean
): number {
  const nn = iterative ? n + 1 : n;
  const t1 = 3 ** -d;
  let sum1 = 0;
  let sum2 = 0;

  for (let i = 0; i < n; i++) {
    const xi = sample[i];
    let p1 = 1;
    let pDiag = 1;
    for (let k = 0; k < d; k++) {
      const v = xi[k];
      p1 *= (1 - v * v) * 0.5;
      pDiag *= 1 - v;
    }
    sum1 += p1;
    sum2 += pDiag;

    for (let j = i + 1; j < n; j++) {
      const xj = sample[j];
      let pPair = 1;
      for (let k = 0; k < d; k++) {
        const m = xi[k] > xj[k] ? xi[k] : xj[k];
        pPair *= 1 - m;
      }
      sum2 += 2 * pPair;
    }
  }

  const sq = t1 - (2 / nn) * sum1 + sum2 / (nn * nn);
  return Math.sqrt(sq < 0 && sq > -1e-15 ? 0 : sq);
}

/**
 * Compute the discrepancy of a point set in the unit hypercube `[0, 1]^d`.
 *
 * Matches `scipy.stats.qmc.discrepancy` (SciPy 1.18.1):
 * - `'CD'`, `'WD'`, and `'MD'` return the squared discrepancy (Zhou et al. 2013, Eqs. 9, 10, 18).
 * - `'L2-star'` returns the unsquared L2-star discrepancy (Warnock 1972, Eq. 10).
 * - Lower values indicate better space-filling uniformity.
 *
 * @param sample - 2-D array of shape `(n, d)` with all coordinates in `[0, 1]`.
 * @param options - Discrepancy method (`'CD'` default), `iterative` flag, and optional `workers`.
 * @returns Discrepancy scalar.
 * @throws TypeError if `sample` is not a 2-D array of numbers or options have wrong types.
 * @throws RangeError if `sample` is empty, ragged, non-finite, outside `[0, 1]`, or `method` is unknown.
 *
 * @example
 * ```ts
 * import { discrepancy } from '@danielsimonjr/mathts-statistics';
 *
 * discrepancy([[0.25, 0.25], [0.75, 0.75]]); // ~0.0499
 * ```
 */
export function discrepancy(
  sample: readonly (readonly number[])[],
  options?: DiscrepancyOptions
): number {
  const { n, d } = validateUnitHypercubeSample(sample, 'discrepancy');
  const iterative = options?.iterative ?? false;
  if (typeof iterative !== 'boolean') {
    throw new TypeError('discrepancy: iterative must be a boolean');
  }
  const method: DiscrepancyMethod = options?.method ?? 'CD';
  validateWorkersOption(options?.workers, 'discrepancy');

  switch (method) {
    case 'CD':
      return centeredDiscrepancy(sample, n, d, iterative);
    case 'WD':
      return wrapAroundDiscrepancy(sample, n, d, iterative);
    case 'MD':
      return mixtureDiscrepancy(sample, n, d, iterative);
    case 'L2-star':
      return l2StarDiscrepancy(sample, n, d, iterative);
    default: {
      throw new RangeError(
        `discrepancy: invalid method ${JSON.stringify(method)}; expected 'CD', 'WD', 'MD', or 'L2-star'`
      );
    }
  }
}

/**
 * Incrementally update the centered discrepancy (`'CD'`) when appending one new point
 * `xNew` to `sample`, given `initialDisc = discrepancy(sample, { method: 'CD', iterative: true })`.
 *
 * Matches `scipy.stats.qmc.update_discrepancy` (SciPy 1.18.1) in O(n·d) time.
 *
 * @param xNew - 1-D point of length `d` in `[0, 1]^d`.
 * @param sample - Existing 2-D sample of shape `(n, d)` in `[0, 1]^d`.
 * @param initialDisc - Iterative centered discrepancy of `sample` (`discrepancy(sample, { iterative: true })`).
 * @returns Updated centered discrepancy of `[...sample, xNew]`.
 * @throws TypeError if arguments have wrong types.
 * @throws RangeError if shapes mismatch, values are non-finite, or points lie outside `[0, 1]`.
 *
 * @example
 * ```ts
 * import { discrepancy, updateDiscrepancy } from '@danielsimonjr/mathts-statistics';
 *
 * const pts = [[0.1, 0.2], [0.6, 0.8]];
 * const init = discrepancy(pts, { iterative: true });
 * updateDiscrepancy([0.4, 0.5], pts, init);
 * ```
 */
export function updateDiscrepancy(
  xNew: readonly number[],
  sample: readonly (readonly number[])[],
  initialDisc: number
): number {
  const { n, d } = validateUnitHypercubeSample(sample, 'updateDiscrepancy');
  if (!Array.isArray(xNew)) {
    throw new TypeError('updateDiscrepancy: xNew must be a 1-D array of numbers');
  }
  if (xNew.length !== d) {
    throw new RangeError(
      `updateDiscrepancy: xNew length ${xNew.length} must match sample dimension ${d}`
    );
  }
  for (let k = 0; k < d; k++) {
    const v = xNew[k];
    if (typeof v !== 'number') {
      throw new TypeError(`updateDiscrepancy: xNew[${k}] must be a number`);
    }
    if (!Number.isFinite(v)) {
      throw new RangeError(`updateDiscrepancy: xNew[${k}] must be finite (got ${v})`);
    }
    if (v < 0 || v > 1) {
      throw new RangeError(
        `updateDiscrepancy: xNew is not in the unit hypercube [0, 1] (xNew[${k}] = ${v})`
      );
    }
  }
  if (typeof initialDisc !== 'number') {
    throw new TypeError('updateDiscrepancy: initialDisc must be a number');
  }
  if (!Number.isFinite(initialDisc)) {
    throw new RangeError(`updateDiscrepancy: initialDisc must be finite (got ${initialDisc})`);
  }

  const nn = n + 1;
  let pSingle = 1;
  let pSelf = 1;
  for (let k = 0; k < d; k++) {
    const dn = Math.abs(xNew[k] - 0.5);
    pSingle *= 1 + 0.5 * dn - 0.5 * dn * dn;
    pSelf *= 1 + dn;
  }

  let cross = 0;
  for (let i = 0; i < n; i++) {
    const xi = sample[i];
    let p = 1;
    for (let k = 0; k < d; k++) {
      const dn = Math.abs(xNew[k] - 0.5);
      const di = Math.abs(xi[k] - 0.5);
      const diff = Math.abs(xNew[k] - xi[k]);
      p *= 1 + 0.5 * dn + 0.5 * di - 0.5 * diff;
    }
    cross += p;
  }

  return initialDisc - (2 / nn) * pSingle + (2 * cross + pSelf) / (nn * nn);
}

/**
 * Resolve a metric name or custom callback to a pairwise distance function.
 */
function resolveMetric(
  metric: GeometricDiscrepancyMetric,
  fn: string
): (u: readonly number[], v: readonly number[]) => number {
  if (typeof metric === 'function') {
    return (u, v) => {
      const dist = metric(u, v);
      if (typeof dist !== 'number' || !Number.isFinite(dist) || dist < 0) {
        throw new RangeError(`${fn}: custom metric must return a finite non-negative number`);
      }
      return dist;
    };
  }
  switch (metric) {
    case 'euclidean':
      return (u, v) => {
        let s = 0;
        for (let k = 0; k < u.length; k++) {
          const diff = u[k] - v[k];
          s += diff * diff;
        }
        return Math.sqrt(s);
      };
    case 'sqeuclidean':
      return (u, v) => {
        let s = 0;
        for (let k = 0; k < u.length; k++) {
          const diff = u[k] - v[k];
          s += diff * diff;
        }
        return s;
      };
    case 'cityblock':
      return (u, v) => {
        let s = 0;
        for (let k = 0; k < u.length; k++) {
          s += Math.abs(u[k] - v[k]);
        }
        return s;
      };
    case 'chebyshev':
      return (u, v) => {
        let m = 0;
        for (let k = 0; k < u.length; k++) {
          const diff = Math.abs(u[k] - v[k]);
          if (diff > m) m = diff;
        }
        return m;
      };
    default:
      throw new RangeError(
        `${fn}: invalid metric ${JSON.stringify(metric)}; expected 'euclidean', 'cityblock', 'chebyshev', 'sqeuclidean', or a function`
      );
  }
}

/**
 * Compute a geometric discrepancy measure of a sample in `[0, 1]^d`.
 *
 * Matches `scipy.stats.qmc.geometric_discrepancy` (SciPy 1.18.1):
 * - `'mindist'` (default): minimum non-zero pairwise distance between sample points.
 * - `'mst'`: mean edge length of the minimum spanning tree (Prim's algorithm over positive edges).
 * - Higher values correspond to greater spacing / uniformity (opposite sign convention to {@link discrepancy}).
 *
 * @param sample - 2-D array of shape `(n, d)` in `[0, 1]^d` with `n >= 2`.
 * @param options - Optional `{ method?: 'mindist' | 'mst', metric?: GeometricDiscrepancyMetric }`.
 * @returns Geometric discrepancy scalar.
 * @throws TypeError if `sample` or options have invalid types.
 * @throws RangeError if `n < 2`, `sample` is outside `[0, 1]^d`, all points are identical, or options are invalid.
 *
 * @example
 * ```ts
 * import { geometricDiscrepancy } from '@danielsimonjr/mathts-statistics';
 *
 * geometricDiscrepancy([[0.1, 0.2], [0.5, 0.8], [0.9, 0.3]], { method: 'mindist' });
 * ```
 */
export function geometricDiscrepancy(
  sample: readonly (readonly number[])[],
  options?: GeometricDiscrepancyOptions
): number {
  const { n } = validateUnitHypercubeSample(sample, 'geometricDiscrepancy');
  if (n < 2) {
    throw new RangeError('geometricDiscrepancy: sample must contain at least two points');
  }
  const method: GeometricDiscrepancyMethod = options?.method ?? 'mindist';
  const distFn = resolveMetric(options?.metric ?? 'euclidean', 'geometricDiscrepancy');

  if (method === 'mindist') {
    let minDist = Infinity;
    for (let i = 0; i < n; i++) {
      const xi = sample[i];
      for (let j = i + 1; j < n; j++) {
        const d = distFn(xi, sample[j]);
        if (d > 0 && d < minDist) {
          minDist = d;
        }
      }
    }
    if (!Number.isFinite(minDist)) {
      throw new RangeError('geometricDiscrepancy: all sample points are identical');
    }
    return minDist;
  }

  if (method === 'mst') {
    // Prim's algorithm over strictly positive edges (matching SciPy's
    // `minimum_spanning_tree(squareform(pdist(sample)))`, where 0 denotes no edge).
    const inTree = new Uint8Array(n);
    const minEdge = new Float64Array(n);
    minEdge.fill(Infinity);

    let edgeSum = 0;
    let edgeCount = 0;

    for (let start = 0; start < n; start++) {
      if (inTree[start] === 1) continue;
      inTree[start] = 1;
      for (let j = 0; j < n; j++) {
        if (inTree[j] === 1) continue;
        const w = distFn(sample[start], sample[j]);
        if (w > 0 && w < minEdge[j]) {
          minEdge[j] = w;
        }
      }

      for (;;) {
        let best = -1;
        let bestW = Infinity;
        for (let j = 0; j < n; j++) {
          if (inTree[j] === 0 && minEdge[j] < bestW) {
            bestW = minEdge[j];
            best = j;
          }
        }
        if (best === -1) break;
        inTree[best] = 1;
        edgeSum += bestW;
        edgeCount += 1;
        for (let j = 0; j < n; j++) {
          if (inTree[j] === 1) continue;
          const w = distFn(sample[best], sample[j]);
          if (w > 0 && w < minEdge[j]) {
            minEdge[j] = w;
          }
        }
      }
    }

    if (edgeCount === 0) {
      throw new RangeError('geometricDiscrepancy: all sample points are identical');
    }
    return edgeSum / edgeCount;
  }

  throw new RangeError(
    `geometricDiscrepancy: invalid method ${JSON.stringify(method)}; expected 'mindist' or 'mst'`
  );
}

/**
 * Scale samples between the unit hypercube `[0, 1]^d` and arbitrary bounds `[lBounds, uBounds]`.
 *
 * Matches `scipy.stats.qmc.scale` (SciPy 1.18.1):
 * - Forward (`reverse: false`, default): validates `sample` in `[0, 1]^d` and computes
 *   `(uBounds - lBounds) * sample + lBounds`.
 * - Reverse (`reverse: true`): validates `sample` in `[lBounds, uBounds]` and computes
 *   `(sample - lBounds) / (uBounds - lBounds)`.
 *
 * @param sample - 2-D array of shape `(n, d)`.
 * @param lBounds - Scalar or length-`d` array of lower bounds.
 * @param uBounds - Scalar or length-`d` array of upper bounds (must satisfy `lBounds < uBounds`).
 * @param options - Optional `{ reverse?: boolean }`.
 * @returns Newly allocated scaled `(n, d)` array.
 * @throws TypeError if arguments have wrong types.
 * @throws RangeError if `sample` is empty/ragged/out-of-bounds, non-finite, or bounds are inconsistent.
 *
 * @example
 * ```ts
 * import { scale } from '@danielsimonjr/mathts-statistics';
 *
 * scale([[0.5, 0.75], [0.5, 0.5]], [-2, 0], [6, 5]);
 * // [[2, 3.75], [2, 2.5]]
 * ```
 */
export function scale(
  sample: readonly (readonly number[])[],
  lBounds: number | readonly number[],
  uBounds: number | readonly number[],
  options?: ScaleOptions
): number[][] {
  const { n, d } = validateMatrix2D(sample, 'scale');
  const reverse = options?.reverse ?? false;
  if (typeof reverse !== 'boolean') {
    throw new TypeError('scale: reverse must be a boolean');
  }
  const { lower, upper } = validateBounds(lBounds, uBounds, d, 'scale');

  const out: number[][] = new Array(n);
  if (!reverse) {
    for (let i = 0; i < n; i++) {
      const row = sample[i];
      const dst = new Array<number>(d);
      for (let j = 0; j < d; j++) {
        const v = row[j];
        if (v < 0 || v > 1) {
          throw new RangeError(
            `scale: sample is not in the unit hypercube [0, 1] (sample[${i}][${j}] = ${v})`
          );
        }
        dst[j] = (upper[j] - lower[j]) * v + lower[j];
      }
      out[i] = dst;
    }
  } else {
    for (let i = 0; i < n; i++) {
      const row = sample[i];
      const dst = new Array<number>(d);
      for (let j = 0; j < d; j++) {
        const v = row[j];
        if (v < lower[j] || v > upper[j]) {
          throw new RangeError(
            `scale: sample is out of bounds at [${i}][${j}] = ${v} (expected [${lower[j]}, ${upper[j]}])`
          );
        }
        dst[j] = (v - lower[j]) / (upper[j] - lower[j]);
      }
      out[i] = dst;
    }
  }
  return out;
}

/**
 * Exact O(n·d) centered-discrepancy update when swapping `sample[i1][col]` and `sample[i2][col]`.
 */
function perturbCenteredDiscrepancy(
  sample: readonly (readonly number[])[],
  i1: number,
  i2: number,
  col: number,
  currentDisc: number
): number {
  if (i1 === i2) return currentDisc;
  const n = sample.length;
  const d = sample[0].length;
  const r1 = sample[i1];
  const r2 = sample[i2];
  const x1 = r1[col];
  const x2 = r2[col];
  if (x1 === x2) return currentDisc;

  const d1 = Math.abs(x1 - 0.5);
  const d2 = Math.abs(x2 - 0.5);
  const a1 = 1 + 0.5 * d1 - 0.5 * d1 * d1;
  const a2 = 1 + 0.5 * d2 - 0.5 * d2 * d2;
  const bSelf1 = 1 + d1;
  const bSelf2 = 1 + d2;

  let p1Excl = 1;
  let p2Excl = 1;
  let q1Excl = 1;
  let q2Excl = 1;
  for (let k = 0; k < d; k++) {
    if (k === col) continue;
    const dk1 = Math.abs(r1[k] - 0.5);
    const dk2 = Math.abs(r2[k] - 0.5);
    p1Excl *= 1 + 0.5 * dk1 - 0.5 * dk1 * dk1;
    p2Excl *= 1 + 0.5 * dk2 - 0.5 * dk2 * dk2;
    q1Excl *= 1 + dk1;
    q2Excl *= 1 + dk2;
  }

  const deltaS1 = (p1Excl - p2Excl) * (a2 - a1);
  let deltaS2 = (q1Excl - q2Excl) * (bSelf2 - bSelf1);

  for (let j = 0; j < n; j++) {
    if (j === i1 || j === i2) continue;
    const rj = sample[j];
    const xj = rj[col];
    const dj = Math.abs(xj - 0.5);
    const b1j = 1 + 0.5 * d1 + 0.5 * dj - 0.5 * Math.abs(x1 - xj);
    const b2j = 1 + 0.5 * d2 + 0.5 * dj - 0.5 * Math.abs(x2 - xj);
    let p1jExcl = 1;
    let p2jExcl = 1;
    for (let k = 0; k < d; k++) {
      if (k === col) continue;
      const dkj = Math.abs(rj[k] - 0.5);
      const dk1 = Math.abs(r1[k] - 0.5);
      const dk2 = Math.abs(r2[k] - 0.5);
      p1jExcl *= 1 + 0.5 * dk1 + 0.5 * dkj - 0.5 * Math.abs(r1[k] - rj[k]);
      p2jExcl *= 1 + 0.5 * dk2 + 0.5 * dkj - 0.5 * Math.abs(r2[k] - rj[k]);
    }
    deltaS2 += 2 * (p1jExcl - p2jExcl) * (b2j - b1j);
  }

  return currentDisc - (2 / n) * deltaS1 + deltaS2 / (n * n);
}

/**
 * Random coordinate-exchange optimization to reduce centered discrepancy (`'random-cd'`).
 * Matches `scipy.stats._qmc._random_cd` (default `nIters = 10_000`, `nNoChange = 100`).
 *
 * @internal
 */
export function optimizeRandomCD(
  sample: number[][],
  rng: SeededRng,
  nIters = 10_000,
  nNoChange = 100
): number[][] {
  const n = sample.length;
  if (n <= 1) return sample;
  const d = sample[0].length;
  if (d <= 1) return sample;

  let bestDisc = centeredDiscrepancy(sample, n, d, false);
  let noChange = 0;
  let iters = 0;

  while (noChange < nNoChange && iters < nIters) {
    iters += 1;
    const col = rng.nextInt(d);
    const row1 = rng.nextInt(n);
    const row2 = rng.nextInt(n);
    const disc = perturbCenteredDiscrepancy(sample, row1, row2, col, bestDisc);
    if (disc < bestDisc) {
      const tmp = sample[row1][col];
      sample[row1][col] = sample[row2][col];
      sample[row2][col] = tmp;
      bestDisc = disc;
      noChange = 0;
    } else {
      noChange += 1;
    }
  }
  return sample;
}

/**
 * First `count` prime numbers for deterministic Halton quadrature inside Lloyd CVT.
 *
 * @internal
 */
export function firstNPrimes(count: number): number[] {
  const primes: number[] = [];
  let candidate = 2;
  while (primes.length < count) {
    let isPrime = true;
    const limit = Math.floor(Math.sqrt(candidate));
    for (let i = 0; i < primes.length; i++) {
      const p = primes[i];
      if (p > limit) break;
      if (candidate % p === 0) {
        isPrime = false;
        break;
      }
    }
    if (isPrime) primes.push(candidate);
    candidate += candidate === 2 ? 1 : 2;
  }
  return primes;
}

/**
 * Approximate Centroidal Voronoi Tessellation (Lloyd-Max relaxation) in `[0, 1]^d`.
 * Uses deterministic low-discrepancy Halton quadrature points to estimate Voronoi cell
 * centroids in arbitrary dimension `d >= 1`, keeping all points strictly inside `[0, 1)`.
 *
 * @internal
 */
export function optimizeLloyd(sample: number[][], maxIter = 10, tol = 1e-5): number[][] {
  const n = sample.length;
  if (n <= 1) return sample;
  const d = sample[0].length;
  if (d === 0) return sample;

  // Deterministic Halton quadrature points in (0, 1)^d for Voronoi cell integration.
  const m = Math.min(Math.max(n * 32, 512), 4096);
  const primes = firstNPrimes(d);
  const quad = new Float64Array(m * d);
  for (let i = 0; i < m; i++) {
    const startIdx = i + 1;
    for (let k = 0; k < d; k++) {
      const base = primes[k];
      let idx = startIdx;
      let val = 0;
      let f = 1 / base;
      while (idx > 0) {
        const rem = idx % base;
        val += rem * f;
        idx = (idx - rem) / base;
        f /= base;
      }
      quad[i * d + k] = val;
    }
  }

  const minL1 = (): number => {
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      const xi = sample[i];
      for (let j = i + 1; j < n; j++) {
        const xj = sample[j];
        let s = 0;
        for (let k = 0; k < d; k++) s += Math.abs(xi[k] - xj[k]);
        if (s < best) best = s;
      }
    }
    return best;
  };

  const sums = new Float64Array(n * d);
  const counts = new Int32Array(n);
  let l1Old = minL1();

  for (let iter = 0; iter < maxIter; iter++) {
    sums.fill(0);
    counts.fill(0);

    for (let q = 0; q < m; q++) {
      const qOff = q * d;
      let nearest = 0;
      let bestDistSq = Infinity;
      for (let i = 0; i < n; i++) {
        const si = sample[i];
        let dSq = 0;
        for (let k = 0; k < d; k++) {
          const diff = quad[qOff + k] - si[k];
          dSq += diff * diff;
        }
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          nearest = i;
        }
      }
      counts[nearest] += 1;
      const sOff = nearest * d;
      for (let k = 0; k < d; k++) {
        sums[sOff + k] += quad[qOff + k];
      }
    }

    // Damped relaxation step toward each Voronoi cell centroid, staying inside [0, 1).
    const relax = 1.0;
    for (let i = 0; i < n; i++) {
      const c = counts[i];
      if (c === 0) continue;
      const sOff = i * d;
      const si = sample[i];
      for (let k = 0; k < d; k++) {
        const centroid = sums[sOff + k] / c;
        const moved = si[k] + relax * (centroid - si[k]);
        si[k] = moved < 0 ? 0 : moved >= 1 ? 1 - Number.EPSILON : moved;
      }
    }

    const l1New = minL1();
    if (Math.abs(l1New - l1Old) < tol) break;
    l1Old = l1New;
  }

  return sample;
}
