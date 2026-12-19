import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import {
  eig,
  svd,
  cholesky as matrixCholesky,
  decompositionInputToNestedArray,
  type DecompositionMatrixInput,
  DenseMatrix,
  transposeNestedArray as transpose,
} from '@danielsimonjr/mathts-matrix';
import {
  cloneRows as cloneMatrix,
  identityRows as eye,
  multiplyRows as matMul,
  assertSquare,
} from './helpers.js';
import { matrixRank, rowReduce } from './polynomial-rank.js';

type f64 = number;
type i32 = number;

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
