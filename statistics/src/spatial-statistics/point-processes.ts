import { gammaincpScalar } from '@danielsimonjr/mathts-core/special';
import { type f64 } from '../families/types.js';
import { normalSfStd } from '../families/family-core/tail-math.js';

/** Axis-aligned bounding box `[[min_0, max_0], [min_1, max_1], ...]` for spatial point patterns. */
export type SpatialBounds = readonly (readonly [f64, f64])[];

/** Options for {@link pointDensity}. */
export interface PointDensityOptions {
  /** Query locations where local Gaussian kernel intensity should be evaluated. */
  at?: readonly (readonly f64[])[];
  /** Positive isotropic Gaussian smoothing bandwidth (Silverman rule if omitted). */
  bandwidth?: f64;
}

/** Options for {@link ripleyK}. */
export interface RipleyKOptions {
  /** Edge correction: `'none'`, `'border'`, `'translation'` (default), or `'isotropic'` (2-D). */
  correction?: 'none' | 'border' | 'translation' | 'isotropic';
}

/** Result returned by {@link ripleyK}. */
export interface RipleyKResult {
  /** Evaluated radii. */
  readonly radii: readonly f64[];
  /** Estimated Ripley's `K(r)` values. */
  readonly k: readonly f64[];
  /** Centered Besag's `L(r) - r` (`sqrt(K(r)/pi) - r` in 2-D, `(3 K(r)/(4 pi))^(1/3) - r` in 3-D). */
  readonly l: readonly f64[];
  /** Theoretical Complete Spatial Randomness `K_CSR(r)`. */
  readonly csr: readonly f64[];
  /** Window volume / area `|W|`. */
  readonly volume: f64;
  /** Mean intensity `n / |W|`. */
  readonly intensity: f64;
}

/** Options for {@link spatialRandomnessTest}. */
export interface SpatialRandomnessTestOptions {
  /** Test method: `'clarkEvans'` (default) or `'quadrat'`. */
  method?: 'clarkEvans' | 'quadrat';
  /** Apply Donnelly edge correction in Clark-Evans 2-D test (default `true`). */
  edgeCorrection?: boolean;
  /** Number of grid cells per dimension for `'quadrat'` test (default `4`). */
  gridSize?: number;
  /** Significance level `alpha` for decision (default `0.05`). */
  alpha?: f64;
}

/** Result returned by {@link spatialRandomnessTest}. */
export interface SpatialRandomnessTestResult {
  /** Method executed. */
  readonly method: 'clarkEvans' | 'quadrat';
  /** Test statistic (Clark-Evans `R` ratio or quadrat chi-squared statistic). */
  readonly statistic: f64;
  /** Standardized z-score (Clark-Evans) or chi-squared statistic (quadrat). */
  readonly zScore: f64;
  /** Two-sided p-value (Clark-Evans) or upper-tail chi-squared p-value (quadrat). */
  readonly pValue: f64;
  /** Whether CSR null hypothesis is rejected at `alpha`. */
  readonly reject: boolean;
  /** Qualitative pattern classification: `'clustered'`, `'random'`, or `'dispersed'`. */
  readonly pattern: 'clustered' | 'random' | 'dispersed';
}

function validatePoints(
  name: string,
  points: readonly (readonly f64[])[]
): { dim: number; n: number } {
  if (!Array.isArray(points) || points.length === 0) {
    throw new RangeError(`${name}: points must be a non-empty array of coordinate vectors`);
  }
  const first = points[0];
  if (!Array.isArray(first) || first.length === 0) {
    throw new TypeError(`${name}: each point must be a non-empty coordinate array`);
  }
  const dim = first.length;
  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    if (!Array.isArray(pt) || pt.length !== dim) {
      throw new RangeError(`${name}: point[${i}] must have dimension ${dim}`);
    }
    for (let k = 0; k < dim; k++) {
      if (typeof pt[k] !== 'number' || !Number.isFinite(pt[k])) {
        throw new RangeError(`${name}: point[${i}][${k}] must be a finite number`);
      }
    }
  }
  return { dim, n: points.length };
}

function resolveBounds(
  name: string,
  points: readonly (readonly f64[])[],
  dim: number,
  bounds?: SpatialBounds
): [f64, f64][] {
  if (bounds !== undefined) {
    if (!Array.isArray(bounds) || bounds.length !== dim) {
      throw new RangeError(`${name}: bounds must have length ${dim}`);
    }
    return bounds.map((pair, k) => {
      if (!Array.isArray(pair) || pair.length !== 2) {
        throw new TypeError(`${name}: bounds[${k}] must be [min, max]`);
      }
      const [lo, hi] = pair;
      if (!Number.isFinite(lo) || !Number.isFinite(hi) || !(hi > lo)) {
        throw new RangeError(`${name}: bounds[${k}] must satisfy finite min < max`);
      }
      return [lo, hi];
    });
  }
  const out: [f64, f64][] = Array.from({ length: dim }, () => [Infinity, -Infinity]);
  for (let i = 0; i < points.length; i++) {
    for (let k = 0; k < dim; k++) {
      if (points[i][k] < out[k][0]) out[k][0] = points[i][k];
      if (points[i][k] > out[k][1]) out[k][1] = points[i][k];
    }
  }
  for (let k = 0; k < dim; k++) {
    if (!(out[k][1] > out[k][0])) {
      throw new RangeError(
        `${name}: degenerate bounding box on dimension ${k}; pass explicit bounds`
      );
    }
  }
  return out;
}

function boxVolume(bounds: readonly (readonly [f64, f64])[]): f64 {
  let vol = 1;
  for (let k = 0; k < bounds.length; k++) vol *= bounds[k][1] - bounds[k][0];
  return vol;
}

function distPoints(a: readonly f64[], b: readonly f64[]): f64 {
  let sq = 0;
  for (let k = 0; k < a.length; k++) {
    const d = a[k] - b[k];
    sq += d * d;
  }
  return Math.sqrt(sq);
}

/**
 * Compute mean point intensity `n / |W|` of a spatial point pattern, or Gaussian kernel
 * local intensity estimates at `opts.at` query locations (Wolfram `PointDensity`).
 *
 * @param points - Spatial point coordinates (`n x d`)
 * @param bounds - Optional bounding box `[[min_0, max_0], ...]` (inferred from data if omitted)
 * @param opts - Optional `{ at, bandwidth }` for local kernel intensity evaluation
 * @returns Mean scalar intensity (when `opts.at` is omitted) or local intensities array
 */
export function pointDensity(
  points: readonly (readonly f64[])[],
  bounds?: SpatialBounds,
  opts?: { at?: undefined; bandwidth?: f64 }
): f64;
export function pointDensity(
  points: readonly (readonly f64[])[],
  bounds: SpatialBounds | undefined,
  opts: { at: readonly (readonly f64[])[]; bandwidth?: f64 }
): f64[];
export function pointDensity(
  points: readonly (readonly f64[])[],
  bounds?: SpatialBounds,
  opts: PointDensityOptions = {}
): f64 | f64[] {
  const { dim, n } = validatePoints('pointDensity', points);
  if (opts.at === undefined) {
    const box = resolveBounds('pointDensity', points, dim, bounds);
    return n / boxVolume(box);
  }
  validatePoints('pointDensity(at)', opts.at);
  if (opts.at[0].length !== dim) {
    throw new RangeError(
      `pointDensity: query dimension (${opts.at[0].length}) must match points (${dim})`
    );
  }

  // Bandwidth via Scott's rule if omitted.
  let h = opts.bandwidth;
  if (h === undefined) {
    const mean = new Array<f64>(dim).fill(0);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < dim; k++) mean[k] += points[i][k];
    }
    for (let k = 0; k < dim; k++) mean[k] /= n;
    let avgVar = 0;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < dim; k++) {
        const d = points[i][k] - mean[k];
        avgVar += d * d;
      }
    }
    const sigma = n > 1 ? Math.sqrt(avgVar / ((n - 1) * dim)) : 1;
    h = (sigma > 0 ? sigma : 1) * Math.pow(n, -1 / (dim + 4));
  }
  if (!Number.isFinite(h) || h <= 0) {
    throw new RangeError('pointDensity: bandwidth must be finite and positive');
  }
  const norm = Math.pow(2 * Math.PI * h * h, -0.5 * dim);
  const inv2h2 = 1 / (2 * h * h);

  return opts.at.map((q) => {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      let sq = 0;
      for (let k = 0; k < dim; k++) {
        const d = q[k] - points[i][k];
        sq += d * d;
      }
      sum += Math.exp(-sq * inv2h2);
    }
    return sum * norm;
  });
}

/**
 * Fraction of the circumference of the 2-D circle centered at `(x, y)` with radius `r`
 * lying inside the axis-aligned rectangle `[xmin, xmax] x [ymin, ymax]`.
 */
function circleInsideFraction2D(
  x: f64,
  y: f64,
  r: f64,
  xmin: f64,
  xmax: f64,
  ymin: f64,
  ymax: f64
): f64 {
  const dxL = x - xmin;
  const dxR = xmax - x;
  const dyB = y - ymin;
  const dyT = ymax - y;
  if (r <= dxL && r <= dxR && r <= dyB && r <= dyT) return 1;
  // Exact angular integration over the 4 rectangle edges (samples exact edge intersections).
  const angles: f64[] = [0, 2 * Math.PI];
  const pushAngle = (ang: f64): void => {
    const a = ((ang % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    angles.push(a);
  };
  if (r > dxL) {
    const a = Math.acos(-dxL / r);
    pushAngle(a);
    pushAngle(-a);
  }
  if (r > dxR) {
    const a = Math.acos(dxR / r);
    pushAngle(a);
    pushAngle(-a);
  }
  if (r > dyB) {
    const a = Math.asin(-dyB / r);
    pushAngle(a);
    pushAngle(Math.PI - a);
  }
  if (r > dyT) {
    const a = Math.asin(dyT / r);
    pushAngle(a);
    pushAngle(Math.PI - a);
  }
  angles.sort((u, v) => u - v);
  let insideAngle = 0;
  for (let i = 0; i < angles.length - 1; i++) {
    const mid = 0.5 * (angles[i] + angles[i + 1]);
    if (angles[i + 1] - angles[i] < 1e-15) continue;
    const px = x + r * Math.cos(mid);
    const py = y + r * Math.sin(mid);
    if (px >= xmin && px <= xmax && py >= ymin && py <= ymax) {
      insideAngle += angles[i + 1] - angles[i];
    }
  }
  return insideAngle / (2 * Math.PI);
}

/**
 * Estimate Ripley's K-function `K(r)` and Besag's centered L-function `L(r) - r` for a spatial
 * point pattern in an axis-aligned window (Wolfram `RipleyK`).
 *
 * @param points - Spatial point coordinates (`n x d`, `n >= 2`)
 * @param radii - Non-negative evaluation radii
 * @param bounds - Window bounds `[[min_0, max_0], ...]`
 * @param opts - Edge correction (`'translation'` default, `'isotropic'`, `'border'`, or `'none'`)
 * @returns The {@link RipleyKResult} summary
 */
export function ripleyK(
  points: readonly (readonly f64[])[],
  radii: readonly f64[],
  bounds: SpatialBounds,
  opts: RipleyKOptions = {}
): RipleyKResult {
  const { dim, n } = validatePoints('ripleyK', points);
  if (n < 2) throw new RangeError('ripleyK: need at least 2 points');
  if (!Array.isArray(radii) || radii.length === 0) {
    throw new RangeError('ripleyK: radii must be a non-empty array');
  }
  for (let i = 0; i < radii.length; i++) {
    if (typeof radii[i] !== 'number' || !Number.isFinite(radii[i]) || radii[i] < 0) {
      throw new RangeError(`ripleyK: radii[${i}] must be finite and non-negative`);
    }
  }
  const box = resolveBounds('ripleyK', points, dim, bounds);
  const volume = boxVolume(box);
  const intensity = n / volume;
  const correction = opts.correction ?? 'translation';
  if (correction === 'isotropic' && dim !== 2) {
    throw new RangeError('ripleyK: isotropic correction is supported for 2-D point patterns');
  }

  // Distance of each point to nearest window boundary (for border correction).
  const borderDist = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let minD = Infinity;
    for (let k = 0; k < dim; k++) {
      const dLo = points[i][k] - box[k][0];
      const dHi = box[k][1] - points[i][k];
      if (dLo < minD) minD = dLo;
      if (dHi < minD) minD = dHi;
    }
    borderDist[i] = minD;
  }

  const kVals = new Array<f64>(radii.length).fill(0);
  const lVals = new Array<f64>(radii.length);
  const csrVals = new Array<f64>(radii.length);

  // Pairwise distances and translation weights.
  for (let ri = 0; ri < radii.length; ri++) {
    const r = radii[ri];
    let sumW = 0;
    let denomPairs = n * (n - 1);

    if (correction === 'border') {
      let interiorCount = 0;
      for (let i = 0; i < n; i++) {
        if (borderDist[i] < r) continue;
        interiorCount++;
        for (let j = 0; j < n; j++) {
          if (i !== j && distPoints(points[i], points[j]) <= r) sumW += 1;
        }
      }
      kVals[ri] = interiorCount > 0 ? (volume * sumW) / (interiorCount * (n - 1)) : NaN;
    } else {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if (i === j) continue;
          const d = distPoints(points[i], points[j]);
          if (d > r) continue;
          if (correction === 'none') {
            sumW += 1;
          } else if (correction === 'translation') {
            let overlap = 1;
            for (let dimIdx = 0; dimIdx < dim; dimIdx++) {
              const span =
                box[dimIdx][1] - box[dimIdx][0] - Math.abs(points[i][dimIdx] - points[j][dimIdx]);
              overlap *= Math.max(0, span);
            }
            if (overlap > 0) sumW += volume / overlap;
          } else {
            // 2-D Ripley isotropic edge correction
            const frac = circleInsideFraction2D(
              points[i][0],
              points[i][1],
              d,
              box[0][0],
              box[0][1],
              box[1][0],
              box[1][1]
            );
            if (frac > 0) sumW += 1 / frac;
          }
        }
      }
      kVals[ri] = (volume * sumW) / denomPairs;
    }

    if (dim === 2) {
      csrVals[ri] = Math.PI * r * r;
      lVals[ri] = Number.isFinite(kVals[ri])
        ? Math.sqrt(Math.max(0, kVals[ri]) / Math.PI) - r
        : NaN;
    } else if (dim === 3) {
      csrVals[ri] = (4 / 3) * Math.PI * r * r * r;
      lVals[ri] = Number.isFinite(kVals[ri])
        ? Math.cbrt((3 * Math.max(0, kVals[ri])) / (4 * Math.PI)) - r
        : NaN;
    } else {
      // Unit d-ball volume = pi^(d/2) / Gamma(d/2 + 1)
      const ballCoeff = Math.pow(Math.PI, dim / 2) / gammaHalfInt(dim / 2 + 1);
      csrVals[ri] = ballCoeff * Math.pow(r, dim);
      lVals[ri] = Number.isFinite(kVals[ri])
        ? Math.pow(Math.max(0, kVals[ri]) / ballCoeff, 1 / dim) - r
        : NaN;
    }
  }

  return { radii: radii.slice(), k: kVals, l: lVals, csr: csrVals, volume, intensity };
}

function gammaHalfInt(x: f64): f64 {
  if (x === 1) return 1;
  if (x === 0.5) return Math.sqrt(Math.PI);
  return (x - 1) * gammaHalfInt(x - 1);
}

/**
 * Test a spatial point pattern for Complete Spatial Randomness (CSR) using the Clark-Evans
 * nearest-neighbor test or quadrat chi-squared dispersion test (Wolfram `SpatialRandomnessTest`).
 *
 * @param points - Spatial point coordinates (`n x d`, `n >= 3`)
 * @param bounds - Window bounds `[[min_0, max_0], ...]`
 * @param opts - Method (`'clarkEvans'` default or `'quadrat'`), edge correction, grid size, alpha
 * @returns The {@link SpatialRandomnessTestResult} summary
 */
export function spatialRandomnessTest(
  points: readonly (readonly f64[])[],
  bounds: SpatialBounds,
  opts: SpatialRandomnessTestOptions = {}
): SpatialRandomnessTestResult {
  const { dim, n } = validatePoints('spatialRandomnessTest', points);
  if (n < 3) throw new RangeError('spatialRandomnessTest: need at least 3 points');
  const box = resolveBounds('spatialRandomnessTest', points, dim, bounds);
  const method = opts.method ?? 'clarkEvans';
  const alpha = opts.alpha ?? 0.05;
  if (!(alpha > 0 && alpha < 1)) {
    throw new RangeError('spatialRandomnessTest: alpha must be in (0, 1)');
  }

  if (method === 'quadrat') {
    const g = opts.gridSize ?? 4;
    if (!Number.isInteger(g) || g < 2) {
      throw new RangeError('spatialRandomnessTest: gridSize must be an integer >= 2');
    }
    const numCells = Math.pow(g, dim);
    const counts = new Float64Array(numCells);
    for (let i = 0; i < n; i++) {
      let cellIdx = 0;
      for (let k = 0; k < dim; k++) {
        const frac = (points[i][k] - box[k][0]) / (box[k][1] - box[k][0]);
        const c = Math.min(g - 1, Math.max(0, Math.floor(frac * g)));
        cellIdx = cellIdx * g + c;
      }
      counts[cellIdx]++;
    }
    const expected = n / numCells;
    let chi2 = 0;
    for (let c = 0; c < numCells; c++) {
      const diff = counts[c] - expected;
      chi2 += (diff * diff) / expected;
    }
    const df = numCells - 1;
    const pValue = gammaincpScalar(df / 2, chi2 / 2);
    const reject = pValue < alpha;
    const pattern = !reject ? 'random' : chi2 > df ? 'clustered' : 'dispersed';
    return { method: 'quadrat', statistic: chi2, zScore: chi2, pValue, reject, pattern };
  }

  if (dim !== 2) {
    throw new RangeError(
      'spatialRandomnessTest: clarkEvans requires 2-D points (use method="quadrat" for higher dimensions)'
    );
  }
  const area = boxVolume(box);
  const perimeter = 2 * (box[0][1] - box[0][0] + (box[1][1] - box[1][0]));
  const edgeCorrection = opts.edgeCorrection ?? true;

  let sumNN = 0;
  for (let i = 0; i < n; i++) {
    let minD = Infinity;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const d = distPoints(points[i], points[j]);
      if (d < minD) minD = d;
    }
    sumNN += minD;
  }
  const rObs = sumNN / n;
  const rExpBase = 0.5 * Math.sqrt(area / n);
  // Donnelly (1978) edge correction for rectangular windows in 2-D.
  const rExp = edgeCorrection
    ? rExpBase + (0.0514 + 0.0412 / Math.sqrt(n)) * (perimeter / n)
    : rExpBase;
  const varR = edgeCorrection
    ? (0.0703 * area) / (n * n) + 0.037 * perimeter * Math.sqrt(area / Math.pow(n, 5))
    : ((4 - Math.PI) * area) / (4 * Math.PI * n * n);
  const se = Math.sqrt(varR);
  const R = rObs / rExp;
  const zScore = (rObs - rExp) / se;
  const pValue = 2 * normalSfStd(Math.abs(zScore));
  const reject = pValue < alpha;
  const pattern = !reject ? 'random' : R < 1 ? 'clustered' : 'dispersed';
  return { method: 'clarkEvans', statistic: R, zScore, pValue, reject, pattern };
}
