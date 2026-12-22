/**
 * Multi-dtype ndarray sorting, partitioning, searching, and nonzero kernels:
 * `argsort`, `sort`, `argpartition`, `partition`, `searchsorted`, `nonzero`.
 *
 * Cycle-free: receives the `Tensor` constructor via {@link TypedKernelConstructor}.
 */

import { isComplex } from '@danielsimonjr/mathts-core';
import {
  allocTypedArray,
  readLogicalElement,
  scalarToBool,
  scalarToNumber,
  writeLogicalElement,
  type NestedTensorValue,
  type TensorScalarValue,
} from '../../dtype-core.js';
import type { TypedKernelConstructor, TypedOperand } from '../../kernel-types.js';
import {
  compareScalars,
  normalizeAxis,
  readLane,
  validateSortKind,
  type SortOptions,
} from './helpers.js';

/** Side convention for {@link searchsortedKernel} (`'left'` or `'right'`). */
export type SearchSortedSide = 'left' | 'right';

/**
 * Stable top-down merge sort returning permutation indices `[0..n-1]` sorted
 * ascending under {@link compareScalars} (NaN last, equal keys preserve order).
 */
function stableArgSortLane(values: ReadonlyArray<TensorScalarValue>): Int32Array {
  const n = values.length;
  const idx = new Int32Array(n);
  for (let i = 0; i < n; i++) idx[i] = i;
  if (n <= 1) return idx;

  const aux = new Int32Array(n);

  const mergeSort = (lo: number, hi: number): void => {
    if (hi - lo <= 1) return;
    const mid = (lo + hi) >>> 1;
    mergeSort(lo, mid);
    mergeSort(mid, hi);
    // Already ordered fast path
    if (compareScalars(values[idx[mid - 1]!]!, values[idx[mid]!]!) <= 0) return;

    let i = lo;
    let j = mid;
    let k = lo;
    while (i < mid && j < hi) {
      if (compareScalars(values[idx[i]!]!, values[idx[j]!]!) <= 0) {
        aux[k++] = idx[i++]!;
      } else {
        aux[k++] = idx[j++]!;
      }
    }
    while (i < mid) aux[k++] = idx[i++]!;
    while (j < hi) aux[k++] = idx[j++]!;
    for (let p = lo; p < hi; p++) idx[p] = aux[p]!;
  };

  mergeSort(0, n);
  return idx;
}

/**
 * Three-way quickselect on an index array `idx` over `values[idx[p]]` so that
 * `idx[k]` holds the element in sorted position `k`, with all elements before
 * `k` `<=` it and all elements after `k` `>=` it.
 */
function quickselectRange(
  values: ReadonlyArray<TensorScalarValue>,
  idx: Int32Array,
  lo: number,
  hi: number,
  k: number
): void {
  let left = lo;
  let right = hi;
  while (left < right) {
    // Median-of-three pivot selection
    const mid = (left + right) >>> 1;
    const a = values[idx[left]!]!;
    const b = values[idx[mid]!]!;
    const c = values[idx[right]!]!;
    let pivotPos = mid;
    if (compareScalars(a, b) > 0) {
      if (compareScalars(b, c) > 0) pivotPos = mid;
      else if (compareScalars(a, c) > 0) pivotPos = right;
      else pivotPos = left;
    } else if (compareScalars(a, c) > 0) {
      pivotPos = left;
    } else if (compareScalars(b, c) > 0) {
      pivotPos = right;
    }

    const pivotVal = values[idx[pivotPos]!]!;
    // Three-way Dutch National Flag partition around pivotVal
    let lt = left;
    let gt = right;
    let i = left;
    while (i <= gt) {
      const cmp = compareScalars(values[idx[i]!]!, pivotVal);
      if (cmp < 0) {
        const tmp = idx[lt]!;
        idx[lt] = idx[i]!;
        idx[i] = tmp;
        lt++;
        i++;
      } else if (cmp > 0) {
        const tmp = idx[i]!;
        idx[i] = idx[gt]!;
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

/**
 * Partition `idx` at every sorted index in `sortedKths` using recursive
 * quickselect sub-ranges.
 */
function multiQuickselect(
  values: ReadonlyArray<TensorScalarValue>,
  sortedKths: ReadonlyArray<number>
): Int32Array {
  const n = values.length;
  const idx = new Int32Array(n);
  for (let i = 0; i < n; i++) idx[i] = i;
  if (n <= 1 || sortedKths.length === 0) return idx;

  const recurse = (lo: number, hi: number, kLo: number, kHi: number): void => {
    if (lo >= hi || kLo > kHi) return;
    const kMid = (kLo + kHi) >>> 1;
    const target = sortedKths[kMid]!;
    quickselectRange(values, idx, lo, hi, target);
    recurse(lo, target - 1, kLo, kMid - 1);
    recurse(target + 1, hi, kMid + 1, kHi);
  };

  recurse(0, n - 1, 0, sortedKths.length - 1);
  return idx;
}

function normalizeKth(
  kth: number | ReadonlyArray<number>,
  axisLen: number,
  opName: string
): number[] {
  const rawList: ReadonlyArray<number> = typeof kth === 'number' ? [kth] : kth;
  if (!Array.isArray(rawList)) {
    throw new TypeError(`${opName}: kth must be an integer or array of integers`);
  }
  const seen = new Set<number>();
  for (const raw of rawList) {
    if (typeof raw !== 'number' || !Number.isInteger(raw)) {
      throw new TypeError(`${opName}: kth entries must be integers, got ${String(raw)}`);
    }
    const norm = raw < 0 ? raw + axisLen : raw;
    if (norm < 0 || norm >= axisLen) {
      throw new RangeError(`${opName}: kth(=${raw}) out of bounds (${axisLen})`);
    }
    seen.add(norm);
  }
  return [...seen].sort((a, b) => a - b);
}

/**
 * Return indices that would sort `input` along `axis` (default `-1`; `null`
 * flattens before sorting) using stable merge sort with `NaN` last.
 */
export function argsortKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  axis: number | null = -1,
  opts?: SortOptions
): T {
  validateSortKind(opts?.kind, 'argsort');
  const raw = input.rawData;
  const dtype = input.dtype;

  if (axis === null) {
    const lane = readLane(dtype, raw, 0, 1, input.size);
    const out = stableArgSortLane(lane);
    return new TensorCtor([input.size], out, undefined, { dtype: 'int32' });
  }

  const rank = input.shape.length;
  const ax = normalizeAxis(axis, rank, 'argsort');
  const axisLen = input.shape[ax]!;
  const size = input.size;
  const out = new Int32Array(size);

  if (size > 0) {
    let outerSize = 1;
    for (let k = 0; k < ax; k++) outerSize *= input.shape[k]!;
    let innerSize = 1;
    for (let k = ax + 1; k < rank; k++) innerSize *= input.shape[k]!;
    const outerStride = axisLen * innerSize;

    for (let o = 0; o < outerSize; o++) {
      const oBase = o * outerStride;
      for (let inn = 0; inn < innerSize; inn++) {
        const lane = readLane(dtype, raw, oBase + inn, innerSize, axisLen);
        const perm = stableArgSortLane(lane);
        for (let i = 0; i < axisLen; i++) {
          out[oBase + i * innerSize + inn] = perm[i]!;
        }
      }
    }
  }

  return new TensorCtor([...input.shape], out, input.axisLabels, { dtype: 'int32' });
}

/**
 * Return a sorted copy of `input` along `axis` (default `-1`; `null` flattens),
 * preserving `dtype` and placing `NaN` values last.
 */
export function sortKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  axis: number | null = -1,
  opts?: SortOptions
): T {
  validateSortKind(opts?.kind, 'sort');
  const raw = input.rawData;
  const dtype = input.dtype;

  if (axis === null) {
    const size = input.size;
    const lane = readLane(dtype, raw, 0, 1, size);
    const perm = stableArgSortLane(lane);
    const out = allocTypedArray(dtype, size);
    for (let i = 0; i < size; i++) {
      writeLogicalElement(dtype, out, i, lane[perm[i]!]!);
    }
    return new TensorCtor([size], out, undefined, { dtype });
  }

  const rank = input.shape.length;
  const ax = normalizeAxis(axis, rank, 'sort');
  const axisLen = input.shape[ax]!;
  const size = input.size;
  const out = allocTypedArray(dtype, size);

  if (size > 0) {
    let outerSize = 1;
    for (let k = 0; k < ax; k++) outerSize *= input.shape[k]!;
    let innerSize = 1;
    for (let k = ax + 1; k < rank; k++) innerSize *= input.shape[k]!;
    const outerStride = axisLen * innerSize;

    for (let o = 0; o < outerSize; o++) {
      const oBase = o * outerStride;
      for (let inn = 0; inn < innerSize; inn++) {
        const lane = readLane(dtype, raw, oBase + inn, innerSize, axisLen);
        const perm = stableArgSortLane(lane);
        for (let i = 0; i < axisLen; i++) {
          writeLogicalElement(dtype, out, oBase + i * innerSize + inn, lane[perm[i]!]!);
        }
      }
    }
  }

  return new TensorCtor([...input.shape], out, input.axisLabels, { dtype });
}

/**
 * Indirect partition along `axis` (default `-1`; `null` flattens) using
 * three-way quickselect. Returns `'int32'` indices.
 */
export function argpartitionKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  kth: number | ReadonlyArray<number>,
  axis: number | null = -1
): T {
  const raw = input.rawData;
  const dtype = input.dtype;

  if (axis === null) {
    const size = input.size;
    const sortedKths = normalizeKth(kth, size, 'argpartition');
    const lane = readLane(dtype, raw, 0, 1, size);
    const out = multiQuickselect(lane, sortedKths);
    return new TensorCtor([size], out, undefined, { dtype: 'int32' });
  }

  const rank = input.shape.length;
  const ax = normalizeAxis(axis, rank, 'argpartition');
  const axisLen = input.shape[ax]!;
  const sortedKths = normalizeKth(kth, axisLen, 'argpartition');
  const size = input.size;
  const out = new Int32Array(size);

  if (size > 0) {
    let outerSize = 1;
    for (let k = 0; k < ax; k++) outerSize *= input.shape[k]!;
    let innerSize = 1;
    for (let k = ax + 1; k < rank; k++) innerSize *= input.shape[k]!;
    const outerStride = axisLen * innerSize;

    for (let o = 0; o < outerSize; o++) {
      const oBase = o * outerStride;
      for (let inn = 0; inn < innerSize; inn++) {
        const lane = readLane(dtype, raw, oBase + inn, innerSize, axisLen);
        const perm = multiQuickselect(lane, sortedKths);
        for (let i = 0; i < axisLen; i++) {
          out[oBase + i * innerSize + inn] = perm[i]!;
        }
      }
    }
  }

  return new TensorCtor([...input.shape], out, input.axisLabels, { dtype: 'int32' });
}

/**
 * Return a partitioned copy of `input` along `axis` (default `-1`; `null`
 * flattens) where every position in `kth` holds its final sorted element.
 */
export function partitionKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  kth: number | ReadonlyArray<number>,
  axis: number | null = -1
): T {
  const raw = input.rawData;
  const dtype = input.dtype;

  if (axis === null) {
    const size = input.size;
    const sortedKths = normalizeKth(kth, size, 'partition');
    const lane = readLane(dtype, raw, 0, 1, size);
    const perm = multiQuickselect(lane, sortedKths);
    const out = allocTypedArray(dtype, size);
    for (let i = 0; i < size; i++) {
      writeLogicalElement(dtype, out, i, lane[perm[i]!]!);
    }
    return new TensorCtor([size], out, undefined, { dtype });
  }

  const rank = input.shape.length;
  const ax = normalizeAxis(axis, rank, 'partition');
  const axisLen = input.shape[ax]!;
  const sortedKths = normalizeKth(kth, axisLen, 'partition');
  const size = input.size;
  const out = allocTypedArray(dtype, size);

  if (size > 0) {
    let outerSize = 1;
    for (let k = 0; k < ax; k++) outerSize *= input.shape[k]!;
    let innerSize = 1;
    for (let k = ax + 1; k < rank; k++) innerSize *= input.shape[k]!;
    const outerStride = axisLen * innerSize;

    for (let o = 0; o < outerSize; o++) {
      const oBase = o * outerStride;
      for (let inn = 0; inn < innerSize; inn++) {
        const lane = readLane(dtype, raw, oBase + inn, innerSize, axisLen);
        const perm = multiQuickselect(lane, sortedKths);
        for (let i = 0; i < axisLen; i++) {
          writeLogicalElement(dtype, out, oBase + i * innerSize + inn, lane[perm[i]!]!);
        }
      }
    }
  }

  return new TensorCtor([...input.shape], out, input.axisLabels, { dtype });
}

function isTypedOperandLike(v: unknown): v is TypedOperand {
  return (
    typeof v === 'object' &&
    v !== null &&
    'shape' in v &&
    'dtype' in v &&
    'rawData' in v &&
    'size' in v
  );
}

function flattenQueryValues(v: TypedOperand | NestedTensorValue): {
  shape: number[];
  values: TensorScalarValue[];
} {
  if (isTypedOperandLike(v)) {
    const raw = v.rawData;
    const values = new Array<TensorScalarValue>(v.size);
    for (let i = 0; i < v.size; i++) {
      values[i] = readLogicalElement(v.dtype, raw, i);
    }
    return { shape: [...v.shape], values };
  }
  const isLeaf = (x: unknown): x is TensorScalarValue =>
    typeof x === 'number' || typeof x === 'bigint' || typeof x === 'boolean' || isComplex(x);
  if (isLeaf(v)) {
    return { shape: [], values: [v] };
  }
  if (!Array.isArray(v)) {
    throw new TypeError('searchsorted: query value must be a scalar, nested array, or Tensor');
  }
  const shape: number[] = [];
  let probe: unknown = v;
  while (Array.isArray(probe)) {
    shape.push(probe.length);
    if (probe.length === 0) break;
    probe = probe[0];
  }
  const values: TensorScalarValue[] = [];
  const walk = (node: unknown, depth: number): void => {
    if (depth === shape.length) {
      if (!isLeaf(node)) {
        throw new TypeError(`searchsorted: jagged or non-scalar query at depth ${depth}`);
      }
      values.push(node);
      return;
    }
    if (!Array.isArray(node) || node.length !== shape[depth]) {
      throw new TypeError(`searchsorted: jagged query array at depth ${depth}`);
    }
    for (let i = 0; i < node.length; i++) walk(node[i], depth + 1);
  };
  walk(v, 0);
  return { shape, values };
}

function resolveSorter(
  sorter: ReadonlyArray<number> | TypedOperand | undefined,
  n: number
): Int32Array | null {
  if (sorter === undefined) return null;
  let arr: number[];
  if (isTypedOperandLike(sorter)) {
    if (sorter.shape.length !== 1) {
      throw new RangeError(`searchsorted: sorter must be 1-D, got shape [${sorter.shape}]`);
    }
    const raw = sorter.rawData;
    arr = new Array<number>(sorter.size);
    for (let i = 0; i < sorter.size; i++) {
      arr[i] = scalarToNumber(readLogicalElement(sorter.dtype, raw, i));
    }
  } else if (Array.isArray(sorter)) {
    arr = [...sorter];
  } else {
    throw new TypeError('searchsorted: sorter must be a 1-D array or Tensor of integer indices');
  }
  if (arr.length !== n) {
    throw new RangeError(
      `searchsorted: sorter length ${arr.length} does not match input length ${n}`
    );
  }
  const out = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const rawIdx = arr[i]!;
    if (!Number.isInteger(rawIdx)) {
      throw new TypeError(`searchsorted: sorter entries must be integers, got ${rawIdx}`);
    }
    const norm = rawIdx < 0 ? rawIdx + n : rawIdx;
    if (norm < 0 || norm >= n) {
      throw new RangeError(`searchsorted: sorter index ${rawIdx} out of bounds for length ${n}`);
    }
    out[i] = norm;
  }
  return out;
}

/**
 * Find insertion indices into a sorted 1-D tensor to preserve order (NumPy
 * `searchsorted`). Returns an `'int32'` Tensor matching the shape of `v`.
 */
export function searchsortedKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  v: TypedOperand | NestedTensorValue,
  side: SearchSortedSide = 'left',
  sorter?: ReadonlyArray<number> | TypedOperand
): T {
  if (input.shape.length !== 1) {
    throw new RangeError(`searchsorted: input tensor must be 1-D, got rank ${input.shape.length}`);
  }
  if (side !== 'left' && side !== 'right') {
    throw new TypeError(
      `searchsorted: side must be 'left' or 'right', got ${JSON.stringify(side)}`
    );
  }
  const n = input.shape[0]!;
  const sorterArr = resolveSorter(sorter, n);
  const raw = input.rawData;
  const dtype = input.dtype;
  const sortedVals = new Array<TensorScalarValue>(n);
  for (let i = 0; i < n; i++) {
    const srcIdx = sorterArr !== null ? sorterArr[i]! : i;
    sortedVals[i] = readLogicalElement(dtype, raw, srcIdx);
  }

  const { shape: outShape, values: queries } = flattenQueryValues(v);
  const out = new Int32Array(queries.length);
  const isRight = side === 'right';

  for (let q = 0; q < queries.length; q++) {
    const key = queries[q]!;
    let lo = 0;
    let hi = n;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      const cmp = compareScalars(sortedVals[mid]!, key);
      if (isRight ? cmp <= 0 : cmp < 0) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    out[q] = lo;
  }

  return new TensorCtor(outShape, out, undefined, { dtype: 'int32' });
}

/**
 * Return one 1-D `'int32'` Tensor per axis containing the coordinates of all
 * non-zero (truthy, including `NaN`) elements in row-major C order (NumPy `nonzero`).
 * Throws `RangeError` for 0-D tensors (matching NumPy 2.x).
 */
export function nonzeroKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand
): T[] {
  const rank = input.shape.length;
  if (rank === 0) {
    throw new RangeError('nonzero: calling nonzero on a 0-D tensor is not allowed');
  }
  const size = input.size;
  const raw = input.rawData;
  const dtype = input.dtype;

  // First pass: count non-zero elements so allocations are exact.
  let count = 0;
  for (let i = 0; i < size; i++) {
    if (scalarToBool(readLogicalElement(dtype, raw, i))) count++;
  }

  const cols = Array.from({ length: rank }, () => new Int32Array(count));
  if (count > 0) {
    const coords = new Array<number>(rank).fill(0);
    let outIdx = 0;
    for (let n = 0; n < size; n++) {
      if (scalarToBool(readLogicalElement(dtype, raw, n))) {
        for (let k = 0; k < rank; k++) {
          cols[k]![outIdx] = coords[k]!;
        }
        outIdx++;
      }
      for (let k = rank - 1; k >= 0; k--) {
        if (++coords[k]! < input.shape[k]!) break;
        coords[k] = 0;
      }
    }
  }

  return cols.map((buf) => new TensorCtor([count], buf, undefined, { dtype: 'int32' }));
}
