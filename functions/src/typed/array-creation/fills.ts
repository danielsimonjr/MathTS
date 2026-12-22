/**
 * Shaped fill array creators matching NumPy (`full`, `empty`, `full_like`,
 * `ones_like`, `zeros_like`, `empty_like`) (`#1604`).
 */
import { assertAllocSize } from '../../shared/limits.js';
import {
  assertShape,
  fillNested,
  inferRectangularShape,
  type ArrayCreationInput,
  type NestedValues,
} from './helpers.js';

/**
 * Return a new nested array of given `shape` filled with `fillValue`,
 * matching `numpy.full`.
 *
 * @param shape - Output shape as a non-negative integer (1-D) or array of non-negative integers.
 * @param fillValue - Constant value to fill every element with.
 * @returns Nested array of shape `shape` filled with `fillValue` (or `fillValue` for `shape = []`).
 * @throws TypeError if `shape` is not a number or array of numbers.
 * @throws RangeError if any dimension is negative/non-integer or total size exceeds allocation limits.
 */
export function full<T>(shape: number | readonly number[], fillValue: T): NestedValues<T> {
  const dims = assertShape('full', shape);
  return fillNested(dims, fillValue);
}

/**
 * Return a new numeric nested array of given `shape`, matching `numpy.empty`.
 *
 * JavaScript does not expose uninitialized memory, so entries are deterministically
 * zero-filled (`0`).
 *
 * @param shape - Output shape as a non-negative integer (1-D) or array of non-negative integers.
 * @returns Zero-filled numeric nested array of shape `shape` (or `0` for `shape = []`).
 * @throws TypeError if `shape` is not a number or array of numbers.
 * @throws RangeError if any dimension is negative/non-integer or total size exceeds allocation limits.
 */
export function empty(shape: number | readonly number[]): NestedValues<number> {
  const dims = assertShape('empty', shape);
  return fillNested(dims, 0);
}

/**
 * Return a full array with the same shape as `a`, filled with `fillValue`,
 * matching `numpy.full_like`.
 *
 * Accepts nested JS arrays, TypedArrays, MathTS matrices (`toArray`/`size`),
 * tensors (`shape`/`toNested`), and scalars.
 *
 * @param a - Prototype array, matrix, tensor, TypedArray, or scalar whose shape is matched.
 * @param fillValue - Constant value to fill every element with.
 * @returns Nested array with the same shape as `a` filled with `fillValue`.
 * @throws TypeError if `a` is `null` or `undefined`.
 * @throws RangeError if `a` is a ragged nested array or its shape exceeds allocation limits.
 */
export function fullLike<T>(a: ArrayCreationInput, fillValue: T): NestedValues<T> {
  const dims = inferRectangularShape('fullLike', a);
  assertAllocSize('fullLike', dims);
  return fillNested(dims, fillValue);
}

/**
 * Return an array of ones (`1`) with the same shape as `a`, matching `numpy.ones_like`.
 *
 * @param a - Prototype array, matrix, tensor, TypedArray, or scalar whose shape is matched.
 * @returns Nested numeric array of ones with the same shape as `a`.
 * @throws TypeError if `a` is `null` or `undefined`.
 * @throws RangeError if `a` is a ragged nested array or its shape exceeds allocation limits.
 */
export function onesLike(a: ArrayCreationInput): NestedValues<number> {
  const dims = inferRectangularShape('onesLike', a);
  assertAllocSize('onesLike', dims);
  return fillNested(dims, 1);
}

/**
 * Return an array of zeros (`0`) with the same shape as `a`, matching `numpy.zeros_like`.
 *
 * @param a - Prototype array, matrix, tensor, TypedArray, or scalar whose shape is matched.
 * @returns Nested numeric array of zeros with the same shape as `a`.
 * @throws TypeError if `a` is `null` or `undefined`.
 * @throws RangeError if `a` is a ragged nested array or its shape exceeds allocation limits.
 */
export function zerosLike(a: ArrayCreationInput): NestedValues<number> {
  const dims = inferRectangularShape('zerosLike', a);
  assertAllocSize('zerosLike', dims);
  return fillNested(dims, 0);
}

/**
 * Return a new zero-filled array with the same shape as `a`, matching `numpy.empty_like`.
 *
 * JavaScript does not expose uninitialized memory, so entries are deterministically
 * zero-filled (`0`).
 *
 * @param a - Prototype array, matrix, tensor, TypedArray, or scalar whose shape is matched.
 * @returns Zero-filled nested numeric array with the same shape as `a`.
 * @throws TypeError if `a` is `null` or `undefined`.
 * @throws RangeError if `a` is a ragged nested array or its shape exceeds allocation limits.
 */
export function emptyLike(a: ArrayCreationInput): NestedValues<number> {
  const dims = inferRectangularShape('emptyLike', a);
  assertAllocSize('emptyLike', dims);
  return fillNested(dims, 0);
}
