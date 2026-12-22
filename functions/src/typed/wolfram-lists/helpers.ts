/**
 * Internal shared validation, deep equality, total ordering, level-spec,
 * matcher, and position-spec helpers for Wolfram list primitives (`#1613`).
 */
import { assertInt, assertNonNegInt, isNumericTypedArray } from '../array-creation/helpers.js';
import { isNothing, isNumericArray, isSplice, isThreaded, isUpTo } from './primitives.js';

/** Non-function literal value or `RegExp` accepted by {@link WolframMatcher}. */
export type WolframValueMatcher =
  | string
  | number
  | boolean
  | bigint
  | symbol
  | null
  | undefined
  | RegExp
  | readonly unknown[]
  | { readonly [key: string]: unknown };

/**
 * Matcher accepted by `countMatches`, `cases`, `deleteCases`, `firstCase`,
 * `position`, `firstPosition`, `sequenceSplit`, and `sequenceReplace`.
 *
 * A function is evaluated as a predicate `(value, index) => boolean`; a `RegExp`
 * tests string values; any other value matches by deep structural equality.
 */
export type WolframMatcher<T = unknown> =
  ((value: T, index: number) => boolean) | WolframValueMatcher;

/**
 * Level specification matching Wolfram `levelspec` conventions (0-based root = `0`,
 * top-level elements = `1`, nested children = `2`, ...):
 *
 * - `n` (non-negative integer or `Infinity`): levels `1` through `n` (or `[0, 0]` when `0`)
 * - `[n]`: exact level `n`
 * - `[min, max]`: levels `min` through `max` (inclusive; `max` may be `Infinity`)
 * - `'all'`: levels `1` through `Infinity`
 */
export type WolframLevelSpec = number | readonly [number] | readonly [number, number] | 'all';

/** Resolved inclusive level range `[minDepth, maxDepth]`. */
export interface ResolvedLevelRange {
  /** Minimum depth (inclusive). */
  readonly min: number;
  /** Maximum depth (inclusive, may be `Infinity`). */
  readonly max: number;
}

/**
 * Position specification matching Wolfram `Position` / `Extract` / `Delete` / `MapAt`:
 *
 * - `number`: single top-level index (0-based; negative counts from end)
 * - `readonly number[]`: single multi-level path `[i, j, ...]` (empty `[]` means no positions)
 * - `readonly (readonly number[])[]`: multiple position paths `[[i], [j, k], ...]`
 */
export type WolframPositionSpec = number | readonly number[] | readonly (readonly number[])[];

/** Parsed position specification indicating whether a single or multiple paths were supplied. */
export interface ParsedPositionSpec {
  /** True when the caller supplied a list of paths (`number[][]` or empty `[]`). */
  readonly multiple: boolean;
  /** Normalized list of index paths. */
  readonly paths: number[][];
}

/** Validate that `value` is a plain JS array and return it typed as `readonly T[]`. */
export function assertArrayInput<T>(fn: string, name: string, value: unknown): readonly T[] {
  if (!Array.isArray(value)) {
    throw new TypeError(`${fn}: ${name} must be an array`);
  }
  return value as readonly T[];
}

/** Validate that `value` is a mutable JS array and return it. */
export function assertMutableArray<T>(fn: string, name: string, value: unknown): T[] {
  if (!Array.isArray(value)) {
    throw new TypeError(`${fn}: ${name} must be an array`);
  }
  return value as T[];
}

/** Validate that `value` is a function. */
export function assertFunctionInput(
  fn: string,
  name: string,
  value: unknown
): (...args: never[]) => unknown {
  if (typeof value !== 'function') {
    throw new TypeError(`${fn}: ${name} must be a function`);
  }
  return value as (...args: never[]) => unknown;
}

/** Validate a positive integer (`>= 1`). */
export function assertPositiveInt(fn: string, name: string, value: unknown): number {
  const n = assertInt(fn, name, value);
  if (n < 1) {
    throw new RangeError(`${fn}: ${name} must be a positive integer`);
  }
  return n;
}

/** Validate an optional non-negative integer or `Infinity` count limit. */
export function assertOptionalMaxCount(fn: string, name: string, value: unknown): number {
  if (value === undefined || value === Number.POSITIVE_INFINITY) {
    return Number.POSITIVE_INFINITY;
  }
  return assertNonNegInt(fn, name, value);
}

/** Deep-clone plain JS arrays while preserving leaf object references. */
export function deepCloneArrays(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  const out = new Array<unknown>(value.length);
  for (let i = 0; i < value.length; i++) {
    out[i] = deepCloneArrays(value[i]);
  }
  return out;
}

/** Check whether two values are structurally equal (SameValueZero on numbers, recursive on arrays/objects). */
export function wolframEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') {
    return Number.isNaN(a) && Number.isNaN(b);
  }
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
    return false;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!wolframEqual(a[i], b[i])) return false;
    }
    return true;
  }
  if (isNothing(a) && isNothing(b)) return true;
  if (isUpTo(a) && isUpTo(b)) return a.count === b.count;
  if (isSplice(a) && isSplice(b)) return wolframEqual(a.items, b.items);
  if (isThreaded(a) && isThreaded(b)) {
    return a.level === b.level && wolframEqual(a.value, b.value);
  }
  if (isNumericArray(a) && isNumericArray(b)) {
    if (a.type !== b.type || !wolframEqual(a.shape, b.shape)) return false;
    if (a.data.length !== b.data.length) return false;
    for (let i = 0; i < a.data.length; i++) {
      if (!wolframEqual(a.data[i], b.data[i])) return false;
    }
    return true;
  }
  if (isNumericTypedArray(a) && isNumericTypedArray(b)) {
    if (a.constructor !== b.constructor || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!wolframEqual(a[i], b[i])) return false;
    }
    return true;
  }
  if (a instanceof Date && b instanceof Date) {
    return Object.is(a.getTime(), b.getTime());
  }
  if (a instanceof RegExp && b instanceof RegExp) {
    return a.source === b.source && a.flags === b.flags;
  }
  const recA = a as Record<string, unknown>;
  const recB = b as Record<string, unknown>;
  if (typeof recA.equals === 'function' && Object.getPrototypeOf(a) === Object.getPrototypeOf(b)) {
    return Boolean(Reflect.apply(recA.equals, a, [b]));
  }
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) {
    return false;
  }
  const keysA = Object.keys(recA);
  const keysB = Object.keys(recB);
  if (keysA.length !== keysB.length) return false;
  for (let i = 0; i < keysA.length; i++) {
    const k = keysA[i];
    if (!Object.hasOwn(recB, k) || !wolframEqual(recA[k], recB[k])) {
      return false;
    }
  }
  return true;
}

/** Extract an optional finite/infinite numeric value from numbers, bigints, MathTS numeric objects, or numeric strings. */
export function extractNumericalValue(value: unknown): number | null {
  if (typeof value === 'number') return value;
  if (typeof value === 'bigint') return Number(value);
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.length === 0) return null;
    if (trimmed === 'Infinity' || trimmed === '+Infinity') return Number.POSITIVE_INFINITY;
    if (trimmed === '-Infinity') return Number.NEGATIVE_INFINITY;
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(trimmed)) {
      const parsed = Number(trimmed);
      if (!Number.isNaN(parsed)) return parsed;
    }
    return null;
  }
  if (typeof value === 'object' && value !== null) {
    const obj = value as Record<string, unknown>;
    if (obj.isFraction === true && typeof obj.valueOf === 'function') {
      const v = obj.valueOf();
      if (typeof v === 'number') return v;
    }
    if (obj.isBigNumber === true && typeof obj.toNumber === 'function') {
      const v: unknown = Reflect.apply(obj.toNumber, value, []);
      if (typeof v === 'number') return v;
    }
  }
  return null;
}

/** Strict total order over numbers (`-Infinity < finite < +Infinity < NaN`). */
function compareNumbersTotal(a: number, b: number): number {
  const aNaN = Number.isNaN(a);
  const bNaN = Number.isNaN(b);
  if (aNaN && bNaN) return 0;
  if (aNaN) return 1;
  if (bNaN) return -1;
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Canonical type rank for mixed-type total ordering. */
function canonicalTypeRank(value: unknown): number {
  if (typeof value === 'number' || typeof value === 'bigint') return 0;
  if (typeof value === 'string') return 1;
  if (typeof value === 'boolean') return 2;
  if (Array.isArray(value)) return 3;
  if (value === null) return 5;
  if (value === undefined) return 6;
  return 4;
}

/**
 * Strict total comparator matching Wolfram canonical ordering
 * (numbers ascending, strings code-unit order, shorter lists before longer lists).
 */
export function wolframCanonicalCompare(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (typeof a === 'bigint' && typeof b === 'bigint') {
    return a < b ? -1 : a > b ? 1 : 0;
  }
  const rankA = canonicalTypeRank(a);
  const rankB = canonicalTypeRank(b);
  if (rankA !== rankB) return rankA - rankB;

  if (rankA === 0) {
    return compareNumbersTotal(Number(a), Number(b));
  }
  if (rankA === 1) {
    const sa = a as string;
    const sb = b as string;
    return sa < sb ? -1 : sa > sb ? 1 : 0;
  }
  if (rankA === 2) {
    return Number(a) - Number(b);
  }
  if (rankA === 3) {
    const la = a as readonly unknown[];
    const lb = b as readonly unknown[];
    if (la.length !== lb.length) return la.length - lb.length;
    for (let i = 0; i < la.length; i++) {
      const cmp = wolframCanonicalCompare(la[i], lb[i]);
      if (cmp !== 0) return cmp;
    }
    return 0;
  }
  const sa = String(a);
  const sb = String(b);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

/**
 * Strict lexicographic comparator matching Wolfram `LexicographicSort`:
 * compares lists element-by-element from left to right (shorter prefix first).
 */
export function wolframLexicographicCompare(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (Array.isArray(a) && Array.isArray(b)) {
    const minLen = Math.min(a.length, b.length);
    for (let i = 0; i < minLen; i++) {
      const cmp = wolframLexicographicCompare(a[i], b[i]);
      if (cmp !== 0) return cmp;
    }
    return a.length - b.length;
  }
  return wolframCanonicalCompare(a, b);
}

/** Evaluate whether `value` at `index` matches `matcher` (predicate, RegExp, or deep value). */
export function wolframMatches<T = unknown>(
  matcher: WolframMatcher<T>,
  value: T,
  index: number
): boolean {
  if (typeof matcher === 'function') {
    return Boolean((matcher as (v: T, idx: number) => unknown)(value, index));
  }
  if (matcher instanceof RegExp) {
    if (typeof value !== 'string') return false;
    matcher.lastIndex = 0;
    return matcher.test(value);
  }
  return wolframEqual(value, matcher);
}

/** Parse and validate a Wolfram {@link WolframLevelSpec} into `[min, max]`. */
export function parseLevelSpec(
  fn: string,
  spec: WolframLevelSpec | undefined,
  defaultRange: ResolvedLevelRange
): ResolvedLevelRange {
  if (spec === undefined) {
    return defaultRange;
  }
  if (spec === 'all') {
    return { min: 1, max: Number.POSITIVE_INFINITY };
  }
  if (typeof spec === 'number') {
    if (spec === Number.POSITIVE_INFINITY) {
      return { min: 1, max: Number.POSITIVE_INFINITY };
    }
    const n = assertNonNegInt(fn, 'level', spec);
    if (n === 0) return { min: 0, max: 0 };
    return { min: 1, max: n };
  }
  if (Array.isArray(spec)) {
    if (spec.length === 1) {
      const d =
        spec[0] === Number.POSITIVE_INFINITY
          ? Number.POSITIVE_INFINITY
          : assertNonNegInt(fn, 'level[0]', spec[0]);
      return { min: d, max: d };
    }
    if (spec.length === 2) {
      const min =
        spec[0] === Number.POSITIVE_INFINITY
          ? Number.POSITIVE_INFINITY
          : assertNonNegInt(fn, 'level[0]', spec[0]);
      const max =
        spec[1] === Number.POSITIVE_INFINITY
          ? Number.POSITIVE_INFINITY
          : assertNonNegInt(fn, 'level[1]', spec[1]);
      return { min, max };
    }
    throw new RangeError(`${fn}: level tuple must have 1 or 2 elements`);
  }
  throw new TypeError(`${fn}: level must be a non-negative integer, [n], [min, max], or "all"`);
}

/** Resolve a 0-based index (with negative indexing from end) for element access in `length`. */
export function resolveElementIndex(fn: string, index: number, length: number): number {
  const idx = assertInt(fn, 'position', index);
  const resolved = idx < 0 ? length + idx : idx;
  if (resolved < 0 || resolved >= length) {
    throw new RangeError(`${fn}: index ${idx} out of bounds for array of length ${length}`);
  }
  return resolved;
}

/** Resolve a 0-based insertion index (supporting `-1` = append at end, `-2` = before last, etc.). */
export function resolveInsertIndex(fn: string, index: number, length: number): number {
  const idx = assertInt(fn, 'position', index);
  const resolved = idx < 0 ? length + 1 + idx : idx;
  if (resolved < 0 || resolved > length) {
    throw new RangeError(
      `${fn}: insertion index ${idx} out of bounds for array of length ${length}`
    );
  }
  return resolved;
}

/** Parse a {@link WolframPositionSpec} into normalized path arrays. */
export function parsePositionSpec(fn: string, spec: WolframPositionSpec): ParsedPositionSpec {
  if (typeof spec === 'number') {
    return { multiple: false, paths: [[assertInt(fn, 'position', spec)]] };
  }
  if (!Array.isArray(spec)) {
    throw new TypeError(`${fn}: position must be an integer, a path array, or an array of paths`);
  }
  if (spec.length === 0) {
    return { multiple: true, paths: [] };
  }
  if (Array.isArray(spec[0])) {
    const paths: number[][] = [];
    for (let i = 0; i < spec.length; i++) {
      const entry = spec[i];
      if (!Array.isArray(entry)) {
        throw new TypeError(`${fn}: position[${i}] must be an array of integer indices`);
      }
      const path = new Array<number>(entry.length);
      for (let j = 0; j < entry.length; j++) {
        path[j] = assertInt(fn, `position[${i}][${j}]`, entry[j]);
      }
      paths.push(path);
    }
    return { multiple: true, paths };
  }
  const singlePath = new Array<number>(spec.length);
  for (let i = 0; i < spec.length; i++) {
    singlePath[i] = assertInt(fn, `position[${i}]`, spec[i]);
  }
  return { multiple: false, paths: [singlePath] };
}

/**
 * Look up a structural key in a bucket table using {@link wolframEqual}.
 * Uses a fast `Map` path for primitives and falls back to structural scanning for objects/arrays.
 */
export class StructuralBucketMap<K, V> {
  private readonly primitiveMap = new Map<unknown, { key: K; value: V }>();
  private readonly complexEntries: Array<{ key: K; value: V }> = [];
  private readonly ordered: Array<{ key: K; value: V }> = [];

  private static isPrimitiveKey(key: unknown): boolean {
    return key === null || (typeof key !== 'object' && typeof key !== 'function');
  }

  private static normalizePrimitive(key: unknown): unknown {
    // Normalize -0 to +0 to match Map/SameValueZero.
    return key === 0 ? 0 : key;
  }

  /** Return existing value for `key` or `undefined`. */
  get(key: K): V | undefined {
    if (StructuralBucketMap.isPrimitiveKey(key)) {
      return this.primitiveMap.get(StructuralBucketMap.normalizePrimitive(key))?.value;
    }
    for (let i = 0; i < this.complexEntries.length; i++) {
      if (wolframEqual(this.complexEntries[i].key, key)) {
        return this.complexEntries[i].value;
      }
    }
    return undefined;
  }

  /** Return `true` when `key` is already stored. */
  has(key: K): boolean {
    if (StructuralBucketMap.isPrimitiveKey(key)) {
      return this.primitiveMap.has(StructuralBucketMap.normalizePrimitive(key));
    }
    for (let i = 0; i < this.complexEntries.length; i++) {
      if (wolframEqual(this.complexEntries[i].key, key)) {
        return true;
      }
    }
    return false;
  }

  /** Store or replace `value` for `key`, preserving insertion order. */
  set(key: K, value: V): void {
    if (StructuralBucketMap.isPrimitiveKey(key)) {
      const norm = StructuralBucketMap.normalizePrimitive(key);
      const existing = this.primitiveMap.get(norm);
      if (existing !== undefined) {
        existing.value = value;
        return;
      }
      const entry = { key, value };
      this.primitiveMap.set(norm, entry);
      this.ordered.push(entry);
      return;
    }
    for (let i = 0; i < this.complexEntries.length; i++) {
      if (wolframEqual(this.complexEntries[i].key, key)) {
        this.complexEntries[i].value = value;
        return;
      }
    }
    const entry = { key, value };
    this.complexEntries.push(entry);
    this.ordered.push(entry);
  }

  /** Return all entries in first-seen insertion order. */
  entries(): readonly { readonly key: K; readonly value: V }[] {
    return this.ordered;
  }
}
