/**
 * List functions that treat arrays as sets of distinct elements (#1664): `subsetQ`,
 * `symmetricDifference` and `uniqueElements`.
 *
 * Elements are equal when they are structurally equal, so nested arrays and MathTS numbers
 * work. `setIsSubset` and `setSymDifference` keep the mathjs multiset meaning.
 *
 * @packageDocumentation
 */

import { StructuralBucketMap } from '../typed/wolfram-lists/helpers.js';
import { containsAll, deleteDuplicates, naturalOrder } from './predicates.js';

/** Validate an array of arrays. */
function assertLists<T>(lists: unknown, fnName: string): readonly (readonly T[])[] {
  if (!Array.isArray(lists) || !lists.every((l) => Array.isArray(l))) {
    throw new TypeError(`${fnName}: every list must be an array`);
  }
  return lists;
}

/** Number of lists that each distinct element is in. */
function countLists<T>(lists: readonly (readonly T[])[]): StructuralBucketMap<T, number> {
  const counts = new StructuralBucketMap<T, number>();
  for (const list of lists) {
    for (const x of deleteDuplicates(list)) counts.set(x, (counts.get(x) ?? 0) + 1);
  }
  return counts;
}

/**
 * Test whether `list2` is a subset of `list1` (Wolfram `SubsetQ[list1, list2]`).
 *
 * The superset comes first, unlike in `setIsSubset(a, b)`, and repeated elements do not matter.
 *
 * @param list1 - Candidate superset
 * @param list2 - Candidate subset
 * @param test - Optional equality predicate
 * @returns `true` if every element of `list2` is in `list1`
 * @throws TypeError If a list is not an array or `test` is not a function
 * @example
 * ```typescript
 * subsetQ([1, 2, 3], [3, 1, 1]); // true
 * ```
 */
export function subsetQ<T>(
  list1: readonly T[],
  list2: readonly T[],
  test?: (a: T, b: T) => boolean
): boolean {
  assertLists([list1, list2], 'subsetQ');
  return containsAll(list1, list2, test);
}

/**
 * Symmetric difference of any number of lists (Wolfram `SymmetricDifference`): the distinct
 * elements that are in an odd number of the lists, in canonical (ascending) order.
 *
 * @param lists - Arrays; repeats inside one list count once
 * @returns Sorted array of distinct elements
 * @throws TypeError If an argument is not an array
 * @example
 * ```typescript
 * symmetricDifference([1, 2, 3], [2, 3, 4]); // [1, 4]
 * ```
 */
export function symmetricDifference<T>(...lists: readonly (readonly T[])[]): T[] {
  const counts = countLists(assertLists<T>(lists, 'symmetricDifference'));
  const out: T[] = [];
  for (const { key, value } of counts.entries()) if (value % 2 === 1) out.push(key);
  return out.sort(naturalOrder);
}

/**
 * For each list, the distinct elements that are in no other list (Wolfram `UniqueElements`).
 *
 * @param lists - Array of arrays
 * @param test - Optional equality predicate
 * @returns One array for each list, in order of first appearance
 * @throws TypeError If `lists` is not an array of arrays or `test` is not a function
 * @example
 * ```typescript
 * uniqueElements([[1, 1, 2, 3], [2, 4], [3, 5]]); // [[1], [4], [5]]
 * ```
 */
export function uniqueElements<T>(
  lists: readonly (readonly T[])[],
  test?: (a: T, b: T) => boolean
): T[][] {
  const arrays = assertLists<T>(lists, 'uniqueElements');
  if (test !== undefined && typeof test !== 'function') {
    throw new TypeError('uniqueElements: test must be a function');
  }
  if (test === undefined) {
    const counts = countLists(arrays);
    return arrays.map((list) => deleteDuplicates(list).filter((x) => counts.get(x) === 1));
  }
  return arrays.map((list, i) => {
    const others = arrays.filter((_, k) => k !== i).flat() as T[];
    return deleteDuplicates(list, test).filter((x) => !others.some((y) => test(x, y)));
  });
}
