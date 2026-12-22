/**
 * Data normalization, rescaling, discretization, grouping/split-apply-combine
 * operations, accumulation, and table summary (`normalize`, `rescale`,
 * `discretize`, `findgroups`, `splitapply`, `groupcounts`, `groupsummary`,
 * `grouptransform`, `groupfilter`, `accumarray`, `summary`) — MATLAB R2026b parity.
 */
import { assertAllocSize, readSkip } from '@danielsimonjr/mathts-matrix/internal';
import { findBinIndex, histcounts, type HistBinMethod } from './hist-detrend-ext.js';
import { fillmissing } from './missing-data.js';
import { medianOfSorted } from './moving-window.js';
import type { NaNPolicyOptions } from './descriptive-stats.js';

type NumericVec = readonly number[] | Float64Array;

const SCALED_MAD_FACTOR = 1.482602218505602;

/** Normalization method for {@link normalize}. */
export type NormalizeMethod = 'zscore' | 'norm' | 'center' | 'scale' | 'range' | 'medianiqr';

/** Secondary method argument accepted by {@link normalize}. */
export type NormalizeMethodArg =
  | 'std'
  | 'robust'
  | 'mean'
  | 'median'
  | 'mad'
  | 'iqr'
  | 'first'
  | 'inf'
  | number
  | readonly [number, number];

/** Options for {@link normalize}. */
export interface NormalizeOptions extends NaNPolicyOptions {
  /** Delta degrees of freedom for `'zscore'` / `'scale'` `'std'` (default `1`, MATLAB sample std). */
  ddof?: number;
  /** Axis for 2-D arrays: `0` column-wise (default), `1` row-wise. */
  dim?: 0 | 1;
}

/** Options for {@link rescale}. */
export interface RescaleOptions {
  /** Minimum input clamp threshold (defaults to `min(x)` omitting NaN). */
  inputMin?: number;
  /** Maximum input clamp threshold (defaults to `max(x)` omitting NaN). */
  inputMax?: number;
}

/** Options for {@link discretize}. */
export interface DiscretizeOptions<T = number> {
  /** Boundary inclusion: `'left'` (`[e_i, e_{i+1})`, default) or `'right'` (`(e_i, e_{i+1}]`). */
  includedEdge?: 'left' | 'right';
  /** Optional mapped output value for each bin (`values.length === edges.length - 1`). */
  values?: readonly T[];
}

/** Options for {@link groupcounts}. */
export interface GroupCountsOptions {
  /** Include missing values as their own group (default `true`, matching MATLAB). */
  includeMissing?: boolean;
  /** Optional binning count or explicit edges applied to a single numeric grouping vector. */
  bins?: number | readonly number[];
  /** Optional automatic bin method when binning a numeric grouping vector. */
  binMethod?: HistBinMethod;
}

/** Result of {@link groupcounts}. */
export interface GroupCountsResult {
  /** Unique group keys (scalar key for 1-D grouping, tuple array for multi-key grouping). */
  groups: unknown[];
  /** Observation count per group. */
  counts: number[];
  /** Percentage of total observations per group (`100 * counts[i] / total`). */
  percent: number[];
}

/** Built-in summary statistic names for {@link groupsummary}. */
export type GroupSummaryMethod =
  | 'mean'
  | 'sum'
  | 'min'
  | 'max'
  | 'range'
  | 'median'
  | 'mode'
  | 'var'
  | 'std'
  | 'nnz'
  | 'nummissing'
  | 'numunique'
  | 'count'
  | 'all';

/** Options for {@link groupsummary}. */
export interface GroupSummaryOptions {
  /** Include missing group keys as a group (default `false`). */
  includeMissing?: boolean;
  /** Omit NaN values inside each group when reducing (default `true`, MATLAB default). */
  omitNaN?: boolean;
}

/** Result of {@link groupsummary}. */
export interface GroupSummaryResult {
  /** Unique sorted group keys. */
  groups: unknown[];
  /** Number of observations in each group. */
  counts: number[];
  /** Primary summary values array (the first requested method). */
  values: number[];
  /** Named summary arrays keyed by method name. */
  results: Record<string, number[]>;
}

/** Built-in group-wise transform names for {@link grouptransform}. */
export type GroupTransformMethod =
  | 'zscore'
  | 'norm'
  | 'meancenter'
  | 'rescale'
  | 'meanfill'
  | 'medianfill'
  | 'linearfill'
  | 'mean'
  | 'median'
  | 'sum'
  | 'min'
  | 'max'
  | 'std'
  | 'var'
  | 'count';

/** Per-variable descriptive summary returned inside {@link TableSummary}. */
export interface VariableSummary {
  /** Total number of rows/observations in this variable. */
  size: number;
  /** Inferred variable type. */
  type: 'numeric' | 'string' | 'boolean' | 'mixed' | 'empty';
  /** Number of missing observations (`NaN`, `""`, `null`, `undefined`). */
  numMissing: number;
  /** Minimum finite/non-NaN value (numeric variables). */
  min?: number;
  /** 25th percentile (numeric variables). */
  q25?: number;
  /** Median / 50th percentile (numeric variables). */
  median?: number;
  /** Arithmetic mean (numeric variables). */
  mean?: number;
  /** 75th percentile (numeric variables). */
  q75?: number;
  /** Maximum value (numeric variables). */
  max?: number;
  /** Sample standard deviation, `ddof = 1` (numeric variables). */
  std?: number;
  /** Count of unique non-missing categories (categorical/string/boolean/mixed variables). */
  numUnique?: number;
  /** Per-category frequency table (categorical/string/boolean/mixed variables). */
  counts?: Record<string, number>;
}

/** Table summary result returned by {@link summary}. */
export interface TableSummary {
  /** Number of rows/observations. */
  numRows: number;
  /** Number of variables/columns. */
  numVariables: number;
  /** Per-variable summary keyed by column name. */
  variables: Record<string, VariableSummary>;
}

function is2DNum(x: unknown): x is readonly (readonly number[])[] {
  return Array.isArray(x) && x.length > 0 && Array.isArray(x[0]);
}

function is1DNum(x: unknown): x is NumericVec {
  return (
    (Array.isArray(x) && (x.length === 0 || !Array.isArray(x[0]))) || x instanceof Float64Array
  );
}

function toNumVec(fnName: string, x: NumericVec): number[] {
  const n = x.length;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    if (typeof x[i] !== 'number') {
      throw new TypeError(`${fnName}: all elements must be numbers`);
    }
    out[i] = x[i];
  }
  return out;
}

function toNumMat(fnName: string, A: readonly (readonly number[])[]): number[][] {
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

function quantileLinearSorted(sorted: readonly number[], p: number): number {
  const n = sorted.length;
  if (n === 0) return NaN;
  if (n === 1) return sorted[0];
  const idx = p * (n - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  const f = idx - lo;
  return sorted[lo] * (1 - f) + sorted[hi] * f;
}

function calcMean(vals: readonly number[]): number {
  if (vals.length === 0) return NaN;
  let s = 0;
  for (let i = 0; i < vals.length; i++) s += vals[i];
  return s / vals.length;
}

function calcVariance(vals: readonly number[], ddof: number): number {
  const n = vals.length;
  if (n === 0 || n <= ddof) return NaN;
  const m = calcMean(vals);
  let ssd = 0;
  for (let i = 0; i < n; i++) {
    const d = vals[i] - m;
    ssd += d * d;
  }
  return ssd / (n - ddof);
}

function calcStd(vals: readonly number[], ddof: number): number {
  return Math.sqrt(calcVariance(vals, ddof));
}

function calcMadUnscaled(vals: readonly number[]): { med: number; mad: number } {
  if (vals.length === 0) return { med: NaN, mad: NaN };
  const sorted = vals.slice().sort((a, b) => a - b);
  const med = medianOfSorted(sorted);
  const devs = sorted.map((v) => Math.abs(v - med)).sort((a, b) => a - b);
  return { med, mad: medianOfSorted(devs) };
}

function calcIqr(vals: readonly number[]): { med: number; iqr: number } {
  if (vals.length === 0) return { med: NaN, iqr: NaN };
  const sorted = vals.slice().sort((a, b) => a - b);
  return {
    med: medianOfSorted(sorted),
    iqr: quantileLinearSorted(sorted, 0.75) - quantileLinearSorted(sorted, 0.25),
  };
}

function calcMode(vals: readonly number[]): number {
  if (vals.length === 0) return NaN;
  const counts = new Map<number, number>();
  for (let i = 0; i < vals.length; i++) {
    counts.set(vals[i], (counts.get(vals[i]) ?? 0) + 1);
  }
  let bestVal = Infinity;
  let bestCnt = -1;
  for (const [val, cnt] of counts) {
    if (cnt > bestCnt || (cnt === bestCnt && val < bestVal)) {
      bestCnt = cnt;
      bestVal = val;
    }
  }
  return bestVal;
}

// ============================================================================
// normalize & rescale
// ============================================================================

function normalize1D(
  a: readonly number[],
  method: NormalizeMethod,
  methodArg: NormalizeMethodArg | undefined,
  opts?: NormalizeOptions
): number[] {
  const n = a.length;
  if (n === 0) return [];
  const skipNaN = opts !== undefined ? (readSkip(opts) ?? true) : true;
  const ddof = opts?.ddof ?? 1;
  if (!Number.isInteger(ddof) || ddof < 0) {
    throw new RangeError('normalize: ddof must be a non-negative integer');
  }

  const hasNaN = a.some((v) => Number.isNaN(v));
  if (hasNaN && !skipNaN) {
    return new Array<number>(n).fill(NaN);
  }
  const valid = a.filter((v) => !Number.isNaN(v));
  if (valid.length === 0) return new Array<number>(n).fill(NaN);

  if (method === 'zscore') {
    const mode = methodArg ?? 'std';
    if (mode === 'std') {
      const m = calcMean(valid);
      const s = valid.length === 1 && ddof === 1 ? 0 : calcStd(valid, ddof);
      return a.map((v) => (Number.isNaN(v) ? NaN : (v - m) / s));
    }
    if (mode === 'robust') {
      const { med, mad } = calcMadUnscaled(valid);
      const scale = SCALED_MAD_FACTOR * mad;
      return a.map((v) => (Number.isNaN(v) ? NaN : (v - med) / scale));
    }
    throw new TypeError('normalize: "zscore" type must be "std" or "robust"');
  }

  if (method === 'norm') {
    const p = methodArg === 'inf' ? Infinity : (methodArg ?? 2);
    if (typeof p !== 'number' || Number.isNaN(p) || (p <= 0 && p !== -Infinity)) {
      throw new RangeError('normalize: "norm" p must be > 0, Infinity, or -Infinity');
    }
    let normVal: number;
    if (p === Infinity) {
      normVal = 0;
      for (let i = 0; i < valid.length; i++) {
        const av = Math.abs(valid[i]);
        if (av > normVal) normVal = av;
      }
    } else if (p === -Infinity) {
      normVal = Infinity;
      for (let i = 0; i < valid.length; i++) {
        const av = Math.abs(valid[i]);
        if (av < normVal) normVal = av;
      }
    } else if (p === 2) {
      let s2 = 0;
      for (let i = 0; i < valid.length; i++) s2 += valid[i] * valid[i];
      normVal = Math.sqrt(s2);
    } else if (p === 1) {
      let s1 = 0;
      for (let i = 0; i < valid.length; i++) s1 += Math.abs(valid[i]);
      normVal = s1;
    } else {
      let sp = 0;
      for (let i = 0; i < valid.length; i++) sp += Math.pow(Math.abs(valid[i]), p);
      normVal = Math.pow(sp, 1 / p);
    }
    return a.map((v) => (Number.isNaN(v) ? NaN : v / normVal));
  }

  if (method === 'center') {
    const mode = methodArg ?? 'mean';
    let cVal: number;
    if (mode === 'mean') {
      cVal = calcMean(valid);
    } else if (mode === 'median') {
      cVal = medianOfSorted(valid.slice().sort((p, q) => p - q));
    } else if (typeof mode === 'number') {
      cVal = mode;
    } else {
      throw new TypeError('normalize: "center" argument must be "mean", "median", or a number');
    }
    return a.map((v) => (Number.isNaN(v) ? NaN : v - cVal));
  }

  if (method === 'scale') {
    const mode = methodArg ?? 'std';
    let sVal: number;
    if (mode === 'std') {
      sVal = valid.length === 1 && ddof === 1 ? 0 : calcStd(valid, ddof);
    } else if (mode === 'mad') {
      sVal = calcMadUnscaled(valid).mad;
    } else if (mode === 'iqr') {
      sVal = calcIqr(valid).iqr;
    } else if (mode === 'first') {
      sVal = valid[0];
    } else if (typeof mode === 'number') {
      sVal = mode;
    } else {
      throw new TypeError(
        'normalize: "scale" argument must be "std", "mad", "iqr", "first", or a number'
      );
    }
    return a.map((v) => (Number.isNaN(v) ? NaN : v / sVal));
  }

  if (method === 'range') {
    let lo = 0;
    let hi = 1;
    if (methodArg !== undefined) {
      if (!Array.isArray(methodArg) || methodArg.length !== 2) {
        throw new TypeError('normalize: "range" argument must be a [lower, upper] pair');
      }
      lo = methodArg[0];
      hi = methodArg[1];
      if (typeof lo !== 'number' || typeof hi !== 'number' || lo > hi) {
        throw new RangeError('normalize: "range" bounds must satisfy lower <= upper');
      }
    }
    let minV = valid[0];
    let maxV = valid[0];
    for (let i = 1; i < valid.length; i++) {
      if (valid[i] < minV) minV = valid[i];
      if (valid[i] > maxV) maxV = valid[i];
    }
    if (minV === maxV) {
      const fill = Number.isFinite(lo) && Number.isFinite(hi) ? lo : NaN;
      return a.map((v) => (Number.isNaN(v) ? NaN : fill));
    }
    const span = maxV - minV;
    const outSpan = hi - lo;
    return a.map((v) => (Number.isNaN(v) ? NaN : lo + ((v - minV) / span) * outSpan));
  }

  if (method === 'medianiqr') {
    const { med, iqr } = calcIqr(valid);
    return a.map((v) => (Number.isNaN(v) ? NaN : (v - med) / iqr));
  }

  throw new TypeError(`normalize: unknown method "${String(method)}"`);
}

/**
 * Normalize 1-D or 2-D numeric data (`normalize`, MATLAB R2026b parity).
 *
 * Supported methods:
 * - `'zscore'` (default): `(x - mean) / std` using sample std (`ddof = 1`), or `'robust'` (median / scaled MAD)
 * - `'norm'`: divide by p-norm (default `p = 2`)
 * - `'center'`: subtract `'mean'` (default), `'median'`, or a numeric scalar
 * - `'scale'`: divide by `'std'` (default), `'mad'`, `'iqr'`, `'first'`, or a numeric scalar
 * - `'range'`: rescale to `[a, b]` (default `[0, 1]`)
 * - `'medianiqr'`: `(x - median) / IQR`
 *
 * @param x - 1-D numeric array, `Float64Array`, or 2-D numeric matrix.
 * @param method - Normalization method (default `'zscore'`).
 * @param methodArg - Optional method sub-option (e.g. `'robust'`, `p`, `[a, b]`) or {@link NormalizeOptions}.
 * @param opts - Optional {@link NormalizeOptions}.
 * @returns Normalized array matching the shape of `x`.
 */
export function normalize(
  x: NumericVec,
  method?: NormalizeMethod,
  methodArg?: NormalizeMethodArg | NormalizeOptions,
  opts?: NormalizeOptions
): number[];
export function normalize(
  x: readonly (readonly number[])[],
  method?: NormalizeMethod,
  methodArg?: NormalizeMethodArg | NormalizeOptions,
  opts?: NormalizeOptions
): number[][];
export function normalize(
  x: NumericVec | readonly (readonly number[])[],
  method: NormalizeMethod = 'zscore',
  methodArg?: NormalizeMethodArg | NormalizeOptions,
  opts?: NormalizeOptions
): number[] | number[][] {
  let arg: NormalizeMethodArg | undefined;
  let mergedOpts: NormalizeOptions | undefined = opts;
  if (Array.isArray(methodArg)) {
    arg = [methodArg[0], methodArg[1]];
  } else if (methodArg !== undefined && typeof methodArg === 'object') {
    mergedOpts = { ...methodArg, ...opts };
  } else if (methodArg !== undefined) {
    arg = methodArg;
  }

  if (is2DNum(x)) {
    const mat = toNumMat('normalize', x);
    const rows = mat.length;
    const cols = mat[0].length;
    const dim = mergedOpts?.dim ?? 0;
    if (dim === 1) {
      return mat.map((row) => normalize1D(row, method, arg, mergedOpts));
    }
    if (dim === 0) {
      const out: number[][] = Array.from({ length: rows }, () => new Array<number>(cols));
      for (let c = 0; c < cols; c++) {
        const col = new Array<number>(rows);
        for (let r = 0; r < rows; r++) col[r] = mat[r][c];
        const res = normalize1D(col, method, arg, mergedOpts);
        for (let r = 0; r < rows; r++) out[r][c] = res[r];
      }
      return out;
    }
    throw new RangeError('normalize: dim must be 0 (columns) or 1 (rows)');
  }
  if (!is1DNum(x)) {
    throw new TypeError('normalize: input must be a numeric array or Float64Array');
  }
  return normalize1D(toNumVec('normalize', x), method, arg, mergedOpts);
}

/**
 * Linearly rescale elements of a 1-D or 2-D array to `[lower, upper]` with
 * optional input clamping (`rescale`, MATLAB R2026b parity).
 *
 * Uses `R = lower + ((clamped(x) - inputMin) / (inputMax - inputMin)) * (upper - lower)`.
 * When `inputMin === inputMax`, all non-NaN elements map to `lower`.
 *
 * @param x - 1-D numeric array, `Float64Array`, or 2-D numeric matrix.
 * @param lower - Target lower bound (default `0`).
 * @param upper - Target upper bound (default `1`).
 * @param opts - Optional `{ inputMin?, inputMax? }` clamping bounds.
 * @returns Rescaled array matching the shape of `x`.
 */
function rescaleMatlab(
  x: NumericVec,
  lower?: number,
  upper?: number,
  opts?: RescaleOptions
): number[];
function rescaleMatlab(
  x: readonly (readonly number[])[],
  lower?: number,
  upper?: number,
  opts?: RescaleOptions
): number[][];
function rescaleMatlab(
  x: NumericVec | readonly (readonly number[])[],
  lower = 0,
  upper = 1,
  opts?: RescaleOptions
): number[] | number[][] {
  if (
    typeof lower !== 'number' ||
    typeof upper !== 'number' ||
    Number.isNaN(lower) ||
    Number.isNaN(upper)
  ) {
    throw new TypeError('rescale: lower and upper bounds must be numbers');
  }
  if (lower > upper) {
    throw new RangeError('rescale: lower bound must be <= upper bound');
  }

  const is2D = is2DNum(x);
  let flat: number[];
  let rows = 0;
  let cols = 0;
  if (is2D) {
    const mat = toNumMat('rescale', x);
    rows = mat.length;
    cols = rows > 0 ? mat[0].length : 0;
    flat = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) flat.push(mat[r][c]);
    }
  } else if (is1DNum(x)) {
    flat = toNumVec('rescale', x);
  } else {
    throw new TypeError('rescale: input must be a numeric array or Float64Array');
  }

  let dataMin = Infinity;
  let dataMax = -Infinity;
  for (let i = 0; i < flat.length; i++) {
    const v = flat[i];
    if (!Number.isNaN(v)) {
      if (v < dataMin) dataMin = v;
      if (v > dataMax) dataMax = v;
    }
  }

  const inMin = opts?.inputMin ?? dataMin;
  const inMax = opts?.inputMax ?? dataMax;
  if (inMin > inMax) {
    throw new RangeError('rescale: inputMin must be <= inputMax');
  }

  const scaleOne = (v: number): number => {
    if (Number.isNaN(v)) return NaN;
    const clamped = v < inMin ? inMin : v > inMax ? inMax : v;
    if (inMin === inMax) return lower;
    return lower + ((clamped - inMin) / (inMax - inMin)) * (upper - lower);
  };

  if (is2D) {
    const out: number[][] = Array.from({ length: rows }, () => new Array<number>(cols));
    let k = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        out[r][c] = scaleOne(flat[k++]);
      }
    }
    return out;
  }
  return flat.map(scaleOne);
}

// ============================================================================
// discretize
// ============================================================================

/**
 * Group continuous numeric data into discrete bins (`discretize`, MATLAB R2026b parity).
 *
 * Returns **1-based** bin indices `1..k` (or mapped `values[bin - 1]` if `values` is
 * supplied). Elements outside `[edges[0], edges[k]]` or `NaN` yield `NaN` (or `undefined`
 * for non-numeric mapped `values`).
 *
 * @param x - Input numeric vector.
 * @param edgesOrNumBins - Monotonically non-decreasing bin edges (length >= 2) or positive integer bin count.
 * @param valuesOrOpts - Optional mapped values array or {@link DiscretizeOptions}.
 * @param opts - Optional {@link DiscretizeOptions}.
 * @returns Array of 1-based bin numbers or mapped bin values.
 */
export function discretize(
  x: NumericVec,
  edgesOrNumBins: number | readonly number[],
  opts?: DiscretizeOptions<number>
): number[];
export function discretize<T>(
  x: NumericVec,
  edgesOrNumBins: number | readonly number[],
  values: readonly T[],
  opts?: Omit<DiscretizeOptions<T>, 'values'>
): (T | undefined)[];
export function discretize<T>(
  x: NumericVec,
  edgesOrNumBins: number | readonly number[],
  valuesOrOpts?: readonly T[] | DiscretizeOptions<T>,
  opts?: DiscretizeOptions<T>
): unknown[] {
  if (!is1DNum(x)) {
    throw new TypeError('discretize: x must be a numeric array or Float64Array');
  }
  const a = toNumVec('discretize', x);

  let edges: number[];
  if (typeof edgesOrNumBins === 'number') {
    if (!Number.isInteger(edgesOrNumBins) || edgesOrNumBins < 1) {
      throw new RangeError('discretize: number of bins must be a positive integer');
    }
    edges = histcounts(a, edgesOrNumBins).edges;
  } else if (Array.isArray(edgesOrNumBins) && edgesOrNumBins.length >= 2) {
    edges = new Array<number>(edgesOrNumBins.length);
    for (let i = 0; i < edgesOrNumBins.length; i++) {
      const e = edgesOrNumBins[i];
      if (typeof e !== 'number' || Number.isNaN(e)) {
        throw new TypeError('discretize: edges must contain non-NaN numbers');
      }
      if (i > 0 && e < edgesOrNumBins[i - 1]) {
        throw new RangeError('discretize: edges must be monotonically non-decreasing');
      }
      edges[i] = e;
    }
  } else {
    throw new RangeError('discretize: edges must be an array of length >= 2 or a positive integer');
  }

  let includedEdge: 'left' | 'right' = 'left';
  let values: readonly T[] | undefined;

  const isROArray = (v: readonly T[] | DiscretizeOptions<T>): v is readonly T[] => Array.isArray(v);
  if (valuesOrOpts !== undefined) {
    if (isROArray(valuesOrOpts)) {
      values = valuesOrOpts;
      if (opts?.includedEdge !== undefined) includedEdge = opts.includedEdge;
    } else {
      includedEdge = valuesOrOpts.includedEdge ?? 'left';
      values = valuesOrOpts.values;
    }
  }
  if (includedEdge !== 'left' && includedEdge !== 'right') {
    throw new TypeError('discretize: includedEdge must be "left" or "right"');
  }

  const numBins = edges.length - 1;
  if (values !== undefined && values.length !== numBins) {
    throw new RangeError(
      `discretize: values length (${values.length}) must equal number of bins (${numBins})`
    );
  }

  const includeRight = includedEdge === 'right';
  const out = new Array<unknown>(a.length);
  for (let i = 0; i < a.length; i++) {
    const idx = findBinIndex(a[i], edges, includeRight);
    if (values !== undefined) {
      out[i] = idx >= 0 ? values[idx] : undefined;
    } else {
      out[i] = idx >= 0 ? idx + 1 : NaN;
    }
  }
  return out;
}

// ============================================================================
// Grouping Helpers (findgroups, splitapply, groupcounts, groupsummary,
// grouptransform, groupfilter)
// ============================================================================

function isKeyMissing(v: unknown): boolean {
  return v === null || v === undefined || v === '' || (typeof v === 'number' && Number.isNaN(v));
}

function compareScalars(a: unknown, b: unknown): number {
  const ma = isKeyMissing(a);
  const mb = isKeyMissing(b);
  if (ma && mb) return 0;
  if (ma) return 1;
  if (mb) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  const sa = String(a);
  const sb = String(b);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

function compareTuples(a: readonly unknown[], b: readonly unknown[]): number {
  for (let i = 0; i < a.length; i++) {
    const c = compareScalars(a[i], b[i]);
    if (c !== 0) return c;
  }
  return 0;
}

function tupleKey(tuple: readonly unknown[]): string {
  return tuple
    .map((v) => {
      if (v === null) return 'null:';
      if (v === undefined) return 'undef:';
      if (typeof v === 'number')
        return Number.isNaN(v) ? 'num:NaN' : `num:${Object.is(v, -0) ? 0 : v}`;
      if (typeof v === 'boolean') return `bool:${v}`;
      return `str:${String(v)}`;
    })
    .join('\u0000');
}

interface PartitionedGroups {
  /** 1-based group id per observation (`NaN` when missing and excluded). */
  ids: number[];
  /** Sorted unique group keys (scalar for 1 var, tuple array for >1 vars). */
  keys: unknown[];
  /** Indices of observations belonging to each group (`0..K-1`). */
  members: number[][];
}

function partitionGroups(
  groupVars: readonly (readonly unknown[] | Float64Array)[],
  includeMissing: boolean
): PartitionedGroups {
  const numVars = groupVars.length;
  if (numVars === 0) {
    throw new RangeError('findgroups: at least one grouping variable is required');
  }
  const n = groupVars[0].length;
  for (let v = 1; v < numVars; v++) {
    if (groupVars[v].length !== n) {
      throw new RangeError('findgroups: all grouping variables must have equal length');
    }
  }

  const keyToTuple = new Map<string, unknown[]>();
  const keyToIndices = new Map<string, number[]>();

  for (let i = 0; i < n; i++) {
    const tuple = new Array<unknown>(numVars);
    let anyMiss = false;
    for (let v = 0; v < numVars; v++) {
      const val = groupVars[v][i];
      tuple[v] = val;
      if (isKeyMissing(val)) anyMiss = true;
    }
    if (anyMiss && !includeMissing) continue;
    const tk = tupleKey(tuple);
    let list = keyToIndices.get(tk);
    if (list === undefined) {
      list = [];
      keyToIndices.set(tk, list);
      keyToTuple.set(tk, tuple);
    }
    list.push(i);
  }

  const entries = Array.from(keyToTuple.entries()).sort((a, b) => compareTuples(a[1], b[1]));
  const ids = new Array<number>(n).fill(NaN);
  const keys = new Array<unknown>(entries.length);
  const members: number[][] = new Array(entries.length);

  for (let g = 0; g < entries.length; g++) {
    const [tk, tuple] = entries[g];
    const idxs = keyToIndices.get(tk) ?? [];
    keys[g] = numVars === 1 ? tuple[0] : tuple;
    members[g] = idxs;
    for (let k = 0; k < idxs.length; k++) {
      ids[idxs[k]] = g + 1;
    }
  }

  return { ids, keys, members };
}

/**
 * Assign **1-based** sorted group numbers to observations based on one or more
 * grouping variables (`findgroups`, MATLAB R2026b parity).
 *
 * Observations containing any missing value (`NaN`, `""`, `null`, `undefined`)
 * receive `NaN` as their group number. Unique non-missing keys are ordered in
 * ascending sorted order and numbered `1, 2, ..., K`.
 *
 * @param groupVars - One or more equal-length grouping arrays.
 * @returns Array of 1-based group numbers (`NaN` for missing observations).
 *   Throws `TypeError` if any argument is not an array or `Float64Array`, and
 *   `RangeError` if no grouping variables are passed or lengths differ.
 */
export function findgroups(...groupVars: readonly (readonly unknown[] | Float64Array)[]): number[] {
  for (let i = 0; i < groupVars.length; i++) {
    const gv = groupVars[i];
    if (!Array.isArray(gv) && !(gv instanceof Float64Array)) {
      throw new TypeError('findgroups: grouping variables must be arrays or Float64Array');
    }
  }
  return partitionGroups(groupVars, false).ids;
}

/**
 * Split one or more data arrays by 1-based group numbers and apply `func` to each
 * group (`splitapply`, MATLAB R2026b parity).
 *
 * Call as `splitapply(func, x, groups)` or variadically `splitapply(func, x1, x2, ..., groups)`
 * where the final argument is the 1-based group vector (such as returned by {@link findgroups}).
 * Observations with `NaN` group numbers are ignored. Group numbers must be consecutive
 * positive integers `1..K` without gaps.
 *
 * @param func - Function invoked once per group with each data vector's group slice.
 * @param args - One or more data arrays followed by the 1-based `groups` vector.
 * @returns Array of length `K` holding `func`'s return value for groups `1..K`.
 *   Throws `TypeError` if `func` is not a function or arguments are not arrays, and
 *   `RangeError` if array lengths mismatch, group indices are invalid, or groups have gaps.
 */
export function splitapply<R>(
  func: (...groupSlices: number[][]) => R,
  ...args: readonly (NumericVec | readonly number[])[]
): R[] {
  if (typeof func !== 'function') {
    throw new TypeError('splitapply: first argument must be a function');
  }
  if (args.length < 2) {
    throw new RangeError('splitapply: requires at least one data array and a groups array');
  }
  const rawGroups = args[args.length - 1];
  const dataArgs = args.slice(0, args.length - 1);

  if (!is1DNum(rawGroups)) {
    throw new TypeError('splitapply: groups must be a numeric array or Float64Array');
  }
  const n = rawGroups.length;
  const dataVecs: number[][] = [];
  for (let d = 0; d < dataArgs.length; d++) {
    const arr = dataArgs[d];
    if (!is1DNum(arr)) {
      throw new TypeError('splitapply: data inputs must be numeric arrays or Float64Array');
    }
    if (arr.length !== n) {
      throw new RangeError('splitapply: all data arrays and groups must have equal length');
    }
    dataVecs.push(toNumVec('splitapply', arr));
  }

  let maxG = 0;
  for (let i = 0; i < n; i++) {
    const g = rawGroups[i];
    if (Number.isNaN(g)) continue;
    if (!Number.isInteger(g) || g < 1) {
      throw new RangeError(`splitapply: group index must be a positive integer or NaN (got ${g})`);
    }
    if (g > maxG) maxG = g;
  }
  if (maxG === 0) return [];

  const buckets: number[][] = Array.from({ length: maxG }, () => []);
  for (let i = 0; i < n; i++) {
    const g = rawGroups[i];
    if (!Number.isNaN(g)) buckets[g - 1].push(i);
  }
  for (let g = 0; g < maxG; g++) {
    if (buckets[g].length === 0) {
      throw new RangeError(
        `splitapply: missing group index ${g + 1}; groups must be consecutive 1..${maxG}`
      );
    }
  }

  const out = new Array<R>(maxG);
  for (let g = 0; g < maxG; g++) {
    const idxs = buckets[g];
    const slices = dataVecs.map((vec) => idxs.map((idx) => vec[idx]));
    out[g] = func(...slices);
  }
  return out;
}

function normalizeGroupVars(
  fnName: string,
  groups: readonly unknown[] | Float64Array | readonly (readonly unknown[] | Float64Array)[]
): (readonly unknown[] | Float64Array)[] {
  if (groups instanceof Float64Array) return [groups];
  if (!Array.isArray(groups)) {
    throw new TypeError(`${fnName}: groups must be an array or array of grouping vectors`);
  }
  if (groups.length > 0 && (Array.isArray(groups[0]) || groups[0] instanceof Float64Array)) {
    const vars: (readonly unknown[] | Float64Array)[] = [];
    for (let i = 0; i < groups.length; i++) {
      const item = groups[i];
      if (!Array.isArray(item) && !(item instanceof Float64Array)) {
        throw new TypeError(`${fnName}: inconsistent multi-key grouping variable`);
      }
      vars.push(item);
    }
    return vars;
  }
  return [groups];
}

/**
 * Count occurrences and percentages for each unique group (`groupcounts`,
 * MATLAB R2026b parity).
 *
 * Includes missing values as a group by default (`includeMissing: true`, matching
 * MATLAB). Optionally bins a single numeric grouping variable via `bins` or `binMethod`.
 *
 * @param groups - Single grouping vector or array of equal-length grouping vectors.
 * @param opts - Optional {@link GroupCountsOptions}.
 * @returns `{ groups, counts, percent }`.
 */
export function groupcounts(
  groups: readonly unknown[] | Float64Array | readonly (readonly unknown[] | Float64Array)[],
  opts?: GroupCountsOptions
): GroupCountsResult {
  const vars = normalizeGroupVars('groupcounts', groups);
  const includeMissing = opts?.includeMissing ?? true;

  let effectiveVars = vars;
  if (vars.length === 1 && (opts?.bins !== undefined || opts?.binMethod !== undefined)) {
    const raw = vars[0];
    if (!is1DNum(raw)) {
      throw new TypeError('groupcounts: binning requires a numeric grouping vector');
    }
    const nums = toNumVec('groupcounts', raw);
    const hc =
      opts.bins !== undefined
        ? histcounts(nums, opts.bins)
        : histcounts(nums, { binMethod: opts.binMethod });
    const binned = discretize(nums, hc.edges);
    effectiveVars = [binned];
  }

  const total = effectiveVars[0].length;
  const part = partitionGroups(effectiveVars, includeMissing);
  const counts = part.members.map((m) => m.length);
  const percent = counts.map((c) => (total === 0 ? 0 : (100 * c) / total));
  return { groups: part.keys, counts, percent };
}

const ALL_SUMMARY_METHODS: readonly Exclude<GroupSummaryMethod, 'all'>[] = [
  'mean',
  'sum',
  'min',
  'max',
  'range',
  'median',
  'mode',
  'var',
  'std',
  'nnz',
  'nummissing',
  'numunique',
  'count',
];

function computeGroupStat(
  vals: readonly number[],
  method: Exclude<GroupSummaryMethod, 'all'>,
  omitNaN: boolean
): number {
  const missingCount = vals.filter((v) => Number.isNaN(v)).length;
  if (method === 'count') return vals.length;
  if (method === 'nummissing') return missingCount;

  const clean = omitNaN ? vals.filter((v) => !Number.isNaN(v)) : vals;
  if (method === 'nnz') {
    let nz = 0;
    for (let i = 0; i < clean.length; i++) {
      if (clean[i] !== 0 && !Number.isNaN(clean[i])) nz++;
    }
    return nz;
  }
  if (method === 'numunique') {
    return new Set(clean.filter((v) => !Number.isNaN(v))).size;
  }
  if (!omitNaN && missingCount > 0) return NaN;
  if (clean.length === 0) {
    return method === 'sum' ? 0 : NaN;
  }

  if (method === 'sum') {
    let s = 0;
    for (let i = 0; i < clean.length; i++) s += clean[i];
    return s;
  }
  if (method === 'mean') return calcMean(clean);
  if (method === 'min') {
    let lo = clean[0];
    for (let i = 1; i < clean.length; i++) if (clean[i] < lo) lo = clean[i];
    return lo;
  }
  if (method === 'max') {
    let hi = clean[0];
    for (let i = 1; i < clean.length; i++) if (clean[i] > hi) hi = clean[i];
    return hi;
  }
  if (method === 'range') {
    let lo = clean[0];
    let hi = clean[0];
    for (let i = 1; i < clean.length; i++) {
      if (clean[i] < lo) lo = clean[i];
      if (clean[i] > hi) hi = clean[i];
    }
    return hi - lo;
  }
  if (method === 'median') {
    return medianOfSorted(clean.slice().sort((a, b) => a - b));
  }
  if (method === 'mode') return calcMode(clean);
  if (method === 'var') return clean.length === 1 ? 0 : calcVariance(clean, 1);
  if (method === 'std') return clean.length === 1 ? 0 : calcStd(clean, 1);
  throw new TypeError(`groupsummary: unknown method "${String(method)}"`);
}

/**
 * Compute per-group summary statistics on a numeric vector (`groupsummary`,
 * MATLAB R2026b parity).
 *
 * Supports built-in methods `'mean'`, `'sum'`, `'min'`, `'max'`, `'range'`,
 * `'median'`, `'mode'`, `'var'`, `'std'`, `'nnz'`, `'nummissing'`, `'numunique'`,
 * `'count'`, `'all'`, an array of methods, or a custom reducer function.
 *
 * @param data - Numeric data vector.
 * @param groups - Grouping vector (or array of equal-length grouping vectors).
 * @param method - Summary method name, list of method names, or custom reducer function.
 * @param opts - Optional {@link GroupSummaryOptions}.
 * @returns `{ groups, counts, values, results }`.
 */
export function groupsummary(
  data: NumericVec,
  groups: readonly unknown[] | Float64Array | readonly (readonly unknown[] | Float64Array)[],
  method:
    GroupSummaryMethod | readonly GroupSummaryMethod[] | ((vals: number[]) => number) = 'mean',
  opts?: GroupSummaryOptions
): GroupSummaryResult {
  if (!is1DNum(data)) {
    throw new TypeError('groupsummary: data must be a numeric array or Float64Array');
  }
  const a = toNumVec('groupsummary', data);
  const vars = normalizeGroupVars('groupsummary', groups);
  if (vars[0].length !== a.length) {
    throw new RangeError('groupsummary: data and groups must have equal length');
  }

  const includeMissing = opts?.includeMissing ?? false;
  const omitNaN = opts?.omitNaN ?? true;
  const part = partitionGroups(vars, includeMissing);
  const counts = part.members.map((m) => m.length);

  if (typeof method === 'function') {
    const vals = part.members.map((idxs) => method(idxs.map((i) => a[i])));
    return { groups: part.keys, counts, values: vals, results: { custom: vals } };
  }

  const rawList: GroupSummaryMethod[] = Array.isArray(method) ? method.slice() : [method];
  const expanded: Exclude<GroupSummaryMethod, 'all'>[] = [];
  for (const m of rawList) {
    if (m === 'all') {
      for (const am of ALL_SUMMARY_METHODS) {
        if (!expanded.includes(am)) expanded.push(am);
      }
    } else {
      if (!ALL_SUMMARY_METHODS.includes(m)) {
        throw new TypeError(`groupsummary: unknown method "${String(m)}"`);
      }
      if (!expanded.includes(m)) expanded.push(m);
    }
  }

  const results: Record<string, number[]> = {};
  for (const m of expanded) {
    results[m] = part.members.map((idxs) =>
      computeGroupStat(
        idxs.map((i) => a[i]),
        m,
        omitNaN
      )
    );
  }
  const primary = expanded.length > 0 ? results[expanded[0]] : [];
  return { groups: part.keys, counts, values: primary, results };
}

/**
 * Apply a group-wise transformation returning an array of the same length as
 * `data` (`grouptransform`, MATLAB R2026b parity).
 *
 * Built-in methods: `'zscore'`, `'norm'`, `'meancenter'`, `'rescale'`,
 * `'meanfill'`, `'medianfill'`, `'linearfill'`, `'mean'`, `'median'`, `'sum'`,
 * `'min'`, `'max'`, `'std'`, `'var'`, `'count'`, or a custom function returning
 * either a scalar (broadcast across the group) or an array matching the group's length.
 *
 * @param data - Input numeric vector.
 * @param groups - Grouping vector or array of grouping vectors.
 * @param method - Transform name or custom function.
 * @returns Transformed vector of the same length as `data`.
 */
export function grouptransform(
  data: NumericVec,
  groups: readonly unknown[] | Float64Array | readonly (readonly unknown[] | Float64Array)[],
  method: GroupTransformMethod | ((groupVals: number[]) => number | number[])
): number[] {
  if (!is1DNum(data)) {
    throw new TypeError('grouptransform: data must be a numeric array or Float64Array');
  }
  const a = toNumVec('grouptransform', data);
  const vars = normalizeGroupVars('grouptransform', groups);
  if (vars[0].length !== a.length) {
    throw new RangeError('grouptransform: data and groups must have equal length');
  }

  const part = partitionGroups(vars, false);
  const out = a.slice();

  for (let g = 0; g < part.members.length; g++) {
    const idxs = part.members[g];
    const gVals = idxs.map((i) => a[i]);
    let transformed: number[];

    if (typeof method === 'function') {
      const res = method(gVals);
      if (typeof res === 'number') {
        transformed = new Array<number>(idxs.length).fill(res);
      } else if (Array.isArray(res) && res.length === idxs.length) {
        transformed = res;
      } else {
        throw new RangeError(
          'grouptransform: custom function must return a scalar or an array matching group length'
        );
      }
    } else if (method === 'zscore') {
      transformed = normalize1D(gVals, 'zscore', 'std');
    } else if (method === 'norm') {
      transformed = normalize1D(gVals, 'norm', 2);
    } else if (method === 'meancenter') {
      transformed = normalize1D(gVals, 'center', 'mean');
    } else if (method === 'rescale') {
      transformed = rescaleMatlab(gVals, 0, 1);
    } else if (method === 'meanfill') {
      const m = computeGroupStat(gVals, 'mean', true);
      transformed = gVals.map((v) => (Number.isNaN(v) ? m : v));
    } else if (method === 'medianfill') {
      const med = computeGroupStat(gVals, 'median', true);
      transformed = gVals.map((v) => (Number.isNaN(v) ? med : v));
    } else if (method === 'linearfill') {
      transformed = fillmissing(gVals, 'linear');
    } else if (
      method === 'mean' ||
      method === 'median' ||
      method === 'sum' ||
      method === 'min' ||
      method === 'max' ||
      method === 'std' ||
      method === 'var' ||
      method === 'count'
    ) {
      const scalar = computeGroupStat(gVals, method, true);
      transformed = new Array<number>(idxs.length).fill(scalar);
    } else {
      throw new TypeError(`grouptransform: unknown method "${String(method)}"`);
    }

    for (let k = 0; k < idxs.length; k++) {
      out[idxs[k]] = transformed[k];
    }
  }
  return out;
}

/**
 * Filter elements of `data` by evaluating a group-level predicate on each group
 * (`groupfilter`, MATLAB R2026b parity).
 *
 * If `predicate(groupVals)` returns a scalar `boolean`, all members of that group
 * are kept when `true` and dropped when `false`. If it returns a `boolean[]` of the
 * same length as the group, elements are kept individually where `true`. Preserves
 * the original relative ordering of surviving elements.
 *
 * @param data - Input numeric vector.
 * @param groups - Grouping vector or array of grouping vectors.
 * @param predicate - Group-level predicate returning `boolean` or per-member `boolean[]`.
 * @returns Filtered array of surviving elements in original order.
 */
export function groupfilter(
  data: NumericVec,
  groups: readonly unknown[] | Float64Array | readonly (readonly unknown[] | Float64Array)[],
  predicate: (groupVals: number[]) => boolean | boolean[]
): number[] {
  if (!is1DNum(data)) {
    throw new TypeError('groupfilter: data must be a numeric array or Float64Array');
  }
  if (typeof predicate !== 'function') {
    throw new TypeError('groupfilter: predicate must be a function');
  }
  const a = toNumVec('groupfilter', data);
  const vars = normalizeGroupVars('groupfilter', groups);
  if (vars[0].length !== a.length) {
    throw new RangeError('groupfilter: data and groups must have equal length');
  }

  const part = partitionGroups(vars, false);
  const keep = new Uint8Array(a.length);

  for (let g = 0; g < part.members.length; g++) {
    const idxs = part.members[g];
    const gVals = idxs.map((i) => a[i]);
    const res = predicate(gVals);
    if (typeof res === 'boolean') {
      if (res) {
        for (let k = 0; k < idxs.length; k++) keep[idxs[k]] = 1;
      }
    } else if (Array.isArray(res) && res.length === idxs.length) {
      for (let k = 0; k < idxs.length; k++) {
        if (res[k]) keep[idxs[k]] = 1;
      }
    } else {
      throw new RangeError(
        'groupfilter: predicate must return a boolean or boolean[] matching group length'
      );
    }
  }

  const out: number[] = [];
  for (let i = 0; i < a.length; i++) {
    if (keep[i] === 1) out.push(a[i]);
  }
  return out;
}

// ============================================================================
// accumarray (1-based MATLAB convention)
// ============================================================================

/**
 * Accumulate values into a 1-D or 2-D output array using **1-based** subscripts
 * (`accumarray`, MATLAB R2026b parity).
 *
 * Groups elements of `val` sharing identical 1-based subscripts in `subs` and
 * applies `fun` (default: sum) to each bin. Unpopulated cells receive `fillval`
 * (default `0`). When `val` is a scalar number, it is broadcast to every subscript
 * (e.g. `accumarray(subs, 1)` counts occurrences).
 *
 * @param subs - 1-D array of 1-based positive integers, or 2-D array of `[row, col]` 1-based pairs.
 * @param val - Numeric vector matching `subs.length`, or a scalar broadcast value.
 * @param sz - Optional output size (`number` for 1-D, `[rows, cols]` for 2-D).
 * @param fun - Optional reduction function applied to each bin's values (default: sum).
 * @param fillval - Fill value for bins with no entries (default `0`).
 * @returns Accumulated 1-D array or 2-D matrix.
 */
export function accumarray(
  subs: NumericVec,
  val: number | NumericVec,
  sz?: number,
  fun?: (vals: number[]) => number,
  fillval?: number
): number[];
export function accumarray(
  subs: readonly (readonly [number, number])[],
  val: number | NumericVec,
  sz?: readonly [number, number],
  fun?: (vals: number[]) => number,
  fillval?: number
): number[][];
export function accumarray(
  subs: NumericVec | readonly (readonly [number, number])[],
  val: number | NumericVec,
  sz?: number | readonly [number, number],
  fun?: (vals: number[]) => number,
  fillval = 0
): number[] | number[][] {
  if (!Array.isArray(subs) && !(subs instanceof Float64Array)) {
    throw new TypeError('accumarray: subs must be an array of 1-based subscripts');
  }
  if (fun !== undefined && typeof fun !== 'function') {
    throw new TypeError('accumarray: fun must be a function');
  }
  const n = subs.length;
  const isScalarVal = typeof val === 'number';
  if (!isScalarVal) {
    if (!is1DNum(val)) {
      throw new TypeError('accumarray: val must be a number or numeric array');
    }
    if (val.length !== n) {
      throw new RangeError('accumarray: val length must match subs length');
    }
  }
  const valAt = (i: number): number => (isScalarVal ? val : val[i]);

  const reduceBin = (bucket: number[]): number => {
    if (fun !== undefined) return fun(bucket);
    let s = 0;
    for (let i = 0; i < bucket.length; i++) s += bucket[i];
    return s;
  };

  // 2-D subscripts: [[r1, c1], [r2, c2], ...]
  if (is2DNum(subs) || Array.isArray(sz)) {
    let maxR = 0;
    let maxC = 0;
    const pairs: [number, number][] = new Array(n);
    for (let i = 0; i < n; i++) {
      const entry = subs[i];
      if (!Array.isArray(entry) || entry.length !== 2) {
        throw new TypeError('accumarray: 2-D subs entries must be [row, col] pairs');
      }
      const r = entry[0];
      const c = entry[1];
      if (!Number.isInteger(r) || r < 1 || !Number.isInteger(c) || c < 1) {
        throw new RangeError('accumarray: subscripts must be 1-based positive integers');
      }
      pairs[i] = [r, c];
      if (r > maxR) maxR = r;
      if (c > maxC) maxC = c;
    }
    let outRows = maxR;
    let outCols = maxC;
    if (sz !== undefined) {
      if (
        !Array.isArray(sz) ||
        sz.length !== 2 ||
        !Number.isInteger(sz[0]) ||
        !Number.isInteger(sz[1]) ||
        sz[0] < 0 ||
        sz[1] < 0
      ) {
        throw new RangeError('accumarray: 2-D sz must be [rows, cols] non-negative integers');
      }
      if (sz[0] < maxR || sz[1] < maxC) {
        throw new RangeError('accumarray: sz is smaller than the maximum subscript');
      }
      outRows = sz[0];
      outCols = sz[1];
    }
    assertAllocSize('accumarray', [outRows, outCols]);
    const buckets: (number[] | undefined)[][] = Array.from({ length: outRows }, () =>
      new Array<number[] | undefined>(outCols).fill(undefined)
    );
    for (let i = 0; i < n; i++) {
      const r = pairs[i][0] - 1;
      const c = pairs[i][1] - 1;
      let b = buckets[r][c];
      if (b === undefined) {
        b = [];
        buckets[r][c] = b;
      }
      b.push(valAt(i));
    }
    return buckets.map((row) =>
      row.map((bucket) => (bucket === undefined ? fillval : reduceBin(bucket)))
    );
  }

  // 1-D subscripts
  let maxS = 0;
  const idxList = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const s = subs[i];
    if (typeof s !== 'number' || !Number.isInteger(s) || s < 1) {
      throw new RangeError('accumarray: subscripts must be 1-based positive integers');
    }
    idxList[i] = s;
    if (s > maxS) maxS = s;
  }
  let outLen = maxS;
  if (sz !== undefined) {
    if (typeof sz !== 'number' || !Number.isInteger(sz) || sz < 0) {
      throw new RangeError('accumarray: sz must be a non-negative integer');
    }
    if (sz < maxS) {
      throw new RangeError('accumarray: sz is smaller than the maximum subscript');
    }
    outLen = sz;
  }
  assertAllocSize('accumarray', [outLen]);
  const buckets: (number[] | undefined)[] = new Array<number[] | undefined>(outLen);
  for (let i = 0; i < n; i++) {
    const idx = idxList[i] - 1;
    let b = buckets[idx];
    if (b === undefined) {
      b = [];
      buckets[idx] = b;
    }
    b.push(valAt(i));
  }
  const out = new Array<number>(outLen);
  for (let i = 0; i < outLen; i++) {
    const b = buckets[i];
    out[i] = b === undefined ? fillval : reduceBin(b);
  }
  return out;
}

// ============================================================================
// summary (per-variable table / matrix / vector summary)
// ============================================================================

function summarizeColumn(col: readonly unknown[] | Float64Array): VariableSummary {
  const size = col.length;
  if (size === 0) {
    return { size: 0, type: 'empty', numMissing: 0 };
  }

  let numMissing = 0;
  let numCount = 0;
  let strCount = 0;
  let boolCount = 0;
  let otherCount = 0;
  const nonMissingNums: number[] = [];
  const catCounts: Record<string, number> = {};

  for (let i = 0; i < size; i++) {
    const v = col[i];
    if (isKeyMissing(v)) {
      numMissing++;
      continue;
    }
    if (typeof v === 'number') {
      numCount++;
      nonMissingNums.push(v);
    } else if (typeof v === 'string') {
      strCount++;
      catCounts[v] = (catCounts[v] ?? 0) + 1;
    } else if (typeof v === 'boolean') {
      boolCount++;
      const k = String(v);
      catCounts[k] = (catCounts[k] ?? 0) + 1;
    } else {
      otherCount++;
      const k = String(v);
      catCounts[k] = (catCounts[k] ?? 0) + 1;
    }
  }

  const nonMissTotal = numCount + strCount + boolCount + otherCount;
  if (nonMissTotal === 0) {
    // Determine if all entries were NaN numbers vs empty strings
    const allNum =
      col instanceof Float64Array || Array.from(col).every((v) => typeof v === 'number');
    if (allNum) {
      return {
        size,
        type: 'numeric',
        numMissing,
        min: NaN,
        q25: NaN,
        median: NaN,
        mean: NaN,
        q75: NaN,
        max: NaN,
        std: NaN,
      };
    }
    return { size, type: 'empty', numMissing };
  }

  if (numCount === nonMissTotal) {
    const sorted = nonMissingNums.slice().sort((a, b) => a - b);
    return {
      size,
      type: 'numeric',
      numMissing,
      min: sorted[0],
      q25: quantileLinearSorted(sorted, 0.25),
      median: medianOfSorted(sorted),
      mean: calcMean(nonMissingNums),
      q75: quantileLinearSorted(sorted, 0.75),
      max: sorted[sorted.length - 1],
      std: nonMissingNums.length === 1 ? NaN : calcStd(nonMissingNums, 1),
    };
  }

  const type: VariableSummary['type'] =
    strCount === nonMissTotal ? 'string' : boolCount === nonMissTotal ? 'boolean' : 'mixed';
  if (type === 'mixed' && numCount > 0) {
    for (let i = 0; i < nonMissingNums.length; i++) {
      const k = String(nonMissingNums[i]);
      catCounts[k] = (catCounts[k] ?? 0) + 1;
    }
  }
  return {
    size,
    type,
    numMissing,
    numUnique: Object.keys(catCounts).length,
    counts: catCounts,
  };
}

/**
 * Compute per-variable summary statistics for a table (column-oriented record or
 * row-oriented record array), 2-D matrix, or 1-D vector (`summary`, MATLAB R2026b parity).
 *
 * Numeric variables report `size`, `numMissing`, `min`, `q25`, `median`, `mean`,
 * `q75`, `max`, and sample `std` (omitting missing values). Categorical/string/boolean
 * variables report `size`, `numMissing`, `numUnique`, and category `counts`.
 *
 * @param data - Column record (`Record<string, unknown[]>`), row records (`Record<string, unknown>[]`),
 *   2-D numeric matrix (`number[][]`), or 1-D vector.
 * @returns A {@link TableSummary} with `numRows`, `numVariables`, and per-variable summaries.
 *   Throws `TypeError` if `data` is null, primitive, or has inconsistent column structures.
 */
export function summary(
  data:
    | Record<string, readonly unknown[] | Float64Array>
    | readonly Record<string, unknown>[]
    | readonly (readonly unknown[])[]
    | readonly unknown[]
    | Float64Array
): TableSummary {
  if (data === null || data === undefined || typeof data !== 'object') {
    throw new TypeError('summary: input must be an array, Float64Array, or table record');
  }

  // Case 1: Float64Array (1-D numeric)
  if (data instanceof Float64Array) {
    return {
      numRows: data.length,
      numVariables: 1,
      variables: { Var1: summarizeColumn(data) },
    };
  }

  // Case 2: Arrays (empty, 2-D matrix, row-oriented records, or 1-D vector)
  if (Array.isArray(data)) {
    if (data.length === 0) {
      return { numRows: 0, numVariables: 0, variables: {} };
    }
    const first = data[0];
    // 2-D matrix: each column becomes Var1..VarK
    if (Array.isArray(first)) {
      const rows = data.length;
      const cols = first.length;
      for (let r = 0; r < rows; r++) {
        if (!Array.isArray(data[r]) || data[r].length !== cols) {
          throw new RangeError('summary: all rows of 2-D input must have equal length');
        }
      }
      const variables: Record<string, VariableSummary> = {};
      for (let c = 0; c < cols; c++) {
        const col = new Array<unknown>(rows);
        for (let r = 0; r < rows; r++) col[r] = data[r][c];
        variables[`Var${c + 1}`] = summarizeColumn(col);
      }
      return { numRows: rows, numVariables: cols, variables };
    }
    // Row-oriented records: [{ a: 1, b: 'x' }, ...]
    if (first !== null && typeof first === 'object') {
      const keySet = new Set<string>();
      for (let r = 0; r < data.length; r++) {
        const rec = data[r];
        if (rec === null || typeof rec !== 'object' || Array.isArray(rec)) {
          throw new TypeError('summary: row-oriented table elements must be plain objects');
        }
        for (const k of Object.keys(rec)) keySet.add(k);
      }
      const keys = Array.from(keySet);
      const variables: Record<string, VariableSummary> = {};
      for (const k of keys) {
        const col = data.map((rec) => Reflect.get(rec, k));
        variables[k] = summarizeColumn(col);
      }
      return { numRows: data.length, numVariables: keys.length, variables };
    }
    // 1-D vector
    return {
      numRows: data.length,
      numVariables: 1,
      variables: { Var1: summarizeColumn(data) },
    };
  }

  // Case 3: Column-oriented table Record<string, unknown[] | Float64Array>
  const entries = Object.entries(data);
  if (entries.length === 0) {
    return { numRows: 0, numVariables: 0, variables: {} };
  }
  const variables: Record<string, VariableSummary> = {};
  let expectedLen = -1;
  for (const [name, col] of entries) {
    if (!Array.isArray(col) && !(col instanceof Float64Array)) {
      throw new TypeError(`summary: column "${name}" must be an array or Float64Array`);
    }
    if (expectedLen === -1) expectedLen = col.length;
    else if (col.length !== expectedLen) {
      throw new RangeError(
        `summary: column "${name}" length (${col.length}) does not match (${expectedLen})`
      );
    }
    variables[name] = summarizeColumn(col);
  }
  return {
    numRows: expectedLen === -1 ? 0 : expectedLen,
    numVariables: entries.length,
    variables,
  };
}
