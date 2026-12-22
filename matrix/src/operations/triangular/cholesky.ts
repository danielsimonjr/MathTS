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
import {
  parseCholeskyOptions,
  type CholeskyOptions,
  type CholeskyModeOption,
} from './cholesky-options.js';

export { parseCholeskyOptions, type CholeskyOptions, type CholeskyModeOption };

/**
 * Result of `cholesky`: the lower-triangular factor of the decomposition.
 */
export interface CholeskyResult {
  /** Lower-triangular Cholesky factor L such that A = L · Lᵀ. */
  L: DenseMatrix;
}

/**
 * Result of `cholesky` when upper-triangular form is requested (`upper: true` or `'upper'`).
 */
export interface CholeskyUpperResult {
  /** Upper-triangular Cholesky factor U such that A = Uᵀ · U. */
  U: DenseMatrix;
}

/**
 * Compute the Cholesky decomposition of the symmetric positive-definite
 * matrix A such that `A = L · Lᵀ` (default / `'lower'`) or `A = Uᵀ · U` (`'upper'` / `{ upper: true }`).
 *
 * @param A - `DenseMatrix`, nested `number[][]`, square `Float64Array`, or `{ data, rows, cols }`.
 * @param options - Optional `'upper' | 'lower'` or `{ upper?, lower?, checkFinite? }`.
 * @throws {Error} if `A` is not square or not positive definite.
 * @throws {RangeError} if `checkFinite` is enabled and `A` contains `NaN` or `±Infinity`.
 * @throws {TypeError} if `A` is not one of the accepted matrix shapes or `options` is invalid.
 */
export function cholesky(
  A: DecompositionMatrixInput,
  options?: 'lower' | { lower?: true; upper?: false; checkFinite?: boolean }
): CholeskyResult;
export function cholesky(
  A: DecompositionMatrixInput,
  options:
    | 'upper'
    | { upper: true; lower?: false; checkFinite?: boolean }
    | { lower: false; upper?: true; checkFinite?: boolean }
): CholeskyUpperResult;
export function cholesky(
  A: DecompositionMatrixInput,
  options?: CholeskyModeOption
): CholeskyResult | CholeskyUpperResult;
export function cholesky(
  A: DecompositionMatrixInput,
  options?: CholeskyModeOption,
  ...extra: never[]
): CholeskyResult | CholeskyUpperResult {
  if (extra.length > 0) {
    throw new TypeError(
      `cholesky: too many arguments (expected at most 2, got ${2 + extra.length})`
    );
  }
  const { upper, checkFinite } = parseCholeskyOptions('cholesky', options);
  const dense = decompositionInputToDenseMatrix(A);
  const n = dense.rows;
  if (dense.cols !== n) {
    throw notSquareError(`cholesky: matrix must be square (got ${dense.rows}×${dense.cols})`);
  }

  const src = dense.toFloat64Array();
  if (checkFinite) {
    for (let idx = 0; idx < src.length; idx++) {
      if (!Number.isFinite(src[idx])) {
        throw new RangeError('cholesky: matrix contains non-finite entries');
      }
    }
  }

  const lData = new Float64Array(n * n);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = src[i * n + j];
      for (let k = 0; k < j; k++) {
        sum -= lData[i * n + k] * lData[j * n + k];
      }
      if (i === j) {
        if (sum <= 0 || Number.isNaN(sum)) {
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

  if (upper) {
    const uData = new Float64Array(n * n);
    for (let i = 0; i < n; i++) {
      for (let j = i; j < n; j++) {
        uData[i * n + j] = lData[j * n + i];
      }
    }
    return { U: new DenseMatrix(n, n, uData) };
  }

  return { L: new DenseMatrix(n, n, lData) };
}
