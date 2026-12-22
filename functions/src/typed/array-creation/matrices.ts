/**
 * Matrix and repetition array builders matching NumPy (`eye`, `tri`, `diagflat`,
 * `diag` -> `diagMatrix`, `block`) and MATLAB (`repmat`, `repelem`) (`#1604`).
 */
import { assertAllocSize } from '../../shared/limits.js';
import {
  assertInt,
  assertNonNegInt,
  buildFromCoords,
  deepCopyPlain,
  flattenValues,
  inferPlainShape,
  inferRectangularShape,
  isMatrixInput,
  isNumericTypedArray,
  isTensorInput,
  unwrapToPlain,
  type ArrayCreationInput,
  type NestedValues,
} from './helpers.js';

/** Read the element at `coords` from a nested plain array. */
function getNestedAt(nested: unknown, coords: readonly number[]): unknown {
  let cur: unknown = nested;
  for (let i = 0; i < coords.length; i++) {
    if (!Array.isArray(cur)) return cur;
    cur = cur[coords[i]];
  }
  return cur;
}

/**
 * Return a 2-D `n × m` array with ones on the `k`-th diagonal and zeros elsewhere,
 * matching `numpy.eye(N, M=None, k=0)`.
 *
 * Exported publicly as `eye` (leaving mathjs `identity` unchanged).
 *
 * @param n - Number of rows (non-negative integer).
 * @param m - Number of columns (non-negative integer, defaults to `n`).
 * @param k - Diagonal offset (`0` main diagonal, positive superdiagonal, negative subdiagonal).
 * @returns An `n × m` nested array of `0`s and `1`s.
 * @throws TypeError if arguments are not numbers.
 * @throws RangeError if `n`/`m` are negative/non-integer, `k` is non-integer, or size exceeds allocation limits.
 */
export function eyeMatrix(n: number, m?: number, k = 0): number[][] {
  const rows = assertNonNegInt('eye', 'n', n);
  const cols = m === undefined ? rows : assertNonNegInt('eye', 'm', m);
  const offset = assertInt('eye', 'k', k);
  assertAllocSize('eye', [rows, cols]);

  const out = new Array<number[]>(rows);
  for (let i = 0; i < rows; i++) {
    const row = new Array<number>(cols).fill(0);
    const j = i + offset;
    if (j >= 0 && j < cols) {
      row[j] = 1;
    }
    out[i] = row;
  }
  return out;
}

/**
 * Return a 2-D `n × m` array with ones at and below the `k`-th diagonal and zeros
 * elsewhere, matching `numpy.tri(N, M=None, k=0)`.
 *
 * @param n - Number of rows (non-negative integer).
 * @param m - Number of columns (non-negative integer, defaults to `n`).
 * @param k - Subdiagonal offset at and below which entries are `1` (default `0`).
 * @returns An `n × m` lower-triangular nested array of `0`s and `1`s.
 * @throws TypeError if arguments are not numbers.
 * @throws RangeError if `n`/`m` are negative/non-integer, `k` is non-integer, or size exceeds allocation limits.
 */
export function tri(n: number, m?: number, k = 0): number[][] {
  const rows = assertNonNegInt('tri', 'n', n);
  const cols = m === undefined ? rows : assertNonNegInt('tri', 'm', m);
  const offset = assertInt('tri', 'k', k);
  assertAllocSize('tri', [rows, cols]);

  const out = new Array<number[]>(rows);
  for (let i = 0; i < rows; i++) {
    const row = new Array<number>(cols);
    const limit = i + offset;
    for (let j = 0; j < cols; j++) {
      row[j] = j <= limit ? 1 : 0;
    }
    out[i] = row;
  }
  return out;
}

/** Build a square `(len + |k|) × (len + |k|)` diagonal matrix from a 1-D list of values. */
function buildSquareDiag<T>(fn: string, values: readonly T[], k: number): (T | number)[][] {
  const n = values.length;
  const absK = Math.abs(k);
  const size = n + absK;
  assertAllocSize(fn, [size, size]);

  const out = new Array<(T | number)[]>(size);
  for (let i = 0; i < size; i++) {
    out[i] = new Array<T | number>(size).fill(0);
  }
  if (k >= 0) {
    for (let i = 0; i < n; i++) {
      out[i][i + k] = values[i];
    }
  } else {
    for (let i = 0; i < n; i++) {
      out[i + absK][i] = values[i];
    }
  }
  return out;
}

/**
 * Create a 2-D square array with the flattened input `v` placed on the `k`-th diagonal,
 * matching `numpy.diagflat(v, k=0)`.
 *
 * The output has shape `(len + |k|) × (len + |k|)` where `len` is the number of elements
 * in the flattened input.
 *
 * @param v - Input scalar, array, TypedArray, matrix, or tensor (flattened in row-major order).
 * @param k - Diagonal offset (default `0`).
 * @returns Square `(len + |k|) × (len + |k|)` diagonal matrix.
 * @throws TypeError if `v` is `null`/`undefined` or `k` is not a number.
 * @throws RangeError if `k` is not an integer or output exceeds allocation limits.
 */
export function diagflat(v: ArrayCreationInput, k = 0): unknown[][] {
  if (v === null || v === undefined) {
    throw new TypeError('diagflat: input must not be null or undefined');
  }
  const offset = assertInt('diagflat', 'k', k);
  const flat = flattenValues(v);
  return buildSquareDiag('diagflat', flat, offset);
}

/**
 * Extract a diagonal or construct a square NumPy-shaped diagonal matrix,
 * matching `numpy.diag(v, k=0)`.
 *
 * - For a 1-D input of length `n`, returns a square `(n + |k|) × (n + |k|)` matrix
 *   with `v` on the `k`-th diagonal (unlike mathjs `diag`, which returns `n × (n + |k|)`).
 * - For a 2-D rectangular input, returns the 1-D array of elements on the `k`-th diagonal.
 *
 * @param v - 1-D vector or 2-D matrix (array, TypedArray, matrix, or tensor).
 * @param k - Diagonal offset (default `0`).
 * @returns Square diagonal matrix for 1-D input, or 1-D diagonal vector for 2-D input.
 * @throws TypeError if `v` is `null`/`undefined`/non-array or `k` is not a number.
 * @throws RangeError if `v` is ragged or not 1-D/2-D, `k` is non-integer, or output exceeds allocation limits.
 */
export function diagMatrix(v: ArrayCreationInput, k = 0): unknown[] | unknown[][] {
  if (v === null || v === undefined) {
    throw new TypeError('diagMatrix: input must not be null or undefined');
  }
  const offset = assertInt('diagMatrix', 'k', k);
  const shape = inferRectangularShape('diagMatrix', v);
  if (shape.length === 0) {
    throw new TypeError('diagMatrix: input must be a 1-D or 2-D array');
  }
  if (shape.length > 2) {
    throw new RangeError('diagMatrix: input must be a 1-D or 2-D array');
  }

  const plain = unwrapToPlain(v, false);
  if (shape.length === 1) {
    const vec = Array.isArray(plain) ? plain : [];
    return buildSquareDiag('diagMatrix', vec, offset);
  }

  const [rows, cols] = shape;
  const r0 = offset >= 0 ? 0 : -offset;
  const c0 = offset >= 0 ? offset : 0;
  const len = Math.max(0, Math.min(rows - r0, cols - c0));
  assertAllocSize('diagMatrix', [len]);
  const out = new Array<unknown>(len);
  for (let i = 0; i < len; i++) {
    out[i] = getNestedAt(plain, [r0 + i, c0 + i]);
  }
  return out;
}

/**
 * Replicate and tile an array across dimensions, matching MATLAB's `repmat`.
 *
 * Supports `repmat(a, n)` (tiles `n × n`), `repmat(a, m, n, ...)`, and
 * `repmat(a, [m, n, ...])`. Zero repeat counts produce empty arrays of the
 * corresponding tiled shape.
 *
 * @param a - Scalar, array, TypedArray, matrix, or tensor to replicate.
 * @param reps - Repeat counts as individual integers or a single array of counts.
 * @returns Tiled nested array.
 * @throws TypeError if `a` is `null`/`undefined`, no repeat counts are given, or counts are non-numeric.
 * @throws RangeError if `a` is ragged, counts are negative/non-integer/empty, or output exceeds allocation limits.
 */
export function repmat(
  a: ArrayCreationInput,
  ...reps: readonly (number | readonly number[])[]
): NestedValues<unknown> {
  if (a === null || a === undefined) {
    throw new TypeError('repmat: input must not be null or undefined');
  }
  if (reps.length === 0) {
    throw new TypeError('repmat: at least one repeat count is required');
  }

  let repCounts: number[];
  if (reps.length === 1 && (Array.isArray(reps[0]) || isNumericTypedArray(reps[0]))) {
    const seq = reps[0];
    if (seq.length === 0) {
      throw new RangeError('repmat: repeat shape must not be empty');
    }
    repCounts = new Array<number>(seq.length);
    for (let i = 0; i < seq.length; i++) {
      repCounts[i] = assertNonNegInt('repmat', `reps[${i}]`, seq[i]);
    }
  } else {
    repCounts = new Array<number>(reps.length);
    for (let i = 0; i < reps.length; i++) {
      repCounts[i] = assertNonNegInt('repmat', `reps[${i}]`, reps[i]);
    }
  }

  // MATLAB rule: repmat(A, n) tiles n-by-n.
  if (repCounts.length === 1) {
    repCounts = [repCounts[0], repCounts[0]];
  }

  const rawShape = inferRectangularShape('repmat', a);
  const plain = unwrapToPlain(a, false);

  let srcData: unknown;
  let srcShape: number[];
  if (rawShape.length === 0) {
    srcData = [[plain]];
    srcShape = [1, 1];
  } else if (rawShape.length === 1) {
    srcData = [plain];
    srcShape = [1, rawShape[0]];
  } else {
    srcData = plain;
    srcShape = rawShape.slice();
  }

  const origNdim = srcShape.length;
  const ndim = Math.max(origNdim, repCounts.length);
  const paddedSrcShape = srcShape.slice();
  while (paddedSrcShape.length < ndim) paddedSrcShape.push(1);
  const paddedReps = repCounts.slice();
  while (paddedReps.length < ndim) paddedReps.push(1);

  const outShape = new Array<number>(ndim);
  for (let d = 0; d < ndim; d++) {
    outShape[d] = paddedSrcShape[d] * paddedReps[d];
  }
  assertAllocSize('repmat', outShape);

  const srcIdx = new Array<number>(origNdim);
  return buildFromCoords(outShape, (...coords) => {
    for (let d = 0; d < origNdim; d++) {
      srcIdx[d] = coords[d] % srcShape[d];
    }
    return getNestedAt(srcData, srcIdx);
  });
}

/** Expand a scalar or per-element repeat specification for an axis of length `axisLen`. */
function expandRepeatAxis(
  axisIndex: number,
  axisLen: number,
  spec: number | readonly number[]
): number[] {
  if (typeof spec === 'number') {
    const count = assertNonNegInt('repelem', `counts[${axisIndex}]`, spec);
    return new Array<number>(axisLen).fill(count);
  }
  if (Array.isArray(spec) || isNumericTypedArray(spec)) {
    if (spec.length !== axisLen) {
      throw new RangeError(
        `repelem: repeat vector length (${spec.length}) must match axis ${axisIndex} length (${axisLen})`
      );
    }
    const out = new Array<number>(axisLen);
    for (let i = 0; i < axisLen; i++) {
      out[i] = assertNonNegInt('repelem', `counts[${axisIndex}][${i}]`, spec[i]);
    }
    return out;
  }
  throw new TypeError(`repelem: counts[${axisIndex}] must be a non-negative integer or array`);
}

/**
 * Repeat copies of array elements along each axis, matching MATLAB's `repelem`.
 *
 * - 1-D vector: `repelem(v, n)` repeats each element `n` times; `repelem(v, [n_0, ...])`
 *   repeats `v[i]` `n_i` times.
 * - 2-D matrix (or N-D array): `repelem(A, r, c, ...)` repeats along each axis using
 *   either a uniform scalar count or a per-index count vector.
 *
 * @param a - Scalar, 1-D vector, 2-D matrix, or N-D array/TypedArray/matrix/tensor.
 * @param counts - One repeat count (scalar or per-index array) per dimension.
 * @returns Nested array with repeated elements.
 * @throws TypeError if `a` is `null`/`undefined`, no counts are given, or counts have invalid types.
 * @throws RangeError if counts do not match dimensions, are negative/non-integer, or output exceeds allocation limits.
 */
export function repelem(
  a: ArrayCreationInput,
  ...counts: readonly (number | readonly number[])[]
): NestedValues<unknown> {
  if (a === null || a === undefined) {
    throw new TypeError('repelem: input must not be null or undefined');
  }
  if (counts.length === 0) {
    throw new TypeError('repelem: at least one repeat count is required');
  }

  const rawShape = inferRectangularShape('repelem', a);
  const plain = unwrapToPlain(a, false);

  let srcData: unknown = plain;
  let srcShape: number[] = rawShape.slice();

  if (rawShape.length === 0) {
    srcShape = new Array<number>(counts.length).fill(1);
    for (let d = 0; d < counts.length; d++) {
      srcData = [srcData];
    }
  } else if (rawShape.length === 1 && counts.length >= 2) {
    // MATLAB treats a 1-D row vector as 1 × L when given 2+ repeat counts.
    srcData = [plain];
    srcShape = [1, rawShape[0]];
    while (srcShape.length < counts.length) {
      srcShape.push(1);
    }
  }

  if (counts.length !== srcShape.length) {
    throw new RangeError(
      `repelem: expected ${srcShape.length} repeat argument(s) for ${srcShape.length}-D input, got ${counts.length}`
    );
  }

  const ndim = srcShape.length;
  const axisCounts: number[][] = new Array<number[]>(ndim);
  const outShape: number[] = new Array<number>(ndim);

  for (let d = 0; d < ndim; d++) {
    const expanded = expandRepeatAxis(d, srcShape[d], counts[d]);
    axisCounts[d] = expanded;
    let total = 0;
    for (let i = 0; i < expanded.length; i++) {
      total += expanded[i];
    }
    outShape[d] = total;
  }

  assertAllocSize('repelem', outShape);

  // Build index lookup tables mapping each output coordinate to its source index.
  const indexMaps: number[][] = new Array<number[]>(ndim);
  for (let d = 0; d < ndim; d++) {
    const map = new Array<number>(outShape[d]);
    let pos = 0;
    const expanded = axisCounts[d];
    for (let srcI = 0; srcI < expanded.length; srcI++) {
      const rep = expanded[srcI];
      for (let r = 0; r < rep; r++) {
        map[pos++] = srcI;
      }
    }
    indexMaps[d] = map;
  }

  const origNdim =
    rawShape.length === 0 ? ndim : rawShape.length === 1 && counts.length >= 2 ? 2 : ndim;
  const srcIdx = new Array<number>(origNdim);
  return buildFromCoords(outShape, (...coords) => {
    for (let d = 0; d < origNdim; d++) {
      srcIdx[d] = indexMaps[d][coords[d]];
    }
    return getNestedAt(srcData, srcIdx);
  });
}

/** Internal block representation carrying normalized plain data and its shape. */
interface BlockSlice {
  readonly data: unknown;
  readonly shape: number[];
}

/** Promote a block slice to at least `targetNdim` dimensions by prepending singleton axes. */
function promoteBlock(slice: BlockSlice, targetNdim: number): BlockSlice {
  let data = slice.data;
  const shape = slice.shape.slice();
  while (shape.length < targetNdim) {
    data = [data];
    shape.unshift(1);
  }
  return { data, shape };
}

/** Concatenate an array of equally ranked block slices along `axis`. */
function concatBlocksAlongAxis(slices: readonly BlockSlice[], axis: number): BlockSlice {
  const ndim = slices[0].shape.length;
  const outShape = slices[0].shape.slice();
  let axisSum = slices[0].shape[axis];

  for (let s = 1; s < slices.length; s++) {
    const sh = slices[s].shape;
    if (sh.length !== ndim) {
      throw new RangeError('block: all blocks must have compatible dimensions');
    }
    for (let d = 0; d < ndim; d++) {
      if (d === axis) {
        axisSum += sh[d];
      } else if (sh[d] !== outShape[d]) {
        throw new RangeError(
          `block: incompatible block shape along axis ${d} (${sh[d]} vs ${outShape[d]})`
        );
      }
    }
  }
  outShape[axis] = axisSum;
  assertAllocSize('block', outShape);

  const concatLevel = (items: readonly unknown[], depth: number): unknown[] => {
    if (depth === axis) {
      const merged: unknown[] = [];
      for (let s = 0; s < items.length; s++) {
        const cur = items[s];
        if (!Array.isArray(cur)) {
          throw new RangeError('block: internal axis mismatch during concatenation');
        }
        for (let j = 0; j < cur.length; j++) {
          merged.push(deepCopyPlain(cur[j]));
        }
      }
      return merged;
    }
    const len = outShape[depth];
    const out = new Array<unknown>(len);
    for (let i = 0; i < len; i++) {
      const subItems = new Array<unknown>(items.length);
      for (let s = 0; s < items.length; s++) {
        const cur = items[s];
        subItems[s] = Array.isArray(cur) ? cur[i] : cur;
      }
      out[i] = concatLevel(subItems, depth + 1);
    }
    return out;
  };

  const data = concatLevel(
    slices.map((s) => s.data),
    0
  );
  return { data, shape: outShape };
}

/** Check whether a nested input contains any explicit Matrix, Tensor, or TypedArray container. */
function hasExplicitContainer(value: unknown): boolean {
  if (isMatrixInput(value) || isTensorInput(value) || isNumericTypedArray(value)) return true;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      if (hasExplicitContainer(value[i])) return true;
    }
  }
  return false;
}

/** Convert a single block leaf (container or plain array/scalar) into a normalized {@link BlockSlice}. */
function toBlockSlice(value: unknown): BlockSlice {
  const shape = inferRectangularShape('block', value);
  const data = unwrapToPlain(value, true);
  return { data, shape };
}

/** Measure maximum plain-array nesting depth of `value`. */
function plainNestingDepth(value: unknown): number {
  if (!Array.isArray(value)) return 0;
  let maxChild = 0;
  for (let i = 0; i < value.length; i++) {
    const d = plainNestingDepth(value[i]);
    if (d > maxChild) maxChild = d;
  }
  return 1 + maxChild;
}

/** Recursive assembly for explicit-container trees (`Matrix`/`Tensor`/`TypedArray` leaves). */
function assembleContainerTree(node: unknown): {
  listDepth: number;
  maxLeafNdim: number;
  tree: unknown;
} {
  if (!Array.isArray(node)) {
    const slice = toBlockSlice(node);
    return { listDepth: 0, maxLeafNdim: slice.shape.length, tree: slice };
  }
  if (node.length === 0) {
    throw new RangeError('block: list cannot be empty');
  }
  const children = new Array<unknown>(node.length);
  let expectedDepth = -1;
  let maxLeafNdim = 0;
  for (let i = 0; i < node.length; i++) {
    const res = assembleContainerTree(node[i]);
    if (expectedDepth === -1) {
      expectedDepth = res.listDepth;
    } else if (res.listDepth !== expectedDepth) {
      throw new RangeError('block: list depths are mismatched');
    }
    if (res.maxLeafNdim > maxLeafNdim) maxLeafNdim = res.maxLeafNdim;
    children[i] = res.tree;
  }
  return { listDepth: expectedDepth + 1, maxLeafNdim, tree: children };
}

/** Type guard for an internal {@link BlockSlice}. */
function isBlockSlice(value: unknown): value is BlockSlice {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    'data' in value &&
    'shape' in value &&
    Array.isArray(value.shape)
  );
}

/** Recursively reduce a parsed container block tree along axes `resultNdim - listDepth + depth`. */
function reduceBlockTree(
  tree: unknown,
  depth: number,
  listDepth: number,
  resultNdim: number
): BlockSlice {
  if (isBlockSlice(tree)) {
    return promoteBlock(tree, resultNdim);
  }
  if (!Array.isArray(tree) || tree.length === 0) {
    throw new RangeError('block: list cannot be empty');
  }
  const reduced = tree.map((child) => reduceBlockTree(child, depth + 1, listDepth, resultNdim));
  const axis = resultNdim - listDepth + depth;
  return concatBlocksAlongAxis(reduced, axis);
}

/** Try interpreting a depth-3 plain JS array as `[A, B, ...]` (horizontal concat of 2-D matrices). */
function tryHorizontal2DBlocks(items: readonly unknown[]): BlockSlice | null {
  const slices: BlockSlice[] = [];
  let expectedRows = -1;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!Array.isArray(item) || item.length === 0) return null;
    let shape: number[];
    try {
      shape = inferPlainShape('block', item);
    } catch {
      return null;
    }
    if (shape.length !== 2) return null;
    if (expectedRows === -1) {
      expectedRows = shape[0];
    } else if (shape[0] !== expectedRows) {
      return null;
    }
    slices.push({ data: deepCopyPlain(item), shape });
  }
  return concatBlocksAlongAxis(slices, 1);
}

/** Try interpreting a depth-3 plain JS array as a 2-D grid of 1-D row pieces `[[v1, v2], [v3]]`. */
function tryGridOf1DBlocks(rows: readonly unknown[]): BlockSlice | null {
  const rowSlices: BlockSlice[] = [];
  for (let r = 0; r < rows.length; r++) {
    const blockRow = rows[r];
    if (!Array.isArray(blockRow) || blockRow.length === 0) return null;
    const pieces: BlockSlice[] = [];
    for (let c = 0; c < blockRow.length; c++) {
      const piece = blockRow[c];
      const depth = plainNestingDepth(piece);
      if (depth > 1) return null;
      const shape = Array.isArray(piece) ? [piece.length] : [];
      pieces.push(promoteBlock({ data: deepCopyPlain(piece), shape }, 2));
    }
    try {
      rowSlices.push(concatBlocksAlongAxis(pieces, 1));
    } catch {
      return null;
    }
  }
  try {
    return concatBlocksAlongAxis(rowSlices, 0);
  } catch {
    return null;
  }
}

/**
 * Assemble an array from nested lists of blocks, matching `numpy.block`.
 *
 * Supports:
 * - Horizontal concatenation of 2-D blocks: `block([A, B])`
 * - Vertical concatenation of 2-D blocks: `block([[A], [B]])`
 * - General 2-D block matrices: `block([[A, B], [C, D]])` or `block([[A, B], [C]])`
 * - Nested lists of `Matrix`, `Tensor`, `TypedArray`, plain arrays, and scalars
 *
 * @param arrays - Nested list of array blocks (or single block / scalar).
 * @returns Assembled nested array.
 * @throws TypeError if `arrays` is `null` or `undefined`.
 * @throws RangeError if any block list is empty, depths or block shapes are incompatible, or output exceeds allocation limits.
 */
export function block(arrays: unknown): unknown {
  if (arrays === null || arrays === undefined) {
    throw new TypeError('block: input must not be null or undefined');
  }
  if (isMatrixInput(arrays) || isTensorInput(arrays) || isNumericTypedArray(arrays)) {
    return unwrapToPlain(arrays, true);
  }
  if (!Array.isArray(arrays)) {
    return arrays;
  }
  if (arrays.length === 0) {
    throw new RangeError('block: list at arrays cannot be empty');
  }

  if (hasExplicitContainer(arrays)) {
    const { listDepth, maxLeafNdim, tree } = assembleContainerTree(arrays);
    const resultNdim = Math.max(listDepth, maxLeafNdim);
    return reduceBlockTree(tree, 0, listDepth, resultNdim).data;
  }

  const maxDepth = plainNestingDepth(arrays);

  if (maxDepth === 1) {
    assertAllocSize('block', [arrays.length]);
    return arrays.slice();
  }

  if (maxDepth === 2) {
    for (let i = 0; i < arrays.length; i++) {
      const elem = arrays[i];
      if (!Array.isArray(elem)) {
        throw new RangeError('block: list depths are mismatched');
      }
      if (elem.length === 0) {
        throw new RangeError(`block: list at arrays[${i}] cannot be empty`);
      }
    }
    const shape = inferPlainShape('block', arrays);
    assertAllocSize('block', shape);
    return deepCopyPlain(arrays);
  }

  if (maxDepth === 3) {
    const horiz = tryHorizontal2DBlocks(arrays);
    if (horiz !== null) return horiz.data;
    const grid = tryGridOf1DBlocks(arrays);
    if (grid !== null) return grid.data;
    throw new RangeError('block: incompatible block shapes for concatenation');
  }

  // maxDepth >= 4: outer 2 levels form a 2-D grid of (maxDepth - 2)-D blocks.
  const targetNdim = maxDepth - 2;
  const rowSlices: BlockSlice[] = [];
  for (let r = 0; r < arrays.length; r++) {
    const blockRow = arrays[r];
    if (!Array.isArray(blockRow) || blockRow.length === 0) {
      throw new RangeError(`block: block row ${r} must be a non-empty array of blocks`);
    }
    const colSlices: BlockSlice[] = [];
    for (let c = 0; c < blockRow.length; c++) {
      const slice = toBlockSlice(blockRow[c]);
      colSlices.push(promoteBlock(slice, targetNdim));
    }
    rowSlices.push(concatBlocksAlongAxis(colSlices, targetNdim - 1));
  }
  return concatBlocksAlongAxis(rowSlices, targetNdim - 2).data;
}
