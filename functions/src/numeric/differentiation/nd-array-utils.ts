/**
 * Shared N-dimensional numeric array utilities for quadrature and numerical differentiation.
 *
 * Converts nested JS arrays, TypedArrays, and MathTS Matrix objects into contiguous row-major
 * `Float64Array` buffers with validated rectangular shapes, and provides stride-based axis
 * traversal (`mapAlongAxis`, `reduceAlongAxis`) and strict option-key validation.
 *
 * @packageDocumentation
 */

/** Recursive numeric nested array (scalar, 1-D vector, 2-D matrix, or arbitrary N-D tensor). */
export type NDNumericArray = number | NDNumericArray[];

/** Supported array-like or matrix object exposing `toArray()`. */
export interface ArrayConvertible {
  /** Convert the matrix or container into nested JavaScript arrays. */
  toArray(): unknown;
}

/** Numeric TypedArray view supported by array-based calculus and quadrature functions. */
export type NumericTypedArray =
  | Float64Array
  | Float32Array
  | Int8Array
  | Uint8Array
  | Int16Array
  | Uint16Array
  | Int32Array
  | Uint32Array;

/** Input accepted by N-D sample quadrature and discrete differentiation routines. */
export type NDNumericInput =
  readonly number[] | NumericTypedArray | readonly NDNumericArray[] | ArrayConvertible;

/** Flattened row-major representation of a rectangular numeric array. */
export interface FlatNDArray {
  /** Contiguous row-major float64 elements. */
  data: Float64Array;
  /** Length of each dimension. */
  shape: number[];
}

/** Return true when `value` is a non-null plain object (not an array, TypedArray, or Matrix). */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  if (ArrayBuffer.isView(value)) return false;
  if ('toArray' in value && typeof value.toArray === 'function') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Validate that every own enumerable key in `opts` belongs to `allowed`.
 *
 * @param fnName - Public function name used in error messages
 * @param opts - Caller-supplied options object
 * @param allowed - Allowed option key names
 * @throws TypeError when `opts` is not a plain object or contains an unknown key
 */
export function assertAllowedKeys(
  fnName: string,
  opts: unknown,
  allowed: ReadonlySet<string>
): void {
  if (opts === undefined) return;
  if (!isPlainObject(opts)) {
    throw new TypeError(`${fnName}: options must be a plain object`);
  }
  for (const key of Object.keys(opts)) {
    if (!allowed.has(key)) {
      throw new TypeError(
        `${fnName}: unknown option "${key}" (allowed: ${[...allowed].sort().join(', ')})`
      );
    }
  }
}

/** Return true when `value` is a numeric TypedArray (excluding BigInt TypedArrays). */
export function isNumericTypedArray(value: unknown): value is NumericTypedArray {
  return (
    value instanceof Float64Array ||
    value instanceof Float32Array ||
    value instanceof Int8Array ||
    value instanceof Uint8Array ||
    value instanceof Int16Array ||
    value instanceof Uint16Array ||
    value instanceof Int32Array ||
    value instanceof Uint32Array
  );
}

/** Return true when `value` exposes a callable `toArray()` method (e.g. DenseMatrix, SparseMatrix). */
export function isArrayConvertible(value: unknown): value is ArrayConvertible {
  return (
    typeof value === 'object' &&
    value !== null &&
    'toArray' in value &&
    typeof value.toArray === 'function'
  );
}

/** Return true when `value` is an array, numeric TypedArray, or Matrix-like container. */
export function isNDArrayLike(value: unknown): value is NDNumericInput {
  return Array.isArray(value) || isNumericTypedArray(value) || isArrayConvertible(value);
}

/**
 * Normalize an axis index (supporting negative Python/NumPy indexing) against `ndim`.
 *
 * @param fnName - Public function name used in error messages
 * @param axis - Requested axis index (may be negative, e.g. `-1` for the last axis)
 * @param ndim - Number of dimensions of the array
 * @returns Non-negative axis index in `[0, ndim - 1]`
 * @throws TypeError when `axis` is not an integer number
 * @throws RangeError when `axis` is out of bounds for `ndim`
 */
export function normalizeAxis(fnName: string, axis: number, ndim: number): number {
  if (typeof axis !== 'number' || !Number.isInteger(axis)) {
    throw new TypeError(`${fnName}: axis must be an integer`);
  }
  const normalized = axis < 0 ? axis + ndim : axis;
  if (normalized < 0 || normalized >= ndim) {
    throw new RangeError(`${fnName}: axis ${axis} is out of bounds for array of dimension ${ndim}`);
  }
  return normalized;
}

/** Infer and validate the rectangular shape of a nested numeric array. */
function inferNestedShape(fnName: string, arr: unknown): number[] {
  if (isNumericTypedArray(arr)) {
    return [arr.length];
  }
  if (!Array.isArray(arr)) {
    if (typeof arr === 'number') return [];
    throw new TypeError(`${fnName}: expected numeric elements, got ${typeof arr}`);
  }
  const len = arr.length;
  if (len === 0) return [0];
  const firstShape = inferNestedShape(fnName, arr[0]);
  for (let i = 1; i < len; i++) {
    const childShape = inferNestedShape(fnName, arr[i]);
    if (childShape.length !== firstShape.length) {
      throw new RangeError(`${fnName}: ragged array inputs are not supported`);
    }
    for (let d = 0; d < firstShape.length; d++) {
      if (childShape[d] !== firstShape[d]) {
        throw new RangeError(`${fnName}: ragged array inputs are not supported`);
      }
    }
  }
  return [len, ...firstShape];
}

/** Flatten a validated nested array into `out` starting at `offset`, returning next offset. */
function writeFlat(arr: unknown, out: Float64Array, offset: number): number {
  if (isNumericTypedArray(arr)) {
    out.set(arr, offset);
    return offset + arr.length;
  }
  if (Array.isArray(arr)) {
    let pos = offset;
    for (let i = 0; i < arr.length; i++) {
      pos = writeFlat(arr[i], out, pos);
    }
    return pos;
  }
  if (typeof arr === 'number') {
    out[offset] = arr;
    return offset + 1;
  }
  throw new TypeError(`expected numeric element, got ${typeof arr}`);
}

/**
 * Convert an array, numeric TypedArray, or Matrix into a contiguous row-major {@link FlatNDArray}.
 *
 * @param fnName - Public function name used in error messages
 * @param input - Input array, TypedArray, or Matrix
 * @returns Flat float64 buffer and validated rectangular shape
 * @throws TypeError when `input` is not array-like or contains non-numeric values
 * @throws RangeError when nested arrays have inconsistent (ragged) lengths
 */
export function toFlatND(fnName: string, input: unknown): FlatNDArray {
  let raw: unknown = input;
  if (isArrayConvertible(raw)) {
    raw = raw.toArray();
  }
  if (!Array.isArray(raw) && !isNumericTypedArray(raw)) {
    throw new TypeError(`${fnName}: expected an array, TypedArray, or Matrix of numbers`);
  }
  const shape = inferNestedShape(fnName, raw);
  let total = 1;
  for (let d = 0; d < shape.length; d++) total *= shape[d];
  const data = new Float64Array(total);
  if (total > 0) {
    writeFlat(raw, data, 0);
  }
  return { data, shape };
}

/**
 * Reconstruct nested JS arrays (or a scalar for 0-D shape) from a row-major flat buffer.
 *
 * @param data - Row-major element buffer
 * @param shape - Output dimensions (`[]` returns a scalar number)
 * @returns Nested JavaScript array matching `shape` (or scalar `number`)
 */
export function fromFlatND(data: ArrayLike<number>, shape: readonly number[]): NDNumericArray {
  if (shape.length === 0) {
    return data.length > 0 ? data[0] : 0;
  }
  function build(dim: number, offset: number, stride: number): NDNumericArray[] {
    const len = shape[dim];
    const out: NDNumericArray[] = new Array<NDNumericArray>(len);
    if (dim === shape.length - 1) {
      for (let i = 0; i < len; i++) {
        out[i] = data[offset + i];
      }
      return out;
    }
    const nextStride = stride / len;
    for (let i = 0; i < len; i++) {
      out[i] = build(dim + 1, offset + i * nextStride, nextStride);
    }
    return out;
  }
  let total = 1;
  for (let d = 0; d < shape.length; d++) total *= shape[d];
  if (total === 0) {
    function buildEmpty(dim: number): NDNumericArray[] {
      const len = shape[dim];
      const out: NDNumericArray[] = new Array<NDNumericArray>(len);
      if (dim < shape.length - 1) {
        for (let i = 0; i < len; i++) {
          out[i] = buildEmpty(dim + 1);
        }
      }
      return out;
    }
    return buildEmpty(0);
  }
  return build(0, 0, total);
}

/**
 * Compute row-major outer count, axis length, and inner stride for `axis`.
 *
 * @param shape - Array dimensions
 * @param axis - Normalized axis in `[0, shape.length - 1]`
 * @returns `{ outer, axisLen, inner }` stride decomposition
 */
export function axisStrides(
  shape: readonly number[],
  axis: number
): { outer: number; axisLen: number; inner: number } {
  let outer = 1;
  for (let d = 0; d < axis; d++) outer *= shape[d];
  const axisLen = shape[axis];
  let inner = 1;
  for (let d = axis + 1; d < shape.length; d++) inner *= shape[d];
  return { outer, axisLen, inner };
}

/**
 * Apply a 1-D lane transformation `fn(lane, outLane)` along `axis` of an N-D buffer.
 *
 * @param flat - Input row-major buffer
 * @param shape - Input shape
 * @param axis - Normalized axis in `[0, shape.length - 1]`
 * @param outAxisLen - Length of the output along `axis`
 * @param fn - Lane callback writing `outAxisLen` values into `out`
 * @returns Transformed {@link FlatNDArray}
 */
export function mapAlongAxis(
  flat: Float64Array,
  shape: readonly number[],
  axis: number,
  outAxisLen: number,
  fn: (lane: Float64Array, out: Float64Array) => void
): FlatNDArray {
  const { outer, axisLen, inner } = axisStrides(shape, axis);
  const outShape = shape.slice();
  outShape[axis] = outAxisLen;
  const outData = new Float64Array(outer * outAxisLen * inner);
  if (outer === 0 || inner === 0) {
    return { data: outData, shape: outShape };
  }
  const lane = new Float64Array(axisLen);
  const outLane = new Float64Array(outAxisLen);
  for (let o = 0; o < outer; o++) {
    const inBase = o * axisLen * inner;
    const outBase = o * outAxisLen * inner;
    for (let i = 0; i < inner; i++) {
      for (let k = 0; k < axisLen; k++) {
        lane[k] = flat[inBase + k * inner + i];
      }
      fn(lane, outLane);
      for (let k = 0; k < outAxisLen; k++) {
        outData[outBase + k * inner + i] = outLane[k];
      }
    }
  }
  return { data: outData, shape: outShape };
}

/**
 * Reduce every 1-D lane along `axis` to a single scalar number, removing `axis` from the shape.
 *
 * @param flat - Input row-major buffer
 * @param shape - Input shape
 * @param axis - Normalized axis in `[0, shape.length - 1]`
 * @param fn - Reduction callback returning a single number for each lane
 * @returns Reduced {@link FlatNDArray} (0-D shape `[]` when input was 1-D)
 */
export function reduceAlongAxis(
  flat: Float64Array,
  shape: readonly number[],
  axis: number,
  fn: (lane: Float64Array) => number
): FlatNDArray {
  const { outer, axisLen, inner } = axisStrides(shape, axis);
  const outShape: number[] = [];
  for (let d = 0; d < shape.length; d++) {
    if (d !== axis) outShape.push(shape[d]);
  }
  const outData = new Float64Array(outer * inner);
  if (outer === 0 || inner === 0) {
    return { data: outData, shape: outShape };
  }
  const lane = new Float64Array(axisLen);
  for (let o = 0; o < outer; o++) {
    const inBase = o * axisLen * inner;
    const outBase = o * inner;
    for (let i = 0; i < inner; i++) {
      for (let k = 0; k < axisLen; k++) {
        lane[k] = flat[inBase + k * inner + i];
      }
      outData[outBase + i] = fn(lane);
    }
  }
  return { data: outData, shape: outShape };
}

/**
 * Reduce paired `(yLane, xLane)` lanes along `axis` where `x` is either 1-D (length `shape[axis]`)
 * or matches `y`'s full shape.
 *
 * @param yFlat - Input `y` buffer
 * @param shape - Shape of `y`
 * @param xFlat - Coordinate buffer (`x1D` or matching `shape`)
 * @param xIs1D - True when `xFlat` is 1-D and shared across all lanes
 * @param axis - Normalized axis in `[0, shape.length - 1]`
 * @param fn - Reduction callback receiving `(yLane, xLane)`
 * @returns Reduced {@link FlatNDArray}
 */
export function reducePairedAlongAxis(
  yFlat: Float64Array,
  shape: readonly number[],
  xFlat: Float64Array,
  xIs1D: boolean,
  axis: number,
  fn: (yLane: Float64Array, xLane: Float64Array) => number
): FlatNDArray {
  const { outer, axisLen, inner } = axisStrides(shape, axis);
  const outShape: number[] = [];
  for (let d = 0; d < shape.length; d++) {
    if (d !== axis) outShape.push(shape[d]);
  }
  const outData = new Float64Array(outer * inner);
  if (outer === 0 || inner === 0) {
    return { data: outData, shape: outShape };
  }
  const yLane = new Float64Array(axisLen);
  const xLane = xIs1D ? xFlat : new Float64Array(axisLen);
  for (let o = 0; o < outer; o++) {
    const inBase = o * axisLen * inner;
    const outBase = o * inner;
    for (let i = 0; i < inner; i++) {
      for (let k = 0; k < axisLen; k++) {
        yLane[k] = yFlat[inBase + k * inner + i];
        if (!xIs1D) {
          xLane[k] = xFlat[inBase + k * inner + i];
        }
      }
      outData[outBase + i] = fn(yLane, xLane);
    }
  }
  return { data: outData, shape: outShape };
}

/**
 * Map paired `(yLane, xLane)` lanes along `axis` into `outAxisLen` outputs per lane.
 *
 * @param yFlat - Input `y` buffer
 * @param shape - Shape of `y`
 * @param xFlat - Coordinate buffer (`x1D` or matching `shape`)
 * @param xIs1D - True when `xFlat` is 1-D and shared across all lanes
 * @param axis - Normalized axis in `[0, shape.length - 1]`
 * @param outAxisLen - Output length along `axis`
 * @param fn - Mapping callback receiving `(yLane, xLane, outLane)`
 * @returns Transformed {@link FlatNDArray}
 */
export function mapPairedAlongAxis(
  yFlat: Float64Array,
  shape: readonly number[],
  xFlat: Float64Array,
  xIs1D: boolean,
  axis: number,
  outAxisLen: number,
  fn: (yLane: Float64Array, xLane: Float64Array, outLane: Float64Array) => void
): FlatNDArray {
  const { outer, axisLen, inner } = axisStrides(shape, axis);
  const outShape = shape.slice();
  outShape[axis] = outAxisLen;
  const outData = new Float64Array(outer * outAxisLen * inner);
  if (outer === 0 || inner === 0) {
    return { data: outData, shape: outShape };
  }
  const yLane = new Float64Array(axisLen);
  const xLane = xIs1D ? xFlat : new Float64Array(axisLen);
  const outLane = new Float64Array(outAxisLen);
  for (let o = 0; o < outer; o++) {
    const inBase = o * axisLen * inner;
    const outBase = o * outAxisLen * inner;
    for (let i = 0; i < inner; i++) {
      for (let k = 0; k < axisLen; k++) {
        yLane[k] = yFlat[inBase + k * inner + i];
        if (!xIs1D) {
          xLane[k] = xFlat[inBase + k * inner + i];
        }
      }
      fn(yLane, xLane, outLane);
      for (let k = 0; k < outAxisLen; k++) {
        outData[outBase + k * inner + i] = outLane[k];
      }
    }
  }
  return { data: outData, shape: outShape };
}
