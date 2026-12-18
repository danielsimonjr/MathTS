import { arraySize } from '@danielsimonjr/mathts-core/internal';
import {
  matrixExpm as matrixExpmPrimitive,
  matrixLogm as matrixLogmPrimitive,
  matrixSqrtm as matrixSqrtmPrimitive,
  type ExpmOptions,
  type LogmOptions,
  type SqrtmOptions,
  DenseMatrix,
  SparseMatrix,
  isDenseMatrix,
  isSparseMatrix,
} from '@danielsimonjr/mathts-matrix';
import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  collectionSize,
  sparseToArray,
  squareOrder,
  type SparseLike,
  denseOfSize,
  sparseOfSize,
} from '@danielsimonjr/mathts-matrix/internal';
import { factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';

// =============================================================================
// 11. Matrix Exponential (Slice 5.9)
// =============================================================================

/**
 * Compute the matrix exponential via Padé-13 scaling-and-squaring.
 *
 * A matrix argument gives a matrix of the same class and storage (#1264). A native
 * `DenseMatrix` gives a native `DenseMatrix`, a boxed dense matrix (from `matrix()`) gives a
 * boxed dense matrix, and a sparse matrix gives a sparse matrix of its own kind (the public CSR
 * `SparseMatrix` or the boxed CSC matrix). An `Array` (number[][]) gives an `Array`.
 *
 * Algorithm: Higham (2005) "The scaling and squaring method for the matrix
 * exponential revisited." Accurate to near machine precision for general real
 * matrices.
 *
 * @example
 * matrixExpm(DenseMatrix.zeros(3, 3))          // => identity DenseMatrix
 * matrixExpm([[0,0],[0,0]])                     // => [[1,0],[0,1]]
 * matrixExpm([[1,0],[0,1]])                     // => [[e,0],[0,e]]
 */
export const matrixExpm = mathTyped('matrixExpm', {
  DenseMatrix: expmDense,
  'DenseMatrix, Object': (A: Parameters<typeof matrixExpmPrimitive>[0], _opts: ExpmOptions) =>
    expmDense(A),
  // A sparse matrix converts to an Array, and a 0 x n matrix converts to [], so the shape
  // is read here, before the conversion (#1233). The result keeps the sparse kind (#1264).
  SparseMatrix: expmSparse,
  Array: expmArray,
});

// The canonical `expm` is this native `matrixExpm` (DenseMatrix/Array dispatch,
// backend-accelerated); `typed/index.ts` re-exports it under that name. The former
// factory-Padé `createExpm` captured a scalar-only `multiply` and threw on every matrix
// input, and it had no `Array` signature (B2). The factory scope reads the same function,
// so the parse path and the API agree.
factoryScope.expm = matrixExpm;

/**
 * The exponential of a dense matrix argument, in the class of the argument. A native
 * `DenseMatrix` takes the matrix package. A boxed matrix (the dispatch type `DenseMatrix` also
 * matches the boxed class) gives a boxed matrix, with its size read by `collectionSize`, because a 0 x n
 * matrix converts to `[]` and loses its shape.
 *
 * @param A - A native or boxed dense matrix.
 * @returns A matrix of the same class as `A`.
 * @throws A `RangeError` when `A` is not a square 2-D matrix.
 */
function expmDense(A: Parameters<typeof matrixExpmPrimitive>[0]) {
  if (isDenseMatrix(A)) return matrixExpmPrimitive(A);
  const n = squareOrder('matrixExpm', collectionSize(A));
  if (n === 0) return denseOfSize([], [0, 0]);
  const data = matrixExpmPrimitive(A).toArray();
  return denseOfSize(data, [n, n]);
}

/**
 * The exponential of a sparse matrix, in the sparse kind of the argument: the public CSR
 * `SparseMatrix` gives a `SparseMatrix`, and a boxed CSC matrix gives a boxed CSC matrix.
 *
 * @param A - A sparse matrix of either kind.
 * @returns A sparse matrix of the same kind as `A`.
 * @throws A `RangeError` when `A` is not square.
 */
function expmSparse(A: SparseLike) {
  const n = squareOrder('matrixExpm', collectionSize(A));
  const data = n === 0 ? [] : expmArray(sparseToArray(A));
  if (isSparseMatrix(A)) {
    return SparseMatrix.fromDense(n === 0 ? DenseMatrix.zeros(0, 0) : DenseMatrix.fromArray(data));
  }
  return sparseOfSize(data, [n, n]);
}

/**
 * A square-matrix function of a dense argument, in the class of the argument: a native
 * `DenseMatrix` goes to the matrix package as it is; a boxed matrix (`matrix()`; the dispatch
 * type `DenseMatrix` matches both) gives a boxed matrix of the argument's size, read by
 * `collectionSize` because a 0 x n matrix converts to `[]`.
 *
 * @param A - A native or boxed dense matrix.
 * @param name - The function name, for the square check.
 * @param f - The matrix-package function on a native `DenseMatrix`.
 * @returns A matrix of the same class as `A`.
 */
function inClassOf(
  A: Parameters<typeof matrixLogmPrimitive>[0],
  name: string,
  f: (D: DenseMatrix) => DenseMatrix
): DenseMatrix | ReturnType<typeof denseOfSize> {
  if (isDenseMatrix(A)) return f(A);
  const n = squareOrder(name, collectionSize(A));
  if (n === 0) return denseOfSize([], [0, 0]);
  return denseOfSize(f(DenseMatrix.fromArray(nestedRowsOf(A))).toArray(), [n, n]);
}

/** As {@link inClassOf}, for a sparse argument: the public CSR class or the boxed CSC one. */
function inSparseClassOf(
  A: SparseLike,
  name: string,
  f: (D: DenseMatrix) => DenseMatrix
): SparseMatrix | ReturnType<typeof sparseOfSize> {
  const n = squareOrder(name, collectionSize(A));
  const data = n === 0 ? [] : f(DenseMatrix.fromArray(sparseToArray(A))).toArray();
  if (isSparseMatrix(A)) {
    return SparseMatrix.fromDense(n === 0 ? DenseMatrix.zeros(0, 0) : DenseMatrix.fromArray(data));
  }
  return sparseOfSize(data, [n, n]);
}

/** The nested rows of a boxed dense matrix. */
function nestedRowsOf(A: unknown): number[][] {
  return (A as { toArray(): number[][] }).toArray();
}

function expmArray(A: number[][]): number[][] {
  // [] is the 0 x 0 matrix; its exponential is [] (#1233). The square rule is `squareOrder`.
  if (squareOrder('matrixExpm', arraySize(A)) === 0) return [];
  return matrixExpmPrimitive(DenseMatrix.fromArray(A)).toArray();
}

// =============================================================================
// 12. Matrix Logarithm (Slice 5.9)
// =============================================================================

/**
 * Compute the principal matrix logarithm via inverse scaling-and-squaring
 * with 16-point Gauss-Legendre quadrature for log(I + X).
 *
 * Dispatches on `DenseMatrix` (returns `DenseMatrix`) or `Array` (returns
 * number[][]). Throws for matrices with non-positive or complex eigenvalues.
 *
 * Slice 5.9a limitations:
 *   - Non-positive eigenvalues: throws (principal log undefined).
 *   - Complex eigenvalues: throws.
 *   - Full Schur-based algorithm for non-diagonalisable A: Slice 5.9b.
 *
 * @example
 * matrixLogm(DenseMatrix.eye(3))               // => zero DenseMatrix
 * matrixLogm([[Math.E,0],[0,Math.E]])           // => [[1,0],[0,1]]
 */
export const matrixLogm = mathTyped('matrixLogm', {
  // The result is in the class of the argument, as `matrixExpm`: a `matrix()` result gives a
  // `matrix()` result, a native `DenseMatrix` a native one (#1878: it gave the native class
  // for both, so `isMatrix` of the result of a boxed argument was false).
  DenseMatrix: (A: Parameters<typeof matrixLogmPrimitive>[0]) =>
    inClassOf(A, 'matrixLogm', (D) => matrixLogmPrimitive(D)),
  'DenseMatrix, Object': (A: Parameters<typeof matrixLogmPrimitive>[0], opts: LogmOptions) =>
    inClassOf(A, 'matrixLogm', (D) => matrixLogmPrimitive(D, opts)),
  SparseMatrix: (A: SparseLike) => inSparseClassOf(A, 'matrixLogm', (D) => matrixLogmPrimitive(D)),
  Array: (A: number[][]) => {
    const D = DenseMatrix.fromArray(A);
    return matrixLogmPrimitive(D).toArray();
  },
});

// =============================================================================
// 13. Matrix Square Root (Slice 5.9)
// =============================================================================

/**
 * Compute the principal square root of a matrix.
 *
 * For symmetric positive semi-definite A: uses Newton iteration (robust for
 * all non-negative eigenvalue cases). For general diagonalisable A: Newton
 * iteration falling back to eigendecomposition.
 *
 * Dispatches on `DenseMatrix` (returns `DenseMatrix`) or `Array` (returns
 * number[][]). Throws for matrices with negative or complex eigenvalues.
 *
 * Slice 5.9a limitations:
 *   - Negative eigenvalues: throws (complex sqrt not supported).
 *   - Complex eigenvalues: throws.
 *   - Full Schur-based Björck-Hammarling: Slice 5.9b.
 *
 * @example
 * matrixSqrtm(DenseMatrix.fromArray([[4,0],[0,9]]))  // => [[2,0],[0,3]] DenseMatrix
 * matrixSqrtm([[4,0],[0,9]])                          // => [[2,0],[0,3]]
 */
export const matrixSqrtm = mathTyped('matrixSqrtm', {
  // In the class of the argument, as `matrixLogm` (#1878).
  DenseMatrix: (A: Parameters<typeof matrixSqrtmPrimitive>[0]) =>
    inClassOf(A, 'matrixSqrtm', (D) => matrixSqrtmPrimitive(D)),
  'DenseMatrix, Object': (A: Parameters<typeof matrixSqrtmPrimitive>[0], opts: SqrtmOptions) =>
    inClassOf(A, 'matrixSqrtm', (D) => matrixSqrtmPrimitive(D, opts)),
  SparseMatrix: (A: SparseLike) =>
    inSparseClassOf(A, 'matrixSqrtm', (D) => matrixSqrtmPrimitive(D)),
  Array: (A: number[][]) => {
    const D = DenseMatrix.fromArray(A);
    return matrixSqrtmPrimitive(D).toArray();
  },
});
