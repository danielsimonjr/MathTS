/**
 * Dynamic time warping and edit distance on real signals, and the search for a signal in another
 * one: the engine of `dtw`, `edr` and `findsignal`.
 *
 * @packageDocumentation
 */
import { unwrapRealND } from '../fft-axis-core.js';
import {
  checkOptions,
  integerInRange,
  oneOf,
  positiveNumber,
} from '../spectral/spectral-options.js';

/**
 * Distance between two samples (vectors of channels): `'absolute'` is the sum of absolute
 * differences, `'euclidean'` the root of the sum of squares, `'squared'` the sum of squares and
 * `'symmkl'` the symmetric Kullback-Leibler distance `sum (p - q)(log p - log q)`.
 */
export type SampleMetric = 'absolute' | 'euclidean' | 'squared' | 'symmkl';

/** Names of {@link SampleMetric}. */
export const SAMPLE_METRICS = ['absolute', 'euclidean', 'squared', 'symmkl'] as const;

/** Samples of a signal: `at(i, c)` is channel `c` of sample `i`. */
export interface ChannelSignal {
  length: number;
  channels: number;
  /** Row-major `[channel][sample]`. */
  data: Float64Array;
}

/** Read a vector, or a matrix with one channel per row, of finite numbers. */
export function channelSignal(fn: string, x: unknown, label: string): ChannelSignal {
  const { shape, data } = unwrapRealND(fn, x);
  if (shape.length > 2 || data.length === 0) {
    throw new RangeError(`${fn}: ${label} must be a non-empty vector or matrix`);
  }
  if (!data.every(Number.isFinite)) throw new RangeError(`${fn}: ${label} must be finite`);
  const length = shape[shape.length - 1];
  return { length, channels: data.length / length, data };
}

/** Function that measures sample `i` of `a` against sample `j` of `b`. */
export function sampleDistance(
  fn: string,
  a: ChannelSignal,
  b: ChannelSignal,
  metric: SampleMetric
): (i: number, j: number) => number {
  if (a.channels !== b.channels) {
    throw new RangeError(
      `${fn}: the signals must have the same number of channels (${a.channels} and ${b.channels})`
    );
  }
  if (metric === 'symmkl' && !(a.data.every((v) => v > 0) && b.data.every((v) => v > 0))) {
    throw new RangeError(`${fn}: metric 'symmkl' needs positive signals`);
  }
  const { channels } = a;
  const term =
    metric === 'absolute'
      ? (p: number, q: number) => Math.abs(p - q)
      : metric === 'symmkl'
        ? (p: number, q: number) => (p - q) * (Math.log(p) - Math.log(q))
        : (p: number, q: number) => (p - q) * (p - q);
  return (i, j) => {
    let s = 0;
    for (let c = 0; c < channels; c++) {
      s += term(a.data[c * a.length + i], b.data[c * b.length + j]);
    }
    return metric === 'euclidean' ? Math.sqrt(s) : s;
  };
}

/** Rules of an alignment: the cost of a pair and of a step that repeats a sample. */
export interface AlignmentRules {
  /** Cost to pair sample `i` with sample `j`. */
  pair: (i: number, j: number) => number;
  /** Cost of a step in one signal only: that of the pair for DTW, 1 for the edit distance. */
  gap: (i: number, j: number) => number;
  /** Whether the pair may be in the path. */
  allowed: (i: number, j: number) => boolean;
  /**
   * Cost of `i` deleted samples before the first pair: `Infinity` for DTW, whose path starts at
   * the first pair, and `i` for the edit distance.
   */
  border: (i: number) => number;
}

/** Result of an alignment: distance and the 0-based path. */
export interface AlignmentPath {
  distance: number;
  path: [number, number][];
}

/**
 * Least-cost alignment of `n` samples with `m` samples. Ties prefer the diagonal, then the step in
 * the first signal, then the one in the second.
 */
export function alignSequences(n: number, m: number, rules: AlignmentRules): AlignmentPath {
  const width = m + 1;
  const D = new Float64Array((n + 1) * width).fill(Infinity);
  D[0] = 0;
  for (let i = 1; i <= n; i++) D[i * width] = rules.border(i);
  for (let j = 1; j <= m; j++) D[j] = rules.border(j);
  const { pair, gap, allowed } = rules;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (!allowed(i - 1, j - 1)) continue;
      const at = i * width + j;
      D[at] = Math.min(
        D[at - width - 1] + pair(i - 1, j - 1),
        Math.min(D[at - width], D[at - 1]) + gap(i - 1, j - 1)
      );
    }
  }
  const distance = D[n * width + m];
  if (distance === Infinity) return { distance, path: [] };
  const path: [number, number][] = [];
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    path.push([i - 1, j - 1]);
    const at = i * width + j;
    const step = gap(i - 1, j - 1);
    if (D[at] === D[at - width - 1] + pair(i - 1, j - 1)) {
      i--;
      j--;
    } else if (D[at] === D[at - width] + step) {
      i--;
    } else {
      j--;
    }
  }
  // The edit distance can delete leading samples: they pair with the first sample left.
  while (i > 0) path.push([--i, 0]);
  while (j > 0) path.push([0, --j]);
  return { distance, path: path.reverse() };
}

/** Whether `(i, j)` is within `maxsamp` samples of the straight line between the end pairs. */
export function straightLineBand(
  n: number,
  m: number,
  maxsamp: number
): (i: number, j: number) => boolean {
  if (n === 1 || m === 1) return () => true;
  const slope = (m - 1) / (n - 1);
  // Distance along the axis of the longer signal is what the limit counts.
  return (i, j) => {
    const alongSecond = Math.abs(j - i * slope);
    return Math.min(alongSecond, alongSecond / slope) <= maxsamp;
  };
}

/** Options for {@link edr}. */
export interface EdrOptions {
  /** Distance between two samples (default `'euclidean'`). */
  metric?: SampleMetric;
  /** Largest distance in samples of the path from the straight line between its ends. */
  maxsamp?: number;
}

/** Result of {@link edr}. */
export interface EdrResult {
  /** Number of edits that make the signals equal within the tolerance. */
  distance: number;
  /** Warping path into the first signal (0-based). */
  ix: number[];
  /** Warping path into the second signal (0-based). */
  iy: number[];
}

/** Rules of the edit distance on real signals: a pair within the tolerance is free. */
export function editRules(
  distance: (i: number, j: number) => number,
  tolerance: number,
  allowed: (i: number, j: number) => boolean
): AlignmentRules {
  return {
    pair: (i, j) => (distance(i, j) <= tolerance ? 0 : 1),
    gap: () => 1,
    allowed,
    border: (i) => i,
  };
}

/**
 * Edit distance on real signals — MATLAB `edr`: the smallest number of insertions, deletions and
 * substitutions that make the signals equal, where two samples are equal when their distance is at
 * most `tol`.
 *
 * @param x - Real signal, or a matrix with one channel per row
 * @param y - Second signal with the same number of channels
 * @param tol - Tolerance
 * @param opts - {@link EdrOptions}
 * @returns `{ distance, ix, iy }`
 * @example
 * edr([1, 2, 3], [1, 2, 9, 3], 0.1).distance; // 1
 */
export function edr(x: unknown, y: unknown, tol: number, opts?: EdrOptions): EdrResult {
  const fn = 'edr';
  const o = checkOptions(fn, opts, ['metric', 'maxsamp']);
  if (typeof tol !== 'number') throw new TypeError(`${fn}: tol must be a number`);
  if (!(tol >= 0)) throw new RangeError(`${fn}: tol must be at least 0 (got ${tol})`);
  const metric = oneOf(fn, 'metric', o.metric ?? 'euclidean', SAMPLE_METRICS);
  const a = channelSignal(fn, x, 'x');
  const b = channelSignal(fn, y, 'y');
  const distance = sampleDistance(fn, a, b, metric);
  const allowed =
    o.maxsamp === undefined
      ? () => true
      : straightLineBand(a.length, b.length, integerInRange(fn, 'maxsamp', o.maxsamp, 0));
  const result = alignSequences(a.length, b.length, editRules(distance, tol, allowed));
  if (result.path.length === 0) {
    throw new RangeError(`${fn}: no path stays within ${o.maxsamp} samples of the straight line`);
  }
  return {
    distance: result.distance,
    ix: result.path.map((p) => p[0]),
    iy: result.path.map((p) => p[1]),
  };
}

/** Options for {@link findsignal}. */
export interface FindsignalOptions {
  /** Distance between two samples (default `'squared'`). */
  metric?: SampleMetric;
  /**
   * Normalization of the signal and of the data segment before they are compared: `'none'`
   * (default), `'center'` subtracts the local mean, `'power'` divides by the local power (mean of
   * the absolute values), `'zscore'` subtracts the mean and divides by the standard deviation.
   */
  normalization?: 'none' | 'center' | 'power' | 'zscore';
  /** Length of the window of the local mean (default: the length of the signal). */
  normalizationLength?: number;
  /** `'fixed'` (default) keeps the time axis; `'dtw'` and `'edr'` warp it. */
  timeAlignment?: 'fixed' | 'dtw' | 'edr';
  /** Tolerance of the `'edr'` alignment. */
  edrTolerance?: number;
  /** Largest number of segments (default 1, or no limit with `maxDistance`). */
  maxNumSegments?: number;
  /** Largest distance of a segment. */
  maxDistance?: number;
}

/** Segments that {@link findsignal} finds, best match first. */
export interface FindsignalResult {
  /** First sample of each segment (0-based). */
  start: number[];
  /** Last sample of each segment (0-based, included). */
  stop: number[];
  /** Distance of each segment. */
  distance: number[];
}

/** Subtract or divide by the statistics of a moving window that shrinks at the ends. */
function normalize(
  s: ChannelSignal,
  kind: 'none' | 'center' | 'power' | 'zscore',
  length: number
): ChannelSignal {
  if (kind === 'none') return s;
  const out = new Float64Array(s.data.length);
  const back = Math.floor(length / 2);
  const ahead = length - 1 - back;
  for (let c = 0; c < s.channels; c++) {
    const x = s.data.subarray(c * s.length, (c + 1) * s.length);
    for (let i = 0; i < s.length; i++) {
      const from = Math.max(0, i - back);
      const to = Math.min(s.length - 1, i + ahead);
      const m = to - from + 1;
      let sum = 0;
      let magnitude = 0;
      for (let k = from; k <= to; k++) {
        sum += x[k];
        magnitude += Math.abs(x[k]);
      }
      const mean = sum / m;
      if (kind === 'power') {
        out[c * s.length + i] = magnitude === 0 ? 0 : x[i] / (magnitude / m);
        continue;
      }
      let deviation = 1;
      if (kind === 'zscore') {
        let square = 0;
        for (let k = from; k <= to; k++) square += (x[k] - mean) ** 2;
        deviation = Math.sqrt(square / Math.max(1, m - 1)) || 1;
      }
      out[c * s.length + i] = (x[i] - mean) / deviation;
    }
  }
  return { ...s, data: out };
}

/** Best alignment of the whole signal with a segment that ends at each data sample. */
function warpedEnds(
  n: number,
  m: number,
  rules: AlignmentRules
): { cost: Float64Array; start: Int32Array } {
  // Rows are the samples of the signal. Row 0 is free, so a match can start anywhere.
  let cost = new Float64Array(n + 1);
  let start = Int32Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const nextCost = new Float64Array(n + 1).fill(Infinity);
    const nextStart = new Int32Array(n + 1);
    nextCost[0] = rules.border(i);
    for (let j = 1; j <= n; j++) {
      const diagonal = cost[j - 1] + rules.pair(j - 1, i - 1);
      // A repeated data sample is not a new start: row 0 has no step upwards for DTW.
      const up =
        (i === 1 && rules.border(1) === Infinity ? Infinity : cost[j]) + rules.gap(j - 1, i - 1);
      const left = nextCost[j - 1] + rules.gap(j - 1, i - 1);
      const best = Math.min(diagonal, up, left);
      nextCost[j] = best;
      nextStart[j] = best === diagonal ? start[j - 1] : best === up ? start[j] : nextStart[j - 1];
    }
    cost = nextCost;
    start = nextStart;
  }
  return { cost, start };
}

/**
 * Segments of `data` that are most like `signal` — MATLAB `findsignal`. The candidates are the
 * local minima of the distance as the signal moves along the data.
 *
 * @param data - Real signal to search, or a matrix with one channel per row
 * @param signal - Signal to find, with the same number of channels and at most as many samples
 * @param opts - {@link FindsignalOptions}
 * @returns `{ start, stop, distance }`, ordered by distance
 * @example
 * findsignal([0, 0, 1, 2, 1, 0], [1, 2, 1]); // { start: [2], stop: [4], distance: [0] }
 */
export function findsignal(
  data: unknown,
  signal: unknown,
  opts?: FindsignalOptions
): FindsignalResult {
  const fn = 'findsignal';
  const o = checkOptions(fn, opts, [
    'metric',
    'normalization',
    'normalizationLength',
    'timeAlignment',
    'edrTolerance',
    'maxNumSegments',
    'maxDistance',
  ]);
  const alignment = oneOf(fn, 'timeAlignment', o.timeAlignment ?? 'fixed', ['fixed', 'dtw', 'edr']);
  const metric = oneOf(fn, 'metric', o.metric ?? 'squared', SAMPLE_METRICS);
  const kind = oneOf(fn, 'normalization', o.normalization ?? 'none', [
    'none',
    'center',
    'power',
    'zscore',
  ]);
  if (o.normalizationLength !== undefined && kind === 'none') {
    throw new RangeError(`${fn}: normalizationLength needs a normalization`);
  }
  if ((o.edrTolerance !== undefined) !== (alignment === 'edr')) {
    throw new RangeError(`${fn}: edrTolerance and timeAlignment 'edr' belong together`);
  }
  const rawData = channelSignal(fn, data, 'data');
  const rawSignal = channelSignal(fn, signal, 'signal');
  const n = rawData.length;
  const m = rawSignal.length;
  if (m > n) {
    throw new RangeError(`${fn}: the signal (${m} samples) is longer than the data (${n})`);
  }
  const length = integerInRange(fn, 'normalizationLength', o.normalizationLength ?? m, 1);
  const limit =
    o.maxDistance === undefined ? Infinity : positiveNumber(fn, 'maxDistance', o.maxDistance);
  const count =
    o.maxNumSegments === undefined
      ? o.maxDistance === undefined
        ? 1
        : Infinity
      : integerInRange(fn, 'maxNumSegments', o.maxNumSegments, 1);
  const a = normalize(rawData, kind, length);
  const b = normalize(rawSignal, kind, length);
  const distance = sampleDistance(fn, a, b, metric);

  let cost: ArrayLike<number>;
  let startOf: (k: number) => number;
  let stopOf: (k: number) => number;
  if (alignment === 'fixed') {
    cost = Float64Array.from({ length: n - m + 1 }, (_, s) => {
      let sum = 0;
      for (let i = 0; i < m; i++) sum += distance(s + i, i);
      return sum;
    });
    startOf = (k) => k;
    stopOf = (k) => k + m - 1;
  } else {
    const always = (): boolean => true;
    const rules: AlignmentRules =
      alignment === 'dtw'
        ? { pair: distance, gap: distance, allowed: always, border: () => Infinity }
        : editRules(distance, positiveNumber(fn, 'edrTolerance', o.edrTolerance), always);
    const ends = warpedEnds(n, m, rules);
    cost = ends.cost.subarray(1);
    startOf = (k) => ends.start[k + 1];
    stopOf = (k) => k;
  }
  const minima: number[] = [];
  for (let k = 0; k < cost.length; k++) {
    // The first sample of a plateau stands for it.
    let next = k + 1;
    while (next < cost.length && cost[next] === cost[k]) next++;
    const falls = k === 0 || cost[k - 1] > cost[k];
    const rises = next === cost.length || cost[next] > cost[k];
    if (falls && rises && cost[k] <= limit && startOf(k) <= stopOf(k)) minima.push(k);
    k = next - 1;
  }
  minima.sort((p, q) => cost[p] - cost[q] || p - q);
  const chosen = minima.slice(0, count);
  return {
    start: chosen.map(startOf),
    stop: chosen.map(stopOf),
    distance: chosen.map((k) => cost[k]),
  };
}
