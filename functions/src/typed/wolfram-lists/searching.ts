/**
 * Wolfram Language matching, searching, position, and selection primitives:
 * `Count` (`countMatches`), `Cases` (`cases`), `DeleteCases` (`deleteCases`),
 * `FirstCase` (`firstCase`), `Position` (`position`), `FirstPosition`
 * (`firstPosition`), `PositionIndex` (`positionIndex`), `PositionLargest`
 * (`positionLargest`), `PositionSmallest` (`positionSmallest`), and
 * `SelectFirst` (`selectFirst`) (`#1613`).
 */
import { assertNonNegInt } from '../array-creation/helpers.js';
import {
  assertArrayInput,
  assertFunctionInput,
  assertOptionalMaxCount,
  parseLevelSpec,
  StructuralBucketMap,
  wolframCanonicalCompare,
  wolframMatches,
  type WolframLevelSpec,
  type WolframMatcher,
} from './helpers.js';
import { isUpTo, type UpToSpec } from './primitives.js';

const LEVEL_ONE = { min: 1, max: 1 } as const;
const LEVEL_ALL = { min: 1, max: Number.POSITIVE_INFINITY } as const;

/**
 * Count elements in `list` matching `matcher` at `level`, matching Wolfram
 * `Count[list, pattern, levelspec?]` (default level `[1]`).
 *
 * Named `countMatches` so mathjs-compatible `count(x)` (total element count) remains unchanged.
 *
 * @param list - Input array.
 * @param matcher - Predicate `(value, index) => boolean`, `RegExp`, or value for deep equality.
 * @param level - Optional level specification (defaults to `[1]`).
 * @returns Non-negative count of matching elements.
 * @throws TypeError if `list` is not an array or `level` has an invalid type.
 * @throws RangeError if `level` contains negative or non-integer values.
 */
export function countMatches<T = unknown>(list: readonly T[], matcher: WolframMatcher<T>): number;
export function countMatches<T = unknown>(
  list: readonly T[],
  matcher: WolframMatcher<unknown>,
  level: WolframLevelSpec
): number;
export function countMatches<T = unknown>(
  list: readonly T[],
  matcher: WolframMatcher<never>,
  level?: WolframLevelSpec
): number {
  const arr = assertArrayInput<T>('countMatches', 'list', list);
  const { min, max } = parseLevelSpec('countMatches', level, LEVEL_ONE);

  let total = 0;
  const visit = (node: unknown, depth: number, index: number): void => {
    if (depth >= min && depth <= max) {
      if (wolframMatches(matcher as WolframMatcher, node, index)) {
        total++;
      }
    }
    if (Array.isArray(node) && depth < max) {
      for (let i = 0; i < node.length; i++) {
        visit(node[i], depth + 1, i);
      }
    }
  };

  visit(arr, 0, 0);
  return total;
}

/**
 * Return all elements of `list` matching `matcher` at `level` (up to `maxCount`),
 * matching Wolfram `Cases[list, pattern, levelspec?, n?]`.
 *
 * @param list - Input array.
 * @param matcher - Predicate `(value, index) => boolean`, `RegExp`, or value for deep equality.
 * @param level - Optional level specification (defaults to `[1]`).
 * @param maxCount - Optional maximum number of matches to return (defaults to `Infinity`).
 * @returns Array of matching elements in traversal order.
 * @throws TypeError if `list` is not an array or arguments have invalid types.
 * @throws RangeError if `level` or `maxCount` is invalid.
 */
export function cases<T = unknown>(
  list: readonly T[],
  matcher: WolframMatcher<T>,
  level?: 1 | readonly [1],
  maxCount?: number
): T[];
export function cases<T = unknown>(
  list: readonly T[],
  matcher: WolframMatcher<unknown>,
  level: WolframLevelSpec,
  maxCount?: number
): unknown[];
export function cases<T = unknown>(
  list: readonly T[],
  matcher: WolframMatcher<never>,
  level?: WolframLevelSpec,
  maxCount?: number
): unknown[] {
  const arr = assertArrayInput<T>('cases', 'list', list);
  const { min, max } = parseLevelSpec('cases', level, LEVEL_ONE);
  const limit = assertOptionalMaxCount('cases', 'maxCount', maxCount);

  const out: unknown[] = [];
  if (limit === 0) {
    return out;
  }

  const visit = (node: unknown, depth: number, index: number): void => {
    if (out.length >= limit) return;
    if (depth >= min && depth <= max) {
      if (wolframMatches(matcher as WolframMatcher, node, index)) {
        out.push(node);
        if (out.length >= limit) return;
      }
    }
    if (Array.isArray(node) && depth < max) {
      for (let i = 0; i < node.length; i++) {
        if (out.length >= limit) return;
        visit(node[i], depth + 1, i);
      }
    }
  };

  visit(arr, 0, 0);
  return out;
}

/**
 * Return a copy of `list` with elements matching `matcher` removed at `level` (up to `maxCount`),
 * matching Wolfram `DeleteCases[list, pattern, levelspec?, n?]`.
 *
 * @param list - Input array (not mutated).
 * @param matcher - Predicate `(value, index) => boolean`, `RegExp`, or value for deep equality.
 * @param level - Optional level specification (defaults to `[1]`).
 * @param maxCount - Optional maximum number of deletions (defaults to `Infinity`).
 * @returns New array with matching elements deleted.
 * @throws TypeError if `list` is not an array or arguments have invalid types.
 * @throws RangeError if `level` or `maxCount` is invalid.
 */
export function deleteCases<T = unknown>(
  list: readonly T[],
  matcher: WolframMatcher<T>,
  level?: 1 | readonly [1],
  maxCount?: number
): T[];
export function deleteCases<T = unknown>(
  list: readonly T[],
  matcher: WolframMatcher<unknown>,
  level: WolframLevelSpec,
  maxCount?: number
): T[];
export function deleteCases<T = unknown>(
  list: readonly T[],
  matcher: WolframMatcher<never>,
  level?: WolframLevelSpec,
  maxCount?: number
): T[] {
  const arr = assertArrayInput<T>('deleteCases', 'list', list);
  const { min, max } = parseLevelSpec('deleteCases', level, LEVEL_ONE);
  const limit = assertOptionalMaxCount('deleteCases', 'maxCount', maxCount);

  let removed = 0;
  const transform = (node: readonly unknown[], depth: number): unknown[] => {
    const childDepth = depth + 1;
    const out: unknown[] = [];
    for (let i = 0; i < node.length; i++) {
      const item = node[i];
      if (
        removed < limit &&
        childDepth >= min &&
        childDepth <= max &&
        wolframMatches(matcher as WolframMatcher, item, i)
      ) {
        removed++;
        continue;
      }
      if (Array.isArray(item) && childDepth < max) {
        out.push(transform(item, childDepth));
      } else {
        out.push(item);
      }
    }
    return out;
  };

  return transform(arr, 0) as T[];
}

/**
 * Return the first element of `list` matching `matcher` at `level`, or `defaultValue`
 * if none matches, matching Wolfram `FirstCase[list, pattern, default?, levelspec?]`.
 *
 * @param list - Input array.
 * @param matcher - Predicate `(value, index) => boolean`, `RegExp`, or value for deep equality.
 * @param defaultValue - Value returned when no match is found (defaults to `undefined`).
 * @param level - Optional level specification (defaults to `[1]`).
 * @returns First matching element, or `defaultValue`.
 * @throws TypeError if `list` is not an array or `level` has an invalid type.
 * @throws RangeError if `level` is invalid.
 */
export function firstCase<T = unknown, D = undefined>(
  list: readonly T[],
  matcher: WolframMatcher<T>,
  defaultValue?: D,
  level?: 1 | readonly [1]
): T | D;
export function firstCase<T = unknown, D = undefined>(
  list: readonly T[],
  matcher: WolframMatcher<unknown>,
  defaultValue: D,
  level: WolframLevelSpec
): unknown | D;
export function firstCase<T = unknown, D = undefined>(
  list: readonly T[],
  matcher: WolframMatcher<never>,
  defaultValue?: D,
  level?: WolframLevelSpec
): unknown {
  const found = cases(list, matcher as WolframMatcher<unknown>, level ?? 1, 1);
  return found.length > 0 ? found[0] : defaultValue;
}

/**
 * Return the 0-based index paths of all elements in `list` matching `matcher` at `level`,
 * matching Wolfram `Position[list, pattern, levelspec?, n?]` (default searches all levels `>= 1`).
 *
 * Output paths (`number[][]`) compose directly with `extract`, `deleteAt`, `replacePart`,
 * `mapAt`, `flattenAt`, and `subsetMap`.
 *
 * @param list - Input array.
 * @param matcher - Predicate `(value, index) => boolean`, `RegExp`, or value for deep equality.
 * @param level - Optional level specification (defaults to `'all'`, i.e., `[1, Infinity]`).
 * @param maxCount - Optional maximum number of positions to return (defaults to `Infinity`).
 * @returns Array of 0-based index paths `number[][]`.
 * @throws TypeError if `list` is not an array or arguments have invalid types.
 * @throws RangeError if `level` or `maxCount` is invalid.
 */
export function position<T = unknown>(
  list: readonly T[],
  matcher: WolframMatcher<T>,
  level?: WolframLevelSpec,
  maxCount?: number
): number[][] {
  const arr = assertArrayInput<T>('position', 'list', list);
  const { min, max } = parseLevelSpec('position', level, LEVEL_ALL);
  const limit = assertOptionalMaxCount('position', 'maxCount', maxCount);

  const out: number[][] = [];
  if (limit === 0) {
    return out;
  }

  const path: number[] = [];
  const visit = (node: unknown, depth: number, index: number): void => {
    if (out.length >= limit) return;
    if (depth >= min && depth <= max) {
      if (wolframMatches(matcher as WolframMatcher, node, index)) {
        out.push(path.slice());
        if (out.length >= limit) return;
      }
    }
    if (Array.isArray(node) && depth < max) {
      for (let i = 0; i < node.length; i++) {
        if (out.length >= limit) return;
        path.push(i);
        visit(node[i], depth + 1, i);
        path.pop();
      }
    }
  };

  visit(arr, 0, 0);
  return out;
}

/**
 * Return the first 0-based index path in `list` matching `matcher` at `level`, or
 * `defaultValue` if none matches, matching Wolfram `FirstPosition[list, pattern, default?, levelspec?]`.
 *
 * @param list - Input array.
 * @param matcher - Predicate `(value, index) => boolean`, `RegExp`, or value for deep equality.
 * @param defaultValue - Value returned when no match is found (defaults to `undefined`).
 * @param level - Optional level specification (defaults to `'all'`).
 * @returns First matching index path `number[]`, or `defaultValue`.
 * @throws TypeError if `list` is not an array or `level` has an invalid type.
 * @throws RangeError if `level` is invalid.
 */
export function firstPosition<T = unknown, D = undefined>(
  list: readonly T[],
  matcher: WolframMatcher<T>,
  defaultValue?: D,
  level?: WolframLevelSpec
): number[] | D {
  const found = position(list, matcher, level, 1);
  return found.length > 0 ? found[0] : (defaultValue as D);
}

/**
 * Build a `Map` from each distinct element in `list` to the sorted array of 0-based
 * indices where it occurs, matching Wolfram `PositionIndex[list]`.
 *
 * @param list - Input array.
 * @returns `Map<T, number[]>` in first-appearance order.
 * @throws TypeError if `list` is not an array.
 */
export function positionIndex<T>(list: readonly T[]): Map<T, number[]> {
  const arr = assertArrayInput<T>('positionIndex', 'list', list);
  const buckets = new StructuralBucketMap<T, number[]>();
  for (let i = 0; i < arr.length; i++) {
    const item = arr[i];
    const indices = buckets.get(item);
    if (indices !== undefined) {
      indices.push(i);
    } else {
      buckets.set(item, [i]);
    }
  }
  const out = new Map<T, number[]>();
  const entries = buckets.entries();
  for (let i = 0; i < entries.length; i++) {
    out.set(entries[i].key, entries[i].value);
  }
  return out;
}

/** Shared core for `positionLargest` and `positionSmallest`. */
function findExtremePositions<T>(
  fn: string,
  list: readonly T[],
  findLargest: boolean,
  countSpec?: number | UpToSpec,
  compare?: (a: T, b: T) => number
): number[] {
  const arr = assertArrayInput<T>(fn, 'list', list);
  if (compare !== undefined) {
    assertFunctionInput(fn, 'compare', compare);
  }

  // Reject NaN values when using default ordering so callers never get a silent wrong extremum.
  if (compare === undefined) {
    for (let i = 0; i < arr.length; i++) {
      const v = arr[i];
      if (typeof v === 'number' && Number.isNaN(v)) {
        throw new RangeError(`${fn}: cannot order NaN at index ${i}`);
      }
    }
  }

  const cmp = (a: T, b: T): number => (compare ? compare(a, b) : wolframCanonicalCompare(a, b));

  if (countSpec === undefined) {
    if (arr.length === 0) return [];
    let bestVal = arr[0];
    let bestIndices: number[] = [0];
    for (let i = 1; i < arr.length; i++) {
      const rel = cmp(arr[i], bestVal);
      const isBetter = findLargest ? rel > 0 : rel < 0;
      if (isBetter) {
        bestVal = arr[i];
        bestIndices = [i];
      } else if (rel === 0) {
        bestIndices.push(i);
      }
    }
    return bestIndices;
  }

  let k: number;
  if (isUpTo(countSpec)) {
    k = Math.min(arr.length, countSpec.count);
  } else {
    const n = assertNonNegInt(fn, 'n', countSpec);
    if (n > arr.length) {
      throw new RangeError(`${fn}: requested ${n} positions from list of length ${arr.length}`);
    }
    k = n;
  }

  if (k === 0) {
    return [];
  }

  const indices = new Array<number>(arr.length);
  for (let i = 0; i < arr.length; i++) {
    indices[i] = i;
  }
  indices.sort((ia, ib) => {
    const rel = cmp(arr[ia], arr[ib]);
    if (rel !== 0) return findLargest ? -rel : rel;
    return ia - ib;
  });
  return indices.slice(0, k);
}

/**
 * Return the 0-based index(es) of the largest element(s) in `list`, matching Wolfram
 * `PositionLargest[list]` (all ties) and `PositionLargest[list, n]` / `PositionLargest[list, UpTo[n]]`.
 *
 * @param list - Input array.
 * @param n - Optional count (or `upTo(n)`) of largest positions to return in descending value order.
 * @param compare - Optional custom ascending comparator `(a, b) => number`.
 * @returns Array of 0-based indices.
 * @throws TypeError if `list` is not an array or arguments have invalid types.
 * @throws RangeError if `list` contains `NaN` (under default ordering) or fixed `n > list.length`.
 */
export function positionLargest<T>(
  list: readonly T[],
  n?: number | UpToSpec,
  compare?: (a: T, b: T) => number
): number[] {
  return findExtremePositions('positionLargest', list, true, n, compare);
}

/**
 * Return the 0-based index(es) of the smallest element(s) in `list`, matching Wolfram
 * `PositionSmallest[list]` (all ties) and `PositionSmallest[list, n]` / `PositionSmallest[list, UpTo[n]]`.
 *
 * @param list - Input array.
 * @param n - Optional count (or `upTo(n)`) of smallest positions to return in ascending value order.
 * @param compare - Optional custom ascending comparator `(a, b) => number`.
 * @returns Array of 0-based indices.
 * @throws TypeError if `list` is not an array or arguments have invalid types.
 * @throws RangeError if `list` contains `NaN` (under default ordering) or fixed `n > list.length`.
 */
export function positionSmallest<T>(
  list: readonly T[],
  n?: number | UpToSpec,
  compare?: (a: T, b: T) => number
): number[] {
  return findExtremePositions('positionSmallest', list, false, n, compare);
}

/**
 * Return the first element of `list` for which `pred(value, index)` returns truthy,
 * or `defaultValue` if none matches, matching Wolfram `SelectFirst[list, crit, default?]`.
 *
 * @param list - Input array.
 * @param pred - Predicate called with `(value, index)`.
 * @param defaultValue - Optional fallback when no element satisfies `pred` (defaults to `undefined`).
 * @returns First matching element, or `defaultValue`.
 * @throws TypeError if `list` is not an array or `pred` is not a function.
 */
export function selectFirst<T, D = undefined>(
  list: readonly T[],
  pred: (value: T, index: number) => boolean,
  defaultValue?: D
): T | D {
  const arr = assertArrayInput<T>('selectFirst', 'list', list);
  assertFunctionInput('selectFirst', 'pred', pred);
  for (let i = 0; i < arr.length; i++) {
    if (pred(arr[i], i)) {
      return arr[i];
    }
  }
  return defaultValue as D;
}
