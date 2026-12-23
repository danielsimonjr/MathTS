/**
 * Time-series containers & forecasting, symbolic formula discovery, unified
 * Wolfram-style `Interpolation` front door, sequence/edit utilities, and `Association` (#1683).
 *
 * Covers:
 * - `EventSeries` (Row 40), `TimeSeries` (Row 63), `TimeSeriesForecast` (Row 64)
 * - `FindFormula` (Row 41)
 * - `Interpolation` (Row 3 front door: `pchip` with Fritsch-Carlson three-point end slopes,
 *   natural cubic `'spline'`, `'linear'`, `'lagrange'`, `'hermite'`)
 * - `EditDistance` (Row 37), `SequenceCount` (Row 60), `Association` (Row 71)
 *
 * @packageDocumentation
 */
import { lstsq } from '@danielsimonjr/mathts-matrix';
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { normalQuantile } from '../distribution-functions/cdf-quantile.js';
import type { SeriesRecord } from '../stochastic-processes/helpers.js';

type NumericSequence = readonly number[] | Float64Array | VectorMatrix;

/** Timestamped event series container matching Wolfram `EventSeries`. */
export interface EventSeriesObject {
  /** Discriminator tag. */
  readonly kind: 'EventSeries';
  /** Sorted timestamps. */
  readonly times: readonly number[];
  /** The same timestamps, under the name that the stochastic-process functions read. */
  readonly timestamps: readonly number[];
  /** Corresponding observation values. */
  readonly values: readonly number[];
  /** The `[time, value]` pairs. */
  readonly path: readonly (readonly [number, number])[];
  /** Number of events. */
  readonly length: number;
  /** Earliest timestamp (`NaN` if empty). */
  readonly firstTime: number;
  /** Latest timestamp (`NaN` if empty). */
  readonly lastTime: number;
  /** Exact lookup at timestamp `t` (`undefined` if no event occurs at `t`). */
  at: (t: number) => number | undefined;
  /** Return a sub-series restricted to `[tStart, tEnd]`. */
  slice: (tStart: number, tEnd: number) => EventSeriesObject;
  /** Transform values while keeping timestamps. */
  mapValues: (fn: (value: number, time: number, index: number) => number) => EventSeriesObject;
  /** Arithmetic mean of values. */
  mean: () => number;
  /** Sample variance (`ddof = 1`) of values. */
  variance: () => number;
}

/** Resampling method for Wolfram-compatible {@link TimeSeries}. */
export type TimeSeriesResamplingMethod = 'linear' | 'hold' | 'nearest' | 'step';

/** Options for {@link TimeSeries}. */
export interface TimeSeriesOptions {
  /** Interpolation/resampling rule between samples (default `'linear'`). */
  resamplingMethod?: TimeSeriesResamplingMethod;
}

/** Continuous-time interpolated series container matching Wolfram `TimeSeries`. */
export interface TimeSeriesObject {
  /** Discriminator tag. */
  readonly kind: 'TimeSeries';
  /** Sorted timestamps. */
  readonly times: readonly number[];
  /** The same timestamps, under the name that the stochastic-process functions read. */
  readonly timestamps: readonly number[];
  /** Corresponding observation values. */
  readonly values: readonly number[];
  /** The `[time, value]` pairs. */
  readonly path: readonly (readonly [number, number])[];
  /** Number of stored knots. */
  readonly length: number;
  /** Earliest timestamp. */
  readonly firstTime: number;
  /** Latest timestamp. */
  readonly lastTime: number;
  /** Active resampling method. */
  readonly resamplingMethod: TimeSeriesResamplingMethod;
  /** Evaluate the time series at timestamp `t` (interpolated via `resamplingMethod`). */
  at: (t: number) => number;
  /** Resample the time series at an array of target timestamps. */
  resample: (targetTimes: readonly number[]) => TimeSeriesObject;
  /** Return a sub-series restricted to `[tStart, tEnd]`. */
  slice: (tStart: number, tEnd: number) => TimeSeriesObject;
  /** Compute `order`-th finite differences of values (default `order = 1`). */
  differences: (order?: number) => TimeSeriesObject;
  /** Simple moving average with window width `window`. */
  movingAverage: (window: number) => TimeSeriesObject;
  /** Arithmetic mean of stored values. */
  mean: () => number;
  /** Sample variance (`ddof = 1`) of stored values. */
  variance: () => number;
}

/** Forecasting model choice for {@link TimeSeriesForecast}. */
export type ForecastMethod = 'auto' | 'ar' | 'ses' | 'holt' | 'linear';

/** Options for {@link TimeSeriesForecast}. */
export interface TimeSeriesForecastOptions {
  /** Forecasting model (default `'auto'`). */
  method?: ForecastMethod;
  /** Autoregressive order `p` for `'ar'` or maximum order for `'auto'` (default `min(5, floor(n/3))`). */
  order?: number;
  /** Smoothing parameter `alpha in (0, 1]` for `'ses'` / `'holt'` (default `0.3`). */
  alpha?: number;
  /** Trend smoothing parameter `beta in (0, 1]` for `'holt'` (default `0.1`). */
  beta?: number;
  /** Forecast interval confidence level in `(0, 1)` (default `0.95`). */
  confidenceLevel?: number;
}

/** Result of {@link TimeSeriesForecast}. */
export interface TimeSeriesForecastResult {
  /** Point forecasts for horizons `1..steps`. */
  values: number[];
  /** Extrapolated timestamps for each forecast step. */
  times: number[];
  /** Forecast standard errors at each step. */
  standardErrors: number[];
  /** Lower confidence bounds. */
  lower: number[];
  /** Upper confidence bounds. */
  upper: number[];
  /** Model selected/used. */
  model: string;
  /** AR order if applicable (`0` for non-AR models). */
  order: number;
}

/** Options for Wolfram-compatible {@link FindFormula}. */
export interface FindFormulaOptions {
  /** Number of top-ranked candidate formulas to return (default `1` returns the best candidate). */
  topK?: number;
  /** Maximum polynomial degree to test (default `4`). */
  maxDegree?: number;
  /** Ranking criterion: `'bic'` (default), `'aic'`, or `'rmse'`. */
  criterion?: 'bic' | 'aic' | 'rmse';
}

/** Candidate formula discovered by {@link FindFormula}. */
export interface FormulaCandidate {
  /** Human-readable mathematical expression string in `x`. */
  expression: string;
  /** Model family name (`'constant'`, `'linear'`, `'polynomial'`, `'exponential'`, `'logarithmic'`, `'power'`, `'reciprocal'`, `'sinusoidal'`). */
  family: string;
  /** Fitted parameter values. */
  params: number[];
  /** Coefficient of determination `R^2`. */
  r2: number;
  /** Root-mean-square error on training data. */
  rmse: number;
  /** Bayesian Information Criterion. */
  bic: number;
  /** Akaike Information Criterion. */
  aic: number;
  /** Evaluate the discovered formula at `x`. */
  evaluate: (x: number) => number;
}

/** Interpolation method for Wolfram-compatible {@link Interpolation}. */
export type InterpolationMethod = 'auto' | 'spline' | 'pchip' | 'linear' | 'lagrange' | 'hermite';

/** Options for {@link Interpolation}. */
export interface InterpolationOptions {
  /** Polynomial order: `1` (linear), `2` (quadratic), or `3` (cubic, default). */
  interpolationOrder?: number;
  /** Interpolation algorithm (default `'auto'`, selecting `'linear'` for order 1 and `'spline'` for order 3). */
  method?: InterpolationMethod;
}

/** Callable interpolating function returned by {@link Interpolation}. */
export interface InterpolatingFunction {
  /** Evaluate interpolant at `x`. */
  (x: number): number;
  /** Evaluate interpolant at `x` (scalar or array). */
  evaluate: { (x: number): number; (x: readonly number[]): number[] };
  /** Evaluate first derivative at `x`. */
  derivative: (x: number) => number;
  /** Interpolation domain `[xMin, xMax]`. */
  readonly domain: readonly [number, number];
  /** Effective polynomial order. */
  readonly order: number;
  /** Resolved interpolation method. */
  readonly method: Exclude<InterpolationMethod, 'auto'>;
}

/** Options for Wolfram-compatible {@link EditDistance}. */
export interface EditDistanceOptions {
  /** Ignore ASCII case when comparing strings (default `false`). */
  ignoreCase?: boolean;
  /** Include adjacent transpositions (Optimal String Alignment / Damerau-Levenshtein). Default `false`. */
  damerau?: boolean;
  /** Custom operation costs `{ insert, delete, substitute }` (all default `1`). */
  weights?: { insert?: number; delete?: number; substitute?: number };
}

/** Options for Wolfram-compatible {@link SequenceCount}. */
export interface SequenceCountOptions {
  /** Count overlapping matches when `true` (default `false`, matching Wolfram `Overlaps -> False`). */
  overlaps?: boolean;
}

/** Ordered key-value container matching Wolfram `Association`. */
export interface AssociationObject<K = string, V = unknown> extends Iterable<[K, V]> {
  /** Discriminator tag. */
  readonly kind: 'Association';
  /** Number of key-value pairs. */
  readonly length: number;
  /** Retrieve value for `key` (or `defaultValue` if absent). */
  get: (key: K, defaultValue?: V) => V | undefined;
  /** Return a new Association with `key -> value` inserted/updated. */
  set: (key: K, value: V) => AssociationObject<K, V>;
  /** True if `key` is present. */
  has: (key: K) => boolean;
  /** Return a new Association without `key`. */
  delete: (key: K) => AssociationObject<K, V>;
  /** Keys in insertion order. */
  keys: () => K[];
  /** Values in insertion order. */
  values: () => V[];
  /** `[key, value]` pairs in insertion order. */
  entries: () => [K, V][];
  /** Map every value while preserving keys and order. */
  map: <U>(fn: (value: V, key: K) => U) => AssociationObject<K, U>;
  /** Filter entries by predicate. */
  filter: (fn: (value: V, key: K) => boolean) => AssociationObject<K, V>;
  /** Merge with another Association (combining collisions with `combiner` or taking right value). */
  merge: (
    other: AssociationObject<K, V>,
    combiner?: (left: V, right: V, key: K) => V
  ) => AssociationObject<K, V>;
  /** Convert to a plain JS object (string keys). */
  toObject: () => Record<string, V>;
  /** Convert to a native `Map<K, V>`. */
  toMap: () => Map<K, V>;
}

const TS_OPT_KEYS = new Set(['resamplingMethod']);
const FORECAST_KEYS = new Set(['method', 'order', 'alpha', 'beta', 'confidenceLevel']);
const FORMULA_KEYS = new Set(['topK', 'maxDegree', 'criterion']);
const INTERP_KEYS = new Set(['interpolationOrder', 'method']);
const EDIT_KEYS = new Set(['ignoreCase', 'damerau', 'weights']);
const SEQ_KEYS = new Set(['overlaps']);

function assertKeys(fn: string, obj: object, allowed: ReadonlySet<string>): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) throw new TypeError(`${fn}: unknown option "${key}"`);
  }
}

function parseTimeValuePairs(
  fn: string,
  arg1: readonly (readonly [number, number])[] | NumericSequence,
  arg2?: NumericSequence
): { times: number[]; values: number[] } {
  let pairs: [number, number][];
  if (arg2 !== undefined) {
    const ts = numberVector(fn, arg1 as NumericSequence);
    const vs = numberVector(fn, arg2);
    if (ts.length !== vs.length) {
      throw new RangeError(`${fn}: times and values must have the same length`);
    }
    pairs = ts.map((t, i) => [t, vs[i]]);
  } else if (Array.isArray(arg1) && arg1.length > 0 && Array.isArray(arg1[0])) {
    pairs = (arg1 as readonly (readonly [number, number])[]).map((p) => {
      if (
        !Array.isArray(p) ||
        p.length !== 2 ||
        typeof p[0] !== 'number' ||
        typeof p[1] !== 'number'
      ) {
        throw new TypeError(`${fn}: expected [time, value] numeric pairs`);
      }
      return [p[0], p[1]];
    });
  } else {
    const vs = numberVector(fn, arg1 as NumericSequence);
    pairs = vs.map((v, i) => [i, v]);
  }
  for (const [t, v] of pairs) {
    if (!Number.isFinite(t)) throw new RangeError(`${fn}: timestamps must be finite`);
    if (typeof v !== 'number') throw new TypeError(`${fn}: values must be numbers`);
  }
  pairs.sort((a, b) => a[0] - b[0]);
  return {
    times: pairs.map((p) => p[0]),
    values: pairs.map((p) => p[1]),
  };
}

function meanOf(xs: readonly number[]): number {
  if (xs.length === 0) return NaN;
  let s = 0;
  for (let i = 0; i < xs.length; i++) s += xs[i];
  return s / xs.length;
}

function sampleVarOf(xs: readonly number[]): number {
  const n = xs.length;
  if (n < 2) return NaN;
  const m = meanOf(xs);
  let ss = 0;
  for (let i = 0; i < n; i++) ss += (xs[i] - m) ** 2;
  return ss / (n - 1);
}

function buildEventSeries(times: number[], values: number[]): EventSeriesObject {
  const n = times.length;
  const map = new Map<number, number>();
  for (let i = 0; i < n; i++) map.set(times[i], values[i]);

  return {
    kind: 'EventSeries',
    times,
    timestamps: times,
    values,
    path: times.map((t, i) => [t, values[i]] as const),
    length: n,
    firstTime: n > 0 ? times[0] : NaN,
    lastTime: n > 0 ? times[n - 1] : NaN,
    at: (t: number) => map.get(t),
    slice: (tStart: number, tEnd: number) => {
      const nt: number[] = [];
      const nv: number[] = [];
      for (let i = 0; i < n; i++) {
        if (times[i] >= tStart && times[i] <= tEnd) {
          nt.push(times[i]);
          nv.push(values[i]);
        }
      }
      return buildEventSeries(nt, nv);
    },
    mapValues: (fn) =>
      buildEventSeries(
        [...times],
        values.map((v, i) => fn(v, times[i], i))
      ),
    mean: () => meanOf(values),
    variance: () => sampleVarOf(values),
  };
}

/**
 * Wolfram Language `EventSeries`: timestamped sequence of events without implicit
 * interpolation between timestamps.
 *
 * Accepts `[[t0, v0], ...]`, `(times, values)`, or `(values)` (implicit timestamps `0, 1, ...`).
 */
export function EventSeries(
  dataOrTimes: readonly (readonly [number, number])[] | NumericSequence,
  values?: NumericSequence
): EventSeriesObject {
  const parsed = parseTimeValuePairs('EventSeries', dataOrTimes, values);
  return buildEventSeries(parsed.times, parsed.values);
}

function buildTimeSeries(
  times: number[],
  values: number[],
  resamplingMethod: TimeSeriesResamplingMethod
): TimeSeriesObject {
  const n = times.length;
  const at = (t: number): number => {
    if (n === 0 || Number.isNaN(t)) return NaN;
    if (t < times[0] || t > times[n - 1]) return NaN;
    if (t === times[0]) return values[0];
    if (t === times[n - 1]) return values[n - 1];
    // Binary search for largest i with times[i] <= t
    let lo = 0;
    let hi = n - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >>> 1;
      if (times[mid] <= t) lo = mid;
      else hi = mid;
    }
    if (times[lo] === t) return values[lo];
    if (times[hi] === t) return values[hi];
    if (resamplingMethod === 'hold' || resamplingMethod === 'step') return values[lo];
    if (resamplingMethod === 'nearest') {
      return t - times[lo] <= times[hi] - t ? values[lo] : values[hi];
    }
    const frac = (t - times[lo]) / (times[hi] - times[lo]);
    return values[lo] + frac * (values[hi] - values[lo]);
  };

  return {
    kind: 'TimeSeries',
    times,
    timestamps: times,
    values,
    path: times.map((t, i) => [t, values[i]] as const),
    length: n,
    firstTime: n > 0 ? times[0] : NaN,
    lastTime: n > 0 ? times[n - 1] : NaN,
    resamplingMethod,
    at,
    resample: (targetTimes: readonly number[]) => {
      const sorted = [...targetTimes].sort((a, b) => a - b);
      return buildTimeSeries(sorted, sorted.map(at), resamplingMethod);
    },
    slice: (tStart: number, tEnd: number) => {
      const nt: number[] = [];
      const nv: number[] = [];
      for (let i = 0; i < n; i++) {
        if (times[i] >= tStart && times[i] <= tEnd) {
          nt.push(times[i]);
          nv.push(values[i]);
        }
      }
      return buildTimeSeries(nt, nv, resamplingMethod);
    },
    differences: (order = 1) => {
      if (!Number.isInteger(order) || order < 1) {
        throw new RangeError('TimeSeries.differences: order must be a positive integer');
      }
      let curT = [...times];
      let curV = [...values];
      for (let k = 0; k < order; k++) {
        const nextV: number[] = [];
        for (let i = 1; i < curV.length; i++) nextV.push(curV[i] - curV[i - 1]);
        curT = curT.slice(1);
        curV = nextV;
      }
      return buildTimeSeries(curT, curV, resamplingMethod);
    },
    movingAverage: (window: number) => {
      if (!Number.isInteger(window) || window < 1 || window > n) {
        throw new RangeError(`TimeSeries.movingAverage: window must be an integer in [1, ${n}]`);
      }
      const outT: number[] = [];
      const outV: number[] = [];
      let sum = 0;
      for (let i = 0; i < n; i++) {
        sum += values[i];
        if (i >= window) sum -= values[i - window];
        if (i >= window - 1) {
          outT.push(times[i]);
          outV.push(sum / window);
        }
      }
      return buildTimeSeries(outT, outV, resamplingMethod);
    },
    mean: () => meanOf(values),
    variance: () => sampleVarOf(values),
  };
}

/**
 * Wolfram Language `TimeSeries`: continuous-time interpolated time-series object.
 *
 * Accepts `[[t0, v0], ...]`, `(times, values, opts?)`, or `(values, opts?)`.
 */
export function TimeSeries(
  dataOrTimes: readonly (readonly [number, number])[] | NumericSequence,
  valuesOrOpts?: NumericSequence | TimeSeriesOptions,
  opts?: TimeSeriesOptions
): TimeSeriesObject {
  let valsArg: NumericSequence | undefined;
  let optObj: TimeSeriesOptions | undefined = opts;
  if (
    valuesOrOpts !== undefined &&
    !Array.isArray(valuesOrOpts) &&
    !(valuesOrOpts instanceof Float64Array) &&
    typeof valuesOrOpts === 'object' &&
    valuesOrOpts !== null &&
    typeof (valuesOrOpts as { toArray?: unknown }).toArray !== 'function'
  ) {
    optObj = valuesOrOpts as TimeSeriesOptions;
  } else {
    valsArg = valuesOrOpts as NumericSequence | undefined;
  }

  if (optObj !== undefined) {
    assertKeys('TimeSeries', optObj, TS_OPT_KEYS);
  }
  const method: TimeSeriesResamplingMethod = optObj?.resamplingMethod ?? 'linear';
  if (method !== 'linear' && method !== 'hold' && method !== 'nearest' && method !== 'step') {
    throw new TypeError(
      "TimeSeries: resamplingMethod must be 'linear', 'hold', 'nearest', or 'step'"
    );
  }
  const parsed = parseTimeValuePairs('TimeSeries', dataOrTimes, valsArg);
  return buildTimeSeries(parsed.times, parsed.values, method);
}

/** Levinson-Durbin recursion for AR(p) coefficients from autocovariances `r[0..p]`. */
function levinsonDurbin(r: readonly number[], p: number): { phi: number[]; sigma2: number } | null {
  if (!(r[0] > 0)) return null;
  let phi: number[] = [];
  let e = r[0];
  for (let k = 1; k <= p; k++) {
    let acc = r[k];
    for (let j = 0; j < k - 1; j++) acc -= phi[j] * r[k - 1 - j];
    const lam = acc / e;
    if (!Number.isFinite(lam) || Math.abs(lam) >= 0.999999) return null;
    const next = new Array<number>(k);
    for (let j = 0; j < k - 1; j++) next[j] = phi[j] - lam * phi[k - 2 - j];
    next[k - 1] = lam;
    phi = next;
    e *= 1 - lam * lam;
    if (!(e > 0)) return null;
  }
  return { phi, sigma2: e };
}

/**
 * Wolfram Language `TimeSeriesForecast`: forecasts a time series `steps` horizons ahead
 * using AR(p) (Levinson-Durbin with AIC order selection), Simple Exponential Smoothing,
 * Holt's linear trend smoothing, or linear trend extrapolation, returning point forecasts
 * and confidence intervals.
 *
 * @param series - Numeric array, or a time series or event series object
 * @param steps - Positive integer forecast horizon
 * @param opts - Optional `{ method, order, alpha, beta, confidenceLevel }`
 * @returns A {@link TimeSeriesForecastResult}
 */
export function TimeSeriesForecast(
  series: NumericSequence | SeriesRecord,
  steps: number,
  opts?: TimeSeriesForecastOptions
): TimeSeriesForecastResult {
  if (!Number.isInteger(steps) || steps < 1) {
    throw new RangeError('TimeSeriesForecast: steps must be a positive integer');
  }
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('TimeSeriesForecast: options must be a plain object');
    }
    assertKeys('TimeSeriesForecast', opts, FORECAST_KEYS);
  }

  let times: number[];
  let ys: number[];
  if (
    series !== null &&
    typeof series === 'object' &&
    'kind' in series &&
    (series.kind === 'TimeSeries' || series.kind === 'EventSeries')
  ) {
    times = Array.from(series.timestamps);
    ys = Array.from(series.values);
  } else {
    ys = numberVector('TimeSeriesForecast', series as NumericSequence);
    times = ys.map((_, i) => i);
  }
  const n = ys.length;
  if (n < 2) throw new RangeError('TimeSeriesForecast: requires at least 2 observations');
  for (const v of ys) {
    if (!Number.isFinite(v)) throw new RangeError('TimeSeriesForecast: values must be finite');
  }

  const dt = n >= 2 ? (times[n - 1] - times[0]) / (n - 1) : 1;
  const lastT = times[n - 1];
  const outTimes = Array.from({ length: steps }, (_, h) => lastT + (h + 1) * dt);

  const cl = opts?.confidenceLevel ?? 0.95;
  if (!(cl > 0 && cl < 1)) {
    throw new RangeError('TimeSeriesForecast: confidenceLevel must be strictly in (0, 1)');
  }
  const z = normalQuantile(0.5 * (1 + cl));
  const method: ForecastMethod = opts?.method ?? 'auto';

  const makeOutput = (
    preds: number[],
    ses: number[],
    model: string,
    order: number
  ): TimeSeriesForecastResult => ({
    values: preds,
    times: outTimes,
    standardErrors: ses,
    lower: preds.map((v, i) => v - z * ses[i]),
    upper: preds.map((v, i) => v + z * ses[i]),
    model,
    order,
  });

  if (method === 'linear') {
    const X = times.map((t) => [1, t]);
    const [b0, b1] = lstsq(X, ys);
    let rss = 0;
    for (let i = 0; i < n; i++) rss += (ys[i] - (b0 + b1 * times[i])) ** 2;
    const seBase = Math.sqrt(rss / Math.max(1, n - 2));
    const preds = outTimes.map((t) => b0 + b1 * t);
    const ses = outTimes.map((_, h) => seBase * Math.sqrt(1 + (h + 1) / n));
    return makeOutput(preds, ses, 'linear', 0);
  }

  if (method === 'ses') {
    const alpha = opts?.alpha ?? 0.3;
    if (!(alpha > 0 && alpha <= 1))
      throw new RangeError('TimeSeriesForecast: alpha must be in (0, 1]');
    let level = ys[0];
    let rss = 0;
    for (let i = 1; i < n; i++) {
      const err = ys[i] - level;
      rss += err * err;
      level = alpha * ys[i] + (1 - alpha) * level;
    }
    const sigma = Math.sqrt(rss / Math.max(1, n - 1));
    const preds = Array.from({ length: steps }, () => level);
    const ses = Array.from({ length: steps }, (_, h) => sigma * Math.sqrt(1 + h * alpha * alpha));
    return makeOutput(preds, ses, 'ses', 0);
  }

  if (method === 'holt') {
    const alpha = opts?.alpha ?? 0.3;
    const beta = opts?.beta ?? 0.1;
    if (!(alpha > 0 && alpha <= 1) || !(beta > 0 && beta <= 1)) {
      throw new RangeError('TimeSeriesForecast: alpha and beta must be in (0, 1]');
    }
    let level = ys[0];
    let trend = ys[1] - ys[0];
    let rss = 0;
    for (let i = 1; i < n; i++) {
      const pred = level + trend;
      const err = ys[i] - pred;
      rss += err * err;
      const prevLevel = level;
      level = alpha * ys[i] + (1 - alpha) * pred;
      trend = beta * (level - prevLevel) + (1 - beta) * trend;
    }
    const sigma = Math.sqrt(rss / Math.max(1, n - 2));
    const preds = Array.from({ length: steps }, (_, h) => level + (h + 1) * trend);
    const ses = Array.from({ length: steps }, (_, h) => {
      let cSum = 1;
      for (let j = 1; j <= h; j++) {
        const c = alpha * (1 + j * beta);
        cSum += c * c;
      }
      return sigma * Math.sqrt(cSum);
    });
    return makeOutput(preds, ses, 'holt', 0);
  }

  // 'ar' or 'auto' (AR(p) with AIC order selection; if near-deterministic trend, fall back to holt)
  const maxP = opts?.order ?? Math.max(1, Math.min(5, Math.floor(n / 3)));
  const mu = meanOf(ys);
  const yc = ys.map((v) => v - mu);
  const acov = new Array<number>(maxP + 1).fill(0);
  for (let lag = 0; lag <= maxP; lag++) {
    let s = 0;
    for (let i = lag; i < n; i++) s += yc[i] * yc[i - lag];
    acov[lag] = s / n;
  }

  let bestPhi: number[] | null = null;
  let bestSigma2 = acov[0];
  let bestP = 0;
  let bestAic = Number.POSITIVE_INFINITY;

  const pStart = method === 'ar' && opts?.order !== undefined ? opts.order : 1;
  const pEnd = method === 'ar' && opts?.order !== undefined ? opts.order : maxP;
  for (let p = pStart; p <= pEnd; p++) {
    const sol = levinsonDurbin(acov, p);
    if (!sol) continue;
    const aic = n * Math.log(sol.sigma2) + 2 * (p + 1);
    if (aic < bestAic) {
      bestAic = aic;
      bestPhi = sol.phi;
      bestSigma2 = sol.sigma2;
      bestP = p;
    }
  }

  if (!bestPhi) {
    // Fallback to Holt linear trend when autocovariance is degenerate/non-stationary
    return TimeSeriesForecast(series, steps, { method: 'holt', confidenceLevel: cl });
  }

  const history = [...yc];
  const preds = new Array<number>(steps);
  for (let h = 0; h < steps; h++) {
    let predC = 0;
    for (let j = 0; j < bestP; j++) {
      predC += bestPhi[j] * history[history.length - 1 - j];
    }
    history.push(predC);
    preds[h] = mu + predC;
  }

  // MA(infinity) impulse response psi_0 = 1, psi_k = sum_{j=1}^min(k, p) phi_j * psi_{k-j}
  const psi = new Array<number>(steps).fill(0);
  psi[0] = 1;
  for (let k = 1; k < steps; k++) {
    let s = 0;
    for (let j = 1; j <= Math.min(k, bestP); j++) s += bestPhi[j - 1] * psi[k - j];
    psi[k] = s;
  }
  const ses = new Array<number>(steps);
  let psiSqSum = 0;
  for (let h = 0; h < steps; h++) {
    psiSqSum += psi[h] * psi[h];
    ses[h] = Math.sqrt(bestSigma2 * psiSqSum);
  }
  return makeOutput(preds, ses, `AR(${bestP})`, bestP);
}

/**
 * Wolfram Language `FindFormula`: searches parametric candidate model families (constant,
 * polynomial up to `maxDegree`, exponential, logarithmic, power, reciprocal, sinusoidal),
 * fits each by least squares, and returns the best formula (or top `topK` candidates).
 *
 * @param xOrPairs - `[[x0, y0], ...]` pairs, `y` values (with implicit `x = 1..n`), or `x` vector
 * @param yOrOpts - Optional `y` vector or {@link FindFormulaOptions}
 * @param opts - Optional {@link FindFormulaOptions}
 * @returns Best {@link FormulaCandidate} (default `topK = 1`) or array of candidates
 */
export function FindFormula(
  xOrPairs: readonly (readonly [number, number])[] | NumericSequence,
  yOrOpts?: NumericSequence | FindFormulaOptions,
  opts?: FindFormulaOptions
): FormulaCandidate | FormulaCandidate[] {
  let optObj: FindFormulaOptions | undefined = opts;
  let xs: number[];
  let ys: number[];

  const isOptObj = (v: unknown): v is FindFormulaOptions =>
    v !== undefined &&
    v !== null &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    !(v instanceof Float64Array) &&
    typeof (v as { toArray?: unknown }).toArray !== 'function';

  if (isOptObj(yOrOpts)) {
    optObj = yOrOpts;
    if (Array.isArray(xOrPairs) && xOrPairs.length > 0 && Array.isArray(xOrPairs[0])) {
      xs = (xOrPairs as readonly (readonly [number, number])[]).map((p) => p[0]);
      ys = (xOrPairs as readonly (readonly [number, number])[]).map((p) => p[1]);
    } else {
      ys = numberVector('FindFormula', xOrPairs as NumericSequence);
      xs = ys.map((_, i) => i + 1);
    }
  } else if (yOrOpts !== undefined) {
    xs = numberVector('FindFormula', xOrPairs as NumericSequence);
    ys = numberVector('FindFormula', yOrOpts as NumericSequence);
  } else if (Array.isArray(xOrPairs) && xOrPairs.length > 0 && Array.isArray(xOrPairs[0])) {
    xs = (xOrPairs as readonly (readonly [number, number])[]).map((p) => p[0]);
    ys = (xOrPairs as readonly (readonly [number, number])[]).map((p) => p[1]);
  } else {
    ys = numberVector('FindFormula', xOrPairs as NumericSequence);
    xs = ys.map((_, i) => i + 1);
  }

  if (optObj !== undefined) assertKeys('FindFormula', optObj, FORMULA_KEYS);
  const topK = optObj?.topK ?? 1;
  const maxDegree = optObj?.maxDegree ?? 4;
  const criterion = optObj?.criterion ?? 'bic';
  if (!Number.isInteger(topK) || topK < 1) throw new RangeError('FindFormula: topK must be >= 1');
  if (!Number.isInteger(maxDegree) || maxDegree < 0) {
    throw new RangeError('FindFormula: maxDegree must be >= 0');
  }
  if (xs.length !== ys.length || xs.length < 2) {
    throw new RangeError('FindFormula: requires matching x and y vectors with length >= 2');
  }

  const n = xs.length;
  const meanY = meanOf(ys);
  let sst = 0;
  for (let i = 0; i < n; i++) sst += (ys[i] - meanY) ** 2;

  const scoreCandidate = (
    family: string,
    expression: string,
    params: number[],
    evaluate: (x: number) => number
  ): FormulaCandidate | null => {
    let rss = 0;
    for (let i = 0; i < n; i++) {
      const pred = evaluate(xs[i]);
      if (!Number.isFinite(pred)) return null;
      const e = ys[i] - pred;
      rss += e * e;
    }
    const rmseVal = Math.sqrt(rss / n);
    const r2 = sst > 0 ? 1 - rss / sst : rss === 0 ? 1 : 0;
    const k = params.length;
    const mseFloor = Math.max(rss / n, 1e-24 * Math.max(1, sst / n));
    const bic = n * Math.log(mseFloor) + k * Math.log(n);
    const aic = n * Math.log(mseFloor) + 2 * k;
    return { expression, family, params, r2, rmse: rmseVal, bic, aic, evaluate };
  };

  const candidates: FormulaCandidate[] = [];
  const fmt = (v: number): string => Number(v.toPrecision(6)).toString();

  // Polynomial degrees 0..min(maxDegree, n - 1)
  for (let deg = 0; deg <= Math.min(maxDegree, n - 1); deg++) {
    const X = xs.map((x) => Array.from({ length: deg + 1 }, (_, p) => Math.pow(x, p)));
    const beta = lstsq(X, ys);
    const terms: string[] = [];
    for (let p = 0; p <= deg; p++) {
      if (Math.abs(beta[p]) < 1e-12 && deg > 0) continue;
      if (p === 0) terms.push(fmt(beta[p]));
      else if (p === 1) terms.push(`${fmt(beta[p])}*x`);
      else terms.push(`${fmt(beta[p])}*x^${p}`);
    }
    const expr = terms.length > 0 ? terms.join(' + ') : '0';
    const fam = deg === 0 ? 'constant' : deg === 1 ? 'linear' : 'polynomial';
    const c = scoreCandidate(fam, expr, beta, (x) => {
      let s = 0;
      for (let p = deg; p >= 0; p--) s = s * x + beta[p];
      return s;
    });
    if (c) candidates.push(c);
  }

  // Exponential: y = a * exp(b * x) when all y > 0
  if (ys.every((y) => y > 0)) {
    const logY = ys.map((y) => Math.log(y));
    const X = xs.map((x) => [1, x]);
    const [lnA, b] = lstsq(X, logY);
    const a = Math.exp(lnA);
    const c = scoreCandidate(
      'exponential',
      `${fmt(a)}*exp(${fmt(b)}*x)`,
      [a, b],
      (x) => a * Math.exp(b * x)
    );
    if (c) candidates.push(c);
  }

  // Logarithmic: y = a + b * ln(x) when all x > 0
  if (xs.every((x) => x > 0)) {
    const X = xs.map((x) => [1, Math.log(x)]);
    const [a, b] = lstsq(X, ys);
    const c = scoreCandidate(
      'logarithmic',
      `${fmt(a)} + ${fmt(b)}*log(x)`,
      [a, b],
      (x) => a + b * Math.log(x)
    );
    if (c) candidates.push(c);
  }

  // Power: y = a * x^b when all x > 0 and y > 0
  if (xs.every((x) => x > 0) && ys.every((y) => y > 0)) {
    const X = xs.map((x) => [1, Math.log(x)]);
    const logY = ys.map((y) => Math.log(y));
    const [lnA, b] = lstsq(X, logY);
    const a = Math.exp(lnA);
    const c = scoreCandidate('power', `${fmt(a)}*x^${fmt(b)}`, [a, b], (x) => a * Math.pow(x, b));
    if (c) candidates.push(c);
  }

  // Reciprocal: y = a + b / x when all x != 0
  if (xs.every((x) => Math.abs(x) > 1e-12)) {
    const X = xs.map((x) => [1, 1 / x]);
    const [a, b] = lstsq(X, ys);
    const c = scoreCandidate('reciprocal', `${fmt(a)} + ${fmt(b)}/x`, [a, b], (x) => a + b / x);
    if (c) candidates.push(c);
  }

  // Sinusoidal: y = c0 + a*sin(x) + b*cos(x)
  if (n >= 4) {
    const X = xs.map((x) => [1, Math.sin(x), Math.cos(x)]);
    const [c0, a, b] = lstsq(X, ys);
    const c = scoreCandidate(
      'sinusoidal',
      `${fmt(c0)} + ${fmt(a)}*sin(x) + ${fmt(b)}*cos(x)`,
      [c0, a, b],
      (x) => c0 + a * Math.sin(x) + b * Math.cos(x)
    );
    if (c) candidates.push(c);
  }

  candidates.sort((a, b) => {
    if (criterion === 'aic') return a.aic - b.aic;
    if (criterion === 'rmse') return a.rmse - b.rmse;
    return a.bic - b.bic;
  });

  return topK === 1 ? candidates[0] : candidates.slice(0, topK);
}

/** Three-point shape-preserving PCHIP end-slope (Fritsch-Carlson / SciPy PchipInterpolator). */
function pchipEndSlopeLocal(h0: number, h1: number, m0: number, m1: number): number {
  let d = ((2 * h0 + h1) * m0 - h0 * m1) / (h0 + h1);
  if (Math.sign(d) !== Math.sign(m0)) d = 0;
  else if (Math.sign(m0) !== Math.sign(m1) && Math.abs(d) > Math.abs(3 * m0)) d = 3 * m0;
  return d;
}

function buildPchipSlopes(xs: readonly number[], ys: readonly number[]): number[] {
  const n = xs.length;
  const h = new Array<number>(n - 1);
  const delta = new Array<number>(n - 1);
  for (let i = 0; i < n - 1; i++) {
    h[i] = xs[i + 1] - xs[i];
    delta[i] = (ys[i + 1] - ys[i]) / h[i];
  }
  const d = new Array<number>(n).fill(0);
  if (n === 2) {
    d[0] = delta[0];
    d[1] = delta[0];
    return d;
  }
  for (let i = 1; i < n - 1; i++) {
    if (delta[i - 1] * delta[i] <= 0) {
      d[i] = 0;
    } else {
      const w1 = 2 * h[i] + h[i - 1];
      const w2 = h[i] + 2 * h[i - 1];
      d[i] = (w1 + w2) / (w1 / delta[i - 1] + w2 / delta[i]);
    }
  }
  d[0] = pchipEndSlopeLocal(h[0], h[1], delta[0], delta[1]);
  d[n - 1] = pchipEndSlopeLocal(h[n - 2], h[n - 3], delta[n - 2], delta[n - 3]);
  return d;
}

function buildNaturalCubicSpline(
  xs: readonly number[],
  ys: readonly number[]
): {
  b: number[];
  c: number[];
  d: number[];
} {
  const n = xs.length;
  const h = new Array<number>(n - 1);
  for (let i = 0; i < n - 1; i++) h[i] = xs[i + 1] - xs[i];
  const c = new Array<number>(n).fill(0);
  if (n > 2) {
    const m = n - 2;
    const diag = new Array<number>(m);
    const upper = new Array<number>(m);
    const lower = new Array<number>(m);
    const rhs = new Array<number>(m);
    for (let i = 0; i < m; i++) {
      lower[i] = h[i];
      diag[i] = 2 * (h[i] + h[i + 1]);
      upper[i] = h[i + 1];
      rhs[i] = 3 * ((ys[i + 2] - ys[i + 1]) / h[i + 1] - (ys[i + 1] - ys[i]) / h[i]);
    }
    // Thomas tridiagonal solve
    for (let i = 1; i < m; i++) {
      const factor = lower[i] / diag[i - 1];
      diag[i] -= factor * upper[i - 1];
      rhs[i] -= factor * rhs[i - 1];
    }
    const sol = new Array<number>(m);
    sol[m - 1] = rhs[m - 1] / diag[m - 1];
    for (let i = m - 2; i >= 0; i--) {
      sol[i] = (rhs[i] - upper[i] * sol[i + 1]) / diag[i];
    }
    for (let i = 0; i < m; i++) c[i + 1] = sol[i];
  }
  const b = new Array<number>(n - 1);
  const d = new Array<number>(n - 1);
  for (let i = 0; i < n - 1; i++) {
    b[i] = (ys[i + 1] - ys[i]) / h[i] - (h[i] * (2 * c[i] + c[i + 1])) / 3;
    d[i] = (c[i + 1] - c[i]) / (3 * h[i]);
  }
  return { b, c, d };
}

function findSegment(xs: readonly number[], x: number): number {
  const n = xs.length;
  if (x <= xs[0]) return 0;
  if (x >= xs[n - 1]) return n - 2;
  let lo = 0;
  let hi = n - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >>> 1;
    if (xs[mid] <= x) lo = mid;
    else hi = mid;
  }
  return lo;
}

/**
 * Wolfram Language `Interpolation` unified front door supporting `interpolationOrder`
 * and `method` (`'spline'`, `'pchip'`, `'linear'`, `'lagrange'`, `'hermite'`).
 *
 * Accepts `[[x0, y0], ...]` pairs OR `(xs, ys, opts?)`. Returns a callable
 * {@link InterpolatingFunction} with `.evaluate`, `.derivative`, `.domain`, `.order`, `.method`.
 *
 * @param pointsOrXs - `[[x, y], ...]` knot pairs or strictly increasing `xs` vector
 * @param ysOrOpts - `ys` vector or {@link InterpolationOptions}
 * @param opts - Optional {@link InterpolationOptions}
 * @returns Callable {@link InterpolatingFunction}
 */
export function Interpolation(
  pointsOrXs: readonly (readonly [number, number])[] | NumericSequence,
  ysOrOpts?: NumericSequence | InterpolationOptions,
  opts?: InterpolationOptions
): InterpolatingFunction {
  let xs: number[];
  let ys: number[];
  let optObj: InterpolationOptions | undefined = opts;

  const isOptObj = (v: unknown): v is InterpolationOptions =>
    v !== undefined &&
    v !== null &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    !(v instanceof Float64Array) &&
    typeof (v as { toArray?: unknown }).toArray !== 'function';

  if (Array.isArray(pointsOrXs) && pointsOrXs.length > 0 && Array.isArray(pointsOrXs[0])) {
    xs = (pointsOrXs as readonly (readonly [number, number])[]).map((p) => p[0]);
    ys = (pointsOrXs as readonly (readonly [number, number])[]).map((p) => p[1]);
    if (isOptObj(ysOrOpts)) optObj = ysOrOpts;
  } else {
    xs = numberVector('Interpolation', pointsOrXs as NumericSequence);
    if (ysOrOpts === undefined || isOptObj(ysOrOpts)) {
      optObj = ysOrOpts;
      ys = xs;
      xs = ys.map((_, i) => i + 1);
    } else {
      ys = numberVector('Interpolation', ysOrOpts);
    }
  }

  if (optObj !== undefined) assertKeys('Interpolation', optObj, INTERP_KEYS);
  if (xs.length !== ys.length || xs.length < 2) {
    throw new RangeError('Interpolation: requires at least 2 matching (x, y) knots');
  }
  // Sort by x and verify strictly increasing
  const orderIdx = xs.map((_, i) => i).sort((a, b) => xs[a] - xs[b]);
  const sx = orderIdx.map((i) => xs[i]);
  const sy = orderIdx.map((i) => ys[i]);
  for (let i = 1; i < sx.length; i++) {
    if (!(sx[i] > sx[i - 1])) {
      throw new RangeError('Interpolation: x knots must be strictly distinct');
    }
  }

  const reqOrder = optObj?.interpolationOrder ?? 3;
  if (!Number.isInteger(reqOrder) || reqOrder < 1) {
    throw new RangeError('Interpolation: interpolationOrder must be an integer >= 1');
  }
  const rawMethod: InterpolationMethod = optObj?.method ?? 'auto';
  const validMethods = new Set<InterpolationMethod>([
    'auto',
    'spline',
    'pchip',
    'linear',
    'lagrange',
    'hermite',
  ]);
  if (!validMethods.has(rawMethod)) {
    throw new TypeError(`Interpolation: unknown method '${String(rawMethod)}'`);
  }

  const resolvedMethod: Exclude<InterpolationMethod, 'auto'> =
    rawMethod !== 'auto'
      ? rawMethod
      : reqOrder === 1 || sx.length === 2
        ? 'linear'
        : reqOrder === 2
          ? 'lagrange'
          : 'spline';
  const effectiveOrder = resolvedMethod === 'linear' ? 1 : Math.min(reqOrder, sx.length - 1);

  let evalScalar: (x: number) => number;
  let derivScalar: (x: number) => number;

  if (resolvedMethod === 'linear') {
    evalScalar = (x: number): number => {
      const i = findSegment(sx, x);
      const t = (x - sx[i]) / (sx[i + 1] - sx[i]);
      return sy[i] + t * (sy[i + 1] - sy[i]);
    };
    derivScalar = (x: number): number => {
      const i = findSegment(sx, x);
      return (sy[i + 1] - sy[i]) / (sx[i + 1] - sx[i]);
    };
  } else if (resolvedMethod === 'pchip' || resolvedMethod === 'hermite') {
    const slopes = buildPchipSlopes(sx, sy);
    evalScalar = (x: number): number => {
      const i = findSegment(sx, x);
      const h = sx[i + 1] - sx[i];
      const t = (x - sx[i]) / h;
      const t2 = t * t;
      const t3 = t2 * t;
      return (
        (2 * t3 - 3 * t2 + 1) * sy[i] +
        (t3 - 2 * t2 + t) * h * slopes[i] +
        (-2 * t3 + 3 * t2) * sy[i + 1] +
        (t3 - t2) * h * slopes[i + 1]
      );
    };
    derivScalar = (x: number): number => {
      const i = findSegment(sx, x);
      const h = sx[i + 1] - sx[i];
      const t = (x - sx[i]) / h;
      const t2 = t * t;
      return (
        ((6 * t2 - 6 * t) * sy[i] +
          (3 * t2 - 4 * t + 1) * h * slopes[i] +
          (-6 * t2 + 6 * t) * sy[i + 1] +
          (3 * t2 - 2 * t) * h * slopes[i + 1]) /
        h
      );
    };
  } else if (resolvedMethod === 'spline') {
    const { b, c, d } = buildNaturalCubicSpline(sx, sy);
    evalScalar = (x: number): number => {
      const i = findSegment(sx, x);
      const dx = x - sx[i];
      return sy[i] + dx * (b[i] + dx * (c[i] + dx * d[i]));
    };
    derivScalar = (x: number): number => {
      const i = findSegment(sx, x);
      const dx = x - sx[i];
      return b[i] + dx * (2 * c[i] + 3 * d[i] * dx);
    };
  } else {
    // Local Lagrange polynomial of degree `effectiveOrder` around the nearest stencil
    const deg = effectiveOrder;
    const m = deg + 1;
    const stencilStart = (x: number): number => {
      const seg = findSegment(sx, x);
      let start = seg - Math.floor((m - 1) / 2);
      if (start < 0) start = 0;
      if (start + m > sx.length) start = sx.length - m;
      return start;
    };
    evalScalar = (x: number): number => {
      const s0 = stencilStart(x);
      let total = 0;
      for (let i = 0; i < m; i++) {
        let li = 1;
        const xi = sx[s0 + i];
        for (let j = 0; j < m; j++) {
          if (i !== j) li *= (x - sx[s0 + j]) / (xi - sx[s0 + j]);
        }
        total += sy[s0 + i] * li;
      }
      return total;
    };
    derivScalar = (x: number): number => {
      const h = 1e-6 * Math.max(1, Math.abs(x));
      return (evalScalar(x + h) - evalScalar(x - h)) / (2 * h);
    };
  }

  function evaluate(x: number): number;
  function evaluate(x: readonly number[]): number[];
  function evaluate(x: number | readonly number[]): number | number[] {
    return typeof x === 'number' ? evalScalar(x) : x.map(evalScalar);
  }

  const callable = Object.assign((x: number): number => evalScalar(x), {
    evaluate,
    derivative: derivScalar,
    domain: [sx[0], sx[sx.length - 1]] as const,
    order: effectiveOrder,
    method: resolvedMethod,
  });
  return callable;
}

/**
 * Wolfram Language `EditDistance`: Wagner-Fischer Levenshtein edit distance (or
 * Damerau-Levenshtein with `{ damerau: true }`) between two strings or arrays.
 *
 * @param a - First string or sequence
 * @param b - Second string or sequence
 * @param opts - Optional `{ ignoreCase, damerau, weights }`
 * @returns Minimum edit cost (integer for unit weights)
 */
export function EditDistance<T>(
  a: string | readonly T[],
  b: string | readonly T[],
  opts?: EditDistanceOptions
): number {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('EditDistance: options must be a plain object');
    }
    assertKeys('EditDistance', opts, EDIT_KEYS);
  }
  const ignoreCase = opts?.ignoreCase ?? false;
  const damerau = opts?.damerau ?? false;
  const wIns = opts?.weights?.insert ?? 1;
  const wDel = opts?.weights?.delete ?? 1;
  const wSub = opts?.weights?.substitute ?? 1;

  let seqA: readonly unknown[];
  let seqB: readonly unknown[];
  if (typeof a === 'string' && typeof b === 'string') {
    const sa = ignoreCase ? a.toLowerCase() : a;
    const sb = ignoreCase ? b.toLowerCase() : b;
    seqA = Array.from(sa);
    seqB = Array.from(sb);
  } else if (Array.isArray(a) && Array.isArray(b)) {
    seqA = a;
    seqB = b;
  } else {
    throw new TypeError('EditDistance: inputs must both be strings or both be arrays');
  }

  const m = seqA.length;
  const n = seqB.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 1; i <= m; i++) dp[i][0] = i * wDel;
  for (let j = 1; j <= n; j++) dp[0][j] = j * wIns;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const same = Object.is(seqA[i - 1], seqB[j - 1]);
      let cost = Math.min(
        dp[i - 1][j] + wDel,
        dp[i][j - 1] + wIns,
        dp[i - 1][j - 1] + (same ? 0 : wSub)
      );
      if (
        damerau &&
        i > 1 &&
        j > 1 &&
        Object.is(seqA[i - 1], seqB[j - 2]) &&
        Object.is(seqA[i - 2], seqB[j - 1])
      ) {
        cost = Math.min(cost, dp[i - 2][j - 2] + wSub);
      }
      dp[i][j] = cost;
    }
  }
  return dp[m][n];
}

/**
 * Wolfram Language `SequenceCount`: counts occurrences of a contiguous subsequence
 * (or substring) inside an array (or string). Non-overlapping by default (`overlaps: false`).
 *
 * @param list - Target array or string
 * @param subseq - Contiguous subsequence or substring to count (must be non-empty)
 * @param opts - Optional `{ overlaps?: boolean }` (default `false`)
 * @returns Number of occurrences
 */
export function SequenceCount<T>(
  list: string | readonly T[],
  subseq: string | readonly T[],
  opts?: SequenceCountOptions
): number {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('SequenceCount: options must be a plain object');
    }
    assertKeys('SequenceCount', opts, SEQ_KEYS);
  }
  const overlaps = opts?.overlaps ?? false;

  if (typeof list === 'string' && typeof subseq === 'string') {
    if (subseq.length === 0) throw new RangeError('SequenceCount: subseq must be non-empty');
    let count = 0;
    let pos = 0;
    while (pos <= list.length - subseq.length) {
      const idx = list.indexOf(subseq, pos);
      if (idx === -1) break;
      count++;
      pos = overlaps ? idx + 1 : idx + subseq.length;
    }
    return count;
  }

  if (!Array.isArray(list) || !Array.isArray(subseq)) {
    throw new TypeError('SequenceCount: inputs must both be strings or both be arrays');
  }
  if (subseq.length === 0) throw new RangeError('SequenceCount: subseq must be non-empty');
  let count = 0;
  let i = 0;
  const k = subseq.length;
  while (i <= list.length - k) {
    let match = true;
    for (let j = 0; j < k; j++) {
      if (!Object.is(list[i + j], subseq[j])) {
        match = false;
        break;
      }
    }
    if (match) {
      count++;
      i += overlaps ? 1 : k;
    } else {
      i++;
    }
  }
  return count;
}

function buildAssociation<K, V>(source: Map<K, V>): AssociationObject<K, V> {
  const store = new Map<K, V>(source);
  const assoc: AssociationObject<K, V> = {
    kind: 'Association',
    get length() {
      return store.size;
    },
    get: (key: K, defaultValue?: V) => (store.has(key) ? store.get(key) : defaultValue),
    set: (key: K, value: V) => {
      const next = new Map(store);
      next.set(key, value);
      return buildAssociation(next);
    },
    has: (key: K) => store.has(key),
    delete: (key: K) => {
      const next = new Map(store);
      next.delete(key);
      return buildAssociation(next);
    },
    keys: () => Array.from(store.keys()),
    values: () => Array.from(store.values()),
    entries: () => Array.from(store.entries()),
    map: <U>(fn: (value: V, key: K) => U) => {
      const next = new Map<K, U>();
      for (const [k, v] of store.entries()) next.set(k, fn(v, k));
      return buildAssociation(next);
    },
    filter: (fn: (value: V, key: K) => boolean) => {
      const next = new Map<K, V>();
      for (const [k, v] of store.entries()) {
        if (fn(v, k)) next.set(k, v);
      }
      return buildAssociation(next);
    },
    merge: (other, combiner) => {
      const next = new Map(store);
      for (const [k, v] of other.entries()) {
        if (next.has(k) && combiner) {
          next.set(k, combiner(next.get(k)!, v, k));
        } else {
          next.set(k, v);
        }
      }
      return buildAssociation(next);
    },
    toObject: () => {
      const obj: Record<string, V> = {};
      for (const [k, v] of store.entries()) obj[String(k)] = v;
      return obj;
    },
    toMap: () => new Map(store),
    [Symbol.iterator]: () => store.entries(),
  };
  return assoc;
}

/**
 * Wolfram Language `Association`: immutable ordered key-value container constructed from
 * `[key, value]` entries, a `Map`, or a plain JS object.
 *
 * @param input - Optional entries array, `Map`, or plain object
 * @returns Immutable {@link AssociationObject}
 */
export function Association<K, V>(
  input: Map<K, V> | readonly (readonly [K, V])[]
): AssociationObject<K, V>;
export function Association<V>(input?: Record<string, V>): AssociationObject<string, V>;
export function Association<K = string, V = unknown>(
  input?: Map<K, V> | readonly (readonly [K, V])[] | Record<string, V>
): AssociationObject<K, V> {
  if (input === undefined) return buildAssociation(new Map<K, V>());
  if (input instanceof Map) return buildAssociation(input);
  if (Array.isArray(input)) {
    const map = new Map<K, V>();
    for (const pair of input) {
      if (!Array.isArray(pair) || pair.length !== 2) {
        throw new TypeError('Association: array entries must be [key, value] pairs');
      }
      map.set(pair[0], pair[1]);
    }
    return buildAssociation(map);
  }
  if (typeof input === 'object' && input !== null) {
    const map = new Map<K, V>();
    for (const [k, v] of Object.entries(input)) {
      map.set(k as K, v as V);
    }
    return buildAssociation(map);
  }
  throw new TypeError('Association: expected a plain object, Map, or [key, value] array');
}
