/**
 * Pattern search over the subsets of a list (`#1664`): `SubsetCases` (`subsetCases`),
 * `SubsetCount` (`subsetCount`), `SubsetPosition` (`subsetPosition`) and `SubsetReplace`
 * (`subsetReplace`).
 *
 * A subset is a choice of distinct positions, not necessarily adjacent. An array pattern
 * `[p1, p2, ...]` matches a subset when its elements, in some order, match `p1`, `p2`, ...
 * Results list the elements (or 0-based positions) in the order of the pattern, and one set of
 * positions is reported once.
 *
 * With `overlaps: false` the search is greedy: it takes the first match, removes its
 * positions, and goes on with the rest. As in Wolfram, that is the default of all but
 * {@link subsetPosition}. The number of overlapping matches grows exponentially with the
 * size of the pattern; `maxCount` limits it.
 */
import { assertArrayInput, assertOptionalMaxCount } from './helpers.js';
import {
  applyReplacement,
  bindWildcard,
  isPatternWildcard,
  matchValue,
  parsePatternRules,
  type ListPattern,
  type PatternBindings,
  type PatternRule,
} from './pattern-matching.js';

/** Options of the subset search functions. */
export interface SubsetSearchOptions {
  /** Whether a position may be in more than one reported subset. */
  readonly overlaps?: boolean;
  /** Largest number of matches (default `Infinity`). */
  readonly maxCount?: number;
}

/** One match: positions in pattern order, and the bindings of the named wildcards. */
interface SubsetMatch {
  readonly positions: readonly number[];
  readonly bindings: PatternBindings;
}

/** All matches of `pattern[p..]` with unused positions, in lexicographic order. */
function* matchSubsets(
  pattern: readonly ListPattern[],
  p: number,
  list: readonly unknown[],
  used: Uint8Array,
  chosen: readonly number[],
  bindings: PatternBindings
): Generator<SubsetMatch> {
  if (p === pattern.length) {
    yield { positions: chosen, bindings };
    return;
  }
  const head = pattern[p];
  if (isPatternWildcard(head) && head.sequence) {
    const test = head.test;
    const free: number[] = [];
    for (let i = 0; i < list.length; i++) {
      if (used[i] === 0 && (test === undefined || test(list[i]))) free.push(i);
    }
    for (let size = head.min; size <= free.length; size++) {
      for (const pick of ascendingChoices(free, size, 0)) {
        const next = bindWildcard(
          head,
          pick.map((i) => list[i]),
          bindings
        );
        if (next === null) continue;
        for (const i of pick) used[i] = 1;
        yield* matchSubsets(pattern, p + 1, list, used, [...chosen, ...pick], next);
        for (const i of pick) used[i] = 0;
      }
    }
    return;
  }
  for (let i = 0; i < list.length; i++) {
    if (used[i] === 1) continue;
    used[i] = 1;
    for (const next of matchValue(head, list[i], i, bindings)) {
      yield* matchSubsets(pattern, p + 1, list, used, [...chosen, i], next);
    }
    used[i] = 0;
  }
}

/** All ascending choices of `size` entries of `free[from..]`. */
function* ascendingChoices(
  free: readonly number[],
  size: number,
  from: number
): Generator<number[]> {
  if (size === 0) {
    yield [];
    return;
  }
  for (let k = from; k <= free.length - size; k++) {
    for (const rest of ascendingChoices(free, size - 1, k + 1)) yield [free[k], ...rest];
  }
}

/** Non-empty matches of `pattern` with distinct position sets. */
function* findSubsets(
  list: readonly unknown[],
  pattern: readonly ListPattern[],
  overlaps: boolean
): Generator<SubsetMatch> {
  const taken = new Uint8Array(list.length);
  if (!overlaps) {
    for (;;) {
      const found = firstNonEmpty(matchSubsets(pattern, 0, list, taken.slice(), [], {}));
      if (found === null) return;
      for (const i of found.positions) taken[i] = 1;
      yield found;
    }
  }
  const seen = new Set<string>();
  for (const match of matchSubsets(pattern, 0, list, taken, [], {})) {
    if (match.positions.length === 0) continue;
    const key = [...match.positions].sort((a, b) => a - b).join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    yield match;
  }
}

/** First match that uses at least one position. */
function firstNonEmpty(matches: Generator<SubsetMatch>): SubsetMatch | null {
  for (const match of matches) if (match.positions.length > 0) return match;
  return null;
}

/** Validate the arguments and collect the matches. */
function searchSubsets(
  fn: string,
  list: unknown,
  pattern: unknown,
  options: SubsetSearchOptions | undefined,
  defaultOverlaps: boolean
): SubsetMatch[] {
  const arr = assertArrayInput<unknown>(fn, 'list', list);
  const pat = assertArrayInput<ListPattern>(fn, 'pattern', pattern);
  if (options !== undefined && (typeof options !== 'object' || options === null)) {
    throw new TypeError(`${fn}: options must be an object`);
  }
  const overlaps = options?.overlaps ?? defaultOverlaps;
  if (typeof overlaps !== 'boolean') throw new TypeError(`${fn}: overlaps must be a boolean`);
  const limit = assertOptionalMaxCount(fn, 'maxCount', options?.maxCount);
  const out: SubsetMatch[] = [];
  if (limit === 0) return out;
  for (const match of findSubsets(arr, pat, overlaps)) {
    out.push(match);
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * Subsets of `list` that match `pattern` (Wolfram `SubsetCases`).
 *
 * @param list - Array to search.
 * @param pattern - Array pattern (see the file comment).
 * @param options - `overlaps` (default `false`) and `maxCount`.
 * @returns One array of elements for each match, in pattern order.
 * @throws TypeError if an argument has an invalid type.
 * @throws RangeError if `maxCount` is invalid.
 * @example
 * ```typescript
 * subsetCases(['a', 'b', 'b', 'a', 'c'], ['a', 'b']); // [['a', 'b'], ['a', 'b']]
 * ```
 */
export function subsetCases<T>(
  list: readonly T[],
  pattern: readonly ListPattern[],
  options?: SubsetSearchOptions
): T[][] {
  const found = searchSubsets('subsetCases', list, pattern, options, false);
  return found.map((m) => m.positions.map((i) => list[i]));
}

/**
 * Number of subsets of `list` that match `pattern` (Wolfram `SubsetCount`).
 *
 * @param list - Array to search.
 * @param pattern - Array pattern (see the file comment).
 * @param options - `overlaps` (default `false`) and `maxCount`.
 * @returns Count of matches.
 * @throws TypeError if an argument has an invalid type.
 * @throws RangeError if `maxCount` is invalid.
 */
export function subsetCount(
  list: readonly unknown[],
  pattern: readonly ListPattern[],
  options?: SubsetSearchOptions
): number {
  return searchSubsets('subsetCount', list, pattern, options, false).length;
}

/**
 * Positions of the subsets of `list` that match `pattern` (Wolfram `SubsetPosition`, 0-based).
 *
 * @param list - Array to search.
 * @param pattern - Array pattern (see the file comment).
 * @param options - `overlaps` (default `true`) and `maxCount`.
 * @returns One array of positions for each match, in pattern order.
 * @throws TypeError if an argument has an invalid type.
 * @throws RangeError if `maxCount` is invalid.
 * @example
 * ```typescript
 * subsetPosition(['a', 'b', 'a'], ['a', 'b']); // [[0, 1], [2, 1]]
 * ```
 */
export function subsetPosition(
  list: readonly unknown[],
  pattern: readonly ListPattern[],
  options?: SubsetSearchOptions
): number[][] {
  const found = searchSubsets('subsetPosition', list, pattern, options, true);
  return found.map((m) => [...m.positions]);
}

/**
 * Replace non-overlapping subsets of `list` that match a rule (Wolfram `SubsetReplace`).
 *
 * The replacement takes the place of the first (leftmost) element of the subset, and the other
 * elements of the subset are removed. The rules are tried in order on the elements that no
 * earlier replacement used; replacement values are not matched again.
 *
 * @param list - Input array (not mutated).
 * @param rules - One `[pattern, replacement]` rule or an array of rules; each pattern is an
 *   array. A function replacement receives the bindings of the named wildcards.
 * @param maxReplacements - Largest number of replacements (default `Infinity`).
 * @returns New array.
 * @throws TypeError if an argument has an invalid type.
 * @throws RangeError if `maxReplacements` is invalid.
 * @example
 * ```typescript
 * subsetReplace(['a', 'c', 'b', 'a'], [['a', 'b'], 'x']); // ['x', 'c', 'a']
 * ```
 */
export function subsetReplace<T, R = T>(
  list: readonly T[],
  rules: PatternRule<R>,
  maxReplacements?: number
): (T | R)[];
export function subsetReplace<T, R = T>(
  list: readonly T[],
  rules: readonly PatternRule<R>[],
  maxReplacements?: number
): (T | R)[];
export function subsetReplace<T, R>(
  list: readonly T[],
  rules: PatternRule<R> | readonly PatternRule<R>[],
  maxReplacements?: number
): (T | R)[] {
  const arr = assertArrayInput<T>('subsetReplace', 'list', list);
  const ruleList = parsePatternRules<R>('subsetReplace', rules);
  for (const [pattern] of ruleList) assertArrayInput('subsetReplace', 'pattern', pattern);
  const limit = assertOptionalMaxCount('subsetReplace', 'maxReplacements', maxReplacements);
  const used = new Uint8Array(arr.length);
  const inserted = new Map<number, R>();
  for (const [pattern, replacement] of ruleList) {
    while (inserted.size < limit) {
      const found = firstNonEmpty(
        matchSubsets(pattern as readonly ListPattern[], 0, arr, used.slice(), [], {})
      );
      if (found === null) break;
      for (const i of found.positions) used[i] = 1;
      inserted.set(Math.min(...found.positions), applyReplacement(replacement, found.bindings));
    }
  }
  const out: (T | R)[] = [];
  for (let i = 0; i < arr.length; i++) {
    if (used[i] === 0) out.push(arr[i]);
    else if (inserted.has(i)) out.push(inserted.get(i) as R);
  }
  return out;
}
