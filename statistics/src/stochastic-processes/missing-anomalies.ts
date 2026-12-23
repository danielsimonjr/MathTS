/**
 * Wolfram `TransformMissing` and `TransformAnomalies` (#1692) for lists and series.
 *
 * A missing element is `NaN`, `null`, `undefined` or `''`, as in `ismissing`.
 */

import type { SeededRng } from '@danielsimonjr/mathts-core';
import { _onlyKeys } from '@danielsimonjr/mathts-core/internal';
import { fillmissing, ismissing } from '../descriptive-measures/missing-data.js';
import { medianOfSorted } from '../descriptive-measures/moving-window.js';
import { Quartiles } from '../descriptive-measures/quantile-extra.js';
import { NORMAL_MAD_SCALE } from '../descriptive-measures/reduction-extensions.js';
import {
  assertDistLike,
  assertNonNegativeFinite,
  assertProbability,
  makeRng,
  sampleFromDist,
  type DistLike,
  type SeriesRecord,
} from './helpers.js';
import { readSeriesKnots, rebuildSeries, type TimedSeriesData } from './time-series-transforms.js';

/**
 * Method of {@link TransformMissing}, with the names of Wolfram Language:
 * - `'Mean'`, `'Median'`, `'Mode'` of the other elements (`'Mode'`: the most frequent element,
 *   the first one of a tie)
 * - `['Constant', value]`
 * - `'RandomElement'` (a random element that is not missing) and `['RandomVariate', dist]`
 * - `'NearestElement'`, `'NextElement'`, `'PreviousElement'`
 * - `'Interpolation'` or `['Interpolation', order]` with order 0 (previous element), 1 (linear,
 *   the default) or 3 (cubic spline)
 * - `'Delete'`
 */
export type TransformMissingMethod =
  | 'Mean'
  | 'Median'
  | 'Mode'
  | 'RandomElement'
  | 'NearestElement'
  | 'NextElement'
  | 'PreviousElement'
  | 'Interpolation'
  | 'Delete'
  | readonly ['Constant', unknown]
  | readonly ['RandomVariate', DistLike]
  | readonly ['Interpolation', 0 | 1 | 3];

/** Options of {@link TransformMissing} and {@link TransformAnomalies}. */
export interface TransformSeedOptions {
  /** Seed for `'RandomElement'` and `['RandomVariate', dist]` (Wolfram `RandomSeeding`). */
  readonly seed?: number | string;
}

/** Handling of the anomalies in {@link TransformAnomalies}. */
export type AnomalyTransform =
  | 'Clip'
  | 'Trim'
  | 'Flag'
  | 'Replace'
  | readonly ['Replace', TransformMissingMethod]
  | ((value: number) => number);

/** Name of an anomaly test. */
export type AnomalyTest = 'IQR' | 'ZScore' | 'ModifiedZScore';

/** Detector of the anomalies in {@link TransformAnomalies}. */
export type AnomalyDetector =
  | AnomalyTest
  | readonly [AnomalyTest, number | readonly [number, number]]
  | { readonly scaled: number }
  | ((value: number) => boolean);

/** Elements and times of a list or a series, and the function that builds the result. */
interface Elements<T, R> {
  readonly values: readonly T[];
  readonly times: readonly number[];
  readonly build: (times: readonly number[], values: readonly T[]) => R;
}

function readElements<T>(data: unknown, fn: string): Elements<T, T[] | TimedSeriesData<T>> {
  if (Array.isArray(data) || data instanceof Float64Array) {
    const values = Array.from(data as ArrayLike<T>);
    if (values.some((v) => Array.isArray(v))) {
      throw new TypeError(
        `${fn}: expected a flat list or a series object; apply ${fn} to each column of a matrix`
      );
    }
    return { values, times: values.map((_, i) => i), build: (_, out) => [...out] };
  }
  const knots = readSeriesKnots<T>(data as SeriesRecord<T>, fn);
  return {
    values: knots.values,
    times: knots.timestamps,
    build: (times, out) => rebuildSeries(knots, times, out),
  };
}

function numbersOf(values: readonly unknown[], fn: string, what: string): number[] {
  return values.map((v) => {
    if (typeof v !== 'number') throw new TypeError(`${fn}: ${what} needs numeric elements`);
    return v;
  });
}

function medianOf(values: readonly number[]): number {
  return medianOfSorted([...values].sort((a, b) => a - b));
}

function modeOf<T>(values: readonly T[]): T {
  const counts = new Map<T, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best = values[0];
  let bestCount = 0;
  for (const [v, c] of counts) {
    if (c > bestCount) {
      best = v;
      bestCount = c;
    }
  }
  return best;
}

const ELEMENT_FILL = {
  NearestElement: 'nearest',
  NextElement: 'next',
  PreviousElement: 'previous',
} as const;

/**
 * Replacement for every element where `fill` is true. Only the elements where `source` is true
 * give information. The result holds `undefined` where the method has no element to use.
 */
function replacements(
  fn: string,
  values: readonly unknown[],
  times: readonly number[],
  source: readonly boolean[],
  fill: readonly boolean[],
  method: Exclude<TransformMissingMethod, 'Delete'>,
  rng: SeededRng
): (index: number) => unknown {
  const known = values.filter((_, i) => source[i]);
  const needKnown = (): void => {
    if (known.length === 0 && fill.includes(true)) {
      const name = Array.isArray(method) ? 'Interpolation' : String(method);
      throw new RangeError(`${fn}: '${name}' needs at least one element that is present`);
    }
  };
  if (Array.isArray(method)) {
    const [name, argument] = method as readonly [unknown, unknown];
    if (method.length !== 2) throw new TypeError(`${fn}: a method list must be [name, argument]`);
    switch (name) {
      case 'Constant':
        return () => argument;
      case 'RandomVariate': {
        const dist = assertDistLike(argument, 'dist', fn);
        return () => sampleFromDist(dist, rng);
      }
      case 'Interpolation': {
        const kernel = ({ 0: 'previous', 1: 'linear', 3: 'spline' } as const)[
          argument as 0 | 1 | 3
        ];
        if (typeof argument !== 'number' || kernel === undefined) {
          throw new RangeError(`${fn}: the interpolation order must be 0, 1 or 3`);
        }
        needKnown();
        const xs = numbersOf(known, fn, 'Interpolation');
        let k = 0;
        const filled = fillmissing(
          source.map((ok) => (ok ? xs[k++] : Number.NaN)),
          kernel,
          { samplePoints: times }
        );
        return (i) => filled[i];
      }
      default:
        throw new RangeError(`${fn}: unknown method '${String(name)}'`);
    }
  }
  switch (method) {
    case 'Mean': {
      needKnown();
      const xs = numbersOf(known, fn, 'Mean');
      const mean = xs.reduce((s, v) => s + v, 0) / xs.length;
      return () => mean;
    }
    case 'Median': {
      needKnown();
      const middle = medianOf(numbersOf(known, fn, 'Median'));
      return () => middle;
    }
    case 'Mode': {
      needKnown();
      const mode = modeOf(known);
      return () => mode;
    }
    case 'RandomElement':
      needKnown();
      return () => known[rng.nextInt(known.length)];
    case 'NearestElement':
    case 'NextElement':
    case 'PreviousElement': {
      // The kernel moves the positions, so the elements can have any type.
      const position = fillmissing(
        source.map((ok, i) => (ok ? i : Number.NaN)),
        ELEMENT_FILL[method],
        { samplePoints: times }
      );
      return (i) => (fill[i] && !Number.isNaN(position[i]) ? values[position[i]] : undefined);
    }
    case 'Interpolation':
      return replacements(fn, values, times, source, fill, ['Interpolation', 1], rng);
    default:
      throw new RangeError(`${fn}: unknown method '${String(method)}'`);
  }
}

/** Apply `method` to the elements marked in `fill`; `source` marks the elements that it can use. */
function applyMethod<T, R>(
  fn: string,
  data: Elements<T, R>,
  source: readonly boolean[],
  fill: readonly boolean[],
  method: TransformMissingMethod,
  rng: SeededRng
): R {
  if (method === 'Delete') return keepElements(data, (i) => !fill[i]);
  const at = replacements(fn, data.values, data.times, source, fill, method, rng);
  // An array hole of the element methods keeps the element as it is.
  const out = data.values.map((v, i) => (fill[i] ? ((at(i) ?? v) as T) : v));
  return data.build(data.times, out);
}

function keepElements<T, R>(data: Elements<T, R>, keep: (index: number) => boolean): R {
  return data.build(
    data.times.filter((_, i) => keep(i)),
    data.values.filter((_, i) => keep(i))
  );
}

function readSeed(options: TransformSeedOptions, fn: string): SeededRng {
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError(`${fn}: options must be an object`);
  }
  _onlyKeys(fn, options, ['seed']);
  return makeRng(options.seed);
}

/**
 * Wolfram `TransformMissing[data, method]`: replace or delete the missing elements of a list or
 * of the values of a series.
 *
 * The element and interpolation methods use the times of a series (0, 1, 2, ... for a list).
 * `'NextElement'` leaves a missing element at the end as it is, and `'PreviousElement'` one at
 * the start. `'Interpolation'` extends its first and last segment to the missing elements outside
 * the present ones. `'Delete'` also removes the times of a series.
 *
 * @param data - Flat list, `Float64Array` or series object (a pair list is not a series here)
 * @param method - One of {@link TransformMissingMethod}
 * @param options - `seed` for the random methods
 * @returns An array for a list, a series for a series
 * @throws RangeError when the method is unknown, or needs a present element and there is none
 *
 * @example
 * TransformMissing([1, NaN, 3], 'Interpolation'); // [1, 2, 3]
 * TransformMissing(['a', '', 'b', 'a'], 'Mode'); // ['a', 'a', 'b', 'a']
 */
export function TransformMissing<T>(
  data: readonly T[] | Float64Array,
  method: TransformMissingMethod,
  options?: TransformSeedOptions
): T[];
export function TransformMissing<T>(
  data: SeriesRecord<T>,
  method: TransformMissingMethod,
  options?: TransformSeedOptions
): TimedSeriesData<T>;
export function TransformMissing<T>(
  data: readonly T[] | Float64Array | SeriesRecord<T>,
  method: TransformMissingMethod,
  options: TransformSeedOptions = {}
): T[] | TimedSeriesData<T> {
  const fn = 'TransformMissing';
  const elements = readElements<T>(data, fn);
  const missing = ismissing(elements.values as readonly unknown[]);
  const present = missing.map((m) => !m);
  return applyMethod(fn, elements, present, missing, method, readSeed(options, fn));
}

const DEFAULT_THRESHOLD: Readonly<Record<AnomalyTest, number>> = {
  IQR: 1.5,
  ZScore: 3,
  ModifiedZScore: 3.5,
};

/** Build the predicate of a detector from the finite elements. */
function anomalyTest(finite: readonly number[], detector: AnomalyDetector): (x: number) => boolean {
  const fn = 'TransformAnomalies';
  if (typeof detector === 'function') {
    return (x) => {
      const flag: unknown = detector(x);
      if (typeof flag !== 'boolean') {
        throw new TypeError(`${fn}: the detector function must return a boolean`);
      }
      return flag;
    };
  }
  let name: unknown = detector;
  let threshold: unknown;
  if (Array.isArray(detector)) {
    if (detector.length !== 2) throw new TypeError(`${fn}: a detector list must be [test, t]`);
    [name, threshold] = detector as readonly [unknown, unknown];
  }
  if (typeof name !== 'string' || !Object.hasOwn(DEFAULT_THRESHOLD, name)) {
    throw new RangeError(`${fn}: unknown detector '${String(name)}'`);
  }
  const test = name as AnomalyTest;
  const t = threshold ?? DEFAULT_THRESHOLD[test];
  const [below, above] = (Array.isArray(t) ? t : [t, t]).map((v) =>
    assertNonNegativeFinite(v, 'threshold', fn)
  );
  if (finite.length === 0) return () => false;
  if (test === 'IQR') {
    const [q1, , q3] = Quartiles(finite);
    const iqr = q3 - q1;
    return (x) => x < q1 - below * iqr || x > q3 + above * iqr;
  }
  let center: number;
  let unit: number;
  if (test === 'ZScore') {
    center = finite.reduce((s, v) => s + v, 0) / finite.length;
    const ss = finite.reduce((s, v) => s + (v - center) ** 2, 0);
    unit = finite.length > 1 ? Math.sqrt(ss / (finite.length - 1)) : 0;
  } else {
    center = medianOf(finite);
    unit = medianOf(finite.map((v) => Math.abs(v - center))) / NORMAL_MAD_SCALE;
  }
  return (x) => x < center - below * unit || x > center + above * unit;
}

/** Marks the `floor(f n)` smallest and the `floor(f n)` largest elements. */
function scaledMask(values: readonly number[], usable: readonly boolean[], f: number): boolean[] {
  const order = values.map((_, i) => i).filter((i) => usable[i]);
  order.sort((a, b) => values[a] - values[b] || a - b);
  const count = Math.floor(f * order.length + 1e-12);
  const mask = values.map(() => false);
  for (let k = 0; k < count; k++) {
    mask[order[k]] = true;
    mask[order[order.length - 1 - k]] = true;
  }
  return mask;
}

/**
 * Wolfram `TransformAnomalies[data, tspec, dspec]`: find the anomalies of a numeric list or
 * series and clip, remove, flag or replace them.
 *
 * Transforms:
 * - `'Clip'`: the closest element that is not an anomaly
 * - `'Trim'`: remove the anomalies (and their times)
 * - `'Flag'`: mark them as missing (`NaN`)
 * - `'Replace'`, `['Replace', method]`: a method of {@link TransformMissing} on the other
 *   elements (default `'Interpolation'`)
 * - a function: `f(value)` for each anomaly
 *
 * Detectors:
 * - `'IQR'`: outside `[Q1 - t IQR, Q3 + t IQR]` with the Wolfram quartiles
 * - `'ZScore'`: more than `t` sample standard deviations from the mean
 * - `'ModifiedZScore'`: `0.6745 |x - median| / MAD > t`
 * - `[test, t]` and `[test, [tLow, tHigh]]`: with a threshold, or one threshold for each side
 * - `{ scaled: f }`: the `floor(f n)` smallest and the `floor(f n)` largest elements
 * - a function: `true` for an anomaly
 *
 * The Wolfram documentation that we could read does not name the default detector and thresholds.
 * The defaults here are `'ModifiedZScore'`, and t = 1.5 for `'IQR'` (Tukey), 3 for `'ZScore'` and
 * 3.5 for `'ModifiedZScore'` (Iglewicz and Hoaglin). An infinite element is always an anomaly,
 * and the statistics are those of the finite elements. A missing element (`NaN`) stays as it is.
 *
 * @param data - Flat list of numbers, `Float64Array` or numeric series object
 * @param transform - One of {@link AnomalyTransform}
 * @param detector - One of {@link AnomalyDetector}
 * @param options - `seed` for the random replacement methods
 * @returns An array for a list, a series for a series
 *
 * @example
 * TransformAnomalies([1, 2, 3, 2, 50], 'Clip'); // [1, 2, 3, 2, 3]
 * TransformAnomalies([1, 2, 3, 2, 50], 'Trim', ['IQR', 1.5]); // [1, 2, 3, 2]
 */
export function TransformAnomalies(
  data: readonly number[] | Float64Array,
  transform: AnomalyTransform,
  detector?: AnomalyDetector,
  options?: TransformSeedOptions
): number[];
export function TransformAnomalies(
  data: SeriesRecord<number>,
  transform: AnomalyTransform,
  detector?: AnomalyDetector,
  options?: TransformSeedOptions
): TimedSeriesData<number>;
export function TransformAnomalies(
  data: readonly number[] | Float64Array | SeriesRecord<number>,
  transform: AnomalyTransform,
  detector: AnomalyDetector = 'ModifiedZScore',
  options: TransformSeedOptions = {}
): number[] | TimedSeriesData<number> {
  const fn = 'TransformAnomalies';
  const rng = readSeed(options, fn);
  const elements = readElements<number>(data, fn);
  const values = elements.values;
  numbersOf(values, fn, 'the detection');
  const present = values.map((v) => !Number.isNaN(v));

  let anomaly: boolean[];
  if (typeof detector === 'object' && detector !== null && !Array.isArray(detector)) {
    _onlyKeys(fn, detector, ['scaled']);
    const { scaled } = detector as { readonly scaled: number };
    anomaly = scaledMask(values, present, assertProbability(scaled, 'scaled', fn));
  } else {
    const isAnomaly = anomalyTest(values.filter(Number.isFinite), detector);
    anomaly = values.map((v, i) => present[i] && (isAnomaly(v) || !Number.isFinite(v)));
  }
  const valid = present.map((p, i) => p && !anomaly[i]);

  if (typeof transform === 'function') {
    return elements.build(
      elements.times,
      values.map((v, i) => (anomaly[i] ? transform(v) : v))
    );
  }
  switch (transform) {
    case 'Trim':
      return keepElements(elements, (i) => !anomaly[i]);
    case 'Flag':
      return elements.build(
        elements.times,
        values.map((v, i) => (anomaly[i] ? Number.NaN : v))
      );
    case 'Clip': {
      const sorted = values.filter((_, i) => valid[i]).sort((a, b) => a - b);
      if (sorted.length === 0 && anomaly.includes(true)) {
        throw new RangeError(`${fn}: 'Clip' needs at least one element that is not an anomaly`);
      }
      return elements.build(
        elements.times,
        values.map((v, i) => (anomaly[i] ? closest(sorted, v) : v))
      );
    }
    case 'Replace':
      return replaceAnomalies('Interpolation');
    default:
      if (Array.isArray(transform) && transform.length === 2 && transform[0] === 'Replace') {
        return replaceAnomalies(transform[1] as TransformMissingMethod);
      }
      throw new RangeError(`${fn}: unknown transform '${String(transform)}'`);
  }

  function replaceAnomalies(method: TransformMissingMethod): number[] | TimedSeriesData<number> {
    return applyMethod(fn, elements, valid, anomaly, method, rng);
  }
}

/** The element of an ascending list that is closest to `x` (the lower one of a tie). */
function closest(sorted: readonly number[], x: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] < x) lo = mid + 1;
    else hi = mid;
  }
  if (lo === 0) return sorted[0];
  if (lo === sorted.length) return sorted[lo - 1];
  return x - sorted[lo - 1] <= sorted[lo] - x ? sorted[lo - 1] : sorted[lo];
}
