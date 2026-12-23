/** Reductions and cumulative functions that leave NaN out, and NumPy 2 cumulatives (`#1609`). */
import {
  max,
  min,
  sum,
  type AxisReductionInput,
  type NanReduceOptions,
} from '@danielsimonjr/mathts-arithmetic/internal';
import { cumprod, cumsum, prod } from '@danielsimonjr/mathts-statistics';
import {
  axisData,
  cumulateWithAxisOptions,
  reduceWithAxisOptions,
  type AxisCumulateOptions,
  type AxisReductionSpec,
} from '@danielsimonjr/mathts-matrix/internal';
import { axisArguments, type AxisArgument } from './arguments.js';

/** Options of {@link nanmax} and {@link nanmin}. */
export type NanExtremumOptions = Pick<
  NanReduceOptions,
  'axis' | 'keepdims' | 'where' | 'initial' | 'out'
>;

/** Options of {@link nansum} and {@link nanprod}. */
export type NanAccumulateOptions = Pick<
  NanReduceOptions,
  'axis' | 'keepdims' | 'where' | 'initial' | 'dtype' | 'out'
>;

/** Options of {@link nancumsum} and {@link nancumprod}. */
export type NanCumulateOptions = Omit<AxisCumulateOptions, 'skipNaN'>;

const EXTREMUM_KEYS = ['keepdims', 'where', 'initial', 'out'];
const ACCUMULATE_KEYS = ['keepdims', 'where', 'initial', 'out', 'dtype'];
const CUMULATE_KEYS = ['dtype', 'includeInitial', 'out'];

function nanReduction(
  fn: string,
  x: unknown,
  axis: AxisArgument | NanAccumulateOptions | undefined,
  options: NanAccumulateOptions | undefined,
  spec: AxisReductionSpec
): unknown {
  const keys = spec.dtype === undefined ? EXTREMUM_KEYS : ACCUMULATE_KEYS;
  const opts = axisArguments<NanAccumulateOptions>(fn, axis, options, keys);
  return reduceWithAxisOptions(fn, x, undefined, { ...opts, skipNaN: true }, spec);
}

/**
 * Largest value with NaN left out (`numpy.nanmax`).
 *
 * @param x - Real data of any rank.
 * @param axis - Axis, or axes, to reduce, or the options object `{ axis, keepdims, where, initial, out }`.
 * @returns A scalar, or nested arrays when an axis is given. A slice that holds only NaN gives NaN.
 * @throws RangeError for an empty slice without `initial`.
 * @example nanmax([[1, NaN], [3, 4]], 1) // [1, 4]
 */
export function nanmax(
  x: AxisReductionInput,
  axis?: AxisArgument | NanExtremumOptions,
  options?: NanExtremumOptions
): unknown {
  return nanReduction('nanmax', x, axis, options, {
    reduce: (leaves) => max(leaves),
    initial: true,
  });
}

/**
 * Smallest value with NaN left out (`numpy.nanmin`). The arguments are those of {@link nanmax}.
 *
 * @example nanmin([[NaN, 5], [3, 4]], { axis: 0, keepdims: true }) // [[3, 4]]
 */
export function nanmin(
  x: AxisReductionInput,
  axis?: AxisArgument | NanExtremumOptions,
  options?: NanExtremumOptions
): unknown {
  return nanReduction('nanmin', x, axis, options, {
    reduce: (leaves) => min(leaves),
    initial: true,
  });
}

/**
 * Sum with NaN counted as 0 (`numpy.nansum`). A slice that is empty or holds only NaN gives 0.
 *
 * @param axis - Axis, or axes, to reduce, or the options object
 * `{ axis, keepdims, where, initial, dtype, out }`.
 * @example nansum([[1, NaN], [3, 4]], 0) // [4, 4]
 */
export function nansum(
  x: AxisReductionInput,
  axis?: AxisArgument | NanAccumulateOptions,
  options?: NanAccumulateOptions
): unknown {
  return nanReduction('nansum', x, axis, options, {
    reduce: (leaves) => sum(leaves),
    empty: 0,
    initial: true,
    dtype: 'sum',
  });
}

/**
 * Product with NaN counted as 1 (`numpy.nanprod`). A slice that is empty or holds only NaN gives 1.
 * The arguments are those of {@link nansum}.
 *
 * @example nanprod([2, NaN, 3]) // 6
 */
export function nanprod(
  x: AxisReductionInput,
  axis?: AxisArgument | NanAccumulateOptions,
  options?: NanAccumulateOptions
): unknown {
  return nanReduction('nanprod', x, axis, options, {
    reduce: (leaves) => prod(leaves),
    empty: 1,
    initial: true,
    dtype: 'prod',
  });
}

function cumulate(
  fn: string,
  op: 'sum' | 'prod',
  x: unknown,
  options: AxisCumulateOptions
): unknown {
  return cumulateWithAxisOptions(fn, x, undefined, options, null, {
    scan: (line) => (op === 'sum' ? cumsum(line) : cumprod(line as number[])) as unknown[],
    op,
  });
}

/**
 * Cumulative sum with NaN counted as 0 (`numpy.nancumsum`). Without an axis the data is flattened.
 *
 * @param axis - Axis to accumulate along, or the options object `{ axis, dtype, includeInitial, out }`.
 * @example nancumsum([1, NaN, 2]) // [1, 1, 3]
 */
export function nancumsum(
  x: AxisReductionInput,
  axis?: number | null | NanCumulateOptions,
  options?: NanCumulateOptions
): unknown {
  const opts = axisArguments<NanCumulateOptions>('nancumsum', axis, options, CUMULATE_KEYS);
  return cumulate('nancumsum', 'sum', x, { ...opts, skipNaN: true });
}

/**
 * Cumulative product with NaN counted as 1 (`numpy.nancumprod`). Without an axis the data is
 * flattened. The arguments are those of {@link nancumsum}; the elements are real numbers.
 *
 * @example nancumprod([[2, NaN], [3, 4]], 0) // [[2, 1], [6, 4]]
 */
export function nancumprod(
  x: AxisReductionInput,
  axis?: number | null | NanCumulateOptions,
  options?: NanCumulateOptions
): unknown {
  const opts = axisArguments<NanCumulateOptions>('nancumprod', axis, options, CUMULATE_KEYS);
  return cumulate('nancumprod', 'prod', x, { ...opts, skipNaN: true });
}

/** `numpy.cumulative_*`: one axis is the default for a vector only. */
function arrayApiCumulate(
  fn: string,
  op: 'sum' | 'prod',
  x: unknown,
  options: NanCumulateOptions | undefined
): unknown {
  const opts = axisArguments<NanCumulateOptions>(fn, undefined, options, CUMULATE_KEYS);
  if (opts.axis === undefined || opts.axis === null) {
    const { shape } = axisData(fn, x);
    if (shape.length !== 1) {
      throw new RangeError(`${fn}: data with ${shape.length} dimensions needs the option axis`);
    }
  }
  return cumulate(fn, op, x, opts);
}

/**
 * Cumulative sum of the array API (`numpy.cumulative_sum`).
 *
 * @param x - Data with at least one dimension.
 * @param options - `{ axis, dtype, includeInitial, out }`. `axis` is required for more than one
 * dimension. `includeInitial: true` puts a 0 in front of each line.
 * @throws RangeError when `axis` is missing for data of more than one dimension, or for a scalar.
 * @example cumulativeSum([1, 2, 3], { includeInitial: true }) // [0, 1, 3, 6]
 */
export function cumulativeSum(x: AxisReductionInput, options?: NanCumulateOptions): unknown {
  return arrayApiCumulate('cumulativeSum', 'sum', x, options);
}

/**
 * Cumulative product of the array API (`numpy.cumulative_prod`). `includeInitial: true` puts a 1
 * in front of each line. The options are those of {@link cumulativeSum}.
 *
 * @example cumulativeProd([[1, 2], [3, 4]], { axis: 1 }) // [[1, 2], [3, 12]]
 */
export function cumulativeProd(x: AxisReductionInput, options?: NanCumulateOptions): unknown {
  return arrayApiCumulate('cumulativeProd', 'prod', x, options);
}
