/** Percentiles and quantiles along an axis, in the layout of NumPy (`#1609`). */
import { quantile, type QuantileOptions } from '@danielsimonjr/mathts-statistics';
import {
  axisData,
  axisSlices,
  axisWeights,
  nestAxisData,
  resolveAxes,
  type AxisData,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  assertFlatRealNumbers,
  assertOptionalBoolean,
  type ArrayOpsInput,
  type NestedValues,
} from '../array-ops/helpers.js';
import { axisArguments, type AxisArgument } from './arguments.js';

/** Options of {@link percentile}, {@link nanpercentile} and {@link nanquantile}. */
export interface PercentileOptions {
  /** Axis, or axes, to reduce. Negative values count from the last axis. Default: all of them. */
  axis?: AxisArgument;
  /** Estimation method (default `'linear'`). With `weights` only `'inverted_cdf'` is defined. */
  method?: QuantileOptions['method'];
  /** Keep each reduced axis with length 1. */
  keepdims?: boolean;
  /** Non-negative weights with the shape of the data or of the reduced axes. */
  weights?: ArrayOpsInput;
}

/** Quantiles of weighted data: the smallest value whose share of the weights reaches `q`. */
function weightedInverseCdf(
  fn: string,
  xs: readonly number[],
  ws: readonly number[],
  qs: readonly number[]
): number[] {
  const order = xs.map((_, i) => i).sort((i, j) => xs[i] - xs[j]);
  const cdf: number[] = [];
  let total = 0;
  for (const i of order) cdf.push((total += ws[i]));
  if (!(total > 0 && total < Infinity)) {
    throw new RangeError(`${fn}: the weights of a slice must have a finite positive sum`);
  }
  return qs.map((q) => {
    // A leading zero weight never holds the quantile 0.
    const k = cdf.findIndex((c) => c > 0 && c / total >= q);
    return xs[order[k < 0 ? order.length - 1 : k]];
  });
}

function axisQuantiles(
  fn: string,
  a: unknown,
  q: AxisData,
  scale: number,
  opts: PercentileOptions,
  skipNaN: boolean
): number | NestedValues<number> {
  const method = opts.method ?? 'linear';
  if (opts.weights !== undefined && method !== 'inverted_cdf') {
    throw new RangeError(`${fn}: only the method "inverted_cdf" supports weights`);
  }
  const probabilities = assertFlatRealNumbers(fn, q.data).map((p) => {
    if (!(p >= 0 && p <= scale)) throw new RangeError(`${fn}: ${p} is outside [0, ${scale}]`);
    return p / scale;
  });
  const { shape, data } = axisData(fn, a);
  const values = assertFlatRealNumbers(fn, data);
  const axes = resolveAxes(fn, shape.length, opts.axis);
  const keepdims = assertOptionalBoolean(fn, 'keepdims', opts.keepdims, false);
  const weightOf =
    opts.weights === undefined ? undefined : axisWeights(fn, opts.weights, shape, axes);
  const groups = axisSlices(fn, shape, axes, keepdims);

  const rows = groups.slices.map((slice) => {
    const xs: number[] = [];
    const ws: number[] = [];
    let hasNaN = false;
    for (let k = 0; k < slice.length; k++) {
      const x = values[slice[k]];
      if (Number.isNaN(x)) {
        hasNaN = true;
        if (skipNaN) continue;
      }
      xs.push(x);
      if (weightOf === undefined) continue;
      const w = weightOf(slice[k], k);
      if (!(w >= 0)) throw new RangeError(`${fn}: weights must be non-negative`);
      ws.push(w);
    }
    if (xs.length === 0 || (hasNaN && !skipNaN)) return probabilities.map(() => NaN);
    return weightOf === undefined
      ? quantile(xs, probabilities, { method })
      : weightedInverseCdf(fn, xs, ws, probabilities);
  });
  // NumPy puts the axes of `q` in front of the axes of the reduced data.
  const flat = probabilities.flatMap((_, i) => rows.map((row) => row[i]));
  return nestAxisData([...q.shape, ...groups.shape], flat) as number | NestedValues<number>;
}

const KEYS = ['method', 'keepdims', 'weights'];

/**
 * Percentiles of real data (`numpy.percentile`).
 *
 * @param a - Data of any rank.
 * @param q - Percentage in `[0, 100]`, or an array of them.
 * @param axis - Axis, or axes, to reduce, or the options object `{ axis, method, keepdims, weights }`.
 * @returns A number, or nested arrays. The axes of `q` come first, then the axes that remain.
 * A slice that is empty or holds a NaN gives NaN.
 * @throws RangeError for a percentage outside `[0, 100]`, an axis out of range or ragged data.
 * @example percentile([1, 2, 3, 4], 50) // 2.5
 * @example percentile([[1, 2], [3, 4]], [0, 100], 0) // [[1, 2], [3, 4]]
 */
export function percentile(
  a: ArrayOpsInput,
  q: ArrayOpsInput,
  axis?: AxisArgument | PercentileOptions,
  options?: PercentileOptions
): number | NestedValues<number> {
  const opts = axisArguments('percentile', axis, options, KEYS);
  return axisQuantiles('percentile', a, axisData('percentile', q), 100, opts, false);
}

/**
 * {@link percentile} with NaN left out (`numpy.nanpercentile`). A slice that holds only NaN gives NaN.
 *
 * @example nanpercentile([1, NaN, 3], 50) // 2
 */
export function nanpercentile(
  a: ArrayOpsInput,
  q: ArrayOpsInput,
  axis?: AxisArgument | PercentileOptions,
  options?: PercentileOptions
): number | NestedValues<number> {
  const opts = axisArguments('nanpercentile', axis, options, KEYS);
  return axisQuantiles('nanpercentile', a, axisData('nanpercentile', q), 100, opts, true);
}

/**
 * Quantiles with NaN left out (`numpy.nanquantile`): {@link nanpercentile} with probabilities in
 * `[0, 1]`.
 *
 * @example nanquantile([[1, NaN], [3, 5]], 0.5, { axis: 1, keepdims: true }) // [[1], [4]]
 */
export function nanquantile(
  a: ArrayOpsInput,
  q: ArrayOpsInput,
  axis?: AxisArgument | PercentileOptions,
  options?: PercentileOptions
): number | NestedValues<number> {
  const opts = axisArguments('nanquantile', axis, options, KEYS);
  return axisQuantiles('nanquantile', a, axisData('nanquantile', q), 1, opts, true);
}
