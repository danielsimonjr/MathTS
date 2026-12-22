/**
 * Tensor-Compatible N-D Buffer Bridge & Batch Broadcasting Helpers (#1703)
 *
 * Allows batched/page operations owned by `@danielsimonjr/mathts-matrix` to operate
 * seamlessly on nested arrays, `DenseMatrix`, and `@danielsimonjr/mathts-tensor`
 * `Tensor` objects without creating a circular dependency (`tensor -> matrix`).
 *
 * When `@danielsimonjr/mathts-tensor` loads, it registers its `Tensor` constructor via
 * {@link registerPageTensorBoxer}, so calling any `page*` or `*Batched` operation on a
 * `Tensor` automatically returns a `Tensor` instance while nested-array callers receive
 * nested arrays.
 *
 * @packageDocumentation
 */

import { isComplex, Complex } from '@danielsimonjr/mathts-core';
import { DenseMatrix, isDenseMatrix } from '../../types/DenseMatrix.js';

/** Minimal duck-typed interface satisfied by `@danielsimonjr/mathts-tensor`'s `Tensor`. */
export interface TensorBoxLike {
  /** Tensor dimensions. */
  readonly shape: readonly number[];
  /** Row-major float64 view (or complex storage via `toArray()`). */
  readonly data: Float64Array;
  /** Optional dtype discriminator (present on `Tensor`). */
  readonly dtype?: string;
  /** Optional conversion to nested array (used for complex dtypes). */
  toArray?: () => unknown;
}

/** Input accepted by page-wise and batched linear algebra functions. */
export type PageArrayInput = TensorBoxLike | DenseMatrix | readonly unknown[];

/** Ordering of page matrix axes relative to batch axes. */
export type PageAxisOrder = 'last' | 'first';

/** Options shared by MATLAB `page*` functions. */
export interface PageOrderOptions {
  /**
   * Which two axes form each 2-D matrix page:
   * - `'last'` (default, NumPy / `Tensor.matmul` convention): shape `(..., m, n)`.
   * - `'first'` (MATLAB column-major page convention): shape `(m, n, ...)`.
   */
  pageOrder?: PageAxisOrder;
}

/** Constructor callback registered by `@danielsimonjr/mathts-tensor` to wrap outputs as `Tensor`. */
export interface PageTensorBoxer {
  /** Create a real `float64` Tensor from `(shape, data)`. */
  createReal: (shape: readonly number[], data: Float64Array) => TensorBoxLike;
  /** Create a `complex128` Tensor from `(shape, re, im)` when available. */
  createComplex?: (shape: readonly number[], re: Float64Array, im: Float64Array) => TensorBoxLike;
}

let registeredBoxer: PageTensorBoxer | null = null;

/**
 * Register the `@danielsimonjr/mathts-tensor` boxer so `page*` and `*Batched` operations
 * return `Tensor` instances when given `Tensor` inputs.
 * @internal
 */
export function registerPageTensorBoxer(boxer: PageTensorBoxer): void {
  registeredBoxer = boxer;
}

/** True when `x` is a duck-typed `Tensor` object (not a `DenseMatrix` or plain `Array`). */
export function isTensorBoxLike(x: unknown): x is TensorBoxLike {
  if (typeof x !== 'object' || x === null || Array.isArray(x) || isDenseMatrix(x)) return false;
  if (!('shape' in x) || !Array.isArray((x as { shape?: unknown }).shape)) return false;
  return 'toArray' in x || 'data' in x;
}

/** Internal representation of a real N-D array in row-major `Float64Array` storage. */
export interface PageNdRealBuffer {
  /** Dimensions of the N-D array. */
  shape: number[];
  /** Contiguous row-major float64 elements. */
  data: Float64Array;
  /** Original input kind so outputs can be re-wrapped cleanly. */
  kind: 'tensor' | 'dense' | 'array';
}

/** Internal representation of a possibly complex N-D array in split `(re, im)` row-major storage. */
export interface PageNdComplexBuffer {
  /** Dimensions of the N-D array. */
  shape: number[];
  /** Real parts. */
  re: Float64Array;
  /** Imaginary parts. */
  im: Float64Array;
  /** True when any entry had nonzero imaginary part or input was complex. */
  isComplex: boolean;
  /** Original input kind. */
  kind: 'tensor' | 'dense' | 'array';
}

/** Product of dimension lengths (`[]` -> `1`). */
export function pageShapeSize(shape: readonly number[]): number {
  let prod = 1;
  for (let i = 0; i < shape.length; i++) prod *= shape[i];
  return prod;
}

/** Compute row-major strides for a shape. */
export function pageRowMajorStrides(shape: readonly number[]): number[] {
  const n = shape.length;
  const strides = new Array<number>(n).fill(1);
  for (let i = n - 2; i >= 0; i--) {
    strides[i] = strides[i + 1] * shape[i + 1];
  }
  return strides;
}

/** Read a real N-D input (`Tensor`, `DenseMatrix`, or nested array) into a flat `PageNdRealBuffer`. */
export function readNdReal(fnName: string, input: unknown): PageNdRealBuffer {
  if (isTensorBoxLike(input)) {
    const shape = [...input.shape];
    const data = new Float64Array(input.data);
    return { shape, data, kind: 'tensor' };
  }
  if (isDenseMatrix(input)) {
    return {
      shape: [input.rows, input.cols],
      data: input.toFloat64Array(),
      kind: 'dense',
    };
  }
  if (input instanceof Float64Array) {
    return { shape: [input.length], data: new Float64Array(input), kind: 'array' };
  }
  if (typeof input === 'number') {
    return { shape: [], data: Float64Array.of(input), kind: 'array' };
  }
  if (!Array.isArray(input)) {
    throw new TypeError(`${fnName}: expected a nested array, DenseMatrix, or Tensor`);
  }
  const shape: number[] = [];
  let cur: unknown = input;
  while (Array.isArray(cur)) {
    shape.push(cur.length);
    cur = cur[0];
  }
  const total = pageShapeSize(shape);
  const data = new Float64Array(total);
  let idx = 0;
  const walk = (node: unknown, depth: number): void => {
    if (depth === shape.length) {
      if (typeof node !== 'number') {
        throw new TypeError(`${fnName}: expected numeric entries`);
      }
      data[idx++] = node;
      return;
    }
    if (!Array.isArray(node) || node.length !== shape[depth]) {
      throw new TypeError(`${fnName}: ragged nested array is not supported`);
    }
    for (let i = 0; i < node.length; i++) walk(node[i], depth + 1);
  };
  walk(input, 0);
  return { shape, data, kind: 'array' };
}

/** Read a real or complex N-D input into split `(re, im)` buffers. */
export function readNdComplex(fnName: string, input: unknown): PageNdComplexBuffer {
  if (isTensorBoxLike(input)) {
    const isCplxDtype = input.dtype === 'complex64' || input.dtype === 'complex128';
    if (!isCplxDtype) {
      const real = readNdReal(fnName, input);
      return {
        shape: real.shape,
        re: real.data,
        im: new Float64Array(real.data.length),
        isComplex: false,
        kind: 'tensor',
      };
    }
    const nested = input.toArray ? input.toArray() : [];
    const parsed = readNdComplex(fnName, nested);
    return { ...parsed, shape: [...input.shape], isComplex: true, kind: 'tensor' };
  }
  if (isDenseMatrix(input)) {
    const real = input.toFloat64Array();
    return {
      shape: [input.rows, input.cols],
      re: real,
      im: new Float64Array(real.length),
      isComplex: false,
      kind: 'dense',
    };
  }
  if (!Array.isArray(input)) {
    throw new TypeError(`${fnName}: expected a nested array, DenseMatrix, or Tensor`);
  }
  const shape: number[] = [];
  let cur: unknown = input;
  while (Array.isArray(cur)) {
    shape.push(cur.length);
    cur = cur[0];
  }
  const total = pageShapeSize(shape);
  const re = new Float64Array(total);
  const im = new Float64Array(total);
  let hasComplex = false;
  let idx = 0;
  const walk = (node: unknown, depth: number): void => {
    if (depth === shape.length) {
      if (typeof node === 'number') {
        re[idx] = node;
        im[idx] = 0;
        idx++;
        return;
      }
      if (isComplex(node)) {
        re[idx] = node.re;
        im[idx] = node.im;
        hasComplex = true;
        idx++;
        return;
      }
      if (
        typeof node === 'object' &&
        node !== null &&
        're' in node &&
        'im' in node &&
        typeof (node as { re: unknown }).re === 'number' &&
        typeof (node as { im: unknown }).im === 'number'
      ) {
        re[idx] = (node as { re: number }).re;
        im[idx] = (node as { im: number }).im;
        hasComplex = true;
        idx++;
        return;
      }
      throw new TypeError(`${fnName}: expected real or complex numeric entries`);
    }
    if (!Array.isArray(node) || node.length !== shape[depth]) {
      throw new TypeError(`${fnName}: ragged nested array is not supported`);
    }
    for (let i = 0; i < node.length; i++) walk(node[i], depth + 1);
  };
  walk(input, 0);
  return { shape, re, im, isComplex: hasComplex, kind: 'array' };
}

/** Build a nested JS array from flat data and N-D shape. */
export function flatToNested<T>(shape: readonly number[], data: ArrayLike<T>): unknown {
  if (shape.length === 0) return data[0];
  let idx = 0;
  const build = (depth: number): unknown => {
    const len = shape[depth];
    const out = new Array<unknown>(len);
    if (depth === shape.length - 1) {
      for (let i = 0; i < len; i++) out[i] = data[idx++];
      return out;
    }
    for (let i = 0; i < len; i++) out[i] = build(depth + 1);
    return out;
  };
  return build(0);
}

/** Wrap a flat real output buffer to match the caller's input container (`Tensor`, `DenseMatrix`, or nested array). */
export function wrapNdReal(
  shape: readonly number[],
  data: Float64Array,
  kind: 'tensor' | 'dense' | 'array'
): unknown {
  if (kind === 'tensor' && registeredBoxer !== null) {
    return registeredBoxer.createReal(shape, data);
  }
  if (kind === 'dense' && shape.length === 2) {
    return new DenseMatrix(shape[0], shape[1], data);
  }
  return flatToNested(shape, data);
}

/** Wrap a split complex output buffer to match the caller's container. */
export function wrapNdComplex(
  shape: readonly number[],
  re: Float64Array,
  im: Float64Array,
  wasComplex: boolean,
  kind: 'tensor' | 'dense' | 'array'
): unknown {
  if (!wasComplex) {
    return wrapNdReal(shape, re, kind);
  }
  if (kind === 'tensor' && registeredBoxer?.createComplex) {
    return registeredBoxer.createComplex(shape, re, im);
  }
  const boxed = new Array<Complex>(re.length);
  for (let i = 0; i < re.length; i++) boxed[i] = new Complex(re[i], im[i]);
  return flatToNested(shape, boxed);
}

/**
 * Permute an N-D flat buffer by axis permutation `perm` (`outShape[i] = shape[perm[i]]`).
 * Used to convert MATLAB `pageOrder: 'first'` `(m, n, b0, b1, ...)` <-> `(b0, b1, ..., m, n)`.
 */
export function permutePageFlat(
  shape: readonly number[],
  data: Float64Array,
  perm: readonly number[]
): { shape: number[]; data: Float64Array } {
  const rank = shape.length;
  const outShape = perm.map((p) => shape[p]);
  const total = data.length;
  const out = new Float64Array(total);
  if (total === 0) return { shape: outShape, data: out };

  const inStrides = pageRowMajorStrides(shape);
  const outStrides = pageRowMajorStrides(outShape);
  const coords = new Array<number>(rank).fill(0);

  for (let flat = 0; flat < total; flat++) {
    let rem = flat;
    let inIdx = 0;
    for (let d = 0; d < rank; d++) {
      const c = Math.floor(rem / outStrides[d]);
      rem %= outStrides[d];
      coords[d] = c;
      inIdx += c * inStrides[perm[d]];
    }
    out[flat] = data[inIdx];
  }
  return { shape: outShape, data: out };
}

/** Move leading `(m, n)` page axes to the end when `pageOrder === 'first'`. */
export function normalizeToLastPage(
  shape: readonly number[],
  data: Float64Array,
  pageOrder: PageAxisOrder
): { shape: number[]; data: Float64Array } {
  if (pageOrder === 'last' || shape.length <= 2) {
    return { shape: [...shape], data };
  }
  // [m, n, b0, b1, ...] -> [b0, b1, ..., m, n]
  const perm: number[] = [];
  for (let i = 2; i < shape.length; i++) perm.push(i);
  perm.push(0, 1);
  return permutePageFlat(shape, data, perm);
}

/** Restore `(b0, b1, ..., m, n)` back to `(m, n, b0, b1, ...)` when `pageOrder === 'first'`. */
export function restoreFromLastPage(
  shape: readonly number[],
  data: Float64Array,
  pageOrder: PageAxisOrder,
  pageRank = 2
): { shape: number[]; data: Float64Array } {
  if (pageOrder === 'last' || shape.length <= pageRank) {
    return { shape: [...shape], data };
  }
  const batchRank = shape.length - pageRank;
  const perm: number[] = [];
  for (let i = 0; i < pageRank; i++) perm.push(batchRank + i);
  for (let i = 0; i < batchRank; i++) perm.push(i);
  return permutePageFlat(shape, data, perm);
}

/**
 * Broadcast two NumPy batch shapes right-aligned and return the broadcast shape and
 * per-axis slab strides for `a` and `b`.
 */
export function broadcastBatch(
  fnName: string,
  batchA: readonly number[],
  batchB: readonly number[]
): { batchShape: number[]; stridesA: number[]; stridesB: number[] } {
  const rank = Math.max(batchA.length, batchB.length);
  const batchShape = new Array<number>(rank);
  for (let i = 0; i < rank; i++) {
    const da = i < rank - batchA.length ? 1 : batchA[i - (rank - batchA.length)];
    const db = i < rank - batchB.length ? 1 : batchB[i - (rank - batchB.length)];
    if (da !== db && da !== 1 && db !== 1) {
      throw new RangeError(
        `${fnName}: incompatible batch shapes [${batchA.join(', ')}] and [${batchB.join(', ')}]`
      );
    }
    batchShape[i] = Math.max(da, db);
  }
  const slabStrides = (own: readonly number[]): number[] => {
    const rm = pageRowMajorStrides(own);
    const out = new Array<number>(rank).fill(0);
    for (let i = 0; i < rank; i++) {
      const idx = i - (rank - own.length);
      if (idx >= 0 && own[idx] !== 1) out[i] = rm[idx];
    }
    return out;
  };
  return { batchShape, stridesA: slabStrides(batchA), stridesB: slabStrides(batchB) };
}

/** Extract page `p` (`m × n`) as a nested `number[][]` from a flat row-major `(..., m, n)` buffer. */
export function extractPage2D(
  data: Float64Array,
  pageIndex: number,
  m: number,
  n: number
): number[][] {
  const base = pageIndex * m * n;
  const out: number[][] = new Array(m);
  for (let i = 0; i < m; i++) {
    const row = new Array<number>(n);
    const rBase = base + i * n;
    for (let j = 0; j < n; j++) row[j] = data[rBase + j];
    out[i] = row;
  }
  return out;
}

/** Write a 2-D `number[][]` page into flat row-major `(..., m, n)` buffer at `pageIndex`. */
export function writePage2D(
  out: Float64Array,
  pageIndex: number,
  mat: readonly (readonly number[])[],
  m: number,
  n: number
): void {
  const base = pageIndex * m * n;
  for (let i = 0; i < m; i++) {
    const rBase = base + i * n;
    const row = mat[i];
    for (let j = 0; j < n; j++) out[rBase + j] = row[j];
  }
}
