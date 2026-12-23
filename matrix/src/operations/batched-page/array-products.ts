/**
 * Matrix, vector and tensor products and solvers over stacks (#1704): NumPy `matvec`, `vecmat`,
 * `vecdot`, `multi_dot`, `tensorinv`, `tensorsolve` and `linalg.diagonal`; MATLAB `pagepinv` and
 * `pagelsqminnorm`.
 *
 * @packageDocumentation
 */

import { NumericError } from '@danielsimonjr/mathts-core';
import { axisData, nestAxisData } from '../../bridge/axis-reduction.js';
import { gaussJordanSolve } from '../common.js';
import { assertMatrixTolerance } from '../special-matrices/matrix-input.js';
import { accurateSvd } from '../svd/svd-accurate.js';
import {
  broadcastBatch,
  extractPage2D,
  normalizeToLastPage,
  pageRowMajorStrides,
  pageShapeSize,
  readNdComplex,
  readNdReal,
  restoreFromLastPage,
  wrapNdComplex,
  wrapNdReal,
  writePage2D,
  type PageArrayInput,
  type PageNdComplexBuffer,
  type PageOrderOptions,
} from './tensor-bridge.js';

/** Read a real or complex array of any rank; a typed array counts as a vector. */
function readArray(fn: string, input: unknown): PageNdComplexBuffer {
  if (input instanceof Float64Array || typeof input === 'number') {
    const real = readNdReal(fn, input);
    return {
      shape: real.shape,
      re: real.data,
      im: new Float64Array(real.data.length),
      isComplex: false,
      kind: 'array',
    };
  }
  return readNdComplex(fn, input);
}

function resultKind(a: PageNdComplexBuffer, b: PageNdComplexBuffer): 'tensor' | 'array' {
  return a.kind === 'tensor' || b.kind === 'tensor' ? 'tensor' : 'array';
}

/**
 * Sum `x[...] · y[...]` over a shared axis for each pair of slabs of the broadcast batch shapes.
 *
 * Slab `x` has `rows` rows of `size` entries, slab `y` has `cols` columns of `size` entries.
 * `x(i, k)` and `y(k, j)` give the offsets inside a slab.
 */
function batchedProduct(
  fn: string,
  x: PageNdComplexBuffer,
  y: PageNdComplexBuffer,
  core: { x: number; y: number },
  size: { rows: number; inner: number; cols: number },
  xAt: (i: number, k: number) => number,
  yAt: (k: number, j: number) => number,
  conjugate: boolean
): { batch: number[]; re: Float64Array; im: Float64Array } {
  const batchX = x.shape.slice(0, x.shape.length - core.x);
  const batchY = y.shape.slice(0, y.shape.length - core.y);
  const { batchShape, stridesA, stridesB } = broadcastBatch(fn, batchX, batchY);
  const strides = pageRowMajorStrides(batchShape);
  const pages = pageShapeSize(batchShape);
  const { rows, inner, cols } = size;
  const re = new Float64Array(pages * rows * cols);
  const im = new Float64Array(pages * rows * cols);
  const slabX = pageShapeSize(x.shape.slice(x.shape.length - core.x));
  const slabY = pageShapeSize(y.shape.slice(y.shape.length - core.y));
  const sign = conjugate ? -1 : 1;
  for (let p = 0; p < pages; p++) {
    let rest = p;
    let px = 0;
    let py = 0;
    for (let d = 0; d < batchShape.length; d++) {
      const c = Math.floor(rest / strides[d]);
      rest %= strides[d];
      px += c * stridesA[d];
      py += c * stridesB[d];
    }
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        let sr = 0;
        let si = 0;
        for (let k = 0; k < inner; k++) {
          const a = px * slabX + xAt(i, k);
          const b = py * slabY + yAt(k, j);
          const ai = sign * x.im[a];
          sr += x.re[a] * y.re[b] - ai * y.im[b];
          si += x.re[a] * y.im[b] + ai * y.re[b];
        }
        re[(p * rows + i) * cols + j] = sr;
        im[(p * rows + i) * cols + j] = si;
      }
    }
  }
  return { batch: batchShape, re, im };
}

/**
 * Matrix-vector product.
 *
 * `matvec(A, x)` is NumPy `matvec`: `A` has the shape `(..., m, n)`, `x` has the shape `(..., n)`,
 * and the batch axes broadcast. The result has the shape `(..., m)`.
 *
 * `matvec(matrix, rows, cols, vector)` is the flat form for a row-major `Float64Array`.
 *
 * @param matrix - The matrix, or a stack of matrices.
 * @param rows - Number of rows (flat form), or the vector or stack of vectors.
 * @param cols - Number of columns (flat form).
 * @param vector - The vector (flat form).
 * @returns The product: nested arrays, a `Tensor` for a `Tensor`, or a `Float64Array` for the flat form.
 * @throws Error when the flat lengths do not match the shape.
 * @throws RangeError when the shapes do not fit.
 * @example
 * matvec([[1, 2], [3, 4]], [1, 1]) // [3, 7]
 */
export function matvec(
  matrix: Float64Array,
  rows: number,
  cols: number,
  vector: Float64Array
): Float64Array;
export function matvec(
  matrix: readonly (readonly number[])[],
  vector: readonly number[] | Float64Array
): number[];
export function matvec(matrix: PageArrayInput, vector: PageArrayInput | Float64Array): unknown;
export function matvec(
  matrix: Float64Array | PageArrayInput,
  rows: number | PageArrayInput | Float64Array,
  cols?: number,
  vector?: Float64Array
): unknown {
  if (typeof rows === 'number') {
    return flatMatvec(matrix as Float64Array, rows, cols as number, vector as Float64Array);
  }
  const A = readArray('matvec', matrix);
  const x = readArray('matvec', rows);
  if (A.shape.length < 2 || x.shape.length < 1) {
    throw new RangeError('matvec: the matrix needs 2 or more axes, and the vector 1 or more');
  }
  const [m, n] = A.shape.slice(-2);
  if (x.shape[x.shape.length - 1] !== n) {
    throw new RangeError(
      `matvec: the matrix has ${n} columns, and the vector has ${x.shape[x.shape.length - 1]} entries`
    );
  }
  const { batch, re, im } = batchedProduct(
    'matvec',
    A,
    x,
    { x: 2, y: 1 },
    { rows: m, inner: n, cols: 1 },
    (i, k) => i * n + k,
    (k) => k,
    false
  );
  return wrapNdComplex([...batch, m], re, im, A.isComplex || x.isComplex, resultKind(A, x));
}

function flatMatvec(
  matrix: Float64Array,
  rows: number,
  cols: number,
  vector: Float64Array
): Float64Array {
  if (matrix.length !== rows * cols) {
    throw new Error(`matvec: matrix length ${matrix.length} !== rows*cols (${rows * cols})`);
  }
  if (vector.length !== cols) {
    throw new Error(`matvec: vector length ${vector.length} !== cols (${cols})`);
  }
  const out = new Float64Array(rows);
  for (let i = 0; i < rows; i++) {
    let s = 0;
    for (let j = 0; j < cols; j++) s += matrix[i * cols + j] * vector[j];
    out[i] = s;
  }
  return out;
}

/**
 * Vector-matrix product `xᴴ A` (NumPy `vecmat`). `x` has the shape `(..., m)` and is conjugated,
 * `A` has the shape `(..., m, n)`, and the batch axes broadcast.
 *
 * @param x - The vector, or a stack of vectors.
 * @param A - The matrix, or a stack of matrices.
 * @returns The product, with the shape `(..., n)`.
 * @throws RangeError when the shapes do not fit.
 * @example
 * vecmat([1, 1], [[1, 2], [3, 4]]) // [4, 6]
 */
export function vecmat(
  x: readonly number[] | Float64Array,
  A: readonly (readonly number[])[]
): number[];
export function vecmat(x: PageArrayInput | Float64Array, A: PageArrayInput): unknown;
export function vecmat(x: PageArrayInput | Float64Array, A: PageArrayInput): unknown {
  const v = readArray('vecmat', x);
  const M = readArray('vecmat', A);
  if (M.shape.length < 2 || v.shape.length < 1) {
    throw new RangeError('vecmat: the matrix needs 2 or more axes, and the vector 1 or more');
  }
  const [m, n] = M.shape.slice(-2);
  if (v.shape[v.shape.length - 1] !== m) {
    throw new RangeError(
      `vecmat: the matrix has ${m} rows, and the vector has ${v.shape[v.shape.length - 1]} entries`
    );
  }
  const { batch, re, im } = batchedProduct(
    'vecmat',
    v,
    M,
    { x: 1, y: 2 },
    { rows: 1, inner: m, cols: n },
    (_, k) => k,
    (k, j) => k * n + j,
    true
  );
  return wrapNdComplex([...batch, n], re, im, v.isComplex || M.isComplex, resultKind(v, M));
}

/** Move one axis of a buffer to the end. */
function axisToEnd(x: PageNdComplexBuffer, axis: number): PageNdComplexBuffer {
  const rank = x.shape.length;
  const order = x.shape.map((_, d) => d).filter((d) => d !== axis);
  order.push(axis);
  return axis === rank - 1 ? x : reorderAxes(x, order);
}

function reorderAxes(x: PageNdComplexBuffer, order: readonly number[]): PageNdComplexBuffer {
  const shape = order.map((d) => x.shape[d]);
  const from = pageRowMajorStrides(x.shape);
  const to = pageRowMajorStrides(shape);
  const re = new Float64Array(x.re.length);
  const im = new Float64Array(x.re.length);
  for (let k = 0; k < re.length; k++) {
    let at = 0;
    for (let d = 0; d < order.length; d++) {
      at += (Math.floor(k / to[d]) % shape[d]) * from[order[d]];
    }
    re[k] = x.re[at];
    im[k] = x.im[at];
  }
  return { ...x, shape, re, im };
}

function normalizedAxis(fn: string, axis: number, rank: number): number {
  if (!Number.isInteger(axis) || axis < -rank || axis >= rank) {
    throw new RangeError(`${fn}: axis ${axis} is out of bounds for an array of rank ${rank}`);
  }
  return axis < 0 ? axis + rank : axis;
}

/**
 * Vector dot product along an axis (NumPy `vecdot`): the sum of `conj(a) · b`. The other axes
 * broadcast.
 *
 * @param a - First array, conjugated.
 * @param b - Second array.
 * @param axis - The axis of the vectors, in both arrays. Default -1.
 * @returns A number (or `Complex`) for two vectors, else an array of the broadcast batch shape.
 * @throws RangeError when the axis is out of bounds or the shapes do not fit.
 * @example
 * vecdot([[1, 2], [3, 4]], [1, 1]) // [3, 7]
 */
export function vecdot(
  a: readonly number[] | Float64Array,
  b: readonly number[] | Float64Array,
  axis?: number
): number;
export function vecdot(
  a: PageArrayInput | Float64Array,
  b: PageArrayInput | Float64Array,
  axis?: number
): unknown;
export function vecdot(
  a: PageArrayInput | Float64Array,
  b: PageArrayInput | Float64Array,
  axis = -1
): unknown {
  const x = readArray('vecdot', a);
  const y = readArray('vecdot', b);
  const u = axisToEnd(x, normalizedAxis('vecdot', axis, x.shape.length));
  const v = axisToEnd(y, normalizedAxis('vecdot', axis, y.shape.length));
  const n = u.shape[u.shape.length - 1];
  if (v.shape[v.shape.length - 1] !== n) {
    throw new RangeError(
      `vecdot: the vectors have the lengths ${n} and ${v.shape[v.shape.length - 1]}`
    );
  }
  const { batch, re, im } = batchedProduct(
    'vecdot',
    u,
    v,
    { x: 1, y: 1 },
    { rows: 1, inner: n, cols: 1 },
    (_, k) => k,
    (k) => k,
    true
  );
  return wrapNdComplex(batch, re, im, x.isComplex || y.isComplex, resultKind(x, y));
}

/**
 * Product of two or more matrices in the order with the fewest scalar multiplications (NumPy
 * `multi_dot`), found by dynamic programming over the dimensions.
 *
 * @param arrays - The factors. Each is a matrix; the first and the last can be a vector, which
 *   counts as a row and as a column.
 * @returns The product: a matrix, a vector when one end is a vector, or a scalar when both are.
 * @throws RangeError when there are fewer than two factors or the shapes do not fit.
 * @example
 * multiDot([[[1, 2]], [[3], [4]], [[2, 0]]]) // [[22, 0]]
 */
export function multiDot(arrays: readonly (PageArrayInput | Float64Array)[]): unknown {
  if (!Array.isArray(arrays) || arrays.length < 2) {
    throw new RangeError('multiDot: at least two arrays are necessary');
  }
  const count = arrays.length;
  const factors = arrays.map((A: unknown, i) => {
    const M = readArray('multiDot', A);
    const end = i === 0 || i === count - 1;
    if (M.shape.length === 1 && end) {
      return { ...M, shape: i === 0 ? [1, M.shape[0]] : [M.shape[0], 1], vector: true };
    }
    if (M.shape.length !== 2) {
      throw new RangeError(`multiDot: array ${i} must be a matrix, got rank ${M.shape.length}`);
    }
    return { ...M, vector: false };
  });
  const dims = factors.map((M) => M.shape[0]);
  dims.push(factors[count - 1].shape[1]);
  factors.forEach((M, i) => {
    if (M.shape[1] !== dims[i + 1]) {
      throw new RangeError(
        `multiDot: array ${i} has ${M.shape[1]} columns, and array ${i + 1} has ${dims[i + 1]} rows`
      );
    }
  });
  const cost = Array.from({ length: count }, () => new Array<number>(count).fill(0));
  const split = Array.from({ length: count }, () => new Array<number>(count).fill(0));
  for (let length = 1; length < count; length++) {
    for (let i = 0; i + length < count; i++) {
      const j = i + length;
      cost[i][j] = Infinity;
      for (let k = i; k < j; k++) {
        const c = cost[i][k] + cost[k + 1][j] + dims[i] * dims[k + 1] * dims[j + 1];
        if (c < cost[i][j]) {
          cost[i][j] = c;
          split[i][j] = k;
        }
      }
    }
  }
  const product = (i: number, j: number): PageNdComplexBuffer => {
    if (i === j) return factors[i];
    const k = split[i][j];
    const X = product(i, k);
    const Y = product(k + 1, j);
    const inner = X.shape[1];
    const cols = Y.shape[1];
    const { re, im } = batchedProduct(
      'multiDot',
      X,
      Y,
      { x: 2, y: 2 },
      { rows: X.shape[0], inner, cols },
      (r, c) => r * inner + c,
      (r, c) => r * cols + c,
      false
    );
    return {
      shape: [X.shape[0], cols],
      re,
      im,
      isComplex: X.isComplex || Y.isComplex,
      kind: resultKind(X, Y),
    };
  };
  const P = product(0, count - 1);
  const shape = [
    ...(factors[0].vector ? [] : [P.shape[0]]),
    ...(factors[count - 1].vector ? [] : [P.shape[1]]),
  ];
  return wrapNdComplex(shape, P.re, P.im, P.isComplex, P.kind);
}

/** Solve `A X = B` for a square `n × n` matrix and `k` right-hand sides, real or complex. */
function solveSquare(
  fn: string,
  A: PageNdComplexBuffer,
  n: number,
  B: { re: Float64Array; im: Float64Array; isComplex: boolean },
  k: number
): { re: Float64Array; im: Float64Array } {
  const complex = A.isComplex || B.isComplex;
  const left = extractPage2D(A.re, 0, n, n);
  const right = extractPage2D(B.re, 0, n, k);
  let X: number[][] | null;
  if (complex) {
    const leftIm = extractPage2D(A.im, 0, n, n);
    const rightIm = extractPage2D(B.im, 0, n, k);
    X = gaussJordanSolve(
      [
        ...left.map((row, i) => [...row, ...leftIm[i].map((y) => -y)]),
        ...leftIm.map((row, i) => [...row, ...left[i]]),
      ],
      [...right, ...rightIm]
    );
  } else {
    X = gaussJordanSolve(left, right);
  }
  if (X === null) {
    // No pivot is found among NaN entries; such a matrix is not singular, its solution is unknown.
    if (A.re.some(Number.isNaN) || A.im.some(Number.isNaN)) {
      const unknown = new Float64Array(n * k).fill(NaN);
      return { re: unknown, im: complex ? unknown.slice() : new Float64Array(n * k) };
    }
    throw new NumericError({ reason: 'singular', fn, message: `${fn}: the matrix is singular` });
  }
  return {
    re: Float64Array.from(X.slice(0, n).flat()),
    im: complex ? Float64Array.from(X.slice(n).flat()) : new Float64Array(n * k),
  };
}

/**
 * Inverse of an array as a linear map between tensors (NumPy `tensorinv`): the result `C` gives
 * `x = tensordot(C, b, ind)` for `tensordot(a, x, ind') = b`.
 *
 * @param a - An array whose first `ind` dimensions have the same product as the others.
 * @param ind - The number of leading axes that belong to the output of the map. Default 2.
 * @returns The inverse, with the shape `a.shape[ind:] + a.shape[:ind]`.
 * @throws RangeError when `ind` is not positive or the products differ.
 * @throws NumericError when the map is singular.
 */
export function tensorinv(a: PageArrayInput, ind = 2): unknown {
  const A = readArray('tensorinv', a);
  if (!Number.isInteger(ind) || ind <= 0) {
    throw new RangeError(`tensorinv: ind must be a positive integer, got ${ind}`);
  }
  const head = A.shape.slice(0, ind);
  const tail = A.shape.slice(ind);
  const n = pageShapeSize(head);
  if (n !== pageShapeSize(tail)) {
    throw new RangeError(
      `tensorinv: the dimensions [${head.join(', ')}] and [${tail.join(', ')}] must have one product`
    );
  }
  const identity = new Float64Array(n * n);
  for (let i = 0; i < n; i++) identity[i * n + i] = 1;
  const { re, im } = solveSquare(
    'tensorinv',
    A,
    n,
    { re: identity, im: new Float64Array(n * n), isComplex: false },
    n
  );
  return wrapNdComplex([...tail, ...head], re, im, A.isComplex, resultKind(A, A));
}

/**
 * Solve `tensordot(a, x, x.ndim) = b` for `x` (NumPy `tensorsolve`). The shape of `a` is
 * `b.shape + x.shape`, after the axes in `axes` move to the end.
 *
 * The `tensorSolve` function of the tensor package has another axis convention.
 *
 * @param a - The coefficient array.
 * @param b - The right-hand side.
 * @param axes - Axes of `a` to move to the end first.
 * @returns The solution `x`.
 * @throws RangeError when the shapes do not fit.
 * @throws NumericError when the system is singular.
 */
export function tensorsolve(
  a: PageArrayInput,
  b: PageArrayInput,
  axes?: readonly number[]
): unknown {
  let A = readArray('tensorsolve', a);
  const B = readArray('tensorsolve', b);
  const rank = A.shape.length;
  if (axes !== undefined) {
    const order = A.shape.map((_, d) => d);
    for (const axis of axes) {
      const at = order.indexOf(normalizedAxis('tensorsolve', axis, rank));
      order.push(...order.splice(at, 1));
    }
    A = reorderAxes(A, order);
  }
  const free = rank - B.shape.length;
  const shape = free > 0 ? A.shape.slice(rank - free) : [];
  const n = pageShapeSize(shape);
  if (free < 0 || A.re.length !== n * n || B.re.length !== n) {
    throw new RangeError(
      `tensorsolve: a of the shape [${A.shape.join(', ')}] and b of the shape [${B.shape.join(', ')}] do not give a square system`
    );
  }
  const { re, im } = solveSquare('tensorsolve', A, n, B, 1);
  return wrapNdComplex(shape, re, im, A.isComplex || B.isComplex, resultKind(A, B));
}

/** Options of `diagonal`. */
export interface DiagonalOptions {
  /** 0 for the main diagonal (default), positive above it, negative below it. */
  offset?: number;
  /** The axis of the rows. Default -2. */
  axis1?: number;
  /** The axis of the columns. Default -1. */
  axis2?: number;
}

/** The options of `diagonal` as positional arguments. */
export function diagonalArguments(options: DiagonalOptions): [number?, number?, number?] {
  for (const [key, value] of Object.entries(options)) {
    if (key !== 'offset' && key !== 'axis1' && key !== 'axis2') {
      throw new TypeError(`diagonal: unknown option "${key}"`);
    }
    if (value !== undefined && typeof value !== 'number') {
      throw new TypeError(`diagonal: ${key} must be a number, got ${typeof value}`);
    }
  }
  return [options.offset, options.axis1, options.axis2];
}

/**
 * The diagonals of the matrices in a stack (NumPy `linalg.diagonal`, and `numpy.diagonal` with
 * `axis1` and `axis2`). The result has the remaining axes first and the diagonal last. The entries
 * of a nested array can have any type.
 *
 * @param x - An array with 2 or more axes.
 * @param offset - 0 for the main diagonal, positive above it, negative below it.
 * @param axis1 - The axis of the rows. Default -2.
 * @param axis2 - The axis of the columns. Default -1.
 */
export function stackDiagonal(x: unknown, offset = 0, axis1 = -2, axis2 = -1): unknown {
  const fn = 'diagonal';
  const nested = Array.isArray(x) ? axisData(fn, x) : undefined;
  const numeric = nested === undefined ? readArray(fn, x) : undefined;
  const shape = (nested ?? numeric!).shape;
  const rank = shape.length;
  if (rank < 2) throw new RangeError(`${fn}: the array needs 2 or more axes, got ${rank}`);
  if (!Number.isInteger(offset)) {
    throw new RangeError(`${fn}: offset must be an integer, got ${offset}`);
  }
  const row = normalizedAxis(fn, axis1, rank);
  const column = normalizedAxis(fn, axis2, rank);
  if (row === column) throw new RangeError(`${fn}: axis1 and axis2 must differ`);
  const strides = pageRowMajorStrides(shape);
  const length = Math.max(
    0,
    Math.min(shape[row] + Math.min(0, offset), shape[column] - Math.max(0, offset))
  );
  let starts = [Math.max(0, -offset) * strides[row] + Math.max(0, offset) * strides[column]];
  const outShape: number[] = [];
  for (let d = 0; d < rank; d++) {
    if (d === row || d === column) continue;
    outShape.push(shape[d]);
    starts = starts.flatMap((at) =>
      Array.from({ length: shape[d] }, (_, i) => at + i * strides[d])
    );
  }
  outShape.push(length);
  const step = strides[row] + strides[column];
  const at = starts.flatMap((start) => Array.from({ length }, (_, k) => start + k * step));
  if (nested !== undefined)
    return nestAxisData(
      outShape,
      at.map((k) => nested.data[k])
    );
  const { re, im, isComplex, kind } = numeric!;
  return wrapNdComplex(
    outShape,
    Float64Array.from(at, (k) => re[k]),
    Float64Array.from(at, (k) => im[k]),
    isComplex,
    kind === 'tensor' ? 'tensor' : 'array'
  );
}

/** What {@link matrixDiagonal} needs of a matrix class, dense or sparse, native or boxed. */
export interface DiagonalMatrixInput {
  diagonal: (k?: number) => unknown;
  toArray: () => unknown;
  /** Boxed matrices only: the shape, and a new matrix of the same class. */
  size?: unknown;
  create?: unknown;
}

/**
 * The diagonal of a matrix object, as a matrix of the same class. A native matrix and a sparse
 * matrix give one column, a boxed dense matrix gives a vector. A boxed dense matrix of rank 3 or
 * more is a stack; see {@link stackDiagonal}.
 *
 * @param a - A dense or sparse matrix.
 * @param offset - 0 for the main diagonal, positive above it, negative below it.
 * @param axis1 - The axis of the rows. Default -2.
 * @param axis2 - The axis of the columns. Default -1.
 */
export function matrixDiagonal(
  a: DiagonalMatrixInput,
  offset = 0,
  axis1 = -2,
  axis2 = -1
): unknown {
  const fn = 'diagonal';
  if (typeof a.size === 'function' && typeof a.create === 'function') {
    const shape = Reflect.apply(a.size, a, []) as number[];
    if (shape.length !== 2) {
      return Reflect.apply(a.create, a, [stackDiagonal(a.toArray(), offset, axis1, axis2)]);
    }
  }
  if (!Number.isInteger(offset)) {
    throw new RangeError(`${fn}: offset must be an integer, got ${offset}`);
  }
  const row = normalizedAxis(fn, axis1, 2);
  if (row === normalizedAxis(fn, axis2, 2)) {
    throw new RangeError(`${fn}: axis1 and axis2 must differ`);
  }
  // The diagonal k of the transpose is the diagonal -k of the matrix. `0 - offset` gives no -0.
  return a.diagonal(row === 0 ? offset : 0 - offset);
}

/** Options of {@link pagepinv} and {@link pagelsqminnorm}. */
export interface PageToleranceOptions extends PageOrderOptions {
  /**
   * Absolute tolerance: a singular value at or below it counts as zero. The default for each page
   * is `max(m, n) * 2^-52` times its largest singular value.
   */
  tolerance?: number;
}

/** The pseudoinverse of one page. */
function pagePseudoinverse(A: number[][], tolerance: number | undefined): number[][] {
  const m = A.length;
  const n = A[0].length;
  const { U, S, V } = accurateSvd(A);
  const limit = tolerance ?? Math.max(m, n) * Number.EPSILON * S[0];
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: m }, (_, j) => {
      let s = 0;
      for (let k = 0; k < S.length && S[k] > limit; k++) s += (V[i][k] * U[j][k]) / S[k];
      return s;
    })
  );
}

function readPages(
  fn: string,
  X: PageArrayInput,
  options: PageToleranceOptions
): {
  batch: number[];
  m: number;
  n: number;
  data: Float64Array;
  kind: 'tensor' | 'dense' | 'array';
} {
  const { pageOrder = 'last' } = options;
  if (pageOrder !== 'last' && pageOrder !== 'first') {
    throw new TypeError(`${fn}: pageOrder must be 'last' or 'first', got ${String(pageOrder)}`);
  }
  const buffer = readNdReal(fn, X);
  if (buffer.shape.length < 2) throw new RangeError(`${fn}: the input needs 2 or more axes`);
  for (const x of buffer.data) {
    if (!Number.isFinite(x)) throw new RangeError(`${fn}: the input must hold finite numbers`);
  }
  const { shape, data } = normalizeToLastPage(buffer.shape, buffer.data, pageOrder);
  const [m, n] = shape.slice(-2);
  return { batch: shape.slice(0, -2), m, n, data, kind: buffer.kind };
}

/**
 * Moore-Penrose pseudoinverse of each page of a stack of matrices (MATLAB `pagepinv`).
 *
 * @param X - A stack of real `m × n` matrices.
 * @param options - `{ tolerance, pageOrder }`.
 * @returns The stack of `n × m` pseudoinverses.
 * @throws RangeError when the input has fewer than 2 axes or an entry is not finite.
 * @example
 * pagepinv([[[2, 0], [0, 0]]]) // [[[0.5, 0], [0, 0]]]
 */
export function pagepinv(X: PageArrayInput, options: PageToleranceOptions = {}): unknown {
  const { batch, m, n, data, kind } = readPages('pagepinv', X, options);
  const tolerance =
    options.tolerance === undefined
      ? undefined
      : assertMatrixTolerance('pagepinv', options.tolerance, 0);
  const pages = pageShapeSize(batch);
  const out = new Float64Array(pages * n * m);
  for (let p = 0; p < pages && m * n > 0; p++) {
    writePage2D(out, p, pagePseudoinverse(extractPage2D(data, p, m, n), tolerance), n, m);
  }
  const result = restoreFromLastPage([...batch, n, m], out, options.pageOrder ?? 'last', 2);
  return wrapNdReal(result.shape, result.data, kind);
}

/**
 * Minimum-norm least-squares solution of `A X = B` for each page (MATLAB `pagelsqminnorm`). The
 * batch axes broadcast.
 *
 * @param A - A stack of real `m × n` matrices.
 * @param B - A stack of real `m × k` matrices.
 * @param options - `{ tolerance, pageOrder }`.
 * @returns The stack of `n × k` solutions.
 * @throws RangeError when the row numbers differ or an entry is not finite.
 */
export function pagelsqminnorm(
  A: PageArrayInput,
  B: PageArrayInput,
  options: PageToleranceOptions = {}
): unknown {
  const fn = 'pagelsqminnorm';
  const a = readPages(fn, A, options);
  const b = readPages(fn, B, options);
  if (a.m !== b.m) {
    throw new RangeError(`${fn}: the pages of A have ${a.m} rows, and those of B have ${b.m}`);
  }
  const tolerance =
    options.tolerance === undefined ? undefined : assertMatrixTolerance(fn, options.tolerance, 0);
  const { m, n } = a;
  const k = b.n;
  const { batchShape, stridesA, stridesB } = broadcastBatch(fn, a.batch, b.batch);
  const strides = pageRowMajorStrides(batchShape);
  const pages = pageShapeSize(batchShape);
  const out = new Float64Array(pages * n * k);
  const inverses = new Map<number, number[][]>();
  for (let p = 0; p < pages && m * n * k > 0; p++) {
    let rest = p;
    let pa = 0;
    let pb = 0;
    for (let d = 0; d < batchShape.length; d++) {
      const c = Math.floor(rest / strides[d]);
      rest %= strides[d];
      pa += c * stridesA[d];
      pb += c * stridesB[d];
    }
    let inverse = inverses.get(pa);
    if (inverse === undefined) {
      inverse = pagePseudoinverse(extractPage2D(a.data, pa, m, n), tolerance);
      inverses.set(pa, inverse);
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < k; j++) {
        let s = 0;
        for (let r = 0; r < m; r++) s += inverse[i][r] * b.data[(pb * m + r) * k + j];
        out[(p * n + i) * k + j] = s;
      }
    }
  }
  const result = restoreFromLastPage([...batchShape, n, k], out, options.pageOrder ?? 'last', 2);
  return wrapNdReal(
    result.shape,
    result.data,
    a.kind === 'tensor' || b.kind === 'tensor' ? 'tensor' : a.kind
  );
}
