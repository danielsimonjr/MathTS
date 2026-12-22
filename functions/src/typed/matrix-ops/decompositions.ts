import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import {
  jordanDecomposition,
  svd,
  transposeNestedArray as transpose,
} from '@danielsimonjr/mathts-matrix';
import {
  cloneRows as cloneMatrix,
  identityRows as eye,
  multiplyRows as matMul,
  assertSquare,
} from './helpers.js';

export {
  cholesky,
  type CholeskyResult,
  type CholeskyUpperArrayResult,
} from '@danielsimonjr/mathts-matrix/internal';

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
  assertSquare(A, 'jordanForm');
  const { J, P } = jordanDecomposition(A);
  return { J, P };
}
