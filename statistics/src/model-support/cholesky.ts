import {
  cholesky as matrixCholesky,
  decompositionInputToNestedArray,
  type DecompositionMatrixInput,
  DenseMatrix,
} from '@danielsimonjr/mathts-matrix';
import { assertSquare } from './check-square.js';
// =============================================================================
// 4. Cholesky Decomposition
// =============================================================================

/**
 * Result of Cholesky decomposition.
 */
export interface CholeskyResult {
  /** Lower triangular matrix L such that A = L * L^T */
  L: number[][];
}

/**
 * Cholesky decomposition of a symmetric positive-definite matrix.
 *
 * Decomposes A = L * L^T where L is lower triangular with positive
 * diagonal entries. The matrix must be symmetric and positive definite,
 * otherwise an error is thrown.
 *
 * @param input - Symmetric positive-definite matrix (n x n)
 * @returns Object with L (lower triangular factor)
 * @throws Error if matrix is not symmetric or not positive definite
 *
 * @example
 * cholesky([[4,2],[2,3]])
 * // => { L: [[2,0],[1, Math.sqrt(2)]] }
 */
export function cholesky(input: DecompositionMatrixInput): CholeskyResult {
  const A = decompositionInputToNestedArray(input);
  const n = assertSquare(A, 'cholesky');
  const tol = 1e-10;

  // Check symmetry (preserved contract — the DenseMatrix primitive reads only the
  // lower triangle, so it would silently accept an asymmetric input this surface rejects).
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(A[i][j] - A[j][i]) > tol) {
        throw new Error('cholesky: matrix must be symmetric');
      }
    }
  }

  // Route the factorization to the maintained, oracle-pinned matrix-package
  // DenseMatrix primitive (native-accel pattern; see
  // project-two-decomposition-layers-prefer-matrix). It throws
  // 'cholesky: matrix is not positive definite' on a non-SPD pivot, matching the
  // former in-place body. Convert back to number[][] for this surface's contract.
  const { L } = matrixCholesky(DenseMatrix.fromArray(A));
  return { L: L.toArray() };
}
