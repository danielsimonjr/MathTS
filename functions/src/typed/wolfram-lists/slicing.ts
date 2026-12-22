/**
 * Wolfram Language partitioning, slicing, taking, splitting, and subsequence
 * primitives: `Partition` (`partition`), `TakeDrop` (`takeDrop`), `TakeList`
 * (`takeList`), `TakeWhile` (`takeWhile`), `LengthWhile` (`lengthWhile`),
 * `Split` (`split`), `SplitBy` (`splitBy`), and `Subsequences` (`subsequences`)
 * (`#1613`).
 */
import { assertAllocSize } from '../../shared/limits.js';
import { assertInt, assertNonNegInt, assertOptionalOptions } from '../array-creation/helpers.js';
import {
  assertArrayInput,
  assertFunctionInput,
  assertPositiveInt,
  resolveElementIndex,
  wolframEqual,
} from './helpers.js';
import { isUpTo, type UpToSpec } from './primitives.js';

/** Options controlling overhang alignment and padding for {@link listPartition}. */
export interface WolframPartitionOptions<P = unknown> {
  /**
   * Alignment spec matching Wolfram's 4th argument `k` or `[kL, kR]` (1-based positions
   * in the first and last blocks; negative counts from the right end of a block).
   */
  readonly alignment?: number | readonly [number, number];
  /**
   * Padding mode: `'cyclic'` (default when `alignment` is supplied without `padding`),
   * `'value'` (pad using `padding`), or `'none'` (Wolfram `{}` — ragged overhang blocks).
   */
  readonly padMode?: 'cyclic' | 'value' | 'none';
  /** Fixed padding value or cyclic array of padding values used when `padMode` is `'value'`. */
  readonly padding?: P | readonly P[];
}

/** Single take specification accepted by {@link takeList}: integer count or `upTo(n)`. */
export type WolframTakeSpec = number | UpToSpec;

/** Spec accepted by {@link takeDrop}: integer count, `upTo(n)`, or 0-based inclusive `[start, end, step?]`. */
export type WolframTakeDropSpec =
  number | UpToSpec | readonly [number, number] | readonly [number, number, number];

/** Length specification accepted by {@link subsequences}. */
export type WolframSubsequenceSpec =
  | number
  | UpToSpec
  | readonly [number]
  | readonly [number, number]
  | readonly [number, number, number];

/** Resolve a 1-based Wolfram block alignment index into 0-based `[0, n - 1]`. */
function resolveAlignmentPos(fn: string, raw: number, blockSize: number): number {
  const k = assertInt(fn, 'alignment', raw);
  if (k === 0) {
    throw new RangeError(`${fn}: alignment index must be non-zero`);
  }
  const zeroBased = k > 0 ? k - 1 : blockSize + k;
  if (zeroBased < 0 || zeroBased >= blockSize) {
    throw new RangeError(`${fn}: alignment index ${k} out of bounds for block size ${blockSize}`);
  }
  return zeroBased;
}

/**
 * Partition `list` into non-overlapping or sliding sublists of length `n` with offset `d`,
 * matching Wolfram `Partition[list, n, d?, k?, x?]`.
 *
 * Exported publicly as `partition` (leaving `tensor.partition` and `partitionSelect` untouched).
 * Pass `upTo(n)` for the first size argument to include a shorter trailing block (matching
 * Wolfram `Partition[list, UpTo[n], d]`).
 *
 * @param list - Input array.
 * @param n - Block length (positive integer) or `upTo(k)` (`k >= 1`).
 * @param d - Step/offset between successive blocks (positive integer, defaults to block size).
 * @param options - Optional Wolfram overhang alignment and padding settings.
 * @returns Array of partitioned sublists.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if `n` or `d` is non-positive/non-integer or output exceeds allocation limits.
 */
export function listPartition<T, P = T>(
  list: readonly T[],
  n: number | UpToSpec,
  d?: number,
  options?: WolframPartitionOptions<P>
): (T | P)[][] {
  const arr = assertArrayInput<T>('partition', 'list', list);

  let blockSize: number;
  let allowShortTail = false;
  if (isUpTo(n)) {
    if (n.count === Number.POSITIVE_INFINITY) {
      blockSize = arr.length;
      allowShortTail = true;
    } else {
      blockSize = assertPositiveInt('partition', 'n.count', n.count);
      allowShortTail = true;
    }
  } else {
    blockSize = assertPositiveInt('partition', 'n', n);
  }

  const step = d === undefined ? Math.max(1, blockSize) : assertPositiveInt('partition', 'd', d);
  const opts = assertOptionalOptions('partition', options);

  if (arr.length === 0) {
    return [];
  }

  if (opts?.alignment === undefined) {
    if (blockSize === 0) {
      return [];
    }
    const numBlocks = allowShortTail
      ? Math.ceil(arr.length / step)
      : arr.length < blockSize
        ? 0
        : Math.floor((arr.length - blockSize) / step) + 1;

    assertAllocSize('partition', [numBlocks, Math.min(blockSize, arr.length)]);
    const out = new Array<(T | P)[]>(numBlocks);
    for (let b = 0; b < numBlocks; b++) {
      const start = b * step;
      const end = Math.min(start + blockSize, arr.length);
      out[b] = arr.slice(start, end);
    }
    return out;
  }

  // Overhang alignment mode (Wolfram Partition[list, n, d, {kL, kR}, pad]).
  const rawAlign = opts.alignment;
  let kL: number;
  let kR: number;
  if (typeof rawAlign === 'number') {
    kL = resolveAlignmentPos('partition', rawAlign, blockSize);
    kR = kL;
  } else if (Array.isArray(rawAlign) && rawAlign.length === 2) {
    kL = resolveAlignmentPos('partition', rawAlign[0], blockSize);
    kR = resolveAlignmentPos('partition', rawAlign[1], blockSize);
  } else {
    throw new TypeError('partition: alignment must be a non-zero integer or [kL, kR] tuple');
  }

  const hasPaddingProp = Object.hasOwn(opts, 'padding') && opts.padding !== undefined;
  const rawPadMode = opts.padMode;
  if (
    rawPadMode !== undefined &&
    rawPadMode !== 'cyclic' &&
    rawPadMode !== 'value' &&
    rawPadMode !== 'none'
  ) {
    throw new TypeError('partition: padMode must be "cyclic", "value", or "none"');
  }
  const padMode: 'cyclic' | 'value' | 'none' = rawPadMode ?? (hasPaddingProp ? 'value' : 'cyclic');

  const firstStart = -kL;
  const maxStart = arr.length - 1 - kR;
  if (firstStart > maxStart) {
    return [];
  }
  const numBlocks = Math.floor((maxStart - firstStart) / step) + 1;
  assertAllocSize('partition', [numBlocks, blockSize]);

  const padArray =
    padMode === 'value' && Array.isArray(opts.padding) ? (opts.padding as readonly P[]) : null;
  const padScalar = padMode === 'value' && !padArray ? (opts.padding as P) : undefined;
  if (padArray !== null && padArray.length === 0) {
    // Empty padding list behaves like Wolfram `{}` -> no padding (ragged overhang).
    const out = new Array<(T | P)[]>(numBlocks);
    for (let b = 0; b < numBlocks; b++) {
      const start = firstStart + b * step;
      const chunk: (T | P)[] = [];
      for (let j = 0; j < blockSize; j++) {
        const idx = start + j;
        if (idx >= 0 && idx < arr.length) {
          chunk.push(arr[idx]);
        }
      }
      out[b] = chunk;
    }
    return out;
  }

  const out = new Array<(T | P)[]>(numBlocks);
  for (let b = 0; b < numBlocks; b++) {
    const start = firstStart + b * step;
    const chunk: (T | P)[] = [];
    for (let j = 0; j < blockSize; j++) {
      const idx = start + j;
      if (idx >= 0 && idx < arr.length) {
        chunk.push(arr[idx]);
      } else if (padMode === 'none') {
        continue;
      } else if (padMode === 'cyclic') {
        const mod = ((idx % arr.length) + arr.length) % arr.length;
        chunk.push(arr[mod]);
      } else if (padArray !== null) {
        const padIdx = ((idx % padArray.length) + padArray.length) % padArray.length;
        chunk.push(padArray[padIdx]);
      } else {
        chunk.push(padScalar as P);
      }
    }
    out[b] = chunk;
  }
  return out;
}

/**
 * Split `list` into `[taken, dropped]` according to `spec`, matching Wolfram `TakeDrop[list, spec]`.
 *
 * - Non-negative integer `n`: takes first `n` elements and drops them (`[list.slice(0, n), list.slice(n)]`).
 * - Negative integer `-n`: takes last `n` elements and drops them (`[list.slice(-n), list.slice(0, -n)]`).
 * - `upTo(n)`: takes at most `n` elements without throwing when `n > list.length`.
 * - `[start, end]` or `[start, end, step]`: 0-based inclusive index slice (negative indices allowed);
 *   returns `[selectedElements, remainingElements]`.
 *
 * @param list - Input array.
 * @param spec - Count, `upTo(n)`, or inclusive range tuple `[start, end, step?]`.
 * @returns Two-element tuple `[taken, dropped]`.
 * @throws TypeError if `list` is not an array or `spec` has an invalid type.
 * @throws RangeError if a fixed count or index exceeds list bounds.
 */
export function takeDrop<T>(list: readonly T[], spec: WolframTakeDropSpec): [T[], T[]] {
  const arr = assertArrayInput<T>('takeDrop', 'list', list);
  const len = arr.length;

  if (isUpTo(spec)) {
    const n = Math.min(len, spec.count);
    return [arr.slice(0, n), arr.slice(n)];
  }
  if (typeof spec === 'number') {
    const n = assertInt('takeDrop', 'n', spec);
    if (Math.abs(n) > len) {
      throw new RangeError(`takeDrop: cannot take ${n} elements from list of length ${len}`);
    }
    if (n >= 0) {
      return [arr.slice(0, n), arr.slice(n)];
    }
    const splitAt = len + n;
    return [arr.slice(splitAt), arr.slice(0, splitAt)];
  }
  if (Array.isArray(spec) && (spec.length === 2 || spec.length === 3)) {
    const step = spec.length === 3 ? assertInt('takeDrop', 'spec[2]', spec[2]) : 1;
    if (step === 0) {
      throw new RangeError('takeDrop: range step must not be zero');
    }
    if (len === 0) {
      throw new RangeError('takeDrop: range spec out of bounds for empty list');
    }
    const start = resolveElementIndex('takeDrop', spec[0], len);
    const end = resolveElementIndex('takeDrop', spec[1], len);
    const takenIndices = new Set<number>();
    const taken: T[] = [];
    if (step > 0) {
      for (let i = start; i <= end; i += step) {
        takenIndices.add(i);
        taken.push(arr[i]);
      }
    } else {
      for (let i = start; i >= end; i += step) {
        takenIndices.add(i);
        taken.push(arr[i]);
      }
    }
    const dropped: T[] = [];
    for (let i = 0; i < len; i++) {
      if (!takenIndices.has(i)) {
        dropped.push(arr[i]);
      }
    }
    return [taken, dropped];
  }
  throw new TypeError(
    'takeDrop: spec must be an integer, upTo(n), or [start, end, step?] range tuple'
  );
}

/**
 * Partition `list` sequentially into sublists whose lengths are given by `specs`,
 * matching Wolfram `TakeList[list, {n1, n2, ...}]`.
 *
 * Each entry in `specs` may be a non-negative integer (takes from front of remaining),
 * a negative integer (takes from back of remaining), or `upTo(k)` (takes up to `k` from front).
 *
 * @param list - Input array.
 * @param specs - Array of take specifications.
 * @returns Array of sublists matching each entry in `specs`.
 * @throws TypeError if `list` or `specs` is not an array, or any spec has an invalid type.
 * @throws RangeError if a fixed count exceeds the remaining available elements.
 */
export function takeList<T>(list: readonly T[], specs: readonly WolframTakeSpec[]): T[][] {
  const arr = assertArrayInput<T>('takeList', 'list', list);
  const specArr = assertArrayInput<unknown>('takeList', 'specs', specs);
  assertAllocSize('takeList', [specArr.length]);

  let lo = 0;
  let hi = arr.length;
  const out = new Array<T[]>(specArr.length);

  for (let i = 0; i < specArr.length; i++) {
    const spec = specArr[i];
    const remaining = hi - lo;
    if (isUpTo(spec)) {
      const n = Math.min(remaining, spec.count);
      out[i] = arr.slice(lo, lo + n);
      lo += n;
    } else if (typeof spec === 'number') {
      const n = assertInt('takeList', `specs[${i}]`, spec);
      if (Math.abs(n) > remaining) {
        throw new RangeError(`takeList: specs[${i}] (${n}) exceeds remaining length ${remaining}`);
      }
      if (n >= 0) {
        out[i] = arr.slice(lo, lo + n);
        lo += n;
      } else {
        const start = hi + n;
        out[i] = arr.slice(start, hi);
        hi = start;
      }
    } else {
      throw new TypeError(`takeList: specs[${i}] must be an integer or upTo(n)`);
    }
  }
  return out;
}

/**
 * Return the longest contiguous prefix of `list` whose elements satisfy `pred`,
 * matching Wolfram `TakeWhile[list, crit]`.
 *
 * @param list - Input array.
 * @param pred - Predicate called with `(value, index)`.
 * @returns Prefix array of elements while `pred` returns truthy.
 * @throws TypeError if `list` is not an array or `pred` is not a function.
 */
export function takeWhile<T>(list: readonly T[], pred: (value: T, index: number) => boolean): T[] {
  const arr = assertArrayInput<T>('takeWhile', 'list', list);
  assertFunctionInput('takeWhile', 'pred', pred);
  let count = 0;
  while (count < arr.length && pred(arr[count], count)) {
    count++;
  }
  return arr.slice(0, count);
}

/**
 * Return the number of contiguous leading elements of `list` satisfying `pred`,
 * matching Wolfram `LengthWhile[list, crit]`.
 *
 * @param list - Input array.
 * @param pred - Predicate called with `(value, index)`.
 * @returns Non-negative length of the matching prefix.
 * @throws TypeError if `list` is not an array or `pred` is not a function.
 */
export function lengthWhile<T>(
  list: readonly T[],
  pred: (value: T, index: number) => boolean
): number {
  const arr = assertArrayInput<T>('lengthWhile', 'list', list);
  assertFunctionInput('lengthWhile', 'pred', pred);
  let count = 0;
  while (count < arr.length && pred(arr[count], count)) {
    count++;
  }
  return count;
}

/**
 * Split `list` into contiguous runs of equal adjacent elements (or adjacent elements
 * satisfying `sameTest`), matching Wolfram `Split[list, test?]`.
 *
 * @param list - Input array.
 * @param sameTest - Optional binary predicate `(prev, curr) => boolean` (defaults to structural equality).
 * @returns Array of non-empty runs (`[]` for empty input).
 * @throws TypeError if `list` is not an array or `sameTest` is provided and not a function.
 */
export function listSplit<T>(list: readonly T[], sameTest?: (prev: T, curr: T) => boolean): T[][] {
  const arr = assertArrayInput<T>('split', 'list', list);
  if (sameTest !== undefined) {
    assertFunctionInput('split', 'sameTest', sameTest);
  }
  if (arr.length === 0) {
    return [];
  }
  const runs: T[][] = [[arr[0]]];
  for (let i = 1; i < arr.length; i++) {
    const prev = arr[i - 1];
    const curr = arr[i];
    const same = sameTest ? Boolean(sameTest(prev, curr)) : wolframEqual(prev, curr);
    if (same) {
      runs[runs.length - 1].push(curr);
    } else {
      runs.push([curr]);
    }
  }
  return runs;
}

/**
 * Split `list` into contiguous runs of adjacent elements having equal key values under
 * `keyFn` (or recursively under a pipeline of key functions `[f1, f2, ...]`), matching
 * Wolfram `SplitBy[list, f]` and `SplitBy[list, {f1, f2, ...}]`.
 *
 * @param list - Input array.
 * @param keyFn - Key function `(value, index) => key` or non-empty array of key functions.
 * @returns Array of runs (nested when multiple key functions are supplied).
 * @throws TypeError if `list` is not an array or `keyFn` is invalid.
 * @throws RangeError if an empty array of key functions is supplied.
 */
export function splitBy<T>(list: readonly T[], keyFn: (value: T, index: number) => unknown): T[][];
export function splitBy<T>(
  list: readonly T[],
  keyFns: readonly ((value: T, index: number) => unknown)[]
): unknown[];
export function splitBy<T>(
  list: readonly T[],
  keyFn: ((value: T, index: number) => unknown) | readonly ((value: T, index: number) => unknown)[]
): unknown[] {
  const arr = assertArrayInput<T>('splitBy', 'list', list);

  if (Array.isArray(keyFn)) {
    if (keyFn.length === 0) {
      throw new RangeError('splitBy: key function array must not be empty');
    }
    for (let i = 0; i < keyFn.length; i++) {
      assertFunctionInput('splitBy', `keyFn[${i}]`, keyFn[i]);
    }
    const firstRuns = splitBySingle(arr, keyFn[0]);
    if (keyFn.length === 1) {
      return firstRuns;
    }
    const rest = keyFn.slice(1);
    return firstRuns.map((run) => splitBy(run, rest));
  }

  const fn = assertFunctionInput('splitBy', 'keyFn', keyFn) as (value: T, index: number) => unknown;
  return splitBySingle(arr, fn);
}

/** Single-level implementation of {@link splitBy}. */
function splitBySingle<T>(arr: readonly T[], fn: (value: T, index: number) => unknown): T[][] {
  if (arr.length === 0) {
    return [];
  }
  let prevKey = fn(arr[0], 0);
  const runs: T[][] = [[arr[0]]];
  for (let i = 1; i < arr.length; i++) {
    const currKey = fn(arr[i], i);
    if (wolframEqual(prevKey, currKey)) {
      runs[runs.length - 1].push(arr[i]);
    } else {
      runs.push([arr[i]]);
      prevKey = currKey;
    }
  }
  return runs;
}

/**
 * Return contiguous subsequences (sublists) of `list`, matching Wolfram `Subsequences[list, nspec?]`:
 *
 * - `subsequences(list)` -> all lengths `0` through `list.length`
 * - `subsequences(list, n)` or `subsequences(list, upTo(n))` -> lengths `0` through `min(n, list.length)`
 * - `subsequences(list, [n])` -> only subsequences of exact length `n`
 * - `subsequences(list, [nmin, nmax])` -> lengths `nmin` through `min(nmax, list.length)`
 * - `subsequences(list, [nmin, nmax, step])` -> lengths `nmin, nmin + step, ... <= min(nmax, list.length)`
 *
 * @param list - Input array.
 * @param spec - Optional subsequence length specification.
 * @returns Array of contiguous sublists ordered by length then start index.
 * @throws TypeError if `list` is not an array or `spec` has an invalid type.
 * @throws RangeError if length bounds are invalid or total output exceeds allocation limits.
 */
export function subsequences<T>(list: readonly T[], spec?: WolframSubsequenceSpec): T[][] {
  const arr = assertArrayInput<T>('subsequences', 'list', list);
  const len = arr.length;

  let kMin = 0;
  let kMax = len;
  let kStep = 1;

  if (spec !== undefined) {
    if (isUpTo(spec)) {
      kMin = 0;
      kMax = Math.min(len, spec.count);
    } else if (typeof spec === 'number') {
      if (spec === Number.POSITIVE_INFINITY) {
        kMin = 0;
        kMax = len;
      } else {
        kMin = 0;
        kMax = Math.min(len, assertNonNegInt('subsequences', 'spec', spec));
      }
    } else if (Array.isArray(spec)) {
      if (spec.length === 1) {
        const k = assertNonNegInt('subsequences', 'spec[0]', spec[0]);
        kMin = k;
        kMax = k;
      } else if (spec.length === 2 || spec.length === 3) {
        kMin = assertNonNegInt('subsequences', 'spec[0]', spec[0]);
        kMax =
          spec[1] === Number.POSITIVE_INFINITY
            ? len
            : assertNonNegInt('subsequences', 'spec[1]', spec[1]);
        if (spec.length === 3) {
          kStep = assertPositiveInt('subsequences', 'spec[2]', spec[2]);
        }
      } else {
        throw new RangeError('subsequences: length spec tuple must have 1, 2, or 3 elements');
      }
    } else {
      throw new TypeError(
        'subsequences: spec must be a non-negative integer, upTo(n), or [n] / [nmin, nmax, step?]'
      );
    }
  }

  const effMax = Math.min(len, kMax);
  if (kMin > effMax) {
    return [];
  }

  // Estimate both total sublist count and total copied elements before allocating.
  let numSublists = 0;
  let totalElems = 0;
  for (let k = kMin; k <= effMax; k += kStep) {
    const countForK = k === 0 ? 1 : len - k + 1;
    numSublists += countForK;
    totalElems += countForK * Math.max(1, k);
    if (totalElems > 67_108_864) {
      assertAllocSize('subsequences', [totalElems]);
    }
  }
  assertAllocSize('subsequences', [totalElems]);
  assertAllocSize('subsequences', [numSublists]);

  const out: T[][] = [];
  for (let k = kMin; k <= effMax; k += kStep) {
    if (k === 0) {
      out.push([]);
    } else {
      for (let start = 0; start <= len - k; start++) {
        out.push(arr.slice(start, start + k));
      }
    }
  }
  return out;
}
