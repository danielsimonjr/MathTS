import { type i32 } from './arithmetic-helpers.js';
import { isDeterministic, mathTyped } from '@danielsimonjr/mathts-core';
import {
  DENSE_MATRIX_MAX_ELEMENTS,
  DenseMatrix,
  backendManager,
  isDenseMatrix,
  isSparseMatrix,
} from '@danielsimonjr/mathts-matrix';
import { matmulSequential } from '@danielsimonjr/mathts-parallel';
import { exactReductions } from './dependencies.js';

// =============================================================================
// Matrix Operations
// =============================================================================

/**
 * Matrix multiplication of row-major Float64Arrays: A (aRows x aCols) times B (aCols x bCols).
 *
 * Synchronous at every size (returns a `Float64Array`, never a `Promise`):
 * - At `aRows * aCols * bCols >= 13,824` multiply-adds (the `multiply` threshold configured in
 *   `@danielsimonjr/mathts-matrix`), delegates to the AssemblyScript WASM SIMD GEMM kernel when
 *   WASM is initialized (`await backendManager.initialize()`), enabled, and deterministic mode
 *   (`isDeterministic()`) is off.
 * - Below the threshold, when WASM is not initialized or disabled, or when deterministic mode is
 *   on, runs `matmulSequential` directly with zero extra `DenseMatrix` wrapper allocations.
 * - For asynchronous worker-thread parallelism (named op `'matmul'`, default threshold
 *   `7,077,888` multiply-adds), use `computePool.matmul` from `@danielsimonjr/mathts-parallel`.
 *
 * @param a First matrix as flat Float64Array (row-major)
 * @param aRows Number of rows in A
 * @param aCols Number of columns in A (must equal bRows)
 * @param b Second matrix as flat Float64Array (row-major)
 * @param bCols Number of columns in B
 * @returns Row-major `Float64Array` of length `aRows * bCols` holding `A * B`
 * @throws Error when `a` or `b` does not hold the elements that its shape gives
 */
export function matmul(
  a: Float64Array,
  aRows: i32,
  aCols: i32,
  b: Float64Array,
  bCols: i32
): Float64Array {
  if (
    !isDeterministic() &&
    aRows > 0 &&
    aCols > 0 &&
    bCols > 0 &&
    a.length === aRows * aCols &&
    b.length === aCols * bCols &&
    Number.isInteger(aRows) &&
    Number.isInteger(aCols) &&
    Number.isInteger(bCols) &&
    a.length <= DENSE_MATRIX_MAX_ELEMENTS &&
    b.length <= DENSE_MATRIX_MAX_ELEMENTS &&
    aRows <= DENSE_MATRIX_MAX_ELEMENTS / bCols &&
    backendManager.selectBackend(aRows * aCols * bCols, 'multiply').type === 'wasm'
  ) {
    return new DenseMatrix(aRows, aCols, a)
      .multiply(new DenseMatrix(aCols, bCols, b))
      .toFloat64Array();
  }
  return matmulSequential(a, aRows, aCols, b, bCols);
}

/**
 * Transpose. With `rows` and `cols`, `data` is a row-major `rows x cols` Float64Array and the
 * result is a new `cols x rows` Float64Array. With one argument, `data` is a matrix or a nested
 * array, and the result has the same storage, as in mathjs.
 *
 * The function is a typed-function, as in mathjs. A callback adapter (`map`, `forEach`,
 * `filter`, the Matrix methods and `evaluate`) reads its signatures, so it passes the value alone
 * and not the index as `rows`.
 * @throws TypeError when a typed array has no rows and cols, or when the arguments have no signature
 * @throws Error when a Float64Array does not hold rows*cols elements
 */
export const transpose = mathTyped('transpose', {
  'any, number, number': (data: Float64Array, rows: i32, cols: i32): Float64Array =>
    transposeFlat(data, rows, cols),
  any: (data: unknown): unknown => {
    if (ArrayBuffer.isView(data)) {
      throw new TypeError(
        'transpose: a typed array needs rows and cols: transpose(data, rows, cols)'
      );
    }
    // A matrix of the matrix package has its own transpose, which keeps its class.
    if (isDenseMatrix(data) || isSparseMatrix(data)) return data.transpose();
    return exactReductions('transpose').transpose(data);
  },
}) as {
  (data: Float64Array, rows: i32, cols: i32): Float64Array;
  <T>(data: readonly (readonly T[])[]): T[][];
  <T>(data: readonly T[]): T[];
  (data: unknown): unknown;
};

function transposeFlat(data: Float64Array, rows: i32, cols: i32): Float64Array {
  if (data.length !== rows * cols) {
    throw new Error(`transpose: data length ${data.length} !== rows*cols (${rows * cols})`);
  }
  const out = new Float64Array(rows * cols);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) out[j * rows + i] = data[i * cols + j];
  }
  return out;
}

/**
 * Matrix-vector product of a row-major `rows x cols` matrix and a vector of length cols.
 * @throws Error when the matrix or the vector length does not match the shape
 */
export function matvec(
  matrix: Float64Array,
  rows: i32,
  cols: i32,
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
 * Outer product of two vectors.
 *
 * By default (or `{ shape: 'flat' }`), returns a row-major `Float64Array` of length
 * `a.length * b.length` (backward-compatible fast path). With `{ shape: '2d' }`,
 * returns a 2-D `number[][]` matrix of shape `[a.length, b.length]` (NumPy `numpy.outer`).
 */
export function outer(
  a: ArrayLike<number>,
  b: ArrayLike<number>,
  opts: { shape: '2d' }
): number[][];
export function outer(
  a: ArrayLike<number>,
  b: ArrayLike<number>,
  opts?: { shape?: 'flat' }
): Float64Array;
export function outer(
  a: ArrayLike<number>,
  b: ArrayLike<number>,
  opts?: { shape?: 'flat' | '2d' }
): Float64Array | number[][] {
  if (opts?.shape === '2d') {
    const out: number[][] = Array.from({ length: a.length }, (_, i) => {
      const row = new Array<number>(b.length);
      for (let j = 0; j < b.length; j++) row[j] = a[i] * b[j];
      return row;
    });
    return out;
  }
  const out = new Float64Array(a.length * b.length);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) out[i * b.length + j] = a[i] * b[j];
  }
  return out;
}
