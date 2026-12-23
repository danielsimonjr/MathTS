/**
 * Wolfram Language functional iteration, folding, mapping, and threading primitives:
 * `Fold` (`fold`), `FoldList` (`foldList`), `Nest` (`nest`), `NestList` (`nestList`),
 * `ComposeList` (`composeList`), `Scan` (`scan`), `MapApply` (`mapApply`),
 * `MapIndexed` (`mapIndexed`), `MapAt` (`mapAt`), `MapThread` (`mapThread`),
 * `Thread` (`thread`), `Elementwise` (`elementwise`), `BlockMap` (`blockMap`),
 * and `SubsetMap` (`subsetMap`) (`#1613`).
 */
import { isNonThreadable } from '@danielsimonjr/mathts-matrix';
import { assertAllocSize } from '../../shared/limits.js';
import { assertNonNegInt } from '../array-creation/helpers.js';
import {
  assertArrayInput,
  assertFunctionInput,
  assertPositiveInt,
  deepCloneArrays,
  parseLevelSpec,
  parsePositionSpec,
  resolveElementIndex,
  type WolframLevelSpec,
  type WolframPositionSpec,
} from './helpers.js';
import { isThreaded, type ThreadedValue, type UpToSpec } from './primitives.js';
import { listPartition } from './slicing.js';

const LEVEL_ONE = { min: 1, max: 1 } as const;

/**
 * Left-fold a list using binary function `fn`, matching Wolfram `Fold[f, x, list]`
 * and `Fold[f, list]`.
 *
 * - 3-arg form: `fold(fn, init, list)` starts from `init` and evaluates
 *   `fn(...fn(fn(init, list[0], 0), list[1], 1)..., list[n - 1], n - 1)`.
 * - 2-arg form: `fold(fn, list)` starts from `list[0]` and folds `list[1..n - 1]`
 *   (throws `RangeError` if `list` is empty).
 *
 * @param fn - Binary accumulator function `(acc, value, index) => nextAcc`.
 * @param initOrList - Initial accumulator (3-arg form) or non-empty input array (2-arg form).
 * @param list - Input array (3-arg form).
 * @returns Final accumulated value.
 * @throws TypeError if `fn` is not a function or `list` is not an array.
 * @throws RangeError if the 2-arg form receives an empty array or length exceeds `assertAllocSize`.
 */
export function fold<T, A>(
  fn: (acc: A, value: T, index: number) => A,
  init: A,
  list: readonly T[]
): A;
export function fold<T>(fn: (acc: T, value: T, index: number) => T, list: readonly T[]): T;
export function fold(
  fn: (acc: never, value: never, index: number) => unknown,
  initOrList: unknown,
  list?: unknown
): unknown {
  const step = assertFunctionInput('fold', 'fn', fn) as (
    acc: unknown,
    value: unknown,
    index: number
  ) => unknown;

  if (arguments.length >= 3) {
    const arr = assertArrayInput<unknown>('fold', 'list', list);
    assertAllocSize('fold', [arr.length]);
    let acc: unknown = initOrList;
    for (let i = 0; i < arr.length; i++) {
      acc = step(acc, arr[i], i);
    }
    return acc;
  }

  const arr = assertArrayInput<unknown>('fold', 'list', initOrList);
  if (arr.length === 0) {
    throw new RangeError('fold: cannot fold an empty list without an initial value');
  }
  assertAllocSize('fold', [arr.length]);
  let acc: unknown = arr[0];
  for (let i = 1; i < arr.length; i++) {
    acc = step(acc, arr[i], i);
  }
  return acc;
}

/**
 * Return the list of successive left-fold accumulator values, matching Wolfram
 * `FoldList[f, x, list]` and `FoldList[f, list]`.
 *
 * - 3-arg form: returns `[init, fn(init, list[0], 0), ...]` of length `list.length + 1`.
 * - 2-arg form: returns `[]` for empty input, otherwise `[list[0], fn(list[0], list[1], 1), ...]`.
 *
 * @param fn - Binary accumulator function `(acc, value, index) => nextAcc`.
 * @param initOrList - Initial accumulator (3-arg form) or input array (2-arg form).
 * @param list - Input array (3-arg form).
 * @returns Array of intermediate and final fold values.
 * @throws TypeError if `fn` is not a function or `list` is not an array.
 * @throws RangeError if result size exceeds `assertAllocSize`.
 */
export function foldList<T, A>(
  fn: (acc: A, value: T, index: number) => A,
  init: A,
  list: readonly T[]
): A[];
export function foldList<T>(fn: (acc: T, value: T, index: number) => T, list: readonly T[]): T[];
export function foldList(
  fn: (acc: never, value: never, index: number) => unknown,
  initOrList: unknown,
  list?: unknown
): unknown[] {
  const step = assertFunctionInput('foldList', 'fn', fn) as (
    acc: unknown,
    value: unknown,
    index: number
  ) => unknown;

  if (arguments.length >= 3) {
    const arr = assertArrayInput<unknown>('foldList', 'list', list);
    assertAllocSize('foldList', [arr.length + 1]);
    const out = new Array<unknown>(arr.length + 1);
    let acc: unknown = initOrList;
    out[0] = acc;
    for (let i = 0; i < arr.length; i++) {
      acc = step(acc, arr[i], i);
      out[i + 1] = acc;
    }
    return out;
  }

  const arr = assertArrayInput<unknown>('foldList', 'list', initOrList);
  if (arr.length === 0) {
    return [];
  }
  assertAllocSize('foldList', [arr.length]);
  const out = new Array<unknown>(arr.length);
  let acc: unknown = arr[0];
  out[0] = acc;
  for (let i = 1; i < arr.length; i++) {
    acc = step(acc, arr[i], i);
    out[i] = acc;
  }
  return out;
}

/**
 * Apply `fn` repeatedly `n` times starting from `expr`, matching Wolfram `Nest[f, expr, n]`.
 *
 * Passes `(currentValue, iterationIndex)` to `fn` on each step.
 *
 * @param fn - Unary step function `(value, stepIndex) => nextValue`.
 * @param expr - Initial value.
 * @param n - Non-negative integer iteration count (guarded by `assertAllocSize`).
 * @returns Value after `n` applications of `fn`.
 * @throws TypeError if `fn` is not a function or `n` is not a number.
 * @throws RangeError if `n` is negative, non-integer, or exceeds allocation/iteration limits.
 */
export function nest<T>(fn: (value: T, step: number) => T, expr: T, n: number): T {
  assertFunctionInput('nest', 'fn', fn);
  const steps = assertNonNegInt('nest', 'n', n);
  assertAllocSize('nest', [steps]);

  let cur = expr;
  for (let i = 0; i < steps; i++) {
    cur = fn(cur, i);
  }
  return cur;
}

/**
 * Return the list of `n + 1` successive iterates `[expr, fn(expr), fn(fn(expr)), ...]`,
 * matching Wolfram `NestList[f, expr, n]`.
 *
 * @param fn - Unary step function `(value, stepIndex) => nextValue`.
 * @param expr - Initial value.
 * @param n - Non-negative integer iteration count (guarded by `assertAllocSize`).
 * @returns Array of length `n + 1`.
 * @throws TypeError if `fn` is not a function or `n` is not a number.
 * @throws RangeError if `n` is negative, non-integer, or `n + 1` exceeds allocation limits.
 */
export function nestList<T>(fn: (value: T, step: number) => T, expr: T, n: number): T[] {
  assertFunctionInput('nestList', 'fn', fn);
  const steps = assertNonNegInt('nestList', 'n', n);
  assertAllocSize('nestList', [steps + 1]);

  const out = new Array<T>(steps + 1);
  let cur = expr;
  out[0] = cur;
  for (let i = 0; i < steps; i++) {
    cur = fn(cur, i);
    out[i + 1] = cur;
  }
  return out;
}

/**
 * Apply a list of functions cumulatively to `x`, returning `[x, f1(x), f2(f1(x)), ...]`,
 * matching Wolfram `ComposeList[{f1, f2, ...}, x]`.
 *
 * @param fns - Array of unary functions to compose in order.
 * @param x - Initial value.
 * @returns Array of length `fns.length + 1`.
 * @throws TypeError if `fns` is not an array of functions.
 * @throws RangeError if result size exceeds allocation limits.
 */
export function composeList<T = unknown>(
  fns: readonly ((value: T, index: number) => T)[],
  x: T
): T[] {
  const fnArr = assertArrayInput<unknown>('composeList', 'fns', fns);
  for (let i = 0; i < fnArr.length; i++) {
    assertFunctionInput('composeList', `fns[${i}]`, fnArr[i]);
  }
  assertAllocSize('composeList', [fnArr.length + 1]);

  const out = new Array<T>(fnArr.length + 1);
  let cur = x;
  out[0] = cur;
  for (let i = 0; i < fnArr.length; i++) {
    cur = (fnArr[i] as (value: T, index: number) => T)(cur, i);
    out[i + 1] = cur;
  }
  return out;
}

/**
 * Evaluate `fn` on each element of `list` at `level` for side effects and return `undefined`,
 * matching Wolfram `Scan[f, expr, levelspec?]`.
 *
 * @param fn - Callback invoked as `(value, index)` on each visited element.
 * @param list - Input array.
 * @param level - Optional level specification (defaults to `[1]`).
 * @returns Always `undefined` (Wolfram `Null`).
 * @throws TypeError if `fn` is not a function, `list` is not an array, or `level` is invalid.
 * @throws RangeError if `level` bounds are invalid.
 */
export function scan<T = unknown>(
  fn: (value: T, index: number) => unknown,
  list: readonly T[]
): void;
export function scan<T = unknown>(
  fn: (value: unknown, index: number) => unknown,
  list: readonly T[],
  level: WolframLevelSpec
): void;
export function scan(
  fn: (value: never, index: number) => unknown,
  list: readonly unknown[],
  level?: WolframLevelSpec
): void {
  const visitor = assertFunctionInput('scan', 'fn', fn) as (
    value: unknown,
    index: number
  ) => unknown;
  const arr = assertArrayInput<unknown>('scan', 'list', list);
  const { min, max } = parseLevelSpec('scan', level, LEVEL_ONE);

  const visit = (node: unknown, depth: number, index: number): void => {
    if (Array.isArray(node) && depth < max) {
      for (let i = 0; i < node.length; i++) {
        visit(node[i], depth + 1, i);
      }
    }
    if (depth >= min && depth <= max) {
      visitor(node, index);
    }
  };

  visit(arr, 0, 0);
}

/**
 * Apply `fn` to the spread elements of each sublist in `list`, matching Wolfram
 * `MapApply[f, {{a, b}, {c, d}}]` (`f @@@ list`).
 *
 * @param fn - Function receiving the elements of each sublist as positional arguments.
 * @param list - Array of argument sublists.
 * @returns Array of results `[fn(...list[0]), fn(...list[1]), ...]`.
 * @throws TypeError if `fn` is not a function, `list` is not an array, or any element is not an array.
 */
export function mapApply<Args extends readonly unknown[], R>(
  fn: (...args: Args) => R,
  list: readonly Args[]
): R[] {
  assertFunctionInput('mapApply', 'fn', fn);
  const arr = assertArrayInput<unknown>('mapApply', 'list', list);
  const out = new Array<R>(arr.length);
  for (let i = 0; i < arr.length; i++) {
    const row = arr[i];
    if (!Array.isArray(row)) {
      throw new TypeError(`mapApply: list[${i}] must be an array`);
    }
    out[i] = Reflect.apply(fn, undefined, row) as R;
  }
  return out;
}

/**
 * Map `fn(value, path)` across elements of `list` at `level`, passing each element's
 * 0-based index path `number[]`, matching Wolfram `MapIndexed[f, expr, levelspec?]`.
 *
 * @param fn - Function receiving `(value, path)` where `path` is a fresh `number[]` of 0-based indices.
 * @param list - Input array (not mutated).
 * @param level - Optional level specification (defaults to `[1]`).
 * @returns New transformed array.
 * @throws TypeError if `fn` is not a function, `list` is not an array, or `level` is invalid.
 * @throws RangeError if `level` bounds are invalid.
 */
export function mapIndexed<T = unknown, R = unknown>(
  fn: (value: T, path: number[]) => R,
  list: readonly T[],
  level?: WolframLevelSpec
): unknown[] {
  assertFunctionInput('mapIndexed', 'fn', fn);
  const arr = assertArrayInput<T>('mapIndexed', 'list', list);
  const { min, max } = parseLevelSpec('mapIndexed', level, LEVEL_ONE);

  const path: number[] = [];
  const visit = (node: unknown, depth: number): unknown => {
    let current: unknown = node;
    if (Array.isArray(node) && depth < max) {
      const mapped = new Array<unknown>(node.length);
      for (let i = 0; i < node.length; i++) {
        path.push(i);
        mapped[i] = visit(node[i], depth + 1);
        path.pop();
      }
      current = mapped;
    }
    if (depth >= min && depth <= max) {
      return fn(current as T, path.slice());
    }
    return current;
  };

  return visit(arr, 0) as unknown[];
}

/**
 * Apply `fn` only to the element(s) of `list` at position(s) `pos`, returning a new copy
 * without mutating `list`, matching Wolfram `MapAt[f, expr, pos]`.
 *
 * @param fn - Function applied as `fn(value, index)` at each selected position.
 * @param list - Input array (not mutated).
 * @param pos - Single index, single path `number[]`, or array of paths `number[][]`.
 * @returns New array with `fn` applied at the selected position(s).
 * @throws TypeError if `fn` is not a function, `list` is not an array, or `pos` is invalid.
 * @throws RangeError if any position is out of bounds.
 */
export function mapAt<T = unknown>(
  fn: (value: unknown, index: number) => unknown,
  list: readonly T[],
  pos: WolframPositionSpec
): unknown[] {
  assertFunctionInput('mapAt', 'fn', fn);
  const arr = assertArrayInput<T>('mapAt', 'list', list);
  const parsed = parsePositionSpec('mapAt', pos);
  const cloned = deepCloneArrays(arr) as unknown[];

  for (let p = 0; p < parsed.paths.length; p++) {
    const path = parsed.paths[p];
    if (path.length === 0) {
      throw new RangeError('mapAt: position path must not be empty');
    }
    let parent: unknown = cloned;
    for (let i = 0; i < path.length - 1; i++) {
      if (!Array.isArray(parent)) {
        throw new RangeError(`mapAt: path depth exceeds array nesting at step ${i}`);
      }
      const idx = resolveElementIndex('mapAt', path[i], parent.length);
      parent = parent[idx];
    }
    if (!Array.isArray(parent)) {
      throw new RangeError('mapAt: target parent at path is not an array');
    }
    const lastIdx = resolveElementIndex('mapAt', path[path.length - 1], parent.length);
    parent[lastIdx] = fn(parent[lastIdx], lastIdx);
  }
  return cloned;
}

/** Determine maximum nesting depth of a plain nested array (0 for scalars). */
function arrayDepth(value: unknown): number {
  if (isThreaded(value)) {
    return 0;
  }
  if (!Array.isArray(value)) return 0;
  if (value.length === 0) return 1;
  let maxSub = 0;
  for (let i = 0; i < value.length; i++) {
    const d = arrayDepth(value[i]);
    if (d > maxSub) maxSub = d;
  }
  return 1 + maxSub;
}

/** Determine the inner array depth of a `Threaded` value. */
function threadedInnerDepth(tv: ThreadedValue): number {
  return arrayDepth(tv.value);
}

/**
 * Unwrap one threading step for `Threaded` arguments when the remaining outer nesting
 * depth matches the `Threaded` value's inner depth (deepest-level broadcasting).
 */
function prepareThreadedArgs(args: readonly unknown[], remainingDepth: number): unknown[] {
  return args.map((arg) => {
    if (!isThreaded(arg)) return arg;
    const innerDepth = threadedInnerDepth(arg);
    if (arg.level !== undefined) {
      if (arg.level > 0 && remainingDepth === arg.level) {
        return arg.value;
      }
      if (arg.level < 0 && remainingDepth === innerDepth - arg.level - 1) {
        return arg.value;
      }
      return arg;
    }
    // Default Wolfram Threaded[arr]: unpack when remaining depth equals arr's rank.
    if (remainingDepth <= innerDepth) {
      return arg.value;
    }
    return arg;
  });
}

/** The value of an argument without its `threaded` or `NonThreadable` mark. */
function unmarked(arg: unknown): unknown {
  return isThreaded(arg) || isNonThreadable(arg) ? arg.value : arg;
}

/** Recursively thread `fn` across `args` down to `levels` depth (`Infinity` = all array levels). */
function threadRecursive(
  fnName: string,
  fn: (...args: unknown[]) => unknown,
  rawArgs: readonly unknown[],
  levels: number
): unknown {
  if (levels === 0) {
    const unwrapped = rawArgs.map(unmarked);
    return Reflect.apply(fn, undefined, unwrapped);
  }

  let maxDepth = 0;
  for (let i = 0; i < rawArgs.length; i++) {
    const d = arrayDepth(rawArgs[i]);
    if (d > maxDepth) maxDepth = d;
  }

  const effectiveDepth = maxDepth > 0 ? maxDepth : 1;
  const args = prepareThreadedArgs(rawArgs, effectiveDepth);

  let commonLen = -1;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (Array.isArray(arg)) {
      if (commonLen === -1) {
        commonLen = arg.length;
      } else if (arg.length !== commonLen) {
        throw new RangeError(`${fnName}: mismatched list lengths (${commonLen} vs ${arg.length})`);
      }
    }
  }

  if (commonLen === -1) {
    const unwrapped = args.map(unmarked);
    return Reflect.apply(fn, undefined, unwrapped);
  }

  const nextLevels = levels === Number.POSITIVE_INFINITY ? Number.POSITIVE_INFINITY : levels - 1;
  const out = new Array<unknown>(commonLen);
  for (let idx = 0; idx < commonLen; idx++) {
    const stepArgs = new Array<unknown>(args.length);
    for (let j = 0; j < args.length; j++) {
      const arg = args[j];
      stepArgs[j] = Array.isArray(arg) ? arg[idx] : arg;
    }
    out[idx] = threadRecursive(fnName, fn, stepArgs, nextLevels);
  }
  return out;
}

/**
 * Thread `fn` across corresponding elements of `lists` at depth `level`, matching
 * Wolfram `MapThread[f, {list1, list2, ...}, level?]`.
 *
 * Honors {@link threaded} wrappers for deepest-level broadcasting, and passes a value
 * marked by `NonThreadable` whole. All non-scalar
 * lists at each threaded level must have identical length.
 *
 * @param fn - Function applied to corresponding elements from each list.
 * @param lists - Array of operand lists (or scalars / `threaded(...)` values).
 * @param level - Non-negative integer threading depth (defaults to `1`).
 * @returns Nested array of results (or scalar result when `level === 0`).
 * @throws TypeError if `fn` is not a function, `lists` is not an array, or `level` is not a number.
 * @throws RangeError if `level` is negative/non-integer or list lengths mismatch.
 */
export function mapThread<R = unknown>(
  fn: (...args: unknown[]) => R,
  lists: readonly unknown[],
  level = 1
): unknown {
  assertFunctionInput('mapThread', 'fn', fn);
  const arr = assertArrayInput<unknown>('mapThread', 'lists', lists);
  const depth = assertNonNegInt('mapThread', 'level', level);

  if (depth === 0) {
    const unwrapped = arr.map(unmarked);
    return Reflect.apply(fn, undefined, unwrapped);
  }

  // Enforce strict array matching at level 1+ when all arguments are arrays (Wolfram MapThread).
  return threadRecursive('mapThread', fn, arr, depth);
}

/**
 * Thread a function over list arguments or zip/transpose a list of lists, matching
 * Wolfram `Thread[f[{a, b}, {c, d}]]` and `Thread[{{a, b}, {c, d}}]`.
 *
 * - 1-arg form `thread(lists)`: zips equal-length lists and broadcasts scalar / `threaded(...)`
 *   entries into tuples (`thread([[1, 2], [3, 4]])` -> `[[1, 3], [2, 4]]`,
 *   `thread([[1, 2], 10])` -> `[[1, 10], [2, 10]]`).
 * - 2-arg form `thread(fn, args)`: applies `fn` elementwise across one level of `args`
 *   (or deeper when `threaded(...)` wrappers are used), broadcasting scalars automatically.
 *
 * @param fnOrLists - Function (2-arg form) or array of lists/scalars to zip (1-arg form).
 * @param args - Array of arguments for `fn` (2-arg form).
 * @returns Threaded array of results or zipped tuples.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if array arguments have mismatched lengths.
 */
export function thread(lists: readonly unknown[]): unknown[];
export function thread<R = unknown>(
  fn: (...args: unknown[]) => R,
  args: readonly unknown[]
): unknown;
export function thread(
  fnOrLists: ((...args: unknown[]) => unknown) | readonly unknown[],
  args?: readonly unknown[]
): unknown {
  if (arguments.length === 1) {
    const lists = assertArrayInput<unknown>('thread', 'lists', fnOrLists);
    const hasArray = lists.some((item) => Array.isArray(item));
    if (!hasArray) {
      return lists.slice();
    }
    return threadRecursive('thread', (...tuple) => tuple, lists, 1);
  }

  assertFunctionInput('thread', 'fn', fnOrLists);
  const argArr = assertArrayInput<unknown>('thread', 'args', args);
  return threadRecursive('thread', fnOrLists as (...vals: unknown[]) => unknown, argArr, 1);
}

/**
 * Lift `fn` to operate elementwise across arbitrarily nested arrays with automatic
 * scalar and {@link threaded} broadcasting, matching Wolfram `Elementwise[f]`.
 *
 * Exported publicly as `elementwise`.
 *
 * - 1-arg form `elementwise(fn)` returns the lifted function `(...args) => result`.
 * - Multi-arg form `elementwise(fn, ...args)` immediately evaluates the lifted function on `args`.
 *
 * @param fn - Scalar kernel function to lift across nested arrays.
 * @param args - Optional operands for immediate evaluation.
 * @returns Lifted elementwise function (1-arg form) or evaluated result (multi-arg form).
 * @throws TypeError if `fn` is not a function.
 * @throws RangeError if array shapes are incompatible at any nested level.
 */
export function listElementwise<R = unknown>(
  fn: (...args: unknown[]) => R
): (...args: unknown[]) => unknown;
export function listElementwise<R = unknown>(
  fn: (...args: unknown[]) => R,
  ...args: unknown[]
): unknown;
export function listElementwise<R = unknown>(
  fn: (...args: unknown[]) => R,
  ...args: unknown[]
): unknown {
  assertFunctionInput('elementwise', 'fn', fn);
  const lifted = (...callArgs: unknown[]): unknown =>
    threadRecursive('elementwise', fn, callArgs, Number.POSITIVE_INFINITY);
  if (args.length > 0) {
    return lifted(...args);
  }
  return lifted;
}

/** Recursively partition an N-D array into blocks of sizes `ns` with steps `ds` and apply `fn`. */
function blockMapND<R>(
  fn: (block: unknown, index: number) => R,
  data: unknown,
  ns: readonly (number | UpToSpec)[],
  ds: readonly (number | undefined)[],
  dim: number
): unknown {
  const arr = assertArrayInput<unknown>('blockMap', 'list', data);
  const chunks = listPartition(arr, ns[dim], ds[dim]);
  if (dim === ns.length - 1) {
    return chunks.map((chunk, i) => fn(chunk, i));
  }
  // For each chunk along `dim`, recursively partition every inner row along `dim + 1..end`
  // and transpose the block grid so each leaf passed to `fn` is a contiguous N-D subblock.
  return chunks.map((rowGroup) => {
    const innerGrids = rowGroup.map((row) => blockMapND((sub) => sub, row, ns, ds, dim + 1));
    return transposeGridAndApply(innerGrids, ns.length - dim - 1, fn);
  });
}

/** Combine partitioned inner grids of a row group into N-D blocks and apply `fn` at the leaves. */
function transposeGridAndApply<R>(
  rowGrids: readonly unknown[],
  remainingDims: number,
  fn: (block: unknown, index: number) => R
): unknown {
  if (rowGrids.length === 0) return [];
  const first = rowGrids[0];
  if (!Array.isArray(first)) {
    return fn(rowGrids, 0);
  }
  const len = first.length;
  for (let r = 1; r < rowGrids.length; r++) {
    const candidate = rowGrids[r];
    if (!Array.isArray(candidate) || candidate.length !== len) {
      throw new RangeError('blockMap: ragged nested array cannot be block-partitioned');
    }
  }
  const out = new Array<unknown>(len);
  for (let i = 0; i < len; i++) {
    const slice = rowGrids.map((g) => (g as readonly unknown[])[i]);
    if (remainingDims === 1) {
      out[i] = fn(slice, i);
    } else {
      out[i] = transposeGridAndApply(slice, remainingDims - 1, fn);
    }
  }
  return out;
}

/** Type guard narrowing an N-D block size tuple from a 1-D block size. */
function isBlockSizeArray(
  n: number | UpToSpec | readonly (number | UpToSpec)[]
): n is readonly (number | UpToSpec)[] {
  return Array.isArray(n);
}

/**
 * Partition `list` into blocks of size `n` (with optional offset `d`) and apply `fn` to each
 * block, matching Wolfram `BlockMap[f, list, n, d?]` (both 1-D and N-D block sizes).
 *
 * @param fn - Function applied to each block as `fn(block, blockIndex)`.
 * @param list - Input array (1-D or N-D nested array).
 * @param n - Block size (positive integer / `upTo(k)`) or per-axis array of block sizes.
 * @param d - Optional step/offset (positive integer or per-axis array of steps; defaults to `n`).
 * @returns Array (or N-D grid) of block results.
 * @throws TypeError if `fn` is not a function, `list` is not an array, or `n`/`d` has an invalid type.
 * @throws RangeError if block sizes or steps are non-positive/mismatched or input is ragged.
 */
export function blockMap<T, R>(
  fn: (block: T[], index: number) => R,
  list: readonly T[],
  n: number | UpToSpec,
  d?: number
): R[];
export function blockMap<R = unknown>(
  fn: (block: unknown, index: number) => R,
  list: readonly unknown[],
  n: readonly (number | UpToSpec)[],
  d?: number | readonly number[]
): unknown[];
export function blockMap(
  fn: (block: never, index: number) => unknown,
  list: readonly unknown[],
  n: number | UpToSpec | readonly (number | UpToSpec)[],
  d?: number | readonly number[]
): unknown[] {
  const mapper = assertFunctionInput('blockMap', 'fn', fn) as (
    block: unknown,
    index: number
  ) => unknown;
  const arr = assertArrayInput<unknown>('blockMap', 'list', list);

  if (!isBlockSizeArray(n)) {
    if (d !== undefined && typeof d !== 'number') {
      throw new TypeError('blockMap: step d must be a positive integer for 1-D block size');
    }
    const blocks = listPartition(arr, n, d);
    return blocks.map((block, i) => mapper(block, i));
  }

  if (n.length === 0) {
    throw new RangeError('blockMap: block size array must not be empty');
  }
  let steps: (number | undefined)[];
  if (d === undefined) {
    steps = new Array<undefined>(n.length).fill(undefined);
  } else if (typeof d === 'number') {
    const stepVal = assertPositiveInt('blockMap', 'd', d);
    steps = new Array<number>(n.length).fill(stepVal);
  } else if (Array.isArray(d)) {
    if (d.length !== n.length) {
      throw new RangeError(
        `blockMap: step array length (${d.length}) must match block size length (${n.length})`
      );
    }
    steps = d.map((s, idx) => assertPositiveInt('blockMap', `d[${idx}]`, s));
  } else {
    throw new TypeError(
      'blockMap: step d must be a positive integer or array of positive integers'
    );
  }

  return blockMapND(mapper, arr, n, steps, 0) as unknown[];
}

/**
 * Extract elements at `positions`, apply `fn` to the extracted subset array, and place the
 * returned elements back at those positions in a copy of `list`, matching Wolfram
 * `SubsetMap[f, list, positions]`.
 *
 * - `positions: number` -> single 1-D index
 * - `positions: readonly number[]` -> list of 1-D indices (e.g., `[0, 2, 4]`)
 * - `positions: readonly (readonly number[])[]` -> list of nested position paths (e.g., `[[0, 1], [1, 0]]`)
 *
 * @param fn - Transformation receiving the extracted subset array and returning a same-length array.
 * @param list - Input array (not mutated).
 * @param positions - Index, array of 1-D indices, or array of nested paths.
 * @returns New array with transformed subset written back into place.
 * @throws TypeError if `fn` is not a function, `list` is not an array, or `fn` does not return an array.
 * @throws RangeError if any position is out of bounds or `fn` returns an array of mismatched length.
 */
export function subsetMap<T = unknown>(
  fn: (subset: unknown[]) => readonly unknown[],
  list: readonly T[],
  positions: WolframPositionSpec
): unknown[] {
  assertFunctionInput('subsetMap', 'fn', fn);
  const arr = assertArrayInput<T>('subsetMap', 'list', list);

  let paths: number[][];
  if (typeof positions === 'number') {
    paths = [[positions]];
  } else if (Array.isArray(positions)) {
    if (positions.length === 0) {
      paths = [];
    } else if (Array.isArray(positions[0])) {
      paths = parsePositionSpec('subsetMap', positions).paths;
    } else {
      // Flat array of 1-D indices, matching Wolfram `SubsetMap[f, list, {i1, i2, ...}]`.
      paths = positions.map((raw, i) => {
        if (typeof raw !== 'number' || !Number.isInteger(raw)) {
          throw new TypeError(`subsetMap: positions[${i}] must be an integer index`);
        }
        return [raw];
      });
    }
  } else {
    throw new TypeError('subsetMap: positions must be an integer, integer[], or path[]');
  }

  const cloned = deepCloneArrays(arr) as unknown[];
  const targets: Array<{ parent: unknown[]; index: number }> = new Array(paths.length);
  const subset = new Array<unknown>(paths.length);

  for (let p = 0; p < paths.length; p++) {
    const path = paths[p];
    if (path.length === 0) {
      throw new RangeError('subsetMap: position path must not be empty');
    }
    let parent: unknown = cloned;
    for (let i = 0; i < path.length - 1; i++) {
      if (!Array.isArray(parent)) {
        throw new RangeError(`subsetMap: path depth exceeds array nesting at step ${i}`);
      }
      const idx = resolveElementIndex('subsetMap', path[i], parent.length);
      parent = parent[idx];
    }
    if (!Array.isArray(parent)) {
      throw new RangeError('subsetMap: target parent at path is not an array');
    }
    const lastIdx = resolveElementIndex('subsetMap', path[path.length - 1], parent.length);
    targets[p] = { parent, index: lastIdx };
    subset[p] = parent[lastIdx];
  }

  const updated = fn(subset);
  if (!Array.isArray(updated)) {
    throw new TypeError('subsetMap: fn must return an array');
  }
  if (updated.length !== subset.length) {
    throw new RangeError(
      `subsetMap: fn returned ${updated.length} elements, expected ${subset.length}`
    );
  }

  for (let p = 0; p < targets.length; p++) {
    targets[p].parent[targets[p].index] = updated[p];
  }
  return cloned;
}
