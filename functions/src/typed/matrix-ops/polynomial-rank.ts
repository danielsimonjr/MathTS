import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { cloneRows as cloneMatrix, multiplyRows as matMul, assertSquare } from './helpers.js';
import { svd } from '@danielsimonjr/mathts-matrix';

type f64 = number;
type i32 = number;

/** Compute trace of a square matrix. */
function trace(A: number[][]): f64 {
  let t = 0;
  for (let i = 0; i < A.length; i++) t += A[i][i];
  return t;
}

// =============================================================================
// 1. Characteristic Polynomial — Faddeev-LeVerrier Algorithm
// =============================================================================

/**
 * Compute the characteristic polynomial of a square matrix.
 *
 * Returns coefficients of det(A - lambda*I) in ascending power order:
 * [c0, c1, ..., cn] represents c0 + c1*lambda + ... + cn*lambda^n.
 *
 * Uses the Faddeev-LeVerrier algorithm which computes the coefficients
 * from traces of successive matrix powers, achieving O(n^4) complexity.
 *
 * @param AInput - Square matrix (n x n)
 * @returns Coefficient array of length n+1 (ascending power order)
 *
 * @example
 * // Matrix [[2,1],[1,2]] has char poly lambda^2 - 4*lambda + 3
 * characteristicPolynomial([[2,1],[1,2]]) // => [3, -4, 1]
 */
export function characteristicPolynomial(AInput: NativeMatrixInput<number[][]>): number[] {
  const A: number[][] = nativeMatrixRows(AInput);
  const n = assertSquare(A, 'characteristicPolynomial');

  // coeffs[k] is the coefficient of lambda^k
  const coeffs = new Array(n + 1).fill(0);
  coeffs[n] = 1; // leading coefficient is always 1 (monic)

  // M_k tracks the intermediate matrix: M_1 = A, M_k = A * (M_{k-1} + c_{n-k+1} * I)
  let M = cloneMatrix(A);

  for (let k = 1; k <= n; k++) {
    const tr = trace(M);
    coeffs[n - k] = -tr / k;

    if (k < n) {
      // M = A * (M + coeffs[n-k] * I)
      const shifted = cloneMatrix(M);
      for (let i = 0; i < n; i++) {
        shifted[i][i] += coeffs[n - k];
      }
      M = matMul(A, shifted);
    }
  }

  return coeffs;
}

// =============================================================================
// 2. Row Reduce (RREF) — Gauss-Jordan Elimination
// =============================================================================

/**
 * Compute the reduced row echelon form (RREF) of a matrix.
 *
 * Uses Gauss-Jordan elimination with partial pivoting for numerical
 * stability. The result has leading 1s in each pivot column and zeros
 * in all other entries of pivot columns.
 *
 * @param AInput - Matrix (m x n), not modified in place
 * @param tol - Optional absolute tolerance for zero detection in the RREF. When
 *   omitted, the rank counts singular values above `S.max() * max(m, n) * eps`,
 *   matching `numpy.linalg.matrix_rank`.
 * @returns RREF matrix (m x n)
 *
 * @example
 * rowReduce([[1,2,3],[4,5,6],[7,8,9]])
 * // => [[1,0,-1],[0,1,2],[0,0,0]]
 */
export function rowReduce(AInput: NativeMatrixInput<number[][]>, tol: f64 = 1e-10): number[][] {
  const A: number[][] = nativeMatrixRows(AInput);
  const m = A.length;
  if (m === 0) return [];
  const n = A[0].length;
  const M = cloneMatrix(A);

  let pivotRow = 0;

  for (let col = 0; col < n && pivotRow < m; col++) {
    // Find pivot: row with largest absolute value in this column
    let maxRow = pivotRow;
    let maxVal = Math.abs(M[pivotRow][col]);
    for (let row = pivotRow + 1; row < m; row++) {
      if (Math.abs(M[row][col]) > maxVal) {
        maxVal = Math.abs(M[row][col]);
        maxRow = row;
      }
    }

    if (maxVal < tol) continue; // skip column if all entries are ~0

    // Swap rows
    if (maxRow !== pivotRow) {
      [M[pivotRow], M[maxRow]] = [M[maxRow], M[pivotRow]];
    }

    // Scale pivot row to have leading 1
    const scale = M[pivotRow][col];
    for (let j = col; j < n; j++) {
      M[pivotRow][j] /= scale;
    }

    // Eliminate all other rows in this column
    for (let row = 0; row < m; row++) {
      if (row === pivotRow) continue;
      const factor = M[row][col];
      if (Math.abs(factor) < tol) continue;
      for (let j = col; j < n; j++) {
        M[row][j] -= factor * M[pivotRow][j];
      }
    }

    pivotRow++;
  }

  // Clean near-zero values
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (Math.abs(M[i][j]) < tol) M[i][j] = 0;
    }
  }

  return M;
}

// =============================================================================
// 3. Matrix Rank (via RREF)
// =============================================================================

/**
 * Compute the rank of a matrix using RREF.
 *
 * The rank is the number of nonzero rows in the reduced row echelon form,
 * which equals the number of pivot columns.
 *
 * @param AInput - Matrix (m x n)
 * @param tol - Optional absolute tolerance for zero detection in the RREF. When
 *   omitted, the rank counts singular values above `S.max() * max(m, n) * eps`,
 *   matching `numpy.linalg.matrix_rank`.
 * @returns Rank (number of linearly independent rows/columns)
 *
 * @example
 * matrixRank([[1,2],[2,4]]) // => 1
 * matrixRank([[1,0],[0,1]]) // => 2
 */
export function matrixRank(AInput: NativeMatrixInput<number[][]>, tol?: f64): i32 {
  const A: number[][] = nativeMatrixRows(AInput);
  if (tol === undefined) {
    // NumPy convention: count singular values above S.max() * max(m, n) * eps (#1601).
    const m = A.length;
    const cols = m > 0 ? A[0].length : 0;
    if (m === 0 || cols === 0) return 0;
    const S = svd(A).S;
    const sMax = S.reduce((acc, s) => Math.max(acc, Math.abs(s)), 0);
    const cutoff = sMax * Math.max(m, cols) * Number.EPSILON;
    return S.filter((s) => s > cutoff).length;
  }
  const rref = rowReduce(A, tol);
  let r = 0;
  for (let i = 0; i < rref.length; i++) {
    let nonzero = false;
    for (let j = 0; j < rref[i].length; j++) {
      if (Math.abs(rref[i][j]) > tol) {
        nonzero = true;
        break;
      }
    }
    if (nonzero) r++;
  }
  return r;
}
