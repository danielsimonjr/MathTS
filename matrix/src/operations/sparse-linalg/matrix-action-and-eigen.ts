/**
 * Matrix-Action Functions, Norm Estimation & Sparse Eigensolvers
 *
 * Implements advanced `scipy.sparse.linalg` matrix-free algorithms:
 * - {@link onenormest} — Higham & Tisseur (2000) block 1-norm estimator
 * - {@link expmMultiply} — Al-Mohy & Higham (2011) action `exp(A) * B`
 * - {@link funmMultiplyKrylov} — Afanasjew et al. (2008) restarted Krylov `f(t A) * b`
 * - {@link lobpcg} — Knyazev (2001) Locally Optimal Block Preconditioned Conjugate Gradient
 * - {@link eigsSparse} — Restarted Arnoldi / shift-invert sparse nonsymmetric eigensolver
 *
 * @packageDocumentation
 */

import { createSeededRng, norm2 } from '@danielsimonjr/mathts-core';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { DenseMatrix, isDenseMatrix } from '../../types/DenseMatrix.js';
import { SparseMatrix } from '../../types/SparseMatrix.js';
import { assertVectorInput } from '../../types/sparse-formats/format-types.js';
import { inputToCsrComponents, issparse } from '../../types/sparse-formats/formats.js';
import { eig } from '../eigen/eig.js';
import {
  LinearOperator,
  aslinearoperator,
  isLinearOperator,
  type LinearOperatorLike,
} from './linear-operator.js';
import { SuperLU, spilu, splu, spnorm, type SparseRhs } from './sparse-direct.js';
import type { SparsePreconditioner } from './krylov-solvers.js';

/** Options for {@link onenormest}. */
export interface OneNormEstOptions {
  /** Number of columns in the iteration block (default `2`). */
  t?: number;
  /** Maximum number of power iterations (default `5`). */
  itmax?: number;
  /** When `true`, return full `{ estimate, v, w, nmults }` instead of a scalar number. */
  computeVectors?: boolean;
}

/** Detailed result returned by {@link onenormest} when `computeVectors: true`. */
export interface OneNormEstResult {
  /** Lower-bound estimate of `‖A‖₁`. */
  estimate: number;
  /** Unit vector `v` attaining the estimate (`‖A v‖₁ ≈ estimate`). */
  v: number[];
  /** Action vector `w = A v`. */
  w: number[];
  /** Total number of matrix-vector products performed. */
  nmults: number;
}

/** Options for {@link expmMultiply} (matching `scipy.sparse.linalg.expm_multiply`). */
export interface ExpmMultiplyOptions {
  /** Start time `t_0` for a linearly spaced time sequence `exp(t_k A) B`. */
  start?: number;
  /** End time `t_{num-1}` for a linearly spaced time sequence. */
  stop?: number;
  /** Number of time points (default `50` when `start`/`stop` are supplied). */
  num?: number;
  /** Include `stop` as the last point (default `true`). */
  endpoint?: boolean;
  /** Optional known trace of `A` for shift stabilization (computed automatically for matrices). */
  traceA?: number;
}

/** Options for {@link funmMultiplyKrylov} (matching `scipy.sparse.linalg.funm_multiply_krylov`). */
export interface FunmMultiplyKrylovOptions {
  /** Scalar scaling factor `t` in `f(t * A) * b` (default `1.0`). */
  t?: number;
  /** Absolute convergence tolerance (default `0`). */
  atol?: number;
  /** Relative convergence tolerance (default `1e-6`). */
  rtol?: number;
  /** Krylov subspace dimension per restart cycle (default `min(20, n)`). */
  restartEveryM?: number;
  /** Maximum number of restart cycles (default `20`). */
  maxRestarts?: number;
}

/** Options for {@link lobpcg} (matching `scipy.sparse.linalg.lobpcg`). */
export interface LobpcgOptions {
  /** Optional symmetric positive-definite mass matrix `B` for generalized `A x = λ B x`. */
  B?: LinearOperatorLike;
  /** Optional preconditioner `M⁻¹`. */
  M?: SparsePreconditioner;
  /** Optional constraint matrix `Y` (`n × c` columns) whose span is orthogonalized out. */
  Y?: ReadonlyArray<readonly number[]>;
  /** Residual convergence tolerance (default `1e-8`). */
  tol?: number;
  /** Maximum LOBPCG iterations (default `100`). */
  maxIter?: number;
  /** If `true` (default), seek the largest eigenvalues; if `false`, seek the smallest. */
  largest?: boolean;
}

/** Result returned by {@link lobpcg}. */
export interface LobpcgResult {
  /** Computed eigenvalues (descending when `largest: true`, ascending when `largest: false`). */
  eigenvalues: number[];
  /** Corresponding eigenvectors stored as columns (`n × k` array). */
  eigenvectors: number[][];
  /** `true` if every requested eigenpair met `tol`. */
  converged: boolean;
  /** Number of LOBPCG iterations performed. */
  iterations: number;
  /** Final Euclidean residual norms `‖A x_j − λ_j B x_j‖₂`. */
  residualNorms: number[];
}

/** Eigenvalue selection criteria for {@link eigsSparse} (matching `scipy.sparse.linalg.eigs`). */
export type EigsSparseWhich = 'LM' | 'SM' | 'LR' | 'SR' | 'LI' | 'SI';

/** Complex scalar value `{ re, im }` used by {@link eigsSparse}. */
export interface SparseComplexValue {
  /** Real part. */
  re: number;
  /** Imaginary part. */
  im: number;
}

/** Options for {@link eigsSparse} (matching `scipy.sparse.linalg.eigs`). */
export interface EigsSparseOptions {
  /** Which eigenvalues to compute (default `'LM'`). */
  which?: EigsSparseWhich;
  /** Optional real shift `sigma` enabling shift-invert mode targeting eigenvalues near `sigma`. */
  sigma?: number;
  /** Number of Arnoldi basis vectors (default `min(n, max(2 * k + 1, 20))`). */
  ncv?: number;
  /** Residual convergence tolerance (default `1e-10`). */
  tol?: number;
  /** Maximum Arnoldi restart cycles (default `max(100, 10 * n)`). */
  maxIter?: number;
  /** Optional starting vector of length `n`. */
  v0?: readonly number[];
}

/** Result returned by {@link eigsSparse}. */
export interface EigsSparseResult {
  /** Selected eigenvalues (complex `{ re, im }`). */
  eigenvalues: SparseComplexValue[];
  /** Corresponding unit-norm eigenvectors stored as columns (`n × k` complex array). */
  eigenvectors: SparseComplexValue[][];
  /** Whether all `k` requested Ritz pairs met `tol`. */
  converged: boolean;
  /** Number of Arnoldi restart cycles performed. */
  iterations: number;
}

// ============================================================================
// Shared vector / small-dense helpers
// ============================================================================

function dotVec(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function axpyVec(alpha: number, x: readonly number[], y: readonly number[]): number[] {
  const n = x.length;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = alpha * x[i] + y[i];
  return out;
}

function normInfVec(x: readonly number[]): number {
  let m = 0;
  for (let i = 0; i < x.length; i++) {
    const a = Math.abs(x[i]);
    if (a > m) m = a;
  }
  return m;
}

function norm1Vec(x: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < x.length; i++) s += Math.abs(x[i]);
  return s;
}

/** Cyclic Jacobi symmetric eigensolver for small dense `m × m` symmetric matrices. */
function symmetricJacobi(S: number[][]): { values: number[]; vectors: number[][] } {
  const m = S.length;
  if (m === 0) return { values: [], vectors: [] };
  const A = S.map((r) => r.slice());
  const V: number[][] = Array.from({ length: m }, (_, i) =>
    Array.from({ length: m }, (_, j) => (i === j ? 1 : 0))
  );

  for (let sweep = 0; sweep < 80; sweep++) {
    let maxOff = 0;
    for (let p = 0; p < m; p++) {
      for (let q = p + 1; q < m; q++) {
        const av = Math.abs(A[p][q]);
        if (av > maxOff) maxOff = av;
      }
    }
    if (maxOff < 1e-15) break;

    for (let p = 0; p < m; p++) {
      for (let q = p + 1; q < m; q++) {
        const apq = A[p][q];
        if (Math.abs(apq) < 1e-30) continue;
        const tau = (A[q][q] - A[p][p]) / (2 * apq);
        const t =
          tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;

        const app = A[p][p];
        const aqq = A[q][q];
        A[p][p] = app - t * apq;
        A[q][q] = aqq + t * apq;
        A[p][q] = 0;
        A[q][p] = 0;

        for (let r = 0; r < m; r++) {
          if (r === p || r === q) continue;
          const arp = A[r][p];
          const arq = A[r][q];
          A[r][p] = c * arp - s * arq;
          A[p][r] = A[r][p];
          A[r][q] = s * arp + c * arq;
          A[q][r] = A[r][q];
        }
        for (let r = 0; r < m; r++) {
          const vrp = V[r][p];
          const vrq = V[r][q];
          V[r][p] = c * vrp - s * vrq;
          V[r][q] = s * vrp + c * vrq;
        }
      }
    }
  }

  const values = Array.from({ length: m }, (_, i) => A[i][i]);
  return { values, vectors: V };
}

// ============================================================================
// 1. onenormest (Higham & Tisseur 2000 — scipy.sparse.linalg.onenormest)
// ============================================================================

function colsParallel(a: readonly number[], b: readonly number[]): boolean {
  let dotVal = 0;
  for (let i = 0; i < a.length; i++) dotVal += a[i] * b[i];
  return Math.abs(Math.abs(dotVal) - a.length) < 1e-12;
}

/**
 * Estimate the 1-norm `‖A‖₁` of a square matrix or {@link LinearOperator}
 * without forming `A` explicitly, using the Higham & Tisseur (2000) block
 * algorithm (`scipy.sparse.linalg.onenormest`).
 *
 * Returns a scalar `number` by default, or `{ estimate, v, w, nmults }` when
 * `opts.computeVectors` is `true`.
 *
 * @param A - Square matrix or {@link LinearOperator} with adjoint `rmatvec`.
 * @param opts - `{ t?: number, itmax?: number, computeVectors?: boolean }`.
 */
export function onenormest(
  A: LinearOperatorLike,
  opts?: { t?: number; itmax?: number; computeVectors?: false }
): number;
export function onenormest(
  A: LinearOperatorLike,
  opts: { t?: number; itmax?: number; computeVectors: true }
): OneNormEstResult;
export function onenormest(
  A: LinearOperatorLike,
  opts?: OneNormEstOptions
): number | OneNormEstResult;
export function onenormest(
  A: LinearOperatorLike,
  opts?: OneNormEstOptions
): number | OneNormEstResult {
  const op = aslinearoperator(A);
  if (op.rows !== op.cols) {
    throw notSquareError(`onenormest: operator must be square, got ${op.rows}×${op.cols}`);
  }
  const n = op.rows;
  const computeVectors = opts?.computeVectors === true;
  if (n === 0) {
    return computeVectors ? { estimate: 0, v: [], w: [], nmults: 0 } : 0;
  }
  if (!op.hasAdjoint) {
    throw new Error('onenormest: LinearOperator must support rmatvec (adjoint)');
  }

  const tReq = opts?.t ?? 2;
  const itmax = opts?.itmax ?? 5;
  if (!Number.isInteger(tReq) || tReq < 1) {
    throw new RangeError(`onenormest: t must be a positive integer, got ${String(tReq)}`);
  }
  if (!Number.isInteger(itmax) || itmax < 1) {
    throw new RangeError(`onenormest: itmax must be a positive integer, got ${String(itmax)}`);
  }

  // Exact direct evaluation for small matrices (matching SciPy _onenormest: n <= 4 * t)
  const t = Math.min(tReq, n);
  let nmults = 0;
  if (n <= 4 * t) {
    let bestEst = -1;
    let bestJ = 0;
    let bestCol = new Array<number>(n).fill(0);
    const e = new Array<number>(n).fill(0);
    for (let j = 0; j < n; j++) {
      e[j] = 1;
      const col = op.matvec(e);
      e[j] = 0;
      nmults++;
      const n1 = norm1Vec(col);
      if (Number.isNaN(n1)) {
        const vNan = new Array<number>(n).fill(0);
        vNan[j] = 1;
        return computeVectors ? { estimate: NaN, v: vNan, w: col, nmults } : NaN;
      }
      if (n1 > bestEst) {
        bestEst = n1;
        bestJ = j;
        bestCol = col;
      }
    }
    const vExact = new Array<number>(n).fill(0);
    vExact[bestJ] = 1;
    return computeVectors ? { estimate: bestEst, v: vExact, w: bestCol, nmults } : bestEst;
  }

  // Deterministic PRNG for resampling sign columns (reproducible across calls)
  const rng = createSeededRng(1706);

  // Build initial X: t columns of length n (col 0 = 1/n, remaining = ±1/n orthogonalized signs)
  const X: number[][] = [];
  X.push(new Array<number>(n).fill(1 / n));
  for (let j = 1; j < t; j++) {
    const col = new Array<number>(n);
    for (let i = 0; i < n; i++) col[i] = (i < j ? -1 : 1) / n;
    X.push(col);
  }

  let est = 0;
  let estOld = 0;
  let indBest = -1;
  let bestW = new Array<number>(n).fill(0);
  const indHist = new Set<number>();
  const SPrev: number[][] = [];
  let ind: number[] = Array.from({ length: n }, (_, i) => i);

  for (let k = 1; k <= itmax; k++) {
    // Y = A * X (column-wise)
    const Y = X.map((col) => {
      nmults++;
      return op.matvec(col);
    });

    let bestCol = 0;
    let bestNorm = -1;
    for (let j = 0; j < t; j++) {
      const n1 = norm1Vec(Y[j]);
      if (Number.isNaN(n1)) {
        const vNan = new Array<number>(n).fill(0);
        return computeVectors ? { estimate: NaN, v: vNan, w: Y[j], nmults } : NaN;
      }
      if (n1 > bestNorm) {
        bestNorm = n1;
        bestCol = j;
      }
    }

    if (k > 1 && bestNorm <= estOld) {
      est = estOld;
      break;
    }
    est = bestNorm;
    bestW = Y[bestCol].slice();
    if (k > 1) indBest = ind[bestCol];

    if (k >= itmax) break;

    // Sign matrix S = sign(Y) with resampling against parallel columns
    const S: number[][] = Y.map((col) => col.map((v) => (v >= 0 ? 1 : -1)));
    for (let j = 0; j < t; j++) {
      let tries = 0;
      const isParallelToAny = (cand: number[]): boolean => {
        for (let p = 0; p < j; p++) if (colsParallel(cand, S[p])) return true;
        for (const prev of SPrev) if (colsParallel(cand, prev)) return true;
        return false;
      };
      while (tries < 4 && isParallelToAny(S[j])) {
        tries++;
        for (let i = 0; i < n; i++) S[j][i] = rng.next() < 0.5 ? -1 : 1;
      }
    }
    for (const s of S) SPrev.push(s.slice());

    // Z = A^T * S
    const Z = S.map((col) => {
      nmults++;
      return op.rmatvec(col);
    });

    const h = new Float64Array(n);
    let maxH = -1;
    for (let i = 0; i < n; i++) {
      let mx = 0;
      for (let j = 0; j < t; j++) {
        const av = Math.abs(Z[j][i]);
        if (av > mx) mx = av;
      }
      h[i] = mx;
      if (mx > maxH) maxH = mx;
    }

    if (k >= 2 && indBest >= 0 && maxH === h[indBest]) {
      break;
    }

    // Sort indices by descending h
    ind = Array.from({ length: n }, (_, i) => i).sort((a, b) => h[b] - h[a] || a - b);

    // Choose t indices not yet in indHist if possible
    const fresh: number[] = [];
    for (const idx of ind) {
      if (!indHist.has(idx)) {
        fresh.push(idx);
        if (fresh.length === t) break;
      }
    }
    if (fresh.length === 0) break;
    while (fresh.length < t) {
      for (const idx of ind) {
        if (!fresh.includes(idx)) {
          fresh.push(idx);
          if (fresh.length === t) break;
        }
      }
      if (fresh.length < t) break;
    }

    ind = fresh;
    for (const idx of fresh) indHist.add(idx);
    X.length = 0;
    for (let j = 0; j < fresh.length; j++) {
      const ej = new Array<number>(n).fill(0);
      ej[fresh[j]] = 1;
      X.push(ej);
    }
    estOld = est;
  }

  const vBest = new Array<number>(n).fill(0);
  if (indBest >= 0 && indBest < n) {
    vBest[indBest] = 1;
  } else {
    vBest.fill(1 / n);
  }
  return computeVectors ? { estimate: est, v: vBest, w: bestW, nmults } : est;
}

// ============================================================================
// 2. expmMultiply (Al-Mohy & Higham 2011 — scipy.sparse.linalg.expm_multiply)
// ============================================================================

// Theta values for double precision (u = 2^-53) from Al-Mohy & Higham (2011) Table 3.1
const EXPM_THETA: ReadonlyArray<readonly [number, number]> = [
  [5, 0.240065848715838],
  [10, 0.995684178397321],
  [15, 2.097847961257068],
  [20, 3.400863578916724],
  [25, 4.828675274811924],
  [30, 6.338275647629889],
  [35, 7.905675657819621],
  [40, 9.515984304388319],
  [45, 11.15861731572683],
  [50, 12.82601122026397],
  [55, 14.51332528551319],
];

function chooseExpmParams(normScaled: number): { mStar: number; s: number } {
  if (normScaled === 0) return { mStar: 0, s: 1 };
  let bestCost = Infinity;
  let bestM = 55;
  let bestS = 1;
  for (const [m, theta] of EXPM_THETA) {
    const s = Math.max(1, Math.ceil(normScaled / theta));
    const cost = m * s;
    if (cost < bestCost) {
      bestCost = cost;
      bestM = m;
      bestS = s;
    }
  }
  return { mStar: bestM, s: bestS };
}

function matrixTraceForShift(A: LinearOperatorLike, traceOpt?: number): number {
  if (traceOpt !== undefined) return traceOpt;
  if (isLinearOperator(A)) return 0;
  if (isDenseMatrix(A)) {
    let tr = 0;
    for (let i = 0; i < A.rows; i++) tr += A.get(i, i);
    return tr;
  }
  const csr = inputToCsrComponents(A, 'expmMultiply');
  let tr = 0;
  for (let i = 0; i < csr.rows; i++) {
    for (let p = csr.rowPointers[i]; p < csr.rowPointers[i + 1]; p++) {
      if (csr.colIndices[p] === i) {
        tr += csr.values[p];
        break;
      }
    }
  }
  return tr;
}

function expmMultiplyOneStep(
  op: LinearOperator,
  v: number[],
  tScale: number,
  mu: number,
  norm1Shifted: number
): number[] {
  const n = op.rows;
  if (tScale === 0) return v.slice();
  const absT = Math.abs(tScale);
  const { mStar, s } = chooseExpmParams(absT * norm1Shifted);
  const tol = 1.1102230246251565e-16; // 2^-53
  const eta = Math.exp((tScale * mu) / s);

  let F = v.slice();
  if (mStar === 0) {
    const scaleAll = Math.exp(tScale * mu);
    return F.map((val) => val * scaleAll);
  }

  for (let step = 0; step < s; step++) {
    let B = F.slice();
    let c1 = normInfVec(B);
    for (let j = 1; j <= mStar; j++) {
      // B = (tScale / (s * j)) * (A - mu * I) * B
      const AB = op.matvec(B);
      const factor = tScale / (s * j);
      for (let i = 0; i < n; i++) {
        B[i] = factor * (AB[i] - mu * B[i]);
        F[i] += B[i];
      }
      const c2 = normInfVec(B);
      if (c1 + c2 <= tol * normInfVec(F)) break;
      c1 = c2;
    }
    for (let i = 0; i < n; i++) F[i] *= eta;
  }
  return F;
}

/**
 * Compute the action of the matrix exponential `exp(A) * B` (or a time grid
 * `exp(t_k A) * B` when `opts.start`/`opts.stop` are supplied) without forming
 * `expm(A)`, using the Al-Mohy & Higham (2011) algorithm (`scipy.sparse.linalg.expm_multiply`).
 *
 * @param A - Square `n × n` matrix or {@link LinearOperator}.
 * @param B - Vector (`number[]`) or multi-column matrix (`number[][]` / `DenseMatrix` / `SparseMatrix`).
 * @param opts - Optional time-grid parameters `{ start?, stop?, num?, endpoint?, traceA? }`.
 * @returns `exp(A) * B` (same shape as `B`), or an array of length `num` when `start`/`stop` are given.
 */
export function expmMultiply(
  A: LinearOperatorLike,
  B: SparseRhs,
  opts?: ExpmMultiplyOptions
): number[] | number[][] | number[][][] {
  const op = aslinearoperator(A);
  if (op.rows !== op.cols) {
    throw notSquareError(`expmMultiply: operator must be square, got ${op.rows}×${op.cols}`);
  }
  const n = op.rows;

  // Normalize B into column vectors
  let is1D = true;
  let cols: number[][];
  if (B instanceof Float64Array) {
    assertVectorInput('expmMultiply', B, n);
    cols = [Array.from(B)];
  } else if (isDenseMatrix(B)) {
    if (B.rows !== n) {
      throw new RangeError(`expmMultiply: B rows ${B.rows} does not match A size ${n}`);
    }
    is1D = false;
    cols = Array.from({ length: B.cols }, (_, j) =>
      Array.from({ length: n }, (_, i) => B.get(i, j))
    );
  } else if (issparse(B)) {
    const bCsr = inputToCsrComponents(B, 'expmMultiply');
    if (bCsr.rows !== n) {
      throw new RangeError(`expmMultiply: B rows ${bCsr.rows} does not match A size ${n}`);
    }
    is1D = false;
    cols = Array.from({ length: bCsr.cols }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let p = bCsr.rowPointers[i]; p < bCsr.rowPointers[i + 1]; p++) {
        cols[bCsr.colIndices[p]][i] = bCsr.values[p];
      }
    }
  } else if (Array.isArray(B)) {
    if (B.length === 0) {
      if (n !== 0) throw new RangeError(`expmMultiply: empty B for ${n}×${n} matrix`);
      cols = [[]];
    } else if (Array.isArray(B[0])) {
      is1D = false;
      const rows2d = B as ReadonlyArray<readonly number[]>;
      if (rows2d.length !== n) {
        throw new RangeError(`expmMultiply: B rows ${rows2d.length} does not match A size ${n}`);
      }
      const k = rows2d[0].length;
      cols = Array.from({ length: k }, (_, j) =>
        Array.from({ length: n }, (_, i) => {
          const val = rows2d[i][j];
          if (typeof val !== 'number') {
            throw new TypeError(`expmMultiply: B[${i}][${j}] must be a number`);
          }
          return val;
        })
      );
    } else {
      const vec = B as readonly number[];
      assertVectorInput('expmMultiply', vec, n);
      cols = [Array.from(vec)];
    }
  } else {
    throw new TypeError(
      'expmMultiply: B must be a 1-D vector, 2-D array, DenseMatrix, or SparseMatrix'
    );
  }

  if (n === 0) return [];

  const mu = matrixTraceForShift(A, opts?.traceA) / n;
  // Estimate 1-norm of (A - mu * I)
  let norm1Shifted: number;
  if (!isLinearOperator(A)) {
    const baseNorm = spnorm(A, 1);
    norm1Shifted = baseNorm + Math.abs(mu);
  } else if (op.hasAdjoint) {
    const shifted = new LinearOperator({
      shape: [n, n],
      matvec: (x) => op.matvec(x).map((val, i) => val - mu * x[i]),
      rmatvec: (x) => op.rmatvec(x).map((val, i) => val - mu * x[i]),
    });
    norm1Shifted = onenormest(shifted);
  } else {
    // Fallback rough bound via power sample
    const probe = new Array<number>(n).fill(1 / n);
    norm1Shifted = norm1Vec(op.matvec(probe)) * n + Math.abs(mu);
  }

  const packCols = (colList: number[][]): number[] | number[][] => {
    if (is1D) return colList[0];
    const k = colList.length;
    return Array.from({ length: n }, (_, i) => Array.from({ length: k }, (_, j) => colList[j][i]));
  };

  // Single action exp(A) * B
  if (opts?.start === undefined && opts?.stop === undefined) {
    const outCols = cols.map((col) => expmMultiplyOneStep(op, col, 1, mu, norm1Shifted));
    return packCols(outCols);
  }

  // Time sequence exp(t_k A) * B
  const start = opts?.start ?? 0;
  const stop = opts?.stop ?? 1;
  const num = opts?.num ?? 50;
  const endpoint = opts?.endpoint ?? true;
  if (!Number.isInteger(num) || num < 1) {
    throw new RangeError(`expmMultiply: num must be a positive integer, got ${String(num)}`);
  }
  const denom = endpoint ? Math.max(1, num - 1) : num;
  const h = num === 1 ? 0 : (stop - start) / denom;

  let curCols = cols.map((col) => expmMultiplyOneStep(op, col, start, mu, norm1Shifted));
  if (is1D) {
    const seq: number[][] = [curCols[0].slice()];
    for (let step = 1; step < num; step++) {
      curCols = curCols.map((col) => expmMultiplyOneStep(op, col, h, mu, norm1Shifted));
      seq.push(curCols[0].slice());
    }
    return seq;
  }

  const seq3D: number[][][] = [packCols(curCols) as number[][]];
  for (let step = 1; step < num; step++) {
    curCols = curCols.map((col) => expmMultiplyOneStep(op, col, h, mu, norm1Shifted));
    seq3D.push(packCols(curCols) as number[][]);
  }
  return seq3D;
}

// ============================================================================
// 3. funmMultiplyKrylov (Afanasjew et al. 2008 — scipy.sparse.linalg.funm_multiply_krylov)
// ============================================================================

/**
 * Evaluate the matrix function action `f(t * A) * b` via the Afanasjew–Eiermann–
 * Ernst–Güttel (2008) restarted Arnoldi Krylov method, matching
 * `scipy.sparse.linalg.funm_multiply_krylov`.
 *
 * @param f - Callable computing the dense matrix function `F = f(X)` on small `m × m` matrices.
 * @param A - Square `n × n` matrix or {@link LinearOperator}.
 * @param b - Right-hand side vector of length `n`.
 * @param opts - `{ t?, atol?, rtol?, restartEveryM?, maxRestarts? }`.
 * @returns Approximate vector `y ≈ f(t * A) * b`.
 */
export function funmMultiplyKrylov(
  f: (H: number[][]) => number[][],
  A: LinearOperatorLike,
  b: readonly number[],
  opts?: FunmMultiplyKrylovOptions
): number[] {
  if (typeof f !== 'function') {
    throw new TypeError('funmMultiplyKrylov: first argument f must be a function');
  }
  const op = aslinearoperator(A);
  if (op.rows !== op.cols) {
    throw notSquareError(`funmMultiplyKrylov: operator must be square, got ${op.rows}×${op.cols}`);
  }
  const n = op.rows;
  assertVectorInput('funmMultiplyKrylov', b, n);
  if (n === 0) return [];

  const t = opts?.t ?? 1.0;
  const atol = opts?.atol ?? 0;
  const rtol = opts?.rtol ?? 1e-6;
  const mRestart = Math.max(1, Math.min(opts?.restartEveryM ?? 20, n));
  const maxRestarts = Math.max(1, opts?.maxRestarts ?? 20);

  const beta = norm2(Array.from(b));
  if (beta === 0) return new Array<number>(n).fill(0);

  let vStart = b.map((val) => val / beta);
  const y = new Array<number>(n).fill(0);

  // Block-lower-triangular extended Hessenberg matrix H_ext across restart cycles
  let hExt: number[][] = [];
  let prevSubdiag = 0;

  for (let cycle = 0; cycle < maxRestarts; cycle++) {
    // Build m-step Arnoldi decomposition starting from vStart
    const V: number[][] = [vStart];
    const H: number[][] = Array.from({ length: mRestart }, () =>
      new Array<number>(mRestart).fill(0)
    );
    let mActual = 0;
    let hSub = 0;
    let vNext: number[] | null = null;

    for (let j = 0; j < mRestart; j++) {
      let w = op.matvec(V[j]);
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i <= j; i++) {
          const hij = dotVec(w, V[i]);
          H[i][j] += hij;
          w = axpyVec(-hij, V[i], w);
        }
      }
      const wNorm = norm2(w);
      mActual = j + 1;
      if (j + 1 < mRestart) {
        if (wNorm > 1e-14) {
          H[j + 1][j] = wNorm;
          V.push(w.map((val) => val / wNorm));
        } else {
          hSub = 0;
          vNext = null;
          break;
        }
      } else {
        hSub = wNorm;
        vNext = wNorm > 1e-14 ? w.map((val) => val / wNorm) : null;
      }
    }

    // Grow extended Hessenberg matrix H_ext by mActual rows and cols
    const oldDim = hExt.length;
    const newDim = oldDim + mActual;
    const nextExt: number[][] = Array.from({ length: newDim }, (_, r) => {
      const row = new Array<number>(newDim).fill(0);
      if (r < oldDim) {
        for (let c = 0; c < oldDim; c++) row[c] = hExt[r][c];
      }
      return row;
    });
    for (let r = 0; r < mActual; r++) {
      for (let c = 0; c < mActual; c++) {
        nextExt[oldDim + r][oldDim + c] = H[r][c];
      }
    }
    if (oldDim > 0) {
      nextExt[oldDim][oldDim - 1] = prevSubdiag;
    }
    hExt = nextExt;

    // Evaluate F = f(t * H_ext) and extract block [oldDim..newDim-1, 0]
    const scaledExt = hExt.map((row) => row.map((val) => t * val));
    const F = f(scaledExt);
    const delta = new Array<number>(n).fill(0);
    for (let j = 0; j < mActual; j++) {
      const coeff = beta * F[oldDim + j][0];
      if (coeff !== 0) {
        const vj = V[j];
        for (let i = 0; i < n; i++) delta[i] += coeff * vj[i];
      }
    }
    for (let i = 0; i < n; i++) y[i] += delta[i];

    const deltaNorm = norm2(delta);
    const yNorm = norm2(y);
    if (vNext === null || deltaNorm <= Math.max(rtol * yNorm, atol)) {
      break;
    }
    vStart = vNext;
    prevSubdiag = hSub;
  }

  return y;
}

// ============================================================================
// 4. lobpcg (Knyazev 2001 — scipy.sparse.linalg.lobpcg)
// ============================================================================

function resolveLobpcgPreconditioner(
  A: LinearOperatorLike,
  M: SparsePreconditioner | undefined
): (r: number[]) => number[] {
  if (M === undefined) return (r) => r.slice();
  if (typeof M === 'function') return M;
  if (M instanceof SuperLU) return (r) => M.solve(r, 'N');
  if (isLinearOperator(M)) return (r) => M.matvec(r);
  if (M === 'ilu') {
    if (isLinearOperator(A)) {
      throw new Error('lobpcg: "ilu" preconditioner requires a matrix input');
    }
    const ilu = spilu(A);
    return (r) => ilu.solve(r, 'N');
  }
  if (M === 'jacobi') {
    if (isLinearOperator(A)) {
      throw new Error('lobpcg: "jacobi" preconditioner requires a matrix input');
    }
    const csr = inputToCsrComponents(A, 'lobpcg');
    const invD = new Float64Array(csr.rows);
    for (let i = 0; i < csr.rows; i++) {
      let d = 0;
      for (let p = csr.rowPointers[i]; p < csr.rowPointers[i + 1]; p++) {
        if (csr.colIndices[p] === i) {
          d = csr.values[p];
          break;
        }
      }
      invD[i] = Math.abs(d) > 1e-14 ? 1 / d : 1;
    }
    return (r) => r.map((v, i) => v * invD[i]);
  }
  throw new TypeError(`lobpcg: unsupported preconditioner '${String(M)}'`);
}

/** B-orthonormalize a list of column vectors via two-pass modified Gram-Schmidt, dropping dependent columns. */
function bOrthonormalize(
  cols: number[][],
  applyB: (x: number[]) => number[],
  dropTol = 1e-12
): { Q: number[][]; BQ: number[][] } {
  const Q: number[][] = [];
  const BQ: number[][] = [];

  for (const raw of cols) {
    let v = raw.slice();
    let Bv = applyB(v);
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < Q.length; j++) {
        const coeff = dotVec(BQ[j], v);
        v = axpyVec(-coeff, Q[j], v);
        Bv = axpyVec(-coeff, BQ[j], Bv);
      }
    }
    const vBv = dotVec(v, Bv);
    if (vBv <= dropTol * dropTol) continue;
    const invNorm = 1 / Math.sqrt(vBv);
    Q.push(v.map((val) => val * invNorm));
    BQ.push(Bv.map((val) => val * invNorm));
  }
  return { Q, BQ };
}

/**
 * Locally Optimal Block Preconditioned Conjugate Gradient (LOBPCG) eigensolver
 * for symmetric standard (`A x = λ x`) and generalized (`A x = λ B x`)
 * eigenproblems, matching `scipy.sparse.linalg.lobpcg`.
 *
 * @param A - Symmetric square `n × n` matrix or {@link LinearOperator}.
 * @param X - Initial eigenvector block `n × k` (as `number[][]` or `DenseMatrix`).
 * @param opts - `{ B?, M?, Y?, tol?, maxIter?, largest? }`.
 * @returns `{ eigenvalues, eigenvectors, converged, iterations, residualNorms }`.
 */
export function lobpcg(
  A: LinearOperatorLike,
  X: ReadonlyArray<readonly number[]> | DenseMatrix,
  opts?: LobpcgOptions
): LobpcgResult {
  const opA = aslinearoperator(A);
  if (opA.rows !== opA.cols) {
    throw notSquareError(`lobpcg: A must be square, got ${opA.rows}×${opA.cols}`);
  }
  const n = opA.rows;
  const opB = opts?.B ? aslinearoperator(opts.B) : undefined;
  if (opB && (opB.rows !== n || opB.cols !== n)) {
    throw new RangeError(`lobpcg: B must be ${n}×${n}, got ${opB.rows}×${opB.cols}`);
  }
  const applyB = opB ? (v: number[]) => opB.matvec(v) : (v: number[]) => v.slice();
  const applyM = resolveLobpcgPreconditioner(A, opts?.M);
  const largest = opts?.largest ?? true;
  const tol = opts?.tol ?? 1e-8;
  const maxIter = opts?.maxIter ?? 100;

  // Read initial block X (n x k) into k column vectors
  let xRows: ReadonlyArray<readonly number[]>;
  if (isDenseMatrix(X)) {
    xRows = X.toArray();
  } else if (Array.isArray(X)) {
    xRows = X;
  } else {
    throw new TypeError('lobpcg: X must be a 2-D numeric array or DenseMatrix');
  }
  if (xRows.length !== n) {
    throw new RangeError(`lobpcg: X must have ${n} rows, got ${xRows.length}`);
  }
  const k = n > 0 ? xRows[0].length : 0;
  if (k === 0 || n === 0) {
    return { eigenvalues: [], eigenvectors: [], converged: true, iterations: 0, residualNorms: [] };
  }
  if (k > n) {
    throw new RangeError(`lobpcg: block size k=${k} exceeds matrix dimension n=${n}`);
  }

  const initCols: number[][] = Array.from({ length: k }, (_, j) =>
    Array.from({ length: n }, (_, i) => {
      const val = xRows[i][j];
      if (typeof val !== 'number') {
        throw new TypeError(`lobpcg: X[${i}][${j}] must be a number`);
      }
      return val;
    })
  );

  // Optional constraint basis Y (B-orthonormalized)
  let YQ: number[][] = [];
  let BYQ: number[][] = [];
  if (opts?.Y && opts.Y.length > 0) {
    if (opts.Y.length !== n) {
      throw new RangeError(`lobpcg: constraint Y must have ${n} rows, got ${opts.Y.length}`);
    }
    const cCount = opts.Y[0].length;
    const yCols = Array.from({ length: cCount }, (_, j) =>
      Array.from({ length: n }, (_, i) => opts.Y![i][j])
    );
    const orthoY = bOrthonormalize(yCols, applyB);
    YQ = orthoY.Q;
    BYQ = orthoY.BQ;
  }

  const projectOutY = (v: number[]): number[] => {
    let out = v.slice();
    for (let j = 0; j < YQ.length; j++) {
      const coeff = dotVec(BYQ[j], out);
      out = axpyVec(-coeff, YQ[j], out);
    }
    return out;
  };

  // Orthonormalize initial X against Y and B
  let { Q: Xcols, BQ: BXcols } = bOrthonormalize(initCols.map(projectOutY), applyB);
  if (Xcols.length < k) {
    // Pad with deterministic vectors if initial block was rank-deficient
    const rng = createSeededRng(17061);
    while (Xcols.length < k) {
      const cand = projectOutY(Array.from({ length: n }, () => rng.normal()));
      const augmented = bOrthonormalize([...Xcols, cand], applyB);
      Xcols = augmented.Q;
      BXcols = augmented.BQ;
    }
  }
  let AXcols = Xcols.map((col) => opA.matvec(col));

  // Initial Rayleigh-Ritz on X
  const rayleighRitz = (
    S: number[][],
    AS: number[][],
    BS: number[][]
  ): {
    eigs: number[];
    Xnew: number[][];
    AXnew: number[][];
    BXnew: number[][];
    coeffs: number[][];
  } => {
    const dim = S.length;
    const G: number[][] = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
    for (let i = 0; i < dim; i++) {
      for (let j = i; j < dim; j++) {
        const val = 0.5 * (dotVec(S[i], AS[j]) + dotVec(S[j], AS[i]));
        G[i][j] = val;
        G[j][i] = val;
      }
    }
    const { values, vectors } = symmetricJacobi(G);
    const order = Array.from({ length: dim }, (_, i) => i).sort((a, b) =>
      largest ? values[b] - values[a] : values[a] - values[b]
    );
    const topIdx = order.slice(0, k);
    const eigs = topIdx.map((idx) => values[idx]);
    const coeffs = topIdx.map((idx) => Array.from({ length: dim }, (_, r) => vectors[r][idx]));

    const combine = (basis: number[][], c: number[]): number[] => {
      const out = new Array<number>(n).fill(0);
      for (let r = 0; r < dim; r++) {
        const cr = c[r];
        if (cr === 0) continue;
        const br = basis[r];
        for (let i = 0; i < n; i++) out[i] += cr * br[i];
      }
      return out;
    };

    const Xnew = coeffs.map((c) => combine(S, c));
    const AXnew = coeffs.map((c) => combine(AS, c));
    const BXnew = coeffs.map((c) => combine(BS, c));
    return { eigs, Xnew, AXnew, BXnew, coeffs };
  };

  let initRR = rayleighRitz(Xcols, AXcols, BXcols);
  let lambda = initRR.eigs;
  Xcols = initRR.Xnew;
  AXcols = initRR.AXnew;
  BXcols = initRR.BXnew;

  let Pcols: number[][] = [];

  let residualNorms = new Array<number>(k).fill(Infinity);
  let converged = false;
  let iterations = 0;

  for (let iter = 1; iter <= maxIter; iter++) {
    iterations = iter;
    const Wactive: number[][] = [];
    let allConverged = true;

    for (let j = 0; j < k; j++) {
      const rj = axpyVec(-lambda[j], BXcols[j], AXcols[j]);
      const rNorm = norm2(rj);
      residualNorms[j] = rNorm;
      const denom = norm2(AXcols[j]) + Math.abs(lambda[j]) * norm2(BXcols[j]) + 1;
      if (rNorm / denom > tol) {
        allConverged = false;
        Wactive.push(projectOutY(applyM(rj)));
      }
    }

    if (allConverged) {
      converged = true;
      break;
    }

    // Build B-orthonormal trial subspace [X, W_ortho, P_ortho]
    const S: number[][] = Xcols.slice();
    const BS: number[][] = BXcols.slice();
    const AS: number[][] = AXcols.slice();

    const appendOrtho = (candidates: number[][]): number => {
      let added = 0;
      for (const raw of candidates) {
        let v = raw.slice();
        let Bv = applyB(v);
        for (let pass = 0; pass < 2; pass++) {
          for (let j = 0; j < S.length; j++) {
            const c = dotVec(BS[j], v);
            v = axpyVec(-c, S[j], v);
            Bv = axpyVec(-c, BS[j], Bv);
          }
        }
        const vBv = dotVec(v, Bv);
        if (vBv <= 1e-24) continue;
        const invN = 1 / Math.sqrt(vBv);
        const q = v.map((val) => val * invN);
        S.push(q);
        BS.push(Bv.map((val) => val * invN));
        AS.push(opA.matvec(q));
        added++;
      }
      return added;
    };

    const wCount = appendOrtho(Wactive);
    const pCount = appendOrtho(Pcols);

    const rr = rayleighRitz(S, AS, BS);
    lambda = rr.eigs;

    // Extract next search direction block P from the non-X portion of the Ritz coefficients
    const nextP: number[][] = [];
    if (wCount + pCount > 0) {
      for (let j = 0; j < k; j++) {
        const cj = rr.coeffs[j];
        const pj = new Array<number>(n).fill(0);
        const bpj = new Array<number>(n).fill(0);
        for (let idx = k; idx < S.length; idx++) {
          const c = cj[idx];
          if (c === 0) continue;
          for (let i = 0; i < n; i++) {
            pj[i] += c * S[idx][i];
            bpj[i] += c * BS[idx][i];
          }
        }
        const pNorm = Math.sqrt(Math.max(0, dotVec(pj, bpj)));
        if (pNorm > 1e-12) {
          nextP.push(pj.map((v) => v / pNorm));
        }
      }
    }

    Xcols = rr.Xnew;
    AXcols = rr.AXnew;
    BXcols = rr.BXnew;
    Pcols = nextP;
  }

  // Final residual check if loop finished at maxIter
  if (!converged) {
    let ok = true;
    for (let j = 0; j < k; j++) {
      const rj = axpyVec(-lambda[j], BXcols[j], AXcols[j]);
      const rNorm = norm2(rj);
      residualNorms[j] = rNorm;
      const denom = norm2(AXcols[j]) + Math.abs(lambda[j]) * norm2(BXcols[j]) + 1;
      if (rNorm / denom > tol) ok = false;
    }
    converged = ok;
  }

  // Normalize eigenvectors to unit Euclidean norm when B is identity (already unit B-norm)
  const eigenvectors: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: k }, (_, j) => Xcols[j][i])
  );

  return { eigenvalues: lambda, eigenvectors, converged, iterations, residualNorms };
}

// ============================================================================
// 5. eigsSparse (Restarted Arnoldi + Shift-Invert — scipy.sparse.linalg.eigs)
// ============================================================================

function selectEigenvalueScore(val: SparseComplexValue, which: EigsSparseWhich): number {
  switch (which) {
    case 'LM':
      return Math.hypot(val.re, val.im);
    case 'SM':
      return -Math.hypot(val.re, val.im);
    case 'LR':
      return val.re;
    case 'SR':
      return -val.re;
    case 'LI':
      return Math.abs(val.im);
    case 'SI':
      return -Math.abs(val.im);
  }
}

/**
 * Compute `k` eigenvalues and eigenvectors of a general (possibly nonsymmetric)
 * square sparse matrix or {@link LinearOperator} via restarted Arnoldi iteration
 * with optional shift-invert `sigma`, matching `scipy.sparse.linalg.eigs`.
 *
 * @param A - Square `n × n` matrix or {@link LinearOperator}.
 * @param k - Number of eigenpairs to compute (default `min(6, n)`).
 * @param opts - `{ which?, sigma?, ncv?, tol?, maxIter?, v0? }`.
 * @returns `{ eigenvalues, eigenvectors, converged, iterations }`.
 */
export function eigsSparse(
  A: LinearOperatorLike,
  k?: number,
  opts?: EigsSparseOptions
): EigsSparseResult {
  const op = aslinearoperator(A);
  if (op.rows !== op.cols) {
    throw notSquareError(`eigsSparse: operator must be square, got ${op.rows}×${op.cols}`);
  }
  const n = op.rows;
  if (n === 0) {
    return { eigenvalues: [], eigenvectors: [], converged: true, iterations: 0 };
  }
  const kReq = k ?? Math.min(6, n);
  if (!Number.isInteger(kReq) || kReq < 1 || kReq > n) {
    throw new RangeError(`eigsSparse: k must be an integer in [1, ${n}], got ${String(kReq)}`);
  }

  const which: EigsSparseWhich = opts?.which ?? 'LM';
  if (!['LM', 'SM', 'LR', 'SR', 'LI', 'SI'].includes(which)) {
    throw new TypeError(
      `eigsSparse: which must be 'LM', 'SM', 'LR', 'SR', 'LI', or 'SI', got ${String(which)}`
    );
  }
  const tol = opts?.tol ?? 1e-10;
  const maxIter = opts?.maxIter ?? Math.max(100, 10 * n);
  const sigma = opts?.sigma;

  // Build shift-invert operator (A - sigma * I)^-1 when sigma is provided
  let workMatvec: (x: number[]) => number[];
  let workWhich: EigsSparseWhich = which;
  if (sigma !== undefined) {
    if (isLinearOperator(A)) {
      throw new Error(
        'eigsSparse: shift-invert sigma requires a matrix (not a matrix-free LinearOperator)'
      );
    }
    const csr = inputToCsrComponents(A, 'eigsSparse');
    const aSparse = new SparseMatrix(n, n, csr.values, csr.colIndices, csr.rowPointers);
    const shifted = sigma === 0 ? aSparse : aSparse.subtract(SparseMatrix.identity(n).scale(sigma));
    const lu = splu(shifted);
    workMatvec = (x) => lu.solve(x, 'N');
    // Largest magnitude of (A - sigma I)^-1 corresponds to eigenvalues closest to sigma!
    workWhich = 'LM';
  } else {
    workMatvec = (x) => op.matvec(x);
  }

  const mMax = Math.min(n, Math.max(opts?.ncv ?? Math.max(2 * kReq + 1, 20), kReq + 1));

  // Starting vector
  let v0: number[];
  if (opts?.v0 !== undefined) {
    assertVectorInput('eigsSparse(v0)', opts.v0, n);
    v0 = Array.from(opts.v0);
  } else {
    const rng = createSeededRng(17062);
    v0 = Array.from({ length: n }, () => rng.normal());
  }
  let v0Norm = norm2(v0);
  if (v0Norm < 1e-300) {
    v0 = new Array<number>(n).fill(0);
    v0[0] = 1;
    v0Norm = 1;
  }
  v0 = v0.map((val) => val / v0Norm);

  let bestEigs: SparseComplexValue[] = [];
  let bestVecs: SparseComplexValue[][] = [];
  let converged = false;
  let cycles = 0;

  for (let cycle = 1; cycle <= maxIter; cycle++) {
    cycles = cycle;

    // Build m-step Arnoldi factorization A V = V H + f e_m^T
    const V: number[][] = [v0];
    const H: number[][] = Array.from({ length: mMax }, () => new Array<number>(mMax).fill(0));
    let m = 0;
    let hSub = 0;

    for (let j = 0; j < mMax; j++) {
      let w = workMatvec(V[j]);
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i <= j; i++) {
          const hij = dotVec(w, V[i]);
          H[i][j] += hij;
          w = axpyVec(-hij, V[i], w);
        }
      }
      const wNorm = norm2(w);
      m = j + 1;
      if (j + 1 < mMax) {
        if (wNorm > 1e-14) {
          H[j + 1][j] = wNorm;
          V.push(w.map((val) => val / wNorm));
        } else {
          // Exact invariant subspace found; if m < kReq, inject a fresh orthogonal vector
          if (m < kReq) {
            const rng = createSeededRng(17062 + cycle * 97 + j);
            let fresh = Array.from({ length: n }, () => rng.normal());
            for (let pass = 0; pass < 2; pass++) {
              for (let i = 0; i < V.length; i++) {
                fresh = axpyVec(-dotVec(fresh, V[i]), V[i], fresh);
              }
            }
            const fNorm = norm2(fresh);
            if (fNorm > 1e-14) {
              V.push(fresh.map((val) => val / fNorm));
            } else {
              hSub = 0;
              break;
            }
          } else {
            hSub = 0;
            break;
          }
        }
      } else {
        hSub = wNorm;
      }
    }

    // Solve the small m × m Hessenberg eigenproblem via matrix/eig
    const Hm = DenseMatrix.fromArray(H.slice(0, m).map((row) => row.slice(0, m)));
    const smallEig = eig(Hm);

    // Map eigenvalues back if shift-invert was active, and select top kReq
    const candidates = smallEig.values.map((mu, idx) => {
      let lambda: SparseComplexValue = { re: mu.re, im: mu.im };
      if (sigma !== undefined) {
        const denom = mu.re * mu.re + mu.im * mu.im;
        lambda =
          denom > 1e-300
            ? { re: sigma + mu.re / denom, im: -mu.im / denom }
            : { re: Infinity, im: 0 };
      }
      // Residual bound for Arnoldi Ritz pair: |h_{m, m-1}| * |y_{m-1}|
      const yLastRe = smallEig.vectors[idx][m - 1];
      const yLastIm = smallEig.vectorsIm[idx][m - 1];
      const ritzRes = hSub * Math.hypot(yLastRe, yLastIm);
      const scale = Math.max(1, Math.hypot(mu.re, mu.im));
      return {
        idx,
        mu,
        lambda,
        score: selectEigenvalueScore(sigma !== undefined ? mu : lambda, workWhich),
        relRes: ritzRes / scale,
      };
    });

    candidates.sort((a, b) => b.score - a.score);
    const chosen = candidates.slice(0, kReq);

    // Lift Ritz vectors x = V * y (complex)
    const liftedCols: SparseComplexValue[][] = chosen.map((c) => {
      const yRe = smallEig.vectors[c.idx];
      const yIm = smallEig.vectorsIm[c.idx];
      const col: SparseComplexValue[] = Array.from({ length: n }, () => ({ re: 0, im: 0 }));
      for (let j = 0; j < m; j++) {
        const cr = yRe[j];
        const ci = yIm[j];
        if (cr === 0 && ci === 0) continue;
        const vj = V[j];
        for (let i = 0; i < n; i++) {
          col[i].re += cr * vj[i];
          col[i].im += ci * vj[i];
        }
      }
      let normSq = 0;
      for (let i = 0; i < n; i++) normSq += col[i].re * col[i].re + col[i].im * col[i].im;
      const invN = normSq > 1e-300 ? 1 / Math.sqrt(normSq) : 1;
      for (let i = 0; i < n; i++) {
        col[i].re *= invN;
        col[i].im *= invN;
      }
      return col;
    });

    bestEigs = chosen.map((c) => c.lambda);
    bestVecs = Array.from({ length: n }, (_, i) =>
      Array.from({ length: kReq }, (_, j) => liftedCols[j][i])
    );

    const allOk = chosen.every((c) => c.relRes <= tol) || m === n || hSub <= 1e-14;
    if (allOk) {
      converged = true;
      break;
    }

    // Restart with a normalized real combination of the top Ritz vectors (preserving invariant content)
    const nextStart = new Array<number>(n).fill(0);
    for (let j = 0; j < kReq; j++) {
      const col = liftedCols[j];
      for (let i = 0; i < n; i++) nextStart[i] += col[i].re + col[i].im;
    }
    const nextNorm = norm2(nextStart);
    if (nextNorm > 1e-300) {
      v0 = nextStart.map((val) => val / nextNorm);
    } else {
      break;
    }
  }

  return { eigenvalues: bestEigs, eigenvectors: bestVecs, converged, iterations: cycles };
}
