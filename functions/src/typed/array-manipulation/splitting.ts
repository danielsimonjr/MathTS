/**
 * Array splitting and unstacking utilities matching NumPy (`array_split`,
 * `split`, `hsplit`, `vsplit`, `dsplit`, `unstack`) (`#1611`).
 */
import { assertInt, isNumericTypedArray } from '../array-creation/helpers.js';
import {
  fromFlatTensor,
  normalizeArrayAxis,
  sliceAxisFlat,
  toFlatTensor,
  type ArrayManipulationInput,
  type ArrayManipulationOutput,
  type NumericTypedArray,
} from './helpers.js';

/** Clamp a signed Python-style slice index to `[0, length]`. */
function clampSliceIndex(idx: number, length: number): number {
  const adjusted = idx < 0 ? idx + length : idx;
  if (adjusted < 0) return 0;
  if (adjusted > length) return length;
  return adjusted;
}

/** Shared implementation behind {@link arraySplit} and {@link split}. */
function splitImpl(
  fn: string,
  ary: ArrayManipulationInput,
  indicesOrSections: number | readonly number[] | NumericTypedArray,
  axis: number,
  requireEqual: boolean
): ArrayManipulationOutput[] {
  const tensor = toFlatTensor(fn, ary);
  const ndim = tensor.shape.length;
  if (ndim === 0) {
    throw new RangeError(`${fn}: cannot split a 0-D scalar`);
  }
  const normAxis = normalizeArrayAxis(fn, axis, ndim, 'axis');
  const axisLen = tensor.shape[normAxis];

  if (typeof indicesOrSections === 'number') {
    const sections = assertInt(fn, 'indicesOrSections', indicesOrSections);
    if (sections <= 0) {
      throw new RangeError(`${fn}: number of sections must be larger than 0 (got ${sections})`);
    }
    if (requireEqual && axisLen % sections !== 0) {
      throw new RangeError(
        `${fn}: array split does not result in an equal division (axis ${normAxis} length ${axisLen} is not divisible by ${sections})`
      );
    }
    const baseSize = Math.floor(axisLen / sections);
    const extras = axisLen % sections;
    const out = new Array<ArrayManipulationOutput>(sections);
    let pos = 0;
    for (let i = 0; i < sections; i++) {
      const len = i < extras ? baseSize + 1 : baseSize;
      const sliced = sliceAxisFlat(tensor, normAxis, pos, pos + len);
      out[i] = fromFlatTensor(sliced.data, sliced.shape);
      pos += len;
    }
    return out;
  }

  if (Array.isArray(indicesOrSections) || isNumericTypedArray(indicesOrSections)) {
    const count = indicesOrSections.length;
    const bounds = new Array<number>(count + 2);
    bounds[0] = 0;
    for (let i = 0; i < count; i++) {
      const raw = assertInt(fn, `indicesOrSections[${i}]`, indicesOrSections[i]);
      bounds[i + 1] = clampSliceIndex(raw, axisLen);
    }
    bounds[count + 1] = axisLen;

    const out = new Array<ArrayManipulationOutput>(count + 1);
    for (let i = 0; i <= count; i++) {
      const start = bounds[i];
      const end = Math.max(start, bounds[i + 1]);
      const sliced = sliceAxisFlat(tensor, normAxis, start, end);
      out[i] = fromFlatTensor(sliced.data, sliced.shape);
    }
    return out;
  }

  throw new TypeError(
    `${fn}: indicesOrSections must be a positive integer or an array of integer split indices`
  );
}

/**
 * Split an array into multiple sub-arrays along `axis`, allowing unequal
 * section lengths, matching `numpy.array_split`.
 *
 * For an integer `k` and axis length `N`, produces `N % k` sub-arrays of length
 * `floor(N / k) + 1` followed by `k - (N % k)` sub-arrays of length `floor(N / k)`.
 * For an array of indices `[i_0, i_1, ...]`, splits at those slice points.
 *
 * @param ary - Input array, TypedArray, matrix, or tensor (`ndim >= 1`).
 * @param indicesOrSections - Positive integer section count or array of split indices.
 * @param axis - 0-based axis along which to split (default `0`, negative allowed).
 * @returns Array of sub-arrays.
 * @throws TypeError if `ary` is `null`/`undefined` or arguments have invalid types.
 * @throws RangeError if `ary` is 0-D/ragged, `axis` is out of bounds, or section count `<= 0`.
 */
export function arraySplit(
  ary: ArrayManipulationInput,
  indicesOrSections: number | readonly number[] | NumericTypedArray,
  axis = 0
): ArrayManipulationOutput[] {
  return splitImpl('arraySplit', ary, indicesOrSections, axis, false);
}

/**
 * Split an array into multiple sub-arrays along `axis`, throwing `RangeError`
 * if an integer section count does not evenly divide the axis, matching
 * `numpy.split`.
 *
 * @param ary - Input array, TypedArray, matrix, or tensor (`ndim >= 1`).
 * @param indicesOrSections - Positive divisor of `shape[axis]` or array of split indices.
 * @param axis - 0-based axis along which to split (default `0`, negative allowed).
 * @returns Array of sub-arrays.
 * @throws TypeError if `ary` is `null`/`undefined` or arguments have invalid types.
 * @throws RangeError if `ary` is 0-D/ragged, `axis` is out of bounds, or section count does not evenly divide `shape[axis]`.
 */
export function splitArray(
  ary: ArrayManipulationInput,
  indicesOrSections: number | readonly number[] | NumericTypedArray,
  axis = 0
): ArrayManipulationOutput[] {
  return splitImpl('split', ary, indicesOrSections, axis, true);
}

/**
 * Split an array into multiple sub-arrays horizontally (column-wise), matching
 * `numpy.hsplit`.
 *
 * Splits along axis `0` for 1-D arrays and along axis `1` for 2-D and higher
 * dimensional arrays.
 *
 * @param ary - Input array (`ndim >= 1`).
 * @param indicesOrSections - Positive divisor or array of split indices.
 * @returns Array of horizontally split sub-arrays.
 * @throws TypeError if `ary` is `null`/`undefined` or `indicesOrSections` has an invalid type.
 * @throws RangeError if `ary` is 0-D/ragged or an integer section count does not evenly divide the split axis.
 */
export function hsplit(
  ary: ArrayManipulationInput,
  indicesOrSections: number | readonly number[] | NumericTypedArray
): ArrayManipulationOutput[] {
  const tensor = toFlatTensor('hsplit', ary);
  if (tensor.shape.length === 0) {
    throw new RangeError('hsplit: input must be at least 1-D');
  }
  const axis = tensor.shape.length === 1 ? 0 : 1;
  return splitImpl('hsplit', ary, indicesOrSections, axis, true);
}

/**
 * Split an array into multiple sub-arrays vertically (row-wise, along axis `0`),
 * matching `numpy.vsplit`.
 *
 * Requires an input of at least 2 dimensions.
 *
 * @param ary - Input array (`ndim >= 2`).
 * @param indicesOrSections - Positive divisor of `shape[0]` or array of split indices.
 * @returns Array of vertically split sub-arrays.
 * @throws TypeError if `ary` is `null`/`undefined` or `indicesOrSections` has an invalid type.
 * @throws RangeError if `ary` is ragged, has fewer than 2 dimensions, or section count does not evenly divide `shape[0]`.
 */
export function vsplit(
  ary: ArrayManipulationInput,
  indicesOrSections: number | readonly number[] | NumericTypedArray
): ArrayManipulationOutput[] {
  const tensor = toFlatTensor('vsplit', ary);
  if (tensor.shape.length < 2) {
    throw new RangeError('vsplit: only works on arrays of 2 or more dimensions');
  }
  return splitImpl('vsplit', ary, indicesOrSections, 0, true);
}

/**
 * Split an array into multiple sub-arrays along the third axis (depth, axis `2`),
 * matching `numpy.dsplit`.
 *
 * Requires an input of at least 3 dimensions.
 *
 * @param ary - Input array (`ndim >= 3`).
 * @param indicesOrSections - Positive divisor of `shape[2]` or array of split indices.
 * @returns Array of depth-split sub-arrays.
 * @throws TypeError if `ary` is `null`/`undefined` or `indicesOrSections` has an invalid type.
 * @throws RangeError if `ary` is ragged, has fewer than 3 dimensions, or section count does not evenly divide `shape[2]`.
 */
export function dsplit(
  ary: ArrayManipulationInput,
  indicesOrSections: number | readonly number[] | NumericTypedArray
): ArrayManipulationOutput[] {
  const tensor = toFlatTensor('dsplit', ary);
  if (tensor.shape.length < 3) {
    throw new RangeError('dsplit: only works on arrays of 3 or more dimensions');
  }
  return splitImpl('dsplit', ary, indicesOrSections, 2, true);
}

/**
 * Split an array into a sequence of sub-arrays along `axis`, removing that axis
 * from each sub-array (the inverse of {@link stack}), matching `numpy.unstack`.
 *
 * @param x - Input array, TypedArray, matrix, or tensor (`ndim >= 1`).
 * @param axis - 0-based axis along which to unstack (default `0`, negative allowed).
 * @returns Array of `shape[axis]` sub-arrays, each with rank `x.ndim - 1`.
 * @throws TypeError if `x` is `null`/`undefined` or `axis` is not a number.
 * @throws RangeError if `x` is 0-D/ragged or `axis` is out of bounds.
 */
export function unstack(x: ArrayManipulationInput, axis = 0): ArrayManipulationOutput[] {
  const tensor = toFlatTensor('unstack', x);
  const ndim = tensor.shape.length;
  if (ndim === 0) {
    throw new RangeError('unstack: input must be at least 1-D');
  }
  const normAxis = normalizeArrayAxis('unstack', axis, ndim, 'axis');
  const count = tensor.shape[normAxis];
  const reducedShape = tensor.shape.slice();
  reducedShape.splice(normAxis, 1);

  const out = new Array<ArrayManipulationOutput>(count);
  for (let i = 0; i < count; i++) {
    const sliced = sliceAxisFlat(tensor, normAxis, i, i + 1);
    out[i] = fromFlatTensor(sliced.data, reducedShape);
  }
  return out;
}
