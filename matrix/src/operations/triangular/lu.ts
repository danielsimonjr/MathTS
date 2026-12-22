/**
 * LU Decomposition (DenseMatrix primitive)
 *
 * Doolittle's algorithm with partial (row) pivoting. Factorises a square
 * matrix A into P · A = L · U where:
 *   - L is unit lower-triangular (1s on the diagonal).
 *   - U is upper-triangular.
 *   - P is returned as a row-permutation array: P[i] is the original-row
 *     index now at position i after pivoting.
 *
 * Usage:
 *   const { L, U, P } = lu(A);
 *   // P[i] gives the original row moved to position i, so P · A = L · U.
 */

import { NumericError } from '@danielsimonjr/mathts-core/internal';
import { DenseMatrix } from '../../types/DenseMatrix.js';
import { decompositionInputToDenseMatrix, type DecompositionMatrixInput } from '../as-packed.js';
import {
  BLOCKED_DECOMP_BLOCK_SIZE,
  blockedGemmF64,
  shouldUseBlockedWasm,
} from '../blocked-gemm.js';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';

/**
 * Result of `lu`: the factors L and U and the row permutation P.
 */
export interface LUResult {
  /** Unit lower-triangular factor L. */
  L: DenseMatrix;
  /** Upper-triangular factor U. */
  U: DenseMatrix;
  /** Row permutation array of length n. P[i] is the original-row index now at position i. */
  P: number[];
}

/**
 * Right-looking blocked Doolittle LU with partial pivoting, in place on `W`.
 *
 * Factors panels of width `nb` in JS (preserving partial pivot order and
 * singularity checks), solves `L11 · U12 = A12` in place, and updates the
 * trailing Schur complement `A22 -= L21 · U12` via the synchronous WASM GEMM.
 */
function luBlockedInPlace(W: Float64Array, perm: number[], n: number): void {
  const nb = BLOCKED_DECOMP_BLOCK_SIZE;
  for (let kb = 0; kb < n; kb += nb) {
    const b = Math.min(nb, n - kb);
    const kEnd = kb + b;

    // --- Panel factorisation: columns kb .. kEnd - 1 ---
    for (let k = kb; k < kEnd; k++) {
      let pivotRow = k;
      let pivotVal = Math.abs(W[k * n + k]);
      for (let i = k + 1; i < n; i++) {
        const v = Math.abs(W[i * n + k]);
        if (v > pivotVal) {
          pivotVal = v;
          pivotRow = i;
        }
      }

      if (pivotVal === 0) {
        throw new NumericError({
          reason: 'singular',
          fn: 'lu',
          message: 'lu: matrix is singular (zero pivot encountered)',
        });
      }

      if (pivotRow !== k) {
        const rk = k * n;
        const rp = pivotRow * n;
        for (let j = 0; j < n; j++) {
          const tmp = W[rk + j];
          W[rk + j] = W[rp + j];
          W[rp + j] = tmp;
        }
        const tmpP = perm[k];
        perm[k] = perm[pivotRow];
        perm[pivotRow] = tmpP;
      }

      const pivot = W[k * n + k];
      for (let i = k + 1; i < n; i++) {
        const factor = W[i * n + k] / pivot;
        W[i * n + k] = factor;
        const ri = i * n;
        const rk = k * n;
        for (let j = k + 1; j < kEnd; j++) {
          W[ri + j] -= factor * W[rk + j];
        }
      }
    }

    if (kEnd < n) {
      const rem = n - kEnd;

      // --- Triangular solve: L11 · U12 = A12 (unit lower L11) ---
      for (let i = kb; i < kEnd; i++) {
        const ri = i * n;
        for (let k = kb; k < i; k++) {
          const lik = W[ri + k];
          if (lik === 0) continue;
          const rk = k * n;
          for (let j = kEnd; j < n; j++) {
            W[ri + j] -= lik * W[rk + j];
          }
        }
      }

      // --- Trailing Schur complement: A22 -= L21 · U12 ---
      const l21 = new Float64Array(rem * b);
      for (let i = 0; i < rem; i++) {
        const src = (kEnd + i) * n + kb;
        const dst = i * b;
        for (let k = 0; k < b; k++) {
          l21[dst + k] = W[src + k];
        }
      }

      const u12 = new Float64Array(b * rem);
      for (let k = 0; k < b; k++) {
        const src = (kb + k) * n + kEnd;
        const dst = k * rem;
        for (let j = 0; j < rem; j++) {
          u12[dst + j] = W[src + j];
        }
      }

      const prod = blockedGemmF64(l21, rem, b, u12, rem);
      for (let i = 0; i < rem; i++) {
        const dst = (kEnd + i) * n + kEnd;
        const pOff = i * rem;
        for (let j = 0; j < rem; j++) {
          W[dst + j] -= prod[pOff + j];
        }
      }
    }
  }
}

/**
 * Perform LU decomposition with partial pivoting on a square `DenseMatrix`.
 *
 * Implements Doolittle's algorithm in compact form: the working array stores
 * L below the diagonal (unit diagonal implicit) and U on and above it.
 * When `n >= 256` and the WASM multiply backend is active, uses a right-looking
 * blocked variant whose trailing Schur complement updates dispatch through the
 * synchronous WASM SIMD GEMM.
 *
 * @throws {Error} if `A` is not square.
 * @throws {Error} if `A` is singular (zero pivot encountered).
 */
export function lu(A: DecompositionMatrixInput): LUResult {
  const dense = decompositionInputToDenseMatrix(A);
  const n = dense.rows;
  if (dense.cols !== n) {
    throw notSquareError(`lu: matrix must be square (got ${dense.rows}×${dense.cols})`);
  }

  // Working copy in row-major order. We overwrite this in place with the
  // compact LU factorisation (L below diagonal, U on and above diagonal).
  // `toFloat64Array()` already returns a fresh copy, so no second copy is needed.
  const W = dense.toFloat64Array();

  const perm = new Array<number>(n);
  for (let i = 0; i < n; i++) perm[i] = i;

  if (shouldUseBlockedWasm(n)) {
    luBlockedInPlace(W, perm, n);
  } else {
    for (let k = 0; k < n; k++) {
      // --- Partial pivot: find the row with the largest absolute value in column k ---
      let pivotRow = k;
      let pivotVal = Math.abs(W[k * n + k]);
      for (let i = k + 1; i < n; i++) {
        const v = Math.abs(W[i * n + k]);
        if (v > pivotVal) {
          pivotVal = v;
          pivotRow = i;
        }
      }

      if (pivotVal === 0) {
        throw new NumericError({
          reason: 'singular',
          fn: 'lu',
          message: 'lu: matrix is singular (zero pivot encountered)',
        });
      }

      // --- Swap rows in W and perm ---
      if (pivotRow !== k) {
        for (let j = 0; j < n; j++) {
          const tmp = W[k * n + j];
          W[k * n + j] = W[pivotRow * n + j];
          W[pivotRow * n + j] = tmp;
        }
        const tmpP = perm[k];
        perm[k] = perm[pivotRow];
        perm[pivotRow] = tmpP;
      }

      // --- Eliminate below the pivot ---
      const pivot = W[k * n + k];
      for (let i = k + 1; i < n; i++) {
        const factor = W[i * n + k] / pivot;
        W[i * n + k] = factor; // store L[i,k] (unit diagonal is implicit)
        for (let j = k + 1; j < n; j++) {
          W[i * n + j] -= factor * W[k * n + j];
        }
      }
    }
  }

  // --- Extract L (unit lower-triangular) and U (upper-triangular) ---
  const lData = new Float64Array(n * n);
  const uData = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    lData[i * n + i] = 1; // unit diagonal
    for (let j = 0; j < i; j++) {
      lData[i * n + j] = W[i * n + j];
    }
    for (let j = i; j < n; j++) {
      uData[i * n + j] = W[i * n + j];
    }
  }

  return {
    L: new DenseMatrix(n, n, lData),
    U: new DenseMatrix(n, n, uData),
    P: perm,
  };
}

/**
 * Solve the dense linear system `A · x = b` using a precomputed LU factorisation
 * (from {@link lu}), where `P · A = L · U`.
 *
 * Applies the row permutation to `b` (`(P·b)[i] = b[P[i]]`), forward-substitutes
 * the unit-lower-triangular `L`, then back-substitutes the upper-triangular `U`.
 * Each call is O(n²), so factor **once** with `lu()` and call `luSolve` repeatedly
 * to solve many right-hand sides against the same matrix — the pattern the stiff
 * Rosenbrock/RODAS ODE steps use (the iteration matrix is solved against 3–6
 * successive RHS per step).
 *
 * @param fac An `LUResult` produced by {@link lu}.
 * @param b   Right-hand side vector of length `n` (`number[]` or `Float64Array`).
 * @returns   The solution vector `x` as a `number[]` of length `n`.
 * @throws {Error} if `b.length` does not equal the factor dimension `n`.
 */
export function luSolve(fac: LUResult, b: ArrayLike<number>): number[] {
  const n = fac.P.length;
  if (b.length !== n) {
    throw new Error(
      `luSolve: right-hand side length ${b.length} does not match factor dimension ${n}`
    );
  }
  const L = fac.L.toFloat64Array();
  const U = fac.U.toFloat64Array();
  const P = fac.P;

  // Forward substitution: L·y = P·b (L is unit lower-triangular, so no diagonal division).
  const y = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let s = b[P[i]];
    for (let k = 0; k < i; k++) s -= L[i * n + k] * y[k];
    y[i] = s;
  }

  // Back substitution: U·x = y.
  const x = new Array<number>(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i];
    for (let k = i + 1; k < n; k++) s -= U[i * n + k] * x[k];
    x[i] = s / U[i * n + i];
  }
  return x;
}
