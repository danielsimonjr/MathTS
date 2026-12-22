/**
 * Shared elementwise dispatch and container helpers for arithmetic ufuncs.
 *
 * Reuses the broadcast, matrix-storage, and Float64Array primitives from
 * `arith-dispatch/arithmetic-helpers.ts` and `@danielsimonjr/mathts-matrix/internal`.
 *
 * @packageDocumentation
 */

import {
  type f64,
  type ScalarOp,
  elementwiseNumber,
  elementwiseMatrixNumber,
  f64Binary,
  scalarCollectionSignatures,
} from '../arith-dispatch/arithmetic-helpers.js';
import { arraySize, broadcastTo } from '@danielsimonjr/mathts-core/internal';
import { collectionSize, denseOfSize } from '@danielsimonjr/mathts-matrix/internal';
import {
  DenseMatrix,
  SparseMatrix,
  isDenseMatrix,
  isSparseMatrix,
} from '@danielsimonjr/mathts-matrix';

/** Structural shape of any matrix object (native Dense/Sparse or boxed factory matrix). */
export interface UfuncMatrixLike {
  toArray(): unknown;
}

/**
 * Type guard for matrix objects (`DenseMatrix`, `SparseMatrix`, or boxed factory matrices).
 *
 * @param x - Value to test.
 * @returns `true` if `x` exposes `toArray()`.
 */
export function isUfuncMatrixLike(x: unknown): x is UfuncMatrixLike {
  return (
    x !== null &&
    typeof x === 'object' &&
    typeof (x as { toArray?: unknown }).toArray === 'function'
  );
}

/**
 * Apply a binary number kernel to a `Float64Array` and a right-hand scalar.
 *
 * @param a - Left `Float64Array`.
 * @param b - Right scalar.
 * @param f - Scalar binary kernel.
 * @returns New `Float64Array` of the same length.
 */
export function f64BinaryRight(a: Float64Array, b: f64, f: (x: f64, y: f64) => f64): Float64Array {
  const out = new Float64Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = f(a[i], b);
  return out;
}

/**
 * Apply a binary number kernel to a left-hand scalar and a `Float64Array`.
 *
 * @param a - Left scalar.
 * @param b - Right `Float64Array`.
 * @param f - Scalar binary kernel.
 * @returns New `Float64Array` of the same length.
 */
export function f64BinaryLeft(a: f64, b: Float64Array, f: (x: f64, y: f64) => f64): Float64Array {
  const out = new Float64Array(b.length);
  for (let i = 0; i < b.length; i++) out[i] = f(a, b[i]);
  return out;
}

/**
 * Typed signature map returned by {@link buildBinaryCollectionRows} so `mathTyped`
 * preserves `Float64Array` overloads and `unknown` collection fallbacks in `.d.ts`.
 */
export interface BinaryCollectionRows {
  'Float64Array, Float64Array': (a: Float64Array, b: Float64Array) => Float64Array;
  'Float64Array, number': (a: Float64Array, b: f64) => Float64Array;
  'number, Float64Array': (a: f64, b: Float64Array) => Float64Array;
  'Array, Array': (a: unknown, b: unknown) => unknown;
  'DenseMatrix, DenseMatrix': (a: unknown, b: unknown) => unknown;
  'SparseMatrix, SparseMatrix': (a: unknown, b: unknown) => unknown;
  'DenseMatrix, SparseMatrix': (a: unknown, b: unknown) => unknown;
  'SparseMatrix, DenseMatrix': (a: unknown, b: unknown) => unknown;
  'Array, DenseMatrix': (a: unknown, b: unknown) => unknown;
  'DenseMatrix, Array': (a: unknown, b: unknown) => unknown;
  'Array, SparseMatrix': (a: unknown, b: unknown) => unknown;
  'SparseMatrix, Array': (a: unknown, b: unknown) => unknown;
  [sig: string]: (...args: never[]) => unknown;
}

/**
 * Build elementwise collection and `Float64Array` signature rows for a binary `mathTyped` ufunc.
 *
 * @param holder - Deferred holder populated with the created `TypedFunction` immediately after `mathTyped(...)`.
 * @param numberFn - Fast binary `number` kernel for `Float64Array` paths.
 * @param scalars - Scalar type names that combine with `Array` / `DenseMatrix` / `SparseMatrix`.
 * @returns Signature dictionary ready to spread into `mathTyped(...)`.
 */
export function buildBinaryCollectionRows(
  holder: { fn?: ScalarOp },
  numberFn: (a: f64, b: f64) => f64,
  scalars: readonly string[]
): BinaryCollectionRows {
  const leaf: ScalarOp = (x, y) => holder.fn!(x, y);
  const kernels = {
    array: (a: unknown, b: unknown): unknown => elementwiseNumber(holder.fn!, leaf, a, b),
    matrix: (a: unknown, b: unknown): unknown =>
      elementwiseMatrixNumber(holder.fn!, leaf, a, b, false),
  };
  const rows: BinaryCollectionRows = {
    'Float64Array, Float64Array': (a: Float64Array, b: Float64Array): Float64Array =>
      f64Binary(a, b, numberFn),
    'Float64Array, number': (a: Float64Array, b: f64): Float64Array =>
      f64BinaryRight(a, b, numberFn),
    'number, Float64Array': (a: f64, b: Float64Array): Float64Array =>
      f64BinaryLeft(a, b, numberFn),
    'Array, Array': kernels.array,
    'DenseMatrix, DenseMatrix': kernels.matrix,
    'SparseMatrix, SparseMatrix': kernels.matrix,
    'DenseMatrix, SparseMatrix': kernels.matrix,
    'SparseMatrix, DenseMatrix': kernels.matrix,
    'Array, DenseMatrix': kernels.matrix,
    'DenseMatrix, Array': kernels.matrix,
    'Array, SparseMatrix': kernels.matrix,
    'SparseMatrix, Array': kernels.matrix,
  };
  const scalarRows = scalarCollectionSignatures(
    { scalarFirst: kernels, collectionFirst: kernels },
    scalars
  );
  for (const [sig, fn] of Object.entries(scalarRows)) {
    rows[sig] = fn as (...args: never[]) => unknown;
  }
  return rows;
}

/**
 * Recursively map a unary transform over a nested JS array, returning a fresh array of equal shape.
 *
 * @param arr - Nested array.
 * @param fn - Leaf transform.
 * @returns Transformed nested array.
 */
export function deepMapArray(arr: readonly unknown[], fn: (x: unknown) => unknown): unknown[] {
  return arr.map((item) => (Array.isArray(item) ? deepMapArray(item, fn) : fn(item)));
}

/**
 * Wrap a nested output array back into a matrix matching `template`'s matrix family and size.
 *
 * @param template - Original matrix operand.
 * @param nested - Nested output array.
 * @returns The native class of `template` (`DenseMatrix` or `SparseMatrix`) when it is a
 *   two-dimensional native matrix and the entries are numbers, else a boxed `BridgeDenseMatrix`
 *   of matching size.
 */
export function wrapMatrixResult(template: UfuncMatrixLike, nested: unknown[]): unknown {
  const size = collectionSize(template);
  const sparse = isSparseMatrix(template);
  if (
    (sparse || isDenseMatrix(template)) &&
    size.length === 2 &&
    nested.every((row) => Array.isArray(row) && row.every((v) => typeof v === 'number'))
  ) {
    const dense =
      size[0] === 0 || size[1] === 0
        ? DenseMatrix.zeros(size[0], size[1])
        : DenseMatrix.fromArray(nested as number[][]);
    return sparse ? SparseMatrix.fromDense(dense) : dense;
  }
  return denseOfSize(nested, size);
}

/**
 * Map a unary leaf function over a `Matrix` (`DenseMatrix`, `SparseMatrix`, or boxed matrix).
 *
 * @param m - Matrix operand.
 * @param fn - Leaf transform.
 * @returns Matrix with transformed entries.
 */
export function mapMatrixLeaves(m: UfuncMatrixLike, fn: (x: unknown) => unknown): unknown {
  const raw = m.toArray() as unknown[];
  const mapped = deepMapArray(raw, fn);
  return wrapMatrixResult(m, mapped);
}

/**
 * Split a pair-returning unary function over a nested array into `[firstArray, secondArray]`.
 *
 * @param arr - Nested input array.
 * @param fn - Scalar pair transform.
 * @returns Tuple of two nested arrays with the same shape as `arr`.
 */
export function deepMapUnaryPair(
  arr: readonly unknown[],
  fn: (x: unknown) => [unknown, unknown]
): [unknown[], unknown[]] {
  const first: unknown[] = new Array(arr.length);
  const second: unknown[] = new Array(arr.length);
  for (let i = 0; i < arr.length; i++) {
    const item = arr[i];
    if (Array.isArray(item)) {
      const [a, b] = deepMapUnaryPair(item, fn);
      first[i] = a;
      second[i] = b;
    } else {
      const [a, b] = fn(item);
      first[i] = a;
      second[i] = b;
    }
  }
  return [first, second];
}

/**
 * Compute the NumPy-style broadcast shape of two dimension arrays.
 *
 * @param sizeA - First shape.
 * @param sizeB - Second shape.
 * @returns Broadcast shape.
 * @throws RangeError when any right-aligned axis pair cannot broadcast.
 */
export function computeBroadcastShape(
  sizeA: readonly number[],
  sizeB: readonly number[]
): number[] {
  const rank = Math.max(sizeA.length, sizeB.length);
  const out = new Array<number>(rank);
  for (let k = 1; k <= rank; k++) {
    const da = sizeA[sizeA.length - k] ?? 1;
    const db = sizeB[sizeB.length - k] ?? 1;
    if (da !== db && !((da === 1 && db >= 1) || (db === 1 && da >= 1))) {
      throw new RangeError(`Dimension mismatch (${da} != ${db}) in element-wise operation`);
    }
    out[rank - k] = Math.max(da, db);
  }
  return out;
}

/**
 * Apply a pair-returning binary operation over two operands (arrays, matrices, or scalars)
 * with full NumPy-style broadcasting.
 *
 * @param a - Left operand.
 * @param b - Right operand.
 * @param fn - Scalar binary pair transform.
 * @returns Tuple `[first, second]` matching the broadcast shape and matrix container kind.
 */
export function broadcastBinaryPair(
  a: unknown,
  b: unknown,
  fn: (x: unknown, y: unknown) => [unknown, unknown]
): [unknown, unknown] {
  const aMatrix = isUfuncMatrixLike(a);
  const bMatrix = isUfuncMatrixLike(b);
  const aCol = aMatrix || Array.isArray(a);
  const bCol = bMatrix || Array.isArray(b);
  const na = aMatrix ? (a.toArray() as unknown[]) : a;
  const nb = bMatrix ? (b.toArray() as unknown[]) : b;

  let left = na;
  let right = nb;
  if (Array.isArray(na) && Array.isArray(nb)) {
    const common = computeBroadcastShape(arraySize(na), arraySize(nb));
    left = broadcastTo(na, common) as unknown[];
    right = broadcastTo(nb, common) as unknown[];
  }

  const walk = (x: unknown, y: unknown): [unknown, unknown] => {
    const xArr = Array.isArray(x);
    const yArr = Array.isArray(y);
    if (xArr && yArr) {
      const f = new Array<unknown>(x.length);
      const s = new Array<unknown>(x.length);
      for (let i = 0; i < x.length; i++) {
        const [fi, si] = walk(x[i], y[i]);
        f[i] = fi;
        s[i] = si;
      }
      return [f, s];
    }
    if (xArr) {
      const f = new Array<unknown>(x.length);
      const s = new Array<unknown>(x.length);
      for (let i = 0; i < x.length; i++) {
        const [fi, si] = walk(x[i], y);
        f[i] = fi;
        s[i] = si;
      }
      return [f, s];
    }
    if (yArr) {
      const f = new Array<unknown>(y.length);
      const s = new Array<unknown>(y.length);
      for (let i = 0; i < y.length; i++) {
        const [fi, si] = walk(x, y[i]);
        f[i] = fi;
        s[i] = si;
      }
      return [f, s];
    }
    return fn(x, y);
  };

  const [first, second] = walk(left, right);
  if (aMatrix || bMatrix) {
    const size =
      aCol && bCol
        ? computeBroadcastShape(collectionSize(a), collectionSize(b))
        : collectionSize(aMatrix ? a : b);
    const sparse = isSparseMatrix(a) || isSparseMatrix(b);
    const wrap = (nested: unknown[]): unknown => {
      if (
        (sparse || isDenseMatrix(a) || isDenseMatrix(b)) &&
        size.length === 2 &&
        nested.every((row) => Array.isArray(row) && row.every((v) => typeof v === 'number'))
      ) {
        const dense =
          size[0] === 0 || size[1] === 0
            ? DenseMatrix.zeros(size[0], size[1])
            : DenseMatrix.fromArray(nested as number[][]);
        return sparse ? SparseMatrix.fromDense(dense) : dense;
      }
      return denseOfSize(nested, size);
    };
    return [wrap(first as unknown[]), wrap(second as unknown[])];
  }
  return [first, second];
}

/**
 * Extract a 1-D `number[]` from a JS array, typed array, or 1-D matrix.
 *
 * @param input - Vector-like input.
 * @param fnName - Calling function name for error messages.
 * @returns Plain `number[]`.
 * @throws TypeError when `input` is not a 1-D sequence of numbers.
 */
export function toNumberVector(input: unknown, fnName: string): number[] {
  if (input instanceof Float64Array || input instanceof Float32Array) {
    return Array.from(input);
  }
  const raw = isUfuncMatrixLike(input) ? input.toArray() : input;
  if (!Array.isArray(raw)) {
    throw new TypeError(`${fnName}: expected a 1-D array or Matrix of numbers`);
  }
  const out = new Array<number>(raw.length);
  for (let i = 0; i < raw.length; i++) {
    const v = raw[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fnName}: expected finite or numeric elements`);
    }
    out[i] = v;
  }
  return out;
}
