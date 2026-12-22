/**
 * Time-series & event-series data containers, transformations, spectral density, forecast
 * adjustment, tabular column operations, business-day holiday calendars, and astronomical events.
 */

import {
  requireStochasticFinite,
  assertStochasticFiniteVector,
  assertNonNegativeFinite,
  assertPositiveFinite,
  assertPositiveInteger,
  createFrozenEventSeries,
  createFrozenTimeSeries,
  extractNumericSeries,
  isSeriesObject,
  normalizeSeriesInput,
  parseTimestamp,
  type ColumnarTable,
  type EventSeriesData,
  type HolidayCalendarSpec,
  type MergingFunctionSpec,
  type ResamplingMethodSpec,
  type SeriesInput,
  type TabularData,
  type TimeObservationWindowSpec,
  type TimeSeriesData,
} from './helpers.js';
import { armaPsiWeights, type LinearTimeSeriesProcess } from './linear-timeseries.js';
import type {
  FractionalGaussianNoiseProcessSpec,
  OrnsteinUhlenbeckProcessSpec,
} from './continuous-markov.js';

/** Process types with a closed-form analytical power spectral density. */
export type SpectralProcess =
  LinearTimeSeriesProcess | OrnsteinUhlenbeckProcessSpec | FractionalGaussianNoiseProcessSpec;

/** Single timestamped entry inside a {@link DatabinData} container. */
export interface DatabinEntry<T = Record<string, unknown>> {
  readonly timestamp: number;
  readonly data: T;
}

/** Immutable local Databin container returned by {@link Databin}. */
export interface DatabinData<T = Record<string, unknown>> {
  readonly kind: 'Databin';
  readonly id: string;
  readonly entries: readonly DatabinEntry<T>[];
  readonly timestamps: readonly number[];
  readonly values: readonly T[];
  readonly length: number;
  readonly keys: readonly string[];
  /** Return a new frozen Databin with an appended timestamped entry. */
  readonly add: (data: T, timestamp?: number | Date | string) => DatabinData<T>;
  /** Slice entries by count, index range, or time interval with optional key projection. */
  readonly slice: (
    rangeSpec?: DatabinRangeSpec,
    keys?: readonly string[]
  ) => DatabinData<Record<string, unknown>>;
  /** Extract a numeric key as an immutable EventSeries. */
  readonly toEventSeries: (key?: string) => EventSeriesData<number>;
  /** Extract a numeric key as an immutable TimeSeries. */
  readonly toTimeSeries: (key?: string) => TimeSeriesData<number>;
}

/** Range selector accepted by {@link Databin}. */
export type DatabinRangeSpec =
  | number
  | readonly [number, number]
  | readonly [number, number, number]
  | readonly [Date | string, Date | string]
  | { readonly start?: number | Date | string; readonly end?: number | Date | string };

/** Options for {@link EventSeriesLookup}. */
export interface EventSeriesLookupOptions<V = number> {
  /** Match mode: `'nearest'` (default), `'before'` (floor / as-of), `'after'` (ceiling), or `'exact'`. */
  readonly direction?: 'nearest' | 'before' | 'after' | 'exact';
  /** Maximum permitted distance `|t_event - t_query|`; returns `defaultValue` (`undefined`) if exceeded. */
  readonly maxDistance?: number;
  /** Tie-breaking when `'nearest'` has equidistant before/after events (default `'before'`). */
  readonly tieBreak?: 'before' | 'after';
  /** Fallback value when no event satisfies the lookup criteria. */
  readonly defaultValue?: V;
  /** Return `[timestamp, value]` pair instead of value alone (default `false`). */
  readonly includeTimestamp?: boolean;
}

/** Window specification for {@link MovingMap}. */
export type MovingMapWindowSpec =
  | number
  | { readonly size: number; readonly step?: number }
  | { readonly duration: number; readonly step?: number };

/** Padding strategy for {@link MovingMap}. */
export type MovingMapPadding<V = number> =
  'none' | 'edge' | 'periodic' | 'reversed' | { readonly fixed: V };

/** Options for {@link TimeSeriesAggregate}. */
export interface TimeSeriesAggregateOptions {
  /** Bin anchor origin (defaults to first timestamp). */
  readonly origin?: number;
  /** Timestamp label assigned to each bin: `'left'` (default), `'right'`, or `'center'`. */
  readonly alignment?: 'left' | 'right' | 'center';
  /** Optional fill value for empty intermediate bins. */
  readonly fillValue?: number;
}

/** Threshold criterion object accepted by {@link TimeSeriesEvents}. */
export interface TimeSeriesEventThreshold {
  readonly gt?: number;
  readonly gte?: number;
  readonly lt?: number;
  readonly lte?: number;
  readonly eq?: number;
}

/** Result of {@link AdjustTimeSeriesForecast}. */
export interface AdjustedForecastResult {
  readonly kind: 'TimeSeriesForecast';
  readonly process: LinearTimeSeriesProcess;
  readonly history: readonly number[];
  readonly residuals: readonly number[];
  readonly forecasts: readonly number[];
  readonly standardErrors: readonly number[];
  readonly lower95: readonly number[];
  readonly upper95: readonly number[];
  readonly steps: number;
}

/** Astronomical event name supported by {@link FindAstroEvent}. */
export type AstroEventType =
  | 'VernalEquinox'
  | 'MarchEquinox'
  | 'SummerSolstice'
  | 'JuneSolstice'
  | 'AutumnalEquinox'
  | 'SeptemberEquinox'
  | 'WinterSolstice'
  | 'DecemberSolstice'
  | 'NewMoon'
  | 'FirstQuarter'
  | 'FullMoon'
  | 'LastQuarter'
  | 'ThirdQuarter'
  | 'Perihelion'
  | 'Aphelion'
  | 'Sunrise'
  | 'Sunset'
  | 'SolarNoon';

/** Options for {@link FindAstroEvent}. */
export interface FindAstroEventOptions {
  /** Number of consecutive occurrences to return (default `1`). */
  readonly count?: number;
  /** End date bound; returns all events in `[startDate, endDate]` when specified. */
  readonly endDate?: Date | string | number;
  /** Search direction (`'next'` default, or `'previous'`). */
  readonly direction?: 'next' | 'previous';
  /** Observer latitude in degrees North (required for `Sunrise` / `Sunset` / `SolarNoon`). */
  readonly latitude?: number;
  /** Observer longitude in degrees East (required for `Sunrise` / `Sunset` / `SolarNoon`). */
  readonly longitude?: number;
}

/** Single astronomical event result returned by {@link FindAstroEvent}. */
export interface AstroEventResult {
  readonly event: AstroEventType;
  readonly date: Date;
  readonly timestamp: number;
  readonly julianDay: number;
}

/** Smoothing/window options for empirical {@link PowerSpectralDensity}. */
export interface PowerSpectralDensityOptions {
  /** Window / smoothing method: `'Periodogram'` (default), `'Hann'`, `'Hamming'`, `'Blackman'`, `'Bartlett'`, `'Welch'`. */
  readonly window?: 'Periodogram' | 'Hann' | 'Hamming' | 'Blackman' | 'Bartlett' | 'Welch';
  /** Segment length for Bartlett / Welch averaging. */
  readonly segmentLength?: number;
  /** Demean the series prior to spectral estimation (default `true`). */
  readonly demean?: boolean;
}

/** Column type target for {@link CastColumns}. */
export type ColumnCastTarget =
  'number' | 'integer' | 'string' | 'boolean' | 'date' | ((value: unknown) => unknown);

/** Options for {@link PivotToColumns}. */
export interface PivotToColumnsOptions {
  /** Explicit index/grouping columns (defaults to all columns except `keyCol` and `valueCol`). */
  readonly indexCols?: readonly string[];
  /** Fill value for missing pivoted cells (default `null`). */
  readonly fillValue?: unknown;
  /** Aggregator / {@link MergingFunction} when multiple rows map to the same index + key cell. */
  readonly aggregation?:
    | MergingFunctionSpec<unknown, unknown>
    | ((values: readonly unknown[]) => unknown)
    | 'first'
    | 'last'
    | 'sum'
    | 'mean'
    | 'count'
    | 'min'
    | 'max'
    | 'list';
}

// ---------------------------------------------------------------------------
// 1. MergingFunction
// ---------------------------------------------------------------------------

/** Built-in named merging strategies supported by {@link MergingFunction}. */
export type MergingStrategyName =
  'mean' | 'sum' | 'first' | 'last' | 'min' | 'max' | 'median' | 'count' | 'list';

function medianNumeric(vals: readonly number[]): number {
  const s = [...vals].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : 0.5 * (s[mid - 1] + s[mid]);
}

/**
 * Create a frozen {@link MergingFunctionSpec} for resolving duplicate timestamps or
 * aggregating grouped values in {@link TimeSeriesInsert}, {@link TimeSeriesAggregate}, and
 * {@link PivotToColumns}.
 */
export function MergingFunction(
  spec?: 'mean' | 'sum' | 'min' | 'max' | 'median' | 'count'
): MergingFunctionSpec<number, number>;
export function MergingFunction<T = number>(spec: 'first' | 'last'): MergingFunctionSpec<T, T>;
export function MergingFunction<T = number>(spec: 'list'): MergingFunctionSpec<T, readonly T[]>;
export function MergingFunction<T = number, R = number>(
  spec: ((values: readonly T[]) => R) | MergingFunctionSpec<T, R>
): MergingFunctionSpec<T, R>;
export function MergingFunction<T = number, R = number>(
  spec?: MergingStrategyName | ((values: readonly T[]) => R) | MergingFunctionSpec<T, R>
): MergingFunctionSpec<T, R>;
export function MergingFunction<T = number, R = number>(
  spec: MergingStrategyName | ((values: readonly T[]) => R) | MergingFunctionSpec<T, R> = 'mean'
): MergingFunctionSpec<T, R> {
  if (typeof spec === 'object' && spec !== null && spec.kind === 'MergingFunction') {
    return spec;
  }
  if (typeof spec === 'function') {
    return Object.freeze({
      kind: 'MergingFunction',
      name: spec.name || 'custom',
      apply: (values: readonly T[]): R => {
        if (!Array.isArray(values) || values.length === 0) {
          throw new RangeError('MergingFunction: values must be a non-empty array');
        }
        return spec(values);
      },
    });
  }
  if (typeof spec !== 'string') {
    throw new TypeError('MergingFunction: expected a strategy name or function');
  }
  const key = spec.toLowerCase();
  const applyFn = (values: readonly unknown[]): unknown => {
    if (!Array.isArray(values) || values.length === 0) {
      throw new RangeError('MergingFunction: values must be a non-empty array');
    }
    switch (key) {
      case 'first':
        return values[0];
      case 'last':
        return values[values.length - 1];
      case 'count':
        return values.length;
      case 'list':
        return [...values];
      case 'sum': {
        let s = 0;
        for (let i = 0; i < values.length; i++)
          s += requireStochasticFinite(values[i], `values[${i}]`, 'MergingFunction');
        return s;
      }
      case 'mean': {
        let s = 0;
        for (let i = 0; i < values.length; i++)
          s += requireStochasticFinite(values[i], `values[${i}]`, 'MergingFunction');
        return s / values.length;
      }
      case 'min': {
        let m = Number.POSITIVE_INFINITY;
        for (let i = 0; i < values.length; i++) {
          const v = requireStochasticFinite(values[i], `values[${i}]`, 'MergingFunction');
          if (v < m) m = v;
        }
        return m;
      }
      case 'max': {
        let m = Number.NEGATIVE_INFINITY;
        for (let i = 0; i < values.length; i++) {
          const v = requireStochasticFinite(values[i], `values[${i}]`, 'MergingFunction');
          if (v > m) m = v;
        }
        return m;
      }
      case 'median': {
        const nums = values.map((v, i) =>
          requireStochasticFinite(v, `values[${i}]`, 'MergingFunction')
        );
        return medianNumeric(nums);
      }
      default:
        throw new RangeError(`MergingFunction: unknown strategy '${spec}'`);
    }
  };

  // Validate strategy name eagerly
  const validStrategies = new Set([
    'first',
    'last',
    'count',
    'list',
    'sum',
    'mean',
    'min',
    'max',
    'median',
  ]);
  if (!validStrategies.has(key)) {
    throw new RangeError(`MergingFunction: unknown strategy '${spec}'`);
  }

  return Object.freeze({
    kind: 'MergingFunction',
    name: key,
    apply: applyFn as (values: readonly T[]) => R,
  });
}

// ---------------------------------------------------------------------------
// 2. ResamplingMethod (Linear, HoldFromLeft, HoldFromRight, Nearest, Natural Cubic Spline, ConstantValue)
// ---------------------------------------------------------------------------

/** Natural cubic spline evaluation at query `t` given strictly increasing `xs` and `ys`. */
function evaluateNaturalCubicSpline(
  xs: readonly number[],
  ys: readonly number[],
  t: number
): number {
  const n = xs.length;
  if (n === 1) return ys[0];
  if (n === 2) {
    const frac = (t - xs[0]) / (xs[1] - xs[0]);
    return ys[0] + frac * (ys[1] - ys[0]);
  }
  const h = new Array<number>(n - 1);
  for (let i = 0; i < n - 1; i++) h[i] = xs[i + 1] - xs[i];

  // Tridiagonal Thomas algorithm for second derivatives M[0..n-1] with M[0] = M[n-1] = 0
  const m = n - 2;
  const diag = new Array<number>(m);
  const sub = new Array<number>(m);
  const sup = new Array<number>(m);
  const rhs = new Array<number>(m);
  for (let i = 0; i < m; i++) {
    sub[i] = h[i];
    diag[i] = 2 * (h[i] + h[i + 1]);
    sup[i] = h[i + 1];
    rhs[i] = 6 * ((ys[i + 2] - ys[i + 1]) / h[i + 1] - (ys[i + 1] - ys[i]) / h[i]);
  }
  for (let i = 1; i < m; i++) {
    const w = sub[i] / diag[i - 1];
    diag[i] -= w * sup[i - 1];
    rhs[i] -= w * rhs[i - 1];
  }
  const M = new Array<number>(n).fill(0);
  M[m] = rhs[m - 1] / diag[m - 1];
  for (let i = m - 2; i >= 0; i--) {
    M[i + 1] = (rhs[i] - sup[i] * M[i + 2]) / diag[i];
  }

  // Locate interval [xs[idx], xs[idx + 1]]
  let lo = 0;
  let hi = n - 2;
  if (t <= xs[0]) lo = 0;
  else if (t >= xs[n - 1]) lo = n - 2;
  else {
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (xs[mid] <= t) lo = mid;
      else hi = mid - 1;
    }
  }
  const dx = h[lo];
  const a = (xs[lo + 1] - t) / dx;
  const b = (t - xs[lo]) / dx;
  return (
    a * ys[lo] +
    b * ys[lo + 1] +
    ((a * a * a - a) * M[lo] + (b * b * b - b) * M[lo + 1]) * ((dx * dx) / 6)
  );
}

/**
 * Create a frozen {@link ResamplingMethodSpec} for interpolating/resampling time series.
 *
 * Supported methods: `'Linear'` (default), `'Constant'` / `'HoldFromLeft'`,
 * `'HoldFromRight'`, `'Nearest'`, `'Spline'` (natural cubic spline), and `'ConstantValue'`.
 */
export function ResamplingMethod(
  method:
    | 'Linear'
    | 'Interpolation'
    | 'Constant'
    | 'HoldFromLeft'
    | 'HoldFromRight'
    | 'Nearest'
    | 'Spline'
    | 'ConstantValue' = 'Linear',
  opts?: { readonly order?: number; readonly fillValue?: number }
): ResamplingMethodSpec {
  const normalized =
    method === 'Interpolation'
      ? opts?.order === 0
        ? 'HoldFromLeft'
        : opts?.order === 3
          ? 'Spline'
          : 'Linear'
      : method;
  const allowed = new Set([
    'Linear',
    'Constant',
    'HoldFromLeft',
    'HoldFromRight',
    'Nearest',
    'Spline',
    'ConstantValue',
  ]);
  if (!allowed.has(normalized)) {
    throw new RangeError(`ResamplingMethod: unsupported method '${String(method)}'`);
  }
  const fillValue =
    opts?.fillValue !== undefined
      ? requireStochasticFinite(opts.fillValue, 'fillValue', 'ResamplingMethod')
      : undefined;

  const evaluate = (
    timestamps: readonly number[],
    values: readonly number[],
    t: number
  ): number => {
    const tq = requireStochasticFinite(t, 't', 'ResamplingMethod.evaluate');
    const n = timestamps.length;
    if (n === 0 || n !== values.length) {
      throw new RangeError(
        'ResamplingMethod.evaluate: non-empty matching timestamps and values required'
      );
    }

    // Binary search for exact match or insertion index
    let lo = 0;
    let hi = n - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (timestamps[mid] === tq) return values[mid];
      if (timestamps[mid] < tq) lo = mid + 1;
      else hi = mid - 1;
    }
    // Now hi < lo, timestamps[hi] < tq < timestamps[lo]

    if (normalized === 'ConstantValue') {
      return fillValue ?? Number.NaN;
    }
    if (normalized === 'Constant' || normalized === 'HoldFromLeft') {
      return hi >= 0 ? values[hi] : (fillValue ?? values[0]);
    }
    if (normalized === 'HoldFromRight') {
      return lo < n ? values[lo] : (fillValue ?? values[n - 1]);
    }
    if (normalized === 'Nearest') {
      if (hi < 0) return values[0];
      if (lo >= n) return values[n - 1];
      return tq - timestamps[hi] <= timestamps[lo] - tq ? values[hi] : values[lo];
    }
    if (normalized === 'Spline') {
      return evaluateNaturalCubicSpline(timestamps, values, tq);
    }
    // Linear
    if (hi < 0) {
      if (n === 1) return values[0];
      const frac = (tq - timestamps[0]) / (timestamps[1] - timestamps[0]);
      return values[0] + frac * (values[1] - values[0]);
    }
    if (lo >= n) {
      if (n === 1) return values[0];
      const frac = (tq - timestamps[n - 2]) / (timestamps[n - 1] - timestamps[n - 2]);
      return values[n - 2] + frac * (values[n - 1] - values[n - 2]);
    }
    const frac = (tq - timestamps[hi]) / (timestamps[lo] - timestamps[hi]);
    return values[hi] + frac * (values[lo] - values[hi]);
  };

  return Object.freeze({
    kind: 'ResamplingMethod',
    method: normalized,
    ...(opts?.order !== undefined ? { order: opts.order } : {}),
    ...(fillValue !== undefined ? { fillValue } : {}),
    evaluate,
  });
}

// ---------------------------------------------------------------------------
// 3. TimeObservationWindow
// ---------------------------------------------------------------------------

/**
 * Create a frozen temporal observation window `[start, end]`, or extract the
 * `[tMin, tMax]` observation window directly from an existing time/event series.
 */
export function TimeObservationWindow(
  startOrSeries: number | Date | string | SeriesInput<unknown>,
  end?: number | Date | string,
  opts?: { readonly includeStart?: boolean; readonly includeEnd?: boolean }
): TimeObservationWindowSpec {
  let tStart: number;
  let tEnd: number;

  if (end === undefined && (isSeriesObject(startOrSeries) || Array.isArray(startOrSeries))) {
    const norm = normalizeSeriesInput(
      startOrSeries as SeriesInput<unknown>,
      'TimeObservationWindow'
    );
    if (norm.timestamps.length === 0) {
      throw new RangeError('TimeObservationWindow: cannot extract window from empty series');
    }
    tStart = norm.timestamps[0];
    tEnd = norm.timestamps[norm.timestamps.length - 1];
  } else {
    tStart = parseTimestamp(startOrSeries as number | Date | string, 'TimeObservationWindow');
    if (end === undefined) {
      throw new TypeError('TimeObservationWindow: end timestamp is required');
    }
    tEnd = parseTimestamp(end, 'TimeObservationWindow');
  }

  if (tEnd < tStart) {
    throw new RangeError(`TimeObservationWindow: end (${tEnd}) must be >= start (${tStart})`);
  }
  const includeStart = opts?.includeStart ?? true;
  const includeEnd = opts?.includeEnd ?? true;

  const contains = (t: number | Date): boolean => {
    const tv = parseTimestamp(t, 'TimeObservationWindow.contains');
    const afterStart = includeStart ? tv >= tStart : tv > tStart;
    const beforeEnd = includeEnd ? tv <= tEnd : tv < tEnd;
    return afterStart && beforeEnd;
  };

  const clip = <V>(series: SeriesInput<V>): TimeSeriesData<V> | EventSeriesData<V> => {
    const norm = normalizeSeriesInput<V>(series, 'TimeObservationWindow.clip');
    const ts: number[] = [];
    const vs: V[] = [];
    for (let i = 0; i < norm.timestamps.length; i++) {
      if (contains(norm.timestamps[i])) {
        ts.push(norm.timestamps[i]);
        vs.push(norm.values[i]);
      }
    }
    return norm.kind === 'EventSeries'
      ? createFrozenEventSeries(ts, vs, spec)
      : createFrozenTimeSeries(ts, vs);
  };

  const spec: TimeObservationWindowSpec = Object.freeze({
    kind: 'TimeObservationWindow',
    start: tStart,
    end: tEnd,
    duration: tEnd - tStart,
    includeStart,
    includeEnd,
    contains,
    clip,
  });
  return spec;
}

// ---------------------------------------------------------------------------
// 4–7. EventSeriesQ, EventSeriesAccumulate, EventSeriesLookup, MinimumTimeIncrement, RegularlySampledQ
// ---------------------------------------------------------------------------

/**
 * Predicate testing whether `x` is a valid {@link EventSeriesData} object
 * (non-decreasing finite timestamps and matching values array). Never throws.
 */
export function EventSeriesQ(x: unknown): x is EventSeriesData<unknown> {
  if (typeof x !== 'object' || x === null) return false;
  const rec = x as { kind?: unknown; timestamps?: unknown; values?: unknown };
  if (rec.kind !== 'EventSeries') return false;
  if (!Array.isArray(rec.timestamps) || !Array.isArray(rec.values)) return false;
  if (rec.timestamps.length !== rec.values.length) return false;
  for (let i = 0; i < rec.timestamps.length; i++) {
    const t = rec.timestamps[i];
    if (typeof t !== 'number' || !Number.isFinite(t)) return false;
    if (i > 0 && t < (rec.timestamps[i - 1] as number)) return false;
  }
  return true;
}

/**
 * Compute cumulative running totals (or custom binary reduction) over an EventSeries / TimeSeries,
 * preserving exact timestamps.
 */
export function EventSeriesAccumulate(
  series: SeriesInput<number>,
  reducer?: (accumulator: number, current: number, timestamp: number) => number
): EventSeriesData<number> {
  const { timestamps, values } = extractNumericSeries(series, 'EventSeriesAccumulate', 0);
  if (reducer !== undefined && typeof reducer !== 'function') {
    throw new TypeError('EventSeriesAccumulate: reducer must be a function');
  }
  const n = values.length;
  const acc = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    if (i === 0) {
      acc[i] = values[0];
    } else {
      acc[i] = reducer ? reducer(acc[i - 1], values[i], timestamps[i]) : acc[i - 1] + values[i];
    }
  }
  return createFrozenEventSeries(timestamps, acc);
}

/**
 * Look up the event(s) in an EventSeries / TimeSeries temporally closest to `queryTime`
 * (or an array of query times) via O(log n) binary search.
 */
export function EventSeriesLookup<V = number>(
  series: SeriesInput<V>,
  queryTime: number | Date | string,
  opts?: EventSeriesLookupOptions<V>
): V | readonly [number, V] | undefined;
export function EventSeriesLookup<V = number>(
  series: SeriesInput<V>,
  queryTimes: readonly (number | Date | string)[],
  opts?: EventSeriesLookupOptions<V>
): (V | readonly [number, V] | undefined)[];
export function EventSeriesLookup<V = number>(
  series: SeriesInput<V>,
  query: number | Date | string | readonly (number | Date | string)[],
  opts?: EventSeriesLookupOptions<V>
): V | readonly [number, V] | undefined | (V | readonly [number, V] | undefined)[] {
  const norm = normalizeSeriesInput<V>(series, 'EventSeriesLookup');
  const ts = norm.timestamps;
  const vs = norm.values;
  const n = ts.length;
  const direction = opts?.direction ?? 'nearest';
  const maxDist =
    opts?.maxDistance !== undefined
      ? assertNonNegativeFinite(opts.maxDistance, 'maxDistance', 'EventSeriesLookup')
      : Number.POSITIVE_INFINITY;
  const tieBreak = opts?.tieBreak ?? 'before';
  const includeTs = opts?.includeTimestamp ?? false;

  const lookupOne = (rawT: number | Date | string): V | readonly [number, V] | undefined => {
    const tq = parseTimestamp(rawT, 'EventSeriesLookup');
    if (n === 0) return opts?.defaultValue;

    let lo = 0;
    let hi = n - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (ts[mid] === tq) {
        return includeTs ? Object.freeze([ts[mid], vs[mid]] as const) : vs[mid];
      }
      if (ts[mid] < tq) lo = mid + 1;
      else hi = mid - 1;
    }

    let chosenIdx = -1;
    if (direction === 'exact') {
      chosenIdx = -1;
    } else if (direction === 'before') {
      chosenIdx = hi;
    } else if (direction === 'after') {
      chosenIdx = lo < n ? lo : -1;
    } else {
      // nearest
      if (hi < 0) chosenIdx = 0;
      else if (lo >= n) chosenIdx = n - 1;
      else {
        const dBefore = tq - ts[hi];
        const dAfter = ts[lo] - tq;
        if (dBefore < dAfter) chosenIdx = hi;
        else if (dAfter < dBefore) chosenIdx = lo;
        else chosenIdx = tieBreak === 'after' ? lo : hi;
      }
    }

    if (chosenIdx < 0 || Math.abs(ts[chosenIdx] - tq) > maxDist) {
      return opts?.defaultValue;
    }
    return includeTs ? Object.freeze([ts[chosenIdx], vs[chosenIdx]] as const) : vs[chosenIdx];
  };

  if (Array.isArray(query)) {
    return query.map((q) => lookupOne(q));
  }
  return lookupOne(query as number | Date | string);
}

/**
 * Return the minimum consecutive time increment `min_i (t_{i+1} - t_i)` in a series or timestamp list.
 */
export function MinimumTimeIncrement(
  input: SeriesInput<unknown> | readonly (number | Date)[]
): number {
  let ts: readonly number[];
  if (isSeriesObject(input)) {
    ts = input.timestamps;
  } else if (Array.isArray(input) && input.length > 0 && Array.isArray(input[0])) {
    ts = normalizeSeriesInput(input as SeriesInput<unknown>, 'MinimumTimeIncrement').timestamps;
  } else if (Array.isArray(input)) {
    const parsed = (input as readonly (number | Date)[]).map((v) =>
      parseTimestamp(v, 'MinimumTimeIncrement')
    );
    parsed.sort((a, b) => a - b);
    ts = parsed;
  } else {
    throw new TypeError(
      'MinimumTimeIncrement: expected a TimeSeries, EventSeries, pairs, or timestamps'
    );
  }

  if (ts.length < 2) {
    throw new RangeError(`MinimumTimeIncrement: need at least 2 timestamps (got ${ts.length})`);
  }
  let minInc = Number.POSITIVE_INFINITY;
  for (let i = 1; i < ts.length; i++) {
    const diff = ts[i] - ts[i - 1];
    if (diff < minInc) minInc = diff;
  }
  return minInc;
}

/**
 * Test whether a time series, event series, or timestamp array is uniformly sampled
 * (all consecutive positive increments equal within relative tolerance `tol`, default `1e-9`).
 */
export function RegularlySampledQ(input: unknown, tol = 1e-9): boolean {
  if (!Number.isFinite(tol) || tol < 0) return false;
  let ts: readonly number[];
  if (isSeriesObject(input)) {
    ts = input.timestamps;
  } else if (Array.isArray(input)) {
    if (input.length === 0) return false;
    if (Array.isArray(input[0])) {
      try {
        ts = normalizeSeriesInput(input as SeriesInput<unknown>, 'RegularlySampledQ').timestamps;
      } catch {
        return false;
      }
    } else {
      const parsed: number[] = [];
      for (let i = 0; i < input.length; i++) {
        const v = input[i];
        if (typeof v === 'number' && Number.isFinite(v)) parsed.push(v);
        else if (v instanceof Date && Number.isFinite(v.getTime())) parsed.push(v.getTime());
        else return false;
      }
      ts = parsed;
    }
  } else {
    return false;
  }

  if (ts.length === 0) return false;
  if (ts.length === 1) return true;
  const step0 = ts[1] - ts[0];
  if (!(step0 > 0)) return false;
  const absTol = tol * Math.max(1, step0);
  for (let i = 2; i < ts.length; i++) {
    const step = ts[i] - ts[i - 1];
    if (Math.abs(step - step0) > absTol) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// 8–11. MovingMap, TimeSeriesAggregate, TimeSeriesEvents, TimeSeriesInsert
// ---------------------------------------------------------------------------

/**
 * Apply `fn` over sliding windows of a series or numeric array.
 *
 * Supports fixed-count windows (`w` or `{ size, step? }`), time-duration windows
 * (`{ duration, step? }`), padding (`'none'`, `'edge'`, `'periodic'`, `'reversed'`, `{ fixed }`),
 * and multi-component named reducers `{ comp1: fn1, comp2: fn2 }`.
 */
export function MovingMap<V = number, R = number>(
  fn:
    | ((windowValues: readonly V[], windowTimestamps: readonly number[]) => R)
    | Readonly<
        Record<string, (windowValues: readonly V[], windowTimestamps: readonly number[]) => R>
      >,
  series: SeriesInput<V>,
  windowSpec: MovingMapWindowSpec,
  padding: MovingMapPadding<V> = 'none'
): TimeSeriesData<R> | TimeSeriesData<Readonly<Record<string, R>>> {
  const norm = normalizeSeriesInput<V>(series, 'MovingMap');
  const ts = norm.timestamps;
  const vs = norm.values;
  const n = vs.length;
  if (n === 0) {
    throw new RangeError('MovingMap: input series must be non-empty');
  }

  const isMulti = typeof fn === 'object' && fn !== null;
  if (typeof fn !== 'function' && !isMulti) {
    throw new TypeError('MovingMap: fn must be a function or record of component functions');
  }

  const evalFn = (wVals: readonly V[], wTs: readonly number[]): R | Readonly<Record<string, R>> => {
    if (!isMulti) {
      return (fn as (v: readonly V[], t: readonly number[]) => R)(wVals, wTs);
    }
    const out: Record<string, R> = {};
    for (const [k, f] of Object.entries(fn)) {
      out[k] = f(wVals, wTs);
    }
    return Object.freeze(out);
  };

  // Time-duration window mode
  if (typeof windowSpec === 'object' && windowSpec !== null && 'duration' in windowSpec) {
    const dur = assertPositiveFinite(windowSpec.duration, 'windowSpec.duration', 'MovingMap');
    const step =
      windowSpec.step !== undefined
        ? assertPositiveFinite(windowSpec.step, 'windowSpec.step', 'MovingMap')
        : undefined;
    const outTs: number[] = [];
    const outVals: (R | Readonly<Record<string, R>>)[] = [];
    if (step !== undefined) {
      const tEnd = ts[n - 1];
      for (let t = ts[0] + dur; t <= tEnd + 1e-12; t += step) {
        const wVals: V[] = [];
        const wTs: number[] = [];
        for (let i = 0; i < n; i++) {
          if (ts[i] >= t - dur - 1e-12 && ts[i] <= t + 1e-12) {
            wVals.push(vs[i]);
            wTs.push(ts[i]);
          }
        }
        if (wVals.length > 0) {
          outTs.push(t);
          outVals.push(evalFn(wVals, wTs));
        }
      }
    } else {
      for (let i = 0; i < n; i++) {
        const tCur = ts[i];
        if (tCur - ts[0] < dur - 1e-12 && padding === 'none') continue;
        const wVals: V[] = [];
        const wTs: number[] = [];
        for (let j = 0; j <= i; j++) {
          if (ts[j] >= tCur - dur - 1e-12) {
            wVals.push(vs[j]);
            wTs.push(ts[j]);
          }
        }
        outTs.push(tCur);
        outVals.push(evalFn(wVals, wTs));
      }
    }
    return createFrozenTimeSeries(outTs, outVals) as TimeSeriesData<R>;
  }

  // Fixed-count window mode
  const wSize =
    typeof windowSpec === 'number'
      ? assertPositiveInteger(windowSpec, 'windowSize', 'MovingMap')
      : assertPositiveInteger(windowSpec.size, 'windowSpec.size', 'MovingMap');
  const step =
    typeof windowSpec === 'object' && windowSpec !== null && windowSpec.step !== undefined
      ? assertPositiveInteger(windowSpec.step, 'windowSpec.step', 'MovingMap')
      : 1;

  const padLeft = padding === 'none' ? 0 : wSize - 1;
  if (padding === 'none' && wSize > n) {
    throw new RangeError(`MovingMap: window size (${wSize}) exceeds series length (${n})`);
  }

  const getPadded = (idx: number): { t: number; v: V } => {
    if (idx >= 0 && idx < n) return { t: ts[idx], v: vs[idx] };
    const dt = n >= 2 ? ts[1] - ts[0] : 1;
    const tApprox = idx < 0 ? ts[0] + idx * dt : ts[n - 1] + (idx - n + 1) * dt;
    if (typeof padding === 'object' && padding !== null && 'fixed' in padding) {
      return { t: tApprox, v: padding.fixed };
    }
    if (padding === 'edge') {
      return { t: tApprox, v: idx < 0 ? vs[0] : vs[n - 1] };
    }
    if (padding === 'periodic') {
      const m = ((idx % n) + n) % n;
      return { t: tApprox, v: vs[m] };
    }
    // reversed
    const refl = idx < 0 ? Math.min(n - 1, -idx) : Math.max(0, 2 * n - 2 - idx);
    return { t: tApprox, v: vs[refl] };
  };

  const outTs: number[] = [];
  const outVals: (R | Readonly<Record<string, R>>)[] = [];
  const startEnd = padding === 'none' ? wSize - 1 : 0;

  for (let end = startEnd; end < n; end += step) {
    const wVals: V[] = new Array(wSize);
    const wTs: number[] = new Array(wSize);
    for (let k = 0; k < wSize; k++) {
      const srcIdx = end - (wSize - 1) + k;
      const item = padLeft > 0 ? getPadded(srcIdx) : { t: ts[srcIdx], v: vs[srcIdx] };
      wTs[k] = item.t;
      wVals[k] = item.v;
    }
    outTs.push(ts[end]);
    outVals.push(evalFn(wVals, wTs));
  }
  return createFrozenTimeSeries(outTs, outVals) as TimeSeriesData<R>;
}

/**
 * Aggregate a time series or event series into bins of width `windowWidth` using `aggregator`
 * (defaults to arithmetic mean; accepts a function, {@link MergingFunction}, or strategy name).
 */
export function TimeSeriesAggregate(
  series: SeriesInput<number>,
  windowWidth: number,
  aggregator:
    | MergingStrategyName
    | MergingFunctionSpec<number, number>
    | ((values: readonly number[]) => number) = 'mean',
  opts?: TimeSeriesAggregateOptions
): TimeSeriesData<number> {
  const { timestamps, values } = extractNumericSeries(series, 'TimeSeriesAggregate', 1);
  const width = assertPositiveFinite(windowWidth, 'windowWidth', 'TimeSeriesAggregate');
  const merger = MergingFunction<number, number>(aggregator);
  const origin =
    opts?.origin !== undefined
      ? requireStochasticFinite(opts.origin, 'origin', 'TimeSeriesAggregate')
      : timestamps[0];
  const alignment = opts?.alignment ?? 'left';

  const bins = new Map<number, number[]>();
  let minBin = Number.POSITIVE_INFINITY;
  let maxBin = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < timestamps.length; i++) {
    const b = Math.floor((timestamps[i] - origin) / width + 1e-12);
    if (b < minBin) minBin = b;
    if (b > maxBin) maxBin = b;
    const arr = bins.get(b);
    if (arr) arr.push(values[i]);
    else bins.set(b, [values[i]]);
  }

  const outTs: number[] = [];
  const outVals: number[] = [];
  const binKeys =
    opts?.fillValue !== undefined
      ? Array.from({ length: maxBin - minBin + 1 }, (_, i) => minBin + i)
      : [...bins.keys()].sort((a, b) => a - b);

  for (const b of binKeys) {
    const binStart = origin + b * width;
    const labelT =
      alignment === 'right'
        ? binStart + width
        : alignment === 'center'
          ? binStart + 0.5 * width
          : binStart;
    const bucket = bins.get(b);
    if (bucket && bucket.length > 0) {
      outTs.push(labelT);
      outVals.push(merger.apply(bucket));
    } else if (opts?.fillValue !== undefined) {
      outTs.push(labelT);
      outVals.push(opts.fillValue);
    }
  }
  return createFrozenTimeSeries(outTs, outVals);
}

/**
 * Extract all events from a time series or event series satisfying `criterion`
 * (a predicate `(value, time, index) => boolean` or threshold bag `{ gt?, gte?, lt?, lte?, eq? }`).
 * Optional `transformFn` transforms values before testing `criterion`.
 */
export function TimeSeriesEvents<V = number>(
  series: SeriesInput<V>,
  criterion: ((value: V, time: number, index: number) => boolean) | TimeSeriesEventThreshold,
  transformFn?: (value: V, time: number) => V
): EventSeriesData<V> {
  const norm = normalizeSeriesInput<V>(series, 'TimeSeriesEvents');
  let pred: (val: V, t: number, idx: number) => boolean;

  if (typeof criterion === 'function') {
    pred = criterion;
  } else if (typeof criterion === 'object' && criterion !== null) {
    pred = (val: V): boolean => {
      if (typeof val !== 'number' || !Number.isFinite(val)) return false;
      if (criterion.gt !== undefined && !(val > criterion.gt)) return false;
      if (criterion.gte !== undefined && !(val >= criterion.gte)) return false;
      if (criterion.lt !== undefined && !(val < criterion.lt)) return false;
      if (criterion.lte !== undefined && !(val <= criterion.lte)) return false;
      if (criterion.eq !== undefined && val !== criterion.eq) return false;
      return true;
    };
  } else {
    throw new TypeError(
      'TimeSeriesEvents: criterion must be a predicate function or threshold object'
    );
  }

  const outTs: number[] = [];
  const outVals: V[] = [];
  for (let i = 0; i < norm.timestamps.length; i++) {
    const t = norm.timestamps[i];
    const v = norm.values[i];
    const tested = transformFn ? transformFn(v, t) : v;
    if (pred(tested, t, i)) {
      outTs.push(t);
      outVals.push(v);
    }
  }
  return createFrozenEventSeries(outTs, outVals);
}

/**
 * Immutably insert one `[time, value]` pair, multiple pairs, or another series into `series`,
 * maintaining sorted timestamps. Duplicate timestamps are resolved via `mergingFn`
 * (defaults to `'last'` — the inserted value replaces an existing entry at the same timestamp).
 */
export function TimeSeriesInsert<V = number>(
  series: SeriesInput<V>,
  insertion:
    | readonly [number | Date | string, V]
    | readonly (readonly [number | Date | string, V])[]
    | TimeSeriesData<V>
    | EventSeriesData<V>,
  mergingFn:
    MergingStrategyName | MergingFunctionSpec<V, V> | ((values: readonly V[]) => V) = 'last'
): TimeSeriesData<V> | EventSeriesData<V> {
  const base = normalizeSeriesInput<V>(series, 'TimeSeriesInsert');
  const merger = MergingFunction<V, V>(mergingFn);

  const incoming: [number, V][] = [];
  if (isSeriesObject<V>(insertion)) {
    for (let i = 0; i < insertion.timestamps.length; i++) {
      incoming.push([insertion.timestamps[i], insertion.values[i]]);
    }
  } else if (Array.isArray(insertion)) {
    if (
      insertion.length === 2 &&
      !Array.isArray(insertion[0]) &&
      (typeof insertion[0] === 'number' ||
        insertion[0] instanceof Date ||
        typeof insertion[0] === 'string')
    ) {
      incoming.push([parseTimestamp(insertion[0], 'TimeSeriesInsert'), insertion[1] as V]);
    } else {
      for (let i = 0; i < insertion.length; i++) {
        const pair = insertion[i];
        if (!Array.isArray(pair) || pair.length !== 2) {
          throw new TypeError(
            `TimeSeriesInsert: insertion[${i}] must be a [timestamp, value] pair`
          );
        }
        incoming.push([
          parseTimestamp(pair[0] as number | Date | string, 'TimeSeriesInsert'),
          pair[1] as V,
        ]);
      }
    }
  } else {
    throw new TypeError('TimeSeriesInsert: insertion must be a [t, v] pair, pair list, or series');
  }

  // Group all values by timestamp in insertion order (existing first, then incoming)
  const byTime = new Map<number, V[]>();
  for (let i = 0; i < base.timestamps.length; i++) {
    const t = base.timestamps[i];
    const bucket = byTime.get(t);
    if (bucket) bucket.push(base.values[i]);
    else byTime.set(t, [base.values[i]]);
  }
  for (const [t, v] of incoming) {
    const bucket = byTime.get(t);
    if (bucket) bucket.push(v);
    else byTime.set(t, [v]);
  }

  const sortedTimes = [...byTime.keys()].sort((a, b) => a - b);
  const outVals = sortedTimes.map((t) => {
    const bucket = byTime.get(t)!;
    return bucket.length === 1 ? bucket[0] : merger.apply(bucket);
  });

  return base.kind === 'EventSeries'
    ? createFrozenEventSeries(sortedTimes, outVals)
    : createFrozenTimeSeries(sortedTimes, outVals);
}

// ---------------------------------------------------------------------------
// 12. AdjustTimeSeriesForecast
// ---------------------------------------------------------------------------

/**
 * Update/adjust a linear time-series model forecast (`ARProcess`, `MAProcess`, `ARMAProcess`,
 * `ARIMAProcess`, `SARMAProcess`, `SARIMAProcess`) when new observed data arrive.
 *
 * Recomputes exact conditional innovations over `history + newData` and emits `steps`-ahead
 * point forecasts, exact forecast standard errors (`sqrt(v * sum_{j=0}^{h-1} psi_j^2)`),
 * and 95% Gaussian prediction intervals.
 */
export function AdjustTimeSeriesForecast(
  modelOrForecast: LinearTimeSeriesProcess | AdjustedForecastResult,
  newData: SeriesInput<number>,
  steps = 1
): AdjustedForecastResult {
  const h = assertPositiveInteger(steps, 'steps', 'AdjustTimeSeriesForecast');
  let proc: LinearTimeSeriesProcess;
  let priorHistory: readonly number[] = [];

  if (typeof modelOrForecast !== 'object' || modelOrForecast === null) {
    throw new TypeError(
      'AdjustTimeSeriesForecast: expected a linear time-series process or prior forecast object'
    );
  }
  if (modelOrForecast.kind === 'TimeSeriesForecast') {
    proc = modelOrForecast.process;
    priorHistory = modelOrForecast.history;
  } else if (modelOrForecast.category === 'StochasticProcess') {
    proc = modelOrForecast;
  } else {
    throw new TypeError('AdjustTimeSeriesForecast: unsupported model object');
  }

  const incoming = extractNumericSeries(newData, 'AdjustTimeSeriesForecast', 1).values;
  const history = [...priorHistory, ...incoming];
  const n = history.length;

  let ar: readonly number[];
  let ma: readonly number[];
  let c: number;
  let v: number;

  if (proc.kind === 'ARProcess') {
    ar = proc.a;
    ma = [];
    c = proc.c;
    v = proc.v;
  } else if (proc.kind === 'MAProcess') {
    ar = [];
    ma = proc.b;
    c = proc.c;
    v = proc.v;
  } else if (proc.kind === 'ARMAProcess') {
    ar = proc.a;
    ma = proc.b;
    c = proc.c;
    v = proc.v;
  } else if (proc.kind === 'ARIMAProcess') {
    ar = proc.effectiveAR;
    ma = proc.b;
    c = proc.c;
    v = proc.v;
  } else if (proc.kind === 'SARMAProcess' || proc.kind === 'SARIMAProcess') {
    ar = proc.effectiveAR;
    ma = proc.effectiveMA;
    c = proc.c;
    v = proc.v;
  } else {
    throw new TypeError(`AdjustTimeSeriesForecast: unsupported process kind '${proc.kind}'`);
  }

  const p = ar.length;
  const q = ma.length;

  // Recover recursive conditional innovations e_t over history
  const residuals = new Array<number>(n).fill(0);
  for (let t = 0; t < n; t++) {
    let pred = c;
    for (let i = 0; i < p; i++) {
      if (t - 1 - i >= 0) pred += ar[i] * history[t - 1 - i];
    }
    for (let j = 0; j < q; j++) {
      if (t - 1 - j >= 0) pred += ma[j] * residuals[t - 1 - j];
    }
    residuals[t] = history[t] - pred;
  }

  // Recursive multi-step-ahead conditional expectation forecast
  const extX = [...history];
  const forecasts = new Array<number>(h);
  for (let step = 0; step < h; step++) {
    const t = n + step;
    let pred = c;
    for (let i = 0; i < p; i++) {
      const idx = t - 1 - i;
      if (idx >= 0) pred += ar[i] * extX[idx];
    }
    for (let j = 0; j < q; j++) {
      const idx = t - 1 - j;
      if (idx >= 0 && idx < n) pred += ma[j] * residuals[idx];
    }
    extX.push(pred);
    forecasts[step] = pred;
  }

  // Exact h-step forecast error variance: v * sum_{j=0}^{step} psi_j^2
  const psi = armaPsiWeights(ar, ma, h - 1);
  const standardErrors = new Array<number>(h);
  const lower95 = new Array<number>(h);
  const upper95 = new Array<number>(h);
  const z95 = 1.959963984540054;
  let psiSqSum = 0;
  for (let step = 0; step < h; step++) {
    psiSqSum += psi[step] * psi[step];
    const se = Math.sqrt(v * psiSqSum);
    standardErrors[step] = se;
    lower95[step] = forecasts[step] - z95 * se;
    upper95[step] = forecasts[step] + z95 * se;
  }

  return Object.freeze({
    kind: 'TimeSeriesForecast',
    process: proc,
    history: Object.freeze(history),
    residuals: Object.freeze(residuals),
    forecasts: Object.freeze(forecasts),
    standardErrors: Object.freeze(standardErrors),
    lower95: Object.freeze(lower95),
    upper95: Object.freeze(upper95),
    steps: h,
  });
}

// ---------------------------------------------------------------------------
// 13. PowerSpectralDensity (Theoretical Process PSD + Empirical Windowed/Welch PSD)
// ---------------------------------------------------------------------------

function windowWeights(
  name: NonNullable<PowerSpectralDensityOptions['window']>,
  len: number
): number[] {
  if (len <= 1 || name === 'Periodogram' || name === 'Bartlett') {
    return new Array<number>(len).fill(1);
  }
  const w = new Array<number>(len);
  const denom = len - 1;
  for (let n = 0; n < len; n++) {
    if (name === 'Hann' || name === 'Welch') {
      w[n] = 0.5 * (1 - Math.cos((2 * Math.PI * n) / denom));
    } else if (name === 'Hamming') {
      w[n] = 0.54 - 0.46 * Math.cos((2 * Math.PI * n) / denom);
    } else {
      // Blackman
      w[n] =
        0.42 -
        0.5 * Math.cos((2 * Math.PI * n) / denom) +
        0.08 * Math.cos((4 * Math.PI * n) / denom);
    }
  }
  return w;
}

function empiricalPsdAtFreq(
  x: readonly number[],
  omega: number,
  opts?: PowerSpectralDensityOptions
): number {
  const n = x.length;
  const demean = opts?.demean ?? true;
  const mean = demean ? x.reduce((a, b) => a + b, 0) / n : 0;
  const centered = x.map((v) => v - mean);
  const winType = opts?.window ?? 'Periodogram';

  if (winType === 'Bartlett' || winType === 'Welch') {
    const segLen = opts?.segmentLength ?? Math.max(4, Math.floor(n / 4));
    const step = winType === 'Welch' ? Math.max(1, Math.floor(segLen / 2)) : segLen;
    const w = windowWeights(winType, segLen);
    const wNorm = w.reduce((a, b) => a + b * b, 0);
    let total = 0;
    let count = 0;
    for (let start = 0; start + segLen <= n; start += step) {
      let re = 0;
      let im = 0;
      for (let t = 0; t < segLen; t++) {
        const val = centered[start + t] * w[t];
        re += val * Math.cos(omega * t);
        im -= val * Math.sin(omega * t);
      }
      total += (re * re + im * im) / (2 * Math.PI * wNorm);
      count++;
    }
    if (count > 0) return total / count;
  }

  const w = windowWeights(winType, n);
  const wNorm = w.reduce((a, b) => a + b * b, 0);
  let re = 0;
  let im = 0;
  for (let t = 0; t < n; t++) {
    const val = centered[t] * w[t];
    re += val * Math.cos(omega * t);
    im -= val * Math.sin(omega * t);
  }
  return (re * re + im * im) / (2 * Math.PI * wNorm);
}

/**
 * Evaluate the theoretical power spectral density `S(omega)` of a stochastic process,
 * or estimate the empirical power spectral density of a data series at angular frequency `omega`
 * (using Wolfram's `1 / (2 pi)` normalization so `integral_{-pi}^{pi} S(omega) d omega = Var(X)`).
 */
export function PowerSpectralDensity(
  source: SpectralProcess | SeriesInput<number>,
  omega: number,
  opts?: PowerSpectralDensityOptions
): number;
export function PowerSpectralDensity(
  source: SpectralProcess | SeriesInput<number>,
  omega: readonly number[],
  opts?: PowerSpectralDensityOptions
): number[];
export function PowerSpectralDensity(
  source: SpectralProcess | SeriesInput<number>,
  omega: number | readonly number[],
  opts?: PowerSpectralDensityOptions
): number | number[] {
  const isProc =
    typeof source === 'object' &&
    source !== null &&
    'category' in source &&
    source.category === 'StochasticProcess';

  const evalSingle = (w: number): number => {
    const freq = requireStochasticFinite(w, 'omega', 'PowerSpectralDensity');
    if (isProc) {
      const p = source as SpectralProcess;
      if ('spectralDensity' in p && typeof p.spectralDensity === 'function') {
        return p.spectralDensity(freq);
      }
      throw new TypeError(
        `PowerSpectralDensity: process '${p.kind}' does not have an analytical PSD`
      );
    }
    const data = extractNumericSeries(
      source as SeriesInput<number>,
      'PowerSpectralDensity',
      1
    ).values;
    return empiricalPsdAtFreq(data, freq, opts);
  };

  if (Array.isArray(omega)) {
    const freqs = assertStochasticFiniteVector(omega, 'omega', 'PowerSpectralDensity', 1);
    return freqs.map((w) => evalSingle(w));
  }
  return evalSingle(omega as number);
}

// ---------------------------------------------------------------------------
// 14. Databin
// ---------------------------------------------------------------------------

function buildDatabin(
  id: string,
  entries: readonly DatabinEntry<Record<string, unknown>>[]
): DatabinData<Record<string, unknown>> {
  const sorted = [...entries].sort((a, b) => a.timestamp - b.timestamp);
  const timestamps = sorted.map((e) => e.timestamp);
  const values = sorted.map((e) => e.data);
  const keySet = new Set<string>();
  for (const e of sorted) {
    if (typeof e.data === 'object' && e.data !== null) {
      for (const k of Object.keys(e.data)) keySet.add(k);
    }
  }
  const keys = Object.freeze([...keySet].sort());

  const bin: DatabinData<Record<string, unknown>> = Object.freeze({
    kind: 'Databin',
    id,
    entries: Object.freeze(
      sorted.map((e) => Object.freeze({ timestamp: e.timestamp, data: e.data }))
    ),
    timestamps: Object.freeze(timestamps),
    values: Object.freeze(values),
    length: sorted.length,
    keys,
    add: (
      data: Record<string, unknown>,
      timestamp?: number | Date | string
    ): DatabinData<Record<string, unknown>> => {
      const ts = timestamp !== undefined ? parseTimestamp(timestamp, 'Databin.add') : Date.now();
      return buildDatabin(id, [...sorted, { timestamp: ts, data }]);
    },
    slice: (
      rangeSpec?: DatabinRangeSpec,
      projKeys?: readonly string[]
    ): DatabinData<Record<string, unknown>> => Databin(bin, rangeSpec, projKeys),
    toEventSeries: (key?: string): EventSeriesData<number> => {
      const targetKey = key ?? keys[0];
      if (!targetKey) {
        throw new RangeError('Databin.toEventSeries: no numeric key available');
      }
      const ts: number[] = [];
      const vs: number[] = [];
      for (const e of sorted) {
        const val = e.data[targetKey];
        if (typeof val === 'number' && Number.isFinite(val)) {
          ts.push(e.timestamp);
          vs.push(val);
        }
      }
      return createFrozenEventSeries(ts, vs);
    },
    toTimeSeries: (key?: string): TimeSeriesData<number> => {
      const es = bin.toEventSeries(key);
      return createFrozenTimeSeries(es.timestamps, es.values);
    },
  });
  return bin;
}

/**
 * Create or slice an immutable timestamped {@link DatabinData} store (Wolfram Data Drop parity).
 *
 * Accepts:
 * - `Databin(id, entries?)` — construct a new databin with string `id` and optional entries
 * - `Databin(existingBin, rangeSpec[, keys])` — slice first `n`, last `-n`, index range `[m, n, s?]`,
 *   or time window `{ start, end }` / `[date1, date2]` and optionally project columns `keys`.
 */
export function Databin(
  idOrBin: string | DatabinData<Record<string, unknown>>,
  entriesOrRange?: readonly DatabinEntry<Record<string, unknown>>[] | DatabinRangeSpec,
  keys?: readonly string[]
): DatabinData<Record<string, unknown>> {
  if (typeof idOrBin === 'string') {
    if (idOrBin.trim().length === 0) {
      throw new RangeError('Databin: id must be a non-empty string');
    }
    const rawEntries = Array.isArray(entriesOrRange) ? entriesOrRange : [];
    const parsed: DatabinEntry<Record<string, unknown>>[] = rawEntries.map((item, i) => {
      if (typeof item !== 'object' || item === null || !('data' in item)) {
        throw new TypeError(`Databin: entry[${i}] must be { timestamp, data }`);
      }
      const rec = item as { timestamp?: number | Date | string; data: Record<string, unknown> };
      const ts = rec.timestamp !== undefined ? parseTimestamp(rec.timestamp, 'Databin') : i;
      return { timestamp: ts, data: rec.data };
    });
    const base = buildDatabin(idOrBin, parsed);
    return keys ? Databin(base, undefined, keys) : base;
  }

  if (typeof idOrBin !== 'object' || idOrBin === null || idOrBin.kind !== 'Databin') {
    throw new TypeError('Databin: first argument must be a string id or Databin object');
  }

  let selected = [...idOrBin.entries];
  const spec = entriesOrRange as DatabinRangeSpec | undefined;

  if (typeof spec === 'number') {
    const k = requireStochasticFinite(spec, 'range', 'Databin');
    if (!Number.isInteger(k)) throw new RangeError('Databin: count slice must be an integer');
    selected = k >= 0 ? selected.slice(0, k) : selected.slice(Math.max(0, selected.length + k));
  } else if (Array.isArray(spec)) {
    if (spec.length === 2 && (spec[0] instanceof Date || typeof spec[0] === 'string')) {
      const t0 = parseTimestamp(spec[0], 'Databin');
      const t1 = parseTimestamp(spec[1], 'Databin');
      selected = selected.filter((e) => e.timestamp >= t0 && e.timestamp <= t1);
    } else if (spec.length === 2 || spec.length === 3) {
      const n = selected.length;
      const rawStart = requireStochasticFinite(spec[0], 'range[0]', 'Databin');
      const rawEnd = requireStochasticFinite(spec[1], 'range[1]', 'Databin');
      const step = spec.length === 3 ? assertPositiveInteger(spec[2], 'range[2]', 'Databin') : 1;
      // 1-based Wolfram indexing (with negative indices counting from the end)
      const sIdx = rawStart < 0 ? Math.max(0, n + rawStart) : Math.max(0, rawStart - 1);
      const eIdx = rawEnd < 0 ? Math.min(n - 1, n + rawEnd) : Math.min(n - 1, rawEnd - 1);
      const sliced: DatabinEntry<Record<string, unknown>>[] = [];
      for (let i = sIdx; i <= eIdx; i += step) sliced.push(selected[i]);
      selected = sliced;
    } else {
      throw new TypeError('Databin: range tuple must have length 2 or 3');
    }
  } else if (typeof spec === 'object' && spec !== null && ('start' in spec || 'end' in spec)) {
    const t0 =
      spec.start !== undefined ? parseTimestamp(spec.start, 'Databin') : Number.NEGATIVE_INFINITY;
    const t1 =
      spec.end !== undefined ? parseTimestamp(spec.end, 'Databin') : Number.POSITIVE_INFINITY;
    selected = selected.filter((e) => e.timestamp >= t0 && e.timestamp <= t1);
  }

  if (keys !== undefined) {
    if (!Array.isArray(keys)) throw new TypeError('Databin: keys must be an array of column names');
    selected = selected.map((e) => {
      const proj: Record<string, unknown> = {};
      for (const k of keys) {
        if (k in e.data) proj[k] = e.data[k];
      }
      return { timestamp: e.timestamp, data: Object.freeze(proj) };
    });
  }

  return buildDatabin(idOrBin.id, selected);
}

// ---------------------------------------------------------------------------
// 15–17. Tabular Operations: CastColumns, RenameColumns, PivotToColumns
// ---------------------------------------------------------------------------

function isColumnarTable(table: unknown): table is ColumnarTable {
  return (
    typeof table === 'object' &&
    table !== null &&
    !Array.isArray(table) &&
    'columns' in table &&
    typeof (table as ColumnarTable).columns === 'object' &&
    (table as ColumnarTable).columns !== null
  );
}

function tableToRows(
  table: TabularData,
  fn: string
): {
  readonly isColumnar: boolean;
  readonly colNames: string[];
  readonly rows: Record<string, unknown>[];
} {
  if (isColumnarTable(table)) {
    const colNames = table.columnNames ? [...table.columnNames] : Object.keys(table.columns);
    if (colNames.length === 0) return { isColumnar: true, colNames: [], rows: [] };
    const n = table.columns[colNames[0]].length;
    for (const c of colNames) {
      if (!Array.isArray(table.columns[c]) || table.columns[c].length !== n) {
        throw new RangeError(`${fn}: column '${c}' has mismatched length`);
      }
    }
    const rows: Record<string, unknown>[] = new Array(n);
    for (let i = 0; i < n; i++) {
      const r: Record<string, unknown> = {};
      for (const c of colNames) r[c] = table.columns[c][i];
      rows[i] = r;
    }
    return { isColumnar: true, colNames, rows };
  }
  if (!Array.isArray(table)) {
    throw new TypeError(`${fn}: expected a row array or { columns } tabular object`);
  }
  const keySet = new Set<string>();
  const rows: Record<string, unknown>[] = [];
  for (let i = 0; i < table.length; i++) {
    const r = table[i];
    if (typeof r !== 'object' || r === null || Array.isArray(r)) {
      throw new TypeError(`${fn}: row ${i} must be a plain record object`);
    }
    for (const k of Object.keys(r)) keySet.add(k);
    rows.push({ ...r });
  }
  return { isColumnar: false, colNames: [...keySet], rows };
}

function rowsToTable(
  rows: Record<string, unknown>[],
  colNames: readonly string[],
  asColumnar: boolean
): TabularData {
  if (!asColumnar) {
    return Object.freeze(rows.map((r) => Object.freeze(r)));
  }
  const columns: Record<string, readonly unknown[]> = {};
  for (const c of colNames) {
    columns[c] = Object.freeze(rows.map((r) => r[c]));
  }
  return Object.freeze({
    kind: 'Tabular',
    columns: Object.freeze(columns),
    columnNames: Object.freeze([...colNames]),
    rowCount: rows.length,
  });
}

function castSingleValue(value: unknown, target: ColumnCastTarget, col: string): unknown {
  if (typeof target === 'function') return target(value);
  if (value === null || value === undefined) return value;
  switch (target) {
    case 'number': {
      const n = value instanceof Date ? value.getTime() : Number(value);
      if (!Number.isFinite(n)) {
        throw new RangeError(
          `CastColumns: cannot cast '${String(value)}' in column '${col}' to number`
        );
      }
      return n;
    }
    case 'integer': {
      const n = Number(value);
      if (!Number.isFinite(n)) {
        throw new RangeError(
          `CastColumns: cannot cast '${String(value)}' in column '${col}' to integer`
        );
      }
      return Math.trunc(n);
    }
    case 'string':
      return value instanceof Date ? value.toISOString() : String(value);
    case 'boolean': {
      if (typeof value === 'boolean') return value;
      if (typeof value === 'number') return value !== 0;
      if (typeof value === 'string') {
        const lower = value.trim().toLowerCase();
        if (lower === 'true' || lower === '1' || lower === 'yes') return true;
        if (lower === 'false' || lower === '0' || lower === 'no' || lower === '') return false;
      }
      throw new RangeError(
        `CastColumns: cannot cast '${String(value)}' in column '${col}' to boolean`
      );
    }
    case 'date': {
      const d =
        value instanceof Date ? new Date(value.getTime()) : new Date(value as string | number);
      if (!Number.isFinite(d.getTime())) {
        throw new RangeError(
          `CastColumns: cannot cast '${String(value)}' in column '${col}' to date`
        );
      }
      return d;
    }
    default:
      throw new RangeError(`CastColumns: unknown target type '${String(target)}'`);
  }
}

/**
 * Convert the types of specified columns in a row-oriented or columnar table immutably.
 */
export function CastColumns<T extends TabularData>(
  table: T,
  casts:
    Readonly<Record<string, ColumnCastTarget>> | readonly (readonly [string, ColumnCastTarget])[]
): T {
  const { isColumnar, colNames, rows } = tableToRows(table, 'CastColumns');
  const entries: readonly (readonly [string, ColumnCastTarget])[] = Array.isArray(casts)
    ? casts
    : typeof casts === 'object' && casts !== null
      ? Object.entries(casts)
      : (() => {
          throw new TypeError(
            'CastColumns: casts must be a record or array of [column, type] pairs'
          );
        })();

  const colSet = new Set(colNames);
  for (const [col] of entries) {
    if (rows.length > 0 && !colSet.has(col)) {
      throw new RangeError(`CastColumns: unknown column '${col}'`);
    }
  }

  const outRows = rows.map((row) => {
    const next = { ...row };
    for (const [col, target] of entries) {
      if (col in next) {
        next[col] = castSingleValue(next[col], target, col);
      }
    }
    return next;
  });
  return rowsToTable(outRows, colNames, isColumnar) as T;
}

/**
 * Rename columns of a row-oriented or columnar table immutably.
 * Accepts `{ oldName: newName }`, `[oldName, newName][]`, or a full array of new column names.
 */
export function RenameColumns<T extends TabularData>(
  table: T,
  mapping:
    Readonly<Record<string, string>> | readonly (readonly [string, string])[] | readonly string[]
): T {
  const { isColumnar, colNames, rows } = tableToRows(table, 'RenameColumns');
  const renameMap = new Map<string, string>();

  if (Array.isArray(mapping)) {
    if (mapping.length > 0 && typeof mapping[0] === 'string') {
      const newNames = mapping as readonly string[];
      if (newNames.length !== colNames.length) {
        throw new RangeError(
          `RenameColumns: new name count (${newNames.length}) must equal column count (${colNames.length})`
        );
      }
      for (let i = 0; i < colNames.length; i++) renameMap.set(colNames[i], newNames[i]);
    } else {
      for (const pair of mapping as readonly (readonly [string, string])[]) {
        if (
          !Array.isArray(pair) ||
          pair.length !== 2 ||
          typeof pair[0] !== 'string' ||
          typeof pair[1] !== 'string'
        ) {
          throw new TypeError('RenameColumns: pair entries must be [oldName, newName] strings');
        }
        renameMap.set(pair[0], pair[1]);
      }
    }
  } else if (typeof mapping === 'object' && mapping !== null) {
    for (const [k, v] of Object.entries(mapping)) {
      if (typeof v !== 'string')
        throw new TypeError(`RenameColumns: target name for '${k}' must be a string`);
      renameMap.set(k, v);
    }
  } else {
    throw new TypeError('RenameColumns: mapping must be a record, pair list, or name array');
  }

  const colSet = new Set(colNames);
  for (const oldName of renameMap.keys()) {
    if (colNames.length > 0 && !colSet.has(oldName)) {
      throw new RangeError(`RenameColumns: unknown column '${oldName}'`);
    }
  }

  const nextCols = colNames.map((c) => renameMap.get(c) ?? c);
  if (new Set(nextCols).size !== nextCols.length) {
    throw new RangeError('RenameColumns: duplicate column name after renaming');
  }

  const outRows = rows.map((row) => {
    const next: Record<string, unknown> = {};
    for (const c of colNames) {
      if (c in row) next[renameMap.get(c) ?? c] = row[c];
    }
    return next;
  });
  return rowsToTable(outRows, nextCols, isColumnar) as T;
}

/**
 * Pivot a long-format table into wide format (spread / pivot wider), turning distinct values
 * of `keyCol` into new columns populated from `valueCol`.
 */
export function PivotToColumns<T extends TabularData>(
  table: T,
  keyCol: string,
  valueCol: string,
  opts?: PivotToColumnsOptions
): T {
  if (typeof keyCol !== 'string' || typeof valueCol !== 'string') {
    throw new TypeError('PivotToColumns: keyCol and valueCol must be strings');
  }
  const { isColumnar, colNames, rows } = tableToRows(table, 'PivotToColumns');
  if (rows.length === 0) {
    return rowsToTable([], [], isColumnar) as T;
  }
  if (!colNames.includes(keyCol))
    throw new RangeError(`PivotToColumns: unknown key column '${keyCol}'`);
  if (!colNames.includes(valueCol))
    throw new RangeError(`PivotToColumns: unknown value column '${valueCol}'`);

  const indexCols =
    opts?.indexCols !== undefined
      ? [...opts.indexCols]
      : colNames.filter((c) => c !== keyCol && c !== valueCol);
  const fillValue = opts?.fillValue ?? null;
  const merger =
    opts?.aggregation !== undefined
      ? MergingFunction<unknown, unknown>(
          opts.aggregation as
            | MergingStrategyName
            | MergingFunctionSpec<unknown, unknown>
            | ((v: readonly unknown[]) => unknown)
        )
      : MergingFunction<unknown, unknown>('last');

  const pivotKeys: string[] = [];
  const pivotKeySet = new Set<string>();
  const groups = new Map<
    string,
    { readonly idxValues: Record<string, unknown>; readonly cells: Map<string, unknown[]> }
  >();

  for (const row of rows) {
    const kVal = String(row[keyCol]);
    if (!pivotKeySet.has(kVal)) {
      pivotKeySet.add(kVal);
      pivotKeys.push(kVal);
    }
    const gKey = JSON.stringify(indexCols.map((c) => row[c]));
    let group = groups.get(gKey);
    if (!group) {
      const idxValues: Record<string, unknown> = {};
      for (const c of indexCols) idxValues[c] = row[c];
      group = { idxValues, cells: new Map<string, unknown[]>() };
      groups.set(gKey, group);
    }
    const bucket = group.cells.get(kVal);
    if (bucket) bucket.push(row[valueCol]);
    else group.cells.set(kVal, [row[valueCol]]);
  }

  const outCols = [...indexCols, ...pivotKeys];
  const outRows: Record<string, unknown>[] = [];
  for (const group of groups.values()) {
    const out: Record<string, unknown> = { ...group.idxValues };
    for (const pk of pivotKeys) {
      const vals = group.cells.get(pk);
      if (!vals || vals.length === 0) out[pk] = fillValue;
      else if (vals.length === 1 && opts?.aggregation === undefined) out[pk] = vals[0];
      else out[pk] = merger.apply(vals);
    }
    outRows.push(out);
  }
  return rowsToTable(outRows, outCols, isColumnar) as T;
}

// ---------------------------------------------------------------------------
// 18. HolidayCalendar (US Federal, NYSE, UK, TARGET2/EU, Custom)
// ---------------------------------------------------------------------------

/** Anonymous Gregorian algorithm for Easter Sunday (exact for all Gregorian calendar years). */
function gregorianEasterUTC(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = March, 4 = April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function nthWeekdayOfMonthUTC(year: number, month0: number, weekday: number, nth: number): Date {
  const firstDow = new Date(Date.UTC(year, month0, 1)).getUTCDay();
  const offset = (weekday - firstDow + 7) % 7;
  return new Date(Date.UTC(year, month0, 1 + offset + 7 * (nth - 1)));
}

function lastWeekdayOfMonthUTC(year: number, month0: number, weekday: number): Date {
  const lastDay = new Date(Date.UTC(year, month0 + 1, 0));
  const diff = (lastDay.getUTCDay() - weekday + 7) % 7;
  return new Date(Date.UTC(year, month0, lastDay.getUTCDate() - diff));
}

function observedUSDate(date: Date): Date {
  const dow = date.getUTCDay();
  if (dow === 6) return new Date(date.getTime() - 86400_000); // Saturday -> Friday
  if (dow === 0) return new Date(date.getTime() + 86400_000); // Sunday -> Monday
  return date;
}

function utcDateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toUTCDate(input: Date | string | number, fn: string): Date {
  const ms = parseTimestamp(input, fn);
  const d = new Date(ms);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function computeBuiltInHolidays(calName: string, year: number): Date[] {
  const easter = gregorianEasterUTC(year);
  const goodFriday = new Date(easter.getTime() - 2 * 86400_000);
  const easterMonday = new Date(easter.getTime() + 86400_000);

  switch (calName) {
    case 'none':
      return [];
    case 'us':
    case 'unitedstates': {
      const list = [
        observedUSDate(new Date(Date.UTC(year, 0, 1))), // New Year's Day
        nthWeekdayOfMonthUTC(year, 0, 1, 3), // MLK Jr. Day
        nthWeekdayOfMonthUTC(year, 1, 1, 3), // Presidents' Day
        lastWeekdayOfMonthUTC(year, 4, 1), // Memorial Day
        ...(year >= 2021 ? [observedUSDate(new Date(Date.UTC(year, 5, 19)))] : []), // Juneteenth
        observedUSDate(new Date(Date.UTC(year, 6, 4))), // Independence Day
        nthWeekdayOfMonthUTC(year, 8, 1, 1), // Labor Day
        nthWeekdayOfMonthUTC(year, 9, 1, 2), // Columbus Day
        observedUSDate(new Date(Date.UTC(year, 10, 11))), // Veterans Day
        nthWeekdayOfMonthUTC(year, 10, 4, 4), // Thanksgiving
        observedUSDate(new Date(Date.UTC(year, 11, 25))), // Christmas
      ];
      return list.sort((a, b) => a.getTime() - b.getTime());
    }
    case 'nyse': {
      const list = [
        observedUSDate(new Date(Date.UTC(year, 0, 1))),
        nthWeekdayOfMonthUTC(year, 0, 1, 3),
        nthWeekdayOfMonthUTC(year, 1, 1, 3),
        goodFriday,
        lastWeekdayOfMonthUTC(year, 4, 1),
        ...(year >= 2022 ? [observedUSDate(new Date(Date.UTC(year, 5, 19)))] : []),
        observedUSDate(new Date(Date.UTC(year, 6, 4))),
        nthWeekdayOfMonthUTC(year, 8, 1, 1),
        nthWeekdayOfMonthUTC(year, 10, 4, 4),
        observedUSDate(new Date(Date.UTC(year, 11, 25))),
      ];
      return list.sort((a, b) => a.getTime() - b.getTime());
    }
    case 'uk':
    case 'unitedkingdom': {
      const subWeekend = (d: Date): Date => {
        const dow = d.getUTCDay();
        if (dow === 6) return new Date(d.getTime() + 2 * 86400_000);
        if (dow === 0) return new Date(d.getTime() + 86400_000);
        return d;
      };
      const xmas = new Date(Date.UTC(year, 11, 25));
      const boxing = new Date(Date.UTC(year, 11, 26));
      const xmasObs = subWeekend(xmas);
      let boxingObs = subWeekend(boxing);
      if (boxingObs.getTime() === xmasObs.getTime()) {
        boxingObs = new Date(boxingObs.getTime() + 86400_000);
      }
      const list = [
        subWeekend(new Date(Date.UTC(year, 0, 1))),
        goodFriday,
        easterMonday,
        nthWeekdayOfMonthUTC(year, 4, 1, 1), // Early May bank holiday
        lastWeekdayOfMonthUTC(year, 4, 1), // Spring bank holiday
        lastWeekdayOfMonthUTC(year, 7, 1), // Summer bank holiday
        xmasObs,
        boxingObs,
      ];
      return list.sort((a, b) => a.getTime() - b.getTime());
    }
    case 'target':
    case 'eu': {
      const list = [
        new Date(Date.UTC(year, 0, 1)),
        goodFriday,
        easterMonday,
        new Date(Date.UTC(year, 4, 1)),
        new Date(Date.UTC(year, 11, 25)),
        new Date(Date.UTC(year, 11, 26)),
      ];
      return list.sort((a, b) => a.getTime() - b.getTime());
    }
    default:
      throw new RangeError(
        `HolidayCalendar: unknown built-in calendar '${calName}' (supported: 'UnitedStates', 'NYSE', 'UnitedKingdom', 'TARGET', 'None')`
      );
  }
}

/**
 * Construct a business-day holiday calendar specification supporting built-in schedules
 * (`'UnitedStates'`, `'NYSE'`, `'UnitedKingdom'`, `'TARGET'`, `'None'`) or custom holiday
 * date lists / predicate functions.
 */
export function HolidayCalendar(
  calendarSpec:
    | 'UnitedStates'
    | 'US'
    | 'NYSE'
    | 'UnitedKingdom'
    | 'UK'
    | 'TARGET'
    | 'EU'
    | 'None'
    | readonly (Date | string | number)[]
    | ((date: Date) => boolean) = 'UnitedStates'
): HolidayCalendarSpec {
  const yearCache = new Map<
    number,
    { readonly dates: readonly Date[]; readonly keys: ReadonlySet<string> }
  >();

  let name: string;
  let customKeys: ReadonlySet<string> | null = null;
  let customDates: readonly Date[] | null = null;
  let customPred: ((d: Date) => boolean) | null = null;

  if (typeof calendarSpec === 'string') {
    const lower = calendarSpec.toLowerCase();
    // Validate eagerly
    computeBuiltInHolidays(lower, 2025);
    name = calendarSpec;
  } else if (Array.isArray(calendarSpec)) {
    name = 'Custom';
    const parsed = calendarSpec.map((d) => toUTCDate(d, 'HolidayCalendar'));
    customDates = Object.freeze(parsed);
    customKeys = new Set(parsed.map(utcDateKey));
  } else if (typeof calendarSpec === 'function') {
    name = 'CustomPredicate';
    customPred = calendarSpec;
  } else {
    throw new TypeError(
      'HolidayCalendar: expected a calendar name, date array, or predicate function'
    );
  }

  const holidaysForYear = (year: number): readonly Date[] => {
    const y = requireStochasticFinite(year, 'year', 'HolidayCalendar.holidays');
    if (!Number.isInteger(y))
      throw new RangeError('HolidayCalendar.holidays: year must be an integer');
    if (customDates) {
      return Object.freeze(customDates.filter((d) => d.getUTCFullYear() === y));
    }
    if (customPred) {
      const out: Date[] = [];
      const cur = new Date(Date.UTC(y, 0, 1));
      while (cur.getUTCFullYear() === y) {
        if (customPred(new Date(cur.getTime()))) out.push(new Date(cur.getTime()));
        cur.setUTCDate(cur.getUTCDate() + 1);
      }
      return Object.freeze(out);
    }
    let entry = yearCache.get(y);
    if (!entry) {
      const dates = Object.freeze(computeBuiltInHolidays(name.toLowerCase(), y));
      entry = { dates, keys: new Set(dates.map(utcDateKey)) };
      yearCache.set(y, entry);
    }
    return entry.dates;
  };

  const isHoliday = (date: Date | string | number): boolean => {
    const d = toUTCDate(date, 'HolidayCalendar.isHoliday');
    if (customKeys) return customKeys.has(utcDateKey(d));
    if (customPred) return customPred(d);
    const y = d.getUTCFullYear();
    // Check adjacent years as well (e.g., Dec 31 observed for Jan 1)
    for (const yr of [y - 1, y, y + 1]) {
      holidaysForYear(yr);
      const cached = yearCache.get(yr);
      if (cached && cached.keys.has(utcDateKey(d))) return true;
    }
    return false;
  };

  const isBusinessDay = (date: Date | string | number): boolean => {
    const d = toUTCDate(date, 'HolidayCalendar.isBusinessDay');
    const dow = d.getUTCDay();
    if (dow === 0 || dow === 6) return false;
    return !isHoliday(d);
  };

  const nextBusinessDay = (date: Date | string | number, inclusive = false): Date => {
    let cur = toUTCDate(date, 'HolidayCalendar.nextBusinessDay');
    if (!inclusive) cur = new Date(cur.getTime() + 86400_000);
    while (!isBusinessDay(cur)) cur = new Date(cur.getTime() + 86400_000);
    return cur;
  };

  const previousBusinessDay = (date: Date | string | number, inclusive = false): Date => {
    let cur = toUTCDate(date, 'HolidayCalendar.previousBusinessDay');
    if (!inclusive) cur = new Date(cur.getTime() - 86400_000);
    while (!isBusinessDay(cur)) cur = new Date(cur.getTime() - 86400_000);
    return cur;
  };

  const businessDaysBetween = (
    start: Date | string | number,
    end: Date | string | number
  ): number => {
    const d0 = toUTCDate(start, 'HolidayCalendar.businessDaysBetween');
    const d1 = toUTCDate(end, 'HolidayCalendar.businessDaysBetween');
    const sign = d1.getTime() >= d0.getTime() ? 1 : -1;
    const lo = sign > 0 ? d0 : d1;
    const hi = sign > 0 ? d1 : d0;
    let count = 0;
    let cur = lo.getTime();
    const endMs = hi.getTime();
    while (cur <= endMs) {
      if (isBusinessDay(cur)) count++;
      cur += 86400_000;
    }
    return sign * count;
  };

  return Object.freeze({
    kind: 'HolidayCalendar',
    name,
    holidays: holidaysForYear,
    isHoliday,
    isBusinessDay,
    nextBusinessDay,
    previousBusinessDay,
    businessDaysBetween,
  });
}

// ---------------------------------------------------------------------------
// 19. FindAstroEvent (Meeus Astronomical Algorithms: Solstices, Equinoxes, Moon Phases, Sun, Apsides)
// ---------------------------------------------------------------------------

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function dateToJD(ms: number): number {
  return ms / 86400_000 + 2440587.5;
}

function jdToDate(jd: number): Date {
  return new Date((jd - 2440587.5) * 86400_000);
}

// Meeus Chapter 27 Table 27.C periodic terms [A, B_deg, C_deg]
const MEEUS_SEASON_TERMS: readonly (readonly [number, number, number])[] = [
  [485, 324.96, 1934.136],
  [203, 337.23, 32964.467],
  [199, 342.08, 20.186],
  [182, 27.85, 445267.112],
  [156, 73.14, 45036.886],
  [136, 171.52, 22518.443],
  [77, 222.54, 65928.934],
  [74, 296.72, 3034.906],
  [70, 243.58, 9037.513],
  [58, 119.81, 33718.147],
  [52, 297.17, 150.678],
  [50, 21.02, 2281.226],
  [45, 247.54, 29929.562],
  [44, 325.15, 31555.956],
  [29, 60.93, 4443.417],
  [18, 155.12, 67555.328],
  [17, 288.79, 4562.452],
  [16, 198.04, 62894.029],
  [14, 199.76, 31436.921],
  [12, 95.39, 14577.848],
  [12, 287.11, 31931.756],
  [12, 320.81, 34777.259],
  [9, 227.73, 1222.114],
  [8, 15.45, 16859.074],
];

/** Compute exact Julian Ephemeris Day for solstice/equinox in `year` (Meeus Ch. 27). */
function meeusSeasonJD(season: 0 | 1 | 2 | 3, year: number): number {
  const Y = (year - 2000) / 1000;
  let jde0: number;
  if (season === 0) {
    jde0 = 2451623.80984 + 365242.37404 * Y + 0.05169 * Y * Y - 0.00411 * Y ** 3 - 0.00057 * Y ** 4;
  } else if (season === 1) {
    jde0 = 2451716.56767 + 365241.62603 * Y + 0.00325 * Y * Y + 0.00888 * Y ** 3 - 0.0003 * Y ** 4;
  } else if (season === 2) {
    jde0 = 2451810.21715 + 365242.01767 * Y - 0.11575 * Y * Y + 0.00337 * Y ** 3 + 0.00078 * Y ** 4;
  } else {
    jde0 = 2451900.05952 + 365242.74049 * Y - 0.06223 * Y * Y - 0.00823 * Y ** 3 + 0.00032 * Y ** 4;
  }
  const T = (jde0 - 2451545.0) / 36525.0;
  const W = (35999.373 * T - 2.47) * DEG2RAD;
  const dLambda = 1 + 0.0334 * Math.cos(W) + 0.0007 * Math.cos(2 * W);
  let S = 0;
  for (const [A, B, C] of MEEUS_SEASON_TERMS) {
    S += A * Math.cos((B + C * T) * DEG2RAD);
  }
  return jde0 + (0.00001 * S) / dLambda;
}

/** Compute exact Julian Day for lunar phase at lunation index `k` (Meeus Ch. 49). */
function meeusLunarPhaseJD(k: number, phaseIndex: 0 | 1 | 2 | 3): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const T4 = T3 * T;
  let jde =
    2451550.09766 + 29.530588861 * k + 0.00015437 * T2 - 0.00000015 * T3 + 0.00000000073 * T4;

  const E = 1 - 0.002516 * T - 0.0000074 * T2;
  const M = (2.5534 + 29.1053567 * k - 0.0000014 * T2 - 0.00000011 * T3) * DEG2RAD;
  const Mp =
    (201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4) * DEG2RAD;
  const F =
    (160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4) * DEG2RAD;
  const Om = (124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3) * DEG2RAD;

  if (phaseIndex === 0) {
    // New Moon
    jde +=
      -0.4072 * Math.sin(Mp) +
      0.17241 * E * Math.sin(M) +
      0.01608 * Math.sin(2 * Mp) +
      0.01039 * Math.sin(2 * F) +
      0.00739 * E * Math.sin(Mp - M) -
      0.00514 * E * Math.sin(Mp + M) +
      0.00208 * E * E * Math.sin(2 * M) -
      0.00111 * Math.sin(Mp - 2 * F) -
      0.00057 * Math.sin(Mp + 2 * F) +
      0.00056 * E * Math.sin(2 * Mp + M) -
      0.00042 * Math.sin(3 * Mp) +
      0.00042 * E * Math.sin(M + 2 * F) +
      0.00038 * E * Math.sin(M - 2 * F) -
      0.00024 * E * Math.sin(2 * Mp - M) -
      0.00017 * Math.sin(Om);
  } else if (phaseIndex === 2) {
    // Full Moon
    jde +=
      -0.40614 * Math.sin(Mp) +
      0.17302 * E * Math.sin(M) +
      0.01614 * Math.sin(2 * Mp) +
      0.01043 * Math.sin(2 * F) +
      0.00734 * E * Math.sin(Mp - M) -
      0.00515 * E * Math.sin(Mp + M) +
      0.00209 * E * E * Math.sin(2 * M) -
      0.00111 * Math.sin(Mp - 2 * F) -
      0.00057 * Math.sin(Mp + 2 * F) +
      0.00056 * E * Math.sin(2 * Mp + M) -
      0.00042 * Math.sin(3 * Mp) +
      0.00042 * E * Math.sin(M + 2 * F) +
      0.00038 * E * Math.sin(M - 2 * F) -
      0.00024 * E * Math.sin(2 * Mp - M) -
      0.00017 * Math.sin(Om);
  } else {
    // First Quarter (1) or Last Quarter (3)
    const sign = phaseIndex === 1 ? 1 : -1;
    const W =
      0.00306 -
      0.00038 * E * Math.cos(M) +
      0.00026 * Math.cos(Mp) -
      0.00002 * Math.cos(Mp - M) +
      0.00002 * Math.cos(Mp + M) +
      0.00002 * Math.cos(2 * F);
    jde +=
      -0.62801 * Math.sin(Mp) +
      0.17172 * E * Math.sin(M) -
      0.01183 * E * Math.sin(Mp + M) +
      0.00862 * Math.sin(2 * Mp) +
      0.00804 * Math.sin(2 * F) +
      0.00454 * E * Math.sin(Mp - M) +
      0.00204 * E * E * Math.sin(2 * M) -
      0.0018 * Math.sin(Mp - 2 * F) -
      0.0007 * Math.sin(Mp + 2 * F) -
      0.0004 * Math.sin(3 * Mp) -
      0.00034 * E * Math.sin(2 * Mp - M) +
      0.00032 * E * Math.sin(M + 2 * F) +
      0.00032 * E * Math.sin(M - 2 * F) +
      sign * W;
  }
  return jde;
}

/** NOAA solar transit / sunrise / sunset Julian Day on UTC calendar day `dayMidnightJD`. */
function solarDailyEventJD(
  kind: 'Sunrise' | 'Sunset' | 'SolarNoon',
  dayMidnightJD: number,
  latDeg: number,
  lonDeg: number
): number {
  // Evaluate at local approximate noon
  const noonApproxJD = dayMidnightJD + 0.5 - lonDeg / 360;
  const T = (noonApproxJD - 2451545.0) / 36525.0;
  const L0 = (280.46646 + T * (36000.76983 + 0.0003032 * T)) % 360;
  const M = (357.52911 + T * (35999.05029 - 0.0001537 * T)) * DEG2RAD;
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C =
    (1.914602 - T * (0.004817 + 0.000014 * T)) * Math.sin(M) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * M) +
    0.000289 * Math.sin(3 * M);
  const trueLong = (L0 + C) * DEG2RAD;
  const eps = (23.439291 - 0.0130042 * T) * DEG2RAD;
  const decl = Math.asin(Math.sin(eps) * Math.sin(trueLong));
  const y = Math.tan(eps / 2) ** 2;
  const L0rad = L0 * DEG2RAD;
  const eqTimeMin =
    4 *
    RAD2DEG *
    (y * Math.sin(2 * L0rad) -
      2 * e * Math.sin(M) +
      4 * e * y * Math.sin(M) * Math.cos(2 * L0rad) -
      0.5 * y * y * Math.sin(4 * L0rad) -
      1.25 * e * e * Math.sin(2 * M));

  const solarNoonMin = 720 - 4 * lonDeg - eqTimeMin;
  if (kind === 'SolarNoon') {
    return dayMidnightJD + solarNoonMin / 1440;
  }
  const latRad = latDeg * DEG2RAD;
  const cosH0 =
    (Math.sin(-0.8333 * DEG2RAD) - Math.sin(latRad) * Math.sin(decl)) /
    (Math.cos(latRad) * Math.cos(decl));
  if (cosH0 < -1 || cosH0 > 1) {
    throw new RangeError(
      `FindAstroEvent: ${kind} does not occur at latitude ${latDeg} on this date`
    );
  }
  const haDeg = Math.acos(cosH0) * RAD2DEG;
  const eventMin = kind === 'Sunrise' ? solarNoonMin - 4 * haDeg : solarNoonMin + 4 * haDeg;
  return dayMidnightJD + eventMin / 1440;
}

/**
 * Compute precise UTC dates and Julian Days for astronomical events (solstices, equinoxes,
 * lunar phases, Earth perihelion/aphelion, sunrise/sunset/solar noon) via Jean Meeus'
 * *Astronomical Algorithms*.
 */
export function FindAstroEvent(
  eventType: AstroEventType,
  startDate: Date | string | number,
  opts?: FindAstroEventOptions
): AstroEventResult | readonly AstroEventResult[] {
  const startMs =
    typeof startDate === 'number' &&
    Number.isInteger(startDate) &&
    startDate >= 1000 &&
    startDate <= 3000
      ? Date.UTC(startDate, 0, 1)
      : parseTimestamp(startDate, 'FindAstroEvent');
  const startJD = dateToJD(startMs);
  const direction = opts?.direction ?? 'next';
  const stepDir = direction === 'previous' ? -1 : 1;
  const hasEndDate = opts?.endDate !== undefined;
  const endJD = hasEndDate
    ? dateToJD(parseTimestamp(opts.endDate!, 'FindAstroEvent'))
    : Number.POSITIVE_INFINITY;
  const count =
    opts?.count !== undefined ? assertPositiveInteger(opts.count, 'count', 'FindAstroEvent') : 1;
  const returnArray = hasEndDate || (opts?.count !== undefined && opts.count > 1);

  const makeEntry = (jd: number): AstroEventResult => {
    const d = jdToDate(jd);
    return Object.freeze({
      event: eventType,
      date: d,
      timestamp: d.getTime(),
      julianDay: jd,
    });
  };

  const results: AstroEventResult[] = [];
  const startYear = new Date(startMs).getUTCFullYear();

  const seasonMap: Partial<Record<AstroEventType, 0 | 1 | 2 | 3>> = {
    VernalEquinox: 0,
    MarchEquinox: 0,
    SummerSolstice: 1,
    JuneSolstice: 1,
    AutumnalEquinox: 2,
    SeptemberEquinox: 2,
    WinterSolstice: 3,
    DecemberSolstice: 3,
  };

  const lunarMap: Partial<Record<AstroEventType, 0 | 1 | 2 | 3>> = {
    NewMoon: 0,
    FirstQuarter: 1,
    FullMoon: 2,
    LastQuarter: 3,
    ThirdQuarter: 3,
  };

  if (eventType in seasonMap) {
    const season = seasonMap[eventType]!;
    let yr = startYear - stepDir;
    for (let guard = 0; guard < 10_000; guard++) {
      const jd = meeusSeasonJD(season, yr);
      const valid = stepDir > 0 ? jd >= startJD - 1e-6 : jd <= startJD + 1e-6;
      if (valid) {
        if (hasEndDate && jd > endJD + 1e-6) break;
        results.push(makeEntry(jd));
        if (!hasEndDate && results.length >= count) break;
      }
      yr += stepDir;
    }
  } else if (eventType in lunarMap) {
    const phaseIdx = lunarMap[eventType]!;
    const phaseFrac = phaseIdx * 0.25;
    const yearFrac = startYear + (startJD - dateToJD(Date.UTC(startYear, 0, 1))) / 365.25;
    let kInt = Math.floor((yearFrac - 2000) * 12.3685) - 2 * stepDir;
    for (let guard = 0; guard < 50_000; guard++) {
      const jd = meeusLunarPhaseJD(kInt + phaseFrac, phaseIdx);
      const valid = stepDir > 0 ? jd >= startJD - 1e-6 : jd <= startJD + 1e-6;
      if (valid) {
        if (hasEndDate && jd > endJD + 1e-6) break;
        results.push(makeEntry(jd));
        if (!hasEndDate && results.length >= count) break;
      }
      kInt += stepDir;
    }
  } else if (eventType === 'Perihelion' || eventType === 'Aphelion') {
    const offset = eventType === 'Aphelion' ? 0.5 : 0;
    let kInt = Math.round(0.99997 * (startYear - 2000.01)) - stepDir;
    for (let guard = 0; guard < 10_000; guard++) {
      const k = kInt + offset;
      const jd = 2451547.507 + 365.2596358 * k + 0.0000000156 * k * k;
      const valid = stepDir > 0 ? jd >= startJD - 1e-6 : jd <= startJD + 1e-6;
      if (valid) {
        if (hasEndDate && jd > endJD + 1e-6) break;
        results.push(makeEntry(jd));
        if (!hasEndDate && results.length >= count) break;
      }
      kInt += stepDir;
    }
  } else if (eventType === 'Sunrise' || eventType === 'Sunset' || eventType === 'SolarNoon') {
    const lat = requireStochasticFinite(opts?.latitude ?? 0, 'latitude', 'FindAstroEvent');
    const lon = requireStochasticFinite(opts?.longitude ?? 0, 'longitude', 'FindAstroEvent');
    if (lat < -90 || lat > 90)
      throw new RangeError('FindAstroEvent: latitude must be in [-90, 90]');
    if (lon < -180 || lon > 180)
      throw new RangeError('FindAstroEvent: longitude must be in [-180, 180]');
    let dayJD = Math.floor(startJD - 0.5) + 0.5 - stepDir;
    for (let guard = 0; guard < 20_000; guard++) {
      const jd = solarDailyEventJD(eventType, dayJD, lat, lon);
      const valid = stepDir > 0 ? jd >= startJD - 1e-6 : jd <= startJD + 1e-6;
      if (valid) {
        if (hasEndDate && jd > endJD + 1e-6) break;
        results.push(makeEntry(jd));
        if (!hasEndDate && results.length >= count) break;
      }
      dayJD += stepDir;
    }
  } else {
    throw new RangeError(`FindAstroEvent: unsupported astronomical event '${String(eventType)}'`);
  }

  return returnArray ? Object.freeze(results) : results[0];
}
