/**
 * Extended quantile, percentile, quartile, MAD, and trimmed-mean functions
 * for NumPy/SciPy, MATLAB, and Wolfram Language parity (#1683).
 *
 * Covers:
 * - `quantile` (all 17 NumPy/SciPy methods incl. `harrell-davis` and `round_*`,
 *   Wolfram `[[a, b], [c, d]]` parameters, weights, axis/dim, NaN policy)
 * - `prctile` (MATLAB `[0, 100]` percentiles, Hazen default, `omitnan` default)
 * - `Quartiles` (Wolfram `[Q1, Q2, Q3]`, `[[0.5, 0], [0, 1]]` default)
 * - `InterquartileRange` (Wolfram `Q3 - Q1`, `[[0.5, 0], [0, 1]]` default)
 * - `percentileofscore` (SciPy `'rank' | 'weak' | 'strict' | 'mean'`)
 * - `median_abs_deviation` (SciPy `scale='normal' | number`, `center`, `nan_policy`, `axis`)
 * - `trimmean` (MATLAB total percent `[0, 100)`, `'round' | 'floor' | 'weighted'`, `omitnan` default)
 *
 * @packageDocumentation
 */
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import {
  assertNumpyQuantileMethod,
  blendNumber,
  quantileOfSorted,
  type NumpyQuantileMethod,
} from '../quantile-numpy-methods.js';
import { NORMAL_MAD_SCALE } from './reduction-extensions.js';
import type { StatsNanPolicy } from './moments.js';
import type { Distribution } from '../families/types.js';

type NumericSequence = readonly number[] | Float64Array | VectorMatrix;
type NumericMatrix2D = readonly (readonly number[])[];

/**
 * Wolfram Language quantile parameter matrix `[[a, b], [c, d]]`.
 *
 * For sorted 1-based sample `s[1..n]` and probability `q in [0, 1]`,
 * `k = a + (n + b) * q`: if `k` is an integer in `[1, n]` the result is `s[k]`;
 * otherwise `s[floor(k)] + (s[ceil(k)] - s[floor(k)]) * (c + d * (k - floor(k)))`
 * with out-of-range indices clamped to `[1, n]`.
 */
export type WolframQuantileParams = readonly [readonly [number, number], readonly [number, number]];

/** Default Wolfram Language parameters for `Quartiles` and `InterquartileRange`: `[[0.5, 0], [0, 1]]`. */
const WOLFRAM_QUARTILE_PARAMS: WolframQuantileParams = [
  [0.5, 0],
  [0, 1],
];

/**
 * Hyndman-Fan sample quantile type 1 to 9 (R `quantile(type=)`, Mathcad and Excel conventions):
 * 1 `inverted_cdf`, 2 `averaged_inverted_cdf`, 3 `closest_observation`,
 * 4 `interpolated_inverted_cdf`, 5 `hazen` (MATLAB), 6 `weibull`, 7 `linear` (the default),
 * 8 `median_unbiased`, 9 `normal_unbiased`.
 */
export type HyndmanFanType = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

const HYNDMAN_FAN: readonly NumpyQuantileMethod[] = [
  'inverted_cdf',
  'averaged_inverted_cdf',
  'closest_observation',
  'interpolated_inverted_cdf',
  'hazen',
  'weibull',
  'linear',
  'median_unbiased',
  'normal_unbiased',
];

/** Read a method name or a Hyndman-Fan type number. */
function quantileMethod(fn: string, method: string | number): NumpyQuantileMethod {
  if (typeof method === 'string') return assertNumpyQuantileMethod(method);
  const name = Number.isInteger(method) ? HYNDMAN_FAN[method - 1] : undefined;
  if (name === undefined) {
    throw new RangeError(
      `${fn}: method must be a method name or a Hyndman-Fan type from 1 to 9 (got ${String(method)})`
    );
  }
  return name;
}

/** Options for {@link quantile}. */
export interface QuantileOptions {
  /**
   * NumPy/SciPy quantile interpolation method (default `'linear'`), or the number of a
   * Hyndman-Fan type ({@link HyndmanFanType}).
   */
  method?: NumpyQuantileMethod | 'inclusive' | 'exclusive' | HyndmanFanType;
  /** Wolfram Language `[[a, b], [c, d]]` quantile parameters (overrides `method`). */
  params?: WolframQuantileParams;
  /** Optional non-negative observation weights (length must match `x`). */
  weights?: readonly number[] | Float64Array;
  /** Axis to reduce along for 2D inputs (`0` = column-wise, `1` = row-wise). */
  axis?: number;
  /** Alias for {@link axis}. */
  dim?: number;
  /** NaN handling policy (`'propagate'`, `'omit'`, `'raise'`). Default `'propagate'`. */
  nanPolicy?: StatsNanPolicy;
  /** SciPy spelling of {@link nanPolicy}. */
  nan_policy?: StatsNanPolicy;
  /** Shorthand for `nanPolicy: 'omit'`. */
  skipNaN?: boolean;
  /** Pandas spelling of {@link skipNaN}. */
  skipna?: boolean;
  /** True when the input is already sorted in ascending order. */
  sorted?: boolean;
}

/** Options for MATLAB-compatible {@link prctile}. */
export interface PrctileOptions {
  /** Quantile method (default `'hazen'`, MATLAB's midpoint rule) or Hyndman-Fan type number. */
  method?: NumpyQuantileMethod | 'exact' | 'approximate' | HyndmanFanType;
  /** Axis to reduce along for 2D inputs (`0` = column-wise, `1` = row-wise). */
  dim?: number;
  /** Alias for {@link dim}. */
  axis?: number;
  /** MATLAB NaN flag (default `'omitnan'`). */
  nanFlag?: 'omitnan' | 'includenan';
}

/** Options for Wolfram-compatible {@link Quartiles} and {@link InterquartileRange}. */
export interface QuartilesOptions {
  /** Wolfram `[[a, b], [c, d]]` parameters (default `[[0.5, 0], [0, 1]]`). */
  params?: WolframQuantileParams;
  /** Alternative NumPy/SciPy method name or Hyndman-Fan type (overrides the Wolfram params). */
  method?: NumpyQuantileMethod | 'inclusive' | 'exclusive' | HyndmanFanType;
  /** NaN handling policy (`'propagate'`, `'omit'`, `'raise'`). Default `'propagate'`. */
  nanPolicy?: StatsNanPolicy;
  /** Shorthand for `nanPolicy: 'omit'`. */
  skipNaN?: boolean;
}

/** Supported `kind` modes for {@link percentileofscore}. */
export type PercentileOfScoreKind = 'rank' | 'weak' | 'strict' | 'mean';

/** Options for {@link percentileofscore}. */
export interface PercentileOfScoreOptions {
  /** Definition of the percentile rank (default `'rank'`). */
  kind?: PercentileOfScoreKind;
  /** NaN handling policy (`'propagate'`, `'omit'`, `'raise'`). Default `'propagate'`. */
  nanPolicy?: StatsNanPolicy;
  /** SciPy spelling of {@link nanPolicy}. */
  nan_policy?: StatsNanPolicy;
}

/** Options for SciPy-compatible {@link median_abs_deviation}. */
export interface MedianAbsDeviationOptions {
  /** Axis to reduce along for 2D inputs (`0`, `1`, or `null` to flatten). */
  axis?: number | null;
  /** Center estimator: `'median'` (default), `'mean'`, or a custom function. */
  center?: 'median' | 'mean' | ((values: number[]) => number);
  /** NaN handling policy (`'propagate'`, `'omit'`, `'raise'`). Default `'propagate'`. */
  nanPolicy?: StatsNanPolicy;
  /** SciPy spelling of {@link nanPolicy}. */
  nan_policy?: StatsNanPolicy;
  /** Scaling divisor: `1` (raw MAD, default), `'normal'` (`0.6744897501960817`), or positive number. */
  scale?: number | 'normal';
}

/** MATLAB trimming flag for {@link trimmean}. */
export type TrimmeanFlag = 'round' | 'floor' | 'weighted';

/** Options for MATLAB-compatible {@link trimmean}. */
export interface TrimmeanOptions {
  /** Trimming rounding rule: `'round'` (default), `'floor'`, or `'weighted'`. */
  flag?: TrimmeanFlag;
  /** MATLAB NaN flag (default `'omitnan'`). */
  nanFlag?: 'omitnan' | 'includenan';
  /** Axis to reduce along for 2D inputs (`0` = column-wise, `1` = row-wise). */
  dim?: number;
  /** Alias for {@link dim}. */
  axis?: number;
}

const QUANTILE_KEYS = new Set([
  'method',
  'params',
  'weights',
  'axis',
  'dim',
  'nanPolicy',
  'nan_policy',
  'skipNaN',
  'skipna',
  'sorted',
]);
const PRCTILE_KEYS = new Set(['method', 'dim', 'axis', 'nanFlag']);
const QUARTILES_KEYS = new Set(['params', 'method', 'nanPolicy', 'skipNaN']);
const POS_KEYS = new Set(['kind', 'nanPolicy', 'nan_policy']);
const MAD_SCIPY_KEYS = new Set(['axis', 'center', 'nanPolicy', 'nan_policy', 'scale']);
const TRIMMEAN_KEYS = new Set(['flag', 'nanFlag', 'dim', 'axis']);

function assertPlainObjectKeys(fn: string, obj: object, allowed: ReadonlySet<string>): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      throw new TypeError(`${fn}: unknown option "${key}"`);
    }
  }
}

function isDistribution(x: unknown): x is Distribution {
  return (
    x !== null &&
    typeof x === 'object' &&
    typeof (x as Partial<Distribution>).quantile === 'function' &&
    typeof (x as Partial<Distribution>).cdf === 'function' &&
    typeof (x as Partial<Distribution>).pdf === 'function'
  );
}

function is2DNumericArray(x: unknown): x is NumericMatrix2D {
  return Array.isArray(x) && x.length > 0 && Array.isArray(x[0]);
}

function isWolframParams(x: unknown): x is WolframQuantileParams {
  return (
    Array.isArray(x) &&
    x.length === 2 &&
    Array.isArray(x[0]) &&
    Array.isArray(x[1]) &&
    x[0].length === 2 &&
    x[1].length === 2 &&
    typeof x[0][0] === 'number' &&
    typeof x[0][1] === 'number' &&
    typeof x[1][0] === 'number' &&
    typeof x[1][1] === 'number'
  );
}

function resolveNanPolicy(
  fn: string,
  opts?: {
    nanPolicy?: StatsNanPolicy;
    nan_policy?: StatsNanPolicy;
    skipNaN?: boolean;
    skipna?: boolean;
  }
): StatsNanPolicy {
  if (!opts) return 'propagate';
  const raw = opts.nanPolicy ?? opts.nan_policy;
  if (raw !== undefined) {
    if (raw !== 'propagate' && raw !== 'omit' && raw !== 'raise') {
      throw new TypeError(`${fn}: nanPolicy must be 'propagate', 'omit', or 'raise'`);
    }
    return raw;
  }
  return opts.skipNaN === true || opts.skipna === true ? 'omit' : 'propagate';
}

function applyNanPolicy(
  fn: string,
  xs: readonly number[],
  policy: StatsNanPolicy
): number[] | null {
  let hasNaN = false;
  for (let i = 0; i < xs.length; i++) {
    if (Number.isNaN(xs[i])) {
      if (policy === 'raise') {
        throw new RangeError(`${fn}: input contains NaN`);
      }
      hasNaN = true;
    }
  }
  if (!hasNaN) return Array.from(xs);
  if (policy === 'propagate') return null;
  const out: number[] = [];
  for (let i = 0; i < xs.length; i++) {
    if (!Number.isNaN(xs[i])) out.push(xs[i]);
  }
  return out;
}

function extractRows2D(fn: string, m: NumericMatrix2D): number[][] {
  const cols = m[0].length;
  const rows: number[][] = [];
  for (let i = 0; i < m.length; i++) {
    const row = m[i];
    if (!Array.isArray(row) || row.length !== cols) {
      throw new TypeError(`${fn}: 2D input must be rectangular`);
    }
    const copy = new Array<number>(cols);
    for (let j = 0; j < cols; j++) {
      const v = row[j];
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: matrix entries must be numbers`);
      }
      copy[j] = v;
    }
    rows.push(copy);
  }
  return rows;
}

function transpose2D(rows: readonly (readonly number[])[]): number[][] {
  if (rows.length === 0) return [];
  const ncols = rows[0].length;
  const cols: number[][] = Array.from({ length: ncols }, () => new Array<number>(rows.length));
  for (let i = 0; i < rows.length; i++) {
    for (let j = 0; j < ncols; j++) {
      cols[j][i] = rows[i][j];
    }
  }
  return cols;
}

/**
 * Evaluate the Wolfram Language parameterized quantile `Quantile[sorted, q, [[a, b], [c, d]]]`.
 */
export function wolframQuantile(
  sorted: ArrayLike<number>,
  q: number,
  params: WolframQuantileParams
): number {
  const n = sorted.length;
  if (n === 0) throw new RangeError('wolframQuantile: input must be non-empty');
  if (Number.isNaN(q)) return NaN;
  if (q < 0 || q > 1) throw new RangeError('wolframQuantile: probability must be in [0, 1]');
  if (n === 1) return sorted[0];

  const [[a, b], [c, d]] = params;
  const k = a + (n + b) * q;
  if (k <= 1) return sorted[0];
  if (k >= n) return sorted[n - 1];

  const fl = Math.floor(k);
  const frac = k - fl;
  // Exact integer index (1-based) returns that order statistic directly.
  if (frac === 0) return sorted[fl - 1];
  const low = sorted[fl - 1];
  const high = sorted[fl];
  const w = c + d * frac;
  if (w === 0) return low;
  if (w === 1) return high;
  return blendNumber(low, high, w);
}

function weightedQuantileLinear(xs: readonly number[], ws: readonly number[], q: number): number {
  if (xs.length !== ws.length) {
    throw new RangeError('quantile: weights must have the same length as x');
  }
  if (Number.isNaN(q)) return NaN;
  if (q < 0 || q > 1) throw new RangeError('quantile: probability must be in [0, 1]');
  const pairs: Array<{ x: number; w: number }> = [];
  let totalW = 0;
  for (let i = 0; i < xs.length; i++) {
    const wi = ws[i];
    if (Number.isNaN(wi) || Number.isNaN(xs[i])) return NaN;
    if (wi < 0) throw new RangeError('quantile: weights must be non-negative');
    if (wi > 0) {
      pairs.push({ x: xs[i], w: wi });
      totalW += wi;
    }
  }
  if (pairs.length === 0 || totalW === 0) {
    throw new RangeError('quantile: weights must sum to a positive value');
  }
  pairs.sort((a, b) => a.x - b.x);
  if (pairs.length === 1) return pairs[0].x;
  const target = q * totalW;
  let cum = 0;
  for (let i = 0; i < pairs.length; i++) {
    cum += pairs[i].w;
    if (cum >= target) return pairs[i].x;
  }
  return pairs[pairs.length - 1].x;
}

function quantile1D(
  xs: readonly number[],
  probs: readonly number[],
  opts: QuantileOptions | undefined
): number[] {
  const policy = resolveNanPolicy('quantile', opts);
  const filtered = applyNanPolicy('quantile', xs, policy);
  if (filtered === null) {
    return probs.map(() => NaN);
  }
  if (filtered.length === 0) {
    return probs.map(() => NaN);
  }
  if (opts?.weights !== undefined) {
    const ws = Array.from(opts.weights);
    if (policy === 'omit' && xs.length === ws.length) {
      const keptX: number[] = [];
      const keptW: number[] = [];
      for (let i = 0; i < xs.length; i++) {
        if (!Number.isNaN(xs[i]) && !Number.isNaN(ws[i])) {
          keptX.push(xs[i]);
          keptW.push(ws[i]);
        }
      }
      if (keptX.length === 0) return probs.map(() => NaN);
      return probs.map((p) => weightedQuantileLinear(keptX, keptW, p));
    }
    return probs.map((p) => weightedQuantileLinear(xs, ws, p));
  }

  const sorted = opts?.sorted ? filtered : [...filtered].sort((a, b) => a - b);
  if (opts?.params !== undefined) {
    if (!isWolframParams(opts.params)) {
      throw new TypeError('quantile: params must be a 2x2 numeric array [[a, b], [c, d]]');
    }
    return probs.map((p) => wolframQuantile(sorted, p, opts.params!));
  }
  const method = quantileMethod('quantile', opts?.method ?? 'linear');
  return probs.map((p) => quantileOfSorted(sorted, p, method));
}

/**
 * Compute sample or distribution quantiles with full NumPy, SciPy (`harrell-davis`,
 * `round_outward`, `round_inward`, `round_nearest`), and Wolfram `[[a, b], [c, d]]`
 * method support.
 *
 * @param x - Data vector, 2D matrix, or `Distribution` object
 * @param q - Probability in `[0, 1]` or array of probabilities
 * @param opts - Optional method, Wolfram params, weights, axis/dim, and NaN policy
 * @returns Scalar quantile (when `q` is scalar and `x` is 1D/distribution) or array
 * @throws TypeError on invalid option keys, invalid input types, or unknown method
 * @throws RangeError when probabilities are outside `[0, 1]` or input is empty
 */
export function quantile(
  x: NumericSequence | Distribution,
  q: number,
  opts?: QuantileOptions
): number;
export function quantile(
  x: NumericSequence | Distribution,
  q: readonly number[] | Float64Array,
  opts?: QuantileOptions
): number[];
export function quantile(
  x: NumericMatrix2D,
  q: number | readonly number[] | Float64Array,
  opts?: QuantileOptions
): number | number[] | number[][];
export function quantile(
  x: NumericSequence | NumericMatrix2D | Distribution,
  q: number | readonly number[] | Float64Array,
  opts?: QuantileOptions
): number | number[] | number[][] {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('quantile: options must be a plain object');
    }
    assertPlainObjectKeys('quantile', opts, QUANTILE_KEYS);
  }

  const scalarQ = typeof q === 'number';
  const probs = scalarQ ? [q] : Array.from(q);
  for (const p of probs) {
    if (typeof p !== 'number') {
      throw new TypeError('quantile: probabilities must be numbers');
    }
    if (!Number.isNaN(p) && (p < 0 || p > 1)) {
      throw new RangeError(`quantile: probability ${p} must be in [0, 1]`);
    }
  }

  if (isDistribution(x)) {
    const out = probs.map((p) => x.quantile(p));
    return scalarQ ? out[0] : out;
  }

  const axis = opts?.axis ?? opts?.dim;
  if (is2DNumericArray(x)) {
    const rows = extractRows2D('quantile', x);
    if (axis === undefined) {
      const flat = rows.flat();
      if (flat.length === 0) throw new RangeError('quantile: input must be non-empty');
      const out = quantile1D(flat, probs, opts);
      return scalarQ ? out[0] : out;
    }
    if (axis !== 0 && axis !== 1) {
      throw new RangeError('quantile: axis must be 0 or 1 for 2D input');
    }
    const slices = axis === 0 ? transpose2D(rows) : rows;
    if (scalarQ) {
      return slices.map((s) => quantile1D(s, probs, opts)[0]);
    }
    return slices.map((s) => quantile1D(s, probs, opts));
  }

  const vec = numberVector('quantile', x);
  if (vec.length === 0) {
    throw new RangeError('quantile: input must be non-empty');
  }
  const out = quantile1D(vec, probs, opts);
  return scalarQ ? out[0] : out;
}

/**
 * MATLAB-compatible percentiles (`prctile(x, p)`), with percentages in `[0, 100]`,
 * midpoint/Hazen interpolation, and `'omitnan'` as default.
 *
 * @param x - Numeric vector or 2D array
 * @param p - Percentage in `[0, 100]` or array of percentages
 * @param opts - Optional method, axis/dim, and MATLAB NaN flag
 * @returns Scalar percentile or array of percentiles
 * @throws TypeError on invalid options or non-numeric arguments
 * @throws RangeError when percentages are outside `[0, 100]` or input is empty
 */
export function prctile(x: NumericSequence, p: number, opts?: PrctileOptions): number;
export function prctile(
  x: NumericSequence,
  p: readonly number[] | Float64Array,
  opts?: PrctileOptions
): number[];
export function prctile(
  x: NumericMatrix2D,
  p: number | readonly number[] | Float64Array,
  opts?: PrctileOptions
): number | number[] | number[][];
export function prctile(
  x: NumericSequence | NumericMatrix2D,
  p: number | readonly number[] | Float64Array,
  opts?: PrctileOptions
): number | number[] | number[][] {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('prctile: options must be a plain object');
    }
    assertPlainObjectKeys('prctile', opts, PRCTILE_KEYS);
  }
  const rawMethod = opts?.method ?? 'hazen';
  const method: NumpyQuantileMethod =
    rawMethod === 'exact' || rawMethod === 'approximate'
      ? 'hazen'
      : quantileMethod('prctile', rawMethod);
  const nanFlag = opts?.nanFlag ?? 'omitnan';
  if (nanFlag !== 'omitnan' && nanFlag !== 'includenan') {
    throw new TypeError("prctile: nanFlag must be 'omitnan' or 'includenan'");
  }
  const nanPolicy: StatsNanPolicy = nanFlag === 'omitnan' ? 'omit' : 'propagate';
  const axis = opts?.axis ?? opts?.dim;

  if (typeof p === 'number') {
    if (!Number.isNaN(p) && (p < 0 || p > 100)) {
      throw new RangeError(`prctile: percentage ${p} must be in [0, 100]`);
    }
    const prob = p / 100;
    if (is2DNumericArray(x)) {
      return quantile(x, prob, { method, nanPolicy, axis: axis ?? 0 });
    }
    return quantile(x, prob, { method, nanPolicy });
  }

  const pcts = Array.from(p);
  const probs = pcts.map((v) => {
    if (typeof v !== 'number') throw new TypeError('prctile: percentages must be numbers');
    if (!Number.isNaN(v) && (v < 0 || v > 100)) {
      throw new RangeError(`prctile: percentage ${v} must be in [0, 100]`);
    }
    return v / 100;
  });
  if (is2DNumericArray(x)) {
    return quantile(x, probs, { method, nanPolicy, axis: axis ?? 0 });
  }
  return quantile(x, probs, { method, nanPolicy });
}

function parseQuartilesSpec(
  fn: string,
  spec?: WolframQuantileParams | QuartilesOptions
): { params?: WolframQuantileParams; method?: NumpyQuantileMethod; nanPolicy: StatsNanPolicy } {
  if (spec === undefined) {
    return { params: WOLFRAM_QUARTILE_PARAMS, nanPolicy: 'propagate' };
  }
  if (isWolframParams(spec)) {
    return { params: spec, nanPolicy: 'propagate' };
  }
  if (spec === null || typeof spec !== 'object' || Array.isArray(spec)) {
    throw new TypeError(`${fn}: second argument must be [[a, b], [c, d]] or an options object`);
  }
  assertPlainObjectKeys(fn, spec, QUARTILES_KEYS);
  const nanPolicy = resolveNanPolicy(fn, spec);
  if (spec.params !== undefined) {
    if (!isWolframParams(spec.params)) {
      throw new TypeError(`${fn}: params must be a 2x2 numeric array [[a, b], [c, d]]`);
    }
    return { params: spec.params, nanPolicy };
  }
  if (spec.method !== undefined) {
    return { method: quantileMethod(fn, spec.method), nanPolicy };
  }
  return { params: WOLFRAM_QUARTILE_PARAMS, nanPolicy };
}

/**
 * Wolfram Language `Quartiles`: returns `[Q1, Q2, Q3]` using the hydrologist
 * parameterization `[[0.5, 0], [0, 1]]` by default, or custom `[[a, b], [c, d]]`
 * parameters / NumPy method. Supports vectors, column-wise 2D matrices, and `Distribution` objects.
 *
 * @param x - Data vector, 2D matrix (column-wise), or `Distribution` object
 * @param paramsOrOpts - Optional Wolfram `[[a, b], [c, d]]` matrix or options object
 * @returns `[Q1, Q2, Q3]` (or per-column array of `[Q1, Q2, Q3]` for a 2D matrix)
 */
export function Quartiles(
  x: NumericSequence | Distribution,
  paramsOrOpts?: WolframQuantileParams | QuartilesOptions
): [number, number, number];
export function Quartiles(
  x: NumericMatrix2D,
  paramsOrOpts?: WolframQuantileParams | QuartilesOptions
): [number, number, number][];
export function Quartiles(
  x: NumericSequence | NumericMatrix2D | Distribution,
  paramsOrOpts?: WolframQuantileParams | QuartilesOptions
): [number, number, number] | [number, number, number][] {
  const spec = parseQuartilesSpec('Quartiles', paramsOrOpts);
  const qs = [0.25, 0.5, 0.75] as const;

  if (isDistribution(x)) {
    return [x.quantile(0.25), x.quantile(0.5), x.quantile(0.75)];
  }
  if (is2DNumericArray(x)) {
    const cols = transpose2D(extractRows2D('Quartiles', x));
    return cols.map((col) => {
      if (col.length === 0) throw new RangeError('Quartiles: input must be non-empty');
      const res = quantile1D(col, qs, spec);
      return [res[0], res[1], res[2]];
    });
  }
  const vec = numberVector('Quartiles', x);
  if (vec.length === 0) throw new RangeError('Quartiles: input must be non-empty');
  const res = quantile1D(vec, qs, spec);
  return [res[0], res[1], res[2]];
}

/**
 * Wolfram Language `InterquartileRange`: returns `Q3 - Q1` using the Wolfram default
 * `[[0.5, 0], [0, 1]]` quartile definition, or custom `[[a, b], [c, d]]` parameters /
 * NumPy method. Supports vectors, column-wise 2D matrices, and `Distribution` objects.
 *
 * @param x - Data vector, 2D matrix (column-wise), or `Distribution` object
 * @param paramsOrOpts - Optional Wolfram `[[a, b], [c, d]]` matrix or options object
 * @returns `Q3 - Q1` (or per-column array for a 2D matrix)
 */
export function InterquartileRange(
  x: NumericSequence | Distribution,
  paramsOrOpts?: WolframQuantileParams | QuartilesOptions
): number;
export function InterquartileRange(
  x: NumericMatrix2D,
  paramsOrOpts?: WolframQuantileParams | QuartilesOptions
): number[];
export function InterquartileRange(
  x: NumericSequence | NumericMatrix2D | Distribution,
  paramsOrOpts?: WolframQuantileParams | QuartilesOptions
): number | number[] {
  const spec = parseQuartilesSpec('InterquartileRange', paramsOrOpts);
  if (isDistribution(x)) {
    return x.quantile(0.75) - x.quantile(0.25);
  }
  if (is2DNumericArray(x)) {
    const cols = transpose2D(extractRows2D('InterquartileRange', x));
    return cols.map((col) => {
      if (col.length === 0) throw new RangeError('InterquartileRange: input must be non-empty');
      const [q1, q3] = quantile1D(col, [0.25, 0.75], spec);
      return q3 - q1;
    });
  }
  const vec = numberVector('InterquartileRange', x);
  if (vec.length === 0) throw new RangeError('InterquartileRange: input must be non-empty');
  const [q1, q3] = quantile1D(vec, [0.25, 0.75], spec);
  return q3 - q1;
}

function scorePercentile1D(
  xs: readonly number[],
  score: number,
  kind: PercentileOfScoreKind
): number {
  const n = xs.length;
  if (n === 0 || Number.isNaN(score)) return NaN;
  let left = 0;
  let right = 0;
  for (let i = 0; i < n; i++) {
    const v = xs[i];
    if (v < score) left++;
    if (v <= score) right++;
  }
  switch (kind) {
    case 'rank':
      return ((left + right + (left < right ? 1 : 0)) * 50) / n;
    case 'weak':
      return (right * 100) / n;
    case 'strict':
      return (left * 100) / n;
    case 'mean':
      return ((left + right) * 50) / n;
  }
}

/**
 * Compute the percentile rank of a score (or array of scores) relative to a sample,
 * matching `scipy.stats.percentileofscore`.
 *
 * @param a - Sample array
 * @param score - Target score or array of scores
 * @param kindOrOpts - `'rank'` (default), `'weak'`, `'strict'`, `'mean'`, or options object
 * @param opts - Optional NaN policy options when `kind` is passed as 3rd argument
 * @returns Percentile rank in `[0, 100]` (or `number[]` when `score` is an array)
 */
export function percentileofscore(
  a: NumericSequence,
  score: number,
  kindOrOpts?: PercentileOfScoreKind | PercentileOfScoreOptions,
  opts?: PercentileOfScoreOptions
): number;
export function percentileofscore(
  a: NumericSequence,
  score: readonly number[] | Float64Array,
  kindOrOpts?: PercentileOfScoreKind | PercentileOfScoreOptions,
  opts?: PercentileOfScoreOptions
): number[];
export function percentileofscore(
  a: NumericSequence,
  score: number | readonly number[] | Float64Array,
  kindOrOpts?: PercentileOfScoreKind | PercentileOfScoreOptions,
  opts?: PercentileOfScoreOptions
): number | number[] {
  let kind: PercentileOfScoreKind = 'rank';
  let optObj: PercentileOfScoreOptions | undefined = opts;
  if (typeof kindOrOpts === 'string') {
    kind = kindOrOpts;
  } else if (kindOrOpts !== undefined) {
    if (kindOrOpts === null || typeof kindOrOpts !== 'object' || Array.isArray(kindOrOpts)) {
      throw new TypeError(
        'percentileofscore: third argument must be a kind string or options object'
      );
    }
    assertPlainObjectKeys('percentileofscore', kindOrOpts, POS_KEYS);
    if (kindOrOpts.kind !== undefined) kind = kindOrOpts.kind;
    optObj = kindOrOpts;
  }
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('percentileofscore: options must be a plain object');
    }
    assertPlainObjectKeys('percentileofscore', opts, POS_KEYS);
  }
  if (kind !== 'rank' && kind !== 'weak' && kind !== 'strict' && kind !== 'mean') {
    throw new TypeError(
      `percentileofscore: kind must be 'rank', 'weak', 'strict', or 'mean', got '${String(kind)}'`
    );
  }

  const raw = numberVector('percentileofscore', a);
  const policy = resolveNanPolicy('percentileofscore', optObj);
  const clean = applyNanPolicy('percentileofscore', raw, policy);

  if (typeof score === 'number') {
    if (clean === null) return NaN;
    return scorePercentile1D(clean, score, kind);
  }
  const scores = Array.from(score);
  for (const s of scores) {
    if (typeof s !== 'number') {
      throw new TypeError('percentileofscore: score values must be numbers');
    }
  }
  if (clean === null) return scores.map(() => NaN);
  return scores.map((s) => scorePercentile1D(clean, s, kind));
}

function median1D(xs: readonly number[]): number {
  const n = xs.length;
  if (n === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(n / 2);
  return n % 2 === 1 ? s[mid] : 0.5 * (s[mid - 1] + s[mid]);
}

function mad1D(
  xs: readonly number[],
  centerFn: (vals: number[]) => number,
  scaleDivisor: number,
  policy: StatsNanPolicy
): number {
  const clean = applyNanPolicy('median_abs_deviation', xs, policy);
  if (clean === null || clean.length === 0) return NaN;
  const c = centerFn(clean);
  if (Number.isNaN(c)) return NaN;
  const devs = new Array<number>(clean.length);
  for (let i = 0; i < clean.length; i++) {
    devs[i] = Math.abs(clean[i] - c);
  }
  return median1D(devs) / scaleDivisor;
}

/**
 * Compute the median absolute deviation of the data, matching
 * `scipy.stats.median_abs_deviation` (including `scale='normal'`, custom `center`,
 * `nan_policy`, and `axis`).
 *
 * @param x - Numeric vector or 2D array
 * @param opts - Optional `{ axis, center, nanPolicy / nan_policy, scale }`
 * @returns Scaled MAD (scalar or per-axis array for 2D input)
 * @throws TypeError on unknown options or invalid `center` / `scale`
 * @throws RangeError when `scale <= 0` or `nan_policy: 'raise'` encounters NaN
 */
export function median_abs_deviation(x: NumericSequence, opts?: MedianAbsDeviationOptions): number;
export function median_abs_deviation(
  x: NumericMatrix2D,
  opts?: MedianAbsDeviationOptions
): number | number[];
export function median_abs_deviation(
  x: NumericSequence | NumericMatrix2D,
  opts?: MedianAbsDeviationOptions
): number | number[] {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('median_abs_deviation: options must be a plain object');
    }
    assertPlainObjectKeys('median_abs_deviation', opts, MAD_SCIPY_KEYS);
  }

  const policy = resolveNanPolicy('median_abs_deviation', opts);
  let scaleDivisor = 1;
  if (opts?.scale !== undefined) {
    if (opts.scale === 'normal') {
      scaleDivisor = NORMAL_MAD_SCALE;
    } else if (typeof opts.scale === 'number' && Number.isFinite(opts.scale) && opts.scale > 0) {
      scaleDivisor = opts.scale;
    } else {
      throw new RangeError(
        "median_abs_deviation: scale must be 'normal' or a positive finite number"
      );
    }
  }

  let centerFn: (vals: number[]) => number = median1D;
  if (opts?.center !== undefined) {
    if (opts.center === 'median') {
      centerFn = median1D;
    } else if (opts.center === 'mean') {
      centerFn = (vals: number[]): number => {
        let s = 0;
        for (let i = 0; i < vals.length; i++) s += vals[i];
        return s / vals.length;
      };
    } else if (typeof opts.center === 'function') {
      centerFn = opts.center;
    } else {
      throw new TypeError("median_abs_deviation: center must be 'median', 'mean', or a function");
    }
  }

  if (is2DNumericArray(x)) {
    const rows = extractRows2D('median_abs_deviation', x);
    const axis = opts?.axis === undefined ? 0 : opts.axis;
    if (axis === null) {
      return mad1D(rows.flat(), centerFn, scaleDivisor, policy);
    }
    if (axis !== 0 && axis !== 1) {
      throw new RangeError('median_abs_deviation: axis must be 0, 1, or null');
    }
    const slices = axis === 0 ? transpose2D(rows) : rows;
    return slices.map((s) => mad1D(s, centerFn, scaleDivisor, policy));
  }

  const vec = numberVector('median_abs_deviation', x);
  return mad1D(vec, centerFn, scaleDivisor, policy);
}

function trimmean1D(
  xs: readonly number[],
  percent: number,
  flag: TrimmeanFlag,
  omitNaN: boolean
): number {
  const clean = applyNanPolicy('trimmean', xs, omitNaN ? 'omit' : 'propagate');
  if (clean === null || clean.length === 0) return NaN;
  const n = clean.length;
  const sorted = [...clean].sort((a, b) => a - b);
  const kFloat = (n * percent) / 200;
  if (kFloat === 0) {
    let s = 0;
    for (let i = 0; i < n; i++) s += sorted[i];
    return s / n;
  }

  if (flag === 'weighted') {
    const kLow = Math.floor(kFloat);
    const frac = kFloat - kLow;
    if (2 * kLow >= n) return NaN;
    if (frac === 0) {
      let s = 0;
      for (let i = kLow; i < n - kLow; i++) s += sorted[i];
      return s / (n - 2 * kLow);
    }
    const edgeWeight = 1 - frac;
    const lowIdx = kLow;
    const highIdx = n - 1 - kLow;
    if (lowIdx === highIdx) return sorted[lowIdx];
    let sum = edgeWeight * (sorted[lowIdx] + sorted[highIdx]);
    let wSum = 2 * edgeWeight;
    for (let i = lowIdx + 1; i < highIdx; i++) {
      sum += sorted[i];
      wSum += 1;
    }
    return sum / wSum;
  }

  const k = flag === 'floor' ? Math.floor(kFloat) : Math.round(kFloat);
  if (2 * k >= n) return NaN;
  let sum = 0;
  for (let i = k; i < n - k; i++) sum += sorted[i];
  return sum / (n - 2 * k);
}

/**
 * MATLAB-compatible trimmed mean (`trimmean(x, percent, flag)`): trims `percent`
 * percent of observations in total (`percent / 2` from each tail) and omits NaN by default.
 *
 * @param x - Numeric vector or 2D array
 * @param percent - Total percentage to trim, in `[0, 100)`
 * @param flagOrOpts - `'round'` (default), `'floor'`, `'weighted'`, or options object
 * @returns Trimmed mean (scalar or per-axis array for 2D input)
 * @throws TypeError on invalid options or flag
 * @throws RangeError when `percent` is outside `[0, 100)`
 */
export function trimmean(
  x: NumericSequence,
  percent: number,
  flagOrOpts?: TrimmeanFlag | TrimmeanOptions
): number;
export function trimmean(
  x: NumericMatrix2D,
  percent: number,
  flagOrOpts?: TrimmeanFlag | TrimmeanOptions
): number[];
export function trimmean(
  x: NumericSequence | NumericMatrix2D,
  percent: number,
  flagOrOpts?: TrimmeanFlag | TrimmeanOptions
): number | number[] {
  if (typeof percent !== 'number' || Number.isNaN(percent) || percent < 0 || percent >= 100) {
    throw new RangeError('trimmean: percent must be a finite number in [0, 100)');
  }
  let flag: TrimmeanFlag = 'round';
  let omitNaN = true;
  let axis: number | undefined;
  if (typeof flagOrOpts === 'string') {
    flag = flagOrOpts;
  } else if (flagOrOpts !== undefined) {
    if (flagOrOpts === null || typeof flagOrOpts !== 'object' || Array.isArray(flagOrOpts)) {
      throw new TypeError('trimmean: third argument must be a flag string or options object');
    }
    assertPlainObjectKeys('trimmean', flagOrOpts, TRIMMEAN_KEYS);
    if (flagOrOpts.flag !== undefined) flag = flagOrOpts.flag;
    if (flagOrOpts.nanFlag !== undefined) {
      if (flagOrOpts.nanFlag !== 'omitnan' && flagOrOpts.nanFlag !== 'includenan') {
        throw new TypeError("trimmean: nanFlag must be 'omitnan' or 'includenan'");
      }
      omitNaN = flagOrOpts.nanFlag === 'omitnan';
    }
    axis = flagOrOpts.axis ?? flagOrOpts.dim;
  }
  if (flag !== 'round' && flag !== 'floor' && flag !== 'weighted') {
    throw new TypeError(
      `trimmean: flag must be 'round', 'floor', or 'weighted', got '${String(flag)}'`
    );
  }

  if (is2DNumericArray(x)) {
    const rows = extractRows2D('trimmean', x);
    const ax = axis ?? 0;
    if (ax !== 0 && ax !== 1) {
      throw new RangeError('trimmean: dim/axis must be 0 or 1 for 2D input');
    }
    const slices = ax === 0 ? transpose2D(rows) : rows;
    return slices.map((s) => trimmean1D(s, percent, flag, omitNaN));
  }
  const vec = numberVector('trimmean', x);
  return trimmean1D(vec, percent, flag, omitNaN);
}
