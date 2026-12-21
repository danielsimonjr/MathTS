import {
  assertNumberScalar,
  hasNaN,
  type ScientificVector,
  vectorCoordinates,
} from '@danielsimonjr/mathts-matrix/internal';
import { unaryVectorTransform } from '@danielsimonjr/mathts-geometry/internal';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { minFrom, quickSelectInPlace } from '@danielsimonjr/mathts-core/factory-substrate';
import { type StatisticScalar as f64, type StatisticIndex as i32 } from './helpers.js';

// =============================================================================
// Selection Algorithms
// =============================================================================

/**
 * Select the k-th smallest element from an array by quickselect. Average O(n) time, and at
 * most O(n log n) on any input: the selection is `quickSelectInPlace`, the one that `median`
 * and `quantileSeq` use.
 *
 * @param arrInput - Input array (not modified)
 * @param k - Zero-based index of the desired order statistic
 * @returns The k-th smallest element
 * @throws RangeError If the input contains a NaN or k is out of range
 */
export const quickSelect = /* @__PURE__ */ mathTyped('quickSelect', {
  'any, number': quickSelectValue,
}) as typeof quickSelectValue;

function quickSelectValue(arrInput: ScientificVector, k: i32): f64 {
  const arr = vectorCoordinates('quickSelect', arrInput);
  if (k < 0 || k >= arr.length) {
    throw new RangeError(`k=${k} is out of range for array of length ${arr.length}`);
  }
  if (hasNaN(arr)) throw new RangeError('quickSelect: input contains NaN');
  const a = new Float64Array(arr); // work on a copy
  return quickSelectInPlace(a, 0, a.length - 1, k);
}

/**
 * Find the median of an array in O(n) average time using quickselect.
 *
 * @param arrInput - Input array (not modified)
 * @returns The median value, or NaN for an empty array or an array that holds a NaN
 *   (quickselect has no order for NaN; `median` and `numpy.median` also give NaN)
 */
export const medianSelect = /* @__PURE__ */ mathTyped('medianSelect', {
  any: medianSelectValue,
}) as typeof medianSelectValue;

function medianSelectValue(arrInput: ScientificVector): f64 {
  const arr = vectorCoordinates('medianSelect', arrInput);
  const n: i32 = arr.length;
  if (n === 0) return NaN;
  const a = new Float64Array(n);
  let containsNaN = false;
  for (let i = 0; i < n; i++) {
    const value = arr[i];
    assertNumberScalar('medianSelect', value);
    containsNaN ||= Number.isNaN(value);
    a[i] = value;
  }
  if (containsNaN) return NaN;
  if (n === 1) return a[0];

  const mid: i32 = Math.floor(n / 2);
  if (n % 2 === 1) {
    return quickSelectInPlace(a, 0, n - 1, mid);
  }
  // For even length, average of two middle elements. After the select at `mid - 1`, the next
  // order statistic is the smallest value right of it.
  const lower = quickSelectInPlace(a, 0, n - 1, mid - 1);
  const upper = minFrom(a, mid);
  return (lower + upper) / 2;
}

/**
 * Find the k smallest elements from an array.
 *
 * @param arr - Input array (not modified)
 * @param k - Number of smallest elements to return
 * @returns Array of k smallest elements, sorted ascending
 * @throws RangeError If k is positive and the input contains a NaN
 */
export const minSelect = /* @__PURE__ */ unaryVectorTransform(
  'minSelect',
  (arr: number[], k: i32): number[] => {
    if (k <= 0) return [];
    if (hasNaN(arr)) throw new RangeError('minSelect: input contains NaN');
    if (k >= arr.length) return arr.slice().sort((a, b) => a - b);

    const a = new Float64Array(arr);
    // Partition around the k-th smallest
    quickSelectInPlace(a, 0, a.length - 1, k - 1);
    // Everything in a[0..k-1] is <= a[k-1], just sort that portion
    return Array.from(a.subarray(0, k).sort());
  },
  'number'
);

/**
 * Find the k largest elements from an array.
 *
 * @param arr - Input array (not modified)
 * @param k - Number of largest elements to return
 * @returns Array of k largest elements, sorted descending
 * @throws RangeError If k is positive and the input contains a NaN
 */
export const maxSelect = /* @__PURE__ */ unaryVectorTransform(
  'maxSelect',
  (arr: number[], k: i32): number[] => {
    if (k <= 0) return [];
    if (hasNaN(arr)) throw new RangeError('maxSelect: input contains NaN');
    if (k >= arr.length) return arr.slice().sort((a, b) => b - a);

    const a = new Float64Array(arr);
    // Partition around (n-k)-th smallest to get k largest at the end
    const pivot: i32 = a.length - k;
    quickSelectInPlace(a, 0, a.length - 1, pivot);
    return Array.from(a.subarray(pivot).sort()).reverse();
  },
  'number'
);
