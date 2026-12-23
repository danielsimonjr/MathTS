/**
 * Structural list patterns with wildcards, and the functions that use them (`#1664`):
 * `Blank` (`blank`), `BlankSequence` (`blankSequence`), `BlankNullSequence`
 * (`blankNullSequence`), `MemberQ` (`memberQ`), `NoneMatch` (`noneMatch`) and
 * `ReplaceList` (`replaceList`).
 *
 * A pattern is one of:
 *
 * - a wildcard: `blank` matches one value, `blankSequence` one or more consecutive list
 *   elements, `blankNullSequence` zero or more;
 * - an array of patterns, which matches an array element by element;
 * - a {@link WolframMatcher}: a predicate, a `RegExp`, or a value for deep equality.
 *
 * A wildcard can have a name. Two wildcards with one name must match equal values.
 */
import {
  assertArrayInput,
  assertOptionalMaxCount,
  wolframEqual,
  wolframMatches,
  type WolframLevelSpec,
  type WolframMatcher,
} from './helpers.js';
import { cases } from './searching.js';

/** Test that each value under a wildcard must pass. */
export type WildcardTest = (value: unknown) => boolean;

/** Wildcard of a list pattern; make one with `blank` or its sequence forms. */
export interface PatternWildcard {
  /** Discriminant tag. */
  readonly kind: 'PatternWildcard';
  /** Smallest number of list elements. */
  readonly min: 0 | 1;
  /** Whether it matches a run of elements (its binding is then an array). */
  readonly sequence: boolean;
  /** Name under which the match is bound. */
  readonly name?: string;
  /** Test for each matched element. */
  readonly test?: WildcardTest;
}

/** Pattern of a value or a list (see the file comment). */
export type ListPattern = PatternWildcard | WolframMatcher<never> | readonly ListPattern[];

/** Values of the named wildcards of one match; a sequence wildcard gives an array. */
export type PatternBindings = Readonly<Record<string, unknown>>;

/** Rule `[pattern, replacement]`; a function replacement receives the bindings. */
export type PatternRule<R = unknown> = readonly [
  pattern: ListPattern,
  replacement: R | ((bindings: PatternBindings) => R),
];

/** Test whether `value` is a wildcard. */
export function isPatternWildcard(value: unknown): value is PatternWildcard {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { kind?: unknown }).kind === 'PatternWildcard'
  );
}

/** Build a wildcard from the overloaded `(name?, test?)` or `(test)` arguments. */
function makeWildcard(
  fn: string,
  min: 0 | 1,
  sequence: boolean,
  nameOrTest: unknown,
  test: unknown
): PatternWildcard {
  const name = typeof nameOrTest === 'function' ? undefined : nameOrTest;
  const check = typeof nameOrTest === 'function' ? nameOrTest : test;
  if (name !== undefined && (typeof name !== 'string' || name === '')) {
    throw new TypeError(`${fn}: name must be a non-empty string`);
  }
  if (check !== undefined && typeof check !== 'function') {
    throw new TypeError(`${fn}: test must be a function`);
  }
  return Object.freeze({
    kind: 'PatternWildcard',
    min,
    sequence,
    ...(name !== undefined ? { name } : {}),
    ...(check !== undefined ? { test: check as WildcardTest } : {}),
  });
}

/**
 * Wildcard for exactly one value (Wolfram `_`, `x_`, `x_?test`).
 *
 * @param name - Name of the binding
 * @param test - Test that the value must pass
 * @returns A {@link PatternWildcard}
 * @throws TypeError if `name` is not a non-empty string or `test` is not a function.
 */
export function blank(name?: string, test?: WildcardTest): PatternWildcard;
export function blank(test: WildcardTest): PatternWildcard;
export function blank(name?: string | WildcardTest, test?: WildcardTest): PatternWildcard {
  return makeWildcard('blank', 1, false, name, test);
}

/**
 * Wildcard for one or more consecutive list elements (Wolfram `__`, `x__`).
 *
 * @param name - Name of the binding, whose value is the array of elements
 * @param test - Test that each element must pass
 * @returns A {@link PatternWildcard}
 * @throws TypeError if `name` is not a non-empty string or `test` is not a function.
 */
export function blankSequence(name?: string, test?: WildcardTest): PatternWildcard;
export function blankSequence(test: WildcardTest): PatternWildcard;
export function blankSequence(name?: string | WildcardTest, test?: WildcardTest): PatternWildcard {
  return makeWildcard('blankSequence', 1, true, name, test);
}

/**
 * Wildcard for zero or more consecutive list elements (Wolfram `___`, `x___`).
 *
 * @param name - Name of the binding, whose value is the array of elements
 * @param test - Test that each element must pass
 * @returns A {@link PatternWildcard}
 * @throws TypeError if `name` is not a non-empty string or `test` is not a function.
 */
export function blankNullSequence(name?: string, test?: WildcardTest): PatternWildcard;
export function blankNullSequence(test: WildcardTest): PatternWildcard;
export function blankNullSequence(
  name?: string | WildcardTest,
  test?: WildcardTest
): PatternWildcard {
  return makeWildcard('blankNullSequence', 0, true, name, test);
}

/** Bind `value` under the name of `w`, or return `null` when it breaks an earlier binding. */
export function bindWildcard(
  w: PatternWildcard,
  value: unknown,
  bindings: PatternBindings
): PatternBindings | null {
  if (w.name === undefined) return bindings;
  if (Object.hasOwn(bindings, w.name)) {
    return wolframEqual(bindings[w.name], value) ? bindings : null;
  }
  return { ...bindings, [w.name]: value };
}

/** All ways to match one `value` against `pattern`, as extended bindings. */
export function* matchValue(
  pattern: ListPattern,
  value: unknown,
  index: number,
  bindings: PatternBindings
): Generator<PatternBindings> {
  if (isPatternWildcard(pattern)) {
    if (pattern.test !== undefined && !pattern.test(value)) return;
    const next = bindWildcard(pattern, pattern.sequence ? [value] : value, bindings);
    if (next !== null) yield next;
    return;
  }
  if (Array.isArray(pattern)) {
    if (Array.isArray(value)) {
      yield* matchList(pattern as readonly ListPattern[], 0, value, 0, bindings);
    }
    return;
  }
  if (wolframMatches(pattern as WolframMatcher, value, index)) yield bindings;
}

/** All ways to match `items[i..]` against `patterns[p..]`; short sequences come first. */
function* matchList(
  patterns: readonly ListPattern[],
  p: number,
  items: readonly unknown[],
  i: number,
  bindings: PatternBindings
): Generator<PatternBindings> {
  if (p === patterns.length) {
    if (i === items.length) yield bindings;
    return;
  }
  const head = patterns[p];
  if (isPatternWildcard(head) && head.sequence) {
    for (let end = i; end <= items.length; end++) {
      if (end > i && head.test !== undefined && !head.test(items[end - 1])) return;
      if (end - i < head.min) continue;
      const next = bindWildcard(head, items.slice(i, end), bindings);
      if (next !== null) yield* matchList(patterns, p + 1, items, end, next);
    }
    return;
  }
  if (i >= items.length) return;
  for (const next of matchValue(head, items[i], i, bindings)) {
    yield* matchList(patterns, p + 1, items, i + 1, next);
  }
}

/** Test whether `value` matches `pattern` in at least one way. */
function matches(pattern: ListPattern, value: unknown, index: number): boolean {
  return matchValue(pattern, value, index, {}).next().done !== true;
}

/** Apply the replacement of a rule to the bindings of a match. */
export function applyReplacement<R>(
  replacement: R | ((bindings: PatternBindings) => R),
  bindings: PatternBindings
): R {
  return typeof replacement === 'function'
    ? (replacement as (b: PatternBindings) => R)(bindings)
    : replacement;
}

/** Validate one rule or an array of rules. */
export function parsePatternRules<R>(fn: string, rules: unknown): readonly PatternRule<R>[] {
  const arr = assertArrayInput<unknown>(fn, 'rules', rules);
  const isRuleList = arr.every(
    (r) => Array.isArray(r) && r.length === 2 && (Array.isArray(r[0]) || isPatternWildcard(r[0]))
  );
  if (isRuleList) return arr as readonly PatternRule<R>[];
  if (arr.length !== 2) {
    throw new TypeError(`${fn}: rules must be a [pattern, replacement] pair or an array of pairs`);
  }
  return [rules as PatternRule<R>];
}

/**
 * Test whether an element of `list` matches `pattern` (Wolfram `MemberQ`).
 *
 * @param list - Array to search.
 * @param pattern - Pattern, predicate, `RegExp`, or value (see {@link ListPattern}).
 * @param level - Level specification; default is level 1, the elements themselves.
 * @returns `true` if at least one element matches.
 * @throws TypeError if `list` is not an array.
 * @throws RangeError if `level` is invalid.
 * @example
 * ```typescript
 * memberQ([1, 3, 4], (x) => x % 2 === 0); // true
 * memberQ([[1, 1], 0], 1, 2); // true
 * ```
 */
export function memberQ<T = unknown>(
  list: readonly T[],
  pattern: ListPattern | WolframMatcher<T>,
  level: WolframLevelSpec = 1
): boolean {
  const arr = assertArrayInput<T>('memberQ', 'list', list);
  const form = pattern as ListPattern;
  return cases(arr, (value: unknown, i: number) => matches(form, value, i), level, 1).length > 0;
}

/**
 * Test whether no element of `list` matches `pattern` (Wolfram `NoneMatch`), the negation of
 * {@link memberQ}. The empty list gives `true`.
 *
 * @param list - Array to search.
 * @param pattern - Pattern, predicate, `RegExp`, or value (see {@link ListPattern}).
 * @param level - Level specification; default is level 1.
 * @returns `true` if no element matches.
 * @throws TypeError if `list` is not an array.
 * @throws RangeError if `level` is invalid.
 */
export function noneMatch<T = unknown>(
  list: readonly T[],
  pattern: ListPattern | WolframMatcher<T>,
  level: WolframLevelSpec = 1
): boolean {
  return !memberQ(assertArrayInput<T>('noneMatch', 'list', list), pattern, level);
}

/**
 * Apply rules to the whole of `expr` in every possible way (Wolfram `ReplaceList`).
 *
 * Each way in which a pattern matches gives one result. The matches of one rule come with the
 * leftmost sequence wildcards short first, and the rules come in order.
 *
 * @param expr - Expression, usually an array.
 * @param rules - One `[pattern, replacement]` rule, or an array of rules whose patterns are
 *   arrays or wildcards.
 * @param maxResults - Largest number of results (default `Infinity`).
 * @returns Array of results; empty when no rule matches.
 * @throws TypeError if `rules` is malformed.
 * @throws RangeError if `maxResults` is not a non-negative integer or `Infinity`.
 * @example
 * ```typescript
 * replaceList(
 *   [1, 2, 3],
 *   [[blankSequence('x'), blankSequence('y')], ({ x, y }) => [x, y]]
 * ); // [[[1], [2, 3]], [[1, 2], [3]]]
 * ```
 */
export function replaceList<R = unknown>(
  expr: unknown,
  rules: PatternRule<R>,
  maxResults?: number
): R[];
export function replaceList<R = unknown>(
  expr: unknown,
  rules: readonly PatternRule<R>[],
  maxResults?: number
): R[];
export function replaceList<R>(
  expr: unknown,
  rules: PatternRule<R> | readonly PatternRule<R>[],
  maxResults?: number
): R[] {
  const list = parsePatternRules<R>('replaceList', rules);
  const limit = assertOptionalMaxCount('replaceList', 'maxResults', maxResults);
  const out: R[] = [];
  for (const [pattern, replacement] of list) {
    if (out.length >= limit) break;
    for (const bindings of matchValue(pattern, expr, 0, {})) {
      out.push(applyReplacement(replacement, bindings));
      if (out.length >= limit) break;
    }
  }
  return out;
}
