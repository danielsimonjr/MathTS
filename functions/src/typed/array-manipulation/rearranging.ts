/**
 * Array flipping, 90-degree rotation, circular rolling/shifting, element
 * repetition, and tiling utilities matching NumPy (`flip`, `fliplr`, `flipud`,
 * `rot90`, `roll`, `repeat`, `tile`) and MATLAB (`circshift`) (`#1611`).
 */
import { assertAllocSize } from '../../shared/limits.js';
import { assertInt, assertNonNegInt, isNumericTypedArray } from '../array-creation/helpers.js';
import {
  computeStrides,
  firstNonSingletonAxis,
  flipFlat,
  fromFlatTensor,
  normalizeArrayAxis,
  normalizeArrayAxisList,
  parseIntOrList,
  parseShapeArg,
  permuteFlat,
  shapeSize,
  toFlatTensor,
  type ArrayManipulationInput,
  type ArrayManipulationOutput,
  type FlatTensor,
  type NumericTypedArray,
} from './helpers.js';

/**
 * Reverse the order of elements in an array along the given axis or axes,
 * matching `numpy.flip` and MATLAB `flip`.
 *
 * When `axis` is omitted or `null`, reverses all axes.
 *
 * @param m - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param axis - Optional 0-based axis or array of distinct axes (`null`/`undefined` flips all axes).
 * @returns Flipped nested array (or 0-D scalar unchanged).
 * @throws TypeError if `m` is `null`/`undefined` or `axis` has an invalid type.
 * @throws RangeError if `m` is ragged or any axis is out of bounds or duplicated.
 */
export function flip(
  m: ArrayManipulationInput,
  axis?: number | readonly number[] | NumericTypedArray | null
): ArrayManipulationOutput {
  const tensor = toFlatTensor('flip', m);
  const ndim = tensor.shape.length;
  let axes: number[];
  if (axis === undefined || axis === null) {
    axes = new Array<number>(ndim);
    for (let d = 0; d < ndim; d++) axes[d] = d;
  } else {
    axes = normalizeArrayAxisList('flip', axis, ndim, false, 'axis');
  }
  const out = flipFlat(tensor, axes);
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Reverse the order of elements along axis `1` (left-to-right), matching
 * `numpy.fliplr` and MATLAB `fliplr`.
 *
 * @param m - Input array with at least 2 dimensions.
 * @returns Horizontally flipped nested array.
 * @throws TypeError if `m` is `null` or `undefined`.
 * @throws RangeError if `m` is ragged or has fewer than 2 dimensions.
 */
export function fliplr(m: ArrayManipulationInput): ArrayManipulationOutput {
  const tensor = toFlatTensor('fliplr', m);
  if (tensor.shape.length < 2) {
    throw new RangeError('fliplr: input must be >= 2-D');
  }
  const out = flipFlat(tensor, [1]);
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Reverse the order of elements along axis `0` (up-to-down), matching
 * `numpy.flipud` and MATLAB `flipud`.
 *
 * @param m - Input array with at least 1 dimension.
 * @returns Vertically flipped nested array.
 * @throws TypeError if `m` is `null` or `undefined`.
 * @throws RangeError if `m` is ragged or 0-D.
 */
export function flipud(m: ArrayManipulationInput): ArrayManipulationOutput {
  const tensor = toFlatTensor('flipud', m);
  if (tensor.shape.length < 1) {
    throw new RangeError('flipud: input must be >= 1-D');
  }
  const out = flipFlat(tensor, [0]);
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Rotate an array by 90 degrees counter-clockwise `k` times in the plane
 * spanned by `axes`, matching `numpy.rot90` and MATLAB `rot90`.
 *
 * @param m - Input array with at least 2 dimensions.
 * @param k - Number of 90-degree counter-clockwise rotations (integer, default `1`; negative rotates clockwise).
 * @param axes - Plane of rotation `[axis0, axis1]` (default `[0, 1]`, negative indices allowed).
 * @returns Rotated nested array.
 * @throws TypeError if `m` is `null`/`undefined`, `k` is not a number, or `axes` is not a 2-element array.
 * @throws RangeError if `m` is ragged or `< 2-D`, `k` is non-integer, or `axes` are invalid/equal.
 */
export function rot90(
  m: ArrayManipulationInput,
  k = 1,
  axes: readonly [number, number] | readonly number[] = [0, 1]
): ArrayManipulationOutput {
  const tensor = toFlatTensor('rot90', m);
  const ndim = tensor.shape.length;
  if (ndim < 2) {
    throw new RangeError('rot90: input must be >= 2-D');
  }
  const turns = ((assertInt('rot90', 'k', k) % 4) + 4) % 4;
  if (!Array.isArray(axes) && !isNumericTypedArray(axes)) {
    throw new TypeError('rot90: axes must be a 2-element array of integers');
  }
  if (axes.length !== 2) {
    throw new RangeError(`rot90: len(axes) must be 2 (got ${axes.length})`);
  }
  const ax0 = normalizeArrayAxis('rot90', axes[0], ndim, 'axes[0]');
  const ax1 = normalizeArrayAxis('rot90', axes[1], ndim, 'axes[1]');
  if (ax0 === ax1) {
    throw new RangeError('rot90: axes must be different');
  }

  if (turns === 0) {
    return fromFlatTensor(tensor.data, tensor.shape);
  }
  if (turns === 2) {
    const out = flipFlat(tensor, [ax0, ax1]);
    return fromFlatTensor(out.data, out.shape);
  }

  const swapPerm = new Array<number>(ndim);
  for (let d = 0; d < ndim; d++) swapPerm[d] = d;
  swapPerm[ax0] = ax1;
  swapPerm[ax1] = ax0;

  if (turns === 1) {
    const flipped = flipFlat(tensor, [ax1]);
    const out = permuteFlat(flipped, swapPerm);
    return fromFlatTensor(out.data, out.shape);
  }

  // turns === 3
  const swapped = permuteFlat(tensor, swapPerm);
  const out = flipFlat(swapped, [ax1]);
  return fromFlatTensor(out.data, out.shape);
}

/** Roll a {@link FlatTensor} circularly by per-axis shifts `shiftsByAxis` (`length === ndim`). */
function rollFlatByAxisShifts(tensor: FlatTensor, shiftsByAxis: readonly number[]): FlatTensor {
  const { shape, data } = tensor;
  const ndim = shape.length;
  const total = shapeSize(shape);
  if (total === 0 || ndim === 0) {
    return { data: data.slice(), shape: shape.slice() };
  }

  const normShifts = new Array<number>(ndim);
  let anyNonZero = false;
  for (let d = 0; d < ndim; d++) {
    const len = shape[d];
    const s = len === 0 ? 0 : ((shiftsByAxis[d] % len) + len) % len;
    normShifts[d] = s;
    if (s !== 0) anyNonZero = true;
  }
  if (!anyNonZero) {
    return { data: data.slice(), shape: shape.slice() };
  }

  const strides = computeStrides(shape);
  const outData = new Array<unknown>(total);
  const coords = new Array<number>(ndim).fill(0);

  for (let i = 0; i < total; i++) {
    let dstIdx = 0;
    for (let d = 0; d < ndim; d++) {
      const dstCoord = (coords[d] + normShifts[d]) % shape[d];
      dstIdx += dstCoord * strides[d];
    }
    outData[dstIdx] = data[i];
    for (let d = ndim - 1; d >= 0; d--) {
      coords[d]++;
      if (coords[d] < shape[d]) break;
      coords[d] = 0;
    }
  }

  return { data: outData, shape: shape.slice() };
}

/**
 * Roll array elements circularly along a given axis (or flattened when `axis`
 * is omitted/`null`), matching `numpy.roll`.
 *
 * Elements that roll beyond the last position wrap around to the first.
 * When both `shift` and `axis` are provided, scalar arguments broadcast to match
 * tuple/array arguments, and repeated axes accumulate shifts.
 *
 * @param a - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param shift - Number of places by which elements are shifted (integer or array of integers).
 * @param axis - Optional 0-based axis or array of axes (`null`/`undefined` rolls flattened array).
 * @returns Circularly rolled nested array (with same shape as `a`).
 * @throws TypeError if `a` is `null`/`undefined` or `shift`/`axis` have invalid types.
 * @throws RangeError if `a` is ragged, `shift`/`axis` lengths mismatch, or any axis is out of bounds.
 */
export function roll(
  a: ArrayManipulationInput,
  shift: number | readonly number[] | NumericTypedArray,
  axis?: number | readonly number[] | NumericTypedArray | null
): ArrayManipulationOutput {
  const tensor = toFlatTensor('roll', a);
  const shifts = parseIntOrList('roll', shift, 'shift');

  if (axis === undefined || axis === null) {
    const total = tensor.data.length;
    if (total === 0 || tensor.shape.length === 0) {
      return fromFlatTensor(tensor.data, tensor.shape);
    }
    let netShift = 0;
    for (let i = 0; i < shifts.length; i++) netShift += shifts[i];
    const s = ((netShift % total) + total) % total;
    if (s === 0) {
      return fromFlatTensor(tensor.data, tensor.shape);
    }
    const rolled = new Array<unknown>(total);
    for (let i = 0; i < total; i++) {
      rolled[(i + s) % total] = tensor.data[i];
    }
    return fromFlatTensor(rolled, tensor.shape);
  }

  const ndim = tensor.shape.length;
  const axes = normalizeArrayAxisList('roll', axis, ndim, true, 'axis');
  let shiftList = shifts;
  let axisList = axes;

  if (shiftList.length === 1 && axisList.length > 1) {
    shiftList = new Array<number>(axisList.length).fill(shiftList[0]);
  } else if (axisList.length === 1 && shiftList.length > 1) {
    axisList = new Array<number>(shiftList.length).fill(axisList[0]);
  } else if (shiftList.length !== axisList.length) {
    throw new RangeError(
      `roll: shift (${shiftList.length}) and axis (${axisList.length}) must have the same length or be broadcastable`
    );
  }

  const perAxis = new Array<number>(ndim).fill(0);
  for (let i = 0; i < axisList.length; i++) {
    perAxis[axisList[i]] += shiftList[i];
  }
  const out = rollFlatByAxisShifts(tensor, perAxis);
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Circularly shift array elements, matching MATLAB's `circshift(A, K)` and
 * `circshift(A, K, dim)` (using MathTS 0-based `dim`; subtract `1` from MATLAB's
 * 1-based `dim`).
 *
 * - `circshift(a, k)` with integer `k`: shifts along the first non-singleton dimension.
 * - `circshift(a, [k0, k1, ...])`: shifts each dimension `d` by `k[d]`.
 * - `circshift(a, k, dim)`: shifts along 0-based dimension `dim` by integer `k`.
 *
 * @param a - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param k - Shift amount (integer) or per-dimension shift vector.
 * @param dim - Optional 0-based axis (only valid when `k` is a single integer).
 * @returns Circularly shifted nested array.
 * @throws TypeError if `a` is `null`/`undefined` or `k`/`dim` have invalid types.
 * @throws RangeError if `a` is ragged, `k` is an array when `dim` is supplied, or `dim` is out of bounds.
 */
export function circshift(
  a: ArrayManipulationInput,
  k: number | readonly number[] | NumericTypedArray,
  dim?: number
): ArrayManipulationOutput {
  const tensor = toFlatTensor('circshift', a);
  const ndim = tensor.shape.length;

  if (dim !== undefined) {
    const shiftAmt = assertInt('circshift', 'k', k);
    if (ndim === 0) {
      const rawDim = assertInt('circshift', 'dim', dim);
      if (rawDim < 0) {
        throw new RangeError(`circshift: dim ${rawDim} is out of bounds for 0-D array`);
      }
      return fromFlatTensor(tensor.data, []);
    }
    const normDim = normalizeArrayAxis('circshift', dim, ndim, 'dim');
    const perAxis = new Array<number>(ndim).fill(0);
    perAxis[normDim] = shiftAmt;
    const out = rollFlatByAxisShifts(tensor, perAxis);
    return fromFlatTensor(out.data, out.shape);
  }

  if (typeof k === 'number') {
    const shiftAmt = assertInt('circshift', 'k', k);
    if (ndim === 0) return fromFlatTensor(tensor.data, []);
    const targetAxis = firstNonSingletonAxis(tensor.shape);
    const perAxis = new Array<number>(ndim).fill(0);
    perAxis[targetAxis] = shiftAmt;
    const out = rollFlatByAxisShifts(tensor, perAxis);
    return fromFlatTensor(out.data, out.shape);
  }

  const shifts = parseIntOrList('circshift', k, 'k');
  if (ndim === 0) return fromFlatTensor(tensor.data, []);
  const perAxis = new Array<number>(ndim).fill(0);
  const limit = Math.min(shifts.length, ndim);
  for (let d = 0; d < limit; d++) {
    perAxis[d] = shifts[d];
  }
  const out = rollFlatByAxisShifts(tensor, perAxis);
  return fromFlatTensor(out.data, out.shape);
}

/** Expand scalar or per-element repeat counts for an axis of length `axisLen`. */
function expandRepeatCounts(
  fn: string,
  repeats: number | readonly number[] | NumericTypedArray,
  axisLen: number
): number[] {
  if (typeof repeats === 'number') {
    const c = assertNonNegInt(fn, 'repeats', repeats);
    return new Array<number>(axisLen).fill(c);
  }
  if (Array.isArray(repeats) || isNumericTypedArray(repeats)) {
    if (repeats.length === 1) {
      const c = assertNonNegInt(fn, 'repeats[0]', repeats[0]);
      return new Array<number>(axisLen).fill(c);
    }
    if (repeats.length !== axisLen) {
      throw new RangeError(
        `${fn}: operands could not be broadcast together with shape (${axisLen},) (${repeats.length},)`
      );
    }
    const out = new Array<number>(axisLen);
    for (let i = 0; i < axisLen; i++) {
      out[i] = assertNonNegInt(fn, `repeats[${i}]`, repeats[i]);
    }
    return out;
  }
  throw new TypeError(
    `${fn}: repeats must be a non-negative integer or array of non-negative integers`
  );
}

/**
 * Repeat elements of an array along `axis` (or flattened when `axis` is
 * omitted/`null`), matching `numpy.repeat`.
 *
 * @param a - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param repeats - Non-negative integer or per-index array of non-negative integers.
 * @param axis - Optional 0-based axis along which to repeat (`null`/`undefined` flattens first).
 * @returns Repeated nested array.
 * @throws TypeError if `a` is `null`/`undefined` or `repeats`/`axis` have invalid types.
 * @throws RangeError if `a` is ragged, `repeats` is negative or mismatched in length, `axis` is out of bounds, or output exceeds allocation limits.
 */
export function repeat(
  a: ArrayManipulationInput,
  repeats: number | readonly number[] | NumericTypedArray,
  axis?: number | null
): ArrayManipulationOutput {
  const tensor = toFlatTensor('repeat', a);

  if (axis === undefined || axis === null) {
    const flat = tensor.data;
    const counts = expandRepeatCounts('repeat', repeats, flat.length);
    let total = 0;
    for (let i = 0; i < counts.length; i++) total += counts[i];
    assertAllocSize('repeat', [total]);
    const out = new Array<unknown>(total);
    let pos = 0;
    for (let i = 0; i < flat.length; i++) {
      const val = flat[i];
      const c = counts[i];
      for (let r = 0; r < c; r++) {
        out[pos++] = val;
      }
    }
    return fromFlatTensor(out, [total]);
  }

  const ndim = tensor.shape.length;
  const normAxis = normalizeArrayAxis('repeat', axis, ndim, 'axis');
  const axisLen = tensor.shape[normAxis];
  const counts = expandRepeatCounts('repeat', repeats, axisLen);
  let newAxisLen = 0;
  for (let i = 0; i < counts.length; i++) newAxisLen += counts[i];

  const outShape = tensor.shape.slice();
  outShape[normAxis] = newAxisLen;
  assertAllocSize('repeat', outShape);

  const total = shapeSize(outShape);
  if (total === 0) {
    return fromFlatTensor([], outShape);
  }

  let outerSize = 1;
  for (let d = 0; d < normAxis; d++) outerSize *= tensor.shape[d];
  let innerSize = 1;
  for (let d = normAxis + 1; d < ndim; d++) innerSize *= tensor.shape[d];

  const srcAxisSpan = axisLen * innerSize;
  const outData = new Array<unknown>(total);
  let writeIdx = 0;

  for (let o = 0; o < outerSize; o++) {
    const outerBase = o * srcAxisSpan;
    for (let i = 0; i < axisLen; i++) {
      const c = counts[i];
      const sliceBase = outerBase + i * innerSize;
      for (let r = 0; r < c; r++) {
        for (let k = 0; k < innerSize; k++) {
          outData[writeIdx++] = tensor.data[sliceBase + k];
        }
      }
    }
  }

  return fromFlatTensor(outData, outShape);
}

/**
 * Construct an array by repeating `a` the number of times given by `reps`,
 * matching `numpy.tile`.
 *
 * Unlike MATLAB's `repmat`, `reps` and `a.shape` are **right-aligned** (leading
 * size-1 dimensions are prepended when one has fewer dimensions than the other).
 *
 * @param a - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param reps - Non-negative integer or array of non-negative integers specifying repetitions per axis.
 * @returns Tiled nested array (or 0-D scalar when both `a` is 0-D and `reps` is `[]`).
 * @throws TypeError if `a` is `null`/`undefined` or `reps` has an invalid type.
 * @throws RangeError if `a` is ragged, any repetition count is negative/non-integer, or output exceeds allocation limits.
 */
export function tile(
  a: ArrayManipulationInput,
  reps: number | readonly number[] | NumericTypedArray
): ArrayManipulationOutput {
  const tensor = toFlatTensor('tile', a);
  const repList = parseShapeArg('tile', reps, 'reps');

  const ndim = Math.max(tensor.shape.length, repList.length);
  const paddedShape = new Array<number>(ndim).fill(1);
  const paddedReps = new Array<number>(ndim).fill(1);

  const shapeOffset = ndim - tensor.shape.length;
  for (let d = 0; d < tensor.shape.length; d++) {
    paddedShape[shapeOffset + d] = tensor.shape[d];
  }
  const repOffset = ndim - repList.length;
  for (let d = 0; d < repList.length; d++) {
    paddedReps[repOffset + d] = repList[d];
  }

  const outShape = new Array<number>(ndim);
  for (let d = 0; d < ndim; d++) {
    outShape[d] = paddedShape[d] * paddedReps[d];
  }
  assertAllocSize('tile', outShape);

  const total = shapeSize(outShape);
  if (total === 0) {
    return fromFlatTensor([], outShape);
  }
  if (ndim === 0) {
    return fromFlatTensor(tensor.data, []);
  }

  const srcStrides = computeStrides(paddedShape);
  const outData = new Array<unknown>(total);
  const coords = new Array<number>(ndim).fill(0);

  for (let i = 0; i < total; i++) {
    let srcIdx = 0;
    for (let d = 0; d < ndim; d++) {
      srcIdx += (coords[d] % paddedShape[d]) * srcStrides[d];
    }
    outData[i] = tensor.data[srcIdx];
    for (let d = ndim - 1; d >= 0; d--) {
      coords[d]++;
      if (coords[d] < outShape[d]) break;
      coords[d] = 0;
    }
  }

  return fromFlatTensor(outData, outShape);
}
