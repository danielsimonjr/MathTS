/**
 * Outlier detection/filling/removal, changepoint detection, and 1-D/2-D local
 * extrema detection (`isoutlier`, `filloutliers`, `rmoutliers`, `ischange`,
 * `islocalmax`, `islocalmin`, `islocalmax2`, `islocalmin2`) — MATLAB R2026b parity.
 */
import { studentTQuantile } from '../distribution-functions/cdf-quantile.js';
import { fillmissing, type FillMissingMethod } from './missing-data.js';
import {
  medianOfSorted,
  movmad,
  movmean,
  movmedian,
  movstd,
  type MovWindowSpec,
} from './moving-window.js';

type NumericVec = readonly number[] | Float64Array;

/** Exact normal consistency factor `-1 / (sqrt(2) * erfcinv(3/2))` scaling MAD to std. */
const SCALED_MAD_FACTOR = 1.482602218505602;

/** Outlier detection method supported by {@link isoutlier}, {@link filloutliers}, and {@link rmoutliers}. */
export type OutlierMethod =
  'median' | 'mean' | 'quartiles' | 'grubbs' | 'gesd' | 'percentiles' | 'movmedian' | 'movmean';

/** Replacement strategy for {@link filloutliers}. */
export type FillOutliersMethod = 'center' | 'clip' | FillMissingMethod | number;

/** Options for {@link isoutlier} and {@link filloutliers}. */
export interface OutlierOptions {
  /** Detection threshold multiplier (default `3` for median/mean/mov*, `1.5` for quartiles, `0.05` alpha for grubbs/gesd). */
  thresholdFactor?: number;
  /** `[lowerPct, upperPct]` percentile thresholds in `[0, 100]` when `method === 'percentiles'`. */
  percentiles?: readonly [number, number];
  /** Maximum number of outliers tested by `'gesd'` (default `ceil(0.1 * n)`). */
  maxNumOutliers?: number;
  /** Sliding window width when `method` is `'movmedian'` or `'movmean'`. */
  window?: MovWindowSpec;
  /** Strictly increasing sample points for moving methods or interpolation fill. */
  samplePoints?: readonly number[];
  /** Axis for 2-D arrays: `0` column-wise (default), `1` row-wise. */
  dim?: 0 | 1;
}

/** Options for {@link rmoutliers}. */
export interface RemoveOutliersOptions extends OutlierOptions {
  /** Minimum outlier entries in a row/column required to remove it in 2-D arrays (default `1`). */
  minNumOutliers?: number;
}

/** Statistic monitored by {@link ischange}. */
export type ChangeMethod = 'mean' | 'variance' | 'linear';

/** Options for {@link ischange}. */
export interface IsChangeOptions {
  /** Penalty multiplier controlling sensitivity (default `1`; larger values produce fewer changepoints). */
  threshold?: number;
  /** Exact upper bound on the number of changepoints (mutually exclusive with `threshold`). */
  maxNumChanges?: number;
  /** Minimum segment length between changepoints (default `1` for `'mean'`, `2` for `'variance'`/`'linear'`). */
  minDistance?: number;
  /** Strictly increasing sample points (used by `'linear'` slope/intercept regression). */
  samplePoints?: readonly number[];
  /** Axis for 2-D arrays: `0` column-wise (default), `1` row-wise. */
  dim?: 0 | 1;
}

/** Flat plateau representative selection mode for local extrema functions. */
export type FlatSelection = 'center' | 'first' | 'last' | 'all';

/** Options for 1-D {@link islocalmax} and {@link islocalmin}. */
export interface LocalExtremaOptions {
  /** Which index(es) of a flat plateau to mark (`'center'` default, `'first'`, `'last'`, `'all'`). */
  flatSelection?: FlatSelection;
  /** Minimum topographic prominence required (default `0`). */
  minProminence?: number;
  /** Local window width (scalar or `[kb, kf]`) bounding the prominence search. */
  prominenceWindow?: MovWindowSpec;
  /** Minimum separation (in `samplePoints` units) between kept extrema (default `0`). */
  minSeparation?: number;
  /** Maximum number of most prominent extrema to return (default `Infinity`). */
  maxNumExtrema?: number;
  /** Strictly increasing sample points corresponding to elements of `x`. */
  samplePoints?: readonly number[];
}

/** Options for 2-D {@link islocalmax2} and {@link islocalmin2}. */
export interface LocalExtrema2Options {
  /** Which cell(s) of a flat 2-D plateau to mark (`'center'` default, `'first'`, `'last'`, `'all'`). */
  flatSelection?: FlatSelection;
  /** Minimum 2-D topographic prominence required (default `0`). */
  minProminence?: number;
  /** Rectangular window (scalar or `[rowWin, colWin]`) bounding the prominence calculation. */
  prominenceWindow?: number | readonly [number, number];
  /** Minimum separation (scalar Euclidean distance or `[rowSep, colSep]`) between kept extrema. */
  minSeparation?: number | readonly [number, number];
  /** Maximum number of most prominent extrema to return (default `Infinity`). */
  maxNumExtrema?: number;
  /** Grid coordinate vectors `[rowCoords, colCoords]`. */
  samplePoints?: readonly [readonly number[], readonly number[]];
  /** Neighbor connectivity: `4` (N/S/E/W, default) or `8` (including diagonals). */
  connectivity?: 4 | 8;
}

function is2DNumeric(x: unknown): x is readonly (readonly number[])[] {
  return Array.isArray(x) && x.length > 0 && Array.isArray(x[0]);
}

function is1DNumeric(x: unknown): x is NumericVec {
  return (
    (Array.isArray(x) && (x.length === 0 || !Array.isArray(x[0]))) || x instanceof Float64Array
  );
}

function toNumberArray1D(fnName: string, x: NumericVec): number[] {
  const n = x.length;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const v = x[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fnName}: all elements must be numbers`);
    }
    out[i] = v;
  }
  return out;
}

function toNumberMatrix2D(fnName: string, A: readonly (readonly number[])[]): number[][] {
  const rows = A.length;
  if (rows === 0) return [];
  const cols = A[0].length;
  const out: number[][] = new Array(rows);
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(A[r]) || A[r].length !== cols) {
      throw new RangeError(`${fnName}: all rows of 2-D input must have equal length`);
    }
    const row = new Array<number>(cols);
    for (let c = 0; c < cols; c++) {
      if (typeof A[r][c] !== 'number') {
        throw new TypeError(`${fnName}: matrix elements must be numbers`);
      }
      row[c] = A[r][c];
    }
    out[r] = row;
  }
  return out;
}

function sortedPercentile(sorted: readonly number[], pct: number): number {
  const n = sorted.length;
  if (n === 0) return NaN;
  if (n === 1) return sorted[0];
  const p = pct / 100;
  const idx = p * (n - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  const frac = idx - lo;
  return sorted[lo] * (1 - frac) + sorted[hi] * frac;
}

function meanAndSampleStd(vals: readonly number[]): { mean: number; std: number } {
  const n = vals.length;
  if (n === 0) return { mean: NaN, std: NaN };
  let m = 0;
  for (let i = 0; i < n; i++) m += vals[i];
  m /= n;
  if (n === 1) return { mean: m, std: 0 };
  let s2 = 0;
  for (let i = 0; i < n; i++) {
    const d = vals[i] - m;
    s2 += d * d;
  }
  return { mean: m, std: Math.sqrt(s2 / (n - 1)) };
}

// ============================================================================
// Outlier Detection Core (isoutlier / filloutliers / rmoutliers)
// ============================================================================

interface OutlierAnalysis1D {
  mask: boolean[];
  lower: number[];
  upper: number[];
  center: number[];
}

function detectOutliers1D(
  a: readonly number[],
  method: OutlierMethod,
  opts?: OutlierOptions
): OutlierAnalysis1D {
  const n = a.length;
  const mask = new Array<boolean>(n).fill(false);
  const lower = new Array<number>(n).fill(NaN);
  const upper = new Array<number>(n).fill(NaN);
  const center = new Array<number>(n).fill(NaN);
  if (n === 0) return { mask, lower, upper, center };

  if (method === 'movmedian' || method === 'movmean') {
    if (opts?.window === undefined) {
      throw new TypeError(`isoutlier: "${method}" requires opts.window`);
    }
    const tf = opts.thresholdFactor ?? 3;
    if (!(tf >= 0)) throw new RangeError('isoutlier: thresholdFactor must be non-negative');
    const cVec =
      method === 'movmedian'
        ? movmedian(a, opts.window, { nanFlag: 'omitnan', samplePoints: opts.samplePoints })
        : movmean(a, opts.window, { nanFlag: 'omitnan', samplePoints: opts.samplePoints });
    const sVec =
      method === 'movmedian'
        ? movmad(a, opts.window, { nanFlag: 'omitnan', samplePoints: opts.samplePoints }).map(
            (v) => v * SCALED_MAD_FACTOR
          )
        : movstd(a, opts.window, 0, { nanFlag: 'omitnan', samplePoints: opts.samplePoints });

    for (let i = 0; i < n; i++) {
      center[i] = cVec[i];
      lower[i] = cVec[i] - tf * sVec[i];
      upper[i] = cVec[i] + tf * sVec[i];
      if (!Number.isNaN(a[i]) && !Number.isNaN(lower[i]) && !Number.isNaN(upper[i])) {
        mask[i] = a[i] < lower[i] || a[i] > upper[i];
      }
    }
    return { mask, lower, upper, center };
  }

  const validIdx: number[] = [];
  const validVals: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!Number.isNaN(a[i])) {
      validIdx.push(i);
      validVals.push(a[i]);
    }
  }
  const m = validVals.length;
  if (m === 0) return { mask, lower, upper, center };

  const fillUniform = (cVal: number, loVal: number, hiVal: number): void => {
    for (let i = 0; i < n; i++) {
      center[i] = cVal;
      lower[i] = loVal;
      upper[i] = hiVal;
    }
  };

  if (method === 'median') {
    const tf = opts?.thresholdFactor ?? 3;
    if (!(tf >= 0)) throw new RangeError('isoutlier: thresholdFactor must be non-negative');
    const sorted = validVals.slice().sort((p, q) => p - q);
    const med = medianOfSorted(sorted);
    const devs = sorted.map((v) => Math.abs(v - med)).sort((p, q) => p - q);
    const smad = SCALED_MAD_FACTOR * medianOfSorted(devs);
    const lo = med - tf * smad;
    const hi = med + tf * smad;
    fillUniform(med, lo, hi);
    for (let i = 0; i < n; i++) {
      if (!Number.isNaN(a[i])) mask[i] = a[i] < lo || a[i] > hi;
    }
    return { mask, lower, upper, center };
  }

  if (method === 'mean') {
    const tf = opts?.thresholdFactor ?? 3;
    if (!(tf >= 0)) throw new RangeError('isoutlier: thresholdFactor must be non-negative');
    const { mean: mu, std: sigma } = meanAndSampleStd(validVals);
    const lo = mu - tf * sigma;
    const hi = mu + tf * sigma;
    fillUniform(mu, lo, hi);
    for (let i = 0; i < n; i++) {
      if (!Number.isNaN(a[i])) mask[i] = a[i] < lo || a[i] > hi;
    }
    return { mask, lower, upper, center };
  }

  if (method === 'quartiles') {
    const tf = opts?.thresholdFactor ?? 1.5;
    if (!(tf >= 0)) throw new RangeError('isoutlier: thresholdFactor must be non-negative');
    const sorted = validVals.slice().sort((p, q) => p - q);
    const q1 = sortedPercentile(sorted, 25);
    const q2 = medianOfSorted(sorted);
    const q3 = sortedPercentile(sorted, 75);
    const iqrVal = q3 - q1;
    const lo = q1 - tf * iqrVal;
    const hi = q3 + tf * iqrVal;
    fillUniform(q2, lo, hi);
    for (let i = 0; i < n; i++) {
      if (!Number.isNaN(a[i])) mask[i] = a[i] < lo || a[i] > hi;
    }
    return { mask, lower, upper, center };
  }

  if (method === 'percentiles') {
    const pcts = opts?.percentiles;
    if (
      !Array.isArray(pcts) ||
      pcts.length !== 2 ||
      typeof pcts[0] !== 'number' ||
      typeof pcts[1] !== 'number' ||
      pcts[0] < 0 ||
      pcts[1] > 100 ||
      pcts[0] > pcts[1]
    ) {
      throw new RangeError(
        'isoutlier: "percentiles" requires percentiles: [lo, hi] with 0 <= lo <= hi <= 100'
      );
    }
    const sorted = validVals.slice().sort((p, q) => p - q);
    const lo = sortedPercentile(sorted, pcts[0]);
    const hi = sortedPercentile(sorted, pcts[1]);
    const med = medianOfSorted(sorted);
    fillUniform(med, lo, hi);
    for (let i = 0; i < n; i++) {
      if (!Number.isNaN(a[i])) mask[i] = a[i] < lo || a[i] > hi;
    }
    return { mask, lower, upper, center };
  }

  if (method === 'grubbs') {
    const alpha = opts?.thresholdFactor ?? 0.05;
    if (!(alpha > 0 && alpha < 1)) {
      throw new RangeError('isoutlier: "grubbs" thresholdFactor (alpha) must lie in (0, 1)');
    }
    const active = validIdx.slice();
    let lastMean = meanAndSampleStd(validVals).mean;
    let lastHalf = Infinity;

    while (active.length >= 3) {
      const vals = active.map((idx) => a[idx]);
      const { mean: mu, std: sigma } = meanAndSampleStd(vals);
      lastMean = mu;
      if (!(sigma > 0) || !Number.isFinite(sigma)) {
        lastHalf = 0;
        break;
      }
      let bestPos = 0;
      let maxDev = Math.abs(vals[0] - mu);
      for (let k = 1; k < vals.length; k++) {
        const d = Math.abs(vals[k] - mu);
        if (d > maxDev) {
          maxDev = d;
          bestPos = k;
        }
      }
      const N = active.length;
      const tVal = studentTQuantile(1 - alpha / (2 * N), N - 2);
      const t2 = tVal * tVal;
      const gCrit = ((N - 1) / Math.sqrt(N)) * Math.sqrt(t2 / (N - 2 + t2));
      lastHalf = gCrit * sigma;
      if (maxDev / sigma > gCrit) {
        mask[active[bestPos]] = true;
        active.splice(bestPos, 1);
      } else {
        break;
      }
    }
    fillUniform(lastMean, lastMean - lastHalf, lastMean + lastHalf);
    return { mask, lower, upper, center };
  }

  if (method === 'gesd') {
    const alpha = opts?.thresholdFactor ?? 0.05;
    if (!(alpha > 0 && alpha < 1)) {
      throw new RangeError('isoutlier: "gesd" thresholdFactor (alpha) must lie in (0, 1)');
    }
    const defaultMax = Math.min(Math.max(1, Math.ceil(0.1 * m)), Math.max(0, m - 2));
    const maxOut = opts?.maxNumOutliers ?? defaultMax;
    if (!Number.isInteger(maxOut) || maxOut < 0) {
      throw new RangeError('isoutlier: maxNumOutliers must be a non-negative integer');
    }

    const active = validIdx.slice();
    const removedIdx: number[] = [];
    const statsR: number[] = [];
    const lambdas: number[] = [];
    const means: number[] = [];
    const halfs: number[] = [];

    const limit = Math.min(maxOut, Math.max(0, m - 2));
    for (let step = 0; step < limit && active.length >= 3; step++) {
      const vals = active.map((idx) => a[idx]);
      const { mean: mu, std: sigma } = meanAndSampleStd(vals);
      if (!(sigma > 0) || !Number.isFinite(sigma)) break;
      let bestPos = 0;
      let maxDev = Math.abs(vals[0] - mu);
      for (let k = 1; k < vals.length; k++) {
        const d = Math.abs(vals[k] - mu);
        if (d > maxDev) {
          maxDev = d;
          bestPos = k;
        }
      }
      const N = active.length;
      const p = 1 - alpha / (2 * N);
      const tVal = studentTQuantile(p, N - 2);
      const t2 = tVal * tVal;
      const lam = ((N - 1) * tVal) / Math.sqrt((N - 2 + t2) * N);
      removedIdx.push(active[bestPos]);
      statsR.push(maxDev / sigma);
      lambdas.push(lam);
      means.push(mu);
      halfs.push(lam * sigma);
      active.splice(bestPos, 1);
    }

    let kStar = -1;
    for (let k = 0; k < statsR.length; k++) {
      if (statsR[k] > lambdas[k]) kStar = k;
    }
    for (let k = 0; k <= kStar; k++) {
      mask[removedIdx[k]] = true;
    }

    const cleanVals = validIdx.filter((idx) => !mask[idx]).map((idx) => a[idx]);
    const finalStats = meanAndSampleStd(cleanVals.length > 0 ? cleanVals : validVals);
    const refHalf = kStar >= 0 ? halfs[kStar] : (halfs[0] ?? 3 * finalStats.std);
    const refMean = kStar >= 0 ? means[kStar] : finalStats.mean;
    fillUniform(refMean, refMean - refHalf, refMean + refHalf);
    return { mask, lower, upper, center };
  }

  throw new TypeError(`isoutlier: unknown method "${String(method)}"`);
}

/**
 * Detect outliers in a 1-D vector or 2-D matrix (`isoutlier`, MATLAB R2026b parity).
 *
 * Supported methods:
 * - `'median'` (default): > 3 scaled MAD from median (`c = 1.482602218505602`)
 * - `'mean'`: > 3 sample standard deviations from mean
 * - `'quartiles'`: outside `[Q1 - 1.5*IQR, Q3 + 1.5*IQR]`
 * - `'grubbs'`: iterative Grubbs' test at significance level `alpha` (default `0.05`)
 * - `'gesd'`: Rosner's Generalized Extreme Studentized Deviate test
 * - `'percentiles'`: outside `[P_lo, P_hi]`
 * - `'movmedian'` / `'movmean'`: sliding-window outlier detection (requires `opts.window`)
 *
 * `NaN` entries are ignored when estimating thresholds and are never flagged as outliers.
 *
 * @param x - 1-D numeric array, `Float64Array`, or 2-D numeric matrix.
 * @param method - Detection method (default `'median'`).
 * @param opts - Optional {@link OutlierOptions}.
 * @returns Logical mask matching the shape of `x`.
 * @throws TypeError if `x` or `method` is invalid.
 */
export function isoutlier(x: NumericVec, method?: OutlierMethod, opts?: OutlierOptions): boolean[];
export function isoutlier(
  x: readonly (readonly number[])[],
  method?: OutlierMethod,
  opts?: OutlierOptions
): boolean[][];
export function isoutlier(
  x: NumericVec | readonly (readonly number[])[],
  method: OutlierMethod = 'median',
  opts?: OutlierOptions
): boolean[] | boolean[][] {
  if (is2DNumeric(x)) {
    const mat = toNumberMatrix2D('isoutlier', x);
    const rows = mat.length;
    const cols = mat[0].length;
    const dim = opts?.dim ?? 0;
    if (dim === 1) {
      return mat.map((row) => detectOutliers1D(row, method, opts).mask);
    }
    if (dim === 0) {
      const out: boolean[][] = Array.from({ length: rows }, () => new Array<boolean>(cols));
      for (let c = 0; c < cols; c++) {
        const col = new Array<number>(rows);
        for (let r = 0; r < rows; r++) col[r] = mat[r][c];
        const m = detectOutliers1D(col, method, opts).mask;
        for (let r = 0; r < rows; r++) out[r][c] = m[r];
      }
      return out;
    }
    throw new RangeError('isoutlier: dim must be 0 (columns) or 1 (rows)');
  }
  if (!is1DNumeric(x)) {
    throw new TypeError('isoutlier: input must be a numeric array or Float64Array');
  }
  return detectOutliers1D(toNumberArray1D('isoutlier', x), method, opts).mask;
}

function fillOutliers1D(
  a: readonly number[],
  fillMethod: FillOutliersMethod,
  findMethod: OutlierMethod,
  opts?: OutlierOptions
): number[] {
  const analysis = detectOutliers1D(a, findMethod, opts);
  const { mask, lower, upper, center } = analysis;
  const n = a.length;

  if (typeof fillMethod === 'number') {
    return a.map((v, i) => (mask[i] ? fillMethod : v));
  }
  if (fillMethod === 'center') {
    return a.map((v, i) => (mask[i] ? center[i] : v));
  }
  if (fillMethod === 'clip') {
    const out = a.slice();
    for (let i = 0; i < n; i++) {
      if (!mask[i]) continue;
      if (a[i] > upper[i]) out[i] = upper[i];
      else if (a[i] < lower[i]) out[i] = lower[i];
    }
    return out;
  }
  return fillmissing(a, fillMethod, {
    missingLocations: mask,
    samplePoints: opts?.samplePoints,
    window: opts?.window,
  });
}

/**
 * Detect and replace outliers in a 1-D vector or 2-D matrix (`filloutliers`,
 * MATLAB R2026b parity).
 *
 * @param x - 1-D numeric array, `Float64Array`, or 2-D numeric matrix.
 * @param fillMethod - Replacement method: `'center'`, `'clip'`, numeric constant, or any {@link FillMissingMethod}.
 * @param findMethod - Outlier detection method (default `'median'`).
 * @param opts - Optional {@link OutlierOptions}.
 * @returns Array with detected outliers replaced, preserving the shape of `x`.
 */
export function filloutliers(
  x: NumericVec,
  fillMethod: FillOutliersMethod,
  findMethod?: OutlierMethod,
  opts?: OutlierOptions
): number[];
export function filloutliers(
  x: readonly (readonly number[])[],
  fillMethod: FillOutliersMethod,
  findMethod?: OutlierMethod,
  opts?: OutlierOptions
): number[][];
export function filloutliers(
  x: NumericVec | readonly (readonly number[])[],
  fillMethod: FillOutliersMethod,
  findMethod: OutlierMethod = 'median',
  opts?: OutlierOptions
): number[] | number[][] {
  if (is2DNumeric(x)) {
    const mat = toNumberMatrix2D('filloutliers', x);
    const rows = mat.length;
    const cols = mat[0].length;
    const dim = opts?.dim ?? 0;
    if (dim === 1) {
      return mat.map((row) => fillOutliers1D(row, fillMethod, findMethod, opts));
    }
    if (dim === 0) {
      const out: number[][] = Array.from({ length: rows }, () => new Array<number>(cols));
      for (let c = 0; c < cols; c++) {
        const col = new Array<number>(rows);
        for (let r = 0; r < rows; r++) col[r] = mat[r][c];
        const filled = fillOutliers1D(col, fillMethod, findMethod, opts);
        for (let r = 0; r < rows; r++) out[r][c] = filled[r];
      }
      return out;
    }
    throw new RangeError('filloutliers: dim must be 0 (columns) or 1 (rows)');
  }
  if (!is1DNumeric(x)) {
    throw new TypeError('filloutliers: input must be a numeric array or Float64Array');
  }
  return fillOutliers1D(toNumberArray1D('filloutliers', x), fillMethod, findMethod, opts);
}

/**
 * Remove outliers from a 1-D vector or rows/columns containing outliers from a
 * 2-D matrix (`rmoutliers`, MATLAB R2026b parity).
 *
 * @param x - 1-D numeric array, `Float64Array`, or 2-D numeric matrix.
 * @param method - Outlier detection method (default `'median'`).
 * @param opts - Optional {@link RemoveOutliersOptions}.
 * @returns Filtered array with outliers removed.
 */
export function rmoutliers(
  x: NumericVec,
  method?: OutlierMethod,
  opts?: RemoveOutliersOptions
): number[];
export function rmoutliers(
  x: readonly (readonly number[])[],
  method?: OutlierMethod,
  opts?: RemoveOutliersOptions
): number[][];
export function rmoutliers(
  x: NumericVec | readonly (readonly number[])[],
  method: OutlierMethod = 'median',
  opts?: RemoveOutliersOptions
): number[] | number[][] {
  const minOut = opts?.minNumOutliers ?? 1;
  if (!Number.isInteger(minOut) || minOut < 1) {
    throw new RangeError('rmoutliers: minNumOutliers must be a positive integer');
  }
  if (is2DNumeric(x)) {
    const mat = toNumberMatrix2D('rmoutliers', x);
    const rows = mat.length;
    const cols = mat[0].length;
    const dim = opts?.dim ?? 0;
    const mask = isoutlier(mat, method, { ...opts, dim });
    if (dim === 0) {
      const kept: number[][] = [];
      for (let r = 0; r < rows; r++) {
        let cnt = 0;
        for (let c = 0; c < cols; c++) if (mask[r][c]) cnt++;
        if (cnt < minOut) kept.push(mat[r].slice());
      }
      return kept;
    }
    if (dim === 1) {
      const keepCol = new Uint8Array(cols);
      for (let c = 0; c < cols; c++) {
        let cnt = 0;
        for (let r = 0; r < rows; r++) if (mask[r][c]) cnt++;
        keepCol[c] = cnt < minOut ? 1 : 0;
      }
      return mat.map((row) => row.filter((_, c) => keepCol[c] === 1));
    }
    throw new RangeError('rmoutliers: dim must be 0 (rows) or 1 (columns)');
  }
  if (!is1DNumeric(x)) {
    throw new TypeError('rmoutliers: input must be a numeric array or Float64Array');
  }
  const arr = toNumberArray1D('rmoutliers', x);
  const mask = detectOutliers1D(arr, method, opts).mask;
  return arr.filter((_, i) => !mask[i]);
}

// ============================================================================
// Changepoint Detection (ischange — exact PELT / optimal segmented DP)
// ============================================================================

function isChange1D(a: readonly number[], method: ChangeMethod, opts?: IsChangeOptions): boolean[] {
  const n = a.length;
  const mask = new Array<boolean>(n).fill(false);
  if (n < 2) return mask;

  if (opts?.threshold !== undefined && opts?.maxNumChanges !== undefined) {
    throw new RangeError('ischange: threshold and maxNumChanges cannot both be specified');
  }

  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(a[i])) {
      throw new RangeError('ischange: input must contain only finite numbers');
    }
  }

  let t: number[];
  if (opts?.samplePoints !== undefined) {
    if (opts.samplePoints.length !== n) {
      throw new RangeError('ischange: samplePoints length must match input length');
    }
    t = Array.from(opts.samplePoints);
    for (let i = 1; i < n; i++) {
      if (!(t[i] > t[i - 1])) {
        throw new RangeError('ischange: samplePoints must be strictly increasing');
      }
    }
  } else {
    t = Array.from({ length: n }, (_, i) => i);
  }

  const defaultMinDist = method === 'mean' ? 1 : 2;
  const minDist = opts?.minDistance ?? defaultMinDist;
  if (!Number.isInteger(minDist) || minDist < defaultMinDist) {
    throw new RangeError(
      `ischange: minDistance for "${method}" must be an integer >= ${defaultMinDist}`
    );
  }
  if (n < 2 * minDist) return mask;

  // Center y and t for numerical stability in prefix sums
  let yMean = 0;
  let tMean = 0;
  for (let i = 0; i < n; i++) {
    yMean += a[i];
    tMean += t[i];
  }
  yMean /= n;
  tMean /= n;

  const sy = new Float64Array(n + 1);
  const sy2 = new Float64Array(n + 1);
  const st = new Float64Array(n + 1);
  const st2 = new Float64Array(n + 1);
  const sty = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    const dy = a[i] - yMean;
    const dt = t[i] - tMean;
    sy[i + 1] = sy[i] + dy;
    sy2[i + 1] = sy2[i] + dy * dy;
    st[i + 1] = st[i] + dt;
    st2[i + 1] = st2[i] + dt * dt;
    sty[i + 1] = sty[i] + dt * dy;
  }

  const globalVar = Math.max(0, sy2[n] / n);
  const varFloor = Math.max(1e-15 * Math.max(globalVar, 1), 1e-30);

  const segCost = (start: number, end: number): number => {
    const L = end - start;
    if (L <= 0) return Infinity;
    const sumY = sy[end] - sy[start];
    const sumY2 = sy2[end] - sy2[start];
    const ssd = Math.max(0, sumY2 - (sumY * sumY) / L);

    if (method === 'mean') {
      return ssd;
    }
    if (method === 'variance') {
      if (L < 2) return Infinity;
      const v = Math.max(ssd / L, varFloor);
      return L * Math.log(v);
    }
    if (method === 'linear') {
      if (L < 2) return Infinity;
      const sumT = st[end] - st[start];
      const sumT2 = st2[end] - st2[start];
      const sumTY = sty[end] - sty[start];
      const sxx = sumT2 - (sumT * sumT) / L;
      const sxy = sumTY - (sumT * sumY) / L;
      if (sxx <= 1e-15) return ssd;
      return Math.max(0, ssd - (sxy * sxy) / sxx);
    }
    throw new TypeError(`ischange: unknown method "${String(method)}"`);
  };

  if (method !== 'mean' && method !== 'variance' && method !== 'linear') {
    throw new TypeError(`ischange: unknown method "${String(method)}"`);
  }

  const totalCost = segCost(0, n);
  if (method !== 'variance' && totalCost <= 1e-15) return mask;

  // Exact K-segment DP when maxNumChanges is specified
  if (opts?.maxNumChanges !== undefined) {
    const maxK = opts.maxNumChanges;
    if (!Number.isInteger(maxK) || maxK < 0) {
      throw new RangeError('ischange: maxNumChanges must be a non-negative integer');
    }
    if (maxK === 0) return mask;
    const maxSegs = Math.min(maxK + 1, Math.floor(n / minDist));
    // dpPrev[b] = min cost of partitioning [0, b) into s segments
    let dpPrev = new Float64Array(n + 1).fill(Infinity);
    for (let b = minDist; b <= n; b++) dpPrev[b] = segCost(0, b);

    const prevSplit: Int32Array[] = [];
    let bestNumSegs = 1;
    let bestCost = dpPrev[n];

    for (let segs = 2; segs <= maxSegs; segs++) {
      const dpCur = new Float64Array(n + 1).fill(Infinity);
      const splitCur = new Int32Array(n + 1).fill(-1);
      const minB = segs * minDist;
      for (let b = minB; b <= n; b++) {
        let best = Infinity;
        let bestA = -1;
        const maxA = b - minDist;
        const minA = (segs - 1) * minDist;
        for (let aIdx = minA; aIdx <= maxA; aIdx++) {
          const prevVal = dpPrev[aIdx];
          if (prevVal === Infinity) continue;
          const cand = prevVal + segCost(aIdx, b);
          if (cand < best) {
            best = cand;
            bestA = aIdx;
          }
        }
        dpCur[b] = best;
        splitCur[b] = bestA;
      }
      prevSplit.push(splitCur);
      dpPrev = dpCur;
      if (dpCur[n] < bestCost - 1e-10 * Math.max(Math.abs(totalCost), 1)) {
        bestCost = dpCur[n];
        bestNumSegs = segs;
      }
    }

    // Backtrack changepoints for bestNumSegs
    let cur = n;
    for (let s = bestNumSegs - 2; s >= 0; s--) {
      const cp = prevSplit[s][cur];
      if (cp > 0 && cp < n) mask[cp] = true;
      cur = cp;
    }
    return mask;
  }

  // Penalized optimal partitioning (PELT)
  const threshold = opts?.threshold ?? 1;
  if (typeof threshold !== 'number' || !Number.isFinite(threshold) || threshold < 0) {
    throw new RangeError('ischange: threshold must be a non-negative finite number');
  }

  let penalty: number;
  if (method === 'variance') {
    penalty = threshold * 2 * Math.log(n);
  } else if (method === 'mean') {
    // Robust first-difference noise scale estimate
    const diffs = new Array<number>(n - 1);
    for (let i = 0; i < n - 1; i++) diffs[i] = Math.abs(a[i + 1] - a[i]);
    diffs.sort((p, q) => p - q);
    const madDiff = medianOfSorted(diffs);
    const sigmaHat = (SCALED_MAD_FACTOR * madDiff) / Math.SQRT2;
    if (sigmaHat > 1e-12 * Math.sqrt(globalVar)) {
      penalty = threshold * 3 * sigmaHat * sigmaHat * Math.log(n);
    } else {
      // Noiseless piecewise-constant signal fallback
      penalty = threshold * 0.5 * globalVar;
    }
  } else {
    // Linear: robust second-difference noise scale estimate
    let sigmaHat = 0;
    if (n >= 3) {
      const d2 = new Array<number>(n - 2);
      for (let i = 0; i < n - 2; i++) d2[i] = Math.abs(a[i + 2] - 2 * a[i + 1] + a[i]);
      d2.sort((p, q) => p - q);
      sigmaHat = (SCALED_MAD_FACTOR * medianOfSorted(d2)) / Math.sqrt(6);
    }
    if (sigmaHat > 1e-12 * Math.sqrt(globalVar)) {
      penalty = threshold * 4 * sigmaHat * sigmaHat * Math.log(n);
    } else {
      penalty = threshold * 0.05 * totalCost;
    }
  }

  const F = new Float64Array(n + 1).fill(Infinity);
  const lastCp = new Int32Array(n + 1).fill(0);
  F[0] = -penalty;

  // Candidate set for PELT pruning (valid for non-negative additive costs: mean & linear)
  const canPrune = method === 'mean' || method === 'linear';
  let candidates: number[] = [0];

  for (let b = minDist; b <= n; b++) {
    if (b >= 2 * minDist && F[b - minDist] < Infinity) {
      candidates.push(b - minDist);
    }
    let bestVal = Infinity;
    let bestA = 0;
    for (let ci = 0; ci < candidates.length; ci++) {
      const aIdx = candidates[ci];
      if (b - aIdx < minDist) continue;
      const cand = F[aIdx] + segCost(aIdx, b) + penalty;
      if (cand < bestVal) {
        bestVal = cand;
        bestA = aIdx;
      }
    }
    F[b] = bestVal;
    lastCp[b] = bestA;

    if (canPrune) {
      const kept: number[] = [];
      for (let ci = 0; ci < candidates.length; ci++) {
        const aIdx = candidates[ci];
        if (b - aIdx < minDist || F[aIdx] + segCost(aIdx, b) <= bestVal + 1e-12) {
          kept.push(aIdx);
        }
      }
      candidates = kept;
    }
  }

  let cur = lastCp[n];
  while (cur > 0) {
    mask[cur] = true;
    cur = lastCp[cur];
  }
  return mask;
}

/**
 * Find abrupt changepoints in a 1-D series or 2-D matrix (`ischange`, MATLAB R2026b parity).
 *
 * Uses optimal dynamic programming / PELT to partition the input into segments
 * minimizing segment cost plus penalty. Supported methods are `'mean'` (default),
 * `'variance'`, and `'linear'` (changes in slope and intercept).
 *
 * @param x - 1-D numeric array, `Float64Array`, or 2-D numeric matrix.
 * @param method - Changepoint statistic: `'mean'` (default), `'variance'`, or `'linear'`.
 * @param opts - Optional {@link IsChangeOptions}.
 * @returns Logical mask where `true` marks the start of each new regime (`mask[0]` is `false`).
 */
export function ischange(x: NumericVec, method?: ChangeMethod, opts?: IsChangeOptions): boolean[];
export function ischange(
  x: readonly (readonly number[])[],
  method?: ChangeMethod,
  opts?: IsChangeOptions
): boolean[][];
export function ischange(
  x: NumericVec | readonly (readonly number[])[],
  method: ChangeMethod = 'mean',
  opts?: IsChangeOptions
): boolean[] | boolean[][] {
  if (is2DNumeric(x)) {
    const mat = toNumberMatrix2D('ischange', x);
    const rows = mat.length;
    const cols = mat[0].length;
    const dim = opts?.dim ?? 0;
    if (dim === 1) {
      return mat.map((row) => isChange1D(row, method, opts));
    }
    if (dim === 0) {
      const out: boolean[][] = Array.from({ length: rows }, () => new Array<boolean>(cols));
      for (let c = 0; c < cols; c++) {
        const col = new Array<number>(rows);
        for (let r = 0; r < rows; r++) col[r] = mat[r][c];
        const m = isChange1D(col, method, opts);
        for (let r = 0; r < rows; r++) out[r][c] = m[r];
      }
      return out;
    }
    throw new RangeError('ischange: dim must be 0 (columns) or 1 (rows)');
  }
  if (!is1DNumeric(x)) {
    throw new TypeError('ischange: input must be a numeric array or Float64Array');
  }
  return isChange1D(toNumberArray1D('ischange', x), method, opts);
}

// ============================================================================
// 1-D Local Extrema (islocalmax / islocalmin)
// ============================================================================

interface Plateau1D {
  start: number;
  end: number;
  rep: number;
  height: number;
  prominence: number;
}

function prominence1D(
  a: readonly number[],
  t: readonly number[],
  rep: number,
  win?: MovWindowSpec
): number {
  const n = a.length;
  const h = a[rep];
  let loBound = 0;
  let hiBound = n - 1;

  if (win !== undefined) {
    const ti = t[rep];
    const kb = typeof win === 'number' ? win / 2 : win[0];
    const kf = typeof win === 'number' ? win / 2 : win[1];
    while (loBound < rep && t[loBound] < ti - kb) loBound++;
    while (
      hiBound > rep &&
      (typeof win === 'number' ? t[hiBound] >= ti + kf : t[hiBound] > ti + kf)
    ) {
      hiBound--;
    }
  }

  let leftMin = h;
  let foundHigherLeft = false;
  for (let j = rep - 1; j >= loBound; j--) {
    const v = a[j];
    if (Number.isNaN(v)) continue;
    if (v > h) {
      foundHigherLeft = true;
      break;
    }
    if (v < leftMin) leftMin = v;
  }

  let rightMin = h;
  let foundHigherRight = false;
  for (let j = rep + 1; j <= hiBound; j++) {
    const v = a[j];
    if (Number.isNaN(v)) continue;
    if (v > h) {
      foundHigherRight = true;
      break;
    }
    if (v < rightMin) rightMin = v;
  }

  if (!foundHigherLeft && !foundHigherRight) {
    return h - Math.min(leftMin, rightMin);
  }
  return h - Math.max(leftMin, rightMin);
}

function localMax1D(fnName: string, x: NumericVec, opts?: LocalExtremaOptions): boolean[] {
  if (!is1DNumeric(x)) {
    throw new TypeError(`${fnName}: input must be a 1-D numeric array or Float64Array`);
  }
  const a = toNumberArray1D(fnName, x);
  const n = a.length;
  const mask = new Array<boolean>(n).fill(false);
  if (n < 3) return mask;

  const flatSel: FlatSelection = opts?.flatSelection ?? 'center';
  if (flatSel !== 'center' && flatSel !== 'first' && flatSel !== 'last' && flatSel !== 'all') {
    throw new TypeError(`${fnName}: flatSelection must be "center", "first", "last", or "all"`);
  }
  const minProm = opts?.minProminence ?? 0;
  const minSep = opts?.minSeparation ?? 0;
  const maxExtrema = opts?.maxNumExtrema ?? Infinity;
  if (!(minProm >= 0)) throw new RangeError(`${fnName}: minProminence must be >= 0`);
  if (!(minSep >= 0)) throw new RangeError(`${fnName}: minSeparation must be >= 0`);
  if (maxExtrema !== Infinity && (!Number.isInteger(maxExtrema) || maxExtrema < 1)) {
    throw new RangeError(`${fnName}: maxNumExtrema must be a positive integer or Infinity`);
  }

  let t: number[];
  if (opts?.samplePoints !== undefined) {
    if (opts.samplePoints.length !== n) {
      throw new RangeError(`${fnName}: samplePoints length must match input length`);
    }
    t = Array.from(opts.samplePoints);
    for (let i = 1; i < n; i++) {
      if (!(t[i] > t[i - 1])) {
        throw new RangeError(`${fnName}: samplePoints must be strictly increasing`);
      }
    }
  } else {
    t = Array.from({ length: n }, (_, i) => i);
  }

  // Build compacted list of non-NaN indices so NaNs are skipped transparently (MATLAB behavior)
  const valid: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!Number.isNaN(a[i])) valid.push(i);
  }
  const m = valid.length;
  if (m < 3) return mask;

  let plateaus: Plateau1D[] = [];
  let vi = 1;
  while (vi < m - 1) {
    const idx = valid[vi];
    const prevIdx = valid[vi - 1];
    if (a[prevIdx] < a[idx]) {
      let vEnd = vi;
      while (vEnd + 1 < m && a[valid[vEnd + 1]] === a[idx]) vEnd++;
      if (vEnd + 1 < m && a[valid[vEnd + 1]] < a[idx]) {
        const start = valid[vi];
        const end = valid[vEnd];
        const repIdx = valid[vi + Math.floor((vEnd - vi) / 2)];
        const prom = prominence1D(a, t, repIdx, opts?.prominenceWindow);
        plateaus.push({ start, end, rep: repIdx, height: a[idx], prominence: prom });
      }
      vi = vEnd + 1;
    } else {
      vi++;
    }
  }

  // Filter by MinProminence
  if (minProm > 0) {
    plateaus = plateaus.filter((p) => p.prominence >= minProm);
  }

  // Thin by MinSeparation (MATLAB: greedily keep most prominent peak first)
  if (minSep > 0 && plateaus.length > 1) {
    const order = plateaus
      .map((_, idx) => idx)
      .sort(
        (p, q) =>
          plateaus[q].prominence - plateaus[p].prominence ||
          plateaus[q].height - plateaus[p].height ||
          plateaus[p].rep - plateaus[q].rep
      );
    const keep = new Uint8Array(plateaus.length).fill(1);
    for (const idx of order) {
      if (keep[idx] === 0) continue;
      const ti = t[plateaus[idx].rep];
      for (let j = 0; j < plateaus.length; j++) {
        if (j !== idx && keep[j] === 1 && Math.abs(t[plateaus[j].rep] - ti) < minSep) {
          keep[j] = 0;
        }
      }
    }
    plateaus = plateaus.filter((_, idx) => keep[idx] === 1);
  }

  // Cap by MaxNumExtrema (most prominent)
  if (plateaus.length > maxExtrema) {
    const sorted = plateaus
      .slice()
      .sort((p, q) => q.prominence - p.prominence || q.height - p.height || p.rep - q.rep)
      .slice(0, maxExtrema);
    plateaus = sorted;
  }

  // Mark logical output according to flatSelection
  for (const p of plateaus) {
    if (flatSel === 'all') {
      for (let i = p.start; i <= p.end; i++) {
        if (!Number.isNaN(a[i]) && a[i] === p.height) mask[i] = true;
      }
    } else if (flatSel === 'first') {
      mask[p.start] = true;
    } else if (flatSel === 'last') {
      mask[p.end] = true;
    } else {
      mask[p.rep] = true;
    }
  }
  return mask;
}

/**
 * Find local maxima of a 1-D vector as a logical mask (`islocalmax`, MATLAB R2026b parity).
 *
 * Supports `flatSelection` (`'center'`, `'first'`, `'last'`, `'all'`),
 * `minProminence`, `prominenceWindow`, `minSeparation`, `maxNumExtrema`, and
 * `samplePoints`.
 *
 * @param x - Input 1-D numeric array or `Float64Array`.
 * @param opts - Optional {@link LocalExtremaOptions}.
 * @returns Logical array of the same length as `x`.
 */
export function islocalmax(x: NumericVec, opts?: LocalExtremaOptions): boolean[] {
  return localMax1D('islocalmax', x, opts);
}

/**
 * Find local minima of a 1-D vector as a logical mask (`islocalmin`, MATLAB R2026b parity).
 *
 * Exact dual of {@link islocalmax} on `-x`, supporting identical options.
 *
 * @param x - Input 1-D numeric array or `Float64Array`.
 * @param opts - Optional {@link LocalExtremaOptions}.
 * @returns Logical array of the same length as `x`.
 */
export function islocalmin(x: NumericVec, opts?: LocalExtremaOptions): boolean[] {
  if (!is1DNumeric(x)) {
    throw new TypeError('islocalmin: input must be a 1-D numeric array or Float64Array');
  }
  const neg = toNumberArray1D('islocalmin', x).map((v) => -v);
  return localMax1D('islocalmin', neg, opts);
}

// ============================================================================
// 2-D Local Extrema (islocalmax2 / islocalmin2)
// ============================================================================

interface Plateau2D {
  cells: [number, number][];
  repRow: number;
  repCol: number;
  height: number;
  prominence: number;
}

function neighborsOf(
  r: number,
  c: number,
  rows: number,
  cols: number,
  conn: 4 | 8
): [number, number][] {
  const dirs: readonly [number, number][] =
    conn === 8
      ? [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
          [-1, -1],
          [-1, 1],
          [1, -1],
          [1, 1],
        ]
      : [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ];
  const out: [number, number][] = [];
  for (let i = 0; i < dirs.length; i++) {
    const nr = r + dirs[i][0];
    const nc = c + dirs[i][1];
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push([nr, nc]);
  }
  return out;
}

/** Exact 2-D topological prominence via descending Union-Find (0-D persistent homology). */
function compute2DProminences(
  mat: readonly (readonly number[])[],
  r0: number,
  r1: number,
  c0: number,
  c1: number,
  conn: 4 | 8
): Map<number, number> {
  const hRows = r1 - r0 + 1;
  const hCols = c1 - c0 + 1;
  const total = hRows * hCols;
  const colsFull = mat[0].length;

  const order: number[] = [];
  let minVal = Infinity;
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const v = mat[r][c];
      if (!Number.isNaN(v)) {
        order.push((r - r0) * hCols + (c - c0));
        if (v < minVal) minVal = v;
      }
    }
  }

  const valAt = (localIdx: number): number => {
    const lr = Math.floor(localIdx / hCols);
    const lc = localIdx - lr * hCols;
    return mat[r0 + lr][c0 + lc];
  };

  order.sort((a, b) => valAt(b) - valAt(a) || a - b);

  const parent = new Int32Array(total).fill(-1);
  const peakIdx = new Int32Array(total).fill(-1);
  const peakHeight = new Float64Array(total).fill(-Infinity);
  const prominence = new Float64Array(total).fill(0);

  const find = (u: number): number => {
    let root = u;
    while (parent[root] !== root) root = parent[root];
    let cur = u;
    while (parent[cur] !== root) {
      const nxt = parent[cur];
      parent[cur] = root;
      cur = nxt;
    }
    return root;
  };

  for (let oi = 0; oi < order.length; oi++) {
    const u = order[oi];
    const h = valAt(u);
    parent[u] = u;
    peakIdx[u] = u;
    peakHeight[u] = h;

    const lr = Math.floor(u / hCols);
    const lc = u - lr * hCols;
    const nbrs = neighborsOf(lr, lc, hRows, hCols, conn);

    const roots = new Set<number>();
    for (let k = 0; k < nbrs.length; k++) {
      const nb = nbrs[k][0] * hCols + nbrs[k][1];
      if (parent[nb] !== -1) roots.add(find(nb));
    }
    if (roots.size === 0) continue;

    // Choose surviving root with highest peak (ties broken by smallest index)
    let bestRoot = u;
    for (const rt of roots) {
      if (
        peakHeight[rt] > peakHeight[bestRoot] ||
        (peakHeight[rt] === peakHeight[bestRoot] && peakIdx[rt] < peakIdx[bestRoot])
      ) {
        bestRoot = rt;
      }
    }

    // Merge u and all neighboring components into bestRoot; dying peaks record prominence
    if (bestRoot !== u) {
      parent[u] = bestRoot;
    }
    for (const rt of roots) {
      if (rt === bestRoot) continue;
      prominence[peakIdx[rt]] = peakHeight[rt] - h;
      parent[rt] = bestRoot;
    }
  }

  // Global maximum component(s) that never died receive height - minVal
  const result = new Map<number, number>();
  for (let oi = 0; oi < order.length; oi++) {
    const u = order[oi];
    if (parent[u] === u && peakIdx[u] >= 0) {
      prominence[peakIdx[u]] = peakHeight[u] - minVal;
    }
  }
  for (let oi = 0; oi < order.length; oi++) {
    const u = order[oi];
    if (prominence[u] > 0) {
      const lr = Math.floor(u / hCols);
      const lc = u - lr * hCols;
      result.set((r0 + lr) * colsFull + (c0 + lc), prominence[u]);
    }
  }
  return result;
}

function localMax2D(
  fnName: string,
  A: readonly (readonly number[])[],
  opts?: LocalExtrema2Options
): boolean[][] {
  if (!Array.isArray(A)) {
    throw new TypeError(`${fnName}: input must be a 2-D numeric array`);
  }
  const mat = toNumberMatrix2D(fnName, A);
  const rows = mat.length;
  if (rows === 0) return [];
  const cols = mat[0].length;
  const mask: boolean[][] = Array.from({ length: rows }, () =>
    new Array<boolean>(cols).fill(false)
  );
  if (rows < 3 || cols < 3) return mask;

  const flatSel: FlatSelection = opts?.flatSelection ?? 'center';
  if (flatSel !== 'center' && flatSel !== 'first' && flatSel !== 'last' && flatSel !== 'all') {
    throw new TypeError(`${fnName}: flatSelection must be "center", "first", "last", or "all"`);
  }
  const conn: 4 | 8 = opts?.connectivity ?? 4;
  if (conn !== 4 && conn !== 8) {
    throw new RangeError(`${fnName}: connectivity must be 4 or 8`);
  }
  const minProm = opts?.minProminence ?? 0;
  const maxExtrema = opts?.maxNumExtrema ?? Infinity;
  if (!(minProm >= 0)) throw new RangeError(`${fnName}: minProminence must be >= 0`);
  if (maxExtrema !== Infinity && (!Number.isInteger(maxExtrema) || maxExtrema < 1)) {
    throw new RangeError(`${fnName}: maxNumExtrema must be a positive integer or Infinity`);
  }

  const rowCoords =
    opts?.samplePoints !== undefined
      ? Array.from(opts.samplePoints[0])
      : Array.from({ length: rows }, (_, i) => i);
  const colCoords =
    opts?.samplePoints !== undefined
      ? Array.from(opts.samplePoints[1])
      : Array.from({ length: cols }, (_, j) => j);
  if (rowCoords.length !== rows || colCoords.length !== cols) {
    throw new RangeError(`${fnName}: samplePoints lengths must match matrix dimensions`);
  }

  // BFS flood-fill connected equal-height components
  const visited = new Uint8Array(rows * cols);
  let plateaus: Plateau2D[] = [];

  for (let r = 1; r < rows - 1; r++) {
    for (let c = 1; c < cols - 1; c++) {
      const idx = r * cols + c;
      if (visited[idx] === 1) continue;
      const h = mat[r][c];
      if (Number.isNaN(h)) continue;

      const queue: [number, number][] = [[r, c]];
      visited[idx] = 1;
      const cells: [number, number][] = [];
      let isPeak = true;
      let touchesBorder = false;

      for (let q = 0; q < queue.length; q++) {
        const [cr, cc] = queue[q];
        cells.push([cr, cc]);
        if (cr === 0 || cr === rows - 1 || cc === 0 || cc === cols - 1) touchesBorder = true;
        const nbrs = neighborsOf(cr, cc, rows, cols, conn);
        for (let k = 0; k < nbrs.length; k++) {
          const [nr, nc] = nbrs[k];
          const nv = mat[nr][nc];
          if (Number.isNaN(nv)) continue;
          if (nv > h) {
            isPeak = false;
          } else if (nv === h) {
            const nIdx = nr * cols + nc;
            if (visited[nIdx] === 0) {
              visited[nIdx] = 1;
              queue.push([nr, nc]);
            }
          }
        }
      }

      if (!isPeak || touchesBorder) continue;

      // Sort cells in column-major linear order (MATLAB linear index) or row-major
      cells.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
      // Representative for 'center': cell closest to centroid
      let sumR = 0;
      let sumC = 0;
      for (const [cr, cc] of cells) {
        sumR += cr;
        sumC += cc;
      }
      const meanR = sumR / cells.length;
      const meanC = sumC / cells.length;
      let repRow = cells[0][0];
      let repCol = cells[0][1];
      let bestDist = Infinity;
      for (const [cr, cc] of cells) {
        const d2 = (cr - meanR) * (cr - meanR) + (cc - meanC) * (cc - meanC);
        if (d2 < bestDist) {
          bestDist = d2;
          repRow = cr;
          repCol = cc;
        }
      }
      plateaus.push({ cells, repRow, repCol, height: h, prominence: 0 });
    }
  }

  if (plateaus.length === 0) return mask;

  // Compute 2-D prominences (global or per-window)
  if (opts?.prominenceWindow === undefined) {
    const promMap = compute2DProminences(mat, 0, rows - 1, 0, cols - 1, conn);
    for (const p of plateaus) {
      let bestProm = 0;
      for (const [cr, cc] of p.cells) {
        const pr = promMap.get(cr * cols + cc) ?? 0;
        if (pr > bestProm) bestProm = pr;
      }
      p.prominence = bestProm;
    }
  } else {
    const pwR =
      typeof opts.prominenceWindow === 'number'
        ? Math.floor(opts.prominenceWindow / 2)
        : Math.floor(opts.prominenceWindow[0] / 2);
    const pwC =
      typeof opts.prominenceWindow === 'number'
        ? Math.floor(opts.prominenceWindow / 2)
        : Math.floor(opts.prominenceWindow[1] / 2);
    for (const p of plateaus) {
      const r0 = Math.max(0, p.repRow - pwR);
      const r1 = Math.min(rows - 1, p.repRow + pwR);
      const c0 = Math.max(0, p.repCol - pwC);
      const c1 = Math.min(cols - 1, p.repCol + pwC);
      const promMap = compute2DProminences(mat, r0, r1, c0, c1, conn);
      let bestProm = 0;
      for (const [cr, cc] of p.cells) {
        if (cr >= r0 && cr <= r1 && cc >= c0 && cc <= c1) {
          const pr = promMap.get(cr * cols + cc) ?? 0;
          if (pr > bestProm) bestProm = pr;
        }
      }
      p.prominence = bestProm;
    }
  }

  if (minProm > 0) {
    plateaus = plateaus.filter((p) => p.prominence >= minProm);
  }

  // MinSeparation (scalar Euclidean or [rowSep, colSep], keeping most prominent first)
  if (opts?.minSeparation !== undefined) {
    const sep = opts.minSeparation;
    const isScalarSep = typeof sep === 'number';
    const activeSep = isScalarSep ? sep > 0 : sep[0] > 0 || sep[1] > 0;
    if (activeSep && plateaus.length > 1) {
      const order = plateaus
        .map((_, idx) => idx)
        .sort(
          (a, b) =>
            plateaus[b].prominence - plateaus[a].prominence ||
            plateaus[b].height - plateaus[a].height
        );
      const keep = new Uint8Array(plateaus.length).fill(1);
      for (const idx of order) {
        if (keep[idx] === 0) continue;
        const rA = rowCoords[plateaus[idx].repRow];
        const cA = colCoords[plateaus[idx].repCol];
        for (let j = 0; j < plateaus.length; j++) {
          if (j === idx || keep[j] === 0) continue;
          const dr = Math.abs(rowCoords[plateaus[j].repRow] - rA);
          const dc = Math.abs(colCoords[plateaus[j].repCol] - cA);
          const tooClose = isScalarSep ? Math.hypot(dr, dc) < sep : dr < sep[0] && dc < sep[1];
          if (tooClose) keep[j] = 0;
        }
      }
      plateaus = plateaus.filter((_, idx) => keep[idx] === 1);
    }
  }

  if (plateaus.length > maxExtrema) {
    plateaus = plateaus
      .slice()
      .sort((a, b) => b.prominence - a.prominence || b.height - a.height)
      .slice(0, maxExtrema);
  }

  for (const p of plateaus) {
    if (flatSel === 'all') {
      for (const [cr, cc] of p.cells) mask[cr][cc] = true;
    } else if (flatSel === 'first') {
      mask[p.cells[0][0]][p.cells[0][1]] = true;
    } else if (flatSel === 'last') {
      const last = p.cells[p.cells.length - 1];
      mask[last[0]][last[1]] = true;
    } else {
      mask[p.repRow][p.repCol] = true;
    }
  }
  return mask;
}

/**
 * Find local maxima in a 2-D matrix (`islocalmax2`, MATLAB R2026b parity).
 *
 * Uses connected flat-plateau detection and exact 2-D topological prominence
 * via descending union-find.
 *
 * @param A - 2-D numeric matrix (`rows x cols`).
 * @param opts - Optional {@link LocalExtrema2Options}.
 * @returns 2-D logical mask of the same shape as `A`.
 */
export function islocalmax2(
  A: readonly (readonly number[])[],
  opts?: LocalExtrema2Options
): boolean[][] {
  return localMax2D('islocalmax2', A, opts);
}

/**
 * Find local minima in a 2-D matrix (`islocalmin2`, MATLAB R2026b parity).
 *
 * Exact dual of {@link islocalmax2} on `-A`, supporting identical options.
 *
 * @param A - 2-D numeric matrix (`rows x cols`).
 * @param opts - Optional {@link LocalExtrema2Options}.
 * @returns 2-D logical mask of the same shape as `A`.
 */
export function islocalmin2(
  A: readonly (readonly number[])[],
  opts?: LocalExtrema2Options
): boolean[][] {
  if (!Array.isArray(A)) {
    throw new TypeError('islocalmin2: input must be a 2-D numeric array');
  }
  const neg = toNumberMatrix2D('islocalmin2', A).map((row) => row.map((v) => -v));
  return localMax2D('islocalmin2', neg, opts);
}
