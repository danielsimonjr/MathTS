/**
 * Shared N-D flat-buffer representation, axis normalization, stride arithmetic,
 * permutation, concatenation, slicing, and flipping kernels for array
 * manipulation (`#1611`).
 */
import { assertAllocSize } from '../../shared/limits.js';
import {
  assertInt,
  assertNonNegInt,
  flattenValues,
  inferRectangularShape,
  isNumericTypedArray,
  type ArrayCreationInput,
  type NumericTypedArray,
} from '../array-creation/helpers.js';

/** Internal rectangular N-D array representation in row-major (C) order. */
export interface FlatTensor {
  /** Flat row-major storage of leaf elements. */
  readonly data: unknown[];
  /** Dimension extents (empty array `[]` for 0-D scalars). */
  readonly shape: number[];
}

/** Input accepted by array manipulation functions (scalars, nested arrays, TypedArrays, Matrix, Tensor). */
export type ArrayManipulationInput = ArrayCreationInput;

/** Scalar leaf value in a plain nested array returned by array manipulation routines. */
export type ArrayManipulationScalar = number | boolean | string | bigint;

/** Composable nested array (or 0-D scalar) returned by array manipulation functions. */
export type ArrayManipulationOutput = ArrayManipulationScalar | ArrayManipulationOutput[];

/** Compute total number of elements implied by `shape` (`1` for 0-D `[]`). */
export function shapeSize(shape: readonly number[]): number {
  let total = 1;
  for (let i = 0; i < shape.length; i++) {
    total *= shape[i];
  }
  return total;
}

/** Validate that `input` is not `null`/`undefined` and extract its rectangular {@link FlatTensor}. */
export function toFlatTensor(fn: string, input: unknown): FlatTensor {
  if (input === null || input === undefined) {
    throw new TypeError(`${fn}: input must not be null or undefined`);
  }
  const shape = inferRectangularShape(fn, input);
  const total = shapeSize(shape);
  if (total === 0) {
    return { data: [], shape };
  }
  const data = flattenValues(input);
  if (data.length !== total) {
    throw new RangeError(
      `${fn}: container data length (${data.length}) does not match shape [${shape.join(', ')}]`
    );
  }
  return { data, shape };
}

/** Reconstruct a plain nested JS array (or 0-D scalar) from row-major flat data and `shape`. */
export function fromFlatTensor(
  data: readonly unknown[],
  shape: readonly number[]
): ArrayManipulationOutput {
  if (shape.length === 0) {
    return data[0] as ArrayManipulationOutput;
  }
  let cursor = 0;
  const build = (depth: number): ArrayManipulationOutput[] => {
    const len = shape[depth];
    const out = new Array<ArrayManipulationOutput>(len);
    if (depth === shape.length - 1) {
      for (let i = 0; i < len; i++) {
        out[i] = data[cursor++] as ArrayManipulationOutput;
      }
      return out;
    }
    for (let i = 0; i < len; i++) {
      out[i] = build(depth + 1);
    }
    return out;
  };
  return build(0);
}

/** Compute row-major (C-order) strides for `shape`. */
export function computeStrides(shape: readonly number[]): number[] {
  const ndim = shape.length;
  const strides = new Array<number>(ndim);
  let acc = 1;
  for (let d = ndim - 1; d >= 0; d--) {
    strides[d] = acc;
    acc *= shape[d];
  }
  return strides;
}

/** Compute column-major (Fortran-order) strides for `shape`. */
export function computeFStrides(shape: readonly number[]): number[] {
  const ndim = shape.length;
  const strides = new Array<number>(ndim);
  let acc = 1;
  for (let d = 0; d < ndim; d++) {
    strides[d] = acc;
    acc *= shape[d];
  }
  return strides;
}

/** Normalize a single 0-based axis (supporting negative indices) against `ndim`. */
export function normalizeArrayAxis(
  fn: string,
  axis: unknown,
  ndim: number,
  paramName = 'axis'
): number {
  const raw = assertInt(fn, paramName, axis);
  if (raw < -ndim || raw >= ndim) {
    throw new RangeError(
      `${fn}: ${paramName} ${raw} is out of bounds for array of dimension ${ndim}`
    );
  }
  return raw < 0 ? raw + ndim : raw;
}

/** Normalize an axis or list of axes against `ndim`, optionally forbidding duplicates. */
export function normalizeArrayAxisList(
  fn: string,
  axes: unknown,
  ndim: number,
  allowDuplicates: boolean,
  paramName = 'axis'
): number[] {
  let rawList: number[];
  if (typeof axes === 'number') {
    rawList = [normalizeArrayAxis(fn, axes, ndim, paramName)];
  } else if (Array.isArray(axes) || isNumericTypedArray(axes)) {
    rawList = new Array<number>(axes.length);
    for (let i = 0; i < axes.length; i++) {
      rawList[i] = normalizeArrayAxis(fn, axes[i], ndim, `${paramName}[${i}]`);
    }
  } else {
    throw new TypeError(`${fn}: ${paramName} must be an integer or an array of integers`);
  }

  if (!allowDuplicates) {
    const seen = new Set<number>();
    for (let i = 0; i < rawList.length; i++) {
      const ax = rawList[i];
      if (seen.has(ax)) {
        throw new RangeError(`${fn}: duplicate ${paramName} ${ax}`);
      }
      seen.add(ax);
    }
  }
  return rawList;
}

/** Validate a shape argument (`number` or sequence of non-negative integers). */
export function parseShapeArg(fn: string, shape: unknown, paramName = 'shape'): number[] {
  if (typeof shape === 'number') {
    return [assertNonNegInt(fn, paramName, shape)];
  }
  if (Array.isArray(shape) || isNumericTypedArray(shape)) {
    const dims = new Array<number>(shape.length);
    for (let i = 0; i < shape.length; i++) {
      dims[i] = assertNonNegInt(fn, `${paramName}[${i}]`, shape[i]);
    }
    return dims;
  }
  throw new TypeError(
    `${fn}: ${paramName} must be a non-negative integer or an array of non-negative integers`
  );
}

/** Validate an integer or array of integers (signed). */
export function parseIntOrList(fn: string, value: unknown, paramName: string): number[] {
  if (typeof value === 'number') {
    return [assertInt(fn, paramName, value)];
  }
  if (Array.isArray(value) || isNumericTypedArray(value)) {
    const out = new Array<number>(value.length);
    for (let i = 0; i < value.length; i++) {
      out[i] = assertInt(fn, `${paramName}[${i}]`, value[i]);
    }
    return out;
  }
  throw new TypeError(`${fn}: ${paramName} must be an integer or an array of integers`);
}

/** Validate a non-empty array of array-like inputs. */
export function assertArraySequence(fn: string, arrays: unknown, paramName = 'arrays'): unknown[] {
  if (!Array.isArray(arrays)) {
    throw new TypeError(`${fn}: ${paramName} must be an array of array-like inputs`);
  }
  if (arrays.length === 0) {
    throw new RangeError(`${fn}: need at least one array`);
  }
  return arrays;
}

/** Return the first axis whose extent is greater than 1, or `0` if none (for MATLAB defaults). */
export function firstNonSingletonAxis(shape: readonly number[]): number {
  for (let d = 0; d < shape.length; d++) {
    if (shape[d] > 1) return d;
  }
  return 0;
}

/** Permute axes of `tensor` according to `perm` (a permutation of `0..ndim-1`). */
export function permuteFlat(tensor: FlatTensor, perm: readonly number[]): FlatTensor {
  const ndim = tensor.shape.length;
  const outShape = new Array<number>(ndim);
  for (let d = 0; d < ndim; d++) {
    outShape[d] = tensor.shape[perm[d]];
  }
  const total = shapeSize(outShape);
  if (total === 0) {
    return { data: [], shape: outShape };
  }
  if (ndim === 0) {
    return { data: [tensor.data[0]], shape: [] };
  }

  const inStrides = computeStrides(tensor.shape);
  const mappedStrides = new Array<number>(ndim);
  for (let d = 0; d < ndim; d++) {
    mappedStrides[d] = inStrides[perm[d]];
  }

  const outData = new Array<unknown>(total);
  const coords = new Array<number>(ndim).fill(0);
  let inOffset = 0;

  for (let i = 0; i < total; i++) {
    outData[i] = tensor.data[inOffset];
    for (let d = ndim - 1; d >= 0; d--) {
      coords[d]++;
      inOffset += mappedStrides[d];
      if (coords[d] < outShape[d]) {
        break;
      }
      inOffset -= coords[d] * mappedStrides[d];
      coords[d] = 0;
    }
  }

  return { data: outData, shape: outShape };
}

/** Concatenate one or more {@link FlatTensor}s of equal rank along 0-based `axis`. */
export function concatFlat(fn: string, tensors: readonly FlatTensor[], axis: number): FlatTensor {
  const firstShape = tensors[0].shape;
  const ndim = firstShape.length;
  let axisTotal = 0;

  for (let t = 0; t < tensors.length; t++) {
    const s = tensors[t].shape;
    if (s.length !== ndim) {
      throw new RangeError(
        `${fn}: all input arrays must have the same number of dimensions (got ${ndim} and ${s.length})`
      );
    }
    for (let d = 0; d < ndim; d++) {
      if (d !== axis && s[d] !== firstShape[d]) {
        throw new RangeError(
          `${fn}: all input array dimensions except for the concatenation axis must match exactly (axis ${d}: ${firstShape[d]} vs ${s[d]})`
        );
      }
    }
    axisTotal += s[axis];
  }

  const outShape = firstShape.slice();
  outShape[axis] = axisTotal;
  assertAllocSize(fn, outShape);

  const total = shapeSize(outShape);
  if (total === 0) {
    return { data: [], shape: outShape };
  }

  let outerSize = 1;
  for (let d = 0; d < axis; d++) outerSize *= outShape[d];
  let innerSize = 1;
  for (let d = axis + 1; d < ndim; d++) innerSize *= outShape[d];

  const outData = new Array<unknown>(total);
  let writeIdx = 0;

  for (let o = 0; o < outerSize; o++) {
    for (let t = 0; t < tensors.length; t++) {
      const tensor = tensors[t];
      const chunkLen = tensor.shape[axis] * innerSize;
      const readStart = o * chunkLen;
      for (let k = 0; k < chunkLen; k++) {
        outData[writeIdx++] = tensor.data[readStart + k];
      }
    }
  }

  return { data: outData, shape: outShape };
}

/** Slice a {@link FlatTensor} along `axis` over `[start, end)` (`0 <= start <= end <= shape[axis]`). */
export function sliceAxisFlat(
  tensor: FlatTensor,
  axis: number,
  start: number,
  end: number
): FlatTensor {
  const { shape, data } = tensor;
  const ndim = shape.length;
  const sliceLen = Math.max(0, end - start);
  const outShape = shape.slice();
  outShape[axis] = sliceLen;

  const total = shapeSize(outShape);
  if (total === 0) {
    return { data: [], shape: outShape };
  }

  let outerSize = 1;
  for (let d = 0; d < axis; d++) outerSize *= shape[d];
  let innerSize = 1;
  for (let d = axis + 1; d < ndim; d++) innerSize *= shape[d];

  const srcAxisSpan = shape[axis] * innerSize;
  const copyLen = sliceLen * innerSize;
  const copyOffset = start * innerSize;
  const outData = new Array<unknown>(total);
  let writeIdx = 0;

  for (let o = 0; o < outerSize; o++) {
    const base = o * srcAxisSpan + copyOffset;
    for (let k = 0; k < copyLen; k++) {
      outData[writeIdx++] = data[base + k];
    }
  }

  return { data: outData, shape: outShape };
}

/** Reverse elements of `tensor` along every axis listed in `axesToFlip`. */
export function flipFlat(tensor: FlatTensor, axesToFlip: readonly number[]): FlatTensor {
  const { shape, data } = tensor;
  const ndim = shape.length;
  const total = shapeSize(shape);
  if (total === 0) {
    return { data: [], shape: shape.slice() };
  }
  if (ndim === 0 || axesToFlip.length === 0) {
    return { data: data.slice(), shape: shape.slice() };
  }

  const flipMask = new Array<boolean>(ndim).fill(false);
  for (let i = 0; i < axesToFlip.length; i++) {
    flipMask[axesToFlip[i]] = true;
  }

  const strides = computeStrides(shape);
  const outData = new Array<unknown>(total);
  const coords = new Array<number>(ndim).fill(0);

  for (let i = 0; i < total; i++) {
    let srcIdx = 0;
    for (let d = 0; d < ndim; d++) {
      const c = flipMask[d] ? shape[d] - 1 - coords[d] : coords[d];
      srcIdx += c * strides[d];
    }
    outData[i] = data[srcIdx];
    for (let d = ndim - 1; d >= 0; d--) {
      coords[d]++;
      if (coords[d] < shape[d]) break;
      coords[d] = 0;
    }
  }

  return { data: outData, shape: shape.slice() };
}

/** Assert every leaf in a flat array is a primitive `number` and return a typed `number[]`. */
export function assertNumericFlat(fn: string, data: readonly unknown[]): number[] {
  const out = new Array<number>(data.length);
  for (let i = 0; i < data.length; i++) {
    const v = data[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fn}: expected numeric array elements`);
    }
    out[i] = v;
  }
  return out;
}

export type { NumericTypedArray };
