/** Positions of extreme values, and counts of nonzero values, along an axis (`#1609`). */
import {
  axisData,
  axisSlices,
  nestAxisData,
  reduceWithAxisOptions,
  resolveAxes,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  assertOptionalBoolean,
  compareOrderedNumeric,
  isScalarNanValue,
  isTruthyElement,
  type ArrayOpsInput,
  type NestedValues,
} from '../array-ops/helpers.js';
import { axisArguments, type AxisArgument } from './arguments.js';

/** Options of {@link argmax}, {@link argmin}, {@link nanargmax} and {@link nanargmin}. */
export interface ArgExtremumOptions {
  /** Axis to search along. Negative values count from the last axis. Default: the flat array. */
  axis?: number | null;
  /** Keep the searched axis with length 1. */
  keepdims?: boolean;
}

/** Options of {@link countNonzero}. */
export interface CountNonzeroOptions {
  /** Axis, or axes, to count over. Default: all of them. */
  axis?: AxisArgument;
  /** Keep each counted axis with length 1. */
  keepdims?: boolean;
}

/** Position of the first extreme value of each slice. `sign` is 1 for a maximum. */
function argExtremum(
  fn: string,
  a: unknown,
  axisOrOptions: number | null | ArgExtremumOptions | undefined,
  options: ArgExtremumOptions | undefined,
  sign: 1 | -1,
  skipNaN: boolean
): number | NestedValues<number> {
  const opts = axisArguments<ArgExtremumOptions>(fn, axisOrOptions, options, ['keepdims']);
  if (Array.isArray(opts.axis)) throw new TypeError(`${fn}: axis must be an integer or null`);
  const { shape, data } = axisData(fn, a);
  // A boolean orders as 0 or 1, as in NumPy.
  const values = data.map((x) => (typeof x === 'boolean' ? Number(x) : x));
  const axes = resolveAxes(fn, shape.length, opts.axis);
  const keepdims = assertOptionalBoolean(fn, 'keepdims', opts.keepdims, false);
  const groups = axisSlices(fn, shape, axes, keepdims);
  const flat = groups.slices.map((slice) => {
    if (slice.length === 0) throw new RangeError(`${fn}: an empty slice has no extreme value`);
    let best = -1;
    for (let k = 0; k < slice.length; k++) {
      const x = values[slice[k]];
      if (isScalarNanValue(x)) {
        if (skipNaN) continue;
        return k;
      }
      const order = compareOrderedNumeric(fn, x, best < 0 ? x : values[slice[best]]);
      if (best < 0 || order * sign > 0) best = k;
    }
    if (best < 0) throw new RangeError(`${fn}: all-NaN slice encountered`);
    return best;
  });
  return nestAxisData(groups.shape, flat) as number | NestedValues<number>;
}

/**
 * Index of the largest value (`numpy.argmax`). The first of equal values wins, and the first NaN
 * counts as the largest value.
 *
 * Without an axis the index counts through the array in row-major order; {@link unravelIndex}
 * turns it into coordinates.
 *
 * @param a - Real numbers, booleans, bigints, BigNumbers or Fractions, at any depth.
 * @param axis - Axis to search along, or the options object.
 * @returns A 0-based index, or nested indices when an axis is given.
 * @throws RangeError for an empty slice, an axis out of range, or ragged data.
 * @example argmax([[1, 9], [7, 3]]) // 1
 * @example argmax([[1, 9], [7, 3]], 0) // [1, 0]
 */
export function argmax(
  a: ArrayOpsInput,
  axis?: number | null | ArgExtremumOptions,
  options?: ArgExtremumOptions
): number | NestedValues<number> {
  return argExtremum('argmax', a, axis, options, 1, false);
}

/**
 * Index of the smallest value (`numpy.argmin`). The first of equal values wins, and the first NaN
 * counts as the smallest value. The arguments are those of {@link argmax}.
 *
 * @example argmin([[4, 9], [7, 3]], 1) // [0, 1]
 */
export function argmin(
  a: ArrayOpsInput,
  axis?: number | null | ArgExtremumOptions,
  options?: ArgExtremumOptions
): number | NestedValues<number> {
  return argExtremum('argmin', a, axis, options, -1, false);
}

/**
 * {@link argmax} that ignores NaN (`numpy.nanargmax`).
 *
 * @throws RangeError when a slice holds only NaN, as NumPy raises.
 * @example nanargmax([NaN, 2, 5]) // 2
 */
export function nanargmax(
  a: ArrayOpsInput,
  axis?: number | null | ArgExtremumOptions,
  options?: ArgExtremumOptions
): number | NestedValues<number> {
  return argExtremum('nanargmax', a, axis, options, 1, true);
}

/**
 * {@link argmin} that ignores NaN (`numpy.nanargmin`).
 *
 * @throws RangeError when a slice holds only NaN, as NumPy raises.
 * @example nanargmin([NaN, 2, 5]) // 1
 */
export function nanargmin(
  a: ArrayOpsInput,
  axis?: number | null | ArgExtremumOptions,
  options?: ArgExtremumOptions
): number | NestedValues<number> {
  return argExtremum('nanargmin', a, axis, options, -1, true);
}

/**
 * Number of nonzero values (`numpy.count_nonzero`). NaN counts as nonzero. `false`, `0`, `''` and
 * an exact zero do not.
 *
 * @param a - Input of any rank.
 * @param axis - Axis, or axes, to count over, or the options object.
 * @returns The count, or nested counts when an axis is given.
 * @example countNonzero([[0, 1, 7], [3, 0, 0]], 1) // [2, 1]
 */
export function countNonzero(
  a: ArrayOpsInput,
  axis?: AxisArgument | CountNonzeroOptions,
  options?: CountNonzeroOptions
): number | NestedValues<number> {
  const opts = axisArguments<CountNonzeroOptions>('countNonzero', axis, options, ['keepdims']);
  return reduceWithAxisOptions('countNonzero', a, undefined, opts, {
    reduce: (leaves) => leaves.reduce<number>((n, x) => n + (isTruthyElement(x) ? 1 : 0), 0),
    empty: 0,
  }) as number | NestedValues<number>;
}
