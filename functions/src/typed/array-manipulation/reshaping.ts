/**
 * Dimensionality adjustment, axis permutation, batched matrix transposition,
 * ravel, and MATLAB `shiftdim` utilities matching NumPy (`expand_dims`, `squeeze`,
 * `atleast_1d`, `atleast_2d`, `atleast_3d`, `ravel`, `permute_dims`,
 * `matrix_transpose`, `swapaxes`, `moveaxis`, `rollaxis`) and MATLAB (`permute`,
 * `ipermute`, `shiftdim`) (`#1611`).
 *
 * MathTS uses 0-based axes across all native functions (subtract 1 from MATLAB
 * 1-based dimension order arguments when porting MATLAB `permute`/`ipermute`).
 */
import { matrixTranspose as transposeStack } from '@danielsimonjr/mathts-matrix';
import { assertAllocSize } from '../../shared/limits.js';
import { assertInt, isNumericTypedArray } from '../array-creation/helpers.js';
import {
  computeFStrides,
  computeStrides,
  fromFlatTensor,
  normalizeArrayAxis,
  normalizeArrayAxisList,
  permuteFlat,
  shapeSize,
  toFlatTensor,
  type ArrayManipulationInput,
  type ArrayManipulationOutput,
  type NumericTypedArray,
} from './helpers.js';

/** Flattening traversal order for {@link ravel}: `'C'` (row-major), `'F'` (column-major), `'A'`, or `'K'`. */
export type ArrayRavelOrder = 'C' | 'F' | 'A' | 'K';

/** Return value of 1-argument {@link shiftdim} when stripping leading singleton dimensions. */
export interface ShiftdimResult {
  /** Array with leading length-1 dimensions removed. */
  readonly result: ArrayManipulationOutput;
  /** Count of leading singleton dimensions removed (`shiftdim(result, -nshifts)` restores the shape). */
  readonly nshifts: number;
}

/**
 * Insert one or more new length-1 axes at the specified position(s),
 * matching `numpy.expand_dims`.
 *
 * @param a - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param axis - Target 0-based axis index or array of distinct indices in the expanded shape.
 * @returns Nested array with inserted length-1 dimension(s).
 * @throws TypeError if `a` is `null`/`undefined` or `axis` has an invalid type.
 * @throws RangeError if `a` is ragged or any axis is out of bounds or duplicated.
 */
export function expandDims(
  a: ArrayManipulationInput,
  axis: number | readonly number[] | NumericTypedArray
): ArrayManipulationOutput {
  const tensor = toFlatTensor('expandDims', a);
  const rawCount =
    typeof axis === 'number'
      ? 1
      : Array.isArray(axis) || isNumericTypedArray(axis)
        ? axis.length
        : -1;
  if (rawCount < 0) {
    throw new TypeError('expandDims: axis must be an integer or an array of integers');
  }

  const outNdim = tensor.shape.length + rawCount;
  if (outNdim > 64) {
    throw new RangeError(`expandDims: resulting dimensionality (${outNdim}) exceeds maximum 64`);
  }
  const normAxes = normalizeArrayAxisList('expandDims', axis, outNdim, false, 'axis');
  const axisSet = new Set(normAxes);

  const outShape = new Array<number>(outNdim);
  let srcIdx = 0;
  for (let d = 0; d < outNdim; d++) {
    if (axisSet.has(d)) {
      outShape[d] = 1;
    } else {
      outShape[d] = tensor.shape[srcIdx++];
    }
  }

  return fromFlatTensor(tensor.data, outShape);
}

/**
 * Remove length-1 axes from an array with optional axis selection and strict
 * NumPy validation, matching `numpy.squeeze`.
 *
 * Leaves MathJS-compatible `squeeze` unchanged while providing NumPy's `axis`
 * parameter (throwing `RangeError` if a requested axis does not have size `1`).
 *
 * @param a - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param axis - Optional 0-based axis index or array of distinct indices to squeeze.
 * @returns Nested array (or 0-D scalar if all axes are removed).
 * @throws TypeError if `a` is `null`/`undefined` or `axis` has an invalid type.
 * @throws RangeError if `a` is ragged, an axis is out of bounds/duplicated, or a selected axis has size !== 1.
 */
export function squeezeAxis(
  a: ArrayManipulationInput,
  axis?: number | readonly number[] | NumericTypedArray
): ArrayManipulationOutput {
  const tensor = toFlatTensor('squeezeAxis', a);
  const { shape, data } = tensor;
  const ndim = shape.length;

  if (axis === undefined) {
    const outShape = shape.filter((d) => d !== 1);
    return fromFlatTensor(data, outShape);
  }

  // NumPy 2.5.5 allows axis=0 or axis=-1 on a 0-D scalar (no-op).
  if (ndim === 0) {
    const rawAxes =
      typeof axis === 'number'
        ? [axis]
        : Array.isArray(axis) || isNumericTypedArray(axis)
          ? Array.from(axis)
          : null;
    if (rawAxes === null) {
      throw new TypeError('squeezeAxis: axis must be an integer or an array of integers');
    }
    const seen = new Set<number>();
    for (let i = 0; i < rawAxes.length; i++) {
      const ax = assertInt('squeezeAxis', `axis[${i}]`, rawAxes[i]);
      if (ax !== 0 && ax !== -1) {
        throw new RangeError(`squeezeAxis: axis ${ax} is out of bounds for 0-D array`);
      }
      if (seen.has(0)) {
        throw new RangeError('squeezeAxis: duplicate axis 0');
      }
      seen.add(0);
    }
    return fromFlatTensor(data, []);
  }

  const axes = normalizeArrayAxisList('squeezeAxis', axis, ndim, false, 'axis');
  const removeSet = new Set<number>();
  for (let i = 0; i < axes.length; i++) {
    const ax = axes[i];
    if (shape[ax] !== 1) {
      throw new RangeError(
        `squeezeAxis: cannot select an axis to squeeze out which has size not equal to one (axis ${ax} has size ${shape[ax]})`
      );
    }
    removeSet.add(ax);
  }

  const outShape: number[] = [];
  for (let d = 0; d < ndim; d++) {
    if (!removeSet.has(d)) {
      outShape.push(shape[d]);
    }
  }
  return fromFlatTensor(data, outShape);
}

/** Promote a single input to at least 1-D. */
function promote1d(input: ArrayManipulationInput): ArrayManipulationOutput {
  const tensor = toFlatTensor('atleast1d', input);
  const shape = tensor.shape.length === 0 ? [1] : tensor.shape;
  return fromFlatTensor(tensor.data, shape);
}

/** Promote a single input to at least 2-D (`()` -> `[1, 1]`, `[n]` -> `[1, n]`). */
function promote2d(input: ArrayManipulationInput): ArrayManipulationOutput {
  const tensor = toFlatTensor('atleast2d', input);
  let shape: number[];
  if (tensor.shape.length === 0) {
    shape = [1, 1];
  } else if (tensor.shape.length === 1) {
    shape = [1, tensor.shape[0]];
  } else {
    shape = tensor.shape;
  }
  return fromFlatTensor(tensor.data, shape);
}

/** Promote a single input to at least 3-D (`()` -> `[1,1,1]`, `[n]` -> `[1,n,1]`, `[m,n]` -> `[m,n,1]`). */
function promote3d(input: ArrayManipulationInput): ArrayManipulationOutput {
  const tensor = toFlatTensor('atleast3d', input);
  let shape: number[];
  if (tensor.shape.length === 0) {
    shape = [1, 1, 1];
  } else if (tensor.shape.length === 1) {
    shape = [1, tensor.shape[0], 1];
  } else if (tensor.shape.length === 2) {
    shape = [tensor.shape[0], tensor.shape[1], 1];
  } else {
    shape = tensor.shape;
  }
  return fromFlatTensor(tensor.data, shape);
}

/**
 * Convert inputs to arrays with at least one dimension, matching `numpy.atleast_1d`.
 *
 * Returns a single array when given one input, an array of converted arrays
 * when given multiple inputs, or `[]` when given zero inputs.
 *
 * @param arrays - Zero or more array-like inputs.
 * @returns Converted array (single input) or array of converted arrays (0 or 2+ inputs).
 * @throws TypeError if any input is `null` or `undefined`.
 * @throws RangeError if any input is ragged.
 */
export function atleast1d(a: ArrayManipulationInput): ArrayManipulationOutput;
export function atleast1d(...arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput[];
export function atleast1d(
  ...arrays: readonly ArrayManipulationInput[]
): ArrayManipulationOutput | ArrayManipulationOutput[] {
  if (arrays.length === 0) return [];
  if (arrays.length === 1) return promote1d(arrays[0]);
  return arrays.map(promote1d);
}

/**
 * Convert inputs to arrays with at least two dimensions, matching `numpy.atleast_2d`.
 *
 * Scalars become `[1, 1]`, 1-D arrays of length `n` become `[1, n]`, and arrays
 * with `ndim >= 2` keep their shape.
 *
 * @param arrays - Zero or more array-like inputs.
 * @returns Converted array (single input) or array of converted arrays (0 or 2+ inputs).
 * @throws TypeError if any input is `null` or `undefined`.
 * @throws RangeError if any input is ragged.
 */
export function atleast2d(a: ArrayManipulationInput): ArrayManipulationOutput;
export function atleast2d(...arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput[];
export function atleast2d(
  ...arrays: readonly ArrayManipulationInput[]
): ArrayManipulationOutput | ArrayManipulationOutput[] {
  if (arrays.length === 0) return [];
  if (arrays.length === 1) return promote2d(arrays[0]);
  return arrays.map(promote2d);
}

/**
 * Convert inputs to arrays with at least three dimensions, matching `numpy.atleast_3d`.
 *
 * Scalars become `[1, 1, 1]`, 1-D `[n]` becomes `[1, n, 1]`, 2-D `[m, n]`
 * becomes `[m, n, 1]`, and arrays with `ndim >= 3` keep their shape.
 *
 * @param arrays - Zero or more array-like inputs.
 * @returns Converted array (single input) or array of converted arrays (0 or 2+ inputs).
 * @throws TypeError if any input is `null` or `undefined`.
 * @throws RangeError if any input is ragged.
 */
export function atleast3d(a: ArrayManipulationInput): ArrayManipulationOutput;
export function atleast3d(...arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput[];
export function atleast3d(
  ...arrays: readonly ArrayManipulationInput[]
): ArrayManipulationOutput | ArrayManipulationOutput[] {
  if (arrays.length === 0) return [];
  if (arrays.length === 1) return promote3d(arrays[0]);
  return arrays.map(promote3d);
}

/**
 * Return a contiguous 1-D flattened array in C (row-major) or F (column-major)
 * order, matching `numpy.ravel`.
 *
 * Unlike mathjs `flatten`, supports `order: 'C' | 'F' | 'A' | 'K'` and wraps
 * 0-D scalars as a 1-element array `[x]`.
 *
 * @param a - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param order - Traversal order: `'C'` (default, row-major), `'F'` (column-major), `'A'`, or `'K'`.
 * @returns Flat 1-D plain JS array.
 * @throws TypeError if `a` is `null`/`undefined` or `order` is not a string.
 * @throws RangeError if `a` is ragged or `order` is not one of `'C'`, `'F'`, `'A'`, `'K'`.
 */
export function ravel(a: ArrayManipulationInput, order: ArrayRavelOrder = 'C'): unknown[] {
  if (typeof order !== 'string') {
    throw new TypeError("ravel: order must be one of 'C', 'F', 'A', 'K'");
  }
  const upper = order.toUpperCase();
  if (upper !== 'C' && upper !== 'F' && upper !== 'A' && upper !== 'K') {
    throw new RangeError(`ravel: unknown order '${order}'; expected 'C', 'F', 'A', or 'K'`);
  }

  const tensor = toFlatTensor('ravel', a);
  const { shape, data } = tensor;
  const total = shapeSize(shape);
  if (total === 0) return [];
  if (shape.length <= 1 || upper !== 'F') {
    return data.slice();
  }

  // Fortran (column-major) order: first axis varies fastest.
  const cStrides = computeStrides(shape);
  const fStrides = computeFStrides(shape);
  const ndim = shape.length;
  const out = new Array<unknown>(total);
  const coords = new Array<number>(ndim).fill(0);

  for (let i = 0; i < total; i++) {
    let fIdx = 0;
    let cIdx = 0;
    for (let d = 0; d < ndim; d++) {
      fIdx += coords[d] * fStrides[d];
      cIdx += coords[d] * cStrides[d];
    }
    out[fIdx] = data[cIdx];
    for (let d = ndim - 1; d >= 0; d--) {
      coords[d]++;
      if (coords[d] < shape[d]) break;
      coords[d] = 0;
    }
  }
  return out;
}

/** Validate a 0-based permutation of `0..expectedLen-1` (supporting negative indices when allowed). */
function parsePermutation(
  fn: string,
  axes: unknown,
  expectedLen: number,
  allowNegative: boolean,
  paramName: string
): number[] {
  if (!Array.isArray(axes) && !isNumericTypedArray(axes)) {
    throw new TypeError(`${fn}: ${paramName} must be an array of integers`);
  }
  if (axes.length !== expectedLen) {
    throw new RangeError(
      `${fn}: ${paramName} length (${axes.length}) does not match expected rank (${expectedLen})`
    );
  }
  const seen = new Set<number>();
  const perm = new Array<number>(expectedLen);
  for (let i = 0; i < expectedLen; i++) {
    const raw = assertInt(fn, `${paramName}[${i}]`, axes[i]);
    const norm = allowNegative && raw < 0 ? raw + expectedLen : raw;
    if (norm < 0 || norm >= expectedLen) {
      throw new RangeError(
        `${fn}: ${paramName}[${i}] (${raw}) is out of bounds for rank ${expectedLen}`
      );
    }
    if (seen.has(norm)) {
      throw new RangeError(`${fn}: duplicate axis ${norm} in ${paramName}`);
    }
    seen.add(norm);
    perm[i] = norm;
  }
  return perm;
}

/**
 * Permute the dimensions of an N-D array, matching `numpy.permute_dims`.
 *
 * When `axes` is omitted or `undefined`, reverses all axes `[ndim - 1, ..., 0]`.
 * Supports negative axis indices.
 *
 * @param a - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param axes - Optional permutation of `0..ndim-1` (negative indices allowed).
 * @returns Array with permuted dimensions.
 * @throws TypeError if `a` is `null`/`undefined` or `axes` is not an array of integers.
 * @throws RangeError if `a` is ragged or `axes` is not a valid permutation of `a`'s dimensions.
 */
export function permuteDims(
  a: ArrayManipulationInput,
  axes?: readonly number[] | NumericTypedArray
): ArrayManipulationOutput {
  const tensor = toFlatTensor('permuteDims', a);
  const ndim = tensor.shape.length;
  let perm: number[];
  if (axes === undefined) {
    perm = new Array<number>(ndim);
    for (let d = 0; d < ndim; d++) {
      perm[d] = ndim - 1 - d;
    }
  } else {
    perm = parsePermutation('permuteDims', axes, ndim, true, 'axes');
  }
  const out = permuteFlat(tensor, perm);
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Rearrange dimensions of an N-D array according to 0-based `order`, matching
 * MATLAB's `permute(A, dimorder)` (using MathTS 0-based axis indices; subtract
 * `1` from MATLAB's 1-based `dimorder`).
 *
 * If `order.length > a.ndim`, trailing singleton dimensions of length `1` are
 * appended to `a` before permuting, matching MATLAB's trailing-singleton rule.
 *
 * @param a - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param order - 0-based permutation of `0..targetNdim-1` (`order.length >= a.ndim`).
 * @returns Array with dimensions rearranged according to `order`.
 * @throws TypeError if `a` is `null`/`undefined` or `order` is not an array of integers.
 * @throws RangeError if `a` is ragged or `order` is shorter than `a.ndim` or not a valid permutation.
 */
export function permuteArray(
  a: ArrayManipulationInput,
  order: readonly number[] | NumericTypedArray
): ArrayManipulationOutput {
  if (!Array.isArray(order) && !isNumericTypedArray(order)) {
    throw new TypeError('permute: order must be an array of integers');
  }
  const tensor = toFlatTensor('permute', a);
  const targetNdim = order.length;
  if (targetNdim < tensor.shape.length) {
    throw new RangeError(
      `permute: order length (${targetNdim}) must be at least array rank (${tensor.shape.length})`
    );
  }
  const paddedShape = tensor.shape.slice();
  while (paddedShape.length < targetNdim) {
    paddedShape.push(1);
  }
  const perm = parsePermutation('permute', order, targetNdim, false, 'order');
  const out = permuteFlat({ data: tensor.data, shape: paddedShape }, perm);
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Inverse-permute the dimensions of an N-D array, matching MATLAB's
 * `ipermute(B, dimorder)` (using MathTS 0-based axis indices; subtract `1` from
 * MATLAB's 1-based `dimorder`).
 *
 * Satisfies `ipermute(permute(A, order), order)` equals `A` for any valid `order`.
 *
 * @param a - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param order - 0-based forward permutation whose inverse is applied (`order.length >= a.ndim`).
 * @returns Array with dimensions restored by the inverse permutation.
 * @throws TypeError if `a` is `null`/`undefined` or `order` is not an array of integers.
 * @throws RangeError if `a` is ragged or `order` is not a valid permutation.
 */
export function ipermute(
  a: ArrayManipulationInput,
  order: readonly number[] | NumericTypedArray
): ArrayManipulationOutput {
  if (!Array.isArray(order) && !isNumericTypedArray(order)) {
    throw new TypeError('ipermute: order must be an array of integers');
  }
  const tensor = toFlatTensor('ipermute', a);
  const targetNdim = order.length;
  if (targetNdim < tensor.shape.length) {
    throw new RangeError(
      `ipermute: order length (${targetNdim}) must be at least array rank (${tensor.shape.length})`
    );
  }
  const forward = parsePermutation('ipermute', order, targetNdim, false, 'order');
  const inverse = new Array<number>(targetNdim);
  for (let i = 0; i < targetNdim; i++) {
    inverse[forward[i]] = i;
  }
  const paddedShape = tensor.shape.slice();
  while (paddedShape.length < targetNdim) {
    paddedShape.push(1);
  }
  const out = permuteFlat({ data: tensor.data, shape: paddedShape }, inverse);
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Transpose the last two axes of a 2-D or batched N-D array, matching
 * `numpy.matrix_transpose`.
 *
 * Leaves all leading batch dimensions unchanged. Throws `RangeError` for 0-D
 * or 1-D inputs (unlike mathjs `transpose`, which only supports 1-D/2-D).
 *
 * @param a - Input 2-D or higher-dimensional array, matrix, or tensor.
 * @returns Array with its last two axes swapped.
 * @throws TypeError if `a` is `null` or `undefined`.
 * @throws RangeError if `a` is ragged or has fewer than 2 dimensions.
 */
export function matrixTranspose(a: ArrayManipulationInput): ArrayManipulationOutput {
  const tensor = toFlatTensor('matrixTranspose', a);
  const ndim = tensor.shape.length;
  if (ndim < 2) {
    throw new RangeError(`matrixTranspose: input must have at least 2 dimensions (got ${ndim}-D)`);
  }
  if (tensor.data.length === 0) {
    const [rows, cols] = tensor.shape.slice(-2);
    return fromFlatTensor([], [...tensor.shape.slice(0, -2), cols, rows]);
  }
  return transposeStack(
    fromFlatTensor(tensor.data, tensor.shape) as ArrayManipulationOutput[]
  ) as ArrayManipulationOutput;
}

/**
 * Interchange two axes of an array, matching `numpy.swapaxes`.
 *
 * @param a - Input nested array, TypedArray, matrix, or tensor.
 * @param axis1 - First 0-based axis index (negative indices allowed).
 * @param axis2 - Second 0-based axis index (negative indices allowed).
 * @returns Array with `axis1` and `axis2` swapped.
 * @throws TypeError if `a` is `null`/`undefined` or axes are not numbers.
 * @throws RangeError if `a` is ragged or either axis is out of bounds.
 */
export function swapaxes(
  a: ArrayManipulationInput,
  axis1: number,
  axis2: number
): ArrayManipulationOutput {
  const tensor = toFlatTensor('swapaxes', a);
  const ndim = tensor.shape.length;
  const ax1 = normalizeArrayAxis('swapaxes', axis1, ndim, 'axis1');
  const ax2 = normalizeArrayAxis('swapaxes', axis2, ndim, 'axis2');

  const perm = new Array<number>(ndim);
  for (let d = 0; d < ndim; d++) perm[d] = d;
  perm[ax1] = ax2;
  perm[ax2] = ax1;

  const out = permuteFlat(tensor, perm);
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Move axes of an array to new positions while preserving the relative order
 * of all remaining axes, matching `numpy.moveaxis`.
 *
 * @param a - Input nested array, TypedArray, matrix, or tensor.
 * @param source - Original 0-based axis index or array of distinct indices.
 * @param destination - Destination 0-based axis index or array of distinct indices (same length as `source`).
 * @returns Array with axes moved from `source` to `destination`.
 * @throws TypeError if `a` is `null`/`undefined` or `source`/`destination` have invalid types.
 * @throws RangeError if `a` is ragged, lengths differ, or any axis is out of bounds or duplicated.
 */
export function moveaxis(
  a: ArrayManipulationInput,
  source: number | readonly number[] | NumericTypedArray,
  destination: number | readonly number[] | NumericTypedArray
): ArrayManipulationOutput {
  const tensor = toFlatTensor('moveaxis', a);
  const ndim = tensor.shape.length;
  const src = normalizeArrayAxisList('moveaxis', source, ndim, false, 'source');
  const dst = normalizeArrayAxisList('moveaxis', destination, ndim, false, 'destination');
  if (src.length !== dst.length) {
    throw new RangeError(
      `moveaxis: source (${src.length}) and destination (${dst.length}) must have the same number of elements`
    );
  }

  const srcSet = new Set(src);
  const remaining: number[] = [];
  for (let d = 0; d < ndim; d++) {
    if (!srcSet.has(d)) remaining.push(d);
  }

  const pairs = dst.map((destAx, idx) => ({ destAx, srcAx: src[idx] }));
  pairs.sort((x, y) => x.destAx - y.destAx);

  const perm = remaining.slice();
  for (let i = 0; i < pairs.length; i++) {
    perm.splice(pairs[i].destAx, 0, pairs[i].srcAx);
  }

  const out = permuteFlat(tensor, perm);
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Roll the specified `axis` backwards until it lies before `start`,
 * matching `numpy.rollaxis`.
 *
 * @param a - Input nested array, TypedArray, matrix, or tensor.
 * @param axis - 0-based axis index to roll (negative indices allowed).
 * @param start - Position before which `axis` is placed (`-ndim <= start <= ndim`, default `0`).
 * @returns Array with `axis` rolled to `start`.
 * @throws TypeError if `a` is `null`/`undefined` or `axis`/`start` are not numbers.
 * @throws RangeError if `a` is ragged or `axis`/`start` are out of bounds.
 */
export function rollaxis(
  a: ArrayManipulationInput,
  axis: number,
  start = 0
): ArrayManipulationOutput {
  const tensor = toFlatTensor('rollaxis', a);
  const ndim = tensor.shape.length;
  const normAxis = normalizeArrayAxis('rollaxis', axis, ndim, 'axis');
  let normStart = assertInt('rollaxis', 'start', start);
  if (normStart < 0) normStart += ndim;
  if (normStart < 0 || normStart > ndim) {
    throw new RangeError(
      `rollaxis: start (${start}) is out of bounds for array of dimension ${ndim}`
    );
  }
  if (normAxis < normStart) {
    normStart -= 1;
  }
  if (normAxis === normStart) {
    return fromFlatTensor(tensor.data, tensor.shape);
  }

  const perm: number[] = [];
  for (let d = 0; d < ndim; d++) {
    if (d !== normAxis) perm.push(d);
  }
  perm.splice(normStart, 0, normAxis);

  const out = permuteFlat(tensor, perm);
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Shift array dimensions left (`n > 0`), prepend leading singleton dimensions
 * (`n < 0`), or strip all leading singleton dimensions (`n` omitted), matching
 * MATLAB's `shiftdim`.
 *
 * - `shiftdim(a)` strips leading length-1 axes and returns `{ result, nshifts }`
 *   such that `shiftdim(result, -nshifts)` restores the original shape.
 * - `shiftdim(a, n)` returns the shifted nested array directly:
 *   - `n > 0`: circularly shifts dimensions left by `n` (`axis k -> (k + n) % ndim`).
 *   - `n < 0`: prepends `-n` leading dimensions of size `1`.
 *   - `n === 0`: returns a copy of `a`.
 *
 * @param a - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param n - Optional integer shift count.
 * @returns `{ result, nshifts }` when `n` is omitted, or the shifted nested array when `n` is provided.
 * @throws TypeError if `a` is `null`/`undefined` or `n` is not a number.
 * @throws RangeError if `a` is ragged, `n` is non-integer, or prepending exceeds dimension/allocation limits.
 */
export function shiftdim(a: ArrayManipulationInput): ShiftdimResult;
export function shiftdim(a: ArrayManipulationInput, n: number): ArrayManipulationOutput;
export function shiftdim(
  a: ArrayManipulationInput,
  n?: number
): ShiftdimResult | ArrayManipulationOutput;
export function shiftdim(
  a: ArrayManipulationInput,
  n?: number
): ShiftdimResult | ArrayManipulationOutput {
  const tensor = toFlatTensor('shiftdim', a);
  const { shape, data } = tensor;
  const ndim = shape.length;

  if (n === undefined) {
    let nshifts = 0;
    while (nshifts < ndim && shape[nshifts] === 1) {
      nshifts++;
    }
    const newShape = shape.slice(nshifts);
    return {
      result: fromFlatTensor(data, newShape),
      nshifts,
    };
  }

  const shift = assertInt('shiftdim', 'n', n);
  if (shift === 0) {
    return fromFlatTensor(data, shape);
  }
  if (shift < 0) {
    const padDims = -shift;
    if (ndim + padDims > 64) {
      throw new RangeError(
        `shiftdim: resulting dimensionality (${ndim + padDims}) exceeds maximum 64`
      );
    }
    const newShape = new Array<number>(padDims + ndim);
    for (let i = 0; i < padDims; i++) newShape[i] = 1;
    for (let d = 0; d < ndim; d++) newShape[padDims + d] = shape[d];
    assertAllocSize('shiftdim', newShape);
    return fromFlatTensor(data, newShape);
  }

  if (ndim <= 1) {
    return fromFlatTensor(data, shape);
  }
  const rem = shift % ndim;
  if (rem === 0) {
    return fromFlatTensor(data, shape);
  }
  const perm = new Array<number>(ndim);
  for (let d = 0; d < ndim; d++) {
    perm[d] = (d + rem) % ndim;
  }
  const out = permuteFlat(tensor, perm);
  return fromFlatTensor(out.data, out.shape);
}
