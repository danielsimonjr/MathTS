/**
 * The public matrix predicates of `@danielsimonjr/mathts-functions`: `isMatrix`, `isDenseMatrix`,
 * `isSparseMatrix` and `isCollection`.
 *
 * Native code has two matrix families. `matrix()` and `sparse()` (and every function that
 * builds a matrix from nested data) return the boxed classes of the function layer
 * (`BridgeDenseMatrix`, `BridgeSparseMatrix`: the mathjs storage layout that the factory
 * functions read). The `@danielsimonjr/mathts-matrix` package exports its own `DenseMatrix` and
 * `SparseMatrix` (Float64Array storage, the linear-algebra kernels), which some functions return
 * for an argument of that class. Every function accepts both. The boxed matrix predicates test the
 * mathjs prototype flags only: the factory layer dispatches on them, and its implementations
 * read the boxed layout, so they must stay as they are. These public predicates are true for a
 * matrix of either family (#1878): before, `isMatrix(DenseMatrix.diagonal([2, 2], [1, 2]))` and
 * `isCollection` of the result of a matrix-package function were false.
 *
 * @module @danielsimonjr/mathts-functions/matrix-functions/shape/matrix-predicates
 */
import {
  isNativeMatrix,
  isDenseMatrix as isNativeDenseMatrix,
  isSparseMatrix as isNativeSparseMatrix,
  type Matrix as NativeMatrix,
  type DenseMatrix as NativeDenseMatrix,
  type SparseMatrix as NativeSparseMatrix,
} from '@danielsimonjr/mathts-matrix';
import { isMatrix as isBoxedMatrix } from '../../shared/is.js';
import {
  type Matrix,
  type DenseMatrix,
  type SparseMatrix,
} from '@danielsimonjr/mathts-core/internal';
import {
  factoryIsDenseMatrix as isBoxedDenseMatrix,
  factoryIsSparseMatrix as isBoxedSparseMatrix,
} from '@danielsimonjr/mathts-core/factory-substrate';

/** True for a matrix of either family: a `matrix()` / `sparse()` result or a matrix-package matrix. */
export function isMatrix(x: unknown): x is Matrix | NativeMatrix<number> {
  return isBoxedMatrix(x) || isNativeMatrix(x);
}

/** True for a dense matrix of either family. */
export function isDenseMatrix(x: unknown): x is DenseMatrix | NativeDenseMatrix {
  return isBoxedDenseMatrix(x) || isNativeDenseMatrix(x);
}

/** True for a sparse matrix of either family. */
export function isSparseMatrix(x: unknown): x is SparseMatrix | NativeSparseMatrix {
  return isBoxedSparseMatrix(x) || isNativeSparseMatrix(x);
}

/** True for an Array or a matrix of either family. */
export function isCollection(x: unknown): x is unknown[] | Matrix | NativeMatrix<number> {
  return Array.isArray(x) || isMatrix(x);
}
