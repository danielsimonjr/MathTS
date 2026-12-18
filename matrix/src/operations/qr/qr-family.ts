/**
 * QR-family decompositions: LQ, RQ, QL
 *
 * Each is derived from the existing Gram-Schmidt `qr()` primitive in this
 * directory via the standard flip/transpose reductions (Golub & Van Loan,
 * *Matrix Computations*, §5.2):
 *
 *   - **LQ** (`A = L·Q`, L lower-triangular): `qr(Aᵀ)` transposed — no flips
 *     needed. If `Aᵀ = Q₁·R₁` then `A = R₁ᵀ·Q₁ᵀ`, so `L = R₁ᵀ`, `Q = Q₁ᵀ`.
 *   - **RQ** (`A = R·Q`, R upper-triangular): reverse `A`'s row order,
 *     transpose, run `qr()`, then un-flip the resulting factors.
 *   - **QL** (`A = Q·L`, L lower-triangular): reverse `A`'s column order,
 *     run `qr()`, then un-flip the resulting factors.
 *
 * All three share `qr()`'s reduced-QR convention: for an m×n input the thin
 * factor pairing is (m×k, k×n) with k = min(m, n).
 */

import { DenseMatrix } from '../../types/DenseMatrix.js';
import { decompositionInputToDenseMatrix, type DecompositionMatrixInput } from '../as-packed.js';
import { qr } from './qr.js';

/**
 * Result of the LQ decomposition, where A = L · Q.
 */
export interface LQResult {
  /** Lower-triangular (trapezoidal) factor. m × k, k = min(m, n). */
  L: DenseMatrix;
  /** Orthonormal-row factor (Q · Qᵀ = I). k × n. */
  Q: DenseMatrix;
}

/**
 * Result of the RQ decomposition, where A = R · Q.
 */
export interface RQResult {
  /** Upper-triangular (trapezoidal) factor. m × k, k = min(m, n). */
  R: DenseMatrix;
  /** Orthonormal-row factor (Q · Qᵀ = I). k × n. */
  Q: DenseMatrix;
}

/**
 * Result of the QL decomposition, where A = Q · L.
 */
export interface QLResult {
  /** Orthonormal-column factor (Qᵀ · Q = I). m × k, k = min(m, n). */
  Q: DenseMatrix;
  /** Lower-triangular (trapezoidal) factor. k × n. */
  L: DenseMatrix;
}

/** Reverse rows (axis 0) or columns (axis 1) of a dense matrix copy. */
export function flipDense(M: DenseMatrix, axis: 0 | 1): DenseMatrix {
  const m = M.rows;
  const n = M.cols;
  const src = M.toFloat64Array();
  const data = new Float64Array(m * n);
  if (axis === 0) {
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        data[i * n + j] = src[(m - 1 - i) * n + j];
      }
    }
  } else {
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        data[i * n + j] = src[i * n + (n - 1 - j)];
      }
    }
  }
  return new DenseMatrix(m, n, data);
}

/** Reverse the row order of `M`. */
function flipRows(M: DenseMatrix): DenseMatrix {
  return flipDense(M, 0);
}

/** Reverse the column order of `M`. */
function flipCols(M: DenseMatrix): DenseMatrix {
  return flipDense(M, 1);
}

/**
 * LQ decomposition: `A = L · Q` with `L` lower-triangular and `Q` having
 * orthonormal rows (`Q · Qᵀ = I`).
 */
export function lq(A: DecompositionMatrixInput): LQResult {
  const dense = decompositionInputToDenseMatrix(A);
  const { Q: Q1, R: R1 } = qr(dense.transpose(), { mode: 'reduced' });
  return { L: R1.transpose(), Q: Q1.transpose() };
}

/**
 * RQ decomposition: `A = R · Q` with `R` upper-triangular and `Q` having
 * orthonormal rows (`Q · Qᵀ = I`).
 */
export function rq(A: DecompositionMatrixInput): RQResult {
  const B = flipRows(decompositionInputToDenseMatrix(A)).transpose();
  const { Q: Q1, R: R1 } = qr(B, { mode: 'reduced' });
  const R = flipCols(flipRows(R1.transpose()));
  const Q = flipRows(Q1.transpose());
  return { R, Q };
}

/**
 * QL decomposition: `A = Q · L` with `Q` having orthonormal columns
 * (`Qᵀ · Q = I`) and `L` lower-triangular.
 */
export function ql(A: DecompositionMatrixInput): QLResult {
  const B = flipCols(decompositionInputToDenseMatrix(A));
  const { Q: Q1, R: R1 } = qr(B, { mode: 'reduced' });
  const L = flipCols(flipRows(R1));
  const Q = flipCols(Q1);
  return { Q, L };
}
