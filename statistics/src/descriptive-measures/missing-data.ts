/**
 * Missing-data detection, standardization, removal, 1-D/2-D interpolation/filling,
 * and interval range predicates (`ismissing`, `anymissing`, `standardizeMissing`,
 * `rmmissing`, `fillmissing`, `fillmissing2`, `isbetween`, `allbetween`) —
 * MATLAB R2026b parity.
 */
import { delaunay } from '@danielsimonjr/mathts-geometry';
import { solveDenseSquare } from './hist-detrend-ext.js';
import { medianOfSorted, movmean, movmedian, type MovWindowSpec } from './moving-window.js';

type NumericVec = readonly number[] | Float64Array;

/** Method for 1-D {@link fillmissing}. */
export type FillMissingMethod =
  | 'constant'
  | 'previous'
  | 'next'
  | 'nearest'
  | 'linear'
  | 'spline'
  | 'pchip'
  | 'makima'
  | 'movmean'
  | 'movmedian';

/** Method for 2-D {@link fillmissing2}. */
export type FillMissing2Method =
  'constant' | 'nearest' | 'linear' | 'v4' | 'cubic' | 'natural' | 'movmean' | 'movmedian';

/** Options for {@link rmmissing}. */
export interface RemoveMissingOptions {
  /** Axis for 2-D arrays: `0` removes rows (default), `1` removes columns. */
  dim?: 0 | 1;
  /** Minimum missing entries in a row/column required to drop it (default `1`). */
  minNumMissing?: number;
  /** Custom missing-value indicators. */
  indicators?: readonly unknown[];
}

/** Options for 1-D {@link fillmissing}. */
export interface FillMissingOptions {
  /** Constant fill value when `method === 'constant'`. */
  constant?: number;
  /** Window width when `method` is `'movmean'` or `'movmedian'`. */
  window?: MovWindowSpec;
  /** Strictly increasing sample points corresponding to elements of the input. */
  samplePoints?: readonly number[];
  /** Boundary extrapolation/fill behavior (`'extrap'`, `'nearest'`, `'previous'`, `'next'`, `'none'`, or numeric constant). */
  endValues?: 'extrap' | 'nearest' | 'previous' | 'next' | 'none' | number;
  /** Maximum gap width (in sample-point units) to fill; wider gaps remain missing. */
  maxGap?: number;
  /** Explicit boolean mask of locations to treat as missing (overrides `ismissing`). */
  missingLocations?: readonly boolean[];
  /** Axis for 2-D arrays: `0` fills down each column (default), `1` fills across each row. */
  dim?: 0 | 1;
}

/** Options for 2-D {@link fillmissing2}. */
export interface FillMissing2Options {
  /** Constant fill value when `method === 'constant'`. */
  constant?: number;
  /** Window width (scalar or `[rowWin, colWin]`) for `'movmean'` / `'movmedian'` (default `3`). */
  window?: number | readonly [number, number];
  /** Grid coordinate vectors `[rowCoords, colCoords]` (defaults to `[0..rows-1, 0..cols-1]`). */
  samplePoints?: readonly [readonly number[], readonly number[]];
  /** Behavior outside the convex hull for `'linear'`: `'none'` (NaN, default) or `'nearest'`. */
  endValues?: 'none' | 'nearest' | number;
  /** Explicit 2-D boolean mask of locations to treat as missing. */
  missingLocations?: readonly (readonly boolean[])[];
}

/** Boundary inclusion mode for {@link isbetween} and {@link allbetween}. */
export type IntervalType = 'closed' | 'open' | 'openleft' | 'openright';

function isEntryMissing(v: unknown, indicators?: readonly unknown[]): boolean {
  if (indicators !== undefined) {
    for (let i = 0; i < indicators.length; i++) {
      const ind = indicators[i];
      if (
        v === ind ||
        (typeof v === 'number' && typeof ind === 'number' && Number.isNaN(v) && Number.isNaN(ind))
      ) {
        return true;
      }
    }
    return false;
  }
  if (v === null || v === undefined) return true;
  if (typeof v === 'number') return Number.isNaN(v);
  if (typeof v === 'string') return v === '';
  return false;
}

function is2DArray(x: unknown): x is readonly (readonly unknown[])[] {
  return Array.isArray(x) && x.length > 0 && Array.isArray(x[0]);
}

function is1DSequence(x: unknown): x is readonly unknown[] | Float64Array {
  return Array.isArray(x) || x instanceof Float64Array;
}

// ============================================================================
// ismissing, anymissing, standardizeMissing, rmmissing
// ============================================================================

/**
 * Detect missing values in a 1-D or 2-D array (`ismissing`, MATLAB R2026b parity).
 *
 * Without `indicators`, standard missing values are `NaN` (numbers), `""` (strings),
 * `null`, and `undefined`. When `indicators` is provided, elements matching any
 * indicator are flagged as missing.
 *
 * @param data - 1-D array, `Float64Array`, or 2-D array.
 * @param indicators - Optional array of custom missing-value sentinels.
 * @returns Logical mask matching the shape of `data`.
 * @throws TypeError if `data` is not an array or `Float64Array`.
 */
export function ismissing(
  data: readonly (readonly unknown[])[],
  indicators?: readonly unknown[]
): boolean[][];
export function ismissing(
  data: readonly unknown[] | Float64Array,
  indicators?: readonly unknown[]
): boolean[];
export function ismissing(
  data: readonly unknown[] | Float64Array | readonly (readonly unknown[])[],
  indicators?: readonly unknown[]
): boolean[] | boolean[][] {
  if (!is1DSequence(data)) {
    throw new TypeError('ismissing: input must be an array or Float64Array');
  }
  if (indicators !== undefined && !Array.isArray(indicators)) {
    throw new TypeError('ismissing: indicators must be an array');
  }
  if (is2DArray(data)) {
    return data.map((row) => {
      if (!Array.isArray(row)) throw new TypeError('ismissing: inconsistent 2-D array row');
      return row.map((v) => isEntryMissing(v, indicators));
    });
  }
  const n = data.length;
  const out = new Array<boolean>(n);
  for (let i = 0; i < n; i++) out[i] = isEntryMissing(data[i], indicators);
  return out;
}

/**
 * Determine whether any element of `data` is missing (`anymissing`, MATLAB R2026b parity).
 *
 * @param data - 1-D array, `Float64Array`, or 2-D array.
 * @param indicators - Optional array of custom missing-value sentinels.
 * @returns `true` if at least one element is missing; `false` otherwise.
 * @throws TypeError if `data` is not an array or `Float64Array`.
 */
export function anymissing(
  data: readonly unknown[] | Float64Array | readonly (readonly unknown[])[],
  indicators?: readonly unknown[]
): boolean {
  if (!is1DSequence(data)) {
    throw new TypeError('anymissing: input must be an array or Float64Array');
  }
  if (indicators !== undefined && !Array.isArray(indicators)) {
    throw new TypeError('anymissing: indicators must be an array');
  }
  if (is2DArray(data)) {
    for (let r = 0; r < data.length; r++) {
      const row = data[r];
      if (!Array.isArray(row)) throw new TypeError('anymissing: inconsistent 2-D array row');
      for (let c = 0; c < row.length; c++) {
        if (isEntryMissing(row[c], indicators)) return true;
      }
    }
    return false;
  }
  for (let i = 0; i < data.length; i++) {
    if (isEntryMissing(data[i], indicators)) return true;
  }
  return false;
}

function defaultMissingFor(value: unknown, isNumericArray: boolean): unknown {
  if (isNumericArray || typeof value === 'number') return NaN;
  if (typeof value === 'string') return '';
  return null;
}

/**
 * Replace non-standard missing indicators with standard missing values
 * (`standardizeMissing`, MATLAB R2026b parity).
 *
 * Replaces matching numeric entries with `NaN`, string entries with `""`, and other
 * entries with `null` (or `replacement` if explicitly supplied).
 *
 * @param data - 1-D array, `Float64Array`, or 2-D array.
 * @param indicators - Array of sentinel values to convert into standard missing values.
 * @param replacement - Optional explicit replacement value.
 * @returns Copy of `data` with indicators replaced.
 * @throws TypeError if `data` is not an array/`Float64Array` or `indicators` is not an array.
 */
export function standardizeMissing(
  data: NumericVec,
  indicators: readonly number[],
  replacement?: number
): number[];
export function standardizeMissing(
  data: readonly (readonly number[])[],
  indicators: readonly number[],
  replacement?: number
): number[][];
export function standardizeMissing<T>(
  data: readonly T[],
  indicators: readonly unknown[],
  replacement?: T
): unknown[];
export function standardizeMissing<T>(
  data: readonly (readonly T[])[],
  indicators: readonly unknown[],
  replacement?: T
): unknown[][];
export function standardizeMissing(
  data: readonly unknown[] | Float64Array | readonly (readonly unknown[])[],
  indicators: readonly unknown[],
  replacement?: unknown
): unknown[] | unknown[][] {
  if (!is1DSequence(data)) {
    throw new TypeError('standardizeMissing: input must be an array or Float64Array');
  }
  if (!Array.isArray(indicators)) {
    throw new TypeError('standardizeMissing: indicators must be an array');
  }
  if (is2DArray(data)) {
    return data.map((row) =>
      row.map((v) =>
        isEntryMissing(v, indicators)
          ? replacement !== undefined
            ? replacement
            : defaultMissingFor(v, false)
          : v
      )
    );
  }
  const isF64 = data instanceof Float64Array;
  const n = data.length;
  const out = new Array<unknown>(n);
  for (let i = 0; i < n; i++) {
    const v = data[i];
    out[i] = isEntryMissing(v, indicators)
      ? replacement !== undefined
        ? replacement
        : defaultMissingFor(v, isF64)
      : v;
  }
  return out;
}

/**
 * Remove missing entries from a 1-D vector or rows/columns with missing entries
 * from a 2-D array (`rmmissing`, MATLAB R2026b parity).
 *
 * @param data - 1-D array, `Float64Array`, or 2-D array.
 * @param opts - Optional {@link RemoveMissingOptions} (`dim`, `minNumMissing`, `indicators`).
 * @returns Cleaned array with missing elements/rows/columns removed.
 * @throws TypeError if `data` is not an array or `Float64Array`.
 * @throws RangeError if `minNumMissing < 1` or rows have inconsistent lengths.
 */
export function rmmissing(data: NumericVec, opts?: RemoveMissingOptions): number[];
export function rmmissing(
  data: readonly (readonly number[])[],
  opts?: RemoveMissingOptions
): number[][];
export function rmmissing<T>(data: readonly T[], opts?: RemoveMissingOptions): T[];
export function rmmissing<T>(data: readonly (readonly T[])[], opts?: RemoveMissingOptions): T[][];
export function rmmissing(
  data: readonly unknown[] | Float64Array | readonly (readonly unknown[])[],
  opts?: RemoveMissingOptions
): unknown[] | unknown[][] {
  if (!is1DSequence(data)) {
    throw new TypeError('rmmissing: input must be an array or Float64Array');
  }
  const minMissing = opts?.minNumMissing ?? 1;
  if (!Number.isInteger(minMissing) || minMissing < 1) {
    throw new RangeError('rmmissing: minNumMissing must be a positive integer');
  }
  const indicators = opts?.indicators;

  if (is2DArray(data)) {
    const rows = data.length;
    const cols = data[0].length;
    for (let r = 0; r < rows; r++) {
      if (!Array.isArray(data[r]) || data[r].length !== cols) {
        throw new RangeError('rmmissing: all rows of 2-D input must have equal length');
      }
    }
    const dim = opts?.dim ?? 0;
    if (dim === 0) {
      const kept: unknown[][] = [];
      for (let r = 0; r < rows; r++) {
        let miss = 0;
        for (let c = 0; c < cols; c++) {
          if (isEntryMissing(data[r][c], indicators)) miss++;
        }
        if (miss < minMissing) kept.push(data[r].slice());
      }
      return kept;
    }
    if (dim === 1) {
      const keepCol = new Uint8Array(cols);
      for (let c = 0; c < cols; c++) {
        let miss = 0;
        for (let r = 0; r < rows; r++) {
          if (isEntryMissing(data[r][c], indicators)) miss++;
        }
        keepCol[c] = miss < minMissing ? 1 : 0;
      }
      return data.map((row) => row.filter((_, c) => keepCol[c] === 1));
    }
    throw new RangeError('rmmissing: dim must be 0 (rows) or 1 (columns)');
  }

  const out: unknown[] = [];
  for (let i = 0; i < data.length; i++) {
    if (!isEntryMissing(data[i], indicators)) out.push(data[i]);
  }
  return out;
}

// ============================================================================
// 1-D Interpolation Kernels (Not-a-knot Cubic Spline, PCHIP, MAKIMA)
// ============================================================================

/** Evaluate a piecewise cubic Hermite polynomial defined by knots `(xs, ys)` and slopes `ds`. */
function evalHermite(
  xs: readonly number[],
  ys: readonly number[],
  ds: readonly number[],
  xq: number
): number {
  const m = xs.length;
  if (m === 1) return ys[0];
  let k: number;
  if (xq <= xs[0]) {
    k = 0;
  } else if (xq >= xs[m - 1]) {
    k = m - 2;
  } else {
    let lo = 0;
    let hi = m - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >>> 1;
      if (xs[mid] <= xq) lo = mid;
      else hi = mid - 1;
    }
    k = lo;
  }
  const h = xs[k + 1] - xs[k];
  const s = xq - xs[k];
  const delta = (ys[k + 1] - ys[k]) / h;
  const c2 = (3 * delta - 2 * ds[k] - ds[k + 1]) / h;
  const c3 = (ds[k] + ds[k + 1] - 2 * delta) / (h * h);
  return ys[k] + s * (ds[k] + s * (c2 + s * c3));
}

/** Not-a-knot cubic spline slopes (matches MATLAB `spline` and SciPy `CubicSpline(..., 'not-a-knot')`). */
function notAKnotSplineSlopes(xs: readonly number[], ys: readonly number[]): number[] {
  const m = xs.length;
  if (m <= 1) return new Array<number>(m).fill(0);
  if (m === 2) {
    const slope = (ys[1] - ys[0]) / (xs[1] - xs[0]);
    return [slope, slope];
  }
  if (m === 3) {
    // Unique quadratic through 3 points
    const h0 = xs[1] - xs[0];
    const h1 = xs[2] - xs[1];
    const d0 = (ys[1] - ys[0]) / h0;
    const d1 = (ys[2] - ys[1]) / h1;
    const a = (d1 - d0) / (h0 + h1);
    const s0 = d0 - a * h0;
    const s1 = d0 + a * h0;
    const s2 = d1 + a * h1;
    return [s0, s1, s2];
  }

  // Solve for slopes s[0..m-1] using C^2 continuity at interior knots 1..m-2
  // and not-a-knot C^3 continuity at knots 1 and m-2.
  const h = new Array<number>(m - 1);
  const delta = new Array<number>(m - 1);
  for (let i = 0; i < m - 1; i++) {
    h[i] = xs[i + 1] - xs[i];
    delta[i] = (ys[i + 1] - ys[i]) / h[i];
  }

  const A: number[][] = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const rhs = new Array<number>(m).fill(0);

  // First equation: not-a-knot at x_1 (S'''(x_1-) == S'''(x_1+))
  // Equivalent in slopes (de Boor): h1 * s0 + (h0 + h1) * s1 = ((h0 + 2*(h0+h1))*h1*d0 + h0^2*d1)/(h0+h1)
  const h0 = h[0];
  const h1 = h[1];
  const h01 = h0 + h1;
  A[0][0] = h1;
  A[0][1] = h01;
  rhs[0] = ((h0 + 2 * h01) * h1 * delta[0] + h0 * h0 * delta[1]) / h01;

  // Interior C^2 continuity equations for i = 1..m-2:
  // h[i]*s[i-1] + 2*(h[i-1]+h[i])*s[i] + h[i-1]*s[i+1] = 3*(h[i]*delta[i-1] + h[i-1]*delta[i])
  for (let i = 1; i < m - 1; i++) {
    A[i][i - 1] = h[i];
    A[i][i] = 2 * (h[i - 1] + h[i]);
    A[i][i + 1] = h[i - 1];
    rhs[i] = 3 * (h[i] * delta[i - 1] + h[i - 1] * delta[i]);
  }

  // Last equation: not-a-knot at x_{m-2}
  const hm2 = h[m - 3];
  const hm1 = h[m - 2];
  const hm12 = hm2 + hm1;
  A[m - 1][m - 2] = hm12;
  A[m - 1][m - 1] = hm2;
  rhs[m - 1] = (hm1 * hm1 * delta[m - 3] + (2 * hm12 + hm1) * hm2 * delta[m - 2]) / hm12;

  return solveDenseSquare(A, rhs);
}

/** Fritsch-Carlson PCHIP slopes (matches MATLAB `pchip` and SciPy `PchipInterpolator`). */
function pchipSlopes(xs: readonly number[], ys: readonly number[]): number[] {
  const m = xs.length;
  if (m <= 1) return new Array<number>(m).fill(0);
  if (m === 2) {
    const s = (ys[1] - ys[0]) / (xs[1] - xs[0]);
    return [s, s];
  }
  const h = new Array<number>(m - 1);
  const delta = new Array<number>(m - 1);
  for (let i = 0; i < m - 1; i++) {
    h[i] = xs[i + 1] - xs[i];
    delta[i] = (ys[i + 1] - ys[i]) / h[i];
  }
  const d = new Array<number>(m).fill(0);

  for (let k = 1; k < m - 1; k++) {
    if (delta[k - 1] === 0 || delta[k] === 0 || Math.sign(delta[k - 1]) !== Math.sign(delta[k])) {
      d[k] = 0;
    } else {
      const w1 = 2 * h[k] + h[k - 1];
      const w2 = h[k] + 2 * h[k - 1];
      d[k] = (w1 + w2) / (w1 / delta[k - 1] + w2 / delta[k]);
    }
  }

  const edgeSlope = (h0: number, h1: number, m0: number, m1: number): number => {
    let s = ((2 * h0 + h1) * m0 - h0 * m1) / (h0 + h1);
    if (Math.sign(s) !== Math.sign(m0)) {
      s = 0;
    } else if (Math.sign(m0) !== Math.sign(m1) && Math.abs(s) > Math.abs(3 * m0)) {
      s = 3 * m0;
    }
    return s;
  };
  d[0] = edgeSlope(h[0], h[1], delta[0], delta[1]);
  d[m - 1] = edgeSlope(h[m - 2], h[m - 3], delta[m - 2], delta[m - 3]);
  return d;
}

/** Modified Akima (`makima`) slopes (matches MATLAB `makima` and SciPy `Akima1DInterpolator(method='makima')`). */
function makimaSlopes(xs: readonly number[], ys: readonly number[]): number[] {
  const m = xs.length;
  if (m <= 1) return new Array<number>(m).fill(0);
  if (m === 2) {
    const s = (ys[1] - ys[0]) / (xs[1] - xs[0]);
    return [s, s];
  }
  // Extended secants delta[-2], delta[-1], delta[0..m-2], delta[m-1], delta[m]
  const raw = new Array<number>(m - 1);
  for (let i = 0; i < m - 1; i++) raw[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);

  const dExt = new Array<number>(m + 3);
  for (let i = 0; i < m - 1; i++) dExt[i + 2] = raw[i];
  dExt[1] = 2 * dExt[2] - dExt[3];
  dExt[0] = 2 * dExt[1] - dExt[2];
  dExt[m + 1] = 2 * dExt[m] - dExt[m - 1];
  dExt[m + 2] = 2 * dExt[m + 1] - dExt[m];

  const d = new Array<number>(m);
  for (let k = 0; k < m; k++) {
    const dm2 = dExt[k];
    const dm1 = dExt[k + 1];
    const dp0 = dExt[k + 2];
    const dp1 = dExt[k + 3];
    const w1 = Math.abs(dp1 - dp0) + 0.5 * Math.abs(dp1 + dp0);
    const w2 = Math.abs(dm1 - dm2) + 0.5 * Math.abs(dm1 + dm2);
    const wSum = w1 + w2;
    d[k] = wSum === 0 ? 0 : (w1 * dm1 + w2 * dp0) / wSum;
  }
  return d;
}

function evalLinear(xs: readonly number[], ys: readonly number[], xq: number): number {
  const m = xs.length;
  if (m === 1) return ys[0];
  let k: number;
  if (xq <= xs[0]) {
    k = 0;
  } else if (xq >= xs[m - 1]) {
    k = m - 2;
  } else {
    let lo = 0;
    let hi = m - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >>> 1;
      if (xs[mid] <= xq) lo = mid;
      else hi = mid - 1;
    }
    k = lo;
  }
  const t = (xq - xs[k]) / (xs[k + 1] - xs[k]);
  return ys[k] + t * (ys[k + 1] - ys[k]);
}

function fillMissing1D(
  a: readonly number[],
  method: FillMissingMethod,
  opts: FillMissingOptions
): number[] {
  const n = a.length;
  if (n === 0) return [];

  const missMask =
    opts.missingLocations !== undefined ? opts.missingLocations : a.map((v) => Number.isNaN(v));
  if (missMask.length !== n) {
    throw new RangeError('fillmissing: missingLocations length must match input length');
  }

  let t: number[];
  if (opts.samplePoints !== undefined) {
    if (opts.samplePoints.length !== n) {
      throw new RangeError('fillmissing: samplePoints length must match input length');
    }
    t = Array.from(opts.samplePoints);
    for (let i = 1; i < n; i++) {
      if (!(t[i] > t[i - 1])) {
        throw new RangeError('fillmissing: samplePoints must be strictly increasing');
      }
    }
  } else {
    t = Array.from({ length: n }, (_, i) => i);
  }

  const maxGap = opts.maxGap ?? Infinity;
  if (!(maxGap >= 0)) {
    throw new RangeError('fillmissing: maxGap must be non-negative');
  }

  const out = a.slice();
  if (method === 'constant') {
    if (opts.constant === undefined || typeof opts.constant !== 'number') {
      throw new TypeError('fillmissing: "constant" method requires a numeric fill value');
    }
    for (let i = 0; i < n; i++) {
      if (missMask[i]) out[i] = opts.constant;
    }
    return out;
  }

  if (method === 'movmean' || method === 'movmedian') {
    if (opts.window === undefined) {
      throw new TypeError(`fillmissing: "${method}" requires a window specification`);
    }
    // Mask missingLocations as NaN so moving window ignores them
    const masked = a.map((v, i) => (missMask[i] ? NaN : v));
    const filled =
      method === 'movmean'
        ? movmean(masked, opts.window, { nanFlag: 'omitnan', samplePoints: opts.samplePoints })
        : movmedian(masked, opts.window, { nanFlag: 'omitnan', samplePoints: opts.samplePoints });
    for (let i = 0; i < n; i++) {
      if (missMask[i]) out[i] = filled[i];
    }
    return out;
  }

  // Known points
  const knownIdx: number[] = [];
  const knownX: number[] = [];
  const knownY: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!missMask[i] && !Number.isNaN(a[i])) {
      knownIdx.push(i);
      knownX.push(t[i]);
      knownY.push(a[i]);
    }
  }
  const m = knownIdx.length;
  if (m === 0) return out;

  const isInterp =
    method === 'linear' || method === 'spline' || method === 'pchip' || method === 'makima';
  const endValues = opts.endValues ?? (isInterp ? 'extrap' : 'none');

  const slopes =
    method === 'spline'
      ? notAKnotSplineSlopes(knownX, knownY)
      : method === 'pchip'
        ? pchipSlopes(knownX, knownY)
        : method === 'makima'
          ? makimaSlopes(knownX, knownY)
          : undefined;

  const evalInterp = (xq: number): number => {
    if (method === 'linear') return evalLinear(knownX, knownY, xq);
    return evalHermite(knownX, knownY, slopes ?? [], xq);
  };

  // Precompute nearest known left and right index for every position in O(n)
  const prevKnown = new Int32Array(n).fill(-1);
  const nextKnown = new Int32Array(n).fill(-1);
  let last = -1;
  for (let i = 0; i < n; i++) {
    if (!missMask[i] && !Number.isNaN(a[i])) last = i;
    prevKnown[i] = last;
  }
  let next = -1;
  for (let i = n - 1; i >= 0; i--) {
    if (!missMask[i] && !Number.isNaN(a[i])) next = i;
    nextKnown[i] = next;
  }

  for (let i = 0; i < n; i++) {
    if (!missMask[i]) continue;
    const p = prevKnown[i];
    const q = nextKnown[i];
    const isLeading = p < 0;
    const isTrailing = q < 0;

    // MaxGap check
    if (!isLeading && !isTrailing) {
      if (t[q] - t[p] > maxGap) continue;
    } else if (isLeading && !isTrailing) {
      if (t[q] - t[0] > maxGap) continue;
    } else if (!isLeading && isTrailing) {
      if (t[n - 1] - t[p] > maxGap) continue;
    }

    if (isLeading || isTrailing) {
      if (typeof endValues === 'number') {
        out[i] = endValues;
        continue;
      }
      if (endValues === 'none') {
        if (method === 'previous' && !isLeading) out[i] = a[p];
        else if (method === 'next' && !isTrailing) out[i] = a[q];
        else if (method === 'nearest') out[i] = isLeading ? a[q] : a[p];
        continue;
      }
      if (endValues === 'nearest') {
        out[i] = isLeading ? a[q] : a[p];
        continue;
      }
      if (endValues === 'previous') {
        if (!isLeading) out[i] = a[p];
        continue;
      }
      if (endValues === 'next') {
        if (!isTrailing) out[i] = a[q];
        continue;
      }
      if (endValues === 'extrap') {
        if (isInterp) {
          out[i] = evalInterp(t[i]);
        } else if (method === 'previous') {
          out[i] = isLeading ? a[q] : a[p];
        } else if (method === 'next') {
          out[i] = isTrailing ? a[p] : a[q];
        } else {
          out[i] = isLeading ? a[q] : a[p];
        }
        continue;
      }
    }

    // Interior gap
    if (method === 'previous') {
      out[i] = a[p];
    } else if (method === 'next') {
      out[i] = a[q];
    } else if (method === 'nearest') {
      const dl = t[i] - t[p];
      const dr = t[q] - t[i];
      // MATLAB tie-break: equal distance chooses upper/right neighbor
      out[i] = dr <= dl ? a[q] : a[p];
    } else if (isInterp) {
      out[i] = evalInterp(t[i]);
    } else {
      throw new TypeError(`fillmissing: unknown method "${String(method)}"`);
    }
  }
  return out;
}

/**
 * Fill missing entries in a 1-D or 2-D numeric array (`fillmissing`, MATLAB R2026b parity).
 *
 * Supported methods: `'constant'`, `'previous'`, `'next'`, `'nearest'`, `'linear'`,
 * `'spline'` (not-a-knot cubic spline), `'pchip'` (Fritsch-Carlson monotone cubic),
 * `'makima'` (Modified Akima), `'movmean'`, and `'movmedian'`.
 *
 * @param data - 1-D numeric array, `Float64Array`, or 2-D numeric matrix.
 * @param method - Fill method name.
 * @param valueOrOpts - Constant value (for `'constant'`), window width (for `'movmean'`/`'movmedian'`), or {@link FillMissingOptions}.
 * @param opts - Additional {@link FillMissingOptions}.
 * @returns Filled array matching the shape of `data`.
 * @throws TypeError if `data` or `method` is invalid.
 * @throws RangeError if `samplePoints`, `maxGap`, or matrix shape is invalid.
 */
export function fillmissing(
  data: NumericVec,
  method: FillMissingMethod,
  valueOrOpts?: number | readonly [number, number] | FillMissingOptions,
  opts?: FillMissingOptions
): number[];
export function fillmissing(
  data: readonly (readonly number[])[],
  method: FillMissingMethod,
  valueOrOpts?: number | readonly [number, number] | FillMissingOptions,
  opts?: FillMissingOptions
): number[][];
export function fillmissing(
  data: NumericVec | readonly (readonly number[])[],
  method: FillMissingMethod,
  valueOrOpts?: number | readonly [number, number] | FillMissingOptions,
  opts?: FillMissingOptions
): number[] | number[][] {
  const validMethods = new Set<string>([
    'constant',
    'previous',
    'next',
    'nearest',
    'linear',
    'spline',
    'pchip',
    'makima',
    'movmean',
    'movmedian',
  ]);
  if (!validMethods.has(method)) {
    throw new TypeError(`fillmissing: unknown method "${String(method)}"`);
  }

  const merged: FillMissingOptions = {};
  if (typeof valueOrOpts === 'number') {
    if (method === 'constant') merged.constant = valueOrOpts;
    else merged.window = valueOrOpts;
  } else if (Array.isArray(valueOrOpts)) {
    merged.window = [valueOrOpts[0], valueOrOpts[1]];
  } else if (valueOrOpts !== undefined) {
    if (valueOrOpts === null || typeof valueOrOpts !== 'object') {
      throw new TypeError('fillmissing: options must be a plain object');
    }
    Object.assign(merged, valueOrOpts);
  }
  if (opts !== undefined) Object.assign(merged, opts);

  if (is2DArray(data)) {
    const rows = data.length;
    const cols = data[0].length;
    for (let r = 0; r < rows; r++) {
      if (!Array.isArray(data[r]) || data[r].length !== cols) {
        throw new RangeError('fillmissing: 2-D input rows must have equal length');
      }
    }
    const dim = merged.dim ?? 0;
    if (dim === 1) {
      return data.map((row) => fillMissing1D(row, method, merged));
    }
    if (dim === 0) {
      const out: number[][] = Array.from({ length: rows }, () => new Array<number>(cols));
      for (let c = 0; c < cols; c++) {
        const col = new Array<number>(rows);
        for (let r = 0; r < rows; r++) col[r] = data[r][c];
        const filled = fillMissing1D(col, method, merged);
        for (let r = 0; r < rows; r++) out[r][c] = filled[r];
      }
      return out;
    }
    throw new RangeError('fillmissing: dim must be 0 (columns) or 1 (rows)');
  }

  if (!is1DSequence(data)) {
    throw new TypeError('fillmissing: input must be an array or Float64Array');
  }
  const vec = Array.from(data);
  return fillMissing1D(vec, method, merged);
}

// ============================================================================
// 2-D Missing-Data Interpolation (fillmissing2)
// ============================================================================

/** Biharmonic Green's function phi(r) = r^2 * (ln(r) - 1) (Sandwell 1987, MATLAB v4). */
function biharmonicGreen(r: number): number {
  return r <= 1e-14 ? 0 : r * r * (Math.log(r) - 1);
}

/** Barycentric coordinates of point (px, py) in triangle (a, b, c). Returns null if outside. */
function barycentricInTriangle(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number
): [number, number, number] | null {
  const v0x = bx - ax;
  const v0y = by - ay;
  const v1x = cx - ax;
  const v1y = cy - ay;
  const v2x = px - ax;
  const v2y = py - ay;
  const den = v0x * v1y - v1x * v0y;
  if (Math.abs(den) < 1e-15) return null;
  const invDen = 1 / den;
  const u = (v2x * v1y - v1x * v2y) * invDen;
  const v = (v0x * v2y - v2x * v0y) * invDen;
  const w = 1 - u - v;
  const eps = -1e-10;
  if (u >= eps && v >= eps && w >= eps) {
    return [w, u, v];
  }
  return null;
}

/**
 * Fill missing entries in a 2-D numeric matrix (`fillmissing2`, MATLAB R2026b parity).
 *
 * Supported methods:
 * - `'constant'`: fill missing entries with a constant scalar.
 * - `'nearest'`: nearest known 2-D grid point by Euclidean distance.
 * - `'linear'`: piecewise linear barycentric interpolation over a Delaunay triangulation.
 * - `'v4'`, `'cubic'`, `'natural'`: smooth biharmonic spline interpolation (Sandwell 1987)
 *   augmented with an affine plane so linear fields reproduce exactly.
 * - `'movmean'`, `'movmedian'`: 2-D sliding mean/median over non-missing neighbors.
 *
 * @param A - 2-D numeric matrix (`rows x cols`).
 * @param method - 2-D fill method.
 * @param valueOrOpts - Constant fill scalar, window size, or {@link FillMissing2Options}.
 * @param opts - Additional {@link FillMissing2Options}.
 * @returns Filled 2-D matrix of the same shape as `A`.
 * @throws TypeError if `A` or `method` is invalid.
 */
export function fillmissing2(
  A: readonly (readonly number[])[],
  method: FillMissing2Method,
  valueOrOpts?: number | readonly [number, number] | FillMissing2Options,
  opts?: FillMissing2Options
): number[][] {
  if (!Array.isArray(A)) {
    throw new TypeError('fillmissing2: input must be a 2-D array of numbers');
  }
  const rows = A.length;
  if (rows === 0) return [];
  const cols = Array.isArray(A[0]) ? A[0].length : -1;
  if (cols < 0) throw new TypeError('fillmissing2: input must be a 2-D array of numbers');
  const out: number[][] = new Array(rows);
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(A[r]) || A[r].length !== cols) {
      throw new RangeError('fillmissing2: all rows must have equal length');
    }
    out[r] = A[r].slice();
  }
  if (cols === 0) return out;

  const merged: FillMissing2Options = {};
  if (typeof valueOrOpts === 'number') {
    if (method === 'constant') merged.constant = valueOrOpts;
    else merged.window = valueOrOpts;
  } else if (Array.isArray(valueOrOpts)) {
    merged.window = [valueOrOpts[0], valueOrOpts[1]];
  } else if (valueOrOpts !== undefined) {
    Object.assign(merged, valueOrOpts);
  }
  if (opts !== undefined) Object.assign(merged, opts);

  const rowCoords =
    merged.samplePoints !== undefined
      ? Array.from(merged.samplePoints[0])
      : Array.from({ length: rows }, (_, i) => i);
  const colCoords =
    merged.samplePoints !== undefined
      ? Array.from(merged.samplePoints[1])
      : Array.from({ length: cols }, (_, j) => j);

  if (rowCoords.length !== rows || colCoords.length !== cols) {
    throw new RangeError('fillmissing2: samplePoints lengths must match matrix dimensions');
  }

  const isMiss = (r: number, c: number): boolean =>
    merged.missingLocations !== undefined ? merged.missingLocations[r][c] : Number.isNaN(A[r][c]);

  if (method === 'constant') {
    if (typeof merged.constant !== 'number') {
      throw new TypeError('fillmissing2: "constant" method requires a numeric constant');
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (isMiss(r, c)) out[r][c] = merged.constant;
      }
    }
    return out;
  }

  if (method === 'movmean' || method === 'movmedian') {
    const wR =
      typeof merged.window === 'number'
        ? merged.window
        : Array.isArray(merged.window)
          ? merged.window[0]
          : 3;
    const wC =
      typeof merged.window === 'number'
        ? merged.window
        : Array.isArray(merged.window)
          ? merged.window[1]
          : 3;
    const rBack = Math.floor(wR / 2);
    const rFwd = Math.max(0, Math.ceil(wR / 2) - 1);
    const cBack = Math.floor(wC / 2);
    const cFwd = Math.max(0, Math.ceil(wC / 2) - 1);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!isMiss(r, c)) continue;
        const r0 = Math.max(0, r - rBack);
        const r1 = Math.min(rows - 1, r + rFwd);
        const c0 = Math.max(0, c - cBack);
        const c1 = Math.min(cols - 1, c + cFwd);
        const vals: number[] = [];
        for (let i = r0; i <= r1; i++) {
          for (let j = c0; j <= c1; j++) {
            if (!isMiss(i, j) && !Number.isNaN(A[i][j])) vals.push(A[i][j]);
          }
        }
        if (vals.length === 0) {
          out[r][c] = NaN;
        } else if (method === 'movmean') {
          let s = 0;
          for (let k = 0; k < vals.length; k++) s += vals[k];
          out[r][c] = s / vals.length;
        } else {
          vals.sort((p, q) => p - q);
          out[r][c] = medianOfSorted(vals);
        }
      }
    }
    return out;
  }

  // Gather known and missing grid coordinates
  const knownPts: [number, number][] = [];
  const knownVals: number[] = [];
  const missCells: [number, number][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (isMiss(r, c) || Number.isNaN(A[r][c])) {
        if (isMiss(r, c)) missCells.push([r, c]);
      } else {
        knownPts.push([rowCoords[r], colCoords[c]]);
        knownVals.push(A[r][c]);
      }
    }
  }
  const m = knownPts.length;
  if (m === 0 || missCells.length === 0) return out;

  const nearestValue = (py: number, px: number): number => {
    let bestD2 = Infinity;
    let bestV = NaN;
    for (let k = 0; k < m; k++) {
      const dy = knownPts[k][0] - py;
      const dx = knownPts[k][1] - px;
      const d2 = dy * dy + dx * dx;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestV = knownVals[k];
      }
    }
    return bestV;
  };

  if (method === 'nearest') {
    for (const [r, c] of missCells) {
      out[r][c] = nearestValue(rowCoords[r], colCoords[c]);
    }
    return out;
  }

  if (method === 'linear') {
    const endVals = merged.endValues ?? 'none';
    let simplices: number[][] = [];
    if (m >= 3) {
      try {
        simplices = delaunay(knownPts).simplices;
      } catch {
        simplices = [];
      }
    }
    for (const [r, c] of missCells) {
      const py = rowCoords[r];
      const px = colCoords[c];
      let found = false;
      for (let tIdx = 0; tIdx < simplices.length; tIdx++) {
        const [i0, i1, i2] = simplices[tIdx];
        const bary = barycentricInTriangle(
          py,
          px,
          knownPts[i0][0],
          knownPts[i0][1],
          knownPts[i1][0],
          knownPts[i1][1],
          knownPts[i2][0],
          knownPts[i2][1]
        );
        if (bary !== null) {
          out[r][c] = bary[0] * knownVals[i0] + bary[1] * knownVals[i1] + bary[2] * knownVals[i2];
          found = true;
          break;
        }
      }
      if (!found) {
        if (typeof endVals === 'number') out[r][c] = endVals;
        else if (endVals === 'nearest') out[r][c] = nearestValue(py, px);
        else out[r][c] = NaN;
      }
    }
    return out;
  }

  if (method === 'v4' || method === 'cubic' || method === 'natural') {
    // Thin-plate / biharmonic spline interpolation (Sandwell 1987 + affine polynomial)
    const solveBiharmonic = (
      pts: readonly [number, number][],
      vals: readonly number[],
      py: number,
      px: number
    ): number => {
      const k = pts.length;
      if (k === 1) return vals[0];
      // Check non-collinearity for affine augmentation [1, y, x]
      let nonCollinear = false;
      if (k >= 3) {
        const dy1 = pts[1][0] - pts[0][0];
        const dx1 = pts[1][1] - pts[0][1];
        for (let i = 2; i < k; i++) {
          const cross = dy1 * (pts[i][1] - pts[0][1]) - dx1 * (pts[i][0] - pts[0][0]);
          if (Math.abs(cross) > 1e-12) {
            nonCollinear = true;
            break;
          }
        }
      }
      const aug = nonCollinear ? 3 : 0;
      const dim = k + aug;
      const M: number[][] = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
      const rhs = new Array<number>(dim).fill(0);
      for (let i = 0; i < k; i++) {
        rhs[i] = vals[i];
        for (let j = i + 1; j < k; j++) {
          const g = biharmonicGreen(Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]));
          M[i][j] = g;
          M[j][i] = g;
        }
        if (aug === 3) {
          M[i][k] = 1;
          M[i][k + 1] = pts[i][0];
          M[i][k + 2] = pts[i][1];
          M[k][i] = 1;
          M[k + 1][i] = pts[i][0];
          M[k + 2][i] = pts[i][1];
        }
      }
      try {
        const w = solveDenseSquare(M, rhs);
        let val = aug === 3 ? w[k] + w[k + 1] * py + w[k + 2] * px : 0;
        for (let i = 0; i < k; i++) {
          val += w[i] * biharmonicGreen(Math.hypot(py - pts[i][0], px - pts[i][1]));
        }
        return val;
      } catch {
        return nearestValue(py, px);
      }
    };

    if (m <= 200) {
      // Solve once globally for all missing cells
      const pts = knownPts;
      const vals = knownVals;
      let nonCollinear = false;
      if (m >= 3) {
        const dy1 = pts[1][0] - pts[0][0];
        const dx1 = pts[1][1] - pts[0][1];
        for (let i = 2; i < m; i++) {
          if (Math.abs(dy1 * (pts[i][1] - pts[0][1]) - dx1 * (pts[i][0] - pts[0][0])) > 1e-12) {
            nonCollinear = true;
            break;
          }
        }
      }
      const aug = nonCollinear ? 3 : 0;
      const dim = m + aug;
      const M: number[][] = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
      const rhs = new Array<number>(dim).fill(0);
      for (let i = 0; i < m; i++) {
        rhs[i] = vals[i];
        for (let j = i + 1; j < m; j++) {
          const g = biharmonicGreen(Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]));
          M[i][j] = g;
          M[j][i] = g;
        }
        if (aug === 3) {
          M[i][m] = 1;
          M[i][m + 1] = pts[i][0];
          M[i][m + 2] = pts[i][1];
          M[m][i] = 1;
          M[m + 1][i] = pts[i][0];
          M[m + 2][i] = pts[i][1];
        }
      }
      let weights: number[] | null = null;
      if (m >= 2) {
        try {
          weights = solveDenseSquare(M, rhs);
        } catch {
          weights = null;
        }
      }
      for (const [r, c] of missCells) {
        const py = rowCoords[r];
        const px = colCoords[c];
        if (weights === null) {
          out[r][c] = nearestValue(py, px);
        } else {
          let val = aug === 3 ? weights[m] + weights[m + 1] * py + weights[m + 2] * px : 0;
          for (let i = 0; i < m; i++) {
            val += weights[i] * biharmonicGreen(Math.hypot(py - pts[i][0], px - pts[i][1]));
          }
          out[r][c] = val;
        }
      }
    } else {
      // Local 32-nearest-neighbor biharmonic solve for large grids
      for (const [r, c] of missCells) {
        const py = rowCoords[r];
        const px = colCoords[c];
        const dists = Array.from({ length: m }, (_, i) => ({
          i,
          d2: (knownPts[i][0] - py) ** 2 + (knownPts[i][1] - px) ** 2,
        }));
        dists.sort((p, q) => p.d2 - q.d2);
        const top = dists.slice(0, 32);
        out[r][c] = solveBiharmonic(
          top.map((t) => knownPts[t.i]),
          top.map((t) => knownVals[t.i]),
          py,
          px
        );
      }
    }
    return out;
  }

  throw new TypeError(`fillmissing2: unknown method "${String(method)}"`);
}

// ============================================================================
// isbetween & allbetween
// ============================================================================

function checkBetweenScalar(
  v: number,
  lo: number,
  hi: number,
  intervalType: IntervalType
): boolean {
  if (Number.isNaN(v) || Number.isNaN(lo) || Number.isNaN(hi)) return false;
  if (intervalType === 'closed') return v >= lo && v <= hi;
  if (intervalType === 'open') return v > lo && v < hi;
  if (intervalType === 'openleft') return v > lo && v <= hi;
  if (intervalType === 'openright') return v >= lo && v < hi;
  throw new TypeError(
    `isbetween: intervalType must be "closed", "open", "openleft", or "openright"`
  );
}

/**
 * Determine which elements lie within the interval between `lower` and `upper`
 * (`isbetween`, MATLAB R2026b parity).
 *
 * Supports `'closed'` (`[lower, upper]`, default), `'open'` (`(lower, upper)`),
 * `'openleft'` (`(lower, upper]`), and `'openright'` (`[lower, upper)`).
 * `NaN` always evaluates to `false`.
 *
 * @param x - Scalar number, 1-D array/`Float64Array`, or 2-D numeric matrix.
 * @param lower - Lower bound (scalar or matching-shape array).
 * @param upper - Upper bound (scalar or matching-shape array).
 * @param intervalType - Boundary inclusion mode (default `'closed'`).
 * @returns Boolean (for scalar `x`) or logical array matching the shape of `x`.
 * @throws TypeError if `x` or `intervalType` has an invalid type.
 * @throws RangeError if array bounds do not match the shape of `x`.
 */
export function isbetween(
  x: number,
  lower: number,
  upper: number,
  intervalType?: IntervalType
): boolean;
export function isbetween(
  x: NumericVec,
  lower: number | NumericVec,
  upper: number | NumericVec,
  intervalType?: IntervalType
): boolean[];
export function isbetween(
  x: readonly (readonly number[])[],
  lower: number | readonly (readonly number[])[],
  upper: number | readonly (readonly number[])[],
  intervalType?: IntervalType
): boolean[][];
export function isbetween(
  x: number | NumericVec | readonly (readonly number[])[],
  lower: number | NumericVec | readonly (readonly number[])[],
  upper: number | NumericVec | readonly (readonly number[])[],
  intervalType: IntervalType = 'closed'
): boolean | boolean[] | boolean[][] {
  if (
    intervalType !== 'closed' &&
    intervalType !== 'open' &&
    intervalType !== 'openleft' &&
    intervalType !== 'openright'
  ) {
    throw new TypeError(
      `isbetween: intervalType must be "closed", "open", "openleft", or "openright"`
    );
  }
  if (typeof x === 'number') {
    if (typeof lower !== 'number' || typeof upper !== 'number') {
      throw new TypeError('isbetween: scalar x requires scalar lower and upper bounds');
    }
    return checkBetweenScalar(x, lower, upper, intervalType);
  }
  if (is2DArray(x)) {
    const rows = x.length;
    const cols = x[0].length;
    const out: boolean[][] = new Array(rows);
    for (let r = 0; r < rows; r++) {
      if (!Array.isArray(x[r]) || x[r].length !== cols) {
        throw new RangeError('isbetween: 2-D input rows must have equal length');
      }
      const rowOut = new Array<boolean>(cols);
      for (let c = 0; c < cols; c++) {
        const lo =
          typeof lower === 'number'
            ? lower
            : is2DArray(lower) && lower.length === rows && lower[r].length === cols
              ? lower[r][c]
              : NaN;
        const hi =
          typeof upper === 'number'
            ? upper
            : is2DArray(upper) && upper.length === rows && upper[r].length === cols
              ? upper[r][c]
              : NaN;
        if (
          typeof lower !== 'number' &&
          (!is2DArray(lower) || lower.length !== rows || lower[r].length !== cols)
        ) {
          throw new RangeError('isbetween: lower bound shape must match x');
        }
        if (
          typeof upper !== 'number' &&
          (!is2DArray(upper) || upper.length !== rows || upper[r].length !== cols)
        ) {
          throw new RangeError('isbetween: upper bound shape must match x');
        }
        if (typeof x[r][c] !== 'number' || typeof lo !== 'number' || typeof hi !== 'number') {
          throw new TypeError('isbetween: inputs must be numeric');
        }
        rowOut[c] = checkBetweenScalar(x[r][c], lo, hi, intervalType);
      }
      out[r] = rowOut;
    }
    return out;
  }
  if (is1DSequence(x)) {
    const n = x.length;
    if (
      typeof lower !== 'number' &&
      (!is1DSequence(lower) || is2DArray(lower) || lower.length !== n)
    ) {
      throw new RangeError('isbetween: lower bound length must match x');
    }
    if (
      typeof upper !== 'number' &&
      (!is1DSequence(upper) || is2DArray(upper) || upper.length !== n)
    ) {
      throw new RangeError('isbetween: upper bound length must match x');
    }
    const out = new Array<boolean>(n);
    for (let i = 0; i < n; i++) {
      const v = x[i];
      const lo = typeof lower === 'number' ? lower : lower[i];
      const hi = typeof upper === 'number' ? upper : upper[i];
      if (typeof v !== 'number' || typeof lo !== 'number' || typeof hi !== 'number') {
        throw new TypeError('isbetween: inputs must be numeric');
      }
      out[i] = checkBetweenScalar(v, lo, hi, intervalType);
    }
    return out;
  }
  throw new TypeError('isbetween: x must be a number, array, or Float64Array');
}

/**
 * Determine whether all elements of `x` lie within the interval between `lower`
 * and `upper` (`allbetween`, MATLAB R2026b parity).
 *
 * Returns `true` vacuously for empty arrays (matching MATLAB `all([]) === true`).
 *
 * @param x - Scalar number, 1-D array/`Float64Array`, or 2-D numeric matrix.
 * @param lower - Lower bound (scalar or matching-shape array).
 * @param upper - Upper bound (scalar or matching-shape array).
 * @param intervalType - Boundary inclusion mode (default `'closed'`).
 * @returns `true` if every element satisfies {@link isbetween}.
 */
export function allbetween(
  x: number | NumericVec | readonly (readonly number[])[],
  lower: number | NumericVec | readonly (readonly number[])[],
  upper: number | NumericVec | readonly (readonly number[])[],
  intervalType: IntervalType = 'closed'
): boolean {
  if (typeof x === 'number') {
    if (typeof lower !== 'number' || typeof upper !== 'number') {
      throw new TypeError('allbetween: scalar x requires scalar lower and upper bounds');
    }
    return isbetween(x, lower, upper, intervalType);
  }
  if (is2DArray(x)) {
    const lo2D: number | readonly (readonly number[])[] =
      typeof lower === 'number'
        ? lower
        : is2DArray(lower)
          ? lower
          : (() => {
              throw new RangeError('allbetween: lower bound dimension does not match 2-D x');
            })();
    const hi2D: number | readonly (readonly number[])[] =
      typeof upper === 'number'
        ? upper
        : is2DArray(upper)
          ? upper
          : (() => {
              throw new RangeError('allbetween: upper bound dimension does not match 2-D x');
            })();
    const mask = isbetween(x, lo2D, hi2D, intervalType);
    for (let r = 0; r < mask.length; r++) {
      for (let c = 0; c < mask[r].length; c++) {
        if (!mask[r][c]) return false;
      }
    }
    return true;
  }
  if (is1DSequence(x)) {
    if (typeof lower !== 'number' && is2DArray(lower)) {
      throw new RangeError('allbetween: lower bound dimension does not match 1-D x');
    }
    if (typeof upper !== 'number' && is2DArray(upper)) {
      throw new RangeError('allbetween: upper bound dimension does not match 1-D x');
    }
    const lo1D: number | NumericVec =
      typeof lower === 'number'
        ? lower
        : !is2DArray(lower)
          ? lower
          : (() => {
              throw new RangeError('allbetween: lower bound dimension does not match 1-D x');
            })();
    const hi1D: number | NumericVec =
      typeof upper === 'number'
        ? upper
        : !is2DArray(upper)
          ? upper
          : (() => {
              throw new RangeError('allbetween: upper bound dimension does not match 1-D x');
            })();
    const mask = isbetween(x, lo1D, hi1D, intervalType);
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i]) return false;
    }
    return true;
  }
  throw new TypeError('allbetween: x must be a number, array, or Float64Array');
}
