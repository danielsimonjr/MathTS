/**
 * Unified public dispatchers for array/list operations shared across multiple
 * parity families (`#1610` NumPy sorting/sets, `#1613` Wolfram lists, `#1611`
 * NumPy/MATLAB array manipulation, and `#1663` combinatorics).
 *
 * Each exported function preserves full backward compatibility and complete
 * semantics for both families while exposing the explicit single-family
 * implementations (`partitionArray`/`listPartition`, `splitArray`/`listSplit`,
 * `appendArray`/`listAppend`, `insertArray`/`listInsert`,
 * `deleteArrayElements`/`listDeleteElements`, `permuteArray`/`permuteList`)
 * alongside it.
 *
 * Own-definition names use the `unified*` prefix and are aliased to their public
 * names in `functions/src/typed/index.ts` so they never collide with cross-package
 * own-definitions (such as `tensor/src/operations/ndarray/public.ts`).
 *
 * @packageDocumentation
 */
import {
  isCyclesObject,
  permuteList,
  type CyclesObject,
  type PermutationInput,
} from '../combinatorics/permutations.js';
import {
  isMatrixInput,
  isNumericTypedArray,
  isOptionsRecord,
  isTensorInput,
  type ArrayConvertibleMatrix,
  type NestedConvertibleTensor,
  type NestedValues,
  type NumericTypedArray,
} from './array-creation/helpers.js';
import { appendArray, deleteArrayElements, insertArray } from './array-manipulation/editing.js';
import type {
  ArrayManipulationInput,
  ArrayManipulationOutput,
} from './array-manipulation/helpers.js';
import { permuteArray } from './array-manipulation/reshaping.js';
import { splitArray } from './array-manipulation/splitting.js';
import type { SortableInput } from './sorting-sets/helpers.js';
import { partitionArray, type ArrayPartitionOptions } from './sorting-sets/sort.js';
import { listDeleteElements } from './wolfram-lists/grouping.js';
import type { WolframPositionSpec } from './wolfram-lists/helpers.js';
import { listAppend, listInsert } from './wolfram-lists/indexing.js';
import { isUpTo, type UpToSpec } from './wolfram-lists/primitives.js';
import { listPartition, listSplit, type WolframPartitionOptions } from './wolfram-lists/slicing.js';

/** Decide whether a `partition(...)` call targets NumPy `partitionArray` or Wolfram `listPartition`. */
function isNumpyPartitionCall(
  input: unknown,
  arg2: unknown,
  arg3: unknown,
  arg4: unknown
): boolean {
  if (isUpTo(arg2)) return false;
  if (Array.isArray(arg2) || isNumericTypedArray(arg2)) return true;
  if (arg3 === null || (typeof arg3 === 'number' && arg3 < 0)) return true;
  if (isOptionsRecord(arg3) && ('axis' in arg3 || 'kind' in arg3)) return true;

  if (arg4 !== undefined) {
    if (isOptionsRecord(arg4) && ('axis' in arg4 || 'kind' in arg4)) return true;
    return false;
  }

  if (
    !Array.isArray(input) &&
    (isNumericTypedArray(input) || isMatrixInput(input) || isTensorInput(input))
  ) {
    return true;
  }

  if (
    Array.isArray(input) &&
    input.length > 0 &&
    Array.isArray(input[0]) &&
    typeof arg3 === 'number'
  ) {
    return true;
  }

  if (arg3 === undefined && typeof arg2 === 'number') {
    if (arg2 < 0) return true;
    if (Array.isArray(input) && input.length > 0 && arg2 > input.length) return true;
  }

  return false;
}

/** Return true if `value` is a flat array of numbers or booleans (NumPy index/mask spec). */
function isFlatNumOrBoolArray(value: unknown): boolean {
  if (!Array.isArray(value)) return false;
  for (let i = 0; i < value.length; i++) {
    const t = typeof value[i];
    if (t !== 'number' && t !== 'boolean') return false;
  }
  return true;
}

/** Return true if `value` is a Wolfram multi-position path list `number[][]` (non-empty). */
function isWolframPathList(value: unknown): boolean {
  if (!Array.isArray(value) || value.length === 0) return false;
  for (let i = 0; i < value.length; i++) {
    const entry = value[i];
    if (!Array.isArray(entry)) return false;
    for (let j = 0; j < entry.length; j++) {
      if (typeof entry[j] !== 'number') return false;
    }
  }
  return true;
}

/**
 * Partition an array or list — supports both Wolfram `Partition[list, n, d?, opts?]`
 * (sublist chunking / sliding windows) and NumPy `numpy.partition(a, kth, axis?)`
 * (linear-time introselect partitioning around `kth` rank indices).
 *
 * Exported publicly as `partition`.
 *
 * @param list - Input array, TypedArray, Matrix, or Tensor.
 * @param nOrKth - Block size / `upTo(k)` (Wolfram) or rank index / indices `kth` (NumPy).
 * @param dOrAxisOrOptions - Step offset `d` (Wolfram) or `axis` / {@link ArrayPartitionOptions} (NumPy).
 * @param options - Optional {@link WolframPartitionOptions} or {@link ArrayPartitionOptions}.
 * @returns Partitioned sublists (Wolfram) or partitioned array copy (NumPy).
 * @throws TypeError if inputs or options have invalid types.
 * @throws RangeError if block size/step or axis/kth bounds are invalid.
 */
export function unifiedPartition<T, P = T>(
  list: readonly T[],
  n: UpToSpec,
  d?: number,
  options?: WolframPartitionOptions<P>
): (T | P)[][];
export function unifiedPartition<T, P = T>(
  list: readonly T[],
  n: number,
  d: number,
  options: WolframPartitionOptions<P>
): (T | P)[][];
export function unifiedPartition(
  a: SortableInput,
  kth: readonly number[] | NumericTypedArray,
  axisOrOptions?: number | null | ArrayPartitionOptions,
  options?: ArrayPartitionOptions
): NestedValues<unknown>;
export function unifiedPartition(
  a: SortableInput,
  kth: number | readonly number[] | NumericTypedArray,
  axisOrOptions: null | ArrayPartitionOptions,
  options?: ArrayPartitionOptions
): NestedValues<unknown>;
export function unifiedPartition<T, P = T>(
  list: readonly T[],
  n: number,
  d?: number,
  options?: WolframPartitionOptions<P>
): (T | P)[][];
export function unifiedPartition(
  a: SortableInput,
  kth: number | readonly number[] | NumericTypedArray,
  axisOrOptions?: number | null | ArrayPartitionOptions,
  options?: ArrayPartitionOptions
): NestedValues<unknown>;
export function unifiedPartition(
  input: unknown,
  arg2: unknown,
  arg3?: unknown,
  arg4?: unknown
): unknown {
  if (isNumpyPartitionCall(input, arg2, arg3, arg4)) {
    return partitionArray(
      input as SortableInput,
      arg2 as number | readonly number[] | NumericTypedArray,
      arg3 as number | null | ArrayPartitionOptions | undefined,
      arg4 as ArrayPartitionOptions | undefined
    );
  }
  return listPartition(
    input as readonly unknown[],
    arg2 as number | UpToSpec,
    arg3 as number | undefined,
    arg4 as WolframPartitionOptions | undefined
  );
}

/**
 * Split a list into adjacent runs (Wolfram `Split[list, sameTest?]`) or split an
 * N-D array into equal sections / index slices along `axis` (NumPy `numpy.split`).
 *
 * Dispatches unambiguously by the 2nd argument:
 * - Omitted or predicate function -> Wolfram {@link listSplit}.
 * - Integer section count or array of split indices -> NumPy {@link splitArray}.
 *
 * Exported publicly as `split`.
 *
 * @param input - Input list or N-D array (`ndim >= 1`).
 * @param specOrSameTest - Optional predicate `(prev, curr) => boolean`, section count, or split indices.
 * @param axis - Optional 0-based axis for NumPy array splitting (default `0`).
 * @returns Array of runs (Wolfram) or sub-arrays (NumPy).
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if section count does not evenly divide `shape[axis]` or `axis` is out of bounds.
 */
export function unifiedSplit<T>(
  list: readonly T[],
  sameTest?: (prev: T, curr: T) => boolean
): T[][];
export function unifiedSplit(
  ary: ArrayManipulationInput,
  indicesOrSections: number | readonly number[] | NumericTypedArray,
  axis?: number
): ArrayManipulationOutput[];
export function unifiedSplit(input: unknown, arg2?: unknown, arg3?: unknown): unknown[] {
  if (arg2 === undefined || typeof arg2 === 'function') {
    return listSplit(
      input as readonly unknown[],
      arg2 as ((prev: unknown, curr: unknown) => boolean) | undefined
    );
  }
  return splitArray(
    input as ArrayManipulationInput,
    arg2 as number | readonly number[] | NumericTypedArray,
    arg3 as number | undefined
  );
}

/**
 * Append an element to a list (Wolfram `Append[list, elem]`) or append array values
 * along `axis` (NumPy `numpy.append(arr, values, axis?)`).
 *
 * When `axis` is omitted and `values` is a scalar / non-container appended to a plain
 * JS array, preserves Wolfram `listAppend` semantics; when `axis` is provided (`null` or
 * integer) or `values` is an array/TypedArray/Matrix/Tensor, delegates to NumPy {@link appendArray}.
 *
 * Exported publicly as `append`.
 *
 * @param arr - Base list or array-like input.
 * @param values - Element or values to append.
 * @param axis - Optional 0-based NumPy axis (`null` flattens both inputs).
 * @returns New list or appended nested array.
 * @throws TypeError if inputs or `axis` have invalid types.
 * @throws RangeError if shapes disagree along non-`axis` dims or `axis` is out of bounds.
 */
export function unifiedAppend(
  arr: ArrayManipulationInput,
  values: ArrayManipulationInput,
  axis: number | null
): ArrayManipulationOutput;
export function unifiedAppend(
  arr: ArrayManipulationInput,
  values: readonly unknown[] | NumericTypedArray | ArrayConvertibleMatrix | NestedConvertibleTensor,
  axis?: number | null
): ArrayManipulationOutput;
export function unifiedAppend<T, U = T>(list: readonly T[], elem: U): (T | U)[];
export function unifiedAppend(
  arr: ArrayManipulationInput,
  values: ArrayManipulationInput,
  axis?: number | null
): ArrayManipulationOutput;
export function unifiedAppend(arr: unknown, values: unknown, axis?: unknown): unknown {
  if (
    axis === undefined &&
    Array.isArray(arr) &&
    !Array.isArray(values) &&
    !isNumericTypedArray(values) &&
    !isMatrixInput(values) &&
    !isTensorInput(values)
  ) {
    return listAppend(arr, values);
  }
  return appendArray(
    arr as ArrayManipulationInput,
    values as ArrayManipulationInput,
    axis as number | null | undefined
  );
}

/**
 * Insert values along an axis (NumPy `numpy.insert(arr, obj, values, axis?)`) or
 * insert an element at position path(s) (Wolfram `Insert[list, elem, pos]`).
 *
 * Dispatches cleanly:
 * - When `axis` is provided (`null` or integer), always routes to NumPy {@link insertArray}.
 * - In 3-arg calls on a plain array where the 2nd argument is not a NumPy index/mask
 *   spec (e.g. a non-numeric element like `'x'`) or the 3rd argument is a Wolfram nested
 *   position-path list (`number[][]`), routes to Wolfram {@link listInsert}.
 * - Otherwise routes to NumPy {@link insertArray}.
 *
 * Exported publicly as `insert`.
 *
 * @param arr - Input array or list.
 * @param arg2 - NumPy index/mask `obj` or Wolfram element `elem`.
 * @param arg3 - NumPy `values` or Wolfram position spec `pos`.
 * @param axis - Optional 0-based NumPy axis (`null` flattens `arr`).
 * @returns New array with inserted values/elements.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if indices/positions/axis are out of bounds or values cannot broadcast.
 */
export function unifiedInsert(
  arr: ArrayManipulationInput,
  obj: number | readonly number[] | readonly boolean[] | NumericTypedArray,
  values: ArrayManipulationInput,
  axis?: number | null
): ArrayManipulationOutput;
export function unifiedInsert<T = unknown>(
  list: readonly T[],
  elem: unknown,
  pos: WolframPositionSpec
): unknown[];
export function unifiedInsert(arr: unknown, arg2: unknown, arg3: unknown, axis?: unknown): unknown {
  if (axis === undefined && Array.isArray(arr)) {
    const isNumpyObj =
      typeof arg2 === 'number' || isNumericTypedArray(arg2) || isFlatNumOrBoolArray(arg2);
    if (!isNumpyObj || isWolframPathList(arg3)) {
      return listInsert(arr, arg2, arg3 as WolframPositionSpec);
    }
  }
  return insertArray(
    arr as ArrayManipulationInput,
    arg2 as number | readonly number[] | readonly boolean[] | NumericTypedArray,
    arg3 as ArrayManipulationInput,
    axis as number | null | undefined
  );
}

/**
 * Delete elements by index/mask along an axis (NumPy `numpy.delete(arr, obj, axis?)`)
 * or delete matching values by count/Map (Wolfram `DeleteElements[list, elems, max?]`).
 *
 * Dispatches cleanly:
 * - When the 2nd argument is a `Map` or a non-empty array containing values other than
 *   numbers/booleans (e.g. strings/objects), routes to Wolfram {@link listDeleteElements}.
 * - Otherwise routes to NumPy {@link deleteArrayElements}.
 *
 * Exported publicly as `deleteElements`.
 *
 * @param arr - Input array or list.
 * @param arg2 - NumPy index/mask `obj`, Wolfram element list, or `Map<element, maxCount>`.
 * @param arg3 - Optional 0-based NumPy `axis` (`null` flattens) or Wolfram `maxPerElement`.
 * @returns New array with specified elements/slices removed.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if indices/axis are out of bounds or deletion counts are invalid.
 */
export function unifiedDeleteElements<T>(
  list: readonly T[],
  elements: ReadonlyMap<unknown, number>
): T[];
export function unifiedDeleteElements(
  arr: ArrayManipulationInput,
  obj: number | readonly number[] | readonly boolean[] | NumericTypedArray,
  axis?: number | null
): ArrayManipulationOutput;
export function unifiedDeleteElements<T>(
  list: readonly T[],
  elements: readonly unknown[] | ReadonlyMap<unknown, number>,
  maxPerElement?: number
): T[];
export function unifiedDeleteElements(arr: unknown, arg2: unknown, arg3?: unknown): unknown {
  const isWolfram =
    arg2 instanceof Map ||
    (arg3 !== null &&
      Array.isArray(arg2) &&
      arg2.length > 0 &&
      arg2.some((v) => typeof v !== 'number' && typeof v !== 'boolean'));
  if (isWolfram) {
    return listDeleteElements(
      arr as readonly unknown[],
      arg2 as readonly unknown[] | ReadonlyMap<unknown, number>,
      arg3 as number | undefined
    );
  }
  return deleteArrayElements(
    arr as ArrayManipulationInput,
    arg2 as number | readonly number[] | readonly boolean[] | NumericTypedArray,
    arg3 as number | null | undefined
  );
}

/**
 * Permute either the elements of a 1-D list by a permutation / `CyclesObject`
 * (Wolfram `Permute[list, perm]`) or the dimensions of an N-D array by a 0-based
 * axis order (MATLAB `permute(A, dimorder)`).
 *
 * Dispatches cleanly:
 * - `CyclesObject` `perm` -> Wolfram {@link permuteList}.
 * - 1-D plain array containing non-numeric elements (strings/objects) or 1-D plain
 *   array with `perm.length > list.length` -> Wolfram {@link permuteList}.
 * - N-D arrays, TypedArrays/Matrices/Tensors, or 1-D numeric arrays with `order.length <= list.length`
 *   -> MATLAB {@link permuteArray}.
 *
 * Exported publicly as `permute`.
 *
 * @param input - Input list or N-D array.
 * @param permOrOrder - Permutation array / {@link CyclesObject} (Wolfram) or 0-based axis order (MATLAB).
 * @returns Element-permuted list (Wolfram) or dimension-permuted array (MATLAB).
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if permutation degree exceeds list length or axis order is invalid.
 */
export function unifiedPermute<T>(list: readonly T[], perm: CyclesObject): T[];
export function unifiedPermute(
  a: ArrayManipulationInput,
  order: readonly number[] | NumericTypedArray
): ArrayManipulationOutput;
export function unifiedPermute<T>(list: readonly T[], perm: PermutationInput): T[];
export function unifiedPermute(input: unknown, permOrOrder: unknown): unknown {
  if (isCyclesObject(permOrOrder)) {
    return permuteList(input as readonly unknown[], permOrOrder);
  }
  if (Array.isArray(input) && (input.length === 0 || !Array.isArray(input[0]))) {
    const hasNonNumericElement = input.some(
      (v) => typeof v === 'string' || (typeof v === 'object' && v !== null)
    );
    const exceedsListLength = Array.isArray(permOrOrder) && permOrOrder.length > input.length;
    if (hasNonNumericElement || exceedsListLength) {
      return permuteList(input, permOrOrder as PermutationInput);
    }
  }
  return permuteArray(
    input as ArrayManipulationInput,
    permOrOrder as readonly number[] | NumericTypedArray
  );
}
