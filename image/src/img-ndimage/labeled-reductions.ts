/**
 * Reductions of an N-D array over labelled regions (`scipy.ndimage` measurements).
 *
 * The SciPy names `sum`, `mean`, `median`, `variance`, `standard_deviation`, `minimum`,
 * `maximum` and `histogram` collide with the plain reductions, so the labelled forms have a
 * `labeled` prefix: `labeledSum`, `labeledMean`, `labeledMedian`, `labeledVariance`,
 * `labeledStandardDeviation`, `labeledMinimum`, `labeledMaximum`, `labeledMinimumPosition`,
 * `labeledMaximumPosition`, `labeledExtrema` and `labeledHistogram`.
 *
 * All of them take `(input, labels, index)` with the SciPy rules:
 * - no `labels`: one group with every element;
 * - `labels` without `index`: one group with the elements whose label is `> 0`;
 * - a number `index`: the elements with that label, as one scalar result;
 * - an array `index`: one result per requested label.
 *
 * `labels` broadcasts against `input`. A label with no element gives `0` for a sum and `NaN`
 * for every other reduction (SciPy returns `0`, or raises an error, for a missing extremum).
 *
 * @packageDocumentation
 */

import { sumLabels } from '../img-label/labeling.js';
import {
  type FlatND,
  type NDImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  flattenND,
} from '../img-core/types.js';

/** Minimum, maximum and their positions, as returned by {@link labeledExtrema}. */
export interface LabeledExtrema {
  /** Smallest value. */
  min: number;
  /** Largest value. */
  max: number;
  /** Multi-index of the first smallest value (`NaN` entries for an empty group). */
  minPosition: number[];
  /** Multi-index of the first largest value (`NaN` entries for an empty group). */
  maxPosition: number[];
}

/** Reads `labels` broadcast to the shape of `input`. */
function broadcastLabels(fn: string, labels: NDImage, input: FlatND): Float64Array {
  const lab = flattenND(fn, labels);
  const shift = input.shape.length - lab.shape.length;
  const fits = shift >= 0 && lab.shape.every((s, d) => s === 1 || s === input.shape[d + shift]!);
  if (!fits) {
    throw new RangeError(
      `${fn}: labels shape [${lab.shape}] does not broadcast to input shape [${input.shape}]`
    );
  }
  if (lab.data.length === input.data.length) return lab.data;
  const out = new Float64Array(input.data.length);
  for (let i = 0; i < out.length; i++) {
    let rem = i;
    let j = 0;
    for (let d = 0; d < input.shape.length; d++) {
      const c = Math.floor(rem / input.strides[d]!);
      rem -= c * input.strides[d]!;
      if (d >= shift && lab.shape[d - shift]! !== 1) j += c * lab.strides[d - shift]!;
    }
    out[i] = lab.data[j]!;
  }
  return out;
}

/**
 * Splits `input` into groups of flat element indices and reduces each group.
 * Shared core of every labelled reduction.
 */
function labeledReduce<T>(
  fn: string,
  input: NDImage,
  labels: NDImage | undefined,
  index: number | readonly number[] | undefined,
  reduce: (members: number[], flat: FlatND) => T
): T | T[] {
  const flat = flattenND(fn, input);
  if (labels === undefined) {
    if (index !== undefined) throw new RangeError(`${fn}: index needs labels`);
    return reduce(
      Array.from({ length: flat.data.length }, (_, i) => i),
      flat
    );
  }
  const lab = broadcastLabels(fn, labels, flat);
  if (index === undefined || typeof index === 'number') {
    const members: number[] = [];
    for (let i = 0; i < lab.length; i++) {
      if (index === undefined ? lab[i]! > 0 : lab[i]! === index) members.push(i);
    }
    return reduce(members, flat);
  }
  if (!Array.isArray(index)) {
    throw new TypeError(`${fn}: index must be a number or an array of numbers`);
  }
  const groups = new Map<number, number[]>();
  for (const key of index as readonly unknown[]) {
    if (typeof key !== 'number') throw new TypeError(`${fn}: index must contain numbers`);
    groups.set(key, []);
  }
  for (let i = 0; i < lab.length; i++) groups.get(lab[i]!)?.push(i);
  return index.map((key) => reduce(groups.get(key)!, flat));
}

function groupMean(m: readonly number[], data: Float64Array): number {
  let s = 0;
  for (const i of m) s += data[i]!;
  return s / m.length;
}

function groupVariance(m: readonly number[], data: Float64Array): number {
  const mu = groupMean(m, data);
  let s = 0;
  for (const i of m) s += (data[i]! - mu) * (data[i]! - mu);
  return s / m.length;
}

/** Flat position of the first extreme element, `-1` for an empty group; `NaN` wins. */
function groupExtremum(m: readonly number[], data: Float64Array, isMax: boolean): number {
  let best = -1;
  for (const i of m) {
    const v = data[i]!;
    if (Number.isNaN(v)) return i;
    if (best < 0 || (isMax ? v > data[best]! : v < data[best]!)) best = i;
  }
  return best;
}

function toMultiIndex(i: number, flat: FlatND): number[] {
  let rem = i;
  return flat.strides.map((st) => {
    if (i < 0) return NaN;
    const c = Math.floor(rem / st);
    rem -= c * st;
    return c;
  });
}

/**
 * Sum over labelled regions (`scipy.ndimage.sum`), the same reduction as {@link sumLabels}.
 *
 * @param input - N-D numeric array
 * @param labels - Label array that broadcasts to `input`
 * @param index - One label or an array of labels
 * @returns One sum, or one sum per entry of an `index` array
 * @example
 * labeledSum([1, 2, 3, 4], [1, 1, 2, 2], [1, 2]); // [3, 7]
 */
export function labeledSum(input: NDImage, labels?: NDImage, index?: number): number;
export function labeledSum(input: NDImage, labels: NDImage, index: readonly number[]): number[];
export function labeledSum(
  input: NDImage,
  labels?: NDImage,
  index?: number | readonly number[]
): number | number[] {
  return Array.isArray(index)
    ? sumLabels(input, labels as NDImage, index as readonly number[])
    : sumLabels(input, labels, index as number | undefined);
}

/**
 * Mean over labelled regions (`scipy.ndimage.mean`).
 *
 * @param input - N-D numeric array
 * @param labels - Label array that broadcasts to `input`
 * @param index - One label or an array of labels
 * @returns One mean, or one mean per entry of an `index` array (`NaN` for an absent label)
 */
export function labeledMean(input: NDImage, labels?: NDImage, index?: number): number;
export function labeledMean(input: NDImage, labels: NDImage, index: readonly number[]): number[];
export function labeledMean(
  input: NDImage,
  labels?: NDImage,
  index?: number | readonly number[]
): number | number[] {
  return labeledReduce('labeledMean', input, labels, index, (m, f) => groupMean(m, f.data));
}

/**
 * Median over labelled regions (`scipy.ndimage.median`); an even group averages its two
 * middle values.
 *
 * @param input - N-D numeric array
 * @param labels - Label array that broadcasts to `input`
 * @param index - One label or an array of labels
 * @returns One median, or one median per entry of an `index` array (`NaN` for an absent label)
 */
export function labeledMedian(input: NDImage, labels?: NDImage, index?: number): number;
export function labeledMedian(input: NDImage, labels: NDImage, index: readonly number[]): number[];
export function labeledMedian(
  input: NDImage,
  labels?: NDImage,
  index?: number | readonly number[]
): number | number[] {
  return labeledReduce('labeledMedian', input, labels, index, (m, f) => {
    const v = Float64Array.from(m, (i) => f.data[i]!).sort();
    const n = v.length;
    if (n === 0 || Number.isNaN(v[n - 1]!)) return NaN;
    return (v[(n - 1) >> 1]! + v[n >> 1]!) / 2;
  });
}

/**
 * Population variance (divisor `n`) over labelled regions (`scipy.ndimage.variance`).
 *
 * @param input - N-D numeric array
 * @param labels - Label array that broadcasts to `input`
 * @param index - One label or an array of labels
 * @returns One variance, or one per entry of an `index` array (`NaN` for an absent label)
 */
export function labeledVariance(input: NDImage, labels?: NDImage, index?: number): number;
export function labeledVariance(
  input: NDImage,
  labels: NDImage,
  index: readonly number[]
): number[];
export function labeledVariance(
  input: NDImage,
  labels?: NDImage,
  index?: number | readonly number[]
): number | number[] {
  return labeledReduce('labeledVariance', input, labels, index, (m, f) => groupVariance(m, f.data));
}

/**
 * Population standard deviation (divisor `n`) over labelled regions
 * (`scipy.ndimage.standard_deviation`).
 *
 * @param input - N-D numeric array
 * @param labels - Label array that broadcasts to `input`
 * @param index - One label or an array of labels
 * @returns One value, or one per entry of an `index` array (`NaN` for an absent label)
 */
export function labeledStandardDeviation(input: NDImage, labels?: NDImage, index?: number): number;
export function labeledStandardDeviation(
  input: NDImage,
  labels: NDImage,
  index: readonly number[]
): number[];
export function labeledStandardDeviation(
  input: NDImage,
  labels?: NDImage,
  index?: number | readonly number[]
): number | number[] {
  return labeledReduce('labeledStandardDeviation', input, labels, index, (m, f) =>
    Math.sqrt(groupVariance(m, f.data))
  );
}

/**
 * Minimum over labelled regions (`scipy.ndimage.minimum`).
 *
 * @param input - N-D numeric array
 * @param labels - Label array that broadcasts to `input`
 * @param index - One label or an array of labels
 * @returns One value, or one per entry of an `index` array (`NaN` for an absent label)
 */
export function labeledMinimum(input: NDImage, labels?: NDImage, index?: number): number;
export function labeledMinimum(input: NDImage, labels: NDImage, index: readonly number[]): number[];
export function labeledMinimum(
  input: NDImage,
  labels?: NDImage,
  index?: number | readonly number[]
): number | number[] {
  return labeledReduce(
    'labeledMinimum',
    input,
    labels,
    index,
    (m, f) => f.data[groupExtremum(m, f.data, false)] ?? NaN
  );
}

/**
 * Maximum over labelled regions (`scipy.ndimage.maximum`).
 *
 * @param input - N-D numeric array
 * @param labels - Label array that broadcasts to `input`
 * @param index - One label or an array of labels
 * @returns One value, or one per entry of an `index` array (`NaN` for an absent label)
 */
export function labeledMaximum(input: NDImage, labels?: NDImage, index?: number): number;
export function labeledMaximum(input: NDImage, labels: NDImage, index: readonly number[]): number[];
export function labeledMaximum(
  input: NDImage,
  labels?: NDImage,
  index?: number | readonly number[]
): number | number[] {
  return labeledReduce(
    'labeledMaximum',
    input,
    labels,
    index,
    (m, f) => f.data[groupExtremum(m, f.data, true)] ?? NaN
  );
}

/**
 * Multi-index of the first minimum of each labelled region
 * (`scipy.ndimage.minimum_position`).
 *
 * @param input - N-D numeric array
 * @param labels - Label array that broadcasts to `input`
 * @param index - One label or an array of labels
 * @returns One multi-index, or one per entry of an `index` array (`NaN` entries for an absent label)
 */
export function labeledMinimumPosition(input: NDImage, labels?: NDImage, index?: number): number[];
export function labeledMinimumPosition(
  input: NDImage,
  labels: NDImage,
  index: readonly number[]
): number[][];
export function labeledMinimumPosition(
  input: NDImage,
  labels?: NDImage,
  index?: number | readonly number[]
): number[] | number[][] {
  return labeledReduce('labeledMinimumPosition', input, labels, index, (m, f) =>
    toMultiIndex(groupExtremum(m, f.data, false), f)
  );
}

/**
 * Multi-index of the first maximum of each labelled region
 * (`scipy.ndimage.maximum_position`).
 *
 * @param input - N-D numeric array
 * @param labels - Label array that broadcasts to `input`
 * @param index - One label or an array of labels
 * @returns One multi-index, or one per entry of an `index` array (`NaN` entries for an absent label)
 */
export function labeledMaximumPosition(input: NDImage, labels?: NDImage, index?: number): number[];
export function labeledMaximumPosition(
  input: NDImage,
  labels: NDImage,
  index: readonly number[]
): number[][];
export function labeledMaximumPosition(
  input: NDImage,
  labels?: NDImage,
  index?: number | readonly number[]
): number[] | number[][] {
  return labeledReduce('labeledMaximumPosition', input, labels, index, (m, f) =>
    toMultiIndex(groupExtremum(m, f.data, true), f)
  );
}

/**
 * Minimum, maximum and their positions over labelled regions (`scipy.ndimage.extrema`).
 *
 * @param input - N-D numeric array
 * @param labels - Label array that broadcasts to `input`
 * @param index - One label or an array of labels
 * @returns One {@link LabeledExtrema}, or one per entry of an `index` array
 * @example
 * labeledExtrema([3, 1, 2]); // { min: 1, max: 3, minPosition: [1], maxPosition: [0] }
 */
export function labeledExtrema(input: NDImage, labels?: NDImage, index?: number): LabeledExtrema;
export function labeledExtrema(
  input: NDImage,
  labels: NDImage,
  index: readonly number[]
): LabeledExtrema[];
export function labeledExtrema(
  input: NDImage,
  labels?: NDImage,
  index?: number | readonly number[]
): LabeledExtrema | LabeledExtrema[] {
  return labeledReduce('labeledExtrema', input, labels, index, (m, f) => {
    const lo = groupExtremum(m, f.data, false);
    const hi = groupExtremum(m, f.data, true);
    return {
      min: f.data[lo] ?? NaN,
      max: f.data[hi] ?? NaN,
      minPosition: toMultiIndex(lo, f),
      maxPosition: toMultiIndex(hi, f),
    };
  });
}

/**
 * Histogram over labelled regions (`scipy.ndimage.histogram`).
 *
 * The range `[min, max]` has `bins` equal bins. Each bin is half-open, except that the last
 * one includes `max`. Values outside the range and `NaN` are not counted.
 *
 * @param input - N-D numeric array
 * @param min - Lower end of the range
 * @param max - Upper end of the range (greater than `min`)
 * @param bins - Number of bins
 * @param labels - Label array that broadcasts to `input`
 * @param index - One label or an array of labels
 * @returns Bin counts, or one count array per entry of an `index` array
 */
export function labeledHistogram(
  input: NDImage,
  min: number,
  max: number,
  bins: number,
  labels?: NDImage,
  index?: number
): number[];
export function labeledHistogram(
  input: NDImage,
  min: number,
  max: number,
  bins: number,
  labels: NDImage,
  index: readonly number[]
): number[][];
export function labeledHistogram(
  input: NDImage,
  min: number,
  max: number,
  bins: number,
  labels?: NDImage,
  index?: number | readonly number[]
): number[] | number[][] {
  const fn = 'labeledHistogram';
  const lo = assertImageFiniteNumber(fn, 'min', min);
  const hi = assertImageFiniteNumber(fn, 'max', max);
  const n = assertImagePositiveInt(fn, 'bins', bins);
  if (hi <= lo) throw new RangeError(`${fn}: max must be greater than min`);
  const step = (hi - lo) / n;
  const edge = (k: number): number => (k === n ? hi : lo + k * step);
  return labeledReduce(fn, input, labels, index, (m, f) => {
    const counts = new Array<number>(n).fill(0);
    for (const i of m) {
      const v = f.data[i]!;
      if (!(v >= lo && v <= hi)) continue;
      // The division can miss the bin by one rounding step; the edges decide.
      let k = Math.min(n - 1, Math.floor((v - lo) / step));
      while (k > 0 && v < edge(k)) k--;
      while (k < n - 1 && v >= edge(k + 1)) k++;
      counts[k] = counts[k]! + 1;
    }
    return counts;
  });
}
