/**
 * Wolfram Language grouping, deduplication, and sequence pattern operations:
 * `Gather` (`gather`), `GatherBy` (`gatherBy`), `GroupBy` (`groupBy`),
 * `DeleteDuplicatesBy` (`deleteDuplicatesBy`), `DeleteElements` (`deleteElements`),
 * `SequenceReplace` (`sequenceReplace`), and `SequenceSplit` (`sequenceSplit`)
 * (`#1613`).
 */
import { assertInt } from '../array-creation/helpers.js';
import {
  assertArrayInput,
  assertFunctionInput,
  assertOptionalMaxCount,
  assertPositiveInt,
  StructuralBucketMap,
  wolframMatches,
  type WolframMatcher,
} from './helpers.js';
import { isNothing, isSplice } from './primitives.js';

/** Non-empty contiguous subsequence matcher array for {@link sequenceSplit} and {@link sequenceReplace}. */
export type WolframSequencePattern<T = unknown> = readonly WolframMatcher<T>[];

/** Replacement value or callback receiving `(matchedSubsequence, startIndex)`. */
export type WolframSequenceReplacement<T = unknown, R = unknown> =
  R | ((matched: T[], startIndex: number) => R);

/** Single `[pattern, replacement]` rule for {@link sequenceReplace}. */
export type WolframSequenceRule<T = unknown, R = unknown> = readonly [
  WolframSequencePattern<T>,
  WolframSequenceReplacement<T, R>,
];

/**
 * Group elements of `list` into sublists of equal elements (or elements satisfying `sameTest`),
 * preserving the order of first appearance, matching Wolfram `Gather[list, test?]`.
 *
 * Exported publicly as `gather` (leaving `tensor.gather` untouched).
 *
 * @param list - Input array.
 * @param sameTest - Optional binary equivalence predicate `(representative, candidate) => boolean`.
 * @returns Array of groups in order of first appearance.
 * @throws TypeError if `list` is not an array or `sameTest` is provided and not a function.
 */
export function listGather<T>(list: readonly T[], sameTest?: (a: T, b: T) => boolean): T[][] {
  const arr = assertArrayInput<T>('gather', 'list', list);
  if (sameTest !== undefined) {
    assertFunctionInput('gather', 'sameTest', sameTest);
    const groups: T[][] = [];
    for (let i = 0; i < arr.length; i++) {
      const item = arr[i];
      let placed = false;
      for (let g = 0; g < groups.length; g++) {
        if (sameTest(groups[g][0], item)) {
          groups[g].push(item);
          placed = true;
          break;
        }
      }
      if (!placed) {
        groups.push([item]);
      }
    }
    return groups;
  }

  const buckets = new StructuralBucketMap<T, T[]>();
  for (let i = 0; i < arr.length; i++) {
    const item = arr[i];
    const bucket = buckets.get(item);
    if (bucket !== undefined) {
      bucket.push(item);
    } else {
      buckets.set(item, [item]);
    }
  }
  return buckets.entries().map((e) => e.value);
}

/** Single-level implementation of {@link gatherBy}. */
function gatherBySingle<T>(arr: readonly T[], fn: (value: T, index: number) => unknown): T[][] {
  const buckets = new StructuralBucketMap<unknown, T[]>();
  for (let i = 0; i < arr.length; i++) {
    const item = arr[i];
    const key = fn(item, i);
    const bucket = buckets.get(key);
    if (bucket !== undefined) {
      bucket.push(item);
    } else {
      buckets.set(key, [item]);
    }
  }
  return buckets.entries().map((e) => e.value);
}

/**
 * Group elements of `list` by equal values of `keyFn` (or nested key function pipeline
 * `[f1, f2, ...]`), preserving first-appearance order, matching Wolfram `GatherBy[list, f]`.
 *
 * @param list - Input array.
 * @param keyFn - Key function `(value, index) => key` or non-empty array of key functions.
 * @returns Array of grouped sublists (nested when multiple key functions are passed).
 * @throws TypeError if `list` is not an array or `keyFn` is invalid.
 * @throws RangeError if an empty key function array is passed.
 */
export function gatherBy<T>(list: readonly T[], keyFn: (value: T, index: number) => unknown): T[][];
export function gatherBy<T>(
  list: readonly T[],
  keyFns: readonly ((value: T, index: number) => unknown)[]
): unknown[];
export function gatherBy<T>(
  list: readonly T[],
  keyFn: ((value: T, index: number) => unknown) | readonly ((value: T, index: number) => unknown)[]
): unknown[] {
  const arr = assertArrayInput<T>('gatherBy', 'list', list);

  if (Array.isArray(keyFn)) {
    if (keyFn.length === 0) {
      throw new RangeError('gatherBy: key function array must not be empty');
    }
    for (let i = 0; i < keyFn.length; i++) {
      assertFunctionInput('gatherBy', `keyFn[${i}]`, keyFn[i]);
    }
    const groups = gatherBySingle(arr, keyFn[0]);
    if (keyFn.length === 1) {
      return groups;
    }
    const rest = keyFn.slice(1);
    return groups.map((group) => gatherBy(group, rest));
  }

  const fn = assertFunctionInput('gatherBy', 'keyFn', keyFn) as (
    value: T,
    index: number
  ) => unknown;
  return gatherBySingle(arr, fn);
}

/**
 * Group elements of `list` into a `Map` keyed by `keyFn(value, index)`, optionally reducing
 * each group with `reducer`, matching Wolfram `GroupBy[list, f]` and `GroupBy[list, f, red]`.
 *
 * Returns a `Map` (preserving insertion order and exact key types without prototype-key collisions).
 *
 * @param list - Input array.
 * @param keyFn - Key extractor called with `(value, index)`.
 * @param reducer - Optional function transforming each group array `T[]` into `R`.
 * @returns `Map` from each distinct key to its group array (or reduced value).
 * @throws TypeError if `list` is not an array or `keyFn` / `reducer` is not a function.
 */
export function groupBy<T, K>(
  list: readonly T[],
  keyFn: (value: T, index: number) => K
): Map<K, T[]>;
export function groupBy<T, K, R>(
  list: readonly T[],
  keyFn: (value: T, index: number) => K,
  reducer: (group: T[], key: K) => R
): Map<K, R>;
export function groupBy<T, K, R = T[]>(
  list: readonly T[],
  keyFn: (value: T, index: number) => K,
  reducer?: (group: T[], key: K) => R
): Map<K, T[] | R> {
  const arr = assertArrayInput<T>('groupBy', 'list', list);
  assertFunctionInput('groupBy', 'keyFn', keyFn);
  if (reducer !== undefined) {
    assertFunctionInput('groupBy', 'reducer', reducer);
  }

  const buckets = new StructuralBucketMap<K, T[]>();
  for (let i = 0; i < arr.length; i++) {
    const item = arr[i];
    const key = keyFn(item, i);
    const existing = buckets.get(key);
    if (existing !== undefined) {
      existing.push(item);
    } else {
      buckets.set(key, [item]);
    }
  }

  const out = new Map<K, T[] | R>();
  const entries = buckets.entries();
  for (let i = 0; i < entries.length; i++) {
    const { key, value } = entries[i];
    out.set(key, reducer ? reducer(value, key) : value);
  }
  return out;
}

/**
 * Remove duplicate elements from `list` whose `keyFn(value, index)` has already appeared,
 * keeping the first occurrence, matching Wolfram `DeleteDuplicatesBy[list, f]`.
 *
 * @param list - Input array.
 * @param keyFn - Key function called with `(value, index)`.
 * @returns New deduplicated array preserving original order.
 * @throws TypeError if `list` is not an array or `keyFn` is not a function.
 */
export function deleteDuplicatesBy<T>(
  list: readonly T[],
  keyFn: (value: T, index: number) => unknown
): T[] {
  const arr = assertArrayInput<T>('deleteDuplicatesBy', 'list', list);
  assertFunctionInput('deleteDuplicatesBy', 'keyFn', keyFn);

  const seen = new StructuralBucketMap<unknown, true>();
  const out: T[] = [];
  for (let i = 0; i < arr.length; i++) {
    const item = arr[i];
    const key = keyFn(item, i);
    if (!seen.has(key)) {
      seen.set(key, true);
      out.push(item);
    }
  }
  return out;
}

/**
 * Delete occurrences of specified elements from `list`, matching Wolfram
 * `DeleteElements[list, elems]` and `DeleteElements[list, n -> elems]`.
 *
 * - 2-arg array form: removes all occurrences of every element in `elements`.
 * - 3-arg form with `maxPerElement`: removes at most `|maxPerElement|` occurrences of each
 *   target element (positive deletes from the left; negative deletes from the right; `0` deletes none).
 * - `Map` form: maps each target element to its individual deletion count (positive from left,
 *   negative from right, `Infinity` for all).
 *
 * @param list - Input array (not mutated).
 * @param elements - Array of target elements or `Map<element, maxCount>`.
 * @param maxPerElement - Optional per-element deletion limit (default `Infinity`).
 * @returns New array with matching elements removed.
 * @throws TypeError if `list` is not an array or `elements` is neither an array nor a `Map`.
 * @throws RangeError if a deletion count is `NaN` or a non-integer finite number.
 */
export function listDeleteElements<T>(
  list: readonly T[],
  elements: readonly unknown[] | ReadonlyMap<unknown, number>,
  maxPerElement?: number
): T[] {
  const arr = assertArrayInput<T>('deleteElements', 'list', list);

  const quotas = new StructuralBucketMap<unknown, number>();
  if (elements instanceof Map) {
    if (maxPerElement !== undefined) {
      throw new TypeError('deleteElements: maxPerElement cannot be combined with a Map spec');
    }
    for (const [key, rawCount] of elements.entries()) {
      if (rawCount === Number.POSITIVE_INFINITY || rawCount === Number.NEGATIVE_INFINITY) {
        quotas.set(key, rawCount);
      } else {
        quotas.set(key, assertInt('deleteElements', 'count', rawCount));
      }
    }
  } else if (Array.isArray(elements)) {
    let limit = Number.POSITIVE_INFINITY;
    if (maxPerElement !== undefined && maxPerElement !== Number.POSITIVE_INFINITY) {
      if (maxPerElement === Number.NEGATIVE_INFINITY) {
        limit = Number.NEGATIVE_INFINITY;
      } else {
        limit = assertInt('deleteElements', 'maxPerElement', maxPerElement);
      }
    }
    for (let i = 0; i < elements.length; i++) {
      quotas.set(elements[i], limit);
    }
  } else {
    throw new TypeError('deleteElements: elements must be an array or a Map');
  }

  const removeMask = new Uint8Array(arr.length);

  // Pass 1: positive limits (delete from left).
  const leftRemaining = new StructuralBucketMap<unknown, number>();
  for (const { key, value } of quotas.entries()) {
    if (value > 0) {
      leftRemaining.set(key, value);
    }
  }
  for (let i = 0; i < arr.length; i++) {
    const rem = leftRemaining.get(arr[i]);
    if (rem !== undefined && rem > 0) {
      removeMask[i] = 1;
      if (Number.isFinite(rem)) {
        leftRemaining.set(arr[i], rem - 1);
      }
    }
  }

  // Pass 2: negative limits (delete from right).
  const rightRemaining = new StructuralBucketMap<unknown, number>();
  for (const { key, value } of quotas.entries()) {
    if (value < 0) {
      rightRemaining.set(key, -value);
    }
  }
  for (let i = arr.length - 1; i >= 0; i--) {
    if (removeMask[i] === 1) continue;
    const rem = rightRemaining.get(arr[i]);
    if (rem !== undefined && rem > 0) {
      removeMask[i] = 1;
      if (Number.isFinite(rem)) {
        rightRemaining.set(arr[i], rem - 1);
      }
    }
  }

  const out: T[] = [];
  for (let i = 0; i < arr.length; i++) {
    if (removeMask[i] === 0) {
      out.push(arr[i]);
    }
  }
  return out;
}

/** Check whether `pattern` matches `arr` starting at `offset`. */
function matchesSequenceAt<T>(
  arr: readonly T[],
  offset: number,
  pattern: WolframSequencePattern<T>
): boolean {
  if (offset + pattern.length > arr.length) return false;
  for (let j = 0; j < pattern.length; j++) {
    if (!wolframMatches(pattern[j], arr[offset + j], offset + j)) {
      return false;
    }
  }
  return true;
}

/** Validate a non-empty sequence pattern array. */
function assertSequencePattern<T>(
  fn: string,
  name: string,
  pattern: unknown
): WolframSequencePattern<T> {
  const arr = assertArrayInput<WolframMatcher<T>>(fn, name, pattern);
  if (arr.length === 0) {
    throw new RangeError(`${fn}: ${name} must be a non-empty sequence pattern array`);
  }
  return arr;
}

/**
 * Replace non-overlapping contiguous subsequences in `list` matching one or more
 * sequence patterns, matching Wolfram `SequenceReplace[list, rules, n?]`.
 *
 * Accepts either a list of `[pattern, replacement]` rules or the shorthand
 * `sequenceReplace(list, pattern, replacement, maxReplacements?)`.
 * Replacements may be literal values, functions `(matched, startIndex) => value`,
 * {@link nothing} (deletes the matched subsequence), or {@link splice} (expands inline).
 *
 * @param list - Input array (not mutated).
 * @param rulesOrPattern - Array of `[pattern, replacement]` rules, or a single sequence pattern.
 * @param replacementOrMax - Replacement value/callback (shorthand) or `maxReplacements` (rules form).
 * @param maxReplacements - Optional maximum number of replacements (shorthand form).
 * @returns New array with matching subsequences replaced.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if any pattern is empty or `maxReplacements` is invalid.
 */
export function sequenceReplace<T = unknown, R = T>(
  list: readonly T[],
  rules: readonly WolframSequenceRule<T, R>[],
  maxReplacements?: number
): (T | R)[];
export function sequenceReplace<T = unknown, R = T>(
  list: readonly T[],
  pattern: WolframSequencePattern<T>,
  replacement: WolframSequenceReplacement<T, R>,
  maxReplacements?: number
): (T | R)[];
export function sequenceReplace<T = unknown, R = T>(
  list: readonly T[],
  rulesOrPattern: unknown,
  replacementOrMax?: unknown,
  maxReplacements?: number
): (T | R)[] {
  const arr = assertArrayInput<T>('sequenceReplace', 'list', list);

  let rules: Array<{
    readonly pattern: WolframSequencePattern<T>;
    readonly replacement: WolframSequenceReplacement<T, R>;
  }>;
  let limit: number;

  const isRulesOverload =
    arguments.length === 2 ||
    (arguments.length === 3 &&
      Array.isArray(rulesOrPattern) &&
      rulesOrPattern.length > 0 &&
      rulesOrPattern.every(
        (entry) => Array.isArray(entry) && entry.length === 2 && Array.isArray(entry[0])
      ) &&
      (typeof replacementOrMax === 'number' || replacementOrMax === undefined));

  if (isRulesOverload) {
    const rawRules = assertArrayInput<unknown>('sequenceReplace', 'rules', rulesOrPattern);
    rules = rawRules.map((entry, idx) => {
      if (!Array.isArray(entry) || entry.length !== 2) {
        throw new TypeError(`sequenceReplace: rules[${idx}] must be a [pattern, replacement] pair`);
      }
      return {
        pattern: assertSequencePattern<T>('sequenceReplace', `rules[${idx}][0]`, entry[0]),
        replacement: entry[1] as WolframSequenceReplacement<T, R>,
      };
    });
    limit = assertOptionalMaxCount('sequenceReplace', 'maxReplacements', replacementOrMax);
  } else {
    const pattern = assertSequencePattern<T>('sequenceReplace', 'pattern', rulesOrPattern);
    rules = [{ pattern, replacement: replacementOrMax as WolframSequenceReplacement<T, R> }];
    limit = assertOptionalMaxCount('sequenceReplace', 'maxReplacements', maxReplacements);
  }

  const out: (T | R)[] = [];
  let replacementsDone = 0;
  let i = 0;
  while (i < arr.length) {
    let matchedRule:
      | {
          readonly pattern: WolframSequencePattern<T>;
          readonly replacement: WolframSequenceReplacement<T, R>;
        }
      | undefined;
    if (replacementsDone < limit) {
      for (let r = 0; r < rules.length; r++) {
        if (matchesSequenceAt(arr, i, rules[r].pattern)) {
          matchedRule = rules[r];
          break;
        }
      }
    }

    if (matchedRule !== undefined) {
      const slice = arr.slice(i, i + matchedRule.pattern.length);
      const rawValue =
        typeof matchedRule.replacement === 'function'
          ? (matchedRule.replacement as (m: T[], idx: number) => R)(slice, i)
          : matchedRule.replacement;
      if (isNothing(rawValue)) {
        // Elide matched subsequence.
      } else if (isSplice(rawValue)) {
        for (let j = 0; j < rawValue.items.length; j++) {
          const item = rawValue.items[j];
          if (!isNothing(item)) {
            out.push(item as R);
          }
        }
      } else {
        out.push(rawValue);
      }
      i += matchedRule.pattern.length;
      replacementsDone++;
    } else {
      out.push(arr[i]);
      i++;
    }
  }
  return out;
}

/**
 * Split `list` into non-empty sublists separated by occurrences of contiguous sequence
 * `pattern`, matching Wolfram `SequenceSplit[list, pattern, n?]`.
 *
 * Leading, trailing, and consecutive empty segments are omitted (exact Wolfram behavior).
 * When `maxParts` is specified, at most `maxParts` sublists are returned with any trailing
 * unsplit remainder kept in the final sublist.
 *
 * @param list - Input array.
 * @param pattern - Non-empty delimiter pattern array (values, predicates, or `RegExp`).
 * @param maxParts - Optional maximum number of parts to return (positive integer or `Infinity`).
 * @returns Array of split sublists.
 * @throws TypeError if `list` or `pattern` is not an array.
 * @throws RangeError if `pattern` is empty or `maxParts` is not a positive integer / `Infinity`.
 */
export function sequenceSplit<T>(
  list: readonly T[],
  pattern: WolframSequencePattern<T>,
  maxParts?: number
): T[][] {
  const arr = assertArrayInput<T>('sequenceSplit', 'list', list);
  const pat = assertSequencePattern<T>('sequenceSplit', 'pattern', pattern);

  let limit = Number.POSITIVE_INFINITY;
  if (maxParts !== undefined && maxParts !== Number.POSITIVE_INFINITY) {
    limit = assertPositiveInt('sequenceSplit', 'maxParts', maxParts);
  }

  const parts: T[][] = [];
  let current: T[] = [];
  let i = 0;

  // Skip leading delimiters (Wolfram omits empty leading segments).
  while (i < arr.length && matchesSequenceAt(arr, i, pat)) {
    i += pat.length;
  }

  while (i < arr.length) {
    if (parts.length + 1 >= limit) {
      // Final part receives the remaining tail (stripping only trailing delimiter? Wolfram keeps tail intact).
      for (let j = i; j < arr.length; j++) {
        current.push(arr[j]);
      }
      break;
    }
    if (matchesSequenceAt(arr, i, pat)) {
      if (current.length > 0) {
        parts.push(current);
        current = [];
      }
      i += pat.length;
    } else {
      current.push(arr[i]);
      i++;
    }
  }

  if (current.length > 0) {
    parts.push(current);
  }
  return parts;
}
