/**
 * Array coercion, finiteness checking, contiguous buffer conversion, and deep-copy
 * utilities matching NumPy (`array`, `asarray`, `asarray_chkfinite`,
 * `ascontiguousarray`, `copy`) (`#1604`).
 */
import { assertAllocSize } from '../../shared/limits.js';
import {
  assertNonNegInt,
  assertOptionalBoolean,
  assertOptionalOptions,
  flattenValues,
  inferRectangularShape,
  isNumericTypedArray,
  unwrapToPlain,
  type ArrayCreationInput,
  type NumericTypedArray,
} from './helpers.js';

/** Options controlling copy behavior and minimum dimensionality for {@link array} and {@link asarray}. */
export interface ArrayCoercionOptions {
  /** Whether to copy plain JS array inputs (`true` by default for `array`, `false` for `asarray`). */
  readonly copy?: boolean;
  /** Minimum number of dimensions in the returned array (non-negative integer, default `0`). */
  readonly ndmin?: number;
}

/** Compute plain nesting depth (0 for scalar, 1 for 1-D array, etc.). */
function arrayRank(value: unknown): number {
  let rank = 0;
  let cur: unknown = value;
  while (Array.isArray(cur)) {
    rank++;
    if (cur.length === 0) break;
    cur = cur[0];
  }
  return rank;
}

/** Wrap a value in leading array dimensions until its nesting depth reaches `ndmin`. */
function ensureMinDims(value: unknown, ndmin: number): unknown[] {
  let out: unknown = Array.isArray(value) ? value : [value];
  let rank = arrayRank(out);
  while (rank < ndmin) {
    out = [out];
    rank++;
  }
  return Array.isArray(out) ? out : [out];
}

/** Shared implementation behind {@link array} and {@link asarray}. */
function coerceToArray(
  fn: string,
  a: unknown,
  defaultCopy: boolean,
  options?: ArrayCoercionOptions
): unknown[] {
  if (a === null || a === undefined) {
    throw new TypeError(`${fn}: input must not be null or undefined`);
  }
  const opts = assertOptionalOptions(fn, options);
  const shouldCopy = assertOptionalBoolean(fn, 'copy', opts?.copy, defaultCopy);
  const ndmin = opts?.ndmin === undefined ? 0 : assertNonNegInt(fn, 'ndmin', opts.ndmin);
  if (ndmin > 32) {
    throw new RangeError(`${fn}: ndmin (${ndmin}) must be at most 32`);
  }

  const plain = unwrapToPlain(a, shouldCopy);
  return ensureMinDims(plain, ndmin);
}

/**
 * Convert a scalar, TypedArray, matrix, tensor, or nested array to a plain JS array,
 * returning a fresh deep copy by default (matching `numpy.array`).
 *
 * Scalars are wrapped as a 1-element array `[a]` (or deeper when `ndmin > 1`).
 *
 * @param a - Input scalar, array, TypedArray, matrix, or tensor.
 * @param options - Optional `{ copy, ndmin }` settings (`copy` defaults to `true`).
 * @returns Plain nested JS array copy.
 * @throws TypeError if `a` is `null`/`undefined` or `options` is invalid.
 * @throws RangeError if `ndmin` is negative, non-integer, or exceeds `32`.
 */
export function array(a: ArrayCreationInput, options?: ArrayCoercionOptions): unknown[] {
  return coerceToArray('array', a, true, options);
}

/**
 * Convert a scalar, TypedArray, matrix, tensor, or nested array to a plain JS array,
 * avoiding a copy when `a` is already a plain nested JS array (matching `numpy.asarray`).
 *
 * When `a` is already a plain nested JS array containing no inner TypedArrays, matrices,
 * or tensors and `ndmin` is satisfied, `asarray(a)` returns `a` directly without copying.
 *
 * @param a - Input scalar, array, TypedArray, matrix, or tensor.
 * @param options - Optional `{ copy, ndmin }` settings (`copy` defaults to `false`).
 * @returns Plain nested JS array (reusing `a` when already plain and `copy !== true`).
 * @throws TypeError if `a` is `null`/`undefined` or `options` is invalid.
 * @throws RangeError if `ndmin` is negative, non-integer, or exceeds `32`.
 */
export function asarray(a: ArrayCreationInput, options?: ArrayCoercionOptions): unknown[] {
  return coerceToArray('asarray', a, false, options);
}

/** Recursively assert every leaf in a plain nested array is a finite number. */
function assertAllFinite(value: unknown): void {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      assertAllFinite(value[i]);
    }
    return;
  }
  if (typeof value !== 'number') {
    throw new TypeError('asarrayChkfinite: array elements must be numbers');
  }
  if (!Number.isFinite(value)) {
    throw new RangeError('asarrayChkfinite: array must not contain infs or NaNs');
  }
}

/**
 * Convert the input to a plain numeric JS array, throwing `RangeError` if any
 * element is `NaN` or `±Infinity`, matching `numpy.asarray_chkfinite`.
 *
 * @param a - Numeric scalar, array, TypedArray, matrix, or tensor.
 * @returns Plain nested JS array verified to contain only finite numbers.
 * @throws TypeError if `a` is `null`/`undefined` or contains non-numeric elements.
 * @throws RangeError if any element is `NaN`, `+Infinity`, or `-Infinity`.
 */
export function asarrayChkfinite(a: ArrayCreationInput): unknown[] {
  if (a === null || a === undefined) {
    throw new TypeError('asarrayChkfinite: input must not be null or undefined');
  }
  const result = asarray(a);
  assertAllFinite(result);
  return result;
}

/**
 * Return a contiguous row-major (C-order) `Float64Array` view or copy of the input,
 * matching `numpy.ascontiguousarray` for JavaScript's f64 storage model.
 *
 * - If `a` is already a `Float64Array`, returns `a` directly without copying.
 * - If `a` is another numeric TypedArray, converts via `new Float64Array(a)`.
 * - If `a` is a scalar, rectangular nested array, matrix, or tensor, flattens its
 *   numeric elements in row-major (C) order into a new `Float64Array`.
 *
 * @param a - Numeric scalar, array, TypedArray, matrix, or tensor.
 * @returns Contiguous C-order `Float64Array`.
 * @throws TypeError if `a` is `null`/`undefined` or contains non-numeric elements.
 * @throws RangeError if `a` is ragged or total element count exceeds allocation limits.
 */
export function ascontiguousarray(a: ArrayCreationInput): Float64Array {
  if (a === null || a === undefined) {
    throw new TypeError('ascontiguousarray: input must not be null or undefined');
  }
  if (a instanceof Float64Array) {
    return a;
  }
  if (isNumericTypedArray(a)) {
    assertAllocSize('ascontiguousarray', [a.length]);
    return new Float64Array(a);
  }
  if (typeof a === 'number') {
    return new Float64Array([a]);
  }

  const shape = inferRectangularShape('ascontiguousarray', a);
  assertAllocSize('ascontiguousarray', shape);
  const flat = flattenValues(a);
  assertAllocSize('ascontiguousarray', [flat.length]);
  const out = new Float64Array(flat.length);
  for (let i = 0; i < flat.length; i++) {
    const item = flat[i];
    if (typeof item !== 'number') {
      throw new TypeError('ascontiguousarray: array elements must be numbers');
    }
    out[i] = item;
  }
  return out;
}

/** Return an independent copy of a numeric TypedArray preserving its exact view type. */
function cloneTypedArray(view: NumericTypedArray): NumericTypedArray {
  if (view instanceof Float64Array) return new Float64Array(view);
  if (view instanceof Float32Array) return new Float32Array(view);
  if (view instanceof Int32Array) return new Int32Array(view);
  if (view instanceof Uint32Array) return new Uint32Array(view);
  if (view instanceof Int16Array) return new Int16Array(view);
  if (view instanceof Uint16Array) return new Uint16Array(view);
  if (view instanceof Int8Array) return new Int8Array(view);
  if (view instanceof Uint8Array) return new Uint8Array(view);
  return new Uint8ClampedArray(view);
}

/**
 * Return an independent deep copy of an array, TypedArray, matrix, tensor, or scalar,
 * matching `numpy.copy`.
 *
 * Also exported under the alias `copy`. TypedArray inputs return a fresh copy of the
 * same TypedArray class; nested arrays, matrices, and tensors return an independent
 * deep-copied plain JS array; scalars are returned directly.
 *
 * @param a - Input scalar, array, TypedArray, matrix, or tensor to copy.
 * @returns Independent deep copy of `a`.
 * @throws TypeError if `a` is `null` or `undefined`.
 */
export function copyArray(a: ArrayCreationInput): unknown {
  if (a === null || a === undefined) {
    throw new TypeError('copyArray: input must not be null or undefined');
  }
  if (isNumericTypedArray(a)) {
    assertAllocSize('copyArray', [a.length]);
    return cloneTypedArray(a);
  }
  return unwrapToPlain(a, true);
}
