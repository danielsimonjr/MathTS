import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { eig, svd, transposeNestedArray as transpose } from '@danielsimonjr/mathts-matrix';
import {
  cloneRows as cloneMatrix,
  identityRows as eye,
  multiplyRows as matMul,
  assertSquare,
} from './helpers.js';
import { matrixRank } from './polynomial-rank.js';

type f64 = number;
type i32 = number;

export { cholesky, type CholeskyResult } from '@danielsimonjr/mathts-matrix/internal';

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

  const scale = Math.max(1, ...A.flat().map((x) => Math.abs(x)));
  const tol = 1e-8;
  const coarseTol = 1e-4 * scale;

  const verifyBlocks = (
    lambda: f64,
    blocks: Array<{ size: i32; vectors: number[][] }>,
    expectedMult: i32
  ): boolean => {
    let count = 0;
    for (const block of blocks) {
      count += block.vectors.length;
      for (let k = 0; k < block.vectors.length; k++) {
        const vk = block.vectors[k];
        const prev = k > 0 ? block.vectors[k - 1] : null;
        let maxResid = 0;
        let normV = 0;
        for (let r = 0; r < n; r++) {
          let av = 0;
          for (let c = 0; c < n; c++) av += A[r][c] * vk[c];
          const target = lambda * vk[r] + (prev ? prev[r] : 0);
          maxResid = Math.max(maxResid, Math.abs(av - target));
          normV = Math.max(normV, Math.abs(vk[r]), prev ? Math.abs(prev[r]) : 0);
        }
        if (maxResid > 1e-9 * scale * Math.max(1, normV)) return false;
      }
    }
    return count === expectedMult;
  };

  // First group eigenvalues coarsely (defective blocks of size k split by O(eps^(1/k))).
  const coarseClusters: { sumRe: f64; sumIm: f64; indices: i32[] }[] = [];
  for (let i = 0; i < values.length; i++) {
    const re = values[i].re;
    const im = values[i].im;
    let found = false;
    for (const c of coarseClusters) {
      const m = c.indices.length;
      if (Math.hypot(c.sumRe / m - re, c.sumIm / m - im) < coarseTol) {
        c.sumRe += re;
        c.sumIm += im;
        c.indices.push(i);
        found = true;
        break;
      }
    }
    if (!found) {
      coarseClusters.push({ sumRe: re, sumIm: im, indices: [i] });
    }
  }

  // Refine each coarse cluster: accept cluster mean when it yields exact Jordan blocks
  // (the trace/mean cancels O(eps^(1/k)) splitting back to O(eps)), otherwise split at `tol`.
  const clusters: {
    value: f64;
    indices: i32[];
    verifiedBlocks?: Array<{ size: i32; vectors: number[][] }>;
  }[] = [];
  for (const cc of coarseClusters) {
    if (cc.indices.length === 1) {
      clusters.push({ value: cc.sumRe, indices: cc.indices });
      continue;
    }
    const meanRe = cc.sumRe / cc.indices.length;
    const meanIm = cc.sumIm / cc.indices.length;
    if (Math.abs(meanIm) < coarseTol) {
      const AminusLI = cloneMatrix(A);
      for (let i = 0; i < n; i++) AminusLI[i][i] -= meanRe;
      const geoMult = n - matrixRankInternal(AminusLI, tol);
      if (geoMult > 0 && geoMult < cc.indices.length) {
        const blocks = buildJordanBlocks(A, meanRe, cc.indices.length, geoMult, n, tol);
        if (verifyBlocks(meanRe, blocks, cc.indices.length)) {
          clusters.push({ value: meanRe, indices: cc.indices, verifiedBlocks: blocks });
          continue;
        }
      }
    }
    // Split into tight fine clusters at `tol`
    const fine: { sumRe: f64; indices: i32[] }[] = [];
    for (const idx of cc.indices) {
      const re = values[idx].re;
      let matched = false;
      for (const f of fine) {
        if (Math.abs(f.sumRe / f.indices.length - re) < tol) {
          f.sumRe += re;
          f.indices.push(idx);
          matched = true;
          break;
        }
      }
      if (!matched) fine.push({ sumRe: re, indices: [idx] });
    }
    for (const f of fine) {
      clusters.push({ value: f.sumRe / f.indices.length, indices: f.indices });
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

    if (cluster.verifiedBlocks) {
      for (const block of cluster.verifiedBlocks) {
        for (let k = 0; k < block.size; k++) {
          J[pos + k][pos + k] = lambda;
          if (k < block.size - 1) {
            J[pos + k][pos + k + 1] = 1; // superdiagonal 1s
          }
          Pcols.push(block.vectors[k]);
        }
        pos += block.size;
      }
      continue;
    }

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

/**
 * Build the Jordan chains of a repeated real eigenvalue (#1601).
 *
 * Let `N = A - lambda*I` and `d_k = dim ker N^k`. The number of blocks of size at
 * least k is `d_k - d_(k-1)`. Chains are built from the longest blocks down: at
 * level k, the chain tops are vectors in `ker N^k` that are independent of
 * `ker N^(k-1)` together with the images `N v` of the tops already chosen at
 * higher levels. Each top `v` gives the chain `N^(k-1) v, ..., N v, v`, ordered so
 * that the eigenvector comes first and `A p_(j+1) = lambda p_(j+1) + p_j`.
 */
function buildJordanBlocks(
  A: number[][],
  lambda: f64,
  algebraicMult: i32,
  _geoMult: i32,
  n: i32,
  tol: f64
): Array<{ size: i32; vectors: number[][] }> {
  const N = cloneMatrix(A);
  for (let i = 0; i < n; i++) N[i][i] -= lambda;

  const powers: number[][][] = [eye(n)];
  const dims: number[] = [0];
  const kernels: number[][][] = [[]];
  for (let k = 1; k <= algebraicMult + 1; k++) {
    powers.push(matMul(powers[k - 1], N));
    const basis = nullSpaceBasis(powers[k], n);
    kernels.push(basis);
    dims.push(basis.length);
    if (basis.length >= algebraicMult && k > 1 && dims[k] === dims[k - 1]) break;
  }
  let m = 1;
  while (m < dims.length - 1 && dims[m] < algebraicMult) m++;

  const blocks: Array<{ size: i32; vectors: number[][] }> = [];
  // Tops chosen at levels above the current one, mapped down by powers of N.
  let higherTops: Array<{ level: number; top: number[] }> = [];
  for (let k = m; k >= 1; k--) {
    const span: number[][] = [...kernels[k - 1]];
    for (const h of higherTops) span.push(applyPower(N, h.top, h.level - k));
    const independent = extendIndependent(span, kernels[k], n, tol);
    const newTops: Array<{ level: number; top: number[] }> = [];
    for (const top of independent) {
      const chain: number[][] = [];
      for (let j = k - 1; j >= 0; j--) chain.push(applyPower(N, top, j));
      blocks.push({ size: k, vectors: chain });
      newTops.push({ level: k, top });
    }
    higherTops = [...higherTops, ...newTops];
  }
  return blocks;
}

/** Apply `M` to `v`, `times` times. */
function applyPower(M: number[][], v: number[], times: number): number[] {
  let out = v.slice();
  for (let t = 0; t < times; t++) {
    out = M.map((row) => row.reduce((s, x, j) => s + x * out[j], 0));
  }
  return out;
}

/** Basis of the null space of the n x n matrix `M`, via reduced row echelon form. */
function nullSpaceBasis(M: number[][], n: number): number[][] {
  const R = M.map((row) => row.slice());
  const scale = Math.max(1, ...M.flat().map((x) => Math.abs(x)));
  const eps = 1e-10 * scale;
  const pivotCols: number[] = [];
  let row = 0;
  for (let col = 0; col < n && row < n; col++) {
    let best = row;
    for (let r = row + 1; r < n; r++) if (Math.abs(R[r][col]) > Math.abs(R[best][col])) best = r;
    if (Math.abs(R[best][col]) <= eps) continue;
    [R[row], R[best]] = [R[best], R[row]];
    const p = R[row][col];
    for (let c = 0; c < n; c++) R[row][c] /= p;
    for (let r = 0; r < n; r++) {
      if (r === row) continue;
      const f = R[r][col];
      if (f !== 0) for (let c = 0; c < n; c++) R[r][c] -= f * R[row][c];
    }
    pivotCols.push(col);
    row++;
  }
  const basis: number[][] = [];
  for (let free = 0; free < n; free++) {
    if (pivotCols.includes(free)) continue;
    const v = new Array<number>(n).fill(0);
    v[free] = 1;
    pivotCols.forEach((pc, r) => {
      v[pc] = -R[r][free];
    });
    basis.push(v);
  }
  return basis;
}

/**
 * Vectors from `candidates` that extend `span` to an independent set; returns only
 * the newly added vectors. Independence is tested with modified Gram-Schmidt.
 */
function extendIndependent(
  span: number[][],
  candidates: number[][],
  n: number,
  _tol: number
): number[][] {
  const ortho: number[][] = [];
  const addIfIndependent = (v: number[], keep: boolean): boolean => {
    let w = v.slice();
    const norm0 = Math.hypot(...w);
    for (let pass = 0; pass < 2; pass++) {
      for (const q of ortho) {
        const d = q.reduce((s, x, i) => s + x * w[i], 0);
        w = w.map((x, i) => x - d * q[i]);
      }
    }
    const norm = Math.hypot(...w);
    if (norm <= 1e-9 * Math.max(norm0, 1e-300) || norm0 === 0) return false;
    ortho.push(w.map((x) => x / norm));
    return keep;
  };
  for (const v of span) addIfIndependent(v, false);
  const added: number[][] = [];
  for (const v of candidates) if (addIfIndependent(v, true)) added.push(v);
  void n;
  return added;
}
