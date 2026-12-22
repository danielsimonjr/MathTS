import {
  cholesky as matrixCholesky,
  decompositionInputToNestedArray,
  type DecompositionMatrixInput,
  DenseMatrix,
} from '../../index.js';
import {
  parseCholeskyOptions,
  type CholeskyModeOption,
} from '../../operations/triangular/cholesky-options.js';
import { assertSquare } from './check-square.js';
// =============================================================================
// 4. Cholesky Decomposition
// =============================================================================

/**
 * Result of Cholesky decomposition (lower-triangular form).
 */
export interface CholeskyResult {
  /** Lower triangular matrix L such that A = L * L^T */
  L: number[][];
}

/**
 * Result of Cholesky decomposition in upper-triangular form.
 */
export interface CholeskyUpperArrayResult {
  /** Upper triangular matrix U such that A = U^T * U */
  U: number[][];
}

/**
 * Cholesky decomposition of a symmetric positive-definite matrix.
 *
 * Decomposes `A = L * L^T` (default / `'lower'`) where `L` is lower triangular, or
 * `A = U^T * U` (`{ upper: true }` / `'upper'`) where `U` is upper triangular,
 * with positive diagonal entries. The matrix must be symmetric and positive definite,
 * otherwise an error is thrown.
 *
 * @param input - Symmetric positive-definite matrix (n x n)
 * @param options - Optional `'upper' | 'lower'` or `{ upper?, lower?, checkFinite? }`
 * @returns Object with `L` (default) or `U` (when upper is requested)
 * @throws Error if matrix is not symmetric or not positive definite
 * @throws TypeError if `options` contains unknown or conflicting keys
 *
 * @example
 * cholesky([[4,2],[2,3]])
 * // => { L: [[2,0],[1, Math.sqrt(2)]] }
 */
export function cholesky(
  input: DecompositionMatrixInput,
  options?: 'lower' | { lower?: true; upper?: false; checkFinite?: boolean }
): CholeskyResult;
export function cholesky(
  input: DecompositionMatrixInput,
  options:
    | 'upper'
    | { upper: true; lower?: false; checkFinite?: boolean }
    | { lower: false; upper?: true; checkFinite?: boolean }
): CholeskyUpperArrayResult;
export function cholesky(
  input: DecompositionMatrixInput,
  options?: CholeskyModeOption
): CholeskyResult | CholeskyUpperArrayResult;
export function cholesky(
  input: DecompositionMatrixInput,
  options?: CholeskyModeOption,
  ...extra: never[]
): CholeskyResult | CholeskyUpperArrayResult {
  if (extra.length > 0) {
    throw new TypeError(
      `cholesky: too many arguments (expected at most 2, got ${2 + extra.length})`
    );
  }
  const { upper, checkFinite } = parseCholeskyOptions('cholesky', options);
  const A = decompositionInputToNestedArray(input);
  const n = assertSquare(A, 'cholesky');
  const tol = 1e-10;

  if (checkFinite) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (!Number.isFinite(A[i][j])) {
          throw new RangeError('cholesky: matrix contains non-finite entries');
        }
      }
    }
  }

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
  // DenseMatrix primitive. Convert back to number[][] for this surface's contract.
  if (upper) {
    const { U } = matrixCholesky(DenseMatrix.fromArray(A), { upper: true, checkFinite });
    return { U: U.toArray() };
  }
  const { L } = matrixCholesky(DenseMatrix.fromArray(A), { lower: true, checkFinite });
  return { L: L.toArray() };
}
