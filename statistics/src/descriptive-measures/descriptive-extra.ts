/**
 * Extended descriptive statistics, summary helpers, robust estimators,
 * Bayesian MVS intervals, augmented symmetric polynomials, and box plots (#1683).
 *
 * Covers:
 * - `bounds` (Row 25), `MinMax` (Row 52), `maxWithIndex` (Row 7), `minWithIndex` (Row 10),
 *   `maxk` (Row 48), `mink` (Row 51)
 * - `rms` (Row 57), `RootMeanSquare` (Row 18), `rmse` (Row 58), `mape` (Row 47)
 * - `Counts` (Row 32), `tabulate` (Row 62), `crosstab` (Row 33), `grpstats` (Row 43)
 * - `Cumulant` (Row 34), `BiweightLocation` (Row 79), `BiweightMidvariance` (Row 80)
 * - `bayes_mvs` (Row 74), `AugmentedSymmetricPolynomial` (Row 72)
 * - `boxplot` (Row 85), `boxplotgraph` (Row 86)
 *
 * @packageDocumentation
 */
import { divideByScale, powerOfTwoScaleOf } from '@danielsimonjr/mathts-core';
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import {
  gammaQuantile,
  normalQuantile,
  studentTQuantile,
} from '../distribution-functions/cdf-quantile.js';
import { lgamma as _lgamma } from '../probability-laws/error-beta-gamma.js';
import { chi2Contingency } from '../statistical-inference/contingency-and-multiple-testing.js';
import { quantileOfSorted } from '../quantile-numpy-methods.js';

type NumericSequence = readonly number[] | Float64Array | VectorMatrix;
type NumericMatrix2D = readonly (readonly number[])[];

/** Options for {@link bounds}, {@link maxWithIndex}, {@link minWithIndex}, and {@link rms}. */
export interface NanFlagDimOptions {
  /** MATLAB NaN handling flag (`'omitnan'` or `'includenan'`). */
  nanFlag?: 'omitnan' | 'includenan';
  /** Axis for 2D arrays (`0` = column-wise, `1` = row-wise). */
  dim?: number;
  /** Alias for {@link dim}. */
  axis?: number;
}

/** Result of MATLAB-compatible {@link bounds}. */
export interface BoundsResult<T = number | number[]> {
  /** Minimum value(s). */
  min: T;
  /** Maximum value(s). */
  max: T;
}

/** Result of {@link maxWithIndex} and {@link minWithIndex}. */
export interface ExtremumWithIndexResult {
  /** Extreme value. */
  value: number;
  /** 0-based index of the first occurrence of the extreme value (`-1` when empty or NaN). */
  index: number;
}

/** Options for MATLAB-compatible {@link maxk} and {@link mink}. */
export interface TopKOptions {
  /** Compare by `'real'` value (default) or `'abs'` magnitude. */
  comparisonMethod?: 'real' | 'abs';
}

/** Result of MATLAB-compatible {@link maxk} and {@link mink}. */
export interface TopKResult {
  /** Top-`k` extreme values in descending (`maxk`) or ascending (`mink`) order. */
  values: number[];
  /** Corresponding 0-based indices in the original input vector. */
  indices: number[];
}

/** Options for {@link rmse} and {@link mape}. */
export interface ErrorMetricOptions {
  /** MATLAB NaN flag (default `'includenan'`). */
  nanFlag?: 'omitnan' | 'includenan';
  /** Optional non-negative weights (same length as input). */
  weights?: readonly number[] | Float64Array;
  /** For {@link mape}: `'inf'` (default, MATLAB behavior) or `'omit'` to skip zero actuals. */
  zeroAction?: 'inf' | 'omit';
}

/** Single row returned by MATLAB-compatible {@link tabulate}. */
export interface TabulateRow<T = number | string> {
  /** Distinct category or value. */
  value: T;
  /** Frequency count. */
  count: number;
  /** Percentage of total observations (`0..100`). */
  percent: number;
}

/** Options for {@link tabulate}. */
export interface TabulateOptions {
  /** When true on positive-integer data, includes `0`-count rows for `1..max`. */
  includeZeroCounts?: boolean;
}

/** Options for {@link rms}, supporting both MATLAB `nanFlag` and SciPy/pandas `skipNaN`/`skipna`. */
export interface RmsOptions extends NanFlagDimOptions {
  /** Omit NaN values (alias for `nanFlag: 'omitnan'`). */
  skipNaN?: boolean;
  /** Pandas spelling of `skipNaN`. */
  skipna?: boolean;
}

/** Result of two-way MATLAB-compatible {@link crosstabTwoWay}. */
export interface TwoWayCrosstabResult<TR = unknown, TC = unknown> {
  /** Contingency table (`rows x cols`) of joint counts. */
  table: number[][];
  /** Pearson's chi-square test statistic (uncorrected, matching MATLAB). */
  chi2: number;
  /** Chi-square p-value (`NaN` if table has `< 2` rows or `< 2` columns). */
  pValue: number;
  /** Unique sorted `[rowLabels, colLabels]`. */
  labels: [TR[], TC[]];
}

/** Supported summary statistics for MATLAB-compatible {@link grpstats}. */
export type GrpStatsSpec =
  | 'mean'
  | 'sem'
  | 'numel'
  | 'std'
  | 'min'
  | 'max'
  | 'median'
  | 'var'
  | ((values: number[]) => number);

/** Result of MATLAB-compatible {@link grpstats}. */
export interface GrpStatsResult<G = unknown> {
  /** Unique group labels in sorted order. */
  groups: G[];
  /** Number of observations in each group. */
  counts: number[];
  /** Computed statistics keyed by statistic name (or `'fn0'`, etc. for custom callables). */
  stats: Record<string, number[]>;
}

/** Options for Wolfram-compatible {@link Cumulant}. */
export interface CumulantOptions {
  /** When true, returns Fisher's unbiased k-statistic (supported for orders 1..4). Default false. */
  unbiased?: boolean;
}

/** Options for Wolfram-compatible {@link BiweightLocation}. */
export interface BiweightLocationOptions {
  /** Scaling constant `c > 0` (default `6`). */
  c?: number;
  /** Custom starting value (default sample median). */
  initialPoint?: number;
  /** Convergence tolerance (default `1e-12`). */
  tol?: number;
  /** Maximum IRLS iterations (default `100`). */
  maxIterations?: number;
}

/** Single Bayesian parameter summary from {@link bayes_mvs}. */
export interface BayesMvsComponent {
  /** Posterior mean of the parameter. */
  statistic: number;
  /** Credible interval `[lower, upper]` of probability `alpha` centered on the posterior median. */
  minmax: [number, number];
}

/** Result of SciPy-compatible {@link bayes_mvs}. */
export interface BayesMvsResult {
  /** Posterior estimate and credible interval for the mean. */
  mean: BayesMvsComponent;
  /** Posterior estimate and credible interval for the variance. */
  var: BayesMvsComponent;
  /** Posterior estimate and credible interval for the standard deviation. */
  std: BayesMvsComponent;
}

/** Options for {@link boxplot}. */
export interface BoxplotOptions {
  /** Whisker reach as a multiple of IQR (default `1.5`), or `'range'` for full min/max. */
  whis?: number | 'range';
  /** Optional series labels. */
  labels?: readonly string[];
}

/** Computed five-number summary and whiskers for a single box in {@link boxplot}. */
export interface BoxplotSummary {
  /** Label for this series. */
  label: string;
  /** Sample count (finite observations). */
  count: number;
  /** Minimum finite observation. */
  min: number;
  /** First quartile (Q1). */
  q1: number;
  /** Median (Q2). */
  median: number;
  /** Third quartile (Q3). */
  q3: number;
  /** Maximum finite observation. */
  max: number;
  /** Sample mean. */
  mean: number;
  /** Interquartile range (`q3 - q1`). */
  iqr: number;
  /** Lower Tukey whisker (smallest datum `>= q1 - whis * iqr`). */
  lowerWhisker: number;
  /** Upper Tukey whisker (largest datum `<= q3 + whis * iqr`). */
  upperWhisker: number;
  /** Median notch `[median - 1.57 * iqr / sqrt(n), median + 1.57 * iqr / sqrt(n)]`. */
  notch: [number, number];
  /** Observations outside `[lowerWhisker, upperWhisker]`. */
  outliers: number[];
}

/** Options for {@link boxplotgraph}. */
export interface BoxplotGraphOptions extends BoxplotOptions {
  /** SVG width in pixels (default `600`). */
  width?: number;
  /** SVG height in pixels (default `400`). */
  height?: number;
  /** Plot orientation: `'vertical'` (default) or `'horizontal'`. */
  orientation?: 'vertical' | 'horizontal';
  /** Optional chart title. */
  title?: string;
  /** Box fill color (default `'#4c78a8'`). */
  color?: string;
}

/** Result of {@link boxplotgraph}: pure browser-safe SVG string plus box summaries. */
export interface BoxplotGraphResult {
  /** Self-contained SVG markup rendering the box plot. */
  svg: string;
  /** Computed summaries for each rendered box. */
  boxes: BoxplotSummary[];
}

const NANFLAG_DIM_KEYS = new Set(['nanFlag', 'dim', 'axis']);
const TOPK_KEYS = new Set(['comparisonMethod']);
const ERROR_METRIC_KEYS = new Set(['nanFlag', 'weights', 'zeroAction']);
const TABULATE_KEYS = new Set(['includeZeroCounts']);
const CUMULANT_KEYS = new Set(['unbiased']);
const BIWEIGHT_KEYS = new Set(['c', 'initialPoint', 'tol', 'maxIterations']);
const BOXPLOT_KEYS = new Set(['whis', 'labels']);
const BOXPLOT_GRAPH_KEYS = new Set([
  'whis',
  'labels',
  'width',
  'height',
  'orientation',
  'title',
  'color',
]);

function assertKeys(fn: string, obj: object, allowed: ReadonlySet<string>): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) throw new TypeError(`${fn}: unknown option "${key}"`);
  }
}

function is2DArray(x: unknown): x is NumericMatrix2D {
  return Array.isArray(x) && x.length > 0 && Array.isArray(x[0]);
}

function extractRows2D(fn: string, m: NumericMatrix2D): number[][] {
  const cols = m[0].length;
  return m.map((row) => {
    if (!Array.isArray(row) || row.length !== cols) {
      throw new TypeError(`${fn}: 2D input must be rectangular`);
    }
    return row.map((v) => {
      if (typeof v !== 'number') throw new TypeError(`${fn}: matrix entries must be numbers`);
      return v;
    });
  });
}

function transpose2D(rows: readonly (readonly number[])[]): number[][] {
  if (rows.length === 0) return [];
  const ncols = rows[0].length;
  return Array.from({ length: ncols }, (_, j) =>
    Array.from({ length: rows.length }, (_, i) => rows[i][j])
  );
}

function medianSorted(s: readonly number[]): number {
  const n = s.length;
  if (n === 0) return NaN;
  const mid = Math.floor(n / 2);
  return n % 2 === 1 ? s[mid] : 0.5 * (s[mid - 1] + s[mid]);
}

function bounds1D(xs: readonly number[], omitNaN: boolean): { min: number; max: number } {
  if (xs.length === 0) return { min: NaN, max: NaN };
  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  let count = 0;
  for (let i = 0; i < xs.length; i++) {
    const v = xs[i];
    if (Number.isNaN(v)) {
      if (!omitNaN) return { min: NaN, max: NaN };
      continue;
    }
    count++;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return count === 0 ? { min: NaN, max: NaN } : { min: lo, max: hi };
}

/**
 * Return both the smallest and largest elements `{ min, max }`, matching MATLAB `bounds`.
 * Defaults to `'omitnan'` (MATLAB behavior).
 *
 * @param x - Numeric vector or 2D array
 * @param opts - Optional `{ nanFlag, dim / axis }`
 * @returns `{ min, max }`
 */
export function bounds(x: NumericSequence, opts?: NanFlagDimOptions): BoundsResult<number>;
export function bounds(x: NumericMatrix2D, opts?: NanFlagDimOptions): BoundsResult<number[]>;
export function bounds(
  x: NumericSequence | NumericMatrix2D,
  opts?: NanFlagDimOptions
): BoundsResult<number | number[]> {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('bounds: options must be a plain object');
    }
    assertKeys('bounds', opts, NANFLAG_DIM_KEYS);
  }
  const nanFlag = opts?.nanFlag ?? 'omitnan';
  if (nanFlag !== 'omitnan' && nanFlag !== 'includenan') {
    throw new TypeError("bounds: nanFlag must be 'omitnan' or 'includenan'");
  }
  const omitNaN = nanFlag === 'omitnan';

  if (is2DArray(x)) {
    const rows = extractRows2D('bounds', x);
    const axis = opts?.axis ?? opts?.dim ?? 0;
    if (axis !== 0 && axis !== 1) throw new RangeError('bounds: dim/axis must be 0 or 1');
    const slices = axis === 0 ? transpose2D(rows) : rows;
    const mins: number[] = [];
    const maxs: number[] = [];
    for (const s of slices) {
      const b = bounds1D(s, omitNaN);
      mins.push(b.min);
      maxs.push(b.max);
    }
    return { min: mins, max: maxs };
  }
  const vec = numberVector('bounds', x);
  if (vec.length === 0) throw new RangeError('bounds: input must be non-empty');
  return bounds1D(vec, omitNaN);
}

/**
 * Wolfram Language `MinMax`: returns `[min, max]` of `x`, optionally padded by `padding`
 * (either scalar `d` -> `[min - d, max + d]` or `[dLow, dHigh]` -> `[min - dLow, max + dHigh]`).
 *
 * @param x - Non-empty numeric vector
 * @param padding - Optional scalar or `[dLow, dHigh]` padding
 * @returns `[min, max]`
 */
export function MinMax(
  x: NumericSequence,
  padding?: number | readonly [number, number]
): [number, number] {
  const vec = numberVector('MinMax', x);
  if (vec.length === 0) throw new RangeError('MinMax: input must be non-empty');
  const { min, max } = bounds1D(vec, false);
  if (padding === undefined) return [min, max];
  if (typeof padding === 'number') {
    if (Number.isNaN(padding)) return [NaN, NaN];
    return [min - padding, max + padding];
  }
  if (
    !Array.isArray(padding) ||
    padding.length !== 2 ||
    typeof padding[0] !== 'number' ||
    typeof padding[1] !== 'number'
  ) {
    throw new TypeError('MinMax: padding must be a number or [dLow, dHigh] pair');
  }
  return [min - padding[0], max + padding[1]];
}

function extremumIndex1D(
  fn: string,
  x: NumericSequence,
  isMax: boolean,
  opts?: NanFlagDimOptions
): ExtremumWithIndexResult {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError(`${fn}: options must be a plain object`);
    }
    assertKeys(fn, opts, NANFLAG_DIM_KEYS);
  }
  const nanFlag = opts?.nanFlag ?? 'omitnan';
  if (nanFlag !== 'omitnan' && nanFlag !== 'includenan') {
    throw new TypeError(`${fn}: nanFlag must be 'omitnan' or 'includenan'`);
  }
  const vec = numberVector(fn, x);
  if (vec.length === 0) throw new RangeError(`${fn}: input must be non-empty`);
  let bestVal = isMax ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
  let bestIdx = -1;
  for (let i = 0; i < vec.length; i++) {
    const v = vec[i];
    if (Number.isNaN(v)) {
      if (nanFlag === 'includenan') return { value: NaN, index: i };
      continue;
    }
    if (bestIdx === -1 || (isMax ? v > bestVal : v < bestVal)) {
      bestVal = v;
      bestIdx = i;
    }
  }
  return bestIdx === -1 ? { value: NaN, index: -1 } : { value: bestVal, index: bestIdx };
}

/**
 * MATLAB `[M, I] = max(x)`: returns the maximum value and its 0-based index.
 *
 * @param x - Non-empty numeric vector
 * @param opts - Optional `{ nanFlag: 'omitnan' | 'includenan' }` (default `'omitnan'`)
 * @returns `{ value, index }`
 */
export function maxWithIndex(
  x: NumericSequence,
  opts?: NanFlagDimOptions
): ExtremumWithIndexResult {
  return extremumIndex1D('maxWithIndex', x, true, opts);
}

/**
 * MATLAB `[M, I] = min(x)`: returns the minimum value and its 0-based index.
 *
 * @param x - Non-empty numeric vector
 * @param opts - Optional `{ nanFlag: 'omitnan' | 'includenan' }` (default `'omitnan'`)
 * @returns `{ value, index }`
 */
export function minWithIndex(
  x: NumericSequence,
  opts?: NanFlagDimOptions
): ExtremumWithIndexResult {
  return extremumIndex1D('minWithIndex', x, false, opts);
}

function topK(
  fn: string,
  x: NumericSequence,
  k: number,
  largest: boolean,
  opts?: TopKOptions
): TopKResult {
  if (typeof k !== 'number' || !Number.isInteger(k) || k < 0) {
    throw new RangeError(`${fn}: k must be a non-negative integer`);
  }
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError(`${fn}: options must be a plain object`);
    }
    assertKeys(fn, opts, TOPK_KEYS);
  }
  const cmpMethod = opts?.comparisonMethod ?? 'real';
  if (cmpMethod !== 'real' && cmpMethod !== 'abs') {
    throw new TypeError(`${fn}: comparisonMethod must be 'real' or 'abs'`);
  }
  const vec = numberVector(fn, x);
  if (k === 0 || vec.length === 0) return { values: [], indices: [] };

  const finite: Array<{ v: number; key: number; idx: number }> = [];
  const nans: Array<{ v: number; idx: number }> = [];
  for (let i = 0; i < vec.length; i++) {
    const v = vec[i];
    if (Number.isNaN(v)) {
      nans.push({ v, idx: i });
    } else {
      finite.push({ v, key: cmpMethod === 'abs' ? Math.abs(v) : v, idx: i });
    }
  }
  finite.sort((a, b) => {
    const diff = largest ? b.key - a.key : a.key - b.key;
    if (diff !== 0) return diff;
    if (cmpMethod === 'abs' && a.v !== b.v) return largest ? b.v - a.v : a.v - b.v;
    return a.idx - b.idx;
  });

  const count = Math.min(k, vec.length);
  const values: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < finite.length && values.length < count; i++) {
    values.push(finite[i].v);
    indices.push(finite[i].idx);
  }
  for (let i = 0; i < nans.length && values.length < count; i++) {
    values.push(NaN);
    indices.push(nans[i].idx);
  }
  return { values, indices };
}

/**
 * Find the `k` largest elements and their 0-based indices, matching MATLAB `[B, I] = maxk(A, k)`.
 *
 * @param x - Numeric vector
 * @param k - Non-negative integer number of elements to return
 * @param opts - Optional `{ comparisonMethod: 'real' | 'abs' }`
 * @returns `{ values, indices }`
 */
export function maxk(x: NumericSequence, k: number, opts?: TopKOptions): TopKResult {
  return topK('maxk', x, k, true, opts);
}

/**
 * Find the `k` smallest elements and their 0-based indices, matching MATLAB `[B, I] = mink(A, k)`.
 *
 * @param x - Numeric vector
 * @param k - Non-negative integer number of elements to return
 * @param opts - Optional `{ comparisonMethod: 'real' | 'abs' }`
 * @returns `{ values, indices }`
 */
export function mink(x: NumericSequence, k: number, opts?: TopKOptions): TopKResult {
  return topK('mink', x, k, false, opts);
}

/** Overflow/underflow-safe RMS of a 1D vector using exact power-of-2 scaling. */
function rms1D(xs: readonly number[], omitNaN: boolean): number {
  const vals: number[] = [];
  for (let i = 0; i < xs.length; i++) {
    const v = xs[i];
    if (Number.isNaN(v)) {
      if (!omitNaN) return NaN;
      continue;
    }
    vals.push(v);
  }
  if (vals.length === 0) return NaN;
  const scale = powerOfTwoScaleOf(vals);
  if (!Number.isFinite(scale)) {
    // At least one entry is ±Infinity
    return Number.POSITIVE_INFINITY;
  }
  if (scale === 0) return 0;
  const scaled = scale === 1 ? vals : divideByScale(vals, scale);
  let ss = 0;
  for (let i = 0; i < scaled.length; i++) {
    ss += scaled[i] * scaled[i];
  }
  return scale * Math.sqrt(ss / scaled.length);
}

const RMS_OPTION_KEYS = new Set(['nanFlag', 'dim', 'axis', 'skipNaN', 'skipna']);

/**
 * Root-mean-square level `sqrt(mean(x^2))` with overflow/underflow-safe power-of-2 scaling,
 * matching MATLAB `rms`.
 *
 * @param x - Numeric vector, VectorMatrix, or 2D array
 * @param opts - Optional `{ nanFlag: 'includenan' | 'omitnan', skipNaN, skipna, dim / axis }`
 * @returns Scalar RMS (`NaN` for empty input) or per-axis array for 2D input
 */
export function rms(x: NumericSequence, opts?: RmsOptions): number;
export function rms(x: NumericMatrix2D, opts?: RmsOptions): number[];
export function rms(x: NumericSequence | NumericMatrix2D, opts?: RmsOptions): number | number[] {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('rms: options must be a plain object');
    }
    assertKeys('rms', opts, RMS_OPTION_KEYS);
  }
  const nanFlag = opts?.nanFlag ?? 'includenan';
  if (nanFlag !== 'omitnan' && nanFlag !== 'includenan') {
    throw new TypeError("rms: nanFlag must be 'omitnan' or 'includenan'");
  }
  const omitNaN = nanFlag === 'omitnan' || opts?.skipNaN === true || opts?.skipna === true;
  if (is2DArray(x)) {
    const rows = extractRows2D('rms', x);
    const axis = opts?.axis ?? opts?.dim ?? 0;
    if (axis !== 0 && axis !== 1) throw new RangeError('rms: dim/axis must be 0 or 1');
    const slices = axis === 0 ? transpose2D(rows) : rows;
    return slices.map((s) => rms1D(s, omitNaN));
  }
  const vec = numberVector('rms', x);
  if (vec.length === 0) return NaN;
  return rms1D(vec, omitNaN);
}

/**
 * Wolfram Language `RootMeanSquare`: overflow/underflow-safe `sqrt(mean(x^2))`
 * for a vector or column-wise for a 2D matrix.
 *
 * @param x - Numeric vector or 2D matrix
 * @returns Scalar RMS (vector) or per-column RMS array (matrix)
 */
export function RootMeanSquare(x: NumericSequence): number;
export function RootMeanSquare(x: NumericMatrix2D): number[];
export function RootMeanSquare(x: NumericSequence | NumericMatrix2D): number | number[] {
  if (is2DArray(x)) {
    return rms(x, { dim: 0, nanFlag: 'includenan' });
  }
  return rms(x, { nanFlag: 'includenan' });
}

/**
 * Root-mean-square error `sqrt(mean((forecast - actual)^2))` with overflow-safe scaling,
 * optional weights, and MATLAB `nanFlag`, matching MATLAB `rmse(F, A)`.
 *
 * @param forecast - Forecast / predicted values
 * @param actual - Actual / observed values (same length)
 * @param opts - Optional `{ nanFlag, weights }`
 * @returns Root-mean-square error
 */
export function rmse(
  forecast: NumericSequence,
  actual: NumericSequence,
  opts?: ErrorMetricOptions
): number {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('rmse: options must be a plain object');
    }
    assertKeys('rmse', opts, ERROR_METRIC_KEYS);
  }
  const f = numberVector('rmse', forecast);
  const a = numberVector('rmse', actual);
  if (f.length !== a.length) throw new RangeError('rmse: inputs must have the same length');
  if (f.length === 0) throw new RangeError('rmse: inputs must be non-empty');
  const nanFlag = opts?.nanFlag ?? 'includenan';
  if (nanFlag !== 'omitnan' && nanFlag !== 'includenan') {
    throw new TypeError("rmse: nanFlag must be 'omitnan' or 'includenan'");
  }
  const omitNaN = nanFlag === 'omitnan';
  const ws = opts?.weights ? Array.from(opts.weights) : null;
  if (ws && ws.length !== f.length) {
    throw new RangeError('rmse: weights must have the same length as inputs');
  }

  const diffs: number[] = [];
  const keptW: number[] = [];
  for (let i = 0; i < f.length; i++) {
    const d = f[i] - a[i];
    const wi = ws ? ws[i] : 1;
    if (Number.isNaN(d) || Number.isNaN(wi)) {
      if (!omitNaN) return NaN;
      continue;
    }
    if (wi < 0) throw new RangeError('rmse: weights must be non-negative');
    diffs.push(d);
    keptW.push(wi);
  }
  if (diffs.length === 0) return NaN;
  if (!ws) return rms1D(diffs, false);

  let sumW = 0;
  for (const wi of keptW) sumW += wi;
  if (!(sumW > 0)) throw new RangeError('rmse: weights must sum to a positive number');
  const scale = powerOfTwoScaleOf(diffs);
  if (!Number.isFinite(scale)) return Number.POSITIVE_INFINITY;
  if (scale === 0) return 0;
  const scaled = scale === 1 ? diffs : divideByScale(diffs, scale);
  let ss = 0;
  for (let i = 0; i < scaled.length; i++) ss += keptW[i] * scaled[i] * scaled[i];
  return scale * Math.sqrt(ss / sumW);
}

/**
 * Mean absolute percentage error `100 * mean(|forecast - actual| / |actual|)`,
 * matching MATLAB `mape(F, A)` (percentage scale `0..100+`).
 *
 * @param forecast - Forecast / predicted values `F`
 * @param actual - Actual / observed values `A` (same length)
 * @param opts - Optional `{ nanFlag, weights, zeroAction: 'inf' | 'omit' }`
 * @returns Mean absolute percentage error in percent
 */
export function mape(
  forecast: NumericSequence,
  actual: NumericSequence,
  opts?: ErrorMetricOptions
): number {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('mape: options must be a plain object');
    }
    assertKeys('mape', opts, ERROR_METRIC_KEYS);
  }
  const f = numberVector('mape', forecast);
  const a = numberVector('mape', actual);
  if (f.length !== a.length) throw new RangeError('mape: inputs must have the same length');
  if (f.length === 0) throw new RangeError('mape: inputs must be non-empty');
  const nanFlag = opts?.nanFlag ?? 'includenan';
  if (nanFlag !== 'omitnan' && nanFlag !== 'includenan') {
    throw new TypeError("mape: nanFlag must be 'omitnan' or 'includenan'");
  }
  const zeroAction = opts?.zeroAction ?? 'inf';
  if (zeroAction !== 'inf' && zeroAction !== 'omit') {
    throw new TypeError("mape: zeroAction must be 'inf' or 'omit'");
  }
  const omitNaN = nanFlag === 'omitnan';
  const ws = opts?.weights ? Array.from(opts.weights) : null;
  if (ws && ws.length !== f.length) {
    throw new RangeError('mape: weights must have the same length as inputs');
  }

  let sum = 0;
  let sumW = 0;
  for (let i = 0; i < f.length; i++) {
    const fi = f[i];
    const ai = a[i];
    const wi = ws ? ws[i] : 1;
    if (Number.isNaN(fi) || Number.isNaN(ai) || Number.isNaN(wi)) {
      if (!omitNaN) return NaN;
      continue;
    }
    if (wi < 0) throw new RangeError('mape: weights must be non-negative');
    if (ai === 0) {
      if (zeroAction === 'omit') continue;
      if (fi === 0) return NaN;
      return Number.POSITIVE_INFINITY;
    }
    sum += wi * (Math.abs(fi - ai) / Math.abs(ai));
    sumW += wi;
  }
  if (sumW === 0) return NaN;
  return (100 * sum) / sumW;
}

/**
 * Wolfram Language `Counts`: counts occurrences of each distinct element in `list`,
 * preserving first-seen order in a `Map<T, number>`.
 *
 * @param list - Iterable / array of elements
 * @returns `Map` from unique element to frequency count
 */
export function Counts<T>(list: Iterable<T>): Map<T, number> {
  if (
    list === null ||
    list === undefined ||
    typeof (list as { [Symbol.iterator]?: unknown })[Symbol.iterator] !== 'function'
  ) {
    throw new TypeError('Counts: input must be iterable');
  }
  const map = new Map<T, number>();
  for (const item of list) {
    map.set(item, (map.get(item) ?? 0) + 1);
  }
  return map;
}

function compareValues(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  const sa = String(a);
  const sb = String(b);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

/**
 * MATLAB-compatible frequency table `tabulate(x)`: returns sorted unique values with
 * counts and percentages (`0..100`).
 *
 * @param x - Array of numbers or strings
 * @param opts - Optional `{ includeZeroCounts }`
 * @returns Array of `{ value, count, percent }` rows
 */
export function tabulate<T extends number | string>(
  x: readonly T[] | Float64Array,
  opts?: TabulateOptions
): TabulateRow<T>[] {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('tabulate: options must be a plain object');
    }
    assertKeys('tabulate', opts, TABULATE_KEYS);
  }
  const items: T[] = x instanceof Float64Array ? (Array.from(x) as T[]) : Array.from(x);
  const valid: T[] = [];
  for (const v of items) {
    if (typeof v === 'number' && Number.isNaN(v)) continue;
    valid.push(v);
  }
  const total = valid.length;
  if (total === 0) return [];

  const counts = new Map<T, number>();
  let allPosInt = true;
  let maxInt = 0;
  for (const v of valid) {
    counts.set(v, (counts.get(v) ?? 0) + 1);
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 1) {
      allPosInt = false;
    } else if (v > maxInt) {
      maxInt = v;
    }
  }

  if (opts?.includeZeroCounts && allPosInt && maxInt <= 100_000) {
    const out: TabulateRow<T>[] = [];
    for (let k = 1; k <= maxInt; k++) {
      const c = counts.get(k as T) ?? 0;
      out.push({ value: k as T, count: c, percent: (100 * c) / total });
    }
    return out;
  }

  const keys = Array.from(counts.keys()).sort(compareValues);
  return keys.map((value) => {
    const count = counts.get(value) ?? 0;
    return { value, count, percent: (100 * count) / total };
  });
}

/**
 * MATLAB-compatible cross-tabulation `[tbl, chi2, p, labels] = crosstab(x, y)`:
 * builds a contingency table from two raw grouping vectors and computes Pearson's
 * uncorrected chi-square test of independence.
 *
 * @param x - First grouping vector
 * @param y - Second grouping vector (same length as `x`)
 * @returns `{ table, chi2, pValue, labels }`
 */
export function crosstabTwoWay<TR extends number | string, TC extends number | string>(
  x: readonly TR[] | Float64Array,
  y: readonly TC[] | Float64Array
): TwoWayCrosstabResult<TR, TC> {
  const xs: TR[] = x instanceof Float64Array ? (Array.from(x) as TR[]) : Array.from(x);
  const ys: TC[] = y instanceof Float64Array ? (Array.from(y) as TC[]) : Array.from(y);
  if (xs.length !== ys.length) {
    throw new RangeError('crosstab: x and y must have the same length');
  }

  const rowSet = new Set<TR>();
  const colSet = new Set<TC>();
  const pairs: Array<[TR, TC]> = [];
  for (let i = 0; i < xs.length; i++) {
    const rx = xs[i];
    const cy = ys[i];
    if (
      (typeof rx === 'number' && Number.isNaN(rx)) ||
      (typeof cy === 'number' && Number.isNaN(cy))
    ) {
      continue;
    }
    rowSet.add(rx);
    colSet.add(cy);
    pairs.push([rx, cy]);
  }
  const rowLabels = Array.from(rowSet).sort(compareValues);
  const colLabels = Array.from(colSet).sort(compareValues);
  const rowIndex = new Map<TR, number>(rowLabels.map((v, i) => [v, i]));
  const colIndex = new Map<TC, number>(colLabels.map((v, i) => [v, i]));
  const table: number[][] = Array.from({ length: rowLabels.length }, () =>
    new Array<number>(colLabels.length).fill(0)
  );
  for (const [rx, cy] of pairs) {
    const r = rowIndex.get(rx)!;
    const c = colIndex.get(cy)!;
    table[r][c]++;
  }

  if (rowLabels.length < 2 || colLabels.length < 2 || pairs.length === 0) {
    return { table, chi2: NaN, pValue: NaN, labels: [rowLabels, colLabels] };
  }
  const res = chi2Contingency(table, { correction: false });
  return { table, chi2: res.chi2, pValue: res.pValue, labels: [rowLabels, colLabels] };
}

function evalGrpStat(vals: number[], spec: GrpStatsSpec): number {
  const clean = vals.filter((v) => !Number.isNaN(v));
  if (typeof spec === 'function') return spec(clean);
  const n = clean.length;
  if (spec === 'numel') return n;
  if (n === 0) return NaN;
  if (spec === 'mean' || spec === 'std' || spec === 'var' || spec === 'sem') {
    let m = 0;
    for (let i = 0; i < n; i++) m += clean[i];
    m /= n;
    if (spec === 'mean') return m;
    if (n < 2) return spec === 'sem' ? NaN : 0;
    let ss = 0;
    for (let i = 0; i < n; i++) {
      const d = clean[i] - m;
      ss += d * d;
    }
    const v = ss / (n - 1);
    if (spec === 'var') return v;
    const s = Math.sqrt(v);
    return spec === 'std' ? s : s / Math.sqrt(n);
  }
  if (spec === 'min') return bounds1D(clean, false).min;
  if (spec === 'max') return bounds1D(clean, false).max;
  if (spec === 'median') {
    const sorted = [...clean].sort((a, b) => a - b);
    return medianSorted(sorted);
  }
  throw new TypeError(`grpstats: unknown statistic '${String(spec)}'`);
}

/**
 * MATLAB-compatible summary statistics by group `grpstats(x, group, whichstats?)`.
 *
 * @param x - Numeric data vector
 * @param group - Group label array (same length as `x`)
 * @param whichstats - Statistic name/callable or array of them (default `['mean']`)
 * @returns `{ groups, counts, stats }`
 */
export function grpstats<G extends string | number>(
  x: NumericSequence,
  group: readonly G[],
  whichstats: GrpStatsSpec | readonly GrpStatsSpec[] = ['mean']
): GrpStatsResult<G> {
  const xs = numberVector('grpstats', x);
  if (!Array.isArray(group) || group.length !== xs.length) {
    throw new RangeError('grpstats: group must be an array with the same length as x');
  }
  const specs: readonly GrpStatsSpec[] = Array.isArray(whichstats) ? whichstats : [whichstats];
  const buckets = new Map<G, number[]>();
  for (let i = 0; i < xs.length; i++) {
    const g = group[i];
    if (typeof g === 'number' && Number.isNaN(g)) continue;
    let arr = buckets.get(g);
    if (!arr) {
      arr = [];
      buckets.set(g, arr);
    }
    arr.push(xs[i]);
  }
  const groups = Array.from(buckets.keys()).sort(compareValues);
  const counts = groups.map((g) => buckets.get(g)!.filter((v) => !Number.isNaN(v)).length);
  const stats: Record<string, number[]> = {};
  let customIdx = 0;
  for (const spec of specs) {
    const key = typeof spec === 'function' ? spec.name || `fn${customIdx++}` : spec;
    stats[key] = groups.map((g) => evalGrpStat(buckets.get(g)!, spec));
  }
  return { groups, counts, stats };
}

function binomialCoeff(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  const kk = Math.min(k, n - k);
  let res = 1;
  for (let i = 1; i <= kk; i++) {
    res = (res * (n - kk + i)) / i;
  }
  return res;
}

function cumulant1D(xs: readonly number[], r: number, unbiased: boolean): number {
  const n = xs.length;
  if (n === 0) throw new RangeError('Cumulant: input must be non-empty');
  for (let i = 0; i < n; i++) {
    if (Number.isNaN(xs[i])) return NaN;
  }
  let mean = 0;
  for (let i = 0; i < n; i++) mean += xs[i];
  mean /= n;
  if (r === 1) return mean;

  // Central moments mu_0 = 1, mu_1 = 0, mu_k = (1/n) * sum (x_i - mean)^k
  const mu = new Array<number>(r + 1).fill(0);
  mu[0] = 1;
  mu[1] = 0;
  for (let k = 2; k <= r; k++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += Math.pow(xs[i] - mean, k);
    mu[k] = s / n;
  }

  if (unbiased) {
    if (r === 2) return n < 2 ? NaN : (n / (n - 1)) * mu[2];
    if (r === 3) return n < 3 ? NaN : ((n * n) / ((n - 1) * (n - 2))) * mu[3];
    if (r === 4) {
      if (n < 4) return NaN;
      const num = n * n * ((n + 1) * mu[4] - 3 * (n - 1) * mu[2] * mu[2]);
      return num / ((n - 1) * (n - 2) * (n - 3));
    }
    throw new RangeError('Cumulant: unbiased k-statistics are supported for orders r = 1..4');
  }

  // Exact recurrence: kappa_r = mu_r - sum_{m=1}^{r-1} C(r-1, m-1) * kappa_m * mu_{r-m}
  // Using central moments (kappa_1 = 0 for central recurrence, kappa_1 = mean overall).
  const kappa = new Array<number>(r + 1).fill(0);
  kappa[1] = 0;
  for (let k = 2; k <= r; k++) {
    let sum = mu[k];
    for (let m = 2; m < k; m++) {
      sum -= binomialCoeff(k - 1, m - 1) * kappa[m] * mu[k - m];
    }
    kappa[k] = sum;
  }
  return kappa[r];
}

/**
 * Wolfram Language `Cumulant[list, r]`: computes the `r`-th sample cumulant (`r >= 1`)
 * via the exact central-moment recurrence (or Fisher's unbiased k-statistic when `{ unbiased: true }`).
 * Supports 1D vectors and column-wise 2D matrices.
 *
 * @param x - Data vector or 2D matrix
 * @param r - Positive integer cumulant order (`r >= 1`)
 * @param opts - Optional `{ unbiased?: boolean }`
 * @returns `r`-th cumulant (scalar or per-column array)
 */
export function Cumulant(x: NumericSequence, r: number, opts?: CumulantOptions): number;
export function Cumulant(x: NumericMatrix2D, r: number, opts?: CumulantOptions): number[];
export function Cumulant(
  x: NumericSequence | NumericMatrix2D,
  r: number,
  opts?: CumulantOptions
): number | number[] {
  if (typeof r !== 'number' || !Number.isInteger(r) || r < 1) {
    throw new RangeError('Cumulant: order r must be a positive integer');
  }
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('Cumulant: options must be a plain object');
    }
    assertKeys('Cumulant', opts, CUMULANT_KEYS);
  }
  const unbiased = opts?.unbiased ?? false;
  if (is2DArray(x)) {
    const cols = transpose2D(extractRows2D('Cumulant', x));
    return cols.map((col) => cumulant1D(col, r, unbiased));
  }
  const vec = numberVector('Cumulant', x);
  return cumulant1D(vec, r, unbiased);
}

function biweightLocation1D(
  xs: readonly number[],
  c: number,
  initialPoint: number | undefined,
  tol: number,
  maxIter: number
): number {
  const n = xs.length;
  if (n === 0) throw new RangeError('BiweightLocation: input must be non-empty');
  for (let i = 0; i < n; i++) {
    if (Number.isNaN(xs[i])) return NaN;
  }
  const sorted = [...xs].sort((a, b) => a - b);
  let loc = initialPoint ?? medianSorted(sorted);
  for (let iter = 0; iter < maxIter; iter++) {
    const devs = xs.map((v) => Math.abs(v - loc)).sort((a, b) => a - b);
    const madVal = medianSorted(devs);
    if (madVal === 0) return loc;
    const scale = c * madVal;
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      const u = (xs[i] - loc) / scale;
      if (Math.abs(u) < 1) {
        const w = (1 - u * u) * (1 - u * u);
        num += w * xs[i];
        den += w;
      }
    }
    if (den === 0) return loc;
    const next = num / den;
    if (Math.abs(next - loc) <= tol * Math.max(1, Math.abs(loc))) {
      return next;
    }
    loc = next;
  }
  return loc;
}

/**
 * Wolfram Language `BiweightLocation`: Tukey's iteratively reweighted biweight
 * M-estimator of location (default tuning constant `c = 6`).
 * Supports 1D vectors and column-wise 2D matrices.
 *
 * @param x - Data vector or 2D matrix
 * @param cOrOpts - Positive tuning constant `c` (default `6`) or options object
 * @returns Biweight location estimate (scalar or per-column array)
 */
export function BiweightLocation(
  x: NumericSequence,
  cOrOpts?: number | BiweightLocationOptions
): number;
export function BiweightLocation(
  x: NumericMatrix2D,
  cOrOpts?: number | BiweightLocationOptions
): number[];
export function BiweightLocation(
  x: NumericSequence | NumericMatrix2D,
  cOrOpts?: number | BiweightLocationOptions
): number | number[] {
  let c = 6;
  let initialPoint: number | undefined;
  let tol = 1e-12;
  let maxIterations = 100;
  if (typeof cOrOpts === 'number') {
    c = cOrOpts;
  } else if (cOrOpts !== undefined) {
    if (cOrOpts === null || typeof cOrOpts !== 'object' || Array.isArray(cOrOpts)) {
      throw new TypeError('BiweightLocation: second argument must be a number or options object');
    }
    assertKeys('BiweightLocation', cOrOpts, BIWEIGHT_KEYS);
    if (cOrOpts.c !== undefined) c = cOrOpts.c;
    initialPoint = cOrOpts.initialPoint;
    if (cOrOpts.tol !== undefined) tol = cOrOpts.tol;
    if (cOrOpts.maxIterations !== undefined) maxIterations = cOrOpts.maxIterations;
  }
  if (typeof c !== 'number' || !Number.isFinite(c) || c <= 0) {
    throw new RangeError('BiweightLocation: scaling parameter c must be positive and finite');
  }
  if (is2DArray(x)) {
    const cols = transpose2D(extractRows2D('BiweightLocation', x));
    return cols.map((col) => biweightLocation1D(col, c, initialPoint, tol, maxIterations));
  }
  return biweightLocation1D(
    numberVector('BiweightLocation', x),
    c,
    initialPoint,
    tol,
    maxIterations
  );
}

function biweightMidvariance1D(xs: readonly number[], c: number): number {
  const n = xs.length;
  if (n === 0) throw new RangeError('BiweightMidvariance: input must be non-empty');
  for (let i = 0; i < n; i++) {
    if (Number.isNaN(xs[i])) return NaN;
  }
  const sorted = [...xs].sort((a, b) => a - b);
  const med = medianSorted(sorted);
  const devs = xs.map((v) => Math.abs(v - med)).sort((a, b) => a - b);
  const madVal = medianSorted(devs);
  if (madVal === 0) return 0;
  const scale = c * madVal;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    const diff = xs[i] - med;
    const u = diff / scale;
    const u2 = u * u;
    if (u2 < 1) {
      const t = 1 - u2;
      num += diff * diff * t * t * t * t;
      den += t * (1 - 5 * u2);
    }
  }
  if (den === 0) return NaN;
  return (n * num) / (den * den);
}

/**
 * Wolfram Language `BiweightMidvariance`: robust dispersion estimator
 * `n * sum_{|u_i|<1} (x_i - M)^2 (1 - u_i^2)^4 / (sum_{|u_i|<1} (1 - u_i^2)(1 - 5 u_i^2))^2`
 * where `u_i = (x_i - M) / (c * MAD)` and default `c = 9`.
 * Supports 1D vectors and column-wise 2D matrices.
 *
 * @param x - Data vector or 2D matrix
 * @param c - Positive scaling parameter (default `9`)
 * @returns Biweight midvariance (scalar or per-column array)
 */
export function BiweightMidvariance(x: NumericSequence, c?: number): number;
export function BiweightMidvariance(x: NumericMatrix2D, c?: number): number[];
export function BiweightMidvariance(
  x: NumericSequence | NumericMatrix2D,
  c = 9
): number | number[] {
  if (typeof c !== 'number' || !Number.isFinite(c) || c <= 0) {
    throw new RangeError('BiweightMidvariance: scaling parameter c must be positive and finite');
  }
  if (is2DArray(x)) {
    const cols = transpose2D(extractRows2D('BiweightMidvariance', x));
    return cols.map((col) => biweightMidvariance1D(col, c));
  }
  return biweightMidvariance1D(numberVector('BiweightMidvariance', x), c);
}

/**
 * Bayesian confidence (credible) intervals for the mean, variance, and standard deviation
 * under Jeffreys' non-informative prior, matching `scipy.stats.bayes_mvs`.
 *
 * @param data - Sample vector (at least 2 observations; 2D arrays are flattened)
 * @param alpha - Credible probability in `(0, 1)` (default `0.9`)
 * @returns `{ mean, var, std }`, each `{ statistic, minmax: [lower, upper] }`
 */
export function bayes_mvs(data: NumericSequence | NumericMatrix2D, alpha = 0.9): BayesMvsResult {
  if (typeof alpha !== 'number' || !Number.isFinite(alpha) || alpha <= 0 || alpha >= 1) {
    throw new RangeError('bayes_mvs: alpha must be strictly in (0, 1)');
  }
  const flat = is2DArray(data)
    ? extractRows2D('bayes_mvs', data).flat()
    : numberVector('bayes_mvs', data);
  const n = flat.length;
  if (n < 2) {
    throw new RangeError('bayes_mvs: requires at least 2 observations');
  }
  let sum = 0;
  for (let i = 0; i < n; i++) {
    if (Number.isNaN(flat[i])) {
      return {
        mean: { statistic: NaN, minmax: [NaN, NaN] },
        var: { statistic: NaN, minmax: [NaN, NaN] },
        std: { statistic: NaN, minmax: [NaN, NaN] },
      };
    }
    sum += flat[i];
  }
  const xbar = sum / n;
  let ss = 0;
  for (let i = 0; i < n; i++) {
    const d = flat[i] - xbar;
    ss += d * d;
  }
  const C = ss / n;
  const pLo = 0.5 * (1 - alpha);
  const pHi = 0.5 * (1 + alpha);

  if (n > 1000) {
    const zHi = normalQuantile(pHi);
    const mScale = Math.sqrt(C / n);
    const vScale = Math.sqrt(2 / n) * C;
    const sCenter = Math.sqrt(C);
    const sScale = Math.sqrt(C / (2 * n));
    return {
      mean: { statistic: xbar, minmax: [xbar - zHi * mScale, xbar + zHi * mScale] },
      var: { statistic: C, minmax: [C - zHi * vScale, C + zHi * vScale] },
      std: { statistic: sCenter, minmax: [sCenter - zHi * sScale, sCenter + zHi * sScale] },
    };
  }

  const nm1 = n - 1;
  const fac = 0.5 * n * C;
  const val = 0.5 * nm1;

  // Mean: Student-t(df = n - 1, loc = xbar, scale = sqrt(C / (n - 1)))
  const mScale = Math.sqrt(C / nm1);
  const tHi = studentTQuantile(pHi, nm1);
  const meanStat = nm1 > 1 ? xbar : NaN;
  const meanMinmax: [number, number] = [xbar - tHi * mScale, xbar + tHi * mScale];

  // Variance: InvGamma(a = (n - 1) / 2, scale = n * C / 2)
  const varStat = val > 1 ? fac / (val - 1) : Number.POSITIVE_INFINITY;
  const vLo = fac === 0 ? 0 : fac / gammaQuantile(pHi, val, 1);
  const vHi = fac === 0 ? 0 : fac / gammaQuantile(pLo, val, 1);
  const varMinmax: [number, number] = [vLo, vHi];

  // Std: sqrt(InvGamma) = GenGamma(a = val, c = -2, scale = sqrt(fac))
  const stdStat =
    val > 0.5
      ? Math.sqrt(fac) * Math.exp((_lgamma(val - 0.5) as number) - (_lgamma(val) as number))
      : Number.POSITIVE_INFINITY;
  const stdMinmax: [number, number] = [Math.sqrt(vLo), Math.sqrt(vHi)];

  return {
    mean: { statistic: meanStat, minmax: meanMinmax },
    var: { statistic: varStat, minmax: varMinmax },
    std: { statistic: stdStat, minmax: stdMinmax },
  };
}

/**
 * Enumerate all set partitions of `{0, ..., k - 1}` and evaluate Möbius inversion
 * of power sums for {@link AugmentedSymmetricPolynomial}.
 */
function mobiusAugmentedSum(powerSums: Map<number, number>, partition: readonly number[]): number {
  const k = partition.length;
  const blocks: number[][] = [];
  let total = 0;

  const factorial = (m: number): number => {
    let f = 1;
    for (let i = 2; i <= m; i++) f *= i;
    return f;
  };

  const dfs = (idx: number): void => {
    if (idx === k) {
      let coeff = 1;
      let prod = 1;
      for (let b = 0; b < blocks.length; b++) {
        const blk = blocks[b];
        const sz = blk.length;
        if (sz > 1) {
          coeff *= (sz % 2 === 0 ? -1 : 1) * factorial(sz - 1);
        }
        let expSum = 0;
        for (let j = 0; j < sz; j++) expSum += partition[blk[j]];
        prod *= powerSums.get(expSum) ?? 0;
      }
      total += coeff * prod;
      return;
    }
    // Place idx in an existing block
    for (let b = 0; b < blocks.length; b++) {
      blocks[b].push(idx);
      dfs(idx + 1);
      blocks[b].pop();
    }
    // Or open a new block
    blocks.push([idx]);
    dfs(idx + 1);
    blocks.pop();
  };

  dfs(0);
  return total;
}

/**
 * Wolfram Language `AugmentedSymmetricPolynomial[partition, data]`: evaluates
 * `sum_{distinct i_1, ..., i_k} x_{i_1}^{p_1} ... x_{i_k}^{p_k}` in `O(B_k * n)` time
 * via Möbius inversion over set partitions of the power sums.
 *
 * Accepts either `(partition, data)` (Wolfram argument order) or `(data, partition)` — wait:
 * always takes `(partition, data)` matching Wolfram `AugmentedSymmetricPolynomial[r, list]`.
 *
 * @param partition - Non-empty array of positive integer exponents `[p_1, ..., p_k]`
 * @param data - Numeric data vector `[x_1, ..., x_n]`
 * @returns Exact value of the augmented symmetric polynomial (`0` if `k > n`)
 */
export function AugmentedSymmetricPolynomial(
  partition: readonly number[],
  data: NumericSequence
): number {
  if (!Array.isArray(partition) || partition.length === 0) {
    throw new RangeError(
      'AugmentedSymmetricPolynomial: partition must be a non-empty array of integers'
    );
  }
  const exps: number[] = [];
  let maxExp = 0;
  for (const p of partition) {
    if (typeof p !== 'number' || !Number.isInteger(p) || p < 0) {
      throw new RangeError(
        'AugmentedSymmetricPolynomial: partition entries must be non-negative integers'
      );
    }
    exps.push(p);
    maxExp += p;
  }
  if (exps.length > 10) {
    throw new RangeError('AugmentedSymmetricPolynomial: partition length must be <= 10');
  }
  const xs = numberVector('AugmentedSymmetricPolynomial', data);
  const n = xs.length;
  if (exps.length > n) return 0;

  const powerSums = new Map<number, number>();
  powerSums.set(0, n);
  for (let e = 1; e <= maxExp; e++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += Math.pow(xs[i], e);
    powerSums.set(e, s);
  }
  return mobiusAugmentedSum(powerSums, exps);
}

function summarizeBox(
  xs: readonly number[],
  label: string,
  whis: number | 'range'
): BoxplotSummary {
  const clean: number[] = [];
  for (let i = 0; i < xs.length; i++) {
    if (Number.isFinite(xs[i])) clean.push(xs[i]);
  }
  if (clean.length === 0) {
    throw new RangeError(`boxplot: series '${label}' has no finite observations`);
  }
  clean.sort((a, b) => a - b);
  const n = clean.length;
  const minVal = clean[0];
  const maxVal = clean[n - 1];
  const q1 = quantileOfSorted(clean, 0.25, 'linear');
  const med = quantileOfSorted(clean, 0.5, 'linear');
  const q3 = quantileOfSorted(clean, 0.75, 'linear');
  const iqrVal = q3 - q1;
  let meanVal = 0;
  for (let i = 0; i < n; i++) meanVal += clean[i];
  meanVal /= n;

  let lowerWhisker = minVal;
  let upperWhisker = maxVal;
  const outliers: number[] = [];
  if (whis !== 'range') {
    const loFence = q1 - whis * iqrVal;
    const hiFence = q3 + whis * iqrVal;
    lowerWhisker = q1;
    for (let i = 0; i < n; i++) {
      if (clean[i] >= loFence) {
        lowerWhisker = clean[i];
        break;
      }
    }
    upperWhisker = q3;
    for (let i = n - 1; i >= 0; i--) {
      if (clean[i] <= hiFence) {
        upperWhisker = clean[i];
        break;
      }
    }
    for (let i = 0; i < n; i++) {
      if (clean[i] < lowerWhisker || clean[i] > upperWhisker) outliers.push(clean[i]);
    }
  }
  const halfNotch = (1.57 * iqrVal) / Math.sqrt(n);
  return {
    label,
    count: n,
    min: minVal,
    q1,
    median: med,
    q3,
    max: maxVal,
    mean: meanVal,
    iqr: iqrVal,
    lowerWhisker,
    upperWhisker,
    notch: [med - halfNotch, med + halfNotch],
    outliers,
  };
}

/**
 * Compute box-and-whisker summary statistics (five-number summary, Tukey whiskers,
 * notches, mean, and outliers) for one or more data series, matching Mathcad `boxplot`.
 *
 * @param data - Single numeric series or array of numeric series
 * @param opts - Optional `{ whis: number | 'range', labels }`
 * @returns Single {@link BoxplotSummary} (1D input) or array of summaries (multi-series input)
 */
export function boxplot(data: NumericSequence, opts?: BoxplotOptions): BoxplotSummary;
export function boxplot(data: NumericMatrix2D, opts?: BoxplotOptions): BoxplotSummary[];
export function boxplot(
  data: NumericSequence | NumericMatrix2D,
  opts?: BoxplotOptions
): BoxplotSummary | BoxplotSummary[] {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('boxplot: options must be a plain object');
    }
    assertKeys('boxplot', opts, BOXPLOT_KEYS);
  }
  const whis = opts?.whis ?? 1.5;
  if (whis !== 'range' && (typeof whis !== 'number' || !Number.isFinite(whis) || whis < 0)) {
    throw new RangeError("boxplot: whis must be a non-negative finite number or 'range'");
  }
  if (is2DArray(data)) {
    return data.map((series, idx) =>
      summarizeBox(
        numberVector('boxplot', series),
        opts?.labels?.[idx] ?? `Series ${idx + 1}`,
        whis
      )
    );
  }
  return summarizeBox(numberVector('boxplot', data), opts?.labels?.[0] ?? 'Series 1', whis);
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Render a pure browser-safe SVG box-and-whisker plot along with computed {@link boxplot}
 * statistics, matching Mathcad `boxplotgraph`.
 *
 * @param data - Single numeric series or array of numeric series
 * @param opts - Optional `{ whis, labels, width, height, orientation, title, color }`
 * @returns `{ svg, boxes }`
 */
export function boxplotgraph(
  data: NumericSequence | NumericMatrix2D,
  opts?: BoxplotGraphOptions
): BoxplotGraphResult {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('boxplotgraph: options must be a plain object');
    }
    assertKeys('boxplotgraph', opts, BOXPLOT_GRAPH_KEYS);
  }
  const width = opts?.width ?? 600;
  const height = opts?.height ?? 400;
  const orientation = opts?.orientation ?? 'vertical';
  const color = opts?.color ?? '#4c78a8';
  if (!Number.isFinite(width) || width < 100 || !Number.isFinite(height) || height < 100) {
    throw new RangeError('boxplotgraph: width and height must be >= 100');
  }
  if (orientation !== 'vertical' && orientation !== 'horizontal') {
    throw new TypeError("boxplotgraph: orientation must be 'vertical' or 'horizontal'");
  }

  const boxOpts: BoxplotOptions = {
    ...(opts?.whis !== undefined ? { whis: opts.whis } : {}),
    ...(opts?.labels !== undefined ? { labels: opts.labels } : {}),
  };
  const boxes = is2DArray(data) ? boxplot(data, boxOpts) : [boxplot(data, boxOpts)];

  let dataMin = Number.POSITIVE_INFINITY;
  let dataMax = Number.NEGATIVE_INFINITY;
  for (const b of boxes) {
    if (b.min < dataMin) dataMin = b.min;
    if (b.max > dataMax) dataMax = b.max;
  }
  if (dataMin === dataMax) {
    dataMin -= 1;
    dataMax += 1;
  }
  const pad = 0.08 * (dataMax - dataMin);
  const vLo = dataMin - pad;
  const vHi = dataMax + pad;

  const margin = { top: opts?.title ? 40 : 20, right: 24, bottom: 44, left: 56 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect x="0" y="0" width="${width}" height="${height}" fill="#ffffff"/>`,
  ];
  if (opts?.title) {
    parts.push(
      `<text x="${width / 2}" y="24" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="bold">${escapeXml(opts.title)}</text>`
    );
  }
  parts.push(
    `<rect x="${margin.left}" y="${margin.top}" width="${plotW}" height="${plotH}" fill="none" stroke="#cccccc"/>`
  );

  const nBoxes = boxes.length;
  const safeColor = escapeXml(color);
  for (let i = 0; i < nBoxes; i++) {
    const b = boxes[i];
    if (orientation === 'vertical') {
      const slotW = plotW / nBoxes;
      const cx = margin.left + (i + 0.5) * slotW;
      const boxW = Math.min(48, slotW * 0.5);
      const yMap = (v: number): number => margin.top + plotH - ((v - vLo) / (vHi - vLo)) * plotH;
      const yQ1 = yMap(b.q1);
      const yQ3 = yMap(b.q3);
      const yMed = yMap(b.median);
      const yLoW = yMap(b.lowerWhisker);
      const yHiW = yMap(b.upperWhisker);
      parts.push(
        `<line x1="${cx}" y1="${yLoW}" x2="${cx}" y2="${yHiW}" stroke="#333333" stroke-width="1.5"/>`
      );
      parts.push(
        `<line x1="${cx - boxW * 0.3}" y1="${yLoW}" x2="${cx + boxW * 0.3}" y2="${yLoW}" stroke="#333333" stroke-width="1.5"/>`
      );
      parts.push(
        `<line x1="${cx - boxW * 0.3}" y1="${yHiW}" x2="${cx + boxW * 0.3}" y2="${yHiW}" stroke="#333333" stroke-width="1.5"/>`
      );
      parts.push(
        `<rect x="${cx - boxW / 2}" y="${yQ3}" width="${boxW}" height="${Math.max(1, yQ1 - yQ3)}" fill="${safeColor}" fill-opacity="0.6" stroke="#333333" stroke-width="1.5"/>`
      );
      parts.push(
        `<line x1="${cx - boxW / 2}" y1="${yMed}" x2="${cx + boxW / 2}" y2="${yMed}" stroke="#111111" stroke-width="2"/>`
      );
      for (const o of b.outliers) {
        parts.push(
          `<circle cx="${cx}" cy="${yMap(o)}" r="3" fill="none" stroke="#d62728" stroke-width="1.5"/>`
        );
      }
      parts.push(
        `<text x="${cx}" y="${margin.top + plotH + 20}" text-anchor="middle" font-family="sans-serif" font-size="11">${escapeXml(b.label)}</text>`
      );
    } else {
      const slotH = plotH / nBoxes;
      const cy = margin.top + (i + 0.5) * slotH;
      const boxH = Math.min(48, slotH * 0.5);
      const xMap = (v: number): number => margin.left + ((v - vLo) / (vHi - vLo)) * plotW;
      const xQ1 = xMap(b.q1);
      const xQ3 = xMap(b.q3);
      const xMed = xMap(b.median);
      const xLoW = xMap(b.lowerWhisker);
      const xHiW = xMap(b.upperWhisker);
      parts.push(
        `<line x1="${xLoW}" y1="${cy}" x2="${xHiW}" y2="${cy}" stroke="#333333" stroke-width="1.5"/>`
      );
      parts.push(
        `<line x1="${xLoW}" y1="${cy - boxH * 0.3}" x2="${xLoW}" y2="${cy + boxH * 0.3}" stroke="#333333" stroke-width="1.5"/>`
      );
      parts.push(
        `<line x1="${xHiW}" y1="${cy - boxH * 0.3}" x2="${xHiW}" y2="${cy + boxH * 0.3}" stroke="#333333" stroke-width="1.5"/>`
      );
      parts.push(
        `<rect x="${xQ1}" y="${cy - boxH / 2}" width="${Math.max(1, xQ3 - xQ1)}" height="${boxH}" fill="${safeColor}" fill-opacity="0.6" stroke="#333333" stroke-width="1.5"/>`
      );
      parts.push(
        `<line x1="${xMed}" y1="${cy - boxH / 2}" x2="${xMed}" y2="${cy + boxH / 2}" stroke="#111111" stroke-width="2"/>`
      );
      for (const o of b.outliers) {
        parts.push(
          `<circle cx="${xMap(o)}" cy="${cy}" r="3" fill="none" stroke="#d62728" stroke-width="1.5"/>`
        );
      }
      parts.push(
        `<text x="${margin.left - 8}" y="${cy + 4}" text-anchor="end" font-family="sans-serif" font-size="11">${escapeXml(b.label)}</text>`
      );
    }
  }
  parts.push('</svg>');
  return { svg: parts.join('\n'), boxes };
}
