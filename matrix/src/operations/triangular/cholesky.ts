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
import {
  BLOCKED_DECOMP_BLOCK_SIZE,
  blockedGemmF64,
  shouldUseBlockedWasm,
} from '../blocked-gemm.js';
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
 * Right-looking blocked Cholesky factorisation.
 *
 * Updates the lower triangle of `w` in place and writes the lower-triangular
 * factor `L` into `lData`, using the synchronous WASM SIMD GEMM for the
 * trailing rank-`nb` update `A22 -= L21 · L21ᵀ`.
 */
function choleskyBlocked(w: Float64Array, lData: Float64Array, n: number): void {
  const nb = BLOCKED_DECOMP_BLOCK_SIZE;
  for (let kb = 0; kb < n; kb += nb) {
    const b = Math.min(nb, n - kb);
    const kEnd = kb + b;

    // --- Factor diagonal block A11 = L11 · L11ᵀ ---
    for (let i = kb; i < kEnd; i++) {
      const ri = i * n;
      for (let j = kb; j <= i; j++) {
        const rj = j * n;
        let sum = w[ri + j];
        for (let k = kb; k < j; k++) {
          sum -= lData[ri + k] * lData[rj + k];
        }
        if (i === j) {
          if (sum <= 0 || Number.isNaN(sum)) {
            throw new Error('cholesky: matrix is not positive definite');
          }
          lData[ri + j] = Math.sqrt(sum);
        } else {
          const ljj = lData[rj + j];
          if (ljj === 0) {
            throw new Error('cholesky: matrix is not positive definite');
          }
          lData[ri + j] = sum / ljj;
        }
      }
    }

    if (kEnd < n) {
      const rem = n - kEnd;

      // --- Solve panel below diagonal: L21 · L11ᵀ = A21 ---
      for (let i = kEnd; i < n; i++) {
        const ri = i * n;
        for (let j = kb; j < kEnd; j++) {
          const rj = j * n;
          let sum = w[ri + j];
          for (let k = kb; k < j; k++) {
            sum -= lData[ri + k] * lData[rj + k];
          }
          lData[ri + j] = sum / lData[rj + j];
        }
      }

      // --- Trailing symmetric update: A22 -= L21 · L21ᵀ (lower triangle only) ---
      const l21 = new Float64Array(rem * b);
      const l21t = new Float64Array(b * rem);
      for (let i = 0; i < rem; i++) {
        const src = (kEnd + i) * n + kb;
        const dst = i * b;
        for (let k = 0; k < b; k++) {
          const v = lData[src + k];
          l21[dst + k] = v;
          l21t[k * rem + i] = v;
        }
      }

      const prod = blockedGemmF64(l21, rem, b, l21t, rem);
      for (let i = 0; i < rem; i++) {
        const dst = (kEnd + i) * n + kEnd;
        const pOff = i * rem;
        for (let j = 0; j <= i; j++) {
          w[dst + j] -= prod[pOff + j];
        }
      }
    }
  }
}

/**
 * Compute the Cholesky decomposition of the symmetric positive-definite
 * matrix A such that `A = L · Lᵀ` (default / `'lower'`) or `A = Uᵀ · U` (`'upper'` / `{ upper: true }`).
 *
 * When `n >= 256` and the WASM multiply backend is active, runs a right-looking
 * blocked variant whose trailing updates dispatch through the synchronous WASM
 * SIMD GEMM.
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

  if (shouldUseBlockedWasm(n)) {
    choleskyBlocked(src, lData, n);
  } else {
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
