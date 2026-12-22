/**
 * Sorting, indirect sorting, binary search, lexicographic sorting, and
 * linear-time partitioning matching NumPy 2.5.5 and MATLAB R2026b (`#1610`).
 *
 * Leaves mathjs-compatible `sort` and `partitionSelect` untouched.
 */
import {
  assert1DArrayLike,
  assertArrayLike,
  assertInt,
  assertOptionalBoolean,
  assertOptionalOptions,
  compareValues,
  flattenRowMajor,
  isArrayLikeInput,
  isMathScalar,
  isNumericTypedArray,
  isOptionsRecord,
  normalizeSortAxis,
  reshapeFromFlat,
  shapesEqual,
  stableArgsortLane,
  transformAlongAxis,
  unwrapCollectionOrScalar,
  type NestedValues,
  type NumericTypedArray,
  type SortableInput,
} from './helpers.js';

/** Sorting algorithm identifier accepted by {@link sortArray} and `argsort`. */
export type ArraySortKind = 'stable' | 'quicksort' | 'mergesort' | 'heapsort' | 'timsort';

/** Sort direction accepted by {@link sortArray} and `argsort`. */
export type ArraySortDirection = 'ascend' | 'descend' | 'asc' | 'desc';

/** NaN placement rule for sorting operations (`'last'`, `'first'`, or MATLAB `'auto'`). */
export type MissingPlacement = 'last' | 'first' | 'auto';

/** Options for {@link sortArray} and `argsort`. */
export interface ArraySortOptions {
  /** Axis along which to sort (`-1` default; `null` flattens before sorting). */
  readonly axis?: number | null;
  /** Sorting algorithm hint (implementation is always stable; default `'stable'`). */
  readonly kind?: ArraySortKind;
  /** Optional NumPy 2.x stability flag (accepted for API compatibility). */
  readonly stable?: boolean;
  /** Sort direction (`'ascend'` / `'asc'` default, or `'descend'` / `'desc'`). */
  readonly direction?: ArraySortDirection;
  /** Where to place NaN values (`'last'` default; `'auto'` places NaN last for ascend and first for descend). */
  readonly missingPlacement?: MissingPlacement;
  /** When `true` in {@link sortArray}, return `{ values, indices }` (MATLAB `[B, I] = sort(A)`). */
  readonly returnIndices?: boolean;
}

/** Result returned by {@link sortArray} when `{ returnIndices: true }`. */
export interface SortArrayResult {
  /** Sorted values with the same shape as input (or 1-D when `axis: null`). */
  readonly values: NestedValues<unknown>;
  /** 0-based sort permutation indices along the sorted axis. */
  readonly indices: NestedValues<number>;
}

/** Insertion side convention for `searchsorted` (`'left'` or `'right'`). */
export type ArraySearchSortedSide = 'left' | 'right';

/** Options for `searchsorted`. */
export interface ArraySearchSortedOptions {
  /** Insertion side (`'left'` default, or `'right'`). */
  readonly side?: ArraySearchSortedSide;
  /** Optional 1-D integer permutation array sorting `a` in ascending order. */
  readonly sorter?: SortableInput;
}

/** Options for `lexsort`. */
export interface LexsortOptions {
  /** Axis along which to sort indirectly (default `-1`). */
  readonly axis?: number;
}

/** Options for `partition` and `argpartition`. */
export interface ArrayPartitionOptions {
  /** Axis along which to partition (`-1` default; `null` flattens before partitioning). */
  readonly axis?: number | null;
  /** Algorithm hint (`'introselect'`, validated when supplied). */
  readonly kind?: 'introselect';
}

const VALID_SORT_KINDS = new Set<string>([
  'stable',
  'quicksort',
  'mergesort',
  'heapsort',
  'timsort',
]);

function validateSortKind(fn: string, kind: unknown): void {
  if (kind === undefined) return;
  if (typeof kind !== 'string') {
    throw new TypeError(`${fn}: kind must be a string`);
  }
  if (!VALID_SORT_KINDS.has(kind)) {
    throw new RangeError(
      `${fn}: kind must be one of 'stable', 'quicksort', 'mergesort', 'heapsort', 'timsort'`
    );
  }
}

function parseDirection(fn: string, direction: unknown): boolean {
  if (direction === undefined) return false;
  if (typeof direction !== 'string') {
    throw new TypeError(`${fn}: direction must be a string`);
  }
  if (direction === 'ascend' || direction === 'asc') return false;
  if (direction === 'descend' || direction === 'desc') return true;
  throw new RangeError(`${fn}: direction must be 'ascend', 'descend', 'asc', or 'desc'`);
}

function parseNanLast(fn: string, placement: unknown, descending: boolean): boolean {
  if (placement === undefined || placement === 'last') return true;
  if (typeof placement !== 'string') {
    throw new TypeError(`${fn}: missingPlacement must be a string`);
  }
  if (placement === 'first') return false;
  if (placement === 'auto') return !descending;
  throw new RangeError(`${fn}: missingPlacement must be 'last', 'first', or 'auto'`);
}

interface ParsedSortArgs {
  readonly axis: number | null;
  readonly descending: boolean;
  readonly nanLast: boolean;
  readonly returnIndices: boolean;
}

function parseSortArgs(
  fn: string,
  arg2: unknown,
  arg3: unknown,
  allowReturnIndices: boolean
): ParsedSortArgs {
  let axis: number | null = -1;
  let opts: Record<string, unknown> | undefined;
  let directionVal: unknown;
  let kindVal: unknown;

  if (arg2 === undefined) {
    // defaults
  } else if (arg2 === null || typeof arg2 === 'number') {
    axis = arg2 === null ? null : assertInt(fn, 'axis', arg2);
    if (arg3 !== undefined) {
      if (typeof arg3 === 'string') {
        if (VALID_SORT_KINDS.has(arg3)) {
          kindVal = arg3;
        } else {
          directionVal = arg3;
        }
      } else {
        opts = assertOptionalOptions(fn, arg3);
      }
    }
  } else if (typeof arg2 === 'string') {
    if (arg3 !== undefined) {
      opts = assertOptionalOptions(fn, arg3);
    }
    if (VALID_SORT_KINDS.has(arg2)) {
      kindVal = arg2;
    } else {
      directionVal = arg2;
    }
  } else if (isOptionsRecord(arg2)) {
    opts = arg2;
    if (arg3 !== undefined) {
      throw new TypeError(`${fn}: unexpected third argument when options object is provided`);
    }
  } else {
    throw new TypeError(
      `${fn}: second argument must be an axis, direction/kind string, or options object`
    );
  }

  if (opts !== undefined) {
    if (opts.axis !== undefined) {
      axis = opts.axis === null ? null : assertInt(fn, 'axis', opts.axis);
    }
    if (opts.kind !== undefined) kindVal = opts.kind;
    if (opts.stable !== undefined) {
      assertOptionalBoolean(fn, 'stable', opts.stable, true);
    }
    if (opts.direction !== undefined) directionVal = opts.direction;
  }

  validateSortKind(fn, kindVal);
  const descending = parseDirection(fn, directionVal);
  const nanLast = parseNanLast(fn, opts?.missingPlacement, descending);
  const returnIndices = allowReturnIndices
    ? assertOptionalBoolean(fn, 'returnIndices', opts?.returnIndices, false)
    : false;

  return { axis, descending, nanLast, returnIndices };
}

/**
 * Return a sorted copy of an array, TypedArray, Matrix, or Tensor along any axis
 * (non-mutating, stable, NaN-safe), closing NumPy `numpy.sort` and MATLAB `sort`
 * gaps while leaving mathjs `sort` unchanged.
 *
 * - Default `axis` is `-1` (last axis); pass `axis: null` to flatten first.
 * - `NaN` values sort consistently (last by default, or controlled via `missingPlacement`).
 * - Pass `{ returnIndices: true }` to receive `{ values, indices }` (MATLAB `[B, I] = sort(A)`).
 *
 * @param a - Input array, TypedArray, Matrix, or Tensor.
 * @param axisOrOptions - Optional axis (`number | null`), direction/kind string, or {@link ArraySortOptions}.
 * @param options - Optional {@link ArraySortOptions} or direction/kind string when `axis` is passed positionally.
 * @returns Sorted plain nested array, or {@link SortArrayResult} when `returnIndices: true`.
 * @throws TypeError if `a` is not array-like or options have wrong types.
 * @throws RangeError if `a` is ragged, `axis` is out of bounds, or option strings are invalid.
 */
export function sortArray(
  a: SortableInput,
  axisOrOptions?: number | null | ArraySortDirection | ArraySortKind | ArraySortOptions,
  options?: ArraySortDirection | ArraySortKind | ArraySortOptions
): NestedValues<unknown> | SortArrayResult {
  const { plain, shape } = assertArrayLike('sortArray', 'a', a);
  const { axis, descending, nanLast, returnIndices } = parseSortArgs(
    'sortArray',
    axisOrOptions,
    options,
    true
  );

  if (axis === null) {
    const flat = flattenRowMajor(plain, shape);
    const idx = stableArgsortLane(flat, descending, nanLast);
    const vals = new Array<unknown>(idx.length);
    for (let i = 0; i < idx.length; i++) vals[i] = flat[idx[i]];
    return returnIndices ? { values: vals, indices: idx } : vals;
  }

  const normAxis = normalizeSortAxis('sortArray', axis, shape.length);
  if (!returnIndices) {
    return transformAlongAxis(plain, shape, normAxis, (lane) => {
      const idx = stableArgsortLane(lane, descending, nanLast);
      const out = new Array<unknown>(idx.length);
      for (let i = 0; i < idx.length; i++) out[i] = lane[idx[i]];
      return out;
    });
  }

  const indices = transformAlongAxis(plain, shape, normAxis, (lane) =>
    stableArgsortLane(lane, descending, nanLast)
  );
  // Gather sorted values using the computed indices along the same axis
  const flat = flattenRowMajor(plain, shape);
  const idxFlat = flattenRowMajor(indices, shape);
  const total = flat.length;
  const valFlat = new Array<unknown>(total);
  if (total > 0) {
    let outer = 1;
    for (let d = 0; d < normAxis; d++) outer *= shape[d];
    const axisLen = shape[normAxis];
    let inner = 1;
    for (let d = normAxis + 1; d < shape.length; d++) inner *= shape[d];
    for (let o = 0; o < outer; o++) {
      const base = o * axisLen * inner;
      for (let i = 0; i < inner; i++) {
        for (let k = 0; k < axisLen; k++) {
          const p = idxFlat[base + k * inner + i];
          const srcIdx = typeof p === 'number' ? p : 0;
          valFlat[base + k * inner + i] = flat[base + srcIdx * inner + i];
        }
      }
    }
  }
  return { values: reshapeFromFlat(valFlat, shape), indices };
}

/**
 * Return the indices that would sort an array along `axis` (default `-1`; `null` flattens),
 * matching `numpy.argsort` with stable tie-breaking and NaN-last ordering.
 *
 * Uses `argsortF64Dispatch` as the fast path for ascending numeric lanes.
 * Exported publicly as `argsort`.
 *
 * @param a - Input array, TypedArray, Matrix, or Tensor.
 * @param axisOrOptions - Optional axis (`number | null`), kind/direction string, or {@link ArraySortOptions}.
 * @param options - Optional kind/direction string or {@link ArraySortOptions} when `axis` is positional.
 * @returns Plain nested array of 0-based integer sort indices.
 * @throws TypeError if `a` is not array-like or options have wrong types.
 * @throws RangeError if `a` is ragged, `axis` is out of bounds, or option strings are invalid.
 */
export function argsortArray(
  a: SortableInput,
  axisOrOptions?: number | null | ArraySortKind | ArraySortDirection | ArraySortOptions,
  options?: ArraySortKind | ArraySortDirection | ArraySortOptions
): NestedValues<number> {
  const { plain, shape } = assertArrayLike('argsort', 'a', a);
  const { axis, descending, nanLast } = parseSortArgs('argsort', axisOrOptions, options, false);

  if (axis === null) {
    const flat = flattenRowMajor(plain, shape);
    return stableArgsortLane(flat, descending, nanLast);
  }

  const normAxis = normalizeSortAxis('argsort', axis, shape.length);
  return transformAlongAxis(plain, shape, normAxis, (lane) =>
    stableArgsortLane(lane, descending, nanLast)
  );
}

function binarySearch1D(
  arr: readonly unknown[],
  target: unknown,
  side: ArraySearchSortedSide,
  sorter: readonly number[] | null
): number {
  let lo = 0;
  let hi = arr.length;
  if (side === 'left') {
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      const val = sorter !== null ? arr[sorter[mid]] : arr[mid];
      if (compareValues(val, target, true) < 0) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
  } else {
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      const val = sorter !== null ? arr[sorter[mid]] : arr[mid];
      if (compareValues(val, target, true) <= 0) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
  }
  return lo;
}

function parseSorter(fn: string, rawSorter: unknown, expectedLen: number): number[] {
  const raw = assert1DArrayLike(fn, 'sorter', rawSorter);
  if (raw.length !== expectedLen) {
    throw new RangeError(
      `${fn}: sorter length (${raw.length}) must match input length (${expectedLen})`
    );
  }
  const out = new Array<number>(expectedLen);
  for (let i = 0; i < expectedLen; i++) {
    const v = assertInt(fn, `sorter[${i}]`, raw[i]);
    const norm = v < 0 ? v + expectedLen : v;
    if (norm < 0 || norm >= expectedLen) {
      throw new RangeError(`${fn}: sorter[${i}] (${v}) is out of bounds for length ${expectedLen}`);
    }
    out[i] = norm;
  }
  return out;
}

/**
 * Find insertion indices to maintain sorted order in a 1-D sorted array,
 * matching `numpy.searchsorted`.
 *
 * - `'left'` (default): smallest index `i` such that `a[i - 1] < v <= a[i]`.
 * - `'right'`: smallest index `i` such that `a[i - 1] <= v < a[i]`.
 * - Optional `sorter` gives the ascending permutation indices of an unsorted `a`.
 * - Exported publicly as `searchsorted`.
 *
 * @param a - 1-D input array (sorted ascending unless `sorter` is given).
 * @param v - Scalar value or array-like of values to search for.
 * @param sideOrOptions - Insertion side (`'left' | 'right'`) or {@link ArraySearchSortedOptions}.
 * @param sorter - Optional 1-D integer permutation array sorting `a`.
 * @returns Insertion index (`number` for scalar `v`, nested `number` array matching `v`'s shape otherwise).
 * @throws TypeError if `a` is not array-like, `v` is invalid, or `side`/`sorter` has wrong type.
 * @throws RangeError if `a` is not 1-D, `side` is invalid, or `sorter` is mismatched/out of bounds.
 */
export function searchsortedArray(
  a: SortableInput,
  v: unknown,
  sideOrOptions?: ArraySearchSortedSide | ArraySearchSortedOptions,
  sorter?: SortableInput
): number | NestedValues<number> {
  const arr = assert1DArrayLike('searchsorted', 'a', a);

  let side: ArraySearchSortedSide = 'left';
  let rawSorter: unknown = sorter;

  if (sideOrOptions !== undefined) {
    if (typeof sideOrOptions === 'string') {
      if (sideOrOptions !== 'left' && sideOrOptions !== 'right') {
        throw new RangeError(`searchsorted: side must be 'left' or 'right'`);
      }
      side = sideOrOptions;
    } else if (isOptionsRecord(sideOrOptions)) {
      if (sorter !== undefined) {
        throw new TypeError(
          'searchsorted: cannot pass positional sorter together with options object'
        );
      }
      if (sideOrOptions.side !== undefined) {
        if (typeof sideOrOptions.side !== 'string') {
          throw new TypeError('searchsorted: option side must be a string');
        }
        if (sideOrOptions.side !== 'left' && sideOrOptions.side !== 'right') {
          throw new RangeError(`searchsorted: side must be 'left' or 'right'`);
        }
        side = sideOrOptions.side;
      }
      rawSorter = sideOrOptions.sorter;
    } else {
      throw new TypeError('searchsorted: side must be "left", "right", or an options object');
    }
  }

  const parsedSorter =
    rawSorter !== undefined ? parseSorter('searchsorted', rawSorter, arr.length) : null;

  if (!isArrayLikeInput(v)) {
    if (!isMathScalar(v)) {
      throw new TypeError('searchsorted: v must be a scalar or array-like value');
    }
    return binarySearch1D(arr, v, side, parsedSorter);
  }

  const { plain: vPlain, shape: vShape } = unwrapCollectionOrScalar('searchsorted', 'v', v);
  const vFlat = flattenRowMajor(vPlain, vShape);
  const outFlat = new Array<number>(vFlat.length);
  for (let i = 0; i < vFlat.length; i++) {
    outFlat[i] = binarySearch1D(arr, vFlat[i], side, parsedSorter);
  }
  return reshapeFromFlat(outFlat, vShape);
}

/**
 * Perform an indirect stable sort using a sequence of keys, matching `numpy.lexsort`.
 *
 * The **last** key in `keys` is the primary sort key; earlier keys break ties in
 * reverse order (`keys[m - 1]`, `keys[m - 2]`, ..., `keys[0]`). `NaN` sorts last
 * and equal `NaN`s fall through to secondary keys.
 *
 * @param keys - Non-empty sequence of equally-shaped key arrays, or a 2-D/N-D array whose rows are keys.
 * @param axisOrOptions - Optional axis index (default `-1`) or {@link LexsortOptions}.
 * @returns Plain nested array of 0-based integer indices with the shape of each key.
 * @throws TypeError if `keys` is not an array-like sequence or `axis` has wrong type.
 * @throws RangeError if `keys` is empty, keys have mismatched shapes, or `axis` is out of bounds.
 */
export function lexsort(
  keys: SortableInput,
  axisOrOptions?: number | LexsortOptions
): NestedValues<number> {
  if (!isArrayLikeInput(keys)) {
    throw new TypeError('lexsort: keys must be a non-empty sequence of key arrays');
  }

  let axis = -1;
  if (axisOrOptions !== undefined) {
    if (typeof axisOrOptions === 'number') {
      axis = assertInt('lexsort', 'axis', axisOrOptions);
    } else if (isOptionsRecord(axisOrOptions)) {
      if (axisOrOptions.axis !== undefined) {
        axis = assertInt('lexsort', 'axis', axisOrOptions.axis);
      }
    } else {
      throw new TypeError('lexsort: axis must be an integer or options object');
    }
  }

  // Extract individual key arrays
  const unwrapped = assertArrayLike('lexsort', 'keys', keys);
  const rawKeys = unwrapped.plain;
  if (rawKeys.length === 0) {
    throw new RangeError('lexsort: need sequence of keys with length > 0');
  }

  const numKeys = rawKeys.length;
  const keyFlats: unknown[][] = new Array<unknown[]>(numKeys);
  let keyShape: number[] | null = null;

  for (let k = 0; k < numKeys; k++) {
    const keyInfo = assertArrayLike('lexsort', `keys[${k}]`, rawKeys[k]);
    if (keyShape === null) {
      keyShape = keyInfo.shape;
    } else if (!shapesEqual(keyShape, keyInfo.shape)) {
      throw new RangeError('lexsort: all keys must have the same shape');
    }
    keyFlats[k] = flattenRowMajor(keyInfo.plain, keyInfo.shape);
  }

  const shape = keyShape ?? [];
  const normAxis = normalizeSortAxis('lexsort', axis, shape.length);

  let total = 1;
  for (let d = 0; d < shape.length; d++) total *= shape[d];
  const outFlat = new Array<number>(total);
  if (total === 0) {
    return reshapeFromFlat(outFlat, shape);
  }

  let outer = 1;
  for (let d = 0; d < normAxis; d++) outer *= shape[d];
  const axisLen = shape[normAxis];
  let inner = 1;
  for (let d = normAxis + 1; d < shape.length; d++) inner *= shape[d];

  const laneIdx = new Array<number>(axisLen);
  for (let o = 0; o < outer; o++) {
    const base = o * axisLen * inner;
    for (let i = 0; i < inner; i++) {
      for (let p = 0; p < axisLen; p++) laneIdx[p] = p;
      laneIdx.sort((aIdx, bIdx) => {
        const posA = base + aIdx * inner + i;
        const posB = base + bIdx * inner + i;
        for (let k = numKeys - 1; k >= 0; k--) {
          const c = compareValues(keyFlats[k][posA], keyFlats[k][posB], true);
          if (c !== 0) return c;
        }
        return 0;
      });
      for (let p = 0; p < axisLen; p++) {
        outFlat[base + p * inner + i] = laneIdx[p];
      }
    }
  }

  return reshapeFromFlat(outFlat, shape);
}

/**
 * Three-way median-of-three introselect on `idx[lo..hi]` around sorted rank `k`,
 * falling back to full sort of the subrange when `depthLimit === 0`.
 */
function introselectRange(
  lane: readonly unknown[],
  idx: number[],
  lo: number,
  hi: number,
  k: number,
  depthLimit: number
): void {
  let left = lo;
  let right = hi;
  let depth = depthLimit;

  while (left < right) {
    if (depth <= 0) {
      const slice = idx.slice(left, right + 1);
      slice.sort((i, j) => compareValues(lane[i], lane[j], true));
      for (let p = 0; p < slice.length; p++) idx[left + p] = slice[p];
      return;
    }
    depth--;

    const mid = (left + right) >>> 1;
    const a = lane[idx[left]];
    const b = lane[idx[mid]];
    const c = lane[idx[right]];
    let pivotPos = mid;
    if (compareValues(a, b, true) > 0) {
      if (compareValues(b, c, true) > 0) pivotPos = mid;
      else if (compareValues(a, c, true) > 0) pivotPos = right;
      else pivotPos = left;
    } else if (compareValues(a, c, true) > 0) {
      pivotPos = left;
    } else if (compareValues(b, c, true) > 0) {
      pivotPos = right;
    }

    const pivotVal = lane[idx[pivotPos]];
    let lt = left;
    let gt = right;
    let i = left;
    while (i <= gt) {
      const cmp = compareValues(lane[idx[i]], pivotVal, true);
      if (cmp < 0) {
        const tmp = idx[lt];
        idx[lt] = idx[i];
        idx[i] = tmp;
        lt++;
        i++;
      } else if (cmp > 0) {
        const tmp = idx[i];
        idx[i] = idx[gt];
        idx[gt] = tmp;
        gt--;
      } else {
        i++;
      }
    }

    if (k < lt) {
      right = lt - 1;
    } else if (k > gt) {
      left = gt + 1;
    } else {
      return;
    }
  }
}

function multiIntroselect(lane: readonly unknown[], sortedKths: readonly number[]): number[] {
  const n = lane.length;
  const idx = new Array<number>(n);
  for (let i = 0; i < n; i++) idx[i] = i;
  if (n <= 1 || sortedKths.length === 0) return idx;

  const maxDepth = Math.max(2, 2 * Math.floor(Math.log2(n)));
  const recurse = (lo: number, hi: number, kLo: number, kHi: number): void => {
    if (lo >= hi || kLo > kHi) return;
    const kMid = (kLo + kHi) >>> 1;
    const target = sortedKths[kMid];
    introselectRange(lane, idx, lo, hi, target, maxDepth);
    recurse(lo, target - 1, kLo, kMid - 1);
    recurse(target + 1, hi, kMid + 1, kHi);
  };

  recurse(0, n - 1, 0, sortedKths.length - 1);
  return idx;
}

function parseKth(fn: string, kth: unknown, axisLen: number): number[] {
  let rawList: unknown[];
  if (typeof kth === 'number') {
    rawList = [kth];
  } else if (Array.isArray(kth)) {
    rawList = kth;
  } else if (isNumericTypedArray(kth)) {
    rawList = new Array<number>(kth.length);
    for (let i = 0; i < kth.length; i++) rawList[i] = kth[i];
  } else {
    throw new TypeError(`${fn}: kth must be an integer or array of integers`);
  }

  if (rawList.length === 0) {
    throw new TypeError(`${fn}: kth must not be empty`);
  }

  for (let i = 0; i < rawList.length; i++) {
    const v = rawList[i];
    if (typeof v !== 'number' || !Number.isInteger(v)) {
      throw new TypeError(`${fn}: kth entries must be integers`);
    }
  }

  if (axisLen === 0) {
    return [];
  }

  const seen = new Set<number>();
  for (let i = 0; i < rawList.length; i++) {
    const raw = rawList[i];
    if (typeof raw !== 'number') continue;
    const norm = raw < 0 ? raw + axisLen : raw;
    if (norm < 0 || norm >= axisLen) {
      throw new RangeError(`${fn}: kth(=${raw}) out of bounds (${axisLen})`);
    }
    seen.add(norm);
  }
  return [...seen].sort((a, b) => a - b);
}

function parsePartitionAxis(fn: string, axisOrOptions: unknown, options: unknown): number | null {
  let axis: number | null = -1;
  let opts: Record<string, unknown> | undefined;

  if (axisOrOptions === undefined) {
    opts = assertOptionalOptions(fn, options);
  } else if (axisOrOptions === null || typeof axisOrOptions === 'number') {
    axis = axisOrOptions === null ? null : assertInt(fn, 'axis', axisOrOptions);
    opts = assertOptionalOptions(fn, options);
  } else if (isOptionsRecord(axisOrOptions)) {
    if (options !== undefined) {
      throw new TypeError(`${fn}: unexpected fourth argument when options object is provided`);
    }
    opts = axisOrOptions;
  } else {
    throw new TypeError(`${fn}: axis must be an integer, null, or options object`);
  }

  if (opts !== undefined) {
    if (opts.axis !== undefined) {
      axis = opts.axis === null ? null : assertInt(fn, 'axis', opts.axis);
    }
    if (opts.kind !== undefined) {
      if (typeof opts.kind !== 'string') {
        throw new TypeError(`${fn}: kind must be a string`);
      }
      if (opts.kind !== 'introselect') {
        throw new RangeError(`${fn}: kind must be 'introselect'`);
      }
    }
  }
  return axis;
}

/**
 * Return a partitioned copy of an array along `axis` (default `-1`; `null` flattens),
 * matching `numpy.partition`.
 *
 * For every index `k` in `kth`, the element at position `k` is in its final sorted
 * position (with `NaN` last), all elements before `k` are `<=` it, and all elements
 * after `k` are `>=` it. Leaves mathjs `partitionSelect` untouched.
 * Exported publicly as `partition`.
 *
 * @param a - Input array, TypedArray, Matrix, or Tensor.
 * @param kth - Element index (or array of indices) to partition by; negative indices count from the end.
 * @param axisOrOptions - Optional axis (`number | null`, default `-1`) or {@link ArrayPartitionOptions}.
 * @param options - Optional {@link ArrayPartitionOptions}.
 * @returns Partitioned copy of `a` (same shape, or 1-D when `axis: null`).
 * @throws TypeError if `a`, `kth`, or options have invalid types.
 * @throws RangeError if `a` is ragged or `axis`/`kth` is out of bounds.
 */
export function partitionArray(
  a: SortableInput,
  kth: number | readonly number[] | NumericTypedArray,
  axisOrOptions?: number | null | ArrayPartitionOptions,
  options?: ArrayPartitionOptions
): NestedValues<unknown> {
  const { plain, shape } = assertArrayLike('partition', 'a', a);
  const axis = parsePartitionAxis('partition', axisOrOptions, options);

  if (axis === null) {
    const flat = flattenRowMajor(plain, shape);
    const kths = parseKth('partition', kth, flat.length);
    const idx = multiIntroselect(flat, kths);
    const out = new Array<unknown>(idx.length);
    for (let i = 0; i < idx.length; i++) out[i] = flat[idx[i]];
    return out;
  }

  const normAxis = normalizeSortAxis('partition', axis, shape.length);
  const kths = parseKth('partition', kth, shape[normAxis]);
  return transformAlongAxis(plain, shape, normAxis, (lane) => {
    const idx = multiIntroselect(lane, kths);
    const out = new Array<unknown>(idx.length);
    for (let i = 0; i < idx.length; i++) out[i] = lane[idx[i]];
    return out;
  });
}

/**
 * Perform an indirect partition along `axis` (default `-1`; `null` flattens),
 * matching `numpy.argpartition`.
 *
 * Returns an index array of the same shape as `a` (or 1-D when `axis: null`) that
 * partitions `a` along `axis` at each index in `kth`.
 * Exported publicly as `argpartition`.
 *
 * @param a - Input array, TypedArray, Matrix, or Tensor.
 * @param kth - Element index (or array of indices) to partition by; negative indices count from the end.
 * @param axisOrOptions - Optional axis (`number | null`, default `-1`) or {@link ArrayPartitionOptions}.
 * @param options - Optional {@link ArrayPartitionOptions}.
 * @returns Plain nested array of 0-based partition indices.
 * @throws TypeError if `a`, `kth`, or options have invalid types.
 * @throws RangeError if `a` is ragged or `axis`/`kth` is out of bounds.
 */
export function argpartitionArray(
  a: SortableInput,
  kth: number | readonly number[] | NumericTypedArray,
  axisOrOptions?: number | null | ArrayPartitionOptions,
  options?: ArrayPartitionOptions
): NestedValues<number> {
  const { plain, shape } = assertArrayLike('argpartition', 'a', a);
  const axis = parsePartitionAxis('argpartition', axisOrOptions, options);

  if (axis === null) {
    const flat = flattenRowMajor(plain, shape);
    const kths = parseKth('argpartition', kth, flat.length);
    return multiIntroselect(flat, kths);
  }

  const normAxis = normalizeSortAxis('argpartition', axis, shape.length);
  const kths = parseKth('argpartition', kth, shape[normAxis]);
  return transformAlongAxis(plain, shape, normAxis, (lane) => multiIntroselect(lane, kths));
}
