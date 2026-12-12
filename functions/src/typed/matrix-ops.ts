/**
 * Typed Matrix Operations
 *
 * Advanced matrix operations including characteristic polynomial,
 * row reduction (RREF), Cholesky decomposition, Hessenberg form,
 * matrix power/log, polar decomposition, and Jordan form.
 *
 * All functions operate on number[][] (nested arrays) for consistency
 * with the rest of the typed functions layer. SVD and eigendecomposition
 * are delegated to @danielsimonjr/mathts-matrix when needed.
 *
 * @packageDocumentation
 */

import { NumericError } from '@danielsimonjr/mathts-core/internal';
import { nativeMatrixRows, type NativeMatrixInput } from '../matrix/native-matrix-rows.js';
import {
  eig,
  svd,
  cholesky as matrixCholesky,
  decompositionInputToNestedArray,
  type DecompositionMatrixInput,
  cond as matrixCond,
  norm2 as matrixNorm2,
  normFro as matrixNormFro,
  lowRankApprox as matrixLowRankApprox,
  singularValues as matrixSingularValues,
  matrixPinv,
  type PinvOptions,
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
  matMul as denseMatMul,
  transposeNestedArray as transpose,
} from '@danielsimonjr/mathts-matrix';
import { mathTyped, BigNumber, Complex, Fraction } from '@danielsimonjr/mathts-core';
import { factoryScope } from '../shared/scope.js';
import {
  collectionSize,
  isNumberMatrix,
  squareOrder,
  sparseToArray,
  type SparseLike,
} from './number-matrix.js';
import { arraySize } from '../utils/array.js';
import { denseOfSize, sparseOfSize } from '../shared/matrix-bridge.js';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';

// =============================================================================
// AssemblyScript-Compatible Type Aliases
// =============================================================================

type f64 = number;
type i32 = number;

// =============================================================================
// Internal Helpers
// =============================================================================

/** Clone a matrix (deep copy). */
function cloneMatrix(A: number[][]): number[][] {
  return A.map((r) => [...r]);
}

/** Create an n x n identity matrix. */
function eye(n: i32): number[][] {
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );
}

/**
 * Multiply two matrices A (m x p) and B (p x n) -> (m x n), synchronously at every size.
 * The kernel is the dense loop of the matrix package, which skips zero multipliers.
 */
function matMul(A: number[][], B: number[][]): number[][] {
  return denseMatMul(A, B);
}

/** Compute trace of a square matrix. */
function trace(A: number[][]): f64 {
  let t = 0;
  for (let i = 0; i < A.length; i++) t += A[i][i];
  return t;
}

/** Assert that A is square, return dimension n. */
function assertSquare(A: number[][], name: string): i32 {
  const m = A.length;
  if (m === 0) throw new Error(`${name}: empty matrix`);
  const n = A[0].length;
  if (m !== n) throw notSquareError(`${name}: matrix must be square (got ${m}x${n})`);
  return n;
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
 * @param tol - Tolerance for zero detection (default 1e-10)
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
 * @param tol - Tolerance for zero detection (default 1e-10)
 * @returns Rank (number of linearly independent rows/columns)
 *
 * @example
 * matrixRank([[1,2],[2,4]]) // => 1
 * matrixRank([[1,0],[0,1]]) // => 2
 */
export function matrixRank(AInput: NativeMatrixInput<number[][]>, tol: f64 = 1e-10): i32 {
  const A: number[][] = nativeMatrixRows(AInput);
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

// =============================================================================
// 5. Hessenberg Form — Householder Reduction
// =============================================================================

/**
 * Result of Hessenberg reduction.
 */
export interface HessenbergResult {
  /** Upper Hessenberg matrix H */
  H: number[][];
  /** Orthogonal transformation matrix Q such that A = Q * H * Q^T */
  Q: number[][];
}

/**
 * Reduce a square matrix to upper Hessenberg form using Householder reflections.
 *
 * Computes Q and H such that A = Q * H * Q^T, where H is upper Hessenberg
 * (zero below the first subdiagonal) and Q is orthogonal.
 *
 * @param AInput - Square matrix (n x n)
 * @returns Object with H (Hessenberg) and Q (orthogonal)
 *
 * @example
 * const { H, Q } = hessenbergForm([[1,2,3],[4,5,6],[7,8,9]]);
 * // H is upper Hessenberg, Q is orthogonal, A = Q * H * Q^T
 */
export function hessenbergForm(AInput: NativeMatrixInput<number[][]>): HessenbergResult {
  const A: number[][] = nativeMatrixRows(AInput);
  const n = assertSquare(A, 'hessenbergForm');
  const H = cloneMatrix(A);
  const Q = eye(n);

  for (let k = 0; k < n - 2; k++) {
    // Extract column below diagonal
    const x: number[] = [];
    for (let i = k + 1; i < n; i++) {
      x.push(H[i][k]);
    }

    // Compute Householder vector
    const len = x.length;
    // Build the vector from x / max|x|. The reflector does not change, the squares
    // cannot overflow or underflow, and no absolute threshold skips a small column
    // (#1199). Only an exact zero column skips. A NaN or an infinity propagates.
    let m = 0;
    for (let i = 0; i < len; i++) m = Math.max(m, Math.abs(x[i]));
    if (m === 0) continue;
    const v = x.map((t) => t / m);
    let normX = 0;
    for (let i = 0; i < len; i++) normX += v[i] * v[i];
    normX = Math.sqrt(normX);
    v[0] += (v[0] >= 0 ? 1 : -1) * normX;

    // normV >= 1 because |v[0]| >= normX >= 1.
    let normV = 0;
    for (let i = 0; i < len; i++) normV += v[i] * v[i];
    const beta = 2.0 / normV;

    // Apply P*H (left multiplication): H[k+1:n, k:n] -= beta * v * (v^T * H[k+1:n, k:n])
    for (let j = k; j < n; j++) {
      let dot = 0;
      for (let i = 0; i < len; i++) {
        dot += v[i] * H[k + 1 + i][j];
      }
      for (let i = 0; i < len; i++) {
        H[k + 1 + i][j] -= beta * v[i] * dot;
      }
    }

    // Apply H*P (right multiplication): H[0:n, k+1:n] -= beta * (H[0:n, k+1:n] * v) * v^T
    for (let i = 0; i < n; i++) {
      let dot = 0;
      for (let j = 0; j < len; j++) {
        dot += H[i][k + 1 + j] * v[j];
      }
      for (let j = 0; j < len; j++) {
        H[i][k + 1 + j] -= beta * dot * v[j];
      }
    }

    // Accumulate Q = Q * P: Q[0:n, k+1:n] -= beta * (Q[0:n, k+1:n] * v) * v^T
    for (let i = 0; i < n; i++) {
      let dot = 0;
      for (let j = 0; j < len; j++) {
        dot += Q[i][k + 1 + j] * v[j];
      }
      for (let j = 0; j < len; j++) {
        Q[i][k + 1 + j] -= beta * dot * v[j];
      }
    }
  }

  // Clean up entries below subdiagonal
  for (let i = 2; i < n; i++) {
    for (let j = 0; j < i - 1; j++) {
      H[i][j] = 0;
    }
  }

  return { H, Q };
}

// =============================================================================
// 6. Matrix Power — Repeated Squaring / Eigendecomposition
// =============================================================================

/**
 * Compute a matrix raised to an integer or fractional power.
 *
 * For non-negative integers: uses binary exponentiation (repeated squaring).
 * For p = -1: computes the matrix inverse via Gauss-Jordan elimination.
 * For negative integers: computes inverse then raises to |p|.
 * For fractional p: uses eigendecomposition A = V * diag(lambda) * V^{-1},
 * then A^p = V * diag(lambda^p) * V^{-1}.
 *
 * @param AInput - Square matrix (n x n)
 * @param p - Exponent (integer or fractional)
 * @returns A^p as an n x n matrix
 *
 * @example
 * matrixPower([[1,1],[0,1]], 3) // => [[1,3],[0,1]]
 * matrixPower([[4,0],[0,9]], 0.5) // => [[2,0],[0,3]]
 */
export function matrixPower(AInput: NativeMatrixInput<number[][]>, p: f64): number[][] {
  const A: number[][] = nativeMatrixRows(AInput);
  const n = assertSquare(A, 'matrixPower');

  // p = 0 -> identity
  if (p === 0) return eye(n);

  // p = 1 -> copy
  if (p === 1) return cloneMatrix(A);

  // Check if integer
  const isInt = Number.isInteger(p);

  if (isInt && p > 0) {
    return matPowBySquaring(A, p);
  }

  if (isInt && p < 0) {
    const inv = matrixInverse(A);
    if (p === -1) return inv;
    return matPowBySquaring(inv, -p);
  }

  // Fractional power via eigendecomposition
  return matPowFractional(A, p);
}

/** Binary exponentiation for positive integer power. */
function matPowBySquaring(A: number[][], p: i32): number[][] {
  const n = A.length;
  let result = eye(n);
  let base = cloneMatrix(A);
  let exp = p;

  while (exp > 0) {
    if (exp & 1) {
      result = matMul(result, base);
    }
    base = matMul(base, base);
    exp >>= 1;
  }

  return result;
}

/** Matrix inverse via Gauss-Jordan elimination. */
function matrixInverse(A: number[][]): number[][] {
  const n = A.length;
  // Augment [A | I]
  const M = A.map((row, i) => {
    const augmented = new Array(2 * n).fill(0);
    for (let j = 0; j < n; j++) augmented[j] = row[j];
    augmented[n + i] = 1;
    return augmented;
  });

  for (let col = 0; col < n; col++) {
    // Partial pivoting
    let maxRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(M[row][col]) > maxVal) {
        maxVal = Math.abs(M[row][col]);
        maxRow = row;
      }
    }
    if (maxVal < 1e-15)
      throw new NumericError({
        reason: 'singular',
        fn: 'matrixPower',
        message: 'matrixPower: singular matrix cannot be inverted',
      });
    if (maxRow !== col) [M[col], M[maxRow]] = [M[maxRow], M[col]];

    const scale = M[col][col];
    for (let j = 0; j < 2 * n; j++) M[col][j] /= scale;

    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = M[row][col];
      for (let j = 0; j < 2 * n; j++) {
        M[row][j] -= factor * M[col][j];
      }
    }
  }

  return M.map((row) => row.slice(n));
}

/** Fractional power via eigendecomposition. */
function matPowFractional(A: number[][], p: f64): number[][] {
  const n = A.length;
  const { values, vectors } = eig(A, { computeVectors: true });

  // Check for complex eigenvalues (cannot raise to fractional power in reals)
  for (const v of values) {
    if (Math.abs(v.im) > 1e-10) {
      throw new Error('matrixPower: fractional power with complex eigenvalues not supported');
    }
    if (v.re < 0 && !Number.isInteger(p)) {
      throw new Error(
        'matrixPower: fractional power of matrix with negative eigenvalues not supported'
      );
    }
  }

  // V is stored as rows of eigenvectors; we need columns
  const V = vectors;
  const Vinv = matrixInverse(V);

  // D^p
  const Dp = eye(n);
  for (let i = 0; i < n; i++) {
    Dp[i][i] = Math.pow(values[i].re, p);
  }

  // A^p = V * D^p * V^{-1}
  return matMul(matMul(V, Dp), Vinv);
}

// =============================================================================
// 7. Matrix Logarithm
// =============================================================================

/**
 * Compute the matrix logarithm.
 *
 * For matrices near the identity, uses the Padé approximant of log(I + X)
 * with inverse scaling and squaring. For general matrices, uses eigendecomposition:
 * log(A) = V * diag(log(lambda_i)) * V^{-1}.
 *
 * @param AInput - Square matrix with positive real eigenvalues
 * @returns log(A) as an n x n matrix
 *
 * @example
 * // log(exp([[0,1],[0,0]])) should recover [[0,1],[0,0]]
 * matrixLog([[1,1],[0,1]]) // => [[0,1],[0,0]]
 */
export function matrixLog(AInput: NativeMatrixInput<number[][]>): number[][] {
  const A: number[][] = nativeMatrixRows(AInput);
  assertSquare(A, 'matrixLog');

  // Use inverse scaling and squaring: repeatedly take square roots
  // until A^(1/2^s) is close to I, then use Taylor series, then scale back.
  return matLogScalingSquaring(A);
}

/** Matrix logarithm via inverse scaling and squaring + Taylor series. */
function matLogScalingSquaring(A: number[][]): number[][] {
  const n = A.length;

  // Inverse scaling: repeatedly take square roots until A^(1/2^s) is close to I
  let M = cloneMatrix(A);
  let numSquares = 0;
  const maxSquares = 64;

  while (numSquares < maxSquares) {
    let normDiff = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const diff = M[i][j] - (i === j ? 1 : 0);
        normDiff = Math.max(normDiff, Math.abs(diff));
      }
    }
    if (normDiff < 0.25) break;
    M = matrixSqrtNewton(M);
    numSquares++;
  }

  // Taylor series: log(I + X) = X - X^2/2 + X^3/3 - ...
  const X: number[][] = cloneMatrix(M);
  for (let i = 0; i < n; i++) X[i][i] -= 1;

  const logM = cloneMatrix(X);
  let Xk = cloneMatrix(X);
  const terms = 20;
  for (let k = 2; k <= terms; k++) {
    Xk = matMul(Xk, X);
    const sign = k % 2 === 0 ? -1 : 1;
    // Check if Xk is negligible
    let normXk = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        normXk = Math.max(normXk, Math.abs(Xk[i][j]));
      }
    }
    if (normXk < 1e-16) break;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        logM[i][j] += (sign / k) * Xk[i][j];
      }
    }
  }

  // Undo scaling: multiply by 2^numSquares
  const scale = Math.pow(2, numSquares);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      logM[i][j] *= scale;
    }
  }

  return logM;
}

/**
 * Square root of a matrix via Newton iteration (product form).
 * Uses Y_{k+1} = 0.5 * (Y_k + A * Y_k^{-1}) starting from Y_0 = A.
 * Falls back to eigendecomposition-based sqrt if Newton fails.
 */
function matrixSqrtNewton(A: number[][]): number[][] {
  const n = A.length;

  // Try Newton iteration: Y_{k+1} = 0.5 * (Y_k + A * Y_k^{-1})
  let Y = cloneMatrix(A);

  for (let iter = 0; iter < 100; iter++) {
    let Yinv: number[][];
    try {
      Yinv = matrixInverse(Y);
    } catch {
      // Y is singular — fall back to eigendecomposition
      return matrixSqrtEig(A);
    }

    const AYinv = matMul(A, Yinv);
    const Ynew = Array.from({ length: n }, () => new Array(n).fill(0));

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        Ynew[i][j] = (Y[i][j] + AYinv[i][j]) / 2;
      }
    }

    let diff = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        diff = Math.max(diff, Math.abs(Ynew[i][j] - Y[i][j]));
      }
    }

    Y = Ynew;
    if (diff < 1e-14) break;
  }

  return Y;
}

/** Square root via eigendecomposition (fallback for singular/defective matrices). */
function matrixSqrtEig(A: number[][]): number[][] {
  const n = A.length;
  const { values, vectors } = eig(A, { computeVectors: true });

  for (const v of values) {
    if (Math.abs(v.im) > 1e-10 || v.re < 0) {
      throw new Error('matrixLog: cannot compute square root — negative or complex eigenvalues');
    }
  }

  const V = vectors;
  let Vinv: number[][];
  try {
    Vinv = matrixInverse(V);
  } catch {
    // Defective matrix — use series expansion for sqrt(I + X) where X = A - I
    // sqrt(I + X) ≈ I + X/2 - X^2/8 + X^3/16 - ...
    const X = cloneMatrix(A);
    for (let i = 0; i < n; i++) X[i][i] -= 1;
    const result = eye(n);
    let Xk = eye(n);
    const coeffs = [1, 0.5, -1 / 8, 1 / 16, -5 / 128, 7 / 256, -21 / 1024];
    for (let k = 1; k < coeffs.length; k++) {
      Xk = matMul(Xk, X);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          result[i][j] += coeffs[k] * Xk[i][j];
        }
      }
    }
    return result;
  }

  const D = eye(n);
  for (let i = 0; i < n; i++) {
    D[i][i] = Math.sqrt(values[i].re);
  }

  return matMul(matMul(V, D), Vinv);
}

// =============================================================================
// 8. Polar Decomposition — via SVD
// =============================================================================

/**
 * Result of polar decomposition.
 */
export interface PolarResult {
  /** Unitary factor U (orthogonal for real matrices) */
  U: number[][];
  /** Positive semi-definite factor P */
  P: number[][];
}

/**
 * Compute the polar decomposition A = U * P.
 *
 * U is unitary (orthogonal for real matrices) and P is symmetric positive
 * semi-definite. Computed via SVD: if A = W*S*V^T, then U = W*V^T and P = V*S*V^T.
 *
 * @param AInput - Square matrix (n x n)
 * @returns Object with U (unitary) and P (positive semi-definite)
 *
 * @example
 * const { U, P } = polarDecomposition([[1,0],[0,2]]);
 * // U is identity (or close), P = [[1,0],[0,2]]
 */
export function polarDecomposition(AInput: NativeMatrixInput<number[][]>): PolarResult {
  const A: number[][] = nativeMatrixRows(AInput);
  const n = assertSquare(A, 'polarDecomposition');

  const { U: W, S, V } = svd(A);

  // U_polar = W * V^T
  const Vt = transpose(V);
  const Upolar = matMul(W, Vt);

  // P = V * S * V^T
  const Smat = eye(n);
  for (let i = 0; i < Math.min(S.length, n); i++) {
    Smat[i][i] = S[i];
  }
  const P = matMul(matMul(V, Smat), Vt);

  return { U: Upolar, P };
}

// =============================================================================
// 9. Jordan Normal Form
// =============================================================================

/**
 * Result of Jordan decomposition.
 */
export interface JordanResult {
  /** Jordan normal form matrix J */
  J: number[][];
  /** Transformation matrix P such that A = P * J * P^{-1} */
  P: number[][];
}

/**
 * Compute the Jordan normal form of a square matrix.
 *
 * For matrices with distinct eigenvalues, this is simply the diagonal
 * matrix of eigenvalues. For repeated eigenvalues, Jordan blocks are
 * formed by analyzing the null spaces of (A - lambda*I)^k.
 *
 * Note: This implementation works best for matrices with real eigenvalues
 * and reasonably well-conditioned eigenvectors. For matrices with complex
 * eigenvalues, only the real parts are used.
 *
 * @param AInput - Square matrix (n x n)
 * @returns Object with J (Jordan form) and P (transformation matrix)
 *
 * @example
 * // Diagonal matrix with distinct eigenvalues
 * jordanForm([[2,0],[0,3]]) // => { J: [[2,0],[0,3]], P: ... }
 */
export function jordanForm(AInput: NativeMatrixInput<number[][]>): JordanResult {
  const A: number[][] = nativeMatrixRows(AInput);
  const n = assertSquare(A, 'jordanForm');
  const { values, vectors } = eig(A, { computeVectors: true });

  // Group eigenvalues by value (cluster nearby eigenvalues)
  const tol = 1e-8;
  const clusters: { value: f64; indices: i32[] }[] = [];

  for (let i = 0; i < values.length; i++) {
    const re = values[i].re;
    let found = false;
    for (const cluster of clusters) {
      if (Math.abs(cluster.value - re) < tol) {
        cluster.indices.push(i);
        found = true;
        break;
      }
    }
    if (!found) {
      clusters.push({ value: re, indices: [i] });
    }
  }

  // Sort clusters by eigenvalue
  clusters.sort((a, b) => a.value - b.value);

  // Build Jordan form
  const J: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  const Pcols: number[][] = []; // columns of P

  let pos = 0;
  for (const cluster of clusters) {
    const lambda = cluster.value;
    const algebraicMult = cluster.indices.length;

    // Compute geometric multiplicity: dim(null(A - lambda*I))
    const AminusLI = cloneMatrix(A);
    for (let i = 0; i < n; i++) AminusLI[i][i] -= lambda;

    const geoMult = n - matrixRankInternal(AminusLI, tol);

    if (geoMult >= algebraicMult) {
      // All eigenvectors exist — diagonal block
      for (let k = 0; k < algebraicMult; k++) {
        J[pos + k][pos + k] = lambda;
        Pcols.push(vectors[cluster.indices[k]]);
      }
    } else {
      // Need Jordan blocks — find generalized eigenvectors
      const blocks = buildJordanBlocks(A, lambda, algebraicMult, geoMult, n, tol);
      for (const block of blocks) {
        for (let k = 0; k < block.size; k++) {
          J[pos + k][pos + k] = lambda;
          if (k < block.size - 1) {
            J[pos + k][pos + k + 1] = 1; // superdiagonal 1s
          }
          Pcols.push(block.vectors[k]);
        }
        pos += block.size;
      }
      continue; // pos already advanced
    }

    pos += algebraicMult;
  }

  // Assemble P from columns
  const P = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (j < Pcols.length ? Pcols[j][i] : i === j ? 1 : 0))
  );

  return { J, P };
}

/**
 * Rank used by the Jordan-form null-space walk.
 *
 * The old body counted nonzero rows of `rowReduce` the same way as
 * {@link matrixRank} (one increment per row that holds an entry above `tol`).
 * Both live in this file, so the second copy delegates.
 */
function matrixRankInternal(A: number[][], tol: f64): i32 {
  return matrixRank(A, tol);
}

/** Build Jordan blocks for a repeated eigenvalue. */
function buildJordanBlocks(
  A: number[][],
  lambda: f64,
  algebraicMult: i32,
  geoMult: i32,
  n: i32,
  tol: f64
): Array<{ size: i32; vectors: number[][] }> {
  // Compute null spaces of (A - lambda*I)^k for increasing k
  const AminusLI = cloneMatrix(A);
  for (let i = 0; i < n; i++) AminusLI[i][i] -= lambda;

  const nullDims: i32[] = [];
  let power = eye(n);
  for (let k = 1; k <= algebraicMult; k++) {
    power = matMul(power, AminusLI);
    const nullDim = n - matrixRankInternal(power, tol);
    nullDims.push(nullDim);
    if (nullDim >= algebraicMult) break;
  }

  // Determine block sizes from null space dimensions
  // nullDims[k-1] = sum of min(blockSize, k) across all blocks
  const blockSizes: i32[] = [];
  const numBlocks = geoMult;

  if (numBlocks === 1) {
    // Single Jordan block of size algebraicMult
    blockSizes.push(algebraicMult);
  } else {
    // Distribute: use differences of null space dimensions
    // Number of blocks of size >= k is nullDims[k] - nullDims[k-1]
    const sizes: i32[] = [];
    for (let k = 0; k < nullDims.length; k++) {
      const prevDim = k === 0 ? 0 : nullDims[k - 1];
      const newVectors = nullDims[k] - prevDim;
      for (let j = 0; j < newVectors; j++) {
        sizes.push(k + 1);
      }
    }
    // Take the correct number of blocks
    sizes.sort((a, b) => b - a);
    let remaining = algebraicMult;
    for (const s of sizes) {
      if (remaining <= 0) break;
      const size = Math.min(s, remaining);
      blockSizes.push(size);
      remaining -= size;
    }
    // Fill remaining if needed
    while (remaining > 0) {
      blockSizes.push(1);
      remaining--;
    }
  }

  // For each block, compute generalized eigenvectors
  const blocks: Array<{ size: i32; vectors: number[][] }> = [];
  for (const size of blockSizes) {
    const vecs: number[][] = [];
    // Start with a kernel vector
    const kernel = findKernelVector(AminusLI, n, tol);
    vecs.push(kernel);

    // Chain: solve (A - lambda*I) * v_{k+1} = v_k
    for (let k = 1; k < size; k++) {
      const v = solveApprox(AminusLI, vecs[k - 1], n);
      vecs.push(v);
    }

    // Reverse so the eigenvector comes first
    vecs.reverse();
    blocks.push({ size, vectors: vecs });
  }

  return blocks;
}

/** Find a vector in the kernel of A. */
function findKernelVector(A: number[][], n: i32, tol: f64): number[] {
  const rref = rowReduce(A, tol);

  // Find free columns (those without a pivot)
  const pivotCols = new Set<i32>();
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (Math.abs(rref[i][j]) > tol) {
        pivotCols.add(j);
        break;
      }
    }
  }

  // First free column
  let freeCol = -1;
  for (let j = 0; j < n; j++) {
    if (!pivotCols.has(j)) {
      freeCol = j;
      break;
    }
  }

  if (freeCol === -1) {
    // Fallback: return last column or unit vector
    const v = new Array(n).fill(0);
    v[n - 1] = 1;
    return v;
  }

  // Construct kernel vector from RREF
  const v = new Array(n).fill(0);
  v[freeCol] = 1;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (Math.abs(rref[i][j]) > tol) {
        // This is the pivot column for row i
        v[j] = -rref[i][freeCol];
        break;
      }
    }
  }

  // Normalize
  let norm = 0;
  for (let i = 0; i < n; i++) norm += v[i] * v[i];
  norm = Math.sqrt(norm);
  if (norm > 1e-15) {
    for (let i = 0; i < n; i++) v[i] /= norm;
  }

  return v;
}

/** Least-squares approximate solve for A*x = b. */
function solveApprox(A: number[][], b: number[], n: i32): number[] {
  // Solve via A^T * A * x = A^T * b (normal equations)
  const At = transpose(A);
  const AtA = matMul(At, A);
  const Atb: number[] = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      Atb[i] += At[i][j] * b[j];
    }
  }

  // Regularize to avoid singularity
  for (let i = 0; i < n; i++) {
    AtA[i][i] += 1e-12;
  }

  // Solve via Gauss-Jordan
  const M = AtA.map((row, i) => [...row, Atb[i]]);
  for (let col = 0; col < n; col++) {
    let maxRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(M[row][col]) > maxVal) {
        maxVal = Math.abs(M[row][col]);
        maxRow = row;
      }
    }
    if (maxRow !== col) [M[col], M[maxRow]] = [M[maxRow], M[col]];
    const scale = M[col][col];
    if (Math.abs(scale) < 1e-30) continue;
    for (let j = 0; j <= n; j++) M[col][j] /= scale;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = M[row][col];
      for (let j = 0; j <= n; j++) M[row][j] -= factor * M[col][j];
    }
  }

  const x = M.map((row) => row[n]);

  // Normalize
  let norm = 0;
  for (let i = 0; i < n; i++) norm += x[i] * x[i];
  norm = Math.sqrt(norm);
  if (norm > 1e-15) {
    for (let i = 0; i < n; i++) x[i] /= norm;
  }

  return x;
}

// =============================================================================
// 10. Typed SVD-derived matrix operations (Slice 5.2)
// =============================================================================

/**
 * Compute the Moore-Penrose pseudoinverse of a DenseMatrix (Option A — Slice 4.2 primitive).
 *
 * Delegates to the DenseMatrix-based `matrixPinv` from `@danielsimonjr/mathts-matrix`,
 * which uses full SVD with `rcond · max(S)` singular-value thresholding.
 *
 * @example
 * const A = DenseMatrix.fromArray([[1,2],[3,4],[5,6]]);
 * const Ap = pinv(A);           // shape 2x3
 * const Ap2 = pinv(A, { rcond: 1e-6 });
 */
export const pinv = mathTyped('pinv', {
  // The pseudo-inverse of a nonzero scalar is its reciprocal; of zero, zero (mathjs). Each
  // scalar type keeps its type, so BigNumber and Fraction stay exact.
  number: (x: number): number => (x === 0 ? 0 : 1 / x),
  BigNumber: (x: BigNumber): BigNumber => (x.isZero() ? x : new BigNumber(1).divide(x)),
  Fraction: (x: Fraction): Fraction => (x.isZero() ? x : x.inverse()),
  Complex: complexPseudoInverse,
  // A native DenseMatrix goes to the SVD path. A boxed matrix (from `matrix()`) of numbers goes
  // to the same path and keeps its class; one with another entry type takes the generic path.
  DenseMatrix: (A: Parameters<typeof matrixPinv>[0]) =>
    isDenseMatrix(A) ? matrixPinv(A) : pinvBoxed(A),
  // A sparse matrix gives a sparse matrix of its own kind (mathjs), as `expm` does (#1264).
  SparseMatrix: pinvSparse,
  'DenseMatrix, Object': (A: Parameters<typeof matrixPinv>[0], opts: PinvOptions) =>
    isDenseMatrix(A) ? matrixPinv(A, opts) : pinvBoxed(A, opts),
  // Array in → Array out (mathjs convention). The size of the Array decides the shape of the
  // result, as for a matrix: `[]` gives `[]`, and a vector gives a vector.
  Array: (A: unknown[]) => pinvOfSize(A, arraySize(A)).data,
  'Array, Object': (A: unknown[], opts: PinvOptions) => pinvOfSize(A, arraySize(A), opts).data,
});

/**
 * The pseudo-inverse of a complex scalar: 0 for 0, else 1/z. Both parts are scaled by the larger
 * magnitude first, so |z|² neither overflows (z = 1e300 + 1e300i) nor underflows
 * (z = 1e-310i), as it does in the textbook z̄/|z|².
 *
 * @param z - The complex scalar.
 * @returns Its reciprocal, or 0 + 0i.
 */
function complexPseudoInverse(z: Complex): Complex {
  if (z.re === 0 && z.im === 0) return new Complex(0, 0);
  const s = Math.max(Math.abs(z.re), Math.abs(z.im));
  if (!Number.isFinite(s)) return new Complex(1, 0).divide(z);
  const a = z.re / s;
  const b = z.im / s;
  const d = a * a + b * b;
  return new Complex(a / d / s, -b / d / s);
}

/**
 * The pseudo-inverse of a boxed dense matrix (from `matrix()`), in the boxed class. The size
 * comes from `collectionSize`, because the nested entries of a matrix with a zero axis do not
 * show it.
 *
 * @param A - The boxed matrix.
 * @param opts - Options for a matrix of numbers.
 * @returns A boxed matrix of the size that {@link pinvOfSize} gives.
 */
function pinvBoxed(A: unknown, opts?: PinvOptions): unknown {
  const { data, size } = pinvOfSize(
    (A as { toArray(): unknown[] }).toArray(),
    collectionSize(A),
    opts
  );
  return denseOfSize(data, size);
}

/**
 * The nested pseudo-inverse of a matrix and its size. A 2-D argument of size m x n gives n x m.
 * A 1-D argument of length n is one row, and its result is the vector of length n (mathjs:
 * `pinv(matrix([3, 4]))` has size `[2]`). The size of the argument decides, never the entries.
 *
 * @param entries - The nested entries of the argument.
 * @param size - The size of the argument.
 * @param opts - Options for a matrix of numbers.
 * @returns The nested entries and the size of the pseudo-inverse.
 */
function pinvOfSize(
  entries: unknown[],
  size: readonly number[],
  opts?: PinvOptions
): { data: unknown[]; size: number[] } {
  if (size.length === 1) {
    const n = size[0];
    return { data: pinvData([entries], 1, n, opts).map((row) => row[0]), size: [n] };
  }
  const [rows, cols] = size;
  return { data: pinvData(entries as unknown[][], rows, cols, opts), size: [cols, rows] };
}

/**
 * The nested pseudo-inverse of a matrix. The size of the matrix decides the empty case: a matrix
 * with a zero axis holds no entry, `DenseMatrix.fromArray` holds no empty axis, and the result
 * is `cols` rows of no entry (so `[]` for a 3 x 0 matrix).
 *
 * @param nested - The nested entries of the matrix.
 * @param rows - Rows of the matrix.
 * @param cols - Columns of the matrix.
 * @param opts - Options for a matrix of numbers.
 * @returns The nested pseudo-inverse, `cols` x `rows`.
 * @throws TypeError when options come with an entry that is not a number.
 */
function pinvData(nested: unknown[][], rows: number, cols: number, opts?: PinvOptions): number[][] {
  if (rows * cols === 0) return Array.from({ length: cols }, () => []);
  if (isNumberMatrix(nested)) {
    return matrixPinv(DenseMatrix.fromArray(nested), opts).toArray() as number[][];
  }
  if (opts !== undefined) {
    throw new TypeError('pinv: the rcond option applies only to a matrix of numbers');
  }
  return genericPinv(nested) as number[][];
}

/**
 * The pseudo-inverse of a sparse matrix, as a sparse matrix of the same kind: the public CSR
 * `SparseMatrix` gives a `SparseMatrix`, and a boxed CSC matrix gives a boxed CSC matrix.
 *
 * @param A - A sparse matrix of either kind.
 * @returns The sparse pseudo-inverse, n x m for an m x n argument.
 */
function pinvSparse(A: SparseLike) {
  const [rows, cols] = collectionSize(A);
  const data = pinvData(sparseToArray(A), rows, cols);
  if (isSparseMatrix(A)) {
    return SparseMatrix.fromDense(
      rows * cols === 0 ? DenseMatrix.zeros(cols, rows) : DenseMatrix.fromArray(data)
    );
  }
  return sparseOfSize(data, [cols, rows]);
}

/**
 * The pseudo-inverse of a matrix with a non-number entry (Complex, Fraction or BigNumber).
 * The real SVD path cannot hold such an entry, so this path uses the mathjs rank
 * factorization, which uses the generic arithmetic (#1040).
 */
function genericPinv(A: unknown[][]): unknown {
  const factoryPinv = (factoryScope as { pinv?: (m: unknown[][]) => unknown }).pinv;
  if (typeof factoryPinv !== 'function') {
    throw new Error('pinv: the generic pinv factory is not registered');
  }
  return factoryPinv(A);
}

/**
 * Compute the condition number of a matrix (ratio σ_max / σ_min via SVD).
 *
 * Returns `Infinity` for singular or rank-deficient matrices.
 *
 * @example
 * cond([[1,0],[0,2]])  // => 2
 * cond([[1,2],[2,4]])  // => Infinity
 */
export const cond = mathTyped('cond', {
  Array: (A: number[][]) => matrixCond(A),
});

/**
 * Compute the spectral norm (2-norm) of a matrix — the largest singular value.
 *
 * @example
 * norm2([[3,0],[0,2]])  // => 3
 */
export const norm2 = mathTyped('norm2', {
  Array: (A: number[][]) => matrixNorm2(A),
});

/**
 * Compute the Frobenius norm of a matrix — `sqrt(sum(A_ij²))`.
 *
 * @example
 * normFro([[1,0],[0,1]])  // => sqrt(2) ≈ 1.414
 */
export const normFro = mathTyped('normFro', {
  Array: (A: number[][]) => matrixNormFro(A),
});

/**
 * Compute a rank-k approximation of a matrix using truncated SVD.
 *
 * Returns the best rank-k approximation in the Frobenius-norm sense:
 * `A_k = U[:, :k] * diag(S[:k]) * V[:, :k]^T`.
 *
 * @example
 * lowRankApprox([[1,2],[3,4],[5,6]], 1)
 */
export const lowRankApprox = mathTyped('lowRankApprox', {
  'Array, number': (A: number[][], k: number) => matrixLowRankApprox(A, k),
});

/**
 * Return the singular values of a matrix in descending order.
 *
 * The result has length `min(m, n)` and all values are non-negative.
 *
 * @example
 * singularValues([[3,0],[0,2]])  // => [3, 2]
 */
export const singularValues = mathTyped('singularValues', {
  Array: (A: number[][]) => matrixSingularValues(A),
});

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
