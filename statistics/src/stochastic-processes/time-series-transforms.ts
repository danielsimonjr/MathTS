/**
 * Wolfram operations on time series and event series (#1692): `TimeSeriesQ`, `TimeSeriesMap`,
 * `TimeSeriesMapThread`, `TimeSeriesThread`, `TimeSeriesShift`, `TimeSeriesRescale` and
 * `TimeSeriesWindow`.
 *
 * Every function accepts the series forms of {@link SeriesInput} and returns a new frozen series
 * of the same kind. A plain list gets the times 0, 1, 2, ..., as in Wolfram Language; a list of
 * `[time, value]` pairs is an event series. An ensemble (`TemporalData`) is transformed path by
 * path.
 */

import { _onlyKeys } from '@danielsimonjr/mathts-core/internal';
import {
  createFrozenEventSeries,
  createFrozenTimeSeries,
  normalizeSeriesInput,
  parseTimestamp,
  requireStochasticFinite,
  type EventSeriesData,
  type ResamplingMethodSpec,
  type SeriesInput,
  type TemporalData,
  type TimeObservationWindowSpec,
  type TimeSeriesData,
} from './helpers.js';
import { HolidayCalendar, ResamplingMethod } from './time-series-data.js';

/** A time series or an event series. */
export type TimedSeriesData<V = number> = TimeSeriesData<V> | EventSeriesData<V>;

/** Time bound of {@link TimeSeriesWindow}: a number, a Date or an ISO date string. */
export type TimeBound = number | Date | string;

/** Calendar day class for {@link TimeSeriesWindow}; the times are milliseconds since 1970 (UTC). */
export type WindowDaySpec = 'Weekday' | 'Weekend' | 'BusinessDay';

/** Options of {@link TimeSeriesWindow}. */
export interface TimeSeriesWindowOptions {
  /**
   * Add the window bounds to the result when no sample has that time (Wolfram
   * `IncludeWindowTimes`; default `false`). A pair sets the lower and the upper bound apart. The
   * value at an added time comes from the resampling method; in an event series it is `NaN`.
   */
  readonly includeWindowTimes?: boolean | readonly [boolean, boolean];
  /** Resampling method for the added times (default: the method of the series, else linear). */
  readonly resamplingMethod?: ResamplingMethodSpec;
}

/** Options of {@link TimeSeriesThread}. */
export interface TimeSeriesThreadOptions {
  /** Resampling method for every time series (default: the method of each series, else linear). */
  readonly resamplingMethod?: ResamplingMethodSpec;
}

/** Sorted knots of one path, with its resampling method when the series has one. */
export interface SeriesKnots<V> {
  readonly kind: 'TimeSeries' | 'EventSeries';
  readonly timestamps: readonly number[];
  readonly values: readonly V[];
  readonly resamplingMethod?: ResamplingMethodSpec;
}

const RESAMPLING_BY_NAME: Readonly<Record<string, 'Linear' | 'HoldFromLeft' | 'Nearest'>> = {
  linear: 'Linear',
  hold: 'HoldFromLeft',
  step: 'HoldFromLeft',
  nearest: 'Nearest',
};

function readResampling(input: unknown): ResamplingMethodSpec | undefined {
  const method = (input as { resamplingMethod?: unknown }).resamplingMethod;
  if (typeof method === 'string' && Object.hasOwn(RESAMPLING_BY_NAME, method)) {
    return ResamplingMethod(RESAMPLING_BY_NAME[method]);
  }
  return typeof method === 'object' && method !== null
    ? (method as ResamplingMethodSpec)
    : undefined;
}

/** Read any accepted series form into sorted knots. */
export function readSeriesKnots<V>(input: SeriesInput<V>, fn: string): SeriesKnots<V> {
  if (isTemporalData(input)) {
    throw new TypeError(`${fn}: an ensemble is not one series; use each element of its paths`);
  }
  const norm = normalizeSeriesInput<V>(input, fn);
  return Array.isArray(input) ? norm : { ...norm, resamplingMethod: readResampling(input) };
}

/** Build the frozen series of the kind of `like`; its resampling method is kept. */
export function rebuildSeries<V>(
  like: SeriesKnots<unknown>,
  timestamps: readonly number[],
  values: readonly V[]
): TimedSeriesData<V> {
  return like.kind === 'EventSeries'
    ? createFrozenEventSeries(timestamps, values)
    : createFrozenTimeSeries(timestamps, values, like.resamplingMethod);
}

function isTemporalData<V>(input: SeriesInput<V>): input is TemporalData<V> {
  return (
    typeof input === 'object' &&
    input !== null &&
    !Array.isArray(input) &&
    (input as { kind?: unknown }).kind === 'TemporalData' &&
    Array.isArray((input as { paths?: unknown }).paths)
  );
}

/** Apply `f` to one series, or to every path of an ensemble. */
function transformPaths<V, W>(
  input: SeriesInput<V>,
  fn: string,
  f: (knots: SeriesKnots<V>) => TimedSeriesData<W>
): TimedSeriesData<W> | TemporalData<W> {
  if (!isTemporalData(input)) return f(readSeriesKnots(input, fn));
  if (input.paths.length === 0) throw new RangeError(`${fn}: the ensemble has no path`);
  const paths = input.paths.map((path) => f(readSeriesKnots<V>(path, fn)));
  const { timestamps, values, path } = paths[0];
  return Object.freeze({
    kind: 'TemporalData',
    timestamps,
    values,
    path,
    paths: Object.freeze(paths),
    pathCount: paths.length,
    processKind: input.processKind,
  });
}

function assertFunction(f: unknown, fn: string): void {
  if (typeof f !== 'function') throw new TypeError(`${fn}: f must be a function`);
}

/**
 * Wolfram `TimeSeriesQ`: `true` when `x` is a valid time series object with finite,
 * non-decreasing times and one value per time. Event series, ensembles, plain arrays and all
 * other values give `false`. The function never throws.
 *
 * @param x - Any value
 * @returns Whether `x` is a time series
 */
export function TimeSeriesQ(x: unknown): x is TimeSeriesData<unknown> {
  if (typeof x !== 'object' || x === null) return false;
  const rec = x as { kind?: unknown; timestamps?: unknown; values?: unknown };
  if (rec.kind !== 'TimeSeries' || !Array.isArray(rec.values)) return false;
  const times: unknown = rec.timestamps;
  if (!Array.isArray(times) || times.length !== rec.values.length) return false;
  return times.every(
    (t: unknown, i) =>
      typeof t === 'number' && Number.isFinite(t) && (i === 0 || t >= (times[i - 1] as number))
  );
}

/**
 * Wolfram `TimeSeriesMap[f, tseries]`: apply `f` to every value; the times do not change.
 *
 * @param f - Function of one value
 * @param series - Time series, event series, pair list, value list or ensemble
 * @returns A series of the same kind with the values `f(x)`
 * @throws TypeError when `f` is not a function or `series` is not a series
 *
 * @example
 * TimeSeriesMap((x) => x * x, [1, 2, 3]).path; // [[0, 1], [1, 4], [2, 9]]
 */
export function TimeSeriesMap<V, W>(f: (value: V) => W, series: TemporalData<V>): TemporalData<W>;
export function TimeSeriesMap<V, W>(
  f: (value: V) => W,
  series: Exclude<SeriesInput<V>, TemporalData<V>>
): TimedSeriesData<W>;
export function TimeSeriesMap<V, W>(
  f: (value: V) => W,
  series: SeriesInput<V>
): TimedSeriesData<W> | TemporalData<W> {
  assertFunction(f, 'TimeSeriesMap');
  return transformPaths(series, 'TimeSeriesMap', (s) =>
    rebuildSeries(
      s,
      s.timestamps,
      s.values.map((v) => f(v))
    )
  );
}

/**
 * Wolfram `TimeSeriesMapThread[f, tseries]`: apply `f(time, value)` to every sample. With
 * `lists` (one or more lists of the length of the series) the call is
 * `f(time, value, a_i, b_i, ...)`.
 *
 * @param f - Function of the time, the value and the elements of `lists`
 * @param series - Time series, event series, pair list, value list or ensemble
 * @param lists - Lists of additional arguments, each with one element per sample
 * @returns A series of the same kind and times
 * @throws RangeError when a list does not have the length of the series
 *
 * @example
 * TimeSeriesMapThread((t, x) => t * x, [[1, 10], [2, 20]]).values; // [10, 40]
 */
export function TimeSeriesMapThread<V, W, A = unknown>(
  f: (time: number, value: V, ...extra: A[]) => W,
  series: TemporalData<V>,
  lists?: readonly (readonly A[])[]
): TemporalData<W>;
export function TimeSeriesMapThread<V, W, A = unknown>(
  f: (time: number, value: V, ...extra: A[]) => W,
  series: Exclude<SeriesInput<V>, TemporalData<V>>,
  lists?: readonly (readonly A[])[]
): TimedSeriesData<W>;
export function TimeSeriesMapThread<V, W, A = unknown>(
  f: (time: number, value: V, ...extra: A[]) => W,
  series: SeriesInput<V>,
  lists: readonly (readonly A[])[] = []
): TimedSeriesData<W> | TemporalData<W> {
  const fn = 'TimeSeriesMapThread';
  assertFunction(f, fn);
  if (!Array.isArray(lists) || !lists.every((list) => Array.isArray(list))) {
    throw new TypeError(`${fn}: lists must be an array of arrays`);
  }
  return transformPaths(series, fn, (s) => {
    lists.forEach((list, k) => {
      if (list.length !== s.values.length) {
        throw new RangeError(
          `${fn}: lists[${k}] has ${list.length} elements, the series has ${s.values.length}`
        );
      }
    });
    return rebuildSeries(
      s,
      s.timestamps,
      s.values.map((v, i) => f(s.timestamps[i], v, ...lists.map((list) => list[i])))
    );
  });
}

function hasNumbers(s: SeriesKnots<unknown>): s is SeriesKnots<number> {
  return s.values.every((v) => typeof v === 'number');
}

/** Value of one series at `t`; an event series has a value only at its events. */
function sampleAt(
  s: SeriesKnots<number>,
  t: number,
  method: ResamplingMethodSpec | undefined
): number {
  if (s.kind === 'EventSeries') {
    const i = s.timestamps.indexOf(t);
    return i < 0 ? Number.NaN : s.values[i];
  }
  return (method ?? s.resamplingMethod ?? ResamplingMethod('Linear')).evaluate(
    s.timestamps,
    s.values,
    t
  );
}

/**
 * Wolfram `TimeSeriesThread[f, {ts1, ts2, ...}]`: combine several series into one. The times of
 * the result are the union of the times of all series, and its value at `t` is
 * `f([ts1(t), ts2(t), ...])`.
 *
 * A time series is resampled at the times that it does not have, by default linearly (the first
 * or the last segment is extended outside its range). An event series is not interpolated: its
 * value at another time is `NaN` (Wolfram `Missing`). The result is an event series when every
 * input is one, else a time series.
 *
 * @param f - Function of the list of values at one time
 * @param seriesList - One or more numeric series
 * @param options - `resamplingMethod` for all time series
 * @returns The combined series
 * @throws RangeError when the list is empty, or one series of a non-empty union has no sample
 *
 * @example
 * TimeSeriesThread(([a, b]) => a + b, [[1, 2, 3], [10, 20, 30]]).values; // [11, 22, 33]
 */
export function TimeSeriesThread<W>(
  f: (values: number[]) => W,
  seriesList: readonly SeriesInput<number>[],
  options: TimeSeriesThreadOptions = {}
): TimedSeriesData<W> {
  const fn = 'TimeSeriesThread';
  assertFunction(f, fn);
  if (!Array.isArray(seriesList)) throw new TypeError(`${fn}: expected a list of series`);
  if (seriesList.length === 0) throw new RangeError(`${fn}: the list of series is empty`);
  assertOptions(options, fn, ['resamplingMethod']);
  const all = seriesList.map((series: SeriesInput<number>, k) => {
    const s = readSeriesKnots(series, fn);
    s.values.forEach((v, i) => {
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: value ${i} of series ${k} must be a number`);
      }
    });
    return s;
  });
  const union = [...new Set(all.flatMap((s) => s.timestamps))].sort((a, b) => a - b);
  if (union.length > 0) {
    all.forEach((s, k) => {
      if (s.kind === 'TimeSeries' && s.values.length === 0) {
        throw new RangeError(`${fn}: series ${k} is empty`);
      }
    });
  }
  const values = union.map((t) => f(all.map((s) => sampleAt(s, t, options.resamplingMethod))));
  return all.every((s) => s.kind === 'EventSeries')
    ? createFrozenEventSeries(union, values)
    : createFrozenTimeSeries(union, values);
}

/**
 * Wolfram `TimeSeriesShift[tseries, shift]`: add `shift` to every time. A positive shift moves
 * the series to later times.
 *
 * @param series - Time series, event series, pair list, value list or ensemble
 * @param shift - Shift in the unit of the times (milliseconds for dates)
 * @returns A series of the same kind and values
 *
 * @example
 * TimeSeriesShift([5, 6], 10).timestamps; // [10, 11]
 */
export function TimeSeriesShift<V>(series: TemporalData<V>, shift: number): TemporalData<V>;
export function TimeSeriesShift<V>(
  series: Exclude<SeriesInput<V>, TemporalData<V>>,
  shift: number
): TimedSeriesData<V>;
export function TimeSeriesShift<V>(
  series: SeriesInput<V>,
  shift: number
): TimedSeriesData<V> | TemporalData<V> {
  const delta = requireStochasticFinite(shift, 'shift', 'TimeSeriesShift');
  return transformPaths(series, 'TimeSeriesShift', (s) =>
    rebuildSeries(
      s,
      s.timestamps.map((t) => t + delta),
      s.values
    )
  );
}

function readBounds(range: unknown, fn: string): [number, number] {
  if (!Array.isArray(range) || range.length !== 2) {
    throw new TypeError(`${fn}: the time range must be [tmin, tmax]`);
  }
  const lo = parseTimestamp(range[0] as TimeBound, fn);
  const hi = parseTimestamp(range[1] as TimeBound, fn);
  if (hi < lo) throw new RangeError(`${fn}: tmax (${hi}) must not be below tmin (${lo})`);
  return [lo, hi];
}

/**
 * Wolfram `TimeSeriesRescale[tseries, {tmin, tmax}]`: map the times linearly so that the first
 * one is `tmin` and the last one is `tmax`. The values do not change. A series whose times are
 * all equal goes to `tmin`.
 *
 * @param series - Time series, event series, pair list, value list or ensemble
 * @param range - New first and last time
 * @returns A series of the same kind and values
 * @throws RangeError when `tmax` is below `tmin`
 *
 * @example
 * TimeSeriesRescale([7, 8, 9], [0, 1]).timestamps; // [0, 0.5, 1]
 */
export function TimeSeriesRescale<V>(
  series: TemporalData<V>,
  range: readonly [TimeBound, TimeBound]
): TemporalData<V>;
export function TimeSeriesRescale<V>(
  series: Exclude<SeriesInput<V>, TemporalData<V>>,
  range: readonly [TimeBound, TimeBound]
): TimedSeriesData<V>;
export function TimeSeriesRescale<V>(
  series: SeriesInput<V>,
  range: readonly [TimeBound, TimeBound]
): TimedSeriesData<V> | TemporalData<V> {
  const [lo, hi] = readBounds(range, 'TimeSeriesRescale');
  return transformPaths(series, 'TimeSeriesRescale', (s) => {
    const n = s.timestamps.length;
    const first = s.timestamps[0];
    const last = s.timestamps[n - 1];
    const times = s.timestamps.map((t) => {
      if (t === first) return lo;
      // The two bounds are exact; the convex form keeps the other times between them.
      if (t === last) return hi;
      const u = (t - first) / (last - first);
      return lo * (1 - u) + hi * u;
    });
    return rebuildSeries(s, times, s.values);
  });
}

function dayPredicate(spec: string): (t: number) => boolean {
  switch (spec) {
    case 'BusinessDay':
      return HolidayCalendar('UnitedStates').isBusinessDay;
    case 'Weekend':
    case 'Weekday': {
      const weekend = spec === 'Weekend';
      return (t) => {
        const day = new Date(t).getUTCDay();
        return (day === 0 || day === 6) === weekend;
      };
    }
    default:
      throw new RangeError(
        `TimeSeriesWindow: unknown day class '${spec}'; expected 'Weekday', 'Weekend' or 'BusinessDay'`
      );
  }
}

/**
 * Wolfram `TimeSeriesWindow[tseries, {tmin, tmax}]`: the samples with a time in the window. Both
 * bounds are inside the window.
 *
 * The window can also be a `TimeObservationWindow`, which has its own open or closed bounds, or a
 * day class for times in milliseconds since 1970 (UTC days): `'Weekday'`, `'Weekend'` or
 * `'BusinessDay'` (a weekday that is not a holiday of `HolidayCalendar('UnitedStates')`).
 *
 * @param series - Time series, event series, pair list, value list or ensemble
 * @param window - `[tmin, tmax]`, a `TimeObservationWindow` or a day class
 * @param options - `includeWindowTimes` and `resamplingMethod`
 * @returns A series of the same kind
 * @throws TypeError when `includeWindowTimes` is used with a day class
 *
 * @example
 * TimeSeriesWindow([10, 11, 12, 13], [1, 2]).values; // [11, 12]
 * TimeSeriesWindow([10, 20], [0.5, 1], { includeWindowTimes: true }).path; // [[0.5, 15], [1, 20]]
 */
export function TimeSeriesWindow<V>(
  series: TemporalData<V>,
  window: readonly [TimeBound, TimeBound] | TimeObservationWindowSpec | WindowDaySpec,
  options?: TimeSeriesWindowOptions
): TemporalData<V>;
export function TimeSeriesWindow<V>(
  series: Exclude<SeriesInput<V>, TemporalData<V>>,
  window: readonly [TimeBound, TimeBound] | TimeObservationWindowSpec | WindowDaySpec,
  options?: TimeSeriesWindowOptions
): TimedSeriesData<V>;
export function TimeSeriesWindow<V>(
  series: SeriesInput<V>,
  window: readonly [TimeBound, TimeBound] | TimeObservationWindowSpec | WindowDaySpec,
  options: TimeSeriesWindowOptions = {}
): TimedSeriesData<V> | TemporalData<V> {
  const fn = 'TimeSeriesWindow';
  assertOptions(options, fn, ['includeWindowTimes', 'resamplingMethod']);
  const include = options.includeWindowTimes ?? false;
  const [addLo, addHi]: readonly [unknown, unknown] = Array.isArray(include)
    ? [include[0], include[1]]
    : [include, include];
  if (typeof addLo !== 'boolean' || typeof addHi !== 'boolean') {
    throw new TypeError(`${fn}: includeWindowTimes must be a boolean or a pair of booleans`);
  }

  let inside: (t: number) => boolean;
  let bounds: [number, number] | undefined;
  if (typeof window === 'string') {
    if (addLo || addHi) {
      throw new TypeError(`${fn}: includeWindowTimes needs a [tmin, tmax] window`);
    }
    inside = dayPredicate(window);
  } else if (
    typeof window === 'object' &&
    window !== null &&
    'kind' in window &&
    window.kind === 'TimeObservationWindow'
  ) {
    inside = window.contains;
    bounds = [window.start, window.end];
  } else {
    const [lo, hi] = readBounds(window, fn);
    bounds = [lo, hi];
    inside = (t) => t >= lo && t <= hi;
  }

  return transformPaths(series, fn, (s) => {
    const kept: [number, V][] = [];
    s.timestamps.forEach((t, i) => {
      if (inside(t)) kept.push([t, s.values[i]]);
    });
    const addBound = (t: number): void => {
      if (s.timestamps.length === 0 || kept.some(([time]) => time === t)) return;
      let value: unknown;
      if (s.kind === 'EventSeries') {
        const i = s.timestamps.indexOf(t);
        value = i < 0 ? Number.NaN : s.values[i];
      } else if (hasNumbers(s)) {
        value = sampleAt(s, t, options.resamplingMethod);
      } else {
        throw new TypeError(`${fn}: includeWindowTimes needs a series of numbers`);
      }
      kept.push([t, value as V]);
    };
    if (bounds !== undefined) {
      if (addLo) addBound(bounds[0]);
      if (addHi) addBound(bounds[1]);
    }
    return rebuildSeries(
      s,
      kept.map(([t]) => t),
      kept.map(([, v]) => v)
    );
  });
}

function assertOptions(options: unknown, fn: string, keys: readonly string[]): void {
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError(`${fn}: options must be an object`);
  }
  _onlyKeys(fn, options, keys);
  const method = (options as { resamplingMethod?: unknown }).resamplingMethod;
  if (method !== undefined) {
    if (
      typeof method !== 'object' ||
      method === null ||
      (method as { kind?: unknown }).kind !== 'ResamplingMethod'
    ) {
      throw new TypeError(`${fn}: resamplingMethod must come from ResamplingMethod()`);
    }
  }
}
