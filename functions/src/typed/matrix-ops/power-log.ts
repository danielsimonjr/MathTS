import { NumericError } from '@danielsimonjr/mathts-core/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { eig } from '@danielsimonjr/mathts-matrix';
import {
  cloneRows as cloneMatrix,
  identityRows as eye,
  multiplyRows as matMul,
  assertSquare,
} from './helpers.js';

type f64 = number;
type i32 = number;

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
