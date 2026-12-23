/**
 * Linear system and symmetric generalized eigenvalue solvers for FEM systems.
 *
 * Uses MathTS's own pivoted Gaussian elimination (`solvePivoted`), Krylov
 * iterative solvers (`cg`, `bicgstab`, `gmres`), and Lanczos (`eigsh`) along
 * with an exact symmetric Cholesky + cyclic Jacobi dense eigensolver for
 * moderate-size FEM pencils `K v = λ M v`.
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import type { SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { solvePivoted } from '../../numeric/matrix-numerics/solve-pivoted.js';
import { cg, bicgstab } from '../../numeric/matrix-numerics/krylov.js';
import {
  SparseAccumulator,
  isSparseSymmetric,
  sparseDiagonal,
  sparseMatvec,
  sparseToDense,
} from './sparse-builder.js';

/** Options for {@link solveFEMLinearSystem}. */
export interface FEMLinearSolverOptions {
  /** Relative residual tolerance for iterative solvers (default `1e-12`). */
  tol?: number;
  /** Maximum Krylov iterations (default `max(500, 4 * n)`). */
  maxIter?: number;
  /** Force direct or iterative solve (`'auto'` selects based on size). */
  method?: 'auto' | 'direct' | 'iterative';
}

/**
 * Solve the linear system `A x = b` where `A` is an assembled FEM {@link SparseMatrix}.
 *
 * Uses partial-pivoted elimination for small/medium systems (`n <= 260`), and
 * Jacobi-preconditioned CG (if symmetric positive-definite) or BiCGSTAB for
 * larger sparse systems, falling back to direct elimination if needed.
 */
export function solveFEMLinearSystem(
  A: SparseMatrix,
  b: readonly number[],
  opts?: FEMLinearSolverOptions
): number[] {
  const n = A.rows;
  if (n !== A.cols) {
    throw notSquareError(`solveFEMLinearSystem: matrix must be square (got ${A.rows}x${A.cols})`);
  }
  if (b.length !== n) {
    throw new Error(`solveFEMLinearSystem: RHS length ${b.length} does not match matrix size ${n}`);
  }
  if (n === 0) return [];
  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(b[i])) {
      throw new RangeError(`solveFEMLinearSystem: non-finite RHS entry at index ${i}`);
    }
  }

  let bNorm = 0;
  for (let i = 0; i < n; i++) bNorm += b[i] * b[i];
  if (bNorm === 0) return new Array<number>(n).fill(0);

  const method = opts?.method ?? 'auto';
  if (method === 'direct' || (method === 'auto' && n <= 260)) {
    const dense = sparseToDense(A);
    return solvePivoted(dense, b.slice(), 1e-14, 'solvepde');
  }

  const tol = opts?.tol ?? 1e-11;
  const maxIter = opts?.maxIter ?? Math.max(500, 4 * n);
  const diag = sparseDiagonal(A);
  const precond = (r: number[]): number[] => {
    const out = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      out[i] = Math.abs(diag[i]) > 1e-30 ? r[i] / diag[i] : r[i];
    }
    return out;
  };
  const matvec = (x: number[]): number[] => sparseMatvec(A, x);
  const sym = isSparseSymmetric(A, 1e-9);
  const posDiag = diag.every((d) => d > 0);

  if (sym && posDiag) {
    const res = cg(matvec, b.slice(), { tol, maxIter, preconditioner: precond });
    if (res.converged && res.x.every(Number.isFinite)) {
      return res.x;
    }
  }
  const resBi = bicgstab(matvec, b.slice(), { tol, maxIter, preconditioner: precond });
  if (resBi.converged && resBi.x.every(Number.isFinite)) {
    return resBi.x;
  }

  if (n <= 700) {
    const dense = sparseToDense(A);
    return solvePivoted(dense, b.slice(), 1e-14, 'solvepde');
  }
  return resBi.x;
}

/**
 * Dense Cholesky factorization `M = L L^T` for symmetric positive-definite `M`.
 * Returns lower-triangular `L`, or `null` if `M` is not positive definite.
 */
function denseCholesky(M: readonly (readonly number[])[]): number[][] | null {
  const n = M.length;
  const L: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = M[i][j];
      for (let k = 0; k < j; k++) sum -= L[i][k] * L[j][k];
      if (i === j) {
        if (!(sum > 0) || !Number.isFinite(sum)) return null;
        L[i][j] = Math.sqrt(sum);
      } else {
        L[i][j] = sum / L[j][j];
      }
    }
  }
  return L;
}

/** Forward substitution: solve `L y = b` for lower-triangular `L`. */
function forwardSub(L: readonly (readonly number[])[], b: readonly number[]): number[] {
  const n = L.length;
  const y = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let k = 0; k < i; k++) s -= L[i][k] * y[k];
    y[i] = s / L[i][i];
  }
  return y;
}

/** Backward substitution: solve `L^T x = y` for lower-triangular `L`. */
function backwardSubTranspose(L: readonly (readonly number[])[], y: readonly number[]): number[] {
  const n = L.length;
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i];
    for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k];
    x[i] = s / L[i][i];
  }
  return x;
}

/**
 * Cyclic Jacobi eigendecomposition of a real symmetric matrix `B` (`n × n`).
 * Returns eigenvalues sorted ascending and orthonormal eigenvectors (as columns `vecs[mode][i]`).
 */
export function symmetricJacobiEig(
  BInput: readonly (readonly number[])[],
  tol = 1e-13,
  maxSweeps = 100
): { values: number[]; vectors: number[][] } {
  const n = BInput.length;
  if (n === 0) return { values: [], vectors: [] };
  const A: number[][] = BInput.map((row) => row.slice());
  // Enforce exact symmetry
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const avg = 0.5 * (A[i][j] + A[j][i]);
      A[i][j] = avg;
      A[j][i] = avg;
    }
  }
  const V: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );

  let scale = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      scale = Math.max(scale, Math.abs(A[i][j]));
    }
  }
  const thresh = tol * Math.max(1, scale);

  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let maxOff = 0;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = Math.abs(A[p][q]);
        if (apq > maxOff) maxOff = apq;
      }
    }
    if (maxOff <= thresh) break;

    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = A[p][q];
        if (Math.abs(apq) <= thresh * 0.1) continue;
        const app = A[p][p];
        const aqq = A[q][q];
        const tau = (aqq - app) / (2 * apq);
        const t = tau >= 0 ? 1 / (tau + Math.hypot(1, tau)) : -1 / (-tau + Math.hypot(1, tau));
        const c = 1 / Math.hypot(1, t);
        const s = t * c;

        A[p][p] = app - t * apq;
        A[q][q] = aqq + t * apq;
        A[p][q] = 0;
        A[q][p] = 0;

        for (let k = 0; k < n; k++) {
          if (k === p || k === q) continue;
          const akp = A[k][p];
          const akq = A[k][q];
          A[k][p] = c * akp - s * akq;
          A[p][k] = A[k][p];
          A[k][q] = s * akp + c * akq;
          A[q][k] = A[k][q];
        }
        for (let k = 0; k < n; k++) {
          const vkp = V[k][p];
          const vkq = V[k][q];
          V[k][p] = c * vkp - s * vkq;
          V[k][q] = s * vkp + c * vkq;
        }
      }
    }
  }

  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => A[a][a] - A[b][b]);
  const values = order.map((idx) => A[idx][idx]);
  const vectors = order.map((col) => Array.from({ length: n }, (_, row) => V[row][col]));
  return { values, vectors };
}

/** {@link solveGeneralizedSymEig} for dense matrices, with all eigenpairs. */
export function solveDenseGeneralizedSymEig(
  K: readonly (readonly number[])[],
  M: readonly (readonly number[])[]
): { eigenvalues: number[]; eigenvectors: number[][] } {
  const sparse = (A: readonly (readonly number[])[]): SparseMatrix => {
    const acc = new SparseAccumulator(A.length, A.length);
    A.forEach((row, i) => row.forEach((x, j) => acc.add(i, j, x)));
    return acc.toSparseMatrix();
  };
  return solveGeneralizedSymEig(sparse(K), sparse(M), [-Infinity, Infinity]);
}

/**
 * Solve the symmetric positive-definite generalized eigenvalue problem
 * `K v = λ M v` for all eigenpairs with `λ ∈ [range[0], range[1]]`.
 *
 * Transforms `K v = λ M v` via Cholesky `M = L L^T` to the standard symmetric
 * eigenproblem `(L^{-1} K L^{-T}) y = λ y`, solves via cyclic Jacobi, and
 * recovers `M`-orthonormal eigenvectors `v = L^{-T} y` (`v^T M v = 1`).
 */
export function solveGeneralizedSymEig(
  K: SparseMatrix,
  M: SparseMatrix,
  range: readonly [number, number]
): { eigenvalues: number[]; eigenvectors: number[][] } {
  const n = K.rows;
  if (n === 0) return { eigenvalues: [], eigenvectors: [] };
  const [lo, hi] = range;
  if (!Number.isFinite(lo) && lo !== -Infinity) {
    throw new RangeError('solvepdeeig: range lower bound must not be NaN');
  }
  if (!Number.isFinite(hi) && hi !== Infinity) {
    throw new RangeError('solvepdeeig: range upper bound must not be NaN');
  }
  if (lo > hi) {
    throw new RangeError(`solvepdeeig: range lower bound (${lo}) must be <= upper bound (${hi})`);
  }

  const Kd = sparseToDense(K);
  const Md = sparseToDense(M);
  const L = denseCholesky(Md);
  if (!L) {
    throw new Error('solvepdeeig: mass matrix is not symmetric positive definite');
  }

  // Compute Y = L^{-1} K, then B = (L^{-1} Y^T)^T = L^{-1} K L^{-T}
  const Y: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let col = 0; col < n; col++) {
    const kCol = Array.from({ length: n }, (_, r) => Kd[r][col]);
    const yCol = forwardSub(L, kCol);
    for (let r = 0; r < n; r++) Y[r][col] = yCol[r];
  }
  const B: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let row = 0; row < n; row++) {
    const bRow = forwardSub(L, Y[row]);
    for (let c = 0; c < n; c++) B[row][c] = bRow[c];
  }

  const { values, vectors } = symmetricJacobiEig(B);
  const eigenvalues: number[] = [];
  const eigenvectors: number[][] = [];
  const eps =
    1e-10 * Math.max(1, Math.abs(lo === -Infinity ? 0 : lo), Math.abs(hi === Infinity ? 0 : hi));

  for (let i = 0; i < values.length; i++) {
    const lam = values[i];
    if (lam >= lo - eps && lam <= hi + eps) {
      const v = backwardSubTranspose(L, vectors[i]);
      // Normalize so v^T M v = 1 and deterministic sign (largest magnitude entry > 0)
      const Mv = sparseMatvec(M, v);
      let normSq = 0;
      let maxIdx = 0;
      let maxAbs = -1;
      for (let j = 0; j < n; j++) {
        normSq += v[j] * Mv[j];
        if (Math.abs(v[j]) > maxAbs) {
          maxAbs = Math.abs(v[j]);
          maxIdx = j;
        }
      }
      const invNorm = normSq > 0 ? 1 / Math.sqrt(normSq) : 1;
      const sign = v[maxIdx] < 0 ? -1 : 1;
      eigenvalues.push(lam);
      eigenvectors.push(v.map((x) => sign * invNorm * x));
    }
  }

  return { eigenvalues, eigenvectors };
}
