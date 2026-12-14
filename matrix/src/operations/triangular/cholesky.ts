/**
 * Cholesky Decomposition (DenseMatrix primitive)
 *
 * Right-looking algorithm. Factorises a symmetric positive-definite (SPD)
 * matrix A into A = L · Lᵀ where L is lower-triangular.
 *
 * Usage:
 *   const { L } = cholesky(A);
 *   // A ≈ L · L^T  (to floating-point precision)
 */

import { DenseMatrix } from '../../types/DenseMatrix.js';
import { decompositionInputToDenseMatrix, type DecompositionMatrixInput } from '../as-packed.js';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';

/**
 * Result of `cholesky`: the lower-triangular factor of the decomposition.
 */
export interface CholeskyResult {
  /** Lower-triangular Cholesky factor L such that A = L · Lᵀ. */
  L: DenseMatrix;
}

/**
 * Compute the Cholesky decomposition of the symmetric positive-definite
 * matrix A such that A = L · Lᵀ.
 *
 * @param A - `DenseMatrix`, nested `number[][]`, square `Float64Array`, or `{ data, rows, cols }`.
 * @throws {Error} if `A` is not square.
 * @throws {Error} if `A` is not positive definite (non-positive diagonal pivot).
 * @throws {TypeError} if `A` is not one of the accepted matrix shapes.
 */
export function cholesky(A: DecompositionMatrixInput): CholeskyResult {
  const dense = decompositionInputToDenseMatrix(A);
  const n = dense.rows;
  if (dense.cols !== n) {
    throw notSquareError(`cholesky: matrix must be square (got ${dense.rows}×${dense.cols})`);
  }

  const src = dense.toFloat64Array();
  const lData = new Float64Array(n * n);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = src[i * n + j];
      for (let k = 0; k < j; k++) {
        sum -= lData[i * n + k] * lData[j * n + k];
      }
      if (i === j) {
        if (sum <= 0) {
          throw new Error('cholesky: matrix is not positive definite');
        }
        lData[i * n + j] = Math.sqrt(sum);
      } else {
        const ljj = lData[j * n + j];
        if (ljj === 0) {
          throw new Error('cholesky: matrix is not positive definite');
        }
        lData[i * n + j] = sum / ljj;
      }
    }
  }

  return { L: new DenseMatrix(n, n, lData) };
}
