/**
 * MATLAB array shape/dimension predicates, NumPy infinity and complex/real predicates,
 * MATLAB uniqueness checks, and endian byte-swapping (`#1608`).
 *
 * Covers:
 * - Shape/dimension predicates: `length`, `ndims`, `isempty`, `isscalar`, `isvector`,
 *   `isrow`, `iscolumn`, `ismatrix` / `isMatlabMatrix` (leaves type-guard `isMatrix` untouched)
 * - Infinity predicates: `isinf`, `isposinf`, `isneginf`
 * - Complex/real predicates: `iscomplex`, `iscomplexobj`, `isreal`, `isrealobj`
 *   (leaves type-guard `isComplex` untouched)
 * - Uniqueness predicates: `allunique`, `numunique`
 * - Endianness utility: `swapbytes`
 */
import { isBigNumber, isComplex, isFraction } from '@danielsimonjr/mathts-core';
import {
  assertFlatNumericOrComplex,
  assertFlatRealNumbers,
  describeValueType,
  inferRectangularShape,
  isAnyNumericTypedArray,
  isArrayContainer,
  isRichScalar,
  isTensorInput,
  reshapeFlat,
  toFlatNd,
  type AnyNumericTypedArray,
  type ArrayOpsInput,
  type NestedValues,
} from './helpers.js';

/** Integer or floating-point storage width for {@link swapbytes}. */
export type SwapBytesDType =
  | 'int8'
  | 'uint8'
  | 'int16'
  | 'uint16'
  | 'int32'
  | 'uint32'
  | 'float32'
  | 'float64'
  | 'int64'
  | 'uint64';

/** Mode flag accepted by MATLAB-style {@link allunique} and {@link numunique}. */
export type UniqueMode = 'rows';

// =============================================================================
// MATLAB shape & dimension predicates (rows 7, 14, 15, 18, 19, 20, 21, 23)
// =============================================================================

/**
 * Compute MATLAB's effective dimension vector (`ndims >= 2`, trailing singletons above dim 2 stripped):
 * - Scalar (`number`, `boolean`, `bigint`, `Complex`, `BigNumber`, `Fraction`): `[1, 1]`
 * - String `s`: `[1, s.length]` (matches MATLAB char-vector `length('abc') === 3`, `isempty('') === true`)
 * - Empty 1-D `[]`: `[0, 0]` (matches MATLAB `[]`)
 * - Non-empty 1-D `[a, b, c]`: `[1, n]`
 * - k-D array/Matrix/Tensor (`k >= 2`): strip trailing `1`s while `dims.length > 2`
 *
 * Returns `null` for non-array, non-scalar objects (`null`, `undefined`, plain objects, functions, symbols).
 */
function matlabEffectiveDims(fn: string, value: unknown): number[] | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    return value.length === 0 ? [0, 0] : [1, value.length];
  }
  if (
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    typeof value === 'bigint' ||
    isRichScalar(value)
  ) {
    return [1, 1];
  }
  if (!isArrayContainer(value)) {
    return null;
  }
  const shape =
    value instanceof BigInt64Array || value instanceof BigUint64Array
      ? [value.length]
      : inferRectangularShape(fn, value);

  if (shape.length === 0) {
    return [1, 1];
  }
  if (shape.length === 1) {
    return shape[0] === 0 ? [0, 0] : [1, shape[0]];
  }
  const dims = [...shape];
  while (dims.length > 2 && dims[dims.length - 1] === 1) {
    dims.pop();
  }
  return dims;
}

/** Require a valid array/matrix/tensor/scalar input and return its MATLAB effective dimensions. */
function requireMatlabDims(fn: string, value: unknown): number[] {
  const dims = matlabEffectiveDims(fn, value);
  if (dims === null) {
    throw new TypeError(`${fn}: expected an array, Matrix, Tensor, TypedArray, string, or scalar`);
  }
  return dims;
}

/**
 * Return the length of the largest array dimension, matching MATLAB `length`.
 *
 * Returns `0` for empty arrays (any dimension equal to `0`), `1` for numeric/boolean scalars,
 * `s.length` for strings, and `max(...size)` for non-empty arrays/matrices/tensors.
 *
 * @param x - Input scalar, string, nested array, TypedArray, Matrix, or Tensor.
 * @returns Non-negative integer length of largest dimension (`0` if empty).
 * @throws TypeError if `x` is `null`, `undefined`, or an unsupported object.
 * @throws RangeError if `x` is a ragged nested array.
 */
export function arrayLength(x: ArrayOpsInput): number {
  const dims = requireMatlabDims('length', x);
  for (let i = 0; i < dims.length; i++) {
    if (dims[i] === 0) return 0;
  }
  let maxDim = 0;
  for (let i = 0; i < dims.length; i++) {
    if (dims[i] > maxDim) maxDim = dims[i];
  }
  return maxDim;
}

/**
 * Return the number of array dimensions (always at least `2`, with trailing singleton
 * dimensions beyond rank 2 omitted), matching MATLAB `ndims`.
 *
 * @param x - Input scalar, string, nested array, TypedArray, Matrix, or Tensor.
 * @returns Integer number of dimensions (`>= 2`).
 * @throws TypeError if `x` is `null`, `undefined`, or an unsupported object.
 * @throws RangeError if `x` is a ragged nested array.
 */
export function ndims(x: ArrayOpsInput): number {
  return requireMatlabDims('ndims', x).length;
}

/**
 * Determine whether an array has zero elements (any dimension equals `0`), matching MATLAB `isempty`.
 *
 * @param x - Input scalar, string, nested array, TypedArray, Matrix, or Tensor.
 * @returns `true` if any dimension has length `0`, else `false`.
 * @throws TypeError if `x` is `null`, `undefined`, or an unsupported object.
 * @throws RangeError if `x` is a ragged nested array.
 */
export function isempty(x: ArrayOpsInput): boolean {
  const dims = requireMatlabDims('isempty', x);
  for (let i = 0; i < dims.length; i++) {
    if (dims[i] === 0) return true;
  }
  return false;
}

/**
 * Determine whether `x` is a scalar (size `1 × 1` in MATLAB semantics), matching MATLAB `isscalar`.
 *
 * Returns `true` for numeric/boolean/bigint/Complex/BigNumber/Fraction scalars, 1-element 1-D
 * arrays (`[5]`), 1×1 matrices (`[[5]]`), and 1-character strings; returns `false` for larger
 * or empty arrays, `null`, `undefined`, and plain objects.
 *
 * @param x - Value to test.
 * @returns `true` if `x` has MATLAB size `[1, 1]`.
 * @throws RangeError if `x` is a ragged nested array.
 */
export function isscalar(x: unknown): boolean {
  const dims = matlabEffectiveDims('isscalar', x);
  if (dims === null) return false;
  return dims.length === 2 && dims[0] === 1 && dims[1] === 1;
}

/**
 * Determine whether `x` is a row vector (MATLAB size `1 × n`), matching MATLAB `isrow`.
 *
 * Returns `true` for scalars (`1 × 1`), non-empty 1-D arrays (`[1, 2, 3]`), 2-D row matrices
 * (`[[1, 2, 3]]`), and `1 × 0` empty rows (`[[]]`); returns `false` for `0 × 0` `[]`, multi-row
 * matrices, and 3-D+ arrays.
 *
 * @param x - Value to test.
 * @returns `true` if `x` has MATLAB size `[1, n]`.
 * @throws RangeError if `x` is a ragged nested array.
 */
export function isrow(x: unknown): boolean {
  const dims = matlabEffectiveDims('isrow', x);
  if (dims === null) return false;
  return dims.length === 2 && dims[0] === 1;
}

/**
 * Determine whether `x` is a column vector (MATLAB size `m × 1`), matching MATLAB `iscolumn`.
 *
 * Returns `true` for scalars (`1 × 1`), 1-element arrays (`[5]`), and 2-D column matrices
 * (`[[1], [2], [3]]`); returns `false` for multi-column rows, `0 × 0` `[]`, and 3-D+ arrays.
 *
 * @param x - Value to test.
 * @returns `true` if `x` has MATLAB size `[m, 1]`.
 * @throws RangeError if `x` is a ragged nested array.
 */
export function iscolumn(x: unknown): boolean {
  const dims = matlabEffectiveDims('iscolumn', x);
  if (dims === null) return false;
  return dims.length === 2 && dims[1] === 1;
}

/**
 * Determine whether `x` is a vector (MATLAB size `1 × n` or `m × 1`), matching MATLAB `isvector`.
 *
 * @param x - Value to test.
 * @returns `true` if `x` is a row or column vector (including scalars).
 * @throws RangeError if `x` is a ragged nested array.
 */
export function isvector(x: unknown): boolean {
  const dims = matlabEffectiveDims('isvector', x);
  if (dims === null) return false;
  return dims.length === 2 && (dims[0] === 1 || dims[1] === 1);
}

/**
 * Determine whether `x` is a 2-D array (`ndims(x) === 2`), matching MATLAB `ismatrix`.
 *
 * Unlike MathTS's object type-guard `isMatrix` (which checks for a `Matrix` instance),
 * `ismatrix` returns `true` for scalars, 1-D arrays, empty `[]`, and 2-D arrays/matrices
 * (as well as N-D arrays whose trailing dimensions beyond 2 are all `1`), and `false` for
 * 3-D+ arrays/tensors, `null`, `undefined`, and plain objects.
 *
 * @param x - Value to test.
 * @returns `true` if `x` has effective MATLAB rank `2`.
 * @throws RangeError if `x` is a ragged nested array.
 */
export function ismatrix(x: unknown): boolean {
  const dims = matlabEffectiveDims('ismatrix', x);
  if (dims === null) return false;
  return dims.length === 2;
}

// =============================================================================
// NumPy infinity predicates: isinf, isposinf, isneginf (rows 17, 38, 39)
// =============================================================================

/** Return true if a real number is `+Infinity` or `-Infinity`. */
function isRealInfinity(v: number): boolean {
  return !Number.isFinite(v) && !Number.isNaN(v);
}

/**
 * Test element-wise for positive or negative infinity, matching `numpy.isinf`.
 *
 * Supports real numbers, `Complex` values (true if either `re` or `im` is `±Infinity`),
 * nested arrays, TypedArrays, Matrices, and Tensors.
 *
 * @param x - Numeric or `Complex` scalar or array-like input.
 * @returns Boolean scalar or nested boolean array of the same shape.
 * @throws TypeError if `x` is `null`/`undefined` or contains non-numeric elements.
 * @throws RangeError if `x` is a ragged nested array.
 */
export function arrayIsinf(x: unknown): NestedValues<boolean> {
  const flat = toFlatNd('isinf', x);
  const vals = assertFlatNumericOrComplex('isinf', flat.data);
  const out = new Array<boolean>(vals.length);
  for (let i = 0; i < vals.length; i++) {
    const v = vals[i];
    out[i] = isComplex(v) ? isRealInfinity(v.re) || isRealInfinity(v.im) : isRealInfinity(v);
  }
  return reshapeFlat(flat.shape, out);
}

/**
 * Test element-wise for positive infinity (`+Infinity`), matching `numpy.isposinf`.
 *
 * Matching NumPy 2.5.5, `Complex` inputs throw a `TypeError` because signed infinity is
 * ambiguous on complex numbers.
 *
 * @param x - Real numeric scalar or array-like input.
 * @returns Boolean scalar or nested boolean array of the same shape.
 * @throws TypeError if `x` is `null`/`undefined` or contains `Complex`/non-numeric elements.
 * @throws RangeError if `x` is a ragged nested array.
 */
export function isposinf(x: ArrayOpsInput): NestedValues<boolean> {
  const flat = toFlatNd('isposinf', x);
  const nums = assertFlatRealNumbers('isposinf', flat.data);
  const out = new Array<boolean>(nums.length);
  for (let i = 0; i < nums.length; i++) {
    out[i] = nums[i] === Infinity;
  }
  return reshapeFlat(flat.shape, out);
}

/**
 * Test element-wise for negative infinity (`-Infinity`), matching `numpy.isneginf`.
 *
 * Matching NumPy 2.5.5, `Complex` inputs throw a `TypeError`.
 *
 * @param x - Real numeric scalar or array-like input.
 * @returns Boolean scalar or nested boolean array of the same shape.
 * @throws TypeError if `x` is `null`/`undefined` or contains `Complex`/non-numeric elements.
 * @throws RangeError if `x` is a ragged nested array.
 */
export function isneginf(x: ArrayOpsInput): NestedValues<boolean> {
  const flat = toFlatNd('isneginf', x);
  const nums = assertFlatRealNumbers('isneginf', flat.data);
  const out = new Array<boolean>(nums.length);
  for (let i = 0; i < nums.length; i++) {
    out[i] = nums[i] === -Infinity;
  }
  return reshapeFlat(flat.shape, out);
}

// =============================================================================
// NumPy complex/real predicates: iscomplex, iscomplexobj, isreal, isrealobj (rows 36, 37, 40, 41)
// =============================================================================

/** Return true if a scalar leaf has a non-zero imaginary part (NumPy `np.iscomplex`). */
function leafIsComplexValue(fn: string, v: unknown): boolean {
  if (isComplex(v)) return v.im !== 0;
  if (
    typeof v === 'number' ||
    typeof v === 'boolean' ||
    typeof v === 'bigint' ||
    isBigNumber(v) ||
    isFraction(v)
  ) {
    return false;
  }
  throw new TypeError(`${fn}: expected numeric or Complex elements, got ${describeValueType(v)}`);
}

/**
 * Test element-wise whether each element has a non-zero imaginary part, matching `numpy.iscomplex`.
 *
 * Unlike the type guard `isComplex`, `iscomplex(new Complex(1, 0))` returns `false` because
 * the imaginary part is zero, while `iscomplex([new Complex(1, 1), new Complex(1, 0), 4.5])`
 * returns `[true, false, false]`.
 *
 * @param x - Numeric or `Complex` scalar or array-like input.
 * @returns Boolean scalar or nested boolean array of the same shape.
 * @throws TypeError if `x` is `null`/`undefined` or contains non-numeric elements.
 * @throws RangeError if `x` is a ragged nested array.
 */
export function iscomplex(x: ArrayOpsInput): NestedValues<boolean> {
  const flat = toFlatNd('iscomplex', x);
  const out = new Array<boolean>(flat.data.length);
  for (let i = 0; i < flat.data.length; i++) {
    out[i] = leafIsComplexValue('iscomplex', flat.data[i]);
  }
  return reshapeFlat(flat.shape, out);
}

/**
 * Test element-wise whether each element is real-valued (zero imaginary part),
 * matching `numpy.isreal`.
 *
 * Returns `true` for real numbers and `Complex(re, 0)`, and `false` for `Complex` values
 * with non-zero (or `NaN`) imaginary part.
 *
 * @param x - Numeric or `Complex` scalar or array-like input.
 * @returns Boolean scalar or nested boolean array of the same shape.
 * @throws TypeError if `x` is `null`/`undefined` or contains non-numeric elements.
 * @throws RangeError if `x` is a ragged nested array.
 */
export function isreal(x: ArrayOpsInput): NestedValues<boolean> {
  const flat = toFlatNd('isreal', x);
  const out = new Array<boolean>(flat.data.length);
  for (let i = 0; i < flat.data.length; i++) {
    out[i] = !leafIsComplexValue('isreal', flat.data[i]);
  }
  return reshapeFlat(flat.shape, out);
}

/**
 * Check whether `x` is a complex type or an array containing any `Complex` object
 * (regardless of whether its imaginary part is zero), matching `numpy.iscomplexobj`.
 *
 * @param x - Scalar, array, TypedArray, Matrix, or Tensor to inspect.
 * @returns Single `boolean`: `true` if `x` is complex-typed or holds any `Complex` element.
 */
export function iscomplexobj(x: unknown): boolean {
  if (x === null || x === undefined) return false;
  if (isComplex(x)) return true;
  if (isTensorInput(x)) {
    const dt = 'dtype' in x ? (x as { dtype?: unknown }).dtype : undefined;
    if (dt === 'complex64' || dt === 'complex128') return true;
    return false;
  }
  if (isAnyNumericTypedArray(x)) return false;
  if (isArrayContainer(x)) {
    const flat = toFlatNd('iscomplexobj', x);
    for (let i = 0; i < flat.data.length; i++) {
      if (isComplex(flat.data[i])) return true;
    }
    return false;
  }
  return false;
}

/**
 * Return `true` if `x` is NOT a complex type or array of `Complex` objects
 * (`!iscomplexobj(x)`), matching `numpy.isrealobj`.
 *
 * @param x - Scalar, array, TypedArray, Matrix, or Tensor to inspect.
 * @returns Single `boolean` (`!iscomplexobj(x)`).
 */
export function isrealobj(x: unknown): boolean {
  return !iscomplexobj(x);
}

// =============================================================================
// MATLAB uniqueness predicates: allunique, numunique (rows 26, 45)
// =============================================================================

/** Build a canonical uniqueness key; every `NaN` gets a distinct key matching MATLAB. */
function uniqueElementKey(value: unknown, nextNanId: () => number): string {
  if (typeof value === 'number') {
    if (Number.isNaN(value)) return `nan:${nextNanId()}`;
    return `n:${value === 0 ? 0 : value}`;
  }
  if (isComplex(value)) {
    if (Number.isNaN(value.re) || Number.isNaN(value.im)) return `nan:${nextNanId()}`;
    const re = value.re === 0 ? 0 : value.re;
    const im = value.im === 0 ? 0 : value.im;
    return im === 0 ? `n:${re}` : `c:${re},${im}`;
  }
  if (isBigNumber(value)) {
    if (value.isNaN()) return `nan:${nextNanId()}`;
    return `n:${value.isZero() ? '0' : value.toString()}`;
  }
  if (isFraction(value)) {
    return `f:${value.numerator}/${value.denominator}`;
  }
  if (typeof value === 'string') return `s:${value.length}:${value}`;
  if (typeof value === 'boolean') return `b:${value ? 1 : 0}`;
  if (typeof value === 'bigint') return `bi:${value.toString()}`;
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  throw new TypeError(`unique: unsupported element type ${describeValueType(value)}`);
}

/** Shared uniqueness counter backing {@link allunique} and {@link numunique}. */
function countUniqueItems(
  fn: string,
  a: ArrayOpsInput,
  mode?: UniqueMode
): { uniqueCount: number; totalCount: number } {
  if (mode !== undefined) {
    if (typeof mode !== 'string') {
      throw new TypeError(`${fn}: mode must be 'rows'`);
    }
    if (mode !== 'rows') {
      throw new RangeError(`${fn}: unsupported mode '${mode}' (expected 'rows')`);
    }
  }
  const flat = toFlatNd(fn, a);
  let nanSeq = 0;
  const nextNanId = (): number => nanSeq++;

  if (mode === 'rows') {
    if (flat.shape.length !== 2) {
      throw new TypeError(`${fn}: 'rows' mode requires a 2-D array or Matrix`);
    }
    const [m, n] = flat.shape;
    const seen = new Set<string>();
    for (let i = 0; i < m; i++) {
      const parts = new Array<string>(n);
      for (let j = 0; j < n; j++) {
        parts[j] = uniqueElementKey(flat.data[i * n + j], nextNanId);
      }
      seen.add(parts.join('\x00'));
    }
    return { uniqueCount: seen.size, totalCount: m };
  }

  const seen = new Set<string>();
  for (let i = 0; i < flat.data.length; i++) {
    seen.add(uniqueElementKey(flat.data[i], nextNanId));
  }
  return { uniqueCount: seen.size, totalCount: flat.data.length };
}

/**
 * Determine if all elements (or all rows in `'rows'` mode) of an array are distinct,
 * matching MATLAB R2025a+ `allunique`.
 *
 * Matching MATLAB, each `NaN` instance is treated as distinct (`allunique([5, NaN, NaN]) === true`),
 * `-0` equals `+0`, and empty arrays return `true`.
 *
 * @param a - Input scalar, nested array, TypedArray, Matrix, or Tensor.
 * @param mode - Optional `'rows'` to test row uniqueness on a 2-D array/Matrix.
 * @returns `true` if all elements (or rows) are unique, else `false`.
 * @throws TypeError if `a` is `null`/`undefined`, elements are unsupported, or `'rows'` is used on non-2-D input.
 * @throws RangeError if `a` is ragged or `mode` is invalid.
 */
export function allunique(a: ArrayOpsInput, mode?: UniqueMode): boolean {
  const { uniqueCount, totalCount } = countUniqueItems('allunique', a, mode);
  return uniqueCount === totalCount;
}

/**
 * Count the number of unique elements (or unique rows in `'rows'` mode) in an array,
 * matching MATLAB R2025a+ `numunique`.
 *
 * Matching MATLAB, each `NaN` instance is counted as a distinct value
 * (`numunique([5, 8, NaN, NaN]) === 4`), `-0` equals `+0`, and empty arrays return `0`.
 *
 * @param a - Input scalar, nested array, TypedArray, Matrix, or Tensor.
 * @param mode - Optional `'rows'` to count unique rows of a 2-D array/Matrix.
 * @returns Non-negative integer count of distinct elements (or rows).
 * @throws TypeError if `a` is `null`/`undefined`, elements are unsupported, or `'rows'` is used on non-2-D input.
 * @throws RangeError if `a` is ragged or `mode` is invalid.
 */
export function numunique(a: ArrayOpsInput, mode?: UniqueMode): number {
  return countUniqueItems('numunique', a, mode).uniqueCount;
}

// =============================================================================
// MATLAB swapbytes (row 25)
// =============================================================================

const SWAP_SCRATCH = new ArrayBuffer(8);
const SWAP_VIEW = new DataView(SWAP_SCRATCH);

const VALID_SWAP_DTYPES: ReadonlySet<string> = new Set([
  'int8',
  'uint8',
  'int16',
  'uint16',
  'int32',
  'uint32',
  'float32',
  'float64',
  'int64',
  'uint64',
]);

/** Swap the bytes of a single numeric scalar according to `dtype`. */
function swapScalarNumber(v: number, dtype: SwapBytesDType): number {
  switch (dtype) {
    case 'int8':
      SWAP_VIEW.setInt8(0, v);
      return SWAP_VIEW.getInt8(0);
    case 'uint8':
      SWAP_VIEW.setUint8(0, v);
      return SWAP_VIEW.getUint8(0);
    case 'int16':
      SWAP_VIEW.setInt16(0, v, true);
      return SWAP_VIEW.getInt16(0, false);
    case 'uint16':
      SWAP_VIEW.setUint16(0, v, true);
      return SWAP_VIEW.getUint16(0, false);
    case 'int32':
      SWAP_VIEW.setInt32(0, v, true);
      return SWAP_VIEW.getInt32(0, false);
    case 'uint32':
      SWAP_VIEW.setUint32(0, v, true);
      return SWAP_VIEW.getUint32(0, false);
    case 'float32':
      SWAP_VIEW.setFloat32(0, v, true);
      return SWAP_VIEW.getFloat32(0, false);
    case 'float64':
      SWAP_VIEW.setFloat64(0, v, true);
      return SWAP_VIEW.getFloat64(0, false);
    case 'int64':
    case 'uint64':
      throw new TypeError(`swapbytes: dtype '${dtype}' requires bigint values`);
  }
}

/** Swap the bytes of a single 64-bit `bigint` value. */
function swapScalarBigInt(v: bigint, dtype: 'int64' | 'uint64'): bigint {
  if (dtype === 'int64') {
    SWAP_VIEW.setBigInt64(0, v, true);
    return SWAP_VIEW.getBigInt64(0, false);
  }
  SWAP_VIEW.setBigUint64(0, v, true);
  return SWAP_VIEW.getBigUint64(0, false);
}

/** Swap byte order of every element in a TypedArray, returning a fresh TypedArray of the same type. */
function swapTypedArray<T extends AnyNumericTypedArray>(arr: T): T {
  const bpe = arr.BYTES_PER_ELEMENT;
  const copy = new Uint8Array(arr.byteLength);
  const src = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
  if (bpe === 1) {
    copy.set(src);
  } else {
    for (let off = 0; off < src.length; off += bpe) {
      for (let j = 0; j < bpe; j++) {
        copy[off + j] = src[off + bpe - 1 - j];
      }
    }
  }
  const ctor = arr.constructor as new (buf: ArrayBuffer) => T;
  return new ctor(copy.buffer);
}

/**
 * Swap byte ordering (endianness) of numeric scalars, TypedArrays, or nested arrays,
 * matching MATLAB `swapbytes`.
 *
 * - For TypedArrays (`Int16Array`, `Uint16Array`, `Int32Array`, `Uint32Array`, `Float32Array`,
 *   `Float64Array`, `BigInt64Array`, `BigUint64Array`, and 1-byte views), swaps bytes in-width
 *   and returns a new TypedArray of the same type.
 * - For JS numbers, nested arrays, Matrices, or Tensors, swaps according to `dtype`
 *   (default `'float64'`, matching MATLAB `double`).
 * - Calling `swapbytes` twice is an involution on every finite value and TypedArray.
 *
 * @param x - Numeric scalar, `bigint`, TypedArray, nested array, Matrix, or Tensor.
 * @param dtype - Optional explicit storage type for plain JS numbers/arrays (default `'float64'`).
 * @returns Byte-swapped TypedArray, scalar, or nested array matching input structure.
 * @throws TypeError if `x` is `null`/`undefined` or contains non-numeric elements, or `dtype` is not a string.
 * @throws RangeError if `x` is ragged or `dtype` is unknown.
 */
export function swapbytes<T extends AnyNumericTypedArray>(x: T): T;
export function swapbytes(x: bigint, dtype?: 'int64' | 'uint64'): bigint;
export function swapbytes(x: number, dtype?: SwapBytesDType): number;
export function swapbytes(
  x: ArrayOpsInput,
  dtype?: SwapBytesDType
): AnyNumericTypedArray | NestedValues<number | bigint>;
export function swapbytes(
  x: ArrayOpsInput,
  dtype?: SwapBytesDType
): AnyNumericTypedArray | NestedValues<number | bigint> {
  if (x === null || x === undefined) {
    throw new TypeError('swapbytes: input must not be null or undefined');
  }
  if (dtype !== undefined) {
    if (typeof dtype !== 'string') {
      throw new TypeError('swapbytes: dtype must be a string');
    }
    if (!VALID_SWAP_DTYPES.has(dtype)) {
      throw new RangeError(`swapbytes: unsupported dtype '${dtype}'`);
    }
  }
  if (isAnyNumericTypedArray(x) && dtype === undefined) {
    return swapTypedArray(x);
  }
  if (typeof x === 'bigint') {
    const dt = dtype ?? 'int64';
    if (dt !== 'int64' && dt !== 'uint64') {
      throw new TypeError(
        `swapbytes: bigint input requires dtype 'int64' or 'uint64', got '${dt}'`
      );
    }
    return swapScalarBigInt(x, dt);
  }
  const dt: SwapBytesDType = dtype ?? 'float64';
  const flat = toFlatNd('swapbytes', x);
  if (dt === 'int64' || dt === 'uint64') {
    const out = new Array<bigint>(flat.data.length);
    for (let i = 0; i < flat.data.length; i++) {
      const v = flat.data[i];
      if (typeof v !== 'bigint') {
        throw new TypeError(
          `swapbytes: dtype '${dt}' requires bigint elements, got ${describeValueType(v)}`
        );
      }
      out[i] = swapScalarBigInt(v, dt);
    }
    return reshapeFlat(flat.shape, out);
  }
  const nums = assertFlatRealNumbers('swapbytes', flat.data);
  const out = new Array<number>(nums.length);
  for (let i = 0; i < nums.length; i++) {
    out[i] = swapScalarNumber(nums[i], dt);
  }
  return reshapeFlat(flat.shape, out);
}
