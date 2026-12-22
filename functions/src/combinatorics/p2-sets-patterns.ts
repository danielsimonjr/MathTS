/**
 * Set membership, matching, subset queries/rewriting, and list-replacement routines
 * for `#1664` (`FN-COMB-1-p2`):
 *
 * - `MemberQ` (`memberQ`)
 * - `NoneMatch` (`noneMatch`)
 * - `NotElement` (`notElement`)
 * - `SubsetQ` (`subsetQ`)
 * - `SymmetricDifference` (`symmetricDifference`)
 * - `UniqueElements` (`uniqueElements`)
 * - `SubsetCases` (`subsetCases`)
 * - `SubsetCount` (`subsetCount`)
 * - `SubsetPosition` (`subsetPosition`)
 * - `SubsetReplace` (`subsetReplace`)
 * - `ReplaceList` (`replaceList`)
 *
 * @packageDocumentation
 */
import { isBigNumber, isComplex, isFraction } from '@danielsimonjr/mathts-core';

/** Named mathematical domain accepted by {@link notElement} (matching Wolfram domains). */
export type CombP2MathDomain =
  | 'Integers'
  | 'PositiveIntegers'
  | 'NonNegativeIntegers'
  | 'NegativeIntegers'
  | 'Reals'
  | 'PositiveReals'
  | 'NonNegativeReals'
  | 'Rationals'
  | 'Complexes'
  | 'Primes'
  | 'Booleans'
  | 'Algebraics';

/** Element matcher: predicate function, `RegExp` (for strings), or structural value. */
export type CombP2ElementPattern<T = unknown> = ((value: T) => boolean) | RegExp | T;

/** Level specification accepted by {@link memberQ} (`number` = `1..level`, `[n]` = exact level `n`, `[min, max]` = range). */
export type CombP2LevelSpec = number | readonly [number] | readonly [number, number];

/** Options for {@link subsetCases}, {@link subsetCount}, and {@link subsetPosition}. */
export interface CombP2SubsetOptions<T = unknown, R = T[]> {
  /** Allow overlapping matches that reuse list indices (default `false`, matching Wolfram `Overlaps -> False`). */
  readonly overlaps?: boolean;
  /** Maximum number of matches to return (default `Infinity`). */
  readonly maxCount?: number;
  /** Restrict subset cardinality (`k` or `[min, max]`) when using a subset predicate function. */
  readonly size?: number | readonly [number, number];
  /** Preserve relative order of elements when matching array patterns (default `false`: multiset subset match). */
  readonly ordered?: boolean;
  /** Return 1-based indices in {@link subsetPosition} (default `false`: 0-based). */
  readonly oneBased?: boolean;
  /** Optional transformation applied to each matched subset in {@link subsetCases}. */
  readonly transform?: (subset: T[]) => R;
}

/** Pattern accepted by {@link subsetCases}, {@link subsetCount}, {@link subsetPosition}, and {@link subsetReplace}. */
export type CombP2SubsetPattern<T = unknown> =
  readonly CombP2ElementPattern<T>[] | ((subset: readonly T[]) => boolean);

/** Replacement rule accepted by {@link subsetReplace}. */
export interface CombP2SubsetRule<T = unknown> {
  /** Subset pattern (array of element matchers or subset predicate). */
  readonly pattern: CombP2SubsetPattern<T>;
  /** Replacement value or callback receiving the matched subset. */
  readonly replacement: T | readonly T[] | ((subset: readonly T[]) => T | readonly T[]);
  /** If `true` and the replacement is an array, splice its elements into the list instead of inserting it as one item. */
  readonly splice?: boolean;
}

/** Options for {@link subsetReplace}. */
export interface CombP2SubsetReplaceOptions {
  /** Maximum number of subset replacements to perform (default `Infinity`: all non-overlapping matches). */
  readonly maxReplacements?: number;
  /** Restrict subset size when using a subset predicate rule. */
  readonly size?: number | readonly [number, number];
  /** Require ordered subsequence matching (default `false`). */
  readonly ordered?: boolean;
}

/** Rule accepted by {@link replaceList}. */
export type CombP2ReplaceRule<T = unknown, R = unknown> =
  | {
      /** Value, `RegExp`, or predicate matching the whole expression (or each contiguous slice when `sequence: true`). */
      readonly match: CombP2ElementPattern<T> | readonly CombP2ElementPattern<unknown>[];
      /** Replacement value or callback `(matched, before?, after?) => result`. */
      readonly replace:
        R | ((matched: T, before?: readonly unknown[], after?: readonly unknown[]) => R);
      /** When `true` and `expr` is an array, match all contiguous subarrays / splits (Wolfram `{a___, pat, b___}` semantics). */
      readonly sequence?: boolean;
    }
  | readonly [CombP2ElementPattern<T>, R | ((matched: T) => R)];

/** Structural deep equality (SameValueZero on numbers/primitives, exact for Complex/Fraction/BigNumber/arrays/plain objects). */
function p2DeepEqual(a: unknown, b: unknown, depth = 0): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') {
    return Number.isNaN(a) && Number.isNaN(b);
  }
  if (depth > 64) return false;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
    return false;
  }
  if (isComplex(a) && isComplex(b)) {
    return p2DeepEqual(a.re, b.re, depth + 1) && p2DeepEqual(a.im, b.im, depth + 1);
  }
  if (isFraction(a) && isFraction(b)) {
    return a.sign() === b.sign() && a.numerator === b.numerator && a.denominator === b.denominator;
  }
  if (isBigNumber(a) && isBigNumber(b)) {
    return a.equals(b);
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!p2DeepEqual(a[i], b[i], depth + 1)) return false;
    }
    return true;
  }
  if (Array.isArray(a) || Array.isArray(b)) return false;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (a instanceof RegExp && b instanceof RegExp) {
    return a.source === b.source && a.flags === b.flags;
  }
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  const recA = a as Record<string, unknown>;
  const recB = b as Record<string, unknown>;
  for (let i = 0; i < keysA.length; i++) {
    const k = keysA[i];
    if (!Object.prototype.hasOwnProperty.call(recB, k)) return false;
    if (!p2DeepEqual(recA[k], recB[k], depth + 1)) return false;
  }
  return true;
}

/** Test whether a single value matches an element pattern (predicate, `RegExp`, or value equality). */
function p2MatchesElement(value: unknown, pattern: unknown): boolean {
  if (typeof pattern === 'function') {
    return Boolean((pattern as (v: unknown) => unknown)(value));
  }
  if (pattern instanceof RegExp) {
    return typeof value === 'string' && pattern.test(value);
  }
  return p2DeepEqual(value, pattern);
}

/** Normalize a finite collection (`Array` or `Set`) into an array copy. */
function p2ToCollectionArray<T>(input: unknown, fnName: string, argName: string): T[] {
  if (Array.isArray(input)) return input.slice() as T[];
  if (input instanceof Set) return Array.from(input) as T[];
  throw new TypeError(`${fnName}: ${argName} must be an Array or Set`);
}

/** Simple deterministic primality test for integers (exact up to `Number.MAX_SAFE_INTEGER`). */
function p2IsPrimeNumber(n: number): boolean {
  if (!Number.isSafeInteger(n) || n < 2) return false;
  if (n === 2 || n === 3) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let d = 5; d * d <= n; d += 6) {
    if (n % d === 0 || n % (d + 2) === 0) return false;
  }
  return true;
}

/** Simple deterministic primality test for `bigint` values (small trial division + deterministic Miller-Rabin for small/medium). */
function p2IsPrimeBigInt(n: bigint): boolean {
  if (n < 2n) return false;
  const smallPrimes = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];
  for (const p of smallPrimes) {
    if (n === p) return true;
    if (n % p === 0n) return false;
  }
  let d = n - 1n;
  let r = 0;
  while ((d & 1n) === 0n) {
    d >>= 1n;
    r++;
  }
  const modPow = (base: bigint, exp: bigint, mod: bigint): bigint => {
    let res = 1n;
    let b = base % mod;
    let e = exp;
    while (e > 0n) {
      if ((e & 1n) === 1n) res = (res * b) % mod;
      b = (b * b) % mod;
      e >>= 1n;
    }
    return res;
  };
  for (const a of smallPrimes) {
    if (a >= n) continue;
    let x = modPow(a, d, n);
    if (x === 1n || x === n - 1n) continue;
    let composite = true;
    for (let i = 1; i < r; i++) {
      x = (x * x) % n;
      if (x === n - 1n) {
        composite = false;
        break;
      }
    }
    if (composite) return false;
  }
  return true;
}

const P2_MATH_DOMAINS = new Set<string>([
  'Integers',
  'PositiveIntegers',
  'NonNegativeIntegers',
  'NegativeIntegers',
  'Reals',
  'PositiveReals',
  'NonNegativeReals',
  'Rationals',
  'Complexes',
  'Primes',
  'Booleans',
  'Algebraics',
]);

/** Test whether `elem` belongs to a named Wolfram mathematical domain. */
function p2InMathDomain(elem: unknown, domain: CombP2MathDomain): boolean {
  if (domain === 'Booleans') {
    return typeof elem === 'boolean';
  }
  if (typeof elem === 'bigint') {
    if (domain === 'PositiveIntegers' || domain === 'PositiveReals') return elem > 0n;
    if (domain === 'NonNegativeIntegers' || domain === 'NonNegativeReals') return elem >= 0n;
    if (domain === 'NegativeIntegers') return elem < 0n;
    if (domain === 'Primes') return p2IsPrimeBigInt(elem);
    return true;
  }
  if (typeof elem === 'number') {
    if (!Number.isFinite(elem)) return false;
    switch (domain) {
      case 'Integers':
        return Number.isInteger(elem);
      case 'PositiveIntegers':
        return Number.isInteger(elem) && elem > 0;
      case 'NonNegativeIntegers':
        return Number.isInteger(elem) && elem >= 0;
      case 'NegativeIntegers':
        return Number.isInteger(elem) && elem < 0;
      case 'Reals':
      case 'Rationals':
      case 'Complexes':
      case 'Algebraics':
        return true;
      case 'PositiveReals':
        return elem > 0;
      case 'NonNegativeReals':
        return elem >= 0;
      case 'Primes':
        return p2IsPrimeNumber(elem);
    }
  }
  if (isFraction(elem)) {
    const isInt = elem.denominator === 1n;
    const sgn = elem.sign();
    const isPos = sgn > 0 && elem.numerator > 0n;
    const isNonNeg = elem.numerator === 0n || sgn > 0;
    const isNeg = sgn < 0 && elem.numerator > 0n;
    switch (domain) {
      case 'Integers':
        return isInt;
      case 'PositiveIntegers':
        return isInt && isPos;
      case 'NonNegativeIntegers':
        return isInt && isNonNeg;
      case 'NegativeIntegers':
        return isInt && isNeg;
      case 'Primes':
        return isInt && isPos && p2IsPrimeBigInt(elem.numerator);
      case 'PositiveReals':
        return isPos;
      case 'NonNegativeReals':
        return isNonNeg;
      case 'Reals':
      case 'Rationals':
      case 'Complexes':
      case 'Algebraics':
        return true;
    }
  }
  if (isComplex(elem)) {
    if (!Number.isFinite(elem.re) || !Number.isFinite(elem.im)) return false;
    if (domain === 'Complexes') return true;
    if (elem.im !== 0) return false;
    return p2InMathDomain(elem.re, domain);
  }
  if (isBigNumber(elem)) {
    if (!elem.isFinite()) return false;
    const numVal = elem.toNumber();
    if (domain === 'Complexes' || domain === 'Reals' || domain === 'Algebraics') return true;
    if (domain === 'PositiveReals') return elem.isPositive() && !elem.isZero();
    if (domain === 'NonNegativeReals') return elem.isPositive() || elem.isZero();
    if (domain === 'Rationals') return true;
    if (!elem.isInteger()) return false;
    if (domain === 'Integers') return true;
    if (domain === 'PositiveIntegers') return elem.isPositive() && !elem.isZero();
    if (domain === 'NonNegativeIntegers') return elem.isPositive() || elem.isZero();
    if (domain === 'NegativeIntegers') return elem.isNegative() && !elem.isZero();
    if (domain === 'Primes') return Number.isSafeInteger(numVal) && p2IsPrimeNumber(numVal);
  }
  return false;
}

/**
 * Test whether any element of `list` (at level `levelSpec`, default level 1) matches
 * `pattern`, matching Wolfram `MemberQ[list, pattern, levelSpec?]`.
 *
 * `pattern` may be a predicate `(x) => boolean`, a `RegExp` (matched against strings),
 * or an arbitrary value compared via deep structural equality.
 *
 * @param list - Array or `Set` to inspect.
 * @param pattern - Value, `RegExp`, or predicate function.
 * @param levelSpec - Optional level specification: `k` (`1..k`), `[k]` (exact level `k`), `[min, max]`, or `Infinity` (default `1`).
 * @returns `true` if a matching element exists within the requested level range.
 * @throws TypeError if `list` is not an Array/Set or `levelSpec` has an invalid type.
 * @throws RangeError if `levelSpec` bounds are invalid.
 */
export function memberQ<T>(
  list: readonly T[] | ReadonlySet<T>,
  pattern: CombP2ElementPattern<T>,
  levelSpec: CombP2LevelSpec = 1
): boolean {
  const items = p2ToCollectionArray<unknown>(list, 'memberQ', 'list');
  let minLevel = 1;
  let maxLevel = 1;
  if (typeof levelSpec === 'number') {
    if (levelSpec === Infinity) {
      minLevel = 1;
      maxLevel = Infinity;
    } else if (!Number.isSafeInteger(levelSpec) || levelSpec < 0) {
      throw new RangeError(`memberQ: levelSpec must be a non-negative integer or Infinity`);
    } else {
      minLevel = 1;
      maxLevel = levelSpec;
    }
  } else if (Array.isArray(levelSpec)) {
    if (levelSpec.length === 1) {
      const lv = levelSpec[0];
      if (typeof lv !== 'number' || (!Number.isSafeInteger(lv) && lv !== Infinity) || lv < 0) {
        throw new RangeError('memberQ: levelSpec[0] must be a non-negative integer or Infinity');
      }
      minLevel = lv;
      maxLevel = lv;
    } else if (levelSpec.length === 2) {
      const [lo, hi] = levelSpec;
      if (
        typeof lo !== 'number' ||
        typeof hi !== 'number' ||
        lo < 0 ||
        (lo !== Infinity && !Number.isSafeInteger(lo)) ||
        (hi !== Infinity && !Number.isSafeInteger(hi)) ||
        lo > hi
      ) {
        throw new RangeError('memberQ: invalid [minLevel, maxLevel] specification');
      }
      minLevel = lo;
      maxLevel = hi;
    } else {
      throw new RangeError('memberQ: array levelSpec must have length 1 or 2');
    }
  } else {
    throw new TypeError('memberQ: levelSpec must be a number or 1/2-element tuple');
  }

  if (minLevel === 0 && p2MatchesElement(list, pattern)) return true;
  if (maxLevel < 1) return false;

  const search = (arr: readonly unknown[], depth: number): boolean => {
    if (depth > maxLevel) return false;
    for (let i = 0; i < arr.length; i++) {
      const el = arr[i];
      if (depth >= minLevel && p2MatchesElement(el, pattern)) return true;
      if (depth < maxLevel && Array.isArray(el)) {
        if (search(el, depth + 1)) return true;
      }
    }
    return false;
  };

  return search(items, 1);
}

/**
 * Return `true` if no element of `list` matches `pattern` (vacuously `true` for empty collections),
 * matching Wolfram `NoneMatch` / `NoneTrue`.
 *
 * @param list - Array or `Set` to inspect.
 * @param pattern - Value, `RegExp`, or predicate function.
 * @returns `true` if zero elements match `pattern`.
 */
export function noneMatch<T>(
  list: readonly T[] | ReadonlySet<T>,
  pattern: CombP2ElementPattern<T>
): boolean {
  return !memberQ(list, pattern, 1);
}

/**
 * Test non-membership `elem ∉ domainOrSet`, matching Wolfram `NotElement[x, dom]`.
 *
 * Supports both finite collections (`Array` / `Set`) and named Wolfram mathematical domains
 * (`'Integers'`, `'PositiveIntegers'`, `'NonNegativeIntegers'`, `'NegativeIntegers'`,
 * `'Reals'`, `'PositiveReals'`, `'NonNegativeReals'`, `'Rationals'`, `'Complexes'`,
 * `'Primes'`, `'Booleans'`, `'Algebraics'`).
 *
 * @param elem - Candidate element to test.
 * @param domainOrSet - Finite `Array`/`Set` or named mathematical domain string.
 * @returns `true` iff `elem` is NOT a member of `domainOrSet`.
 * @throws TypeError if `domainOrSet` is neither an Array/Set nor a string domain.
 * @throws RangeError if a string domain name is unrecognized.
 */
export function notElement<T>(
  elem: T,
  domainOrSet: readonly T[] | ReadonlySet<T> | CombP2MathDomain
): boolean {
  if (typeof domainOrSet === 'string') {
    if (!P2_MATH_DOMAINS.has(domainOrSet)) {
      throw new RangeError(`notElement: unknown mathematical domain '${domainOrSet}'`);
    }
    return !p2InMathDomain(elem, domainOrSet as CombP2MathDomain);
  }
  const items = p2ToCollectionArray<unknown>(domainOrSet, 'notElement', 'domainOrSet');
  for (let i = 0; i < items.length; i++) {
    if (p2DeepEqual(items[i], elem)) return false;
  }
  return true;
}

/**
 * Test whether `list2` is a subset of `list1` (`list2 ⊆ list1`), matching Wolfram
 * `SubsetQ[list1, list2]` argument order (superset first, candidate subset second).
 *
 * Uses set semantics (duplicate occurrences in `list2` are ignored) and deep structural equality.
 *
 * @param list1 - Candidate superset (`Array` or `Set`).
 * @param list2 - Candidate subset (`Array` or `Set`).
 * @returns `true` iff every element of `list2` appears in `list1`.
 */
export function subsetQ<T>(
  list1: readonly T[] | ReadonlySet<T>,
  list2: readonly T[] | ReadonlySet<T>
): boolean {
  const sup = p2ToCollectionArray<unknown>(list1, 'subsetQ', 'list1');
  const sub = p2ToCollectionArray<unknown>(list2, 'subsetQ', 'list2');
  for (let i = 0; i < sub.length; i++) {
    let found = false;
    for (let j = 0; j < sup.length; j++) {
      if (p2DeepEqual(sub[i], sup[j])) {
        found = true;
        break;
      }
    }
    if (!found) return false;
  }
  return true;
}

/**
 * Compute the variadic set symmetric difference `s_1 △ s_2 △ ... △ s_k`, matching
 * Wolfram `SymmetricDifference[s1, s2, ...]`.
 *
 * Each input collection is deduplicated to a set; an element appears in the result iff
 * it belongs to an **odd** number of the input sets. Preserves deterministic first-appearance order.
 *
 * @param sets - Zero or more `Array` or `Set` collections.
 * @returns Deduplicated array of elements belonging to an odd number of input sets.
 */
export function symmetricDifference<T>(...sets: readonly (readonly T[] | ReadonlySet<T>)[]): T[] {
  if (sets.length === 0) return [];
  const distinctItems: T[] = [];
  const parity: number[] = [];

  for (let sIdx = 0; sIdx < sets.length; sIdx++) {
    const raw = p2ToCollectionArray<T>(sets[sIdx], 'symmetricDifference', `sets[${sIdx}]`);
    // Deduplicate within this set before toggling parity.
    const setDistinct: T[] = [];
    for (let i = 0; i < raw.length; i++) {
      const el = raw[i];
      let seenInSet = false;
      for (let j = 0; j < setDistinct.length; j++) {
        if (p2DeepEqual(setDistinct[j], el)) {
          seenInSet = true;
          break;
        }
      }
      if (!seenInSet) setDistinct.push(el);
    }

    for (let i = 0; i < setDistinct.length; i++) {
      const el = setDistinct[i];
      let idx = -1;
      for (let j = 0; j < distinctItems.length; j++) {
        if (p2DeepEqual(distinctItems[j], el)) {
          idx = j;
          break;
        }
      }
      if (idx === -1) {
        distinctItems.push(el);
        parity.push(1);
      } else {
        parity[idx] ^= 1;
      }
    }
  }

  const out: T[] = [];
  for (let i = 0; i < distinctItems.length; i++) {
    if (parity[i] === 1) out.push(distinctItems[i]);
  }
  return out;
}

/**
 * For a list of lists `[list_1, list_2, ..., list_k]`, return `[u_1, u_2, ..., u_k]` where
 * `u_i` contains the distinct elements of `list_i` that appear in none of the other lists
 * `list_j` (`j !== i`), matching Wolfram `UniqueElements[{list1, list2, ...}, sameTest?]`.
 *
 * @param lists - Array of input lists/sets.
 * @param sameTest - Optional custom equality predicate `(a, b) => boolean` (defaults to deep structural equality).
 * @returns Array of length `lists.length` holding the elements unique to each list.
 * @throws TypeError if `lists` is not an array of arrays/sets or `sameTest` is not a function.
 */
export function uniqueElements<T>(
  lists: readonly (readonly T[] | ReadonlySet<T>)[],
  sameTest?: (a: T, b: T) => boolean
): T[][] {
  if (!Array.isArray(lists)) {
    throw new TypeError('uniqueElements: lists must be an array of lists');
  }
  if (sameTest !== undefined && typeof sameTest !== 'function') {
    throw new TypeError('uniqueElements: sameTest must be a function');
  }
  const eq = sameTest ?? ((a: T, b: T): boolean => p2DeepEqual(a, b));
  const normalized = lists.map((lst, idx) =>
    p2ToCollectionArray<T>(lst, 'uniqueElements', `lists[${idx}]`)
  );

  // Deduplicate each list individually first.
  const perListDistinct: T[][] = normalized.map((lst) => {
    const out: T[] = [];
    for (let i = 0; i < lst.length; i++) {
      let dup = false;
      for (let j = 0; j < out.length; j++) {
        if (eq(out[j], lst[i])) {
          dup = true;
          break;
        }
      }
      if (!dup) out.push(lst[i]);
    }
    return out;
  });

  return perListDistinct.map((lst, i) =>
    lst.filter((el) => {
      for (let j = 0; j < perListDistinct.length; j++) {
        if (j === i) continue;
        const other = perListDistinct[j];
        for (let k = 0; k < other.length; k++) {
          if (eq(el, other[k])) return false;
        }
      }
      return true;
    })
  );
}

/** Find matching subset index tuples in `items` for either an element-matcher array or subset predicate. */
function p2FindSubsetPositions<T>(
  items: readonly T[],
  pattern: CombP2SubsetPattern<T>,
  options: CombP2SubsetOptions<T, unknown>,
  fnName: string
): number[][] {
  const n = items.length;
  const overlaps = options.overlaps ?? false;
  const ordered = options.ordered ?? false;
  const maxCountRaw = options.maxCount ?? Infinity;
  if (
    typeof maxCountRaw !== 'number' ||
    (maxCountRaw !== Infinity && (!Number.isSafeInteger(maxCountRaw) || maxCountRaw < 0))
  ) {
    throw new RangeError(`${fnName}: maxCount must be a non-negative integer or Infinity`);
  }
  const maxCount = maxCountRaw;
  if (maxCount === 0) return [];

  const results: number[][] = [];
  const usedGlobal = new Uint8Array(n);

  if (Array.isArray(pattern)) {
    const k = pattern.length;
    if (k === 0) return [];
    if (k > n) return [];
    if (n > 32 && overlaps) {
      throw new RangeError(`${fnName}: overlapping array subset search guard exceeded (n > 32)`);
    }

    const chosen = new Int32Array(k);
    const usedLocal = new Uint8Array(n);

    if (overlaps) {
      const dfs = (slot: number, startIdx: number): void => {
        if (results.length >= maxCount) return;
        if (slot === k) {
          results.push(Array.from(chosen));
          return;
        }
        const begin = ordered ? startIdx : 0;
        for (let idx = begin; idx < n; idx++) {
          if (usedLocal[idx]) continue;
          if (!p2MatchesElement(items[idx], pattern[slot])) continue;
          usedLocal[idx] = 1;
          chosen[slot] = idx;
          dfs(slot + 1, idx + 1);
          usedLocal[idx] = 0;
          if (results.length >= maxCount) return;
        }
      };
      dfs(0, 0);
      return results;
    }

    // Non-overlapping greedy matching (Wolfram default `Overlaps -> False`).
    while (results.length < maxCount) {
      let foundOne = false;
      const findOne = (slot: number, startIdx: number): boolean => {
        if (slot === k) return true;
        const begin = ordered ? startIdx : 0;
        for (let idx = begin; idx < n; idx++) {
          if (usedGlobal[idx] || usedLocal[idx]) continue;
          if (!p2MatchesElement(items[idx], pattern[slot])) continue;
          usedLocal[idx] = 1;
          chosen[slot] = idx;
          if (findOne(slot + 1, idx + 1)) {
            usedLocal[idx] = 0;
            return true;
          }
          usedLocal[idx] = 0;
        }
        return false;
      };
      if (findOne(0, 0)) {
        const tuple = Array.from(chosen);
        for (let i = 0; i < k; i++) usedGlobal[tuple[i]] = 1;
        results.push(tuple);
        foundOne = true;
      }
      if (!foundOne) break;
    }
    return results;
  }

  if (typeof pattern !== 'function') {
    throw new TypeError(`${fnName}: pattern must be an array of matchers or a subset predicate`);
  }
  if (n > 20) {
    throw new RangeError(
      `${fnName}: list length (${n}) exceeds exhaustive predicate subset search guard (20)`
    );
  }

  let minSize = 1;
  let maxSize = n;
  if (options.size !== undefined) {
    if (typeof options.size === 'number') {
      if (!Number.isSafeInteger(options.size) || options.size < 0) {
        throw new RangeError(`${fnName}: size must be a non-negative integer`);
      }
      minSize = options.size;
      maxSize = options.size;
    } else if (Array.isArray(options.size) && options.size.length === 2) {
      const [lo, hi] = options.size;
      if (!Number.isSafeInteger(lo) || !Number.isSafeInteger(hi) || lo < 0 || lo > hi) {
        throw new RangeError(`${fnName}: invalid [minSize, maxSize] specification`);
      }
      minSize = lo;
      maxSize = Math.min(hi, n);
    } else {
      throw new TypeError(`${fnName}: size must be an integer or [min, max] tuple`);
    }
  }

  const pred = pattern;
  for (let sz = minSize; sz <= maxSize && results.length < maxCount; sz++) {
    const combo: number[] = [];
    const enumCombos = (start: number): void => {
      if (results.length >= maxCount) return;
      if (combo.length === sz) {
        if (!overlaps) {
          for (let i = 0; i < sz; i++) {
            if (usedGlobal[combo[i]]) return;
          }
        }
        const subset = combo.map((idx) => items[idx]);
        if (pred(subset)) {
          results.push(combo.slice());
          if (!overlaps) {
            for (let i = 0; i < sz; i++) usedGlobal[combo[i]] = 1;
          }
        }
        return;
      }
      const limit = n - (sz - combo.length);
      for (let idx = start; idx <= limit; idx++) {
        if (!overlaps && usedGlobal[idx]) continue;
        combo.push(idx);
        enumCombos(idx + 1);
        combo.pop();
        if (results.length >= maxCount) return;
      }
    };
    enumCombos(0);
  }
  return results;
}

/**
 * Find subsets of `list` matching `pattern` (non-overlapping by default), matching Wolfram
 * `SubsetCases[list, pattern]`.
 *
 * @param list - Input array.
 * @param pattern - Array of element matchers/predicates or a subset predicate `(subset) => boolean`.
 * @param options - Optional `{ overlaps?, maxCount?, size?, ordered?, transform? }`.
 * @returns Array of matched subsets (or transformed results when `options.transform` is provided).
 */
export function subsetCases<T>(
  list: readonly T[],
  pattern: CombP2SubsetPattern<T>,
  options?: Omit<CombP2SubsetOptions<T, T[]>, 'transform'>
): T[][];
export function subsetCases<T, R>(
  list: readonly T[],
  pattern: CombP2SubsetPattern<T>,
  options: CombP2SubsetOptions<T, R> & { readonly transform: (subset: T[]) => R }
): R[];
export function subsetCases<T, R = T[]>(
  list: readonly T[],
  pattern: CombP2SubsetPattern<T>,
  options: CombP2SubsetOptions<T, R> = {}
): Array<T[] | R> {
  if (!Array.isArray(list)) {
    throw new TypeError('subsetCases: list must be an array');
  }
  const positions = p2FindSubsetPositions(list, pattern, options, 'subsetCases');
  const transform = options.transform;
  if (transform !== undefined) {
    return positions.map((pos) => transform(pos.map((idx) => list[idx])));
  }
  return positions.map((pos) => pos.map((idx) => list[idx]));
}

/**
 * Count subsets of `list` matching `pattern` (non-overlapping by default), matching Wolfram
 * `SubsetCount[list, pattern]`.
 *
 * @param list - Input array.
 * @param pattern - Array of element matchers/predicates or a subset predicate `(subset) => boolean`.
 * @param options - Optional `{ overlaps?, maxCount?, size?, ordered? }`.
 * @returns Non-negative integer count of matching subsets.
 */
export function subsetCount<T>(
  list: readonly T[],
  pattern: CombP2SubsetPattern<T>,
  options: CombP2SubsetOptions<T> = {}
): number {
  if (!Array.isArray(list)) {
    throw new TypeError('subsetCount: list must be an array');
  }
  return p2FindSubsetPositions(list, pattern, options, 'subsetCount').length;
}

/**
 * Return the index tuples of subsets of `list` matching `pattern`, matching Wolfram
 * `SubsetPosition[list, pattern]`.
 *
 * @param list - Input array.
 * @param pattern - Array of element matchers/predicates or a subset predicate `(subset) => boolean`.
 * @param options - Optional `{ overlaps?, maxCount?, size?, ordered?, oneBased? }`.
 * @returns Array of index tuples (`0`-based by default, `1`-based when `options.oneBased === true`).
 */
export function subsetPosition<T>(
  list: readonly T[],
  pattern: CombP2SubsetPattern<T>,
  options: CombP2SubsetOptions<T> = {}
): number[][] {
  if (!Array.isArray(list)) {
    throw new TypeError('subsetPosition: list must be an array');
  }
  const positions = p2FindSubsetPositions(list, pattern, options, 'subsetPosition');
  if (options.oneBased) {
    return positions.map((pos) => pos.map((i) => i + 1));
  }
  return positions;
}

/**
 * Replace matching subsets in `list` according to `ruleOrRules`, matching Wolfram
 * `SubsetReplace[list, rules, n?]`.
 *
 * For each matched subset at indices `pos`, removes all matched elements and inserts the
 * replacement at the position of the earliest matched index `min(pos)` (splicing when
 * `rule.splice === true` and the replacement is an array).
 *
 * @param list - Input array.
 * @param ruleOrRules - Single {@link CombP2SubsetRule} or ordered array of rules.
 * @param options - Optional `{ maxReplacements?, size?, ordered? }`.
 * @returns New array with matched subsets replaced.
 */
export function subsetReplace<T>(
  list: readonly T[],
  ruleOrRules: CombP2SubsetRule<T> | readonly CombP2SubsetRule<T>[],
  options: CombP2SubsetReplaceOptions = {}
): T[] {
  if (!Array.isArray(list)) {
    throw new TypeError('subsetReplace: list must be an array');
  }
  const rules: readonly CombP2SubsetRule<T>[] = Array.isArray(ruleOrRules)
    ? ruleOrRules
    : [ruleOrRules];
  if (rules.length === 0) return list.slice();

  const maxRep = options.maxReplacements ?? Infinity;
  if (
    typeof maxRep !== 'number' ||
    (maxRep !== Infinity && (!Number.isSafeInteger(maxRep) || maxRep < 0))
  ) {
    throw new RangeError(
      'subsetReplace: maxReplacements must be a non-negative integer or Infinity'
    );
  }

  let cur = list.slice();
  let replacements = 0;
  // Guard against non-shrinking infinite rewrites when maxReplacements is Infinity.
  const maxSteps = maxRep === Infinity ? Math.max(list.length * 4 + 16, 64) : maxRep;

  while (replacements < maxSteps) {
    let applied = false;
    for (let r = 0; r < rules.length; r++) {
      const rule = rules[r];
      const matches = p2FindSubsetPositions(
        cur,
        rule.pattern,
        { overlaps: false, maxCount: 1, size: options.size, ordered: options.ordered },
        'subsetReplace'
      );
      if (matches.length === 0) continue;
      const pos = matches[0];
      const matchedSubset = pos.map((i) => cur[i]);
      const removeSet = new Set<number>(pos);
      const insertAt = Math.min(...pos);
      const rawRep =
        typeof rule.replacement === 'function'
          ? (rule.replacement as (s: readonly T[]) => T | readonly T[])(matchedSubset)
          : rule.replacement;

      const next: T[] = [];
      let inserted = false;
      for (let i = 0; i < cur.length; i++) {
        if (i === insertAt && !inserted) {
          inserted = true;
          if (rule.splice && Array.isArray(rawRep)) {
            for (let k = 0; k < rawRep.length; k++) next.push(rawRep[k]);
          } else {
            next.push(rawRep as T);
          }
        }
        if (!removeSet.has(i)) next.push(cur[i]);
      }
      cur = next;
      replacements++;
      applied = true;
      break;
    }
    if (!applied) break;
  }

  return cur;
}

/**
 * Return a list of all possible results obtained by applying `ruleOrRules` to `expr`,
 * matching Wolfram `ReplaceList[expr, rules, n?]`.
 *
 * Supports:
 * - Whole-expression rules `[match, replace]` or `{ match, replace }`: evaluates every matching rule in order.
 * - Contiguous subsequence / split rules (`{ match, replace, sequence: true }` on arrays):
 *   finds every contiguous matching slice `(before, matched, after)` (including overlapping
 *   occurrences) and collects all replacement results.
 *
 * @param expr - Expression value or array to match against.
 * @param ruleOrRules - Single {@link CombP2ReplaceRule} or array of rules.
 * @param maxCount - Optional maximum number of results to return (default `Infinity`).
 * @returns Array of all replacement results.
 */
export function replaceList<T, R = unknown>(
  expr: T,
  ruleOrRules: CombP2ReplaceRule<T, R> | readonly CombP2ReplaceRule<T, R>[],
  maxCount = Infinity
): R[] {
  if (
    typeof maxCount !== 'number' ||
    (maxCount !== Infinity && (!Number.isSafeInteger(maxCount) || maxCount < 0))
  ) {
    throw new RangeError('replaceList: maxCount must be a non-negative integer or Infinity');
  }
  if (maxCount === 0) return [];

  // Normalize single rule vs array of rules (distinguishing `[match, replace]` tuple from rule array).
  const isRuleObject = (
    v: unknown
  ): v is Extract<CombP2ReplaceRule<T, R>, { readonly match: unknown }> =>
    typeof v === 'object' && v !== null && !Array.isArray(v) && 'match' in v && 'replace' in v;

  const isRuleTuple = (
    v: unknown
  ): v is readonly [CombP2ElementPattern<T>, R | ((matched: T) => R)] =>
    Array.isArray(v) && v.length === 2;

  const rules: CombP2ReplaceRule<T, R>[] = [];
  if (isRuleObject(ruleOrRules)) {
    rules.push(ruleOrRules);
  } else if (Array.isArray(ruleOrRules)) {
    const looksLikeRuleList =
      ruleOrRules.length > 0 &&
      ruleOrRules.every((entry) => isRuleObject(entry) || isRuleTuple(entry));
    if (looksLikeRuleList) {
      for (const entry of ruleOrRules) {
        if (isRuleObject(entry) || isRuleTuple(entry)) rules.push(entry);
      }
    } else if (isRuleTuple(ruleOrRules)) {
      rules.push(ruleOrRules);
    } else if (ruleOrRules.length === 0) {
      return [];
    } else {
      throw new TypeError('replaceList: invalid rule list');
    }
  } else {
    throw new TypeError('replaceList: ruleOrRules must be a rule object, tuple, or array of rules');
  }

  const results: R[] = [];

  for (let r = 0; r < rules.length && results.length < maxCount; r++) {
    const rule = rules[r];
    if (!isRuleObject(rule)) {
      const [matcher, rep] = rule;
      if (p2MatchesElement(expr, matcher)) {
        const out = typeof rep === 'function' ? (rep as (v: T) => R)(expr) : rep;
        results.push(out);
      }
      continue;
    }

    if (rule.sequence && Array.isArray(expr)) {
      const arr: readonly unknown[] = expr;
      const n = arr.length;
      const invokeReplace = (
        matchedSlice: readonly unknown[],
        before: readonly unknown[],
        after: readonly unknown[]
      ): R => {
        if (typeof rule.replace === 'function') {
          const fn = rule.replace as (
            m: readonly unknown[],
            b?: readonly unknown[],
            a?: readonly unknown[]
          ) => R;
          return fn(matchedSlice, before, after);
        }
        return rule.replace;
      };

      if (Array.isArray(rule.match)) {
        const pat = rule.match;
        const k = pat.length;
        for (let start = 0; start + k <= n && results.length < maxCount; start++) {
          let ok = true;
          for (let j = 0; j < k; j++) {
            if (!p2MatchesElement(arr[start + j], pat[j])) {
              ok = false;
              break;
            }
          }
          if (ok) {
            results.push(
              invokeReplace(arr.slice(start, start + k), arr.slice(0, start), arr.slice(start + k))
            );
          }
        }
      } else {
        for (let start = 0; start <= n && results.length < maxCount; start++) {
          for (let end = start + 1; end <= n && results.length < maxCount; end++) {
            const slice = arr.slice(start, end);
            if (p2MatchesElement(slice, rule.match)) {
              results.push(invokeReplace(slice, arr.slice(0, start), arr.slice(end)));
            }
          }
        }
      }
    } else if (p2MatchesElement(expr, rule.match)) {
      const out =
        typeof rule.replace === 'function' ? (rule.replace as (m: T) => R)(expr) : rule.replace;
      results.push(out);
    }
  }

  return results;
}
