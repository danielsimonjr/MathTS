/**
 * Iterative symmetric eigensolver — Lanczos tridiagonalization + Rayleigh-Ritz.
 *
 * For large symmetric problems where the dense `eigs` (full O(n^3)
 * eigendecomposition of the whole matrix) is prohibitive, `eigsh` extracts
 * just the `k` largest or smallest eigenpairs. It builds an orthonormal
 * Krylov basis `V` via the Lanczos iteration (with full reorthogonalization
 * against every prior Lanczos vector, for numerical stability at the small
 * sizes this is exercised at), forming the small tridiagonal projection
 * `T = Vᵀ A V`. `T`'s eigenproblem is solved directly (cyclic Jacobi
 * rotations — `T` is dense-symmetric-small by construction) and lifted back
 * through `V` (Rayleigh-Ritz) to approximate `A`'s eigenpairs. Accepts either
 * a dense matrix or a matvec callback (a linear operator, matching the
 * `krylov.ts` convention) — the matvec form never forms `A` and requires
 * `opts.n` since the dimension can't otherwise be inferred.
 *
 * @packageDocumentation
 */

import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { collectionSize } from '@danielsimonjr/mathts-matrix/internal';
import { sparseOperator } from './sparse-operator.js';
import { mathTyped, norm2 } from '@danielsimonjr/mathts-core';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';

/** A symmetric linear operator: either a dense matrix or a matvec callback `x -> A x`. */
export type EigshOperatorInput = NativeMatrixInput<number[][]> | ((x: number[]) => number[]);

/** Options accepted by {@link eigsh}. */
export interface EigshOptions {
  /** Which end of the spectrum to return: `'LM'` (largest, default) or `'SM'` (smallest). */
  which?: 'LM' | 'SM';
  /** Dimension of `A` — required when `A` is a matvec callback. */
  n?: number;
  /** Convergence tolerance for diagonalizing the small tridiagonal projection (default 1e-10). */
  tol?: number;
  /** Maximum Lanczos steps (default `min(max(2k + 20, 20), n)`). */
  maxIter?: number;
}

/**
 * Result of {@link eigsh}.
 *
 * `eigenvectors` is an `n x k` matrix with eigenvectors stored as **columns**:
 * `eigenvectors[i][j]` is the `i`-th component of the `j`-th eigenvector,
 * which corresponds to `eigenvalues[j]`.
 */
export interface EigshResult {
  /** The `k` selected eigenvalues, ordered by `which` (largest-first for `'LM'`, smallest-first for `'SM'`). */
  eigenvalues: number[];
  /** The `k` corresponding eigenvectors, as columns of an `n x k` matrix. */
  eigenvectors: number[][];
}

function isDenseMatrix(a: EigshOperatorInput): a is number[][] {
  return Array.isArray(a);
}

/** Resolve `A` (dense or matvec) into a matvec callback plus the problem dimension. */
function toMatvecAndSize(
  a: EigshOperatorInput,
  nOpt: number | undefined
): { matvec: (x: number[]) => number[]; n: number } {
  if (typeof a !== 'function' && !isDenseMatrix(a)) {
    const dims = collectionSize(a);
    if (dims.length !== 2 || dims[0] !== dims[1])
      throw notSquareError('eigsh: matrix input must be square');
    if (!dims[0]) throw new Error('eigsh: matrix input must be non-empty');
    const sparse = sparseOperator('eigsh', a, dims[0]);
    if (sparse) return { matvec: sparse.multiply, n: dims[0] };
    return toMatvecAndSize(nativeMatrixRows(a) as number[][], nOpt);
  }
  if (isDenseMatrix(a)) {
    const rows = a;
    const n = rows.length;
    if (n === 0) throw new Error('eigsh: dense matrix input must be non-empty');
    if (rows.some((row) => row.length !== n)) {
      throw notSquareError('eigsh: dense matrix input must be square');
    }
    return {
      n,
      matvec: (x: number[]): number[] =>
        rows.map((row) => row.reduce((s, v, j) => s + v * x[j], 0)),
    };
  }
  if (nOpt === undefined) {
    throw new Error(
      'eigsh: a matvec operator requires opts.n (the matrix dimension) since it cannot be inferred from a function'
    );
  }
  return { matvec: a, n: nOpt };
}

function dot(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/** `alpha * x + y` (does not mutate `x`/`y`). */
function axpy(alpha: number, x: number[], y: number[]): number[] {
  const out = new Array<number>(x.length);
  for (let i = 0; i < x.length; i++) out[i] = alpha * x[i] + y[i];
  return out;
}

function scale(alpha: number, x: number[]): number[] {
  return x.map((v) => alpha * v);
}

/** Deterministic unit-norm starting vector (no `Math.random`): `v[i] = sin(i + 1)`. */
function startVector(n: number): number[] {
  const v = new Array<number>(n);
  for (let i = 0; i < n; i++) v[i] = Math.sin(i + 1);
  const nrm = norm2(v);
  return nrm > 1e-300 ? scale(1 / nrm, v) : v.map((_, i) => (i === 0 ? 1 : 0));
}

/** Lanczos tridiagonalization with full reorthogonalization. */
function lanczos(matvec: (x: number[]) => number[], n: number, m: number): LanczosResult {
  const V: number[][] = [startVector(n)];
  const alphas: number[] = [];
  const betas: number[] = [];
  let betaNext = 0; // beta after the last computed step (0 on invariant-subspace breakdown)

  for (let j = 0; j < m; j++) {
    const vj = V[j];
    let w = matvec(vj);
    if (j > 0) w = axpy(-betas[j - 1], V[j - 1], w);
    const alpha = dot(w, vj);
    alphas.push(alpha);
    w = axpy(-alpha, vj, w);

    // Full reorthogonalization against every prior Lanczos vector (two passes
    // for numerical stability — classical Gram-Schmidt loses orthogonality
    // fast without it).
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i <= j; i++) {
        const c = dot(w, V[i]);
        w = axpy(-c, V[i], w);
      }
    }

    const beta = norm2(w);
    betaNext = beta < 1e-13 ? 0 : beta;
    if (j === m - 1 || beta < 1e-13) break; // done, or lucky breakdown (invariant subspace found)
    betas.push(beta);
    V.push(scale(1 / beta, w));
  }

  return { V, alphas, betas, betaNext };
}

/**
 * Cyclic Jacobi eigenvalue algorithm for a small dense symmetric matrix.
 * Returns eigenvalues plus eigenvectors as columns of a dense matrix.
 */
function jacobiEigenSymmetric(
  input: number[][],
  tol: number
): { values: number[]; vectors: number[][] } {
  const n = input.length;
  const a = input.map((row) => row.slice());
  const v: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );

  const maxSweeps = 100;
  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let offDiagSumSq = 0;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) offDiagSumSq += a[p][q] * a[p][q];
    }
    if (offDiagSumSq < tol * tol) break;

    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = a[p][q];
        if (Math.abs(apq) < 1e-300) continue;

        const theta = (a[q][q] - a[p][p]) / (2 * apq);
        const sign = theta === 0 ? 1 : Math.sign(theta);
        const t = sign / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;

        const app = a[p][p];
        const aqq = a[q][q];
        a[p][p] = c * c * app - 2 * s * c * apq + s * s * aqq;
        a[q][q] = s * s * app + 2 * s * c * apq + c * c * aqq;
        a[p][q] = 0;
        a[q][p] = 0;

        for (let i = 0; i < n; i++) {
          if (i === p || i === q) continue;
          const aip = a[i][p];
          const aiq = a[i][q];
          a[i][p] = c * aip - s * aiq;
          a[p][i] = a[i][p];
          a[i][q] = s * aip + c * aiq;
          a[q][i] = a[i][q];
        }

        for (let i = 0; i < n; i++) {
          const vip = v[i][p];
          const viq = v[i][q];
          v[i][p] = c * vip - s * viq;
          v[i][q] = s * vip + c * viq;
        }
      }
    }
  }

  const values = new Array<number>(n);
  for (let i = 0; i < n; i++) values[i] = a[i][i];
  return { values, vectors: v };
}

type LanczosResult = { V: number[][]; alphas: number[]; betas: number[]; betaNext: number };

type ProjectionSolution = {
  size: number;
  order: Array<{ value: number; index: number }>;
  vectors: number[][];
};

/** Diagonalize the tridiagonal Lanczos projection; null when fewer than k Ritz values exist. */
function solveProjection(
  result: LanczosResult,
  tol: number,
  which: 'LM' | 'SM',
  k: number
): ProjectionSolution | null {
  const { alphas, betas } = result;
  const size = alphas.length;
  if (k > size) return null;
  const T: number[][] = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  for (let i = 0; i < size; i++) {
    T[i][i] = alphas[i];
    if (i + 1 < size) {
      T[i][i + 1] = betas[i];
      T[i + 1][i] = betas[i];
    }
  }
  const { values, vectors } = jacobiEigenSymmetric(T, tol);
  const order = values
    .map((value, index) => ({ value, index }))
    .sort((a1, b1) => (which === 'LM' ? b1.value - a1.value : a1.value - b1.value));
  return { size, order, vectors };
}

/**
 * True when every selected Ritz pair `(theta, x)` satisfies
 * `||A x - theta x|| <= tol * max(1, |theta|)`, unless the Lanczos iteration
 * stopped at an invariant subspace (then the Ritz pairs are exact).
 */
function residualsConverged(
  result: LanczosResult,
  solved: ProjectionSolution,
  tol: number,
  k: number
): boolean {
  // betas of intermediate steps are not needed for the residual identity.
  const { size, order, vectors } = solved;
  const betaLast = result.betaNext;
  if (betaLast === 0) return true; // lucky breakdown: invariant subspace
  for (const { value, index } of order.slice(0, k)) {
    // Lanczos residual identity: ||A x - theta x|| = |beta_m| * |s_m|.
    const residual = Math.abs(betaLast * vectors[size - 1][index]);
    if (residual > tol * Math.max(1, Math.abs(value))) return false;
  }
  return true;
}

/**
 * `eigsh` — the `k` largest or smallest eigenpairs of a **symmetric** matrix
 * via the Lanczos iteration, for problems too large for the dense `eigs`.
 *
 * `A` may be a dense `number[][]` or a matvec callback `x => A x` (in which
 * case `opts.n` is required — the dimension can't be inferred from a
 * function). Eigenvectors are returned as **columns** of an `n x k` matrix:
 * `result.eigenvectors[i][j]` is the `i`-th component of the eigenvector for
 * `result.eigenvalues[j]`.
 *
 * @example
 * eigsh([[2, 1, 0], [1, 2, 1], [0, 1, 2]], 1, { which: 'LM' })
 * // => { eigenvalues: [2 + Math.SQRT2], eigenvectors: [[...]] }
 */
export const eigsh = /* @__PURE__ */ mathTyped('eigsh', {
  any: eigshValue,
  'any, number | undefined': eigshValue,
  'any, number | undefined, Object | undefined': eigshValue,
}) as typeof eigshValue;

function eigshValue(a: EigshOperatorInput, k = 1, opts?: EigshOptions): EigshResult {
  const which = opts?.which ?? 'LM';
  const { matvec, n } = toMatvecAndSize(a, opts?.n);

  if (!Number.isInteger(k) || k < 1 || k > n) {
    throw new Error(`eigsh: k must be an integer between 1 and n (n=${n}), got ${k}`);
  }

  const tol = opts?.tol ?? 1e-10;
  // Grow the Lanczos basis until the k selected Ritz pairs meet the residual
  // tolerance, or the basis spans the whole space (#1601). `maxIter` caps the
  // basis size; by default the cap is n.
  const mStart = Math.min(Math.max(2 * k + 20, 20), n);
  const mCap = Math.min(opts?.maxIter ?? n, n);
  let m = Math.min(mStart, mCap);
  let lanczosResult = lanczos(matvec, n, m);
  let solved = solveProjection(lanczosResult, tol, which, k);
  while (
    solved !== null &&
    lanczosResult.alphas.length < n &&
    m < mCap &&
    !residualsConverged(lanczosResult, solved, tol, k)
  ) {
    m = Math.min(mCap, Math.max(m + 1, Math.ceil(m * 1.5)));
    lanczosResult = lanczos(matvec, n, m);
    solved = solveProjection(lanczosResult, tol, which, k);
  }
  const { V } = lanczosResult;
  if (solved === null) {
    throw new Error(
      `eigsh: Lanczos basis collapsed to ${lanczosResult.alphas.length} vectors (invariant subspace) before ${k} eigenpairs could be extracted`
    );
  }

  const { size, order, vectors } = solved!;

  const eigenvalues = order.slice(0, k).map((o) => o.value);
  const eigenvectors: number[][] = Array.from({ length: n }, () => new Array<number>(k).fill(0));

  for (let col = 0; col < k; col++) {
    const ritzIndex = order[col].index;
    // Lift the Ritz vector (T's eigenvector) back through the Lanczos basis V.
    let full = new Array<number>(n).fill(0);
    for (let i = 0; i < size; i++) {
      full = axpy(vectors[i][ritzIndex], V[i], full);
    }
    const nrm = norm2(full);
    if (nrm > 1e-300) full = scale(1 / nrm, full);
    for (let row = 0; row < n; row++) eigenvectors[row][col] = full[row];
  }

  return { eigenvalues, eigenvectors };
}
