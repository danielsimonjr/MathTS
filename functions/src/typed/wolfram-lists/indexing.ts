/**
 * Wolfram Language list element access and structural editing primitives:
 * `First`, `Last`, `Append`, `AppendTo`, `Prepend`, `PrependTo`, `Insert`,
 * `Delete` (`deleteAt`), `Extract`, `ReplacePart`, `FlattenAt`, `Catenate`,
 * and `Riffle` (`#1613`).
 */
import { assertAllocSize } from '../../shared/limits.js';
import {
  assertInt,
  assertOptionalBoolean,
  isNumericTypedArray,
} from '../array-creation/helpers.js';
import {
  assertArrayInput,
  assertFunctionInput,
  assertMutableArray,
  assertPositiveInt,
  deepCloneArrays,
  parsePositionSpec,
  resolveElementIndex,
  resolveInsertIndex,
  type WolframPositionSpec,
} from './helpers.js';
import { isNothing, isSplice } from './primitives.js';

/** Rule entry `[position, replacement]` accepted by {@link replacePart}. */
export type WolframReplaceRule<T = unknown> = readonly [WolframPositionSpec, T];

/** Options object accepted by {@link riffle}. */
export interface WolframRiffleOptions {
  /** When `true`, treat an array `sep` as a single literal element rather than cycling its items. */
  readonly literal?: boolean;
}

/** Optional third argument for {@link riffle}: interval `n`, range `[imin, imax, step]`, or options. */
export type WolframRiffleSpec = number | readonly [number, number, number] | WolframRiffleOptions;

/** Validate an array or TypedArray sequence for `first` / `last`. */
function assertIndexableSequence(
  fn: string,
  value: unknown
): readonly unknown[] | ArrayLike<number> | BigInt64Array | BigUint64Array {
  if (
    Array.isArray(value) ||
    isNumericTypedArray(value) ||
    value instanceof BigInt64Array ||
    value instanceof BigUint64Array
  ) {
    return value;
  }
  throw new TypeError(`${fn}: list must be an array or TypedArray`);
}

/**
 * Return the first element of `list`, matching Wolfram `First[list]` / `First[list, default]`.
 *
 * @param list - Non-empty array or TypedArray (or empty when `defaultValue` is provided).
 * @param defaultValue - Optional fallback returned when `list` is empty.
 * @returns First element of `list`, or `defaultValue` if `list` is empty.
 * @throws TypeError if `list` is not an array or TypedArray.
 * @throws RangeError if `list` is empty and no `defaultValue` was supplied.
 */
export function first<T>(list: readonly T[]): T;
export function first<T, D>(list: readonly T[], defaultValue: D): T | D;
export function first(list: ArrayLike<number>): number;
export function first<D>(list: ArrayLike<number>, defaultValue: D): number | D;
export function first(list: unknown, defaultValue?: unknown): unknown {
  const seq = assertIndexableSequence('first', list);
  if (seq.length === 0) {
    if (arguments.length >= 2) {
      return defaultValue;
    }
    throw new RangeError('first: cannot take first element of an empty list');
  }
  return seq[0];
}

/**
 * Return the last element of `list`, matching Wolfram `Last[list]` / `Last[list, default]`.
 *
 * Exported publicly as `last`.
 *
 * @param list - Non-empty array or TypedArray (or empty when `defaultValue` is provided).
 * @param defaultValue - Optional fallback returned when `list` is empty.
 * @returns Last element of `list`, or `defaultValue` if `list` is empty.
 * @throws TypeError if `list` is not an array or TypedArray.
 * @throws RangeError if `list` is empty and no `defaultValue` was supplied.
 */
export function listLast<T>(list: readonly T[]): T;
export function listLast<T, D>(list: readonly T[], defaultValue: D): T | D;
export function listLast(list: ArrayLike<number>): number;
export function listLast<D>(list: ArrayLike<number>, defaultValue: D): number | D;
export function listLast(list: unknown, defaultValue?: unknown): unknown {
  const seq = assertIndexableSequence('last', list);
  if (seq.length === 0) {
    if (arguments.length >= 2) {
      return defaultValue;
    }
    throw new RangeError('last: cannot take last element of an empty list');
  }
  return seq[seq.length - 1];
}

/**
 * Return a new array with `elem` appended at the end, matching Wolfram `Append[list, elem]`.
 *
 * @param list - Input array (not mutated).
 * @param elem - Element to append.
 * @returns New array containing all elements of `list` followed by `elem`.
 * @throws TypeError if `list` is not an array.
 */
export function listAppend<T, U = T>(list: readonly T[], elem: U): (T | U)[] {
  const arr = assertArrayInput<T>('append', 'list', list);
  assertAllocSize('append', [arr.length + 1]);
  const out: (T | U)[] = arr.slice();
  out.push(elem);
  return out;
}

/**
 * Append `elem` to `list` in-place and return `list`, matching Wolfram `AppendTo[list, elem]`.
 *
 * @param list - Mutable array to extend in-place.
 * @param elem - Element to append.
 * @returns The mutated `list` reference.
 * @throws TypeError if `list` is not an array.
 */
export function appendTo<T>(list: T[], elem: T): T[] {
  const arr = assertMutableArray<T>('appendTo', 'list', list);
  arr.push(elem);
  return arr;
}

/**
 * Return a new array with `elem` prepended at the start, matching Wolfram `Prepend[list, elem]`.
 *
 * @param list - Input array (not mutated).
 * @param elem - Element to prepend.
 * @returns New array containing `elem` followed by all elements of `list`.
 * @throws TypeError if `list` is not an array.
 */
export function prepend<T, U = T>(list: readonly T[], elem: U): (T | U)[] {
  const arr = assertArrayInput<T>('prepend', 'list', list);
  assertAllocSize('prepend', [arr.length + 1]);
  return [elem, ...arr];
}

/**
 * Prepend `elem` to `list` in-place and return `list`, matching Wolfram `PrependTo[list, elem]`.
 *
 * @param list - Mutable array to modify in-place.
 * @param elem - Element to prepend.
 * @returns The mutated `list` reference.
 * @throws TypeError if `list` is not an array.
 */
export function prependTo<T>(list: T[], elem: T): T[] {
  const arr = assertMutableArray<T>('prependTo', 'list', list);
  arr.unshift(elem);
  return arr;
}

/** Navigate to the parent array and resolve the final index of a non-empty path. */
function resolveTargetParent(
  fn: string,
  root: unknown[],
  path: readonly number[],
  forInsert: boolean
): { parent: unknown[]; index: number } {
  if (path.length === 0) {
    throw new RangeError(`${fn}: position path must not be empty`);
  }
  let cur: unknown = root;
  for (let i = 0; i < path.length - 1; i++) {
    if (!Array.isArray(cur)) {
      throw new RangeError(`${fn}: path depth exceeds array nesting at step ${i}`);
    }
    const idx = resolveElementIndex(fn, path[i], cur.length);
    cur = cur[idx];
  }
  if (!Array.isArray(cur)) {
    throw new RangeError(`${fn}: target parent at path is not an array`);
  }
  const lastRaw = path[path.length - 1];
  const index = forInsert
    ? resolveInsertIndex(fn, lastRaw, cur.length)
    : resolveElementIndex(fn, lastRaw, cur.length);
  return { parent: cur, index };
}

/**
 * Return a new array with `elem` inserted at position(s) `pos`, matching Wolfram `Insert[list, elem, pos]`.
 *
 * Indices are 0-based; negative indices follow Wolfram's insertion convention (`-1` appends after
 * the last element, `-2` inserts before the last element, `-len - 1` prepends at index `0`).
 * Multiple positions (`number[][]`) are resolved against the original coordinates simultaneously.
 *
 * @param list - Input array (not mutated).
 * @param elem - Element to insert.
 * @param pos - Single index, path `number[]`, or list of paths `number[][]`.
 * @returns New array with `elem` inserted.
 * @throws TypeError if `list` is not an array or `pos` is invalid.
 * @throws RangeError if any position is out of bounds.
 */
export function listInsert<T = unknown>(
  list: readonly T[],
  elem: unknown,
  pos: WolframPositionSpec
): unknown[] {
  const arr = assertArrayInput<T>('insert', 'list', list);
  const parsed = parsePositionSpec('insert', pos);
  const cloned = deepCloneArrays(arr) as unknown[];
  if (parsed.paths.length === 0) {
    return cloned;
  }

  // Resolve every target against the original structure before mutating `cloned`.
  const resolved: Array<{ depth: number; parent: unknown[]; index: number; order: number }> = [];
  for (let i = 0; i < parsed.paths.length; i++) {
    const path = parsed.paths[i];
    const target = resolveTargetParent('insert', cloned, path, true);
    resolved.push({ depth: path.length, parent: target.parent, index: target.index, order: i });
  }

  // Apply deepest first, then descending index within each parent so indices never shift.
  resolved.sort((a, b) => b.depth - a.depth || b.index - a.index || b.order - a.order);
  for (let i = 0; i < resolved.length; i++) {
    const { parent, index } = resolved[i];
    parent.splice(index, 0, elem);
  }
  return cloned;
}

/**
 * Return a new array with element(s) at `pos` removed, matching Wolfram `Delete[list, pos]`.
 *
 * Named `deleteAt` to avoid the JavaScript reserved keyword `delete`.
 * Indices are 0-based (`-1` selects the last element). Multiple positions (`number[][]`)
 * are resolved against the original structure simultaneously without index shift.
 *
 * @param list - Input array (not mutated).
 * @param pos - Single index, path `number[]`, or list of paths `number[][]`.
 * @returns New array with specified element(s) removed.
 * @throws TypeError if `list` is not an array or `pos` is invalid.
 * @throws RangeError if any position is out of bounds.
 */
export function deleteAt<T = unknown>(list: readonly T[], pos: WolframPositionSpec): unknown[] {
  const arr = assertArrayInput<T>('deleteAt', 'list', list);
  const parsed = parsePositionSpec('deleteAt', pos);
  const cloned = deepCloneArrays(arr) as unknown[];
  if (parsed.paths.length === 0) {
    return cloned;
  }

  const resolved: Array<{ depth: number; parent: unknown[]; index: number }> = [];
  for (let i = 0; i < parsed.paths.length; i++) {
    const path = parsed.paths[i];
    const target = resolveTargetParent('deleteAt', cloned, path, false);
    resolved.push({ depth: path.length, parent: target.parent, index: target.index });
  }

  // Deduplicate identical (parent, index) pairs and delete deepest + highest index first.
  resolved.sort((a, b) => b.depth - a.depth || b.index - a.index);
  const seen = new Map<unknown[], Set<number>>();
  for (let i = 0; i < resolved.length; i++) {
    const { parent, index } = resolved[i];
    let set = seen.get(parent);
    if (set === undefined) {
      set = new Set<number>();
      seen.set(parent, set);
    }
    if (set.has(index)) continue;
    set.add(index);
    parent.splice(index, 1);
  }
  return cloned;
}

/** Traverse `root` along a single path `path` (empty path returns `root`). */
function readAtPath(fn: string, root: unknown, path: readonly number[]): unknown {
  let cur: unknown = root;
  for (let i = 0; i < path.length; i++) {
    if (!Array.isArray(cur)) {
      throw new RangeError(`${fn}: path depth exceeds array nesting at step ${i}`);
    }
    const idx = resolveElementIndex(fn, path[i], cur.length);
    cur = cur[idx];
  }
  return cur;
}

/**
 * Extract element(s) at position(s) `pos` from `list`, matching Wolfram `Extract[list, pos, h?]`.
 *
 * - `pos: number` -> single top-level element (supports negative indices)
 * - `pos: number[]` -> single nested element at path `[i, j, ...]`
 * - `pos: number[][]` -> array of extracted elements (directly accepts output of `position()`;
 *   an empty `[]` yields `[]`, while `[[]]` yields `[list]`)
 * - Optional `transform` (Wolfram head `h`) is applied to each extracted value.
 *
 * @param list - Input array.
 * @param pos - Single index, single path, or array of paths.
 * @param transform - Optional function applied to each extracted value.
 * @returns Extracted value (single position) or array of extracted values (multiple positions).
 * @throws TypeError if `list`, `pos`, or `transform` has an invalid type.
 * @throws RangeError if any position is out of bounds.
 */
export function extract<T = unknown>(
  list: readonly T[],
  pos: WolframPositionSpec,
  transform?: (value: unknown) => unknown
): unknown {
  const arr = assertArrayInput<T>('extract', 'list', list);
  if (transform !== undefined) {
    assertFunctionInput('extract', 'transform', transform);
  }
  const parsed = parsePositionSpec('extract', pos);
  if (!parsed.multiple) {
    const value = readAtPath('extract', arr, parsed.paths[0]);
    return transform ? transform(value) : value;
  }
  const out = new Array<unknown>(parsed.paths.length);
  for (let i = 0; i < parsed.paths.length; i++) {
    const value = readAtPath('extract', arr, parsed.paths[i]);
    out[i] = transform ? transform(value) : value;
  }
  return out;
}

/** Normalize the `rules` argument of the 2-argument `replacePart(list, rules)` overload. */
function normalizeReplaceRules(
  rules: unknown
): Array<{ readonly pos: WolframPositionSpec; readonly value: unknown }> {
  if (rules instanceof Map) {
    const out: Array<{ readonly pos: WolframPositionSpec; readonly value: unknown }> = [];
    for (const [k, v] of rules.entries()) {
      out.push({ pos: k as WolframPositionSpec, value: v });
    }
    return out;
  }
  if (Array.isArray(rules)) {
    const out: Array<{ readonly pos: WolframPositionSpec; readonly value: unknown }> = [];
    for (let i = 0; i < rules.length; i++) {
      const entry = rules[i];
      if (!Array.isArray(entry) || entry.length !== 2) {
        throw new TypeError(`replacePart: rules[${i}] must be a [position, value] tuple`);
      }
      out.push({ pos: entry[0] as WolframPositionSpec, value: entry[1] });
    }
    return out;
  }
  if (typeof rules === 'object' && rules !== null) {
    const out: Array<{ readonly pos: WolframPositionSpec; readonly value: unknown }> = [];
    for (const [key, val] of Object.entries(rules as Record<string, unknown>)) {
      const idx = Number(key);
      if (!Number.isInteger(idx)) {
        throw new TypeError(`replacePart: object rule key "${key}" must be an integer index`);
      }
      out.push({ pos: idx, value: val });
    }
    return out;
  }
  throw new TypeError(
    'replacePart: rules must be an array of [position, value] pairs, a Map, or an index record'
  );
}

/**
 * Return a copy of `list` with elements at specified position(s) replaced, matching
 * Wolfram `ReplacePart[expr, pos -> val]` and `ReplacePart[expr, {pos1 -> val1, ...}]`.
 *
 * Honors {@link nothing} (removes the replaced element) and {@link splice} (expands inline).
 *
 * @param list - Input array (not mutated).
 * @param posOrRules - Position spec (3-arg form) or list/Map/record of `[pos, value]` rules (2-arg form).
 * @param replacement - Replacement value (3-arg form).
 * @returns New array with replacements applied.
 * @throws TypeError if `list` is not an array or position/rules are invalid.
 * @throws RangeError if any position is out of bounds.
 */
export function replacePart<T = unknown>(
  list: readonly T[],
  pos: WolframPositionSpec,
  replacement: unknown
): unknown[];
export function replacePart<T = unknown>(
  list: readonly T[],
  rules:
    | readonly WolframReplaceRule[]
    | ReadonlyMap<WolframPositionSpec, unknown>
    | Readonly<Record<string, unknown>>
): unknown[];
export function replacePart<T = unknown>(
  list: readonly T[],
  posOrRules: unknown,
  replacement?: unknown
): unknown[] {
  const arr = assertArrayInput<T>('replacePart', 'list', list);
  const cloned = deepCloneArrays(arr) as unknown[];

  const ruleList: Array<{ readonly pos: WolframPositionSpec; readonly value: unknown }> =
    arguments.length >= 3
      ? [{ pos: posOrRules as WolframPositionSpec, value: replacement }]
      : normalizeReplaceRules(posOrRules);

  const edits: Array<{
    depth: number;
    parent: unknown[];
    index: number;
    value: unknown;
    order: number;
  }> = [];
  let order = 0;
  for (let r = 0; r < ruleList.length; r++) {
    const parsed = parsePositionSpec('replacePart', ruleList[r].pos);
    for (let i = 0; i < parsed.paths.length; i++) {
      const path = parsed.paths[i];
      const target = resolveTargetParent('replacePart', cloned, path, false);
      edits.push({
        depth: path.length,
        parent: target.parent,
        index: target.index,
        value: ruleList[r].value,
        order: order++,
      });
    }
  }

  // First apply plain in-place value replacements in rule order (earlier rule wins? In Wolfram first rule wins,
  // but for multi-rule lists users expect sequential or first-match; let's record final replacement per (parent, index)).
  const editMap = new Map<unknown[], Map<number, { depth: number; value: unknown }>>();
  for (let i = 0; i < edits.length; i++) {
    const e = edits[i];
    let byIndex = editMap.get(e.parent);
    if (byIndex === undefined) {
      byIndex = new Map<number, { depth: number; value: unknown }>();
      editMap.set(e.parent, byIndex);
    }
    if (!byIndex.has(e.index)) {
      byIndex.set(e.index, { depth: e.depth, value: e.value });
    }
  }

  const finalEdits: Array<{ depth: number; parent: unknown[]; index: number; value: unknown }> = [];
  for (const [parent, byIndex] of editMap.entries()) {
    for (const [index, info] of byIndex.entries()) {
      finalEdits.push({ depth: info.depth, parent, index, value: info.value });
    }
  }

  // Apply deepest first, descending index within each parent so Nothing/Splice edits never shift indices.
  finalEdits.sort((a, b) => b.depth - a.depth || b.index - a.index);
  for (let i = 0; i < finalEdits.length; i++) {
    const { parent, index, value } = finalEdits[i];
    if (isNothing(value)) {
      parent.splice(index, 1);
    } else if (isSplice(value)) {
      const items = value.items.filter((item) => !isNothing(item));
      parent.splice(index, 1, ...items);
    } else {
      parent[index] = value;
    }
  }
  return cloned;
}

/**
 * Flatten one level of sub-array(s) at position(s) `pos`, matching Wolfram `FlattenAt[list, pos]`.
 *
 * Non-array elements at target positions are left unchanged. Multiple positions (`number[][]`)
 * are resolved simultaneously without index shift.
 *
 * @param list - Input array (not mutated).
 * @param pos - Single index, single path, or array of paths.
 * @returns New array with sublists at `pos` flattened into their enclosing array.
 * @throws TypeError if `list` is not an array or `pos` is invalid.
 * @throws RangeError if any position is out of bounds.
 */
export function flattenAt<T = unknown>(list: readonly T[], pos: WolframPositionSpec): unknown[] {
  const arr = assertArrayInput<T>('flattenAt', 'list', list);
  const parsed = parsePositionSpec('flattenAt', pos);
  const cloned = deepCloneArrays(arr) as unknown[];
  if (parsed.paths.length === 0) {
    return cloned;
  }

  const resolved: Array<{ depth: number; parent: unknown[]; index: number }> = [];
  for (let i = 0; i < parsed.paths.length; i++) {
    const path = parsed.paths[i];
    const target = resolveTargetParent('flattenAt', cloned, path, false);
    resolved.push({ depth: path.length, parent: target.parent, index: target.index });
  }

  resolved.sort((a, b) => b.depth - a.depth || b.index - a.index);
  const seen = new Map<unknown[], Set<number>>();
  for (let i = 0; i < resolved.length; i++) {
    const { parent, index } = resolved[i];
    let set = seen.get(parent);
    if (set === undefined) {
      set = new Set<number>();
      seen.set(parent, set);
    }
    if (set.has(index)) continue;
    set.add(index);
    const val = parent[index];
    if (Array.isArray(val)) {
      parent.splice(index, 1, ...val);
    }
  }
  return cloned;
}

/**
 * Join elements of a list of lists one level deep, matching Wolfram `Catenate[{l1, l2, ...}]`.
 *
 * @param lists - Array of arrays (or numeric TypedArrays) to concatenate.
 * @returns Single flat array containing all elements of the sublists in order.
 * @throws TypeError if `lists` is not an array or any element is not an array / TypedArray.
 * @throws RangeError if total combined length exceeds allocation limits.
 */
export function catenate<T = unknown>(lists: readonly (readonly T[])[]): T[] {
  const outer = assertArrayInput<unknown>('catenate', 'lists', lists);
  let total = 0;
  for (let i = 0; i < outer.length; i++) {
    const sub = outer[i];
    if (!Array.isArray(sub) && !isNumericTypedArray(sub)) {
      throw new TypeError(`catenate: lists[${i}] must be an array or numeric TypedArray`);
    }
    total += sub.length;
  }
  assertAllocSize('catenate', [total]);

  const out = new Array<T>(total);
  let k = 0;
  for (let i = 0; i < outer.length; i++) {
    const sub = outer[i] as ArrayLike<T>;
    for (let j = 0; j < sub.length; j++) {
      out[k++] = sub[j];
    }
  }
  return out;
}

/** Type guard for `{ literal?: boolean }` riffle options. */
function isRiffleOptions(value: unknown): value is WolframRiffleOptions {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Intersperse separator element(s) between elements of `list`, matching Wolfram `Riffle`:
 *
 * - `riffle(list, x)`: inserts `x` between every pair of adjacent elements.
 * - `riffle(list, [x1, x2, ...])`: cycles separators between elements; when `sep.length >= list.length`,
 *   appends the `list.length`-th separator after the last element (exact Wolfram semantics).
 * - `riffle(list, x, n)`: inserts `x` at every `n`-th output position (1-based Wolfram stride `n >= 2`).
 * - `riffle(list, x, [imin, imax, step])`: inserts `x` at 0-based positions `imin, imin + step, ... <= imax`.
 * - `riffle(list, arr, { literal: true })`: inserts `arr` itself as a single scalar separator.
 *
 * @param list - Input array.
 * @param sep - Separator element or array of cycling separators.
 * @param specOrOptions - Optional interval `n`, `[imin, imax, step]` spec, or `{ literal: true }`.
 * @returns New array with separators interspersed.
 * @throws TypeError if `list` is not an array or `specOrOptions` has an invalid type.
 * @throws RangeError if interval parameters are invalid or result exceeds allocation limits.
 */
export function riffle<T, S = T>(
  list: readonly T[],
  sep: S | readonly S[],
  specOrOptions?: WolframRiffleSpec
): (T | S)[] {
  const arr = assertArrayInput<T>('riffle', 'list', list);

  let literal = false;
  let intervalN: number | undefined;
  let rangeSpec: readonly [number, number, number] | undefined;

  if (specOrOptions !== undefined) {
    if (typeof specOrOptions === 'number') {
      intervalN = assertPositiveInt('riffle', 'n', specOrOptions);
      if (intervalN < 2) {
        throw new RangeError('riffle: interval n must be an integer >= 2');
      }
    } else if (Array.isArray(specOrOptions)) {
      if (specOrOptions.length !== 3) {
        throw new RangeError('riffle: position spec must be a 3-element tuple [imin, imax, step]');
      }
      const imin = assertInt('riffle', 'spec[0]', specOrOptions[0]);
      const imax = assertInt('riffle', 'spec[1]', specOrOptions[1]);
      const step = assertPositiveInt('riffle', 'spec[2]', specOrOptions[2]);
      if (imin < 0) {
        throw new RangeError('riffle: spec[0] (imin) must be non-negative');
      }
      rangeSpec = [imin, imax, step];
    } else if (isRiffleOptions(specOrOptions)) {
      literal = assertOptionalBoolean('riffle', 'literal', specOrOptions.literal, false);
    } else {
      throw new TypeError(
        'riffle: third argument must be an integer n, [imin, imax, step], or options'
      );
    }
  }

  const m = arr.length;
  if (rangeSpec !== undefined) {
    const [imin, imax, step] = rangeSpec;
    if (m === 0) return [];
    const out: (T | S)[] = [];
    let srcIdx = 0;
    let outIdx = 0;
    const cap = imax < 0 ? Number.POSITIVE_INFINITY : imax;
    const maxLen = m * 2 + 16;
    assertAllocSize('riffle', [
      Math.min(maxLen, m + Math.max(0, Math.floor((m + 1) / Math.max(1, step - 1)) + 2)),
    ]);
    while (srcIdx < m) {
      if (outIdx >= imin && outIdx <= cap && (outIdx - imin) % step === 0) {
        out.push(sep as S);
        outIdx++;
      } else {
        out.push(arr[srcIdx++]);
        outIdx++;
      }
    }
    if (outIdx >= imin && outIdx <= cap && (outIdx - imin) % step === 0) {
      out.push(sep as S);
    }
    return out;
  }

  if (intervalN !== undefined) {
    if (m === 0) return [];
    const stride = intervalN - 1;
    const inserts = Math.floor((m - 1) / stride);
    assertAllocSize('riffle', [m + inserts]);
    const out: (T | S)[] = [];
    for (let i = 0; i < m; i++) {
      out.push(arr[i]);
      if (i < m - 1 && (i + 1) % stride === 0) {
        out.push(sep as S);
      }
    }
    return out;
  }

  if (!literal && Array.isArray(sep)) {
    const seps = sep as readonly S[];
    if (m === 0) return [];
    if (seps.length === 0) return arr.slice();
    const trailing = seps.length >= m;
    const outLen = trailing ? 2 * m : 2 * m - 1;
    assertAllocSize('riffle', [outLen]);
    const out = new Array<T | S>(outLen);
    let k = 0;
    for (let i = 0; i < m; i++) {
      out[k++] = arr[i];
      if (i < m - 1 || trailing) {
        out[k++] = seps[i % seps.length];
      }
    }
    return out;
  }

  if (m <= 1) {
    return arr.slice();
  }
  const outLen = 2 * m - 1;
  assertAllocSize('riffle', [outLen]);
  const out = new Array<T | S>(outLen);
  let k = 0;
  for (let i = 0; i < m; i++) {
    out[k++] = arr[i];
    if (i < m - 1) {
      out[k++] = sep as S;
    }
  }
  return out;
}
