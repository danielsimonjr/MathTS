/**
 * Unified public dispatchers for array/list operations shared across multiple
 * parity families (`#1610` NumPy sorting/sets, `#1613` Wolfram lists, `#1611`
 * NumPy/MATLAB array manipulation, and `#1663` combinatorics).
 *
 * Each exported function preserves full backward compatibility and complete
 * semantics for both families while exposing the explicit single-family
 * implementations (`partitionArray`, `listPartition`, etc.) alongside it.
 *
 * @packageDocumentation
 */
import {
  isMatrixInput,
  isNumericTypedArray,
  isOptionsRecord,
  isTensorInput,
  type NestedValues,
  type NumericTypedArray,
} from './array-creation/helpers.js';
import type { SortableInput } from './sorting-sets/helpers.js';
import { partitionArray, type ArrayPartitionOptions } from './sorting-sets/sort.js';
import { isUpTo, type UpToSpec } from './wolfram-lists/primitives.js';
import { listPartition, type WolframPartitionOptions } from './wolfram-lists/slicing.js';

/** Decide whether a `partition(...)` call targets NumPy `partitionArray` or Wolfram `listPartition`. */
function isNumpyPartitionCall(
  input: unknown,
  arg2: unknown,
  arg3: unknown,
  arg4: unknown
): boolean {
  // Explicit Wolfram UpTo spec -> always Wolfram listPartition.
  if (isUpTo(arg2)) return false;

  // Explicit NumPy kth array / TypedArray -> always NumPy partitionArray.
  if (Array.isArray(arg2) || isNumericTypedArray(arg2)) return true;

  // Explicit NumPy axis = null or negative axis (e.g. -1) -> NumPy.
  if (arg3 === null || (typeof arg3 === 'number' && arg3 < 0)) return true;

  // Explicit NumPy options object `{ axis?, kind? }` as 3rd arg.
  if (isOptionsRecord(arg3) && ('axis' in arg3 || 'kind' in arg3)) {
    return true;
  }

  // Explicit 4th arg: NumPy `{ axis?, kind? }` vs Wolfram `{ alignment?, padMode?, padding? }`.
  if (arg4 !== undefined) {
    if (isOptionsRecord(arg4) && ('axis' in arg4 || 'kind' in arg4)) {
      return true;
    }
    return false;
  }

  // TypedArray / Matrix / Tensor inputs always route to NumPy partitionArray.
  if (
    !Array.isArray(input) &&
    (isNumericTypedArray(input) || isMatrixInput(input) || isTensorInput(input))
  ) {
    return true;
  }

  // 2-D / N-D nested array with numeric 3rd arg (axis = 0, 1, ...) -> NumPy.
  if (
    Array.isArray(input) &&
    input.length > 0 &&
    Array.isArray(input[0]) &&
    typeof arg3 === 'number'
  ) {
    return true;
  }

  // 2-arg call with negative kth or kth > input.length on non-empty array -> NumPy.
  if (arg3 === undefined && typeof arg2 === 'number') {
    if (arg2 < 0) return true;
    if (Array.isArray(input) && input.length > 0 && arg2 > input.length) return true;
  }

  return false;
}

/**
 * Partition an array or list — supports both Wolfram `Partition[list, n, d?, opts?]`
 * (sublist chunking / sliding windows) and NumPy `numpy.partition(a, kth, axis?)`
 * (linear-time introselect partitioning around `kth` rank indices).
 *
 * Dispatches unambiguously by argument shape/types:
 * - `upTo(n)`, Wolfram alignment/padding options, or 1-D `(list, n, d?)` with `0 <= n <= list.length`
 *   and `d >= 0` -> Wolfram {@link listPartition}.
 * - Array `kth`, `axis = null` or `< 0`, N-D input with numeric `axis`, TypedArray/Matrix/Tensor
 *   input, `{ axis, kind }` options, or out-of-range/negative 2-arg `kth` -> NumPy {@link partitionArray}.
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
