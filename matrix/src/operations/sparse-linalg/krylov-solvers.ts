/**
 * Iterative Krylov Solvers & Sparse Least Squares (`bicg`, `bicgstabl`, `cgs`,
 * `qmr`, `tfqmr`, `symmlq`, `lgmres`, `gcrotmk`, `pcg`, `lsqr`, `lsmr`)
 *
 * Matrix-free iterative solvers accepting `SparseMatrix`, any sparse format
 * class, `DenseMatrix`, `LinearOperator`, 2-D `number[][]`, or matvec callbacks
 * without densifying sparse inputs.
 *
 * @packageDocumentation
 */

import { norm2 } from '@danielsimonjr/mathts-core';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { assertVectorInput } from '../../types/sparse-formats/format-types.js';
import { inputToCsrComponents } from '../../types/sparse-formats/formats.js';
import {
  LinearOperator,
  aslinearoperator,
  isLinearOperator,
  type LinearOperatorLike,
} from './linear-operator.js';
import { SuperLU, spilu } from './sparse-direct.js';

/** Operator accepted by sparse iterative solvers: matrix, `LinearOperator`, or matvec callback. */
export type SparseOperatorInput = LinearOperatorLike | ((x: number[]) => number[]);

/** Preconditioner accepted by sparse iterative solvers. */
export type SparsePreconditioner =
  'jacobi' | 'ilu' | LinearOperator | SuperLU | ((r: number[]) => number[]);

/** Common options shared across square sparse Krylov solvers. */
export interface SparseKrylovOptions {
  /** Initial guess vector (default: zero vector). */
  x0?: readonly number[];
  /** Relative residual tolerance `‖b − A x‖₂ / ‖b‖₂` (default `1e-10`). */
  tol?: number;
  /** Maximum iterations (default `min(max(10 * n, 100), 2000)`). */
  maxIter?: number;
  /** Preconditioner (`'jacobi'`, `'ilu'`, `SuperLU`, `LinearOperator`, or `(r) => M⁻¹r`). */
  preconditioner?: SparsePreconditioner;
  /** Adjoint matvec `x -> A^T x` (only required when `A` is a plain callback in `bicg`/`qmr`). */
  rmatvec?: (x: number[]) => number[];
  /** Adjoint preconditioner `r -> M⁻ᵀ r` (for callback preconditioners in `bicg`/`qmr`). */
  rpreconditioner?: (r: number[]) => number[];
}

/** Result returned by square iterative Krylov solvers. */
export interface SparseKrylovResult {
  /** Approximate solution vector. */
  x: number[];
  /** Number of iterations executed. */
  iterations: number;
  /** Whether the relative residual met `tol`. */
  converged: boolean;
  /** Final relative residual `‖b − A x‖₂ / ‖b‖₂` (or absolute residual when `‖b‖₂ = 0`). */
  residual: number;
}

/** Options for {@link bicgstabl}. */
export interface BicgstablOptions extends SparseKrylovOptions {
  /** Polynomial degree `ℓ >= 1` for BiCGSTAB(ℓ) (default `2`). */
  ell?: number;
}

/** Options for {@link qmr}. */
export interface QmrOptions extends SparseKrylovOptions {
  /** Optional left preconditioner `M1⁻¹` (overrides `preconditioner` when supplied). */
  M1?: SparsePreconditioner;
  /** Optional right preconditioner `M2⁻¹`. */
  M2?: SparsePreconditioner;
  /** Adjoint of `M1⁻¹` when `M1` is a callback. */
  M1T?: (r: number[]) => number[];
  /** Adjoint of `M2⁻¹` when `M2` is a callback. */
  M2T?: (r: number[]) => number[];
}

/** Options for {@link lgmres}. */
export interface LgmresOptions extends SparseKrylovOptions {
  /** Inner GMRES Krylov subspace size per outer cycle (default `30`). */
  innerM?: number;
  /** Number of outer approximation vectors retained across restarts (default `3`). */
  outerK?: number;
}

/** Options for {@link gcrotmk}. */
export interface GcrotmkOptions extends SparseKrylovOptions {
  /** Inner GMRES subspace size per outer cycle (default `20`). */
  m?: number;
  /** Maximum recycled subspace dimension (default `m`). */
  k?: number;
}

/** Options for {@link pcg}. */
export interface PcgOptions extends SparseKrylovOptions {
  /** Optional first split preconditioner factor `M1⁻¹`. */
  M1?: SparsePreconditioner;
  /** Optional second split preconditioner factor `M2⁻¹`. */
  M2?: SparsePreconditioner;
}

/** Options for {@link lsqr} (matching `scipy.sparse.linalg.lsqr`). */
export interface LsqrOptions {
  /** Damping parameter `λ >= 0` solving `min ‖Ax − b‖₂² + λ²‖x‖₂²` (default `0`). */
  damp?: number;
  /** Relative matrix-perturbation stopping tolerance (default `1e-10`). */
  atol?: number;
  /** Relative RHS-perturbation stopping tolerance (default `1e-10`). */
  btol?: number;
  /** Condition-number stopping limit (default `1e8`). */
  conlim?: number;
  /** Maximum iterations (default `max(2 * n, 200)`). */
  iterLim?: number;
  /** Optional initial guess `x0` of length `n`. */
  x0?: readonly number[];
  /** Adjoint matvec `y -> A^T y` (required when `A` is a plain callback). */
  rmatvec?: (y: number[]) => number[];
  /** Number of columns `n` (required when `A` is a plain callback). */
  cols?: number;
}

/** Result returned by {@link lsqr}, matching `scipy.sparse.linalg.lsqr`. */
export interface LsqrResult {
  /** Approximate least-squares solution vector `x`. */
  x: number[];
  /** Stopping reason code (0..7, matching SciPy `lsqr` `istop`). */
  istop: number;
  /** Number of iterations executed. */
  iterations: number;
  /** Residual norm `‖b − A x‖₂`. */
  r1norm: number;
  /** Damped residual norm `sqrt(‖b − A x‖₂² + damp² ‖x‖₂²)`. */
  r2norm: number;
  /** Estimated Frobenius norm of `[A; damp * I]`. */
  anorm: number;
  /** Estimated condition number of `[A; damp * I]`. */
  acond: number;
  /** Estimated norm of `A^T r − damp² x`. */
  arnorm: number;
  /** Solution norm `‖x‖₂`. */
  xnorm: number;
  /** `true` if `istop` indicates convergence (`istop` in `{0, 1, 2, 4, 5}`). */
  converged: boolean;
}

/** Options for {@link lsmr} (matching `scipy.sparse.linalg.lsmr`). */
export interface LsmrOptions {
  /** Damping parameter `λ >= 0` (default `0`). */
  damp?: number;
  /** Stopping tolerance `atol` (default `1e-10`). */
  atol?: number;
  /** Stopping tolerance `btol` (default `1e-10`). */
  btol?: number;
  /** Condition-number stopping limit (default `1e8`). */
  conlim?: number;
  /** Maximum iterations (default `max(2 * min(m, n), 200)`). */
  maxIter?: number;
  /** Optional initial guess `x0` of length `n`. */
  x0?: readonly number[];
  /** Adjoint matvec `y -> A^T y` (required when `A` is a plain callback). */
  rmatvec?: (y: number[]) => number[];
  /** Number of columns `n` (required when `A` is a plain callback). */
  cols?: number;
}

/** Result returned by {@link lsmr}, matching `scipy.sparse.linalg.lsmr`. */
export interface LsmrResult {
  /** Approximate least-squares solution vector `x`. */
  x: number[];
  /** Stopping reason code (0..7, matching SciPy `lsmr` `istop`). */
  istop: number;
  /** Number of iterations executed. */
  iterations: number;
  /** Residual norm `‖b − A x‖₂` (or damped residual norm when `damp > 0`). */
  normr: number;
  /** Estimated norm of `A^T r − damp² x`. */
  normar: number;
  /** Estimated Frobenius norm of `A`. */
  norma: number;
  /** Estimated condition number of `A`. */
  conda: number;
  /** Solution norm `‖x‖₂`. */
  normx: number;
  /** `true` if `istop` indicates convergence (`istop` in `{0, 1, 2, 4, 5}`). */
  converged: boolean;
}

// ============================================================================
// Vector & Operator Helpers
// ============================================================================

function dot(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function axpy(alpha: number, x: readonly number[], y: readonly number[]): number[] {
  const n = x.length;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = alpha * x[i] + y[i];
  return out;
}

function scaleVec(alpha: number, x: readonly number[]): number[] {
  const n = x.length;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = alpha * x[i];
  return out;
}

function subVec(a: readonly number[], b: readonly number[]): number[] {
  const n = a.length;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = a[i] - b[i];
  return out;
}

function addVec(a: readonly number[], b: readonly number[]): number[] {
  const n = a.length;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = a[i] + b[i];
  return out;
}

function zerosVec(n: number): number[] {
  return new Array<number>(n).fill(0);
}

function defaultIterLimit(n: number): number {
  return Math.min(Math.max(n * 10, 100), 2000);
}

function relRes(rNorm: number, bNorm: number): number {
  return bNorm > 0 ? rNorm / bNorm : rNorm;
}

function trueRelRes(
  matvec: (x: number[]) => number[],
  x: readonly number[],
  b: readonly number[],
  bNorm: number
): number {
  return relRes(norm2(subVec(b, matvec(Array.from(x)))), bNorm);
}

interface ResolvedSquareOp {
  n: number;
  matvec: (x: number[]) => number[];
  rmatvec?: (x: number[]) => number[];
}

function resolveSquareOperator(
  name: string,
  A: SparseOperatorInput,
  b: readonly number[],
  opts?: SparseKrylovOptions
): ResolvedSquareOp {
  if (!Array.isArray(b)) {
    throw new TypeError(`${name}: right-hand side b must be a numeric array`);
  }
  const n = b.length;
  assertVectorInput(name, b, n);

  if (typeof A === 'function') {
    return { n, matvec: A, rmatvec: opts?.rmatvec };
  }
  const op = aslinearoperator(A);
  if (op.rows !== op.cols) {
    throw notSquareError(`${name}: operator must be square, got ${op.rows}×${op.cols}`);
  }
  if (op.rows !== n) {
    throw new RangeError(`${name}: operator size ${op.rows} does not match RHS length ${n}`);
  }
  return {
    n,
    matvec: (x) => op.matvec(x),
    rmatvec: op.hasAdjoint ? (x) => op.rmatvec(x) : opts?.rmatvec,
  };
}

interface ResolvedPreconditioner {
  apply: (r: number[]) => number[];
  applyT: (r: number[]) => number[];
}

function resolveSparsePreconditioner(
  name: string,
  A: SparseOperatorInput,
  precond: SparsePreconditioner | undefined,
  rprecond?: (r: number[]) => number[]
): ResolvedPreconditioner {
  if (precond === undefined) {
    return { apply: (r) => r.slice(), applyT: (r) => r.slice() };
  }
  if (typeof precond === 'function') {
    return { apply: precond, applyT: rprecond ?? precond };
  }
  if (precond instanceof SuperLU) {
    return {
      apply: (r) => precond.solve(r, 'N'),
      applyT: (r) => precond.solve(r, 'T'),
    };
  }
  if (isLinearOperator(precond)) {
    return {
      apply: (r) => precond.matvec(r),
      applyT: precond.hasAdjoint ? (r) => precond.rmatvec(r) : (r) => precond.matvec(r),
    };
  }
  if (typeof A === 'function' || isLinearOperator(A)) {
    throw new Error(
      `${name}: '${precond}' preconditioner requires a matrix (not a matrix-free operator)`
    );
  }
  if (precond === 'jacobi') {
    const csr = inputToCsrComponents(A, name);
    const invDiag = new Float64Array(csr.rows);
    for (let i = 0; i < csr.rows; i++) {
      let d = 0;
      for (let p = csr.rowPointers[i]; p < csr.rowPointers[i + 1]; p++) {
        if (csr.colIndices[p] === i) {
          d = csr.values[p];
          break;
        }
      }
      if (d === 0) {
        throw new Error(
          `${name}: Jacobi preconditioner requires non-zero diagonal (A[${i},${i}] = 0)`
        );
      }
      invDiag[i] = 1 / d;
    }
    const fn = (r: number[]) => r.map((v, i) => v * invDiag[i]);
    return { apply: fn, applyT: fn };
  }
  if (precond === 'ilu') {
    const ilu = spilu(A);
    return {
      apply: (r) => ilu.solve(r, 'N'),
      applyT: (r) => ilu.solve(r, 'T'),
    };
  }
  throw new TypeError(`${name}: unsupported preconditioner '${String(precond)}'`);
}

function validateInitialGuess(
  name: string,
  x0: readonly number[] | undefined,
  n: number
): number[] {
  if (x0 === undefined) return zerosVec(n);
  assertVectorInput(`${name}(x0)`, x0, n);
  return Array.from(x0);
}

/** Solve small dense `(m × k)` least squares `min ‖H y − g‖₂` via Householder QR. */
function solveSmallLeastSquares(H: number[][], g: number[], m: number, k: number): number[] {
  if (k === 0) return [];
  const R = Array.from({ length: m }, (_, i) => H[i].slice(0, k));
  const rhs = g.slice(0, m);

  for (let col = 0; col < k && col < m; col++) {
    let normSq = 0;
    for (let i = col; i < m; i++) normSq += R[i][col] * R[i][col];
    const colNorm = Math.sqrt(normSq);
    if (colNorm < 1e-300) continue;
    const sign = R[col][col] >= 0 ? 1 : -1;
    const u0 = R[col][col] + sign * colNorm;
    const v = new Array<number>(m - col);
    v[0] = 1;
    let vNormSq = 1;
    for (let i = col + 1; i < m; i++) {
      v[i - col] = R[i][col] / u0;
      vNormSq += v[i - col] * v[i - col];
    }
    const beta = 2 / vNormSq;
    for (let j = col; j < k; j++) {
      let s = 0;
      for (let i = col; i < m; i++) s += v[i - col] * R[i][j];
      const f = beta * s;
      for (let i = col; i < m; i++) R[i][j] -= f * v[i - col];
    }
    let sRhs = 0;
    for (let i = col; i < m; i++) sRhs += v[i - col] * rhs[i];
    const fRhs = beta * sRhs;
    for (let i = col; i < m; i++) rhs[i] -= fRhs * v[i - col];
  }

  const y = new Array<number>(k).fill(0);
  for (let i = Math.min(k, m) - 1; i >= 0; i--) {
    let s = rhs[i];
    for (let j = i + 1; j < k; j++) s -= R[i][j] * y[j];
    y[i] = Math.abs(R[i][i]) > 1e-14 ? s / R[i][i] : 0;
  }
  return y;
}

/** Orthogonal plane rotation `symOrtho(a, b)` matching Paige & Saunders (1982) / SciPy. */
function symOrtho(a: number, b: number): { c: number; s: number; r: number } {
  if (b === 0) {
    return { c: a >= 0 ? 1 : -1, s: 0, r: Math.abs(a) };
  }
  if (a === 0) {
    return { c: 0, s: b >= 0 ? 1 : -1, r: Math.abs(b) };
  }
  if (Math.abs(b) > Math.abs(a)) {
    const tau = a / b;
    const s = (b >= 0 ? 1 : -1) / Math.sqrt(1 + tau * tau);
    const c = s * tau;
    const r = b / s;
    return { c, s, r };
  }
  const tau = b / a;
  const c = (a >= 0 ? 1 : -1) / Math.sqrt(1 + tau * tau);
  const s = c * tau;
  const r = a / c;
  return { c, s, r };
}

// ============================================================================
// 1. BiCG (Biconjugate Gradient)
// ============================================================================

/**
 * Biconjugate Gradient (BiCG) iterative solver for general nonsymmetric square
 * systems `A x = b`, matching `scipy.sparse.linalg.bicg` and MATLAB `bicg`.
 *
 * Requires both `A x` and `A^T x` (supplied automatically for matrices and
 * adjoint-equipped {@link LinearOperator}s, or via `opts.rmatvec`).
 *
 * @param A - Square matrix, {@link LinearOperator}, or matvec callback.
 * @param b - Right-hand side vector.
 * @param opts - Solver tolerances, iteration limit, and optional preconditioner.
 * @returns `{ x, iterations, converged, residual }`.
 */
export function bicg(
  A: SparseOperatorInput,
  b: readonly number[],
  opts?: SparseKrylovOptions
): SparseKrylovResult {
  const { n, matvec, rmatvec } = resolveSquareOperator('bicg', A, b, opts);
  if (n === 0) return { x: [], iterations: 0, converged: true, residual: 0 };
  if (!rmatvec) {
    throw new Error('bicg: operator must provide adjoint rmatvec (or pass opts.rmatvec)');
  }
  const M = resolveSparsePreconditioner('bicg', A, opts?.preconditioner, opts?.rpreconditioner);
  const tol = opts?.tol ?? 1e-10;
  const maxIter = opts?.maxIter ?? defaultIterLimit(n);
  const bNorm = norm2(Array.from(b));

  let x = validateInitialGuess('bicg', opts?.x0, n);
  let r = subVec(b, matvec(x));
  let rTilde = r.slice();
  let residual = relRes(norm2(r), bNorm);
  if (residual <= tol) {
    return { x, iterations: 0, converged: true, residual };
  }

  let rhoPrev = 1;
  let p = zerosVec(n);
  let pTilde = zerosVec(n);
  let iterations = 0;

  for (let iter = 1; iter <= maxIter; iter++) {
    iterations = iter;
    const z = M.apply(r);
    const zTilde = M.applyT(rTilde);
    const rho = dot(z, rTilde);
    if (Math.abs(rho) < 1e-300) break;

    if (iter === 1) {
      p = z.slice();
      pTilde = zTilde.slice();
    } else {
      const beta = rho / rhoPrev;
      p = axpy(beta, p, z);
      pTilde = axpy(beta, pTilde, zTilde);
    }

    const q = matvec(p);
    const qTilde = rmatvec(pTilde);
    const pTq = dot(pTilde, q);
    if (Math.abs(pTq) < 1e-300) break;

    const alpha = rho / pTq;
    x = axpy(alpha, p, x);
    r = axpy(-alpha, q, r);
    rTilde = axpy(-alpha, qTilde, rTilde);
    rhoPrev = rho;

    residual = relRes(norm2(r), bNorm);
    if (residual <= tol) {
      return { x, iterations, converged: true, residual };
    }
  }

  residual = trueRelRes(matvec, x, b, bNorm);
  return { x, iterations, converged: residual <= tol, residual };
}

// ============================================================================
// 2. BiCGSTAB(ℓ) (Sleijpen & Fokkema 1993 — MATLAB bicgstabl)
// ============================================================================

/**
 * BiCGSTAB(ℓ) iterative solver for general nonsymmetric square systems `A x = b`
 * (Sleijpen & Fokkema 1993, matching MATLAB `bicgstabl`).
 *
 * Generalizes BiCGSTAB by alternating `ℓ` BiCG steps with an `ℓ`-dimensional
 * minimal-residual polynomial step, improving convergence when `A` has complex
 * eigenvalues.
 *
 * @param A - Square matrix, {@link LinearOperator}, or matvec callback.
 * @param b - Right-hand side vector.
 * @param opts - `{ ell?: number, tol?, maxIter?, x0?, preconditioner? }`.
 * @returns `{ x, iterations, converged, residual }`.
 */
export function bicgstabl(
  A: SparseOperatorInput,
  b: readonly number[],
  opts?: BicgstablOptions
): SparseKrylovResult {
  const { n, matvec } = resolveSquareOperator('bicgstabl', A, b, opts);
  if (n === 0) return { x: [], iterations: 0, converged: true, residual: 0 };
  const ell = opts?.ell ?? 2;
  if (!Number.isInteger(ell) || ell < 1) {
    throw new RangeError(`bicgstabl: ell must be a positive integer, got ${String(ell)}`);
  }
  const M = resolveSparsePreconditioner('bicgstabl', A, opts?.preconditioner);
  const tol = opts?.tol ?? 1e-10;
  const maxIter = opts?.maxIter ?? defaultIterLimit(n);
  const bNorm = norm2(Array.from(b));

  let x = validateInitialGuess('bicgstabl', opts?.x0, n);
  const r0 = subVec(b, matvec(x));
  let residual = relRes(norm2(r0), bNorm);
  if (residual <= tol) {
    return { x, iterations: 0, converged: true, residual };
  }

  const rTilde = r0.slice();
  let rho0 = 1;
  let alpha = 0;
  let omega = 1;

  const u: number[][] = Array.from({ length: ell + 1 }, () => zerosVec(n));
  const r: number[][] = Array.from({ length: ell + 1 }, () => zerosVec(n));
  r[0] = r0.slice();

  let iterations = 0;
  while (iterations < maxIter) {
    iterations++;
    rho0 = -omega * rho0;
    if (Math.abs(rho0) < 1e-300) break;

    // BiCG part (j = 0..ell-1)
    let breakdown = false;
    for (let j = 0; j < ell; j++) {
      const rho1 = dot(r[j], rTilde);
      if (Math.abs(rho0) < 1e-300) {
        breakdown = true;
        break;
      }
      const beta = (alpha * rho1) / rho0;
      rho0 = rho1;
      for (let i = 0; i <= j; i++) {
        u[i] = subVec(r[i], scaleVec(beta, u[i]));
      }
      u[j + 1] = matvec(M.apply(u[j]));
      const gamma = dot(u[j + 1], rTilde);
      if (Math.abs(gamma) < 1e-300) {
        breakdown = true;
        break;
      }
      alpha = rho0 / gamma;
      for (let i = 0; i <= j; i++) {
        r[i] = axpy(-alpha, u[i + 1], r[i]);
      }
      r[j + 1] = matvec(M.apply(r[j]));
      x = axpy(alpha, M.apply(u[0]), x);

      const curRes = relRes(norm2(r[0]), bNorm);
      if (curRes <= tol) {
        residual = trueRelRes(matvec, x, b, bNorm);
        return { x, iterations, converged: residual <= tol, residual };
      }
    }
    if (breakdown) break;

    // MR part: Gram matrix tau[i][j] and orthogonalization of r[1..ell]
    const tau: number[][] = Array.from({ length: ell + 1 }, () =>
      new Array<number>(ell + 1).fill(0)
    );
    const sigma = new Array<number>(ell + 1).fill(0);
    const gammaP = new Array<number>(ell + 1).fill(0);

    for (let j = 1; j <= ell; j++) {
      for (let i = 1; i < j; i++) {
        if (sigma[i] > 1e-300) {
          tau[i][j] = dot(r[j], r[i]) / sigma[i];
          r[j] = axpy(-tau[i][j], r[i], r[j]);
        }
      }
      sigma[j] = dot(r[j], r[j]);
      gammaP[j] = sigma[j] > 1e-300 ? dot(r[0], r[j]) / sigma[j] : 0;
    }

    const gamma = new Array<number>(ell + 1).fill(0);
    gamma[ell] = gammaP[ell];
    omega = gamma[ell];
    for (let j = ell - 1; j >= 1; j--) {
      let s = gammaP[j];
      for (let i = j + 1; i <= ell; i++) s -= tau[j][i] * gamma[i];
      gamma[j] = s;
    }

    const gammaPP = new Array<number>(ell).fill(0);
    for (let j = 1; j <= ell - 1; j++) {
      let s = gamma[j + 1];
      for (let i = j + 1; i <= ell - 1; i++) s += tau[j][i] * gamma[i + 1];
      gammaPP[j] = s;
    }

    // Update x, r[0], u[0]
    x = axpy(gamma[1], M.apply(r[0]), x);
    r[0] = axpy(-gammaP[ell], r[ell], r[0]);
    u[0] = axpy(-gamma[ell], u[ell], u[0]);
    for (let j = 1; j <= ell - 1; j++) {
      u[0] = axpy(-gamma[j], u[j], u[0]);
      x = axpy(gammaPP[j], M.apply(r[j]), x);
      r[0] = axpy(-gammaP[j], r[j], r[0]);
    }

    residual = relRes(norm2(r[0]), bNorm);
    if (residual <= tol) {
      residual = trueRelRes(matvec, x, b, bNorm);
      return { x, iterations, converged: residual <= tol, residual };
    }
    if (Math.abs(omega) < 1e-300) break;
  }

  residual = trueRelRes(matvec, x, b, bNorm);
  return { x, iterations, converged: residual <= tol, residual };
}

// ============================================================================
// 3. CGS (Conjugate Gradient Squared — Sonneveld 1989)
// ============================================================================

/**
 * Conjugate Gradient Squared (CGS) transpose-free iterative solver for general
 * nonsymmetric square systems `A x = b`, matching `scipy.sparse.linalg.cgs`
 * and MATLAB `cgs`.
 *
 * @param A - Square matrix, {@link LinearOperator}, or matvec callback.
 * @param b - Right-hand side vector.
 * @param opts - Solver tolerances, iteration limit, and optional preconditioner.
 * @returns `{ x, iterations, converged, residual }`.
 */
export function cgs(
  A: SparseOperatorInput,
  b: readonly number[],
  opts?: SparseKrylovOptions
): SparseKrylovResult {
  const { n, matvec } = resolveSquareOperator('cgs', A, b, opts);
  if (n === 0) return { x: [], iterations: 0, converged: true, residual: 0 };
  const M = resolveSparsePreconditioner('cgs', A, opts?.preconditioner);
  const tol = opts?.tol ?? 1e-10;
  const maxIter = opts?.maxIter ?? defaultIterLimit(n);
  const bNorm = norm2(Array.from(b));

  let x = validateInitialGuess('cgs', opts?.x0, n);
  let r = subVec(b, matvec(x));
  const rTilde = r.slice();

  let residual = relRes(norm2(r), bNorm);
  if (residual <= tol) {
    return { x, iterations: 0, converged: true, residual };
  }

  let rhoPrev = 1;
  let u = zerosVec(n);
  let p = zerosVec(n);
  let q = zerosVec(n);
  let iterations = 0;

  for (let iter = 1; iter <= maxIter; iter++) {
    iterations = iter;
    const rho = dot(rTilde, r);
    if (Math.abs(rho) < 1e-300) break;

    if (iter === 1) {
      u = r.slice();
      p = u.slice();
    } else {
      const beta = rho / rhoPrev;
      u = axpy(beta, q, r);
      p = addVec(u, scaleVec(beta, addVec(q, scaleVec(beta, p))));
    }

    const pHat = M.apply(p);
    const vHat = matvec(pHat);
    const rTv = dot(rTilde, vHat);
    if (Math.abs(rTv) < 1e-300) break;

    const alpha = rho / rTv;
    q = axpy(-alpha, vHat, u);
    const uHat = M.apply(addVec(u, q));
    x = axpy(alpha, uHat, x);
    const qHat = matvec(uHat);
    r = axpy(-alpha, qHat, r);
    rhoPrev = rho;

    residual = relRes(norm2(r), bNorm);
    if (residual <= tol) {
      residual = trueRelRes(matvec, x, b, bNorm);
      return { x, iterations, converged: residual <= tol, residual };
    }
  }

  residual = trueRelRes(matvec, x, b, bNorm);
  return { x, iterations, converged: residual <= tol, residual };
}

// ============================================================================
// 4. QMR (Quasi-Minimal Residual — Freund & Nachtigal 1991)
// ============================================================================

/**
 * Quasi-Minimal Residual (QMR) iterative solver with two-sided Lanczos
 * biorthogonalization, matching `scipy.sparse.linalg.qmr` and MATLAB `qmr`.
 *
 * @param A - Square matrix, {@link LinearOperator}, or matvec callback.
 * @param b - Right-hand side vector.
 * @param opts - `{ tol?, maxIter?, x0?, preconditioner?, M1?, M2?, rmatvec? }`.
 * @returns `{ x, iterations, converged, residual }`.
 */
export function qmr(
  A: SparseOperatorInput,
  b: readonly number[],
  opts?: QmrOptions
): SparseKrylovResult {
  const { n, matvec, rmatvec } = resolveSquareOperator('qmr', A, b, opts);
  if (n === 0) return { x: [], iterations: 0, converged: true, residual: 0 };
  if (!rmatvec) {
    throw new Error('qmr: operator must provide adjoint rmatvec (or pass opts.rmatvec)');
  }
  const M1 = resolveSparsePreconditioner(
    'qmr(M1)',
    A,
    opts?.M1 ?? opts?.preconditioner,
    opts?.M1T ?? opts?.rpreconditioner
  );
  const M2 = resolveSparsePreconditioner('qmr(M2)', A, opts?.M2, opts?.M2T);
  const tol = opts?.tol ?? 1e-10;
  const maxIter = opts?.maxIter ?? defaultIterLimit(n);
  const bNorm = norm2(Array.from(b));

  let x = validateInitialGuess('qmr', opts?.x0, n);
  const r0 = subVec(b, matvec(x));
  let residual = relRes(norm2(r0), bNorm);
  if (residual <= tol) {
    return { x, iterations: 0, converged: true, residual };
  }

  let vTilde = r0.slice();
  let y = M1.apply(vTilde);
  let rho = norm2(y);

  let wTilde = r0.slice();
  let z = M2.applyT(wTilde);
  let xi = norm2(z);

  let gamma = 1;
  let eta = -1;
  let theta = 0;
  let eps = 1;
  let v = zerosVec(n);
  let w = zerosVec(n);
  let p = zerosVec(n);
  let q = zerosVec(n);
  let d = zerosVec(n);
  let s = zerosVec(n);

  let iterations = 0;
  for (let iter = 1; iter <= maxIter; iter++) {
    iterations = iter;
    if (rho < 1e-300 || xi < 1e-300) break;

    v = scaleVec(1 / rho, vTilde);
    y = scaleVec(1 / rho, y);
    w = scaleVec(1 / xi, wTilde);
    z = scaleVec(1 / xi, z);

    const delta = dot(z, y);
    if (Math.abs(delta) < 1e-300) break;

    const yTilde = M2.apply(y);
    const zTilde = M1.applyT(z);

    if (iter === 1) {
      p = yTilde.slice();
      q = zTilde.slice();
    } else {
      const f1 = (xi * delta) / eps;
      const f2 = (rho * delta) / eps;
      p = axpy(-f1, p, yTilde);
      q = axpy(-f2, q, zTilde);
    }

    const pTilde = matvec(p);
    eps = dot(q, pTilde);
    if (Math.abs(eps) < 1e-300) break;

    const beta = eps / delta;
    if (Math.abs(beta) < 1e-300) break;

    vTilde = axpy(-beta, v, pTilde);
    y = M1.apply(vTilde);
    const rhoPrev = rho;
    rho = norm2(y);

    wTilde = axpy(-beta, w, rmatvec(q));
    z = M2.applyT(wTilde);
    xi = norm2(z);

    const gammaPrev = gamma;
    const thetaPrev = theta;
    theta = rho / (gammaPrev * Math.abs(beta));
    gamma = 1 / Math.sqrt(1 + theta * theta);
    if (gamma < 1e-300) break;

    eta = (-eta * rhoPrev * gamma * gamma) / (beta * gammaPrev * gammaPrev);

    if (iter === 1) {
      d = scaleVec(eta, p);
      s = scaleVec(eta, pTilde);
    } else {
      const c = thetaPrev * thetaPrev * gamma * gamma;
      d = axpy(c, d, scaleVec(eta, p));
      s = axpy(c, s, scaleVec(eta, pTilde));
    }

    x = addVec(x, d);
    // Running residual r_k = r_{k-1} - s
    // Check true residual directly via running r to match SciPy
    const rEst = subVec(b, matvec(x));
    residual = relRes(norm2(rEst), bNorm);
    if (residual <= tol) {
      return { x, iterations, converged: true, residual };
    }
  }

  residual = trueRelRes(matvec, x, b, bNorm);
  return { x, iterations, converged: residual <= tol, residual };
}

// ============================================================================
// 5. TFQMR (Transpose-Free Quasi-Minimal Residual — Freund 1993)
// ============================================================================

/**
 * Transpose-Free Quasi-Minimal Residual (TFQMR) iterative solver for general
 * nonsymmetric square systems `A x = b`, matching `scipy.sparse.linalg.tfqmr`
 * and MATLAB `tfqmr`.
 *
 * @param A - Square matrix, {@link LinearOperator}, or matvec callback.
 * @param b - Right-hand side vector.
 * @param opts - Solver tolerances, iteration limit, and optional preconditioner.
 * @returns `{ x, iterations, converged, residual }`.
 */
export function tfqmr(
  A: SparseOperatorInput,
  b: readonly number[],
  opts?: SparseKrylovOptions
): SparseKrylovResult {
  const { n, matvec } = resolveSquareOperator('tfqmr', A, b, opts);
  if (n === 0) return { x: [], iterations: 0, converged: true, residual: 0 };
  const M = resolveSparsePreconditioner('tfqmr', A, opts?.preconditioner);
  const tol = opts?.tol ?? 1e-10;
  const maxIter = opts?.maxIter ?? defaultIterLimit(n);
  const bNorm = norm2(Array.from(b));

  let x = validateInitialGuess('tfqmr', opts?.x0, n);
  const r0 = subVec(b, matvec(x));
  let residual = relRes(norm2(r0), bNorm);
  if (residual <= tol) {
    return { x, iterations: 0, converged: true, residual };
  }

  const rStar = r0.slice();
  let u = r0.slice();
  let w = r0.slice();
  let Au = matvec(M.apply(u));
  let v = Au.slice();
  let d = zerosVec(n);

  let tau = norm2(r0);
  let theta = 0;
  let eta = 0;
  let rho = dot(rStar, r0);
  let iterations = 0;

  for (let iter = 1; iter <= maxIter; iter++) {
    iterations = iter;
    if (Math.abs(rho) < 1e-300) break;

    const sigma = dot(rStar, v);
    if (Math.abs(sigma) < 1e-300) break;
    const alpha = rho / sigma;

    // Two half-steps per iteration: u_even = u, u_odd = u - alpha * v
    const uEven = u;
    const uOdd = axpy(-alpha, v, uEven);
    const AuOdd = matvec(M.apply(uOdd));
    const pairU = [uEven, uOdd];
    const pairAu = [Au, AuOdd];

    for (let sIdx = 0; sIdx < 2; sIdx++) {
      const mStep = 2 * iter - 1 + sIdx;
      const uCur = pairU[sIdx];
      const AuCur = pairAu[sIdx];
      w = axpy(-alpha, AuCur, w);
      const dScale = (theta * theta * eta) / alpha;
      d = addVec(uCur, scaleVec(dScale, d));

      theta = norm2(w) / tau;
      const c = 1 / Math.sqrt(1 + theta * theta);
      tau = tau * theta * c;
      eta = c * c * alpha;
      x = axpy(eta, M.apply(d), x);

      // Upper bound on residual: tau * sqrt(mStep + 1)
      if (relRes(tau * Math.sqrt(mStep + 1), bNorm) <= tol) {
        residual = trueRelRes(matvec, x, b, bNorm);
        if (residual <= tol) {
          return { x, iterations, converged: true, residual };
        }
      }
    }

    const rhoNew = dot(rStar, w);
    if (Math.abs(rhoNew) < 1e-300) break;
    const beta = rhoNew / rho;
    rho = rhoNew;

    u = axpy(beta, uOdd, w);
    Au = matvec(M.apply(u));
    v = addVec(Au, scaleVec(beta, addVec(AuOdd, scaleVec(beta, v))));
  }

  residual = trueRelRes(matvec, x, b, bNorm);
  return { x, iterations, converged: residual <= tol, residual };
}

// ============================================================================
// 6. SYMMLQ (Symmetric LQ — Paige & Saunders 1975, MATLAB symmlq)
// ============================================================================

/**
 * Symmetric LQ (SYMMLQ) iterative solver for symmetric (possibly indefinite)
 * square systems `A x = b` (Paige & Saunders 1975, matching MATLAB `symmlq`).
 *
 * Uses preconditioned Lanczos tridiagonalization with Givens LQ factorization,
 * tracking both the LQ iterate and the CG point and returning the better one.
 *
 * @param A - Symmetric square matrix, {@link LinearOperator}, or matvec callback.
 * @param b - Right-hand side vector.
 * @param opts - Solver tolerances, iteration limit, and optional SPD preconditioner.
 * @returns `{ x, iterations, converged, residual }`.
 */
export function symmlq(
  A: SparseOperatorInput,
  b: readonly number[],
  opts?: SparseKrylovOptions
): SparseKrylovResult {
  const { n, matvec } = resolveSquareOperator('symmlq', A, b, opts);
  if (n === 0) return { x: [], iterations: 0, converged: true, residual: 0 };
  const M = resolveSparsePreconditioner('symmlq', A, opts?.preconditioner);
  const tol = opts?.tol ?? 1e-10;
  const maxIter = opts?.maxIter ?? defaultIterLimit(n);
  const bNorm = norm2(Array.from(b));

  const x0 = validateInitialGuess('symmlq', opts?.x0, n);
  let r1 = subVec(b, matvec(x0));
  let residual = relRes(norm2(r1), bNorm);
  if (residual <= tol) {
    return { x: x0, iterations: 0, converged: true, residual };
  }

  let y = M.apply(r1);
  const beta1 = Math.sqrt(Math.max(0, dot(r1, y)));
  if (beta1 < 1e-300) {
    return { x: x0, iterations: 0, converged: residual <= tol, residual };
  }

  // First Lanczos step
  let v = scaleVec(1 / beta1, y);
  let Av = matvec(v);
  let alpha = dot(v, Av);
  let r2 = axpy(-alpha / beta1, r1, Av);
  y = M.apply(r2);
  let beta = Math.sqrt(Math.max(0, dot(r2, y)));
  let oldb = beta1;

  // LQ recurrence state
  let xL = x0.slice();
  let wBar = v.slice();
  let cgnorm = beta1;
  let lqnorm = beta1;
  let gbar = alpha;
  let dbar = beta;
  let rhs1 = beta1;
  let rhs2 = 0;
  let bstep = 0;
  let snprod = 1;
  let tnorm2 = alpha * alpha + beta * beta;

  let iterations = 0;
  let bestX = xL.slice();
  let bestRes = residual;

  for (let iter = 1; iter <= maxIter; iter++) {
    iterations = iter;
    const oldBeta = beta;

    // Next Lanczos vector (for iter >= 2)
    if (iter >= 2) {
      if (beta < 1e-300) break;
      v = scaleVec(1 / beta, y);
      Av = matvec(v);
      const yNext = axpy(-beta / oldb, r1, Av);
      alpha = dot(v, yNext);
      const rNext = axpy(-alpha / beta, r2, yNext);
      r1 = r2;
      r2 = rNext;
      y = M.apply(r2);
      oldb = beta;
      beta = Math.sqrt(Math.max(0, dot(r2, y)));
      tnorm2 += alpha * alpha + oldb * oldb + beta * beta;
    }

    // Plane rotation eliminating oldBeta / dbar
    const rot = symOrtho(gbar, iter === 1 ? beta : oldBeta);
    const cs = rot.c;
    const sn = rot.s;
    const gamma = rot.r;

    if (iter === 1) {
      // Check exact CG step after 1st step
      if (Math.abs(gbar) > 1e-300) {
        const xC1 = axpy(rhs1 / gbar, wBar, xL);
        const resC1 = trueRelRes(matvec, xC1, b, bNorm);
        if (resC1 < bestRes) {
          bestRes = resC1;
          bestX = xC1;
        }
        if (bestRes <= tol) {
          return { x: bestX, iterations, converged: true, residual: bestRes };
        }
      }
      if (beta < 1e-300) break;
      continue;
    }

    const delta = cs * dbar + sn * alpha;
    gbar = sn * dbar - cs * alpha;
    const epsln = sn * beta;
    dbar = -cs * beta;

    const zeta = gamma > 1e-300 ? rhs1 / gamma : 0;
    const rhs1Next = rhs2 - delta * zeta;
    const rhs2Next = -epsln * zeta;
    rhs1 = rhs1Next;
    rhs2 = rhs2Next;

    // Advance xL and wBar
    for (let i = 0; i < n; i++) {
      const wi = cs * wBar[i] + sn * v[i];
      wBar[i] = sn * wBar[i] - cs * v[i];
      xL[i] += zeta * wi;
    }
    bstep += snprod * cs * zeta;
    snprod *= sn;

    lqnorm = Math.sqrt(rhs1 * rhs1 + rhs2 * rhs2);
    cgnorm = Math.abs(gbar) > 1e-300 ? Math.abs((beta * rhs1) / gbar) : Infinity;

    const resL = trueRelRes(matvec, xL, b, bNorm);
    if (resL < bestRes) {
      bestRes = resL;
      bestX = xL.slice();
    }
    if (Math.abs(gbar) > 1e-300) {
      const zbar = rhs1 / gbar;
      const xC = axpy(zbar, wBar, xL);
      const resC = trueRelRes(matvec, xC, b, bNorm);
      if (resC < bestRes) {
        bestRes = resC;
        bestX = xC;
      }
    }
    if (bestRes <= tol || (Math.min(lqnorm, cgnorm) <= tol * Math.sqrt(tnorm2) && bestRes <= tol)) {
      return { x: bestX, iterations, converged: true, residual: bestRes };
    }
  }

  // Silence unused tracking var (kept for diagnostic completeness)
  void bstep;
  return { x: bestX, iterations, converged: bestRes <= tol, residual: bestRes };
}

// ============================================================================
// 7. LGMRES (Loose GMRES — Baker, Jessup & Manteuffel 2005)
// ============================================================================

/**
 * Loose GMRES (LGMRES) restarted iterative solver augmenting each Krylov cycle
 * with `outerK` previous outer approximation vectors, matching
 * `scipy.sparse.linalg.lgmres`.
 *
 * @param A - Square matrix, {@link LinearOperator}, or matvec callback.
 * @param b - Right-hand side vector.
 * @param opts - `{ innerM?: number, outerK?: number, tol?, maxIter?, x0?, preconditioner? }`.
 * @returns `{ x, iterations, converged, residual }`.
 */
export function lgmres(
  A: SparseOperatorInput,
  b: readonly number[],
  opts?: LgmresOptions
): SparseKrylovResult {
  const { n, matvec } = resolveSquareOperator('lgmres', A, b, opts);
  if (n === 0) return { x: [], iterations: 0, converged: true, residual: 0 };
  const M = resolveSparsePreconditioner('lgmres', A, opts?.preconditioner);
  const tol = opts?.tol ?? 1e-10;
  const maxIter = opts?.maxIter ?? defaultIterLimit(n);
  const innerM = Math.max(1, Math.min(opts?.innerM ?? 30, n));
  const outerK = Math.max(0, opts?.outerK ?? 3);
  const bNorm = norm2(Array.from(b));

  let x = validateInitialGuess('lgmres', opts?.x0, n);
  let r = subVec(b, matvec(x));
  let residual = relRes(norm2(r), bNorm);
  if (residual <= tol) {
    return { x, iterations: 0, converged: true, residual };
  }

  // Queue of outer augmentation vectors (z_j, A*z_j)
  const outerV: Array<{ z: number[]; Az: number[] }> = [];
  let totalIters = 0;

  while (totalIters < maxIter) {
    const beta = norm2(r);
    if (beta < 1e-300) break;

    const m = Math.min(innerM, maxIter - totalIters);
    const kAug = outerV.length;
    const totalCols = m + kAug;

    // Arnoldi basis V[0..actualCols] with right preconditioning: Z_j = M^-1 v_j (or outer z_j)
    const V: number[][] = [scaleVec(1 / beta, r)];
    const Z: number[][] = [];
    const H: number[][] = Array.from({ length: totalCols + 1 }, () =>
      new Array<number>(totalCols).fill(0)
    );

    let colsDone = 0;
    let happyBreakdown = false;

    for (let j = 0; j < totalCols; j++) {
      let zj: number[];
      let w: number[];
      if (j < m) {
        totalIters++;
        zj = M.apply(V[j]);
        w = matvec(zj);
      } else {
        const aug = outerV[j - m];
        zj = aug.z;
        w = aug.Az.slice();
      }
      Z.push(zj);

      // Modified Gram-Schmidt with re-orthogonalization
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i <= j; i++) {
          const h = dot(w, V[i]);
          H[i][j] += h;
          w = axpy(-h, V[i], w);
        }
      }
      const wNorm = norm2(w);
      H[j + 1][j] = wNorm;
      colsDone = j + 1;
      if (wNorm > 1e-14) {
        V.push(scaleVec(1 / wNorm, w));
      } else {
        V.push(zerosVec(n));
        if (j < m) {
          happyBreakdown = true;
          break;
        }
      }
    }

    const g = new Array<number>(colsDone + 1).fill(0);
    g[0] = beta;
    const y = solveSmallLeastSquares(H, g, colsDone + 1, colsDone);

    // Compute dx = sum_j y[j] * Z[j]
    let dx = zerosVec(n);
    for (let j = 0; j < colsDone; j++) {
      if (y[j] !== 0) dx = axpy(y[j], Z[j], dx);
    }
    x = addVec(x, dx);
    r = subVec(b, matvec(x));
    residual = relRes(norm2(r), bNorm);
    if (residual <= tol || happyBreakdown) {
      return { x, iterations: totalIters, converged: residual <= tol, residual };
    }

    // Store normalized dx for next outer cycle
    if (outerK > 0) {
      const dxNorm = norm2(dx);
      if (dxNorm > 1e-300) {
        const zNew = scaleVec(1 / dxNorm, dx);
        const AzNew = matvec(zNew);
        if (outerV.length >= outerK) outerV.shift();
        outerV.push({ z: zNew, Az: AzNew });
      }
    }
  }

  return { x, iterations: totalIters, converged: residual <= tol, residual };
}

// ============================================================================
// 8. GCROT(m, k) (Flexible Subspace-Recycling Krylov — de Sturler / Hicken-Zingg)
// ============================================================================

/**
 * Flexible GCROT(m, k) iterative solver recycling an orthogonalized subspace
 * across outer restarts, matching `scipy.sparse.linalg.gcrotmk`.
 *
 * @param A - Square matrix, {@link LinearOperator}, or matvec callback.
 * @param b - Right-hand side vector.
 * @param opts - `{ m?: number, k?: number, tol?, maxIter?, x0?, preconditioner? }`.
 * @returns `{ x, iterations, converged, residual }`.
 */
export function gcrotmk(
  A: SparseOperatorInput,
  b: readonly number[],
  opts?: GcrotmkOptions
): SparseKrylovResult {
  const { n, matvec } = resolveSquareOperator('gcrotmk', A, b, opts);
  if (n === 0) return { x: [], iterations: 0, converged: true, residual: 0 };
  const M = resolveSparsePreconditioner('gcrotmk', A, opts?.preconditioner);
  const tol = opts?.tol ?? 1e-10;
  const maxIter = opts?.maxIter ?? defaultIterLimit(n);
  const mInner = Math.max(1, Math.min(opts?.m ?? 20, n));
  const kRecycle = Math.max(1, opts?.k ?? mInner);
  const bNorm = norm2(Array.from(b));

  let x = validateInitialGuess('gcrotmk', opts?.x0, n);
  let r = subVec(b, matvec(x));
  let residual = relRes(norm2(r), bNorm);
  if (residual <= tol) {
    return { x, iterations: 0, converged: true, residual };
  }

  // Recycled pairs (U[j], C[j]) with C orthonormal and A * U[j] = C[j]
  const CU: Array<{ c: number[]; u: number[] }> = [];
  let totalIters = 0;

  while (totalIters < maxIter) {
    // 1. Project residual orthogonal to C and update x along U
    for (let j = 0; j < CU.length; j++) {
      const alpha = dot(CU[j].c, r);
      if (alpha !== 0) {
        x = axpy(alpha, CU[j].u, x);
        r = axpy(-alpha, CU[j].c, r);
      }
    }
    residual = relRes(norm2(r), bNorm);
    if (residual <= tol) {
      return { x, iterations: totalIters, converged: true, residual };
    }

    const beta = norm2(r);
    if (beta < 1e-300) break;

    const m = Math.min(mInner, maxIter - totalIters);
    const k = CU.length;
    const V: number[][] = [scaleVec(1 / beta, r)];
    const Z: number[][] = [];
    const H: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(m).fill(0));
    const B: number[][] = Array.from({ length: k }, () => new Array<number>(m).fill(0));

    let colsDone = 0;
    for (let j = 0; j < m; j++) {
      totalIters++;
      const zj = M.apply(V[j]);
      Z.push(zj);
      let w = matvec(zj);

      // Orthogonalize against recycled C first (recorded in B)
      for (let i = 0; i < k; i++) {
        const bij = dot(CU[i].c, w);
        B[i][j] = bij;
        w = axpy(-bij, CU[i].c, w);
      }
      // Orthogonalize against inner Arnoldi basis V (recorded in H)
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i <= j; i++) {
          const hij = dot(V[i], w);
          H[i][j] += hij;
          w = axpy(-hij, V[i], w);
        }
      }
      const wNorm = norm2(w);
      H[j + 1][j] = wNorm;
      colsDone = j + 1;
      if (wNorm > 1e-14) {
        V.push(scaleVec(1 / wNorm, w));
      } else {
        V.push(zerosVec(n));
        break;
      }
    }

    // Solve min ‖H y − beta e_1‖₂
    const g = new Array<number>(colsDone + 1).fill(0);
    g[0] = beta;
    const y = solveSmallLeastSquares(H, g, colsDone + 1, colsDone);

    // Compute inner update uNew = Z y - U (B y) and image cNew = V H y
    let uNew = zerosVec(n);
    for (let j = 0; j < colsDone; j++) {
      if (y[j] !== 0) uNew = axpy(y[j], Z[j], uNew);
    }
    for (let i = 0; i < k; i++) {
      let byi = 0;
      for (let j = 0; j < colsDone; j++) byi += B[i][j] * y[j];
      if (byi !== 0) uNew = axpy(-byi, CU[i].u, uNew);
    }

    let cNew = zerosVec(n);
    for (let i = 0; i <= colsDone; i++) {
      let hyi = 0;
      for (let j = 0; j < colsDone; j++) hyi += H[i][j] * y[j];
      if (hyi !== 0) cNew = axpy(hyi, V[i], cNew);
    }

    // Advance x and r
    x = addVec(x, uNew);
    r = subVec(b, matvec(x));
    residual = relRes(norm2(r), bNorm);
    if (residual <= tol) {
      return { x, iterations: totalIters, converged: true, residual };
    }

    // Orthogonalize cNew against existing CU and append to recycled basis
    for (let i = 0; i < CU.length; i++) {
      const proj = dot(CU[i].c, cNew);
      if (proj !== 0) {
        cNew = axpy(-proj, CU[i].c, cNew);
        uNew = axpy(-proj, CU[i].u, uNew);
      }
    }
    const cNorm = norm2(cNew);
    if (cNorm > 1e-14) {
      if (CU.length >= kRecycle) CU.shift();
      CU.push({ c: scaleVec(1 / cNorm, cNew), u: scaleVec(1 / cNorm, uNew) });
    }
  }

  residual = trueRelRes(matvec, x, b, bNorm);
  return { x, iterations: totalIters, converged: residual <= tol, residual };
}

// ============================================================================
// 9. PCG (Preconditioned Conjugate Gradient — MATLAB pcg)
// ============================================================================

/**
 * Preconditioned Conjugate Gradient (PCG) for symmetric positive-definite `A x = b`,
 * matching MATLAB `pcg` with sparse Jacobi, sparse ILU (`spilu`), `SuperLU`,
 * `LinearOperator`, callback, and split `M1, M2` preconditioners.
 *
 * @param A - Symmetric positive-definite square matrix, {@link LinearOperator}, or callback.
 * @param b - Right-hand side vector.
 * @param opts - `{ tol?, maxIter?, x0?, preconditioner?, M1?, M2? }`.
 * @returns `{ x, iterations, converged, residual }`.
 */
export function pcg(
  A: SparseOperatorInput,
  b: readonly number[],
  opts?: PcgOptions
): SparseKrylovResult {
  const { n, matvec } = resolveSquareOperator('pcg', A, b, opts);
  if (n === 0) return { x: [], iterations: 0, converged: true, residual: 0 };

  let applyM: (r: number[]) => number[];
  if (opts?.M1 !== undefined || opts?.M2 !== undefined) {
    const m1 = resolveSparsePreconditioner('pcg(M1)', A, opts?.M1);
    const m2 = resolveSparsePreconditioner('pcg(M2)', A, opts?.M2);
    applyM = (r) => m2.apply(m1.apply(r));
  } else {
    applyM = resolveSparsePreconditioner('pcg', A, opts?.preconditioner).apply;
  }

  const tol = opts?.tol ?? 1e-10;
  const maxIter = opts?.maxIter ?? defaultIterLimit(n);
  const bNorm = norm2(Array.from(b));

  let x = validateInitialGuess('pcg', opts?.x0, n);
  let r = subVec(b, matvec(x));
  let residual = relRes(norm2(r), bNorm);
  if (residual <= tol) {
    return { x, iterations: 0, converged: true, residual };
  }

  let z = applyM(r);
  let p = z.slice();
  let rzOld = dot(r, z);
  let iterations = 0;

  for (let iter = 1; iter <= maxIter; iter++) {
    iterations = iter;
    const Ap = matvec(p);
    const pAp = dot(p, Ap);
    if (Math.abs(pAp) < 1e-300) break;
    const alpha = rzOld / pAp;
    x = axpy(alpha, p, x);
    r = axpy(-alpha, Ap, r);
    residual = relRes(norm2(r), bNorm);
    if (residual <= tol) {
      return { x, iterations, converged: true, residual };
    }
    z = applyM(r);
    const rzNew = dot(r, z);
    if (Math.abs(rzOld) < 1e-300) break;
    const beta = rzNew / rzOld;
    p = axpy(beta, p, z);
    rzOld = rzNew;
  }

  residual = trueRelRes(matvec, x, b, bNorm);
  return { x, iterations, converged: residual <= tol, residual };
}

// ============================================================================
// 10. LSQR (Paige & Saunders 1982 — scipy.sparse.linalg.lsqr / MATLAB lsqr)
// ============================================================================

function resolveRectangularOperator(
  name: string,
  A: SparseOperatorInput,
  b: readonly number[],
  rmatvecOpt?: (y: number[]) => number[],
  colsOpt?: number
): { m: number; n: number; matvec: (x: number[]) => number[]; rmatvec: (y: number[]) => number[] } {
  if (!Array.isArray(b)) {
    throw new TypeError(`${name}: right-hand side b must be a numeric array`);
  }
  const m = b.length;
  assertVectorInput(name, b, m);

  if (typeof A === 'function') {
    if (!rmatvecOpt) {
      throw new Error(`${name}: callback operator requires opts.rmatvec`);
    }
    if (colsOpt === undefined || !Number.isInteger(colsOpt) || colsOpt < 0) {
      throw new RangeError(`${name}: callback operator requires non-negative integer opts.cols`);
    }
    return { m, n: colsOpt, matvec: A, rmatvec: rmatvecOpt };
  }

  const op = aslinearoperator(A);
  if (op.rows !== m) {
    throw new RangeError(`${name}: operator row count ${op.rows} does not match RHS length ${m}`);
  }
  if (!op.hasAdjoint && !rmatvecOpt) {
    throw new Error(`${name}: operator must support rmatvec (or provide opts.rmatvec)`);
  }
  return {
    m: op.rows,
    n: op.cols,
    matvec: (x) => op.matvec(x),
    rmatvec: op.hasAdjoint ? (y) => op.rmatvec(y) : (rmatvecOpt as (y: number[]) => number[]),
  };
}

/**
 * Paige & Saunders (1982) LSQR iterative solver for rectangular sparse linear
 * least-squares problems `min ‖A x − b‖₂² + damp² ‖x‖₂²`, matching
 * `scipy.sparse.linalg.lsqr` and MATLAB `lsqr`.
 *
 * Returns the minimum-norm solution for underdetermined systems and the
 * least-squares solution for overdetermined systems without forming `A^T A`.
 *
 * @param A - `m × n` sparse/dense matrix, {@link LinearOperator}, or callback with `opts.rmatvec`.
 * @param b - Right-hand side vector of length `m`.
 * @param opts - `{ damp?, atol?, btol?, conlim?, iterLim?, x0?, rmatvec?, cols? }`.
 * @returns An {@link LsqrResult} matching SciPy `lsqr`.
 */
export function lsqr(A: SparseOperatorInput, b: readonly number[], opts?: LsqrOptions): LsqrResult {
  const { m, n, matvec, rmatvec } = resolveRectangularOperator(
    'lsqr',
    A,
    b,
    opts?.rmatvec,
    opts?.cols
  );
  if (m === 0 || n === 0) {
    return {
      x: zerosVec(n),
      istop: 0,
      iterations: 0,
      r1norm: 0,
      r2norm: 0,
      anorm: 0,
      acond: 0,
      arnorm: 0,
      xnorm: 0,
      converged: true,
    };
  }

  const damp = opts?.damp ?? 0;
  const atol = opts?.atol ?? 1e-10;
  const btol = opts?.btol ?? 1e-10;
  const conlim = opts?.conlim ?? 1e8;
  const iterLim = opts?.iterLim ?? Math.max(2 * n, 200);
  const ctol = conlim > 0 ? 1 / conlim : 0;

  let x = validateInitialGuess('lsqr', opts?.x0, n);
  const hasX0 = opts?.x0 !== undefined;
  let u = hasX0 ? subVec(b, matvec(x)) : Array.from(b);
  let beta = norm2(u);
  const bnorm = beta;
  let v = zerosVec(n);
  let alpha = 0;

  if (beta > 0) {
    u = scaleVec(1 / beta, u);
    v = rmatvec(u);
    alpha = norm2(v);
  }
  if (alpha > 0) {
    v = scaleVec(1 / alpha, v);
  }

  let w = v.slice();
  let rhobar = alpha;
  let phibar = beta;
  let r1norm = beta;
  let r2norm = beta;
  let anorm = 0;
  let acond = 0;
  let ddnorm = 0;
  let res2 = 0;
  let xnorm = 0;
  let xxnorm = 0;
  let z = 0;
  let cs2 = -1;
  let sn2 = 0;

  let arnorm = alpha * beta;
  if (arnorm === 0) {
    return {
      x,
      istop: 0,
      iterations: 0,
      r1norm: beta,
      r2norm: beta,
      anorm: 0,
      acond: 0,
      arnorm: 0,
      xnorm: norm2(x),
      converged: true,
    };
  }

  let istop = 0;
  let iterations = 0;
  const eps = Number.EPSILON;

  while (iterations < iterLim) {
    iterations++;

    // Next Golub-Kahan bidiagonalization step
    u = axpy(-alpha, u, matvec(v));
    beta = norm2(u);
    if (beta > 0) {
      u = scaleVec(1 / beta, u);
      anorm = Math.sqrt(anorm * anorm + alpha * alpha + beta * beta + damp * damp);
      v = axpy(-beta, v, rmatvec(u));
      alpha = norm2(v);
      if (alpha > 0) v = scaleVec(1 / alpha, v);
    }

    // Damping plane rotation (when damp > 0)
    let rhobar1 = rhobar;
    let phibar1 = phibar;
    let psi = 0;
    if (damp > 0) {
      const rotDamp = symOrtho(rhobar, damp);
      rhobar1 = rotDamp.r;
      psi = rotDamp.s * phibar;
      phibar1 = rotDamp.c * phibar;
    }

    // Main plane rotation eliminating beta
    const rot = symOrtho(rhobar1, beta);
    const cs = rot.c;
    const sn = rot.s;
    const rho = rot.r;

    const theta = sn * alpha;
    rhobar = -cs * alpha;
    const phi = cs * phibar1;
    phibar = sn * phibar1;
    const tau = sn * phi;

    // Update x and w
    const t1 = phi / rho;
    const t2 = -theta / rho;
    const dk = scaleVec(1 / rho, w);
    x = axpy(t1, w, x);
    w = axpy(t2, w, v);
    ddnorm += dot(dk, dk);

    // Estimate ‖x‖₂ via secondary plane rotation
    const delta = sn2 * rho;
    const gambar = -cs2 * rho;
    const rhs = phi - delta * z;
    const zbar = Math.abs(gambar) > 1e-300 ? rhs / gambar : 0;
    xnorm = Math.sqrt(xxnorm + zbar * zbar);
    const rot2 = symOrtho(gambar, theta);
    cs2 = rot2.c;
    sn2 = rot2.s;
    const gamma = rot2.r;
    z = gamma > 1e-300 ? rhs / gamma : 0;
    xxnorm += z * z;

    // Stopping criteria estimates
    acond = anorm * Math.sqrt(ddnorm);
    const res1 = phibar * phibar;
    res2 += psi * psi;
    r2norm = Math.sqrt(res1 + res2);
    r1norm =
      damp > 0 ? Math.sqrt(Math.max(0, r2norm * r2norm - damp * damp * xnorm * xnorm)) : r2norm;
    arnorm = alpha * Math.abs(tau);

    const test1 = bnorm > 0 ? r2norm / bnorm : r2norm;
    const test2 = anorm * r2norm > 0 ? arnorm / (anorm * r2norm) : 0;
    const test3 = acond > 0 ? 1 / acond : 0;
    const t1Scale = test1 / (1 + (anorm * xnorm) / Math.max(bnorm, 1e-300));
    const rtol = btol + (atol * anorm * xnorm) / Math.max(bnorm, 1e-300);

    if (iterations >= iterLim) istop = 7;
    if (1 + test3 <= 1) istop = 6;
    if (1 + test2 <= 1) istop = 5;
    if (1 + t1Scale <= 1) istop = 4;
    if (test3 <= ctol) istop = 3;
    if (test2 <= atol) istop = 2;
    if (test1 <= rtol) istop = 1;
    if (istop !== 0 || r2norm <= eps * bnorm) {
      if (istop === 0) istop = 1;
      break;
    }
  }

  // Recompute exact r1norm/r2norm on final x for high precision
  const finalR = subVec(b, matvec(x));
  r1norm = norm2(finalR);
  xnorm = norm2(x);
  r2norm = damp > 0 ? Math.hypot(r1norm, damp * xnorm) : r1norm;

  const converged = istop === 0 || istop === 1 || istop === 2 || istop === 4 || istop === 5;
  return { x, istop, iterations, r1norm, r2norm, anorm, acond, arnorm, xnorm, converged };
}

// ============================================================================
// 11. LSMR (Fong & Saunders 2011 — scipy.sparse.linalg.lsmr)
// ============================================================================

/**
 * Fong & Saunders (2011) LSMR iterative solver for rectangular sparse linear
 * least-squares problems `min ‖A x − b‖₂² + damp² ‖x‖₂²`, matching
 * `scipy.sparse.linalg.lsmr`.
 *
 * Equivalent to MINRES applied to the normal equations `A^T A x = A^T b`
 * without ever forming `A^T A`, providing monotonic decrease of both `‖r_k‖₂`
 * and `‖A^T r_k‖₂`.
 *
 * @param A - `m × n` sparse/dense matrix, {@link LinearOperator}, or callback with `opts.rmatvec`.
 * @param b - Right-hand side vector of length `m`.
 * @param opts - `{ damp?, atol?, btol?, conlim?, maxIter?, x0?, rmatvec?, cols? }`.
 * @returns An {@link LsmrResult} matching SciPy `lsmr`.
 */
export function lsmr(A: SparseOperatorInput, b: readonly number[], opts?: LsmrOptions): LsmrResult {
  const { m, n, matvec, rmatvec } = resolveRectangularOperator(
    'lsmr',
    A,
    b,
    opts?.rmatvec,
    opts?.cols
  );
  if (m === 0 || n === 0) {
    return {
      x: zerosVec(n),
      istop: 0,
      iterations: 0,
      normr: 0,
      normar: 0,
      norma: 0,
      conda: 0,
      normx: 0,
      converged: true,
    };
  }

  const damp = opts?.damp ?? 0;
  const atol = opts?.atol ?? 1e-10;
  const btol = opts?.btol ?? 1e-10;
  const conlim = opts?.conlim ?? 1e8;
  const maxIter = opts?.maxIter ?? Math.max(2 * Math.min(m, n), 200);
  const ctol = conlim > 0 ? 1 / conlim : 0;

  let x = validateInitialGuess('lsmr', opts?.x0, n);
  let u = opts?.x0 !== undefined ? subVec(b, matvec(x)) : Array.from(b);
  let beta = norm2(u);
  const normb = beta;

  let v = zerosVec(n);
  let alpha = 0;
  if (beta > 0) {
    u = scaleVec(1 / beta, u);
    v = rmatvec(u);
    alpha = norm2(v);
  }
  if (alpha > 0) {
    v = scaleVec(1 / alpha, v);
  }

  let zetabar = alpha * beta;
  let alphabar = alpha;
  let rho = 1;
  let rhobar = 1;
  let cbar = 1;
  let sbar = 0;

  let h = v.slice();
  let hbar = zerosVec(n);

  let betadd = beta;
  let betad = 0;
  let rhodold = 1;
  let tautildeold = 0;
  let thetatilde = 0;
  let zeta = 0;
  let d = 0;

  let normA2 = alpha * alpha;
  let maxrbar = 0;
  let minrbar = 1e100;
  let normA = Math.sqrt(normA2);
  let condA = 1;
  let normx = norm2(x);
  let normr = beta;
  let normar = zetabar;

  if (normar === 0) {
    return {
      x,
      istop: 0,
      iterations: 0,
      normr,
      normar: 0,
      norma: normA,
      conda: 1,
      normx,
      converged: true,
    };
  }

  let istop = 0;
  let iterations = 0;

  while (iterations < maxIter) {
    iterations++;

    // Bidiagonalization step
    u = axpy(-alpha, u, matvec(v));
    beta = norm2(u);
    if (beta > 0) {
      u = scaleVec(1 / beta, u);
      v = axpy(-beta, v, rmatvec(u));
      alpha = norm2(v);
      if (alpha > 0) v = scaleVec(1 / alpha, v);
    }

    // Damping rotation P_k
    let alphahat = alphabar;
    let chat = 1;
    let shat = 0;
    if (damp > 0) {
      const rotHat = symOrtho(alphabar, damp);
      chat = rotHat.c;
      shat = rotHat.s;
      alphahat = rotHat.r;
    }

    // First QR rotation Q_k eliminating beta
    const rhoold = rho;
    const rot1 = symOrtho(alphahat, beta);
    const c = rot1.c;
    const s = rot1.s;
    rho = rot1.r;
    const thetanew = s * alpha;
    alphabar = c * alpha;

    // Second QR rotation Qbar_k on B_k^T B_k
    const rhobarold = rhobar;
    const zetaold = zeta;
    const thetabar = sbar * rho;
    const rhotemp = cbar * rho;
    const rot2 = symOrtho(rhotemp, thetanew);
    cbar = rot2.c;
    sbar = rot2.s;
    rhobar = rot2.r;
    zeta = cbar * zetabar;
    zetabar = -sbar * zetabar;

    // Update hbar, x, h
    const hbarScale = (thetabar * rho) / (rhoold * rhobarold);
    hbar = axpy(-hbarScale, hbar, h);
    x = axpy(zeta / (rho * rhobar), hbar, x);
    h = axpy(-thetanew / rho, h, v);

    // Estimate ‖r‖₂
    const betaacute = chat * betadd;
    const betacheck = -shat * betadd;
    const betahat = c * betaacute;
    betadd = -s * betaacute;

    const thetatildeold = thetatilde;
    const rotTilde = symOrtho(rhodold, thetabar);
    const ctildeold = rotTilde.c;
    const stildeold = rotTilde.s;
    const rhotildeold = rotTilde.r;
    thetatilde = stildeold * rhobar;
    rhodold = ctildeold * rhobar;
    betad = -stildeold * betad + ctildeold * betahat;

    tautildeold = (zetaold - thetatildeold * tautildeold) / rhotildeold;
    const taud = (zeta - thetatilde * tautildeold) / rhodold;
    d += betacheck * betacheck;
    normr = Math.sqrt(d + (betad - taud) * (betad - taud) + betadd * betadd);

    // Estimate ‖A‖_F, cond(A), ‖A^T r‖₂, ‖x‖₂
    normA2 += beta * beta;
    normA = Math.sqrt(normA2);
    normA2 += alpha * alpha;

    maxrbar = Math.max(maxrbar, rhobarold);
    if (iterations > 1) minrbar = Math.min(minrbar, rhobarold);
    condA = Math.max(maxrbar, rhotemp) / Math.max(Math.min(minrbar, rhotemp), 1e-300);

    normar = Math.abs(zetabar);
    normx = norm2(x);

    const test1 = normb > 0 ? normr / normb : normr;
    const test2 = normA * normr > 0 ? normar / (normA * normr) : 0;
    const test3 = condA > 0 ? 1 / condA : 0;
    const t1 = test1 / (1 + (normA * normx) / Math.max(normb, 1e-300));
    const rtol = btol + (atol * normA * normx) / Math.max(normb, 1e-300);

    if (iterations >= maxIter) istop = 7;
    if (1 + test3 <= 1) istop = 6;
    if (1 + test2 <= 1) istop = 5;
    if (1 + t1 <= 1) istop = 4;
    if (test3 <= ctol) istop = 3;
    if (test2 <= atol) istop = 2;
    if (test1 <= rtol) istop = 1;
    if (istop !== 0) break;
  }

  // Recompute exact normr on final x
  const finalR = subVec(b, matvec(x));
  const r1 = norm2(finalR);
  normx = norm2(x);
  normr = damp > 0 ? Math.hypot(r1, damp * normx) : r1;
  const finalAr = rmatvec(finalR);
  normar = damp > 0 ? norm2(axpy(-damp * damp, x, finalAr)) : norm2(finalAr);

  const converged = istop === 0 || istop === 1 || istop === 2 || istop === 4 || istop === 5;
  return { x, istop, iterations, normr, normar, norma: normA, conda: condA, normx, converged };
}
