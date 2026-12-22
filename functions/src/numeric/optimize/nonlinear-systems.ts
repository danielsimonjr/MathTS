/**
 * Nonlinear system solvers and Jacobian approximation classes, matching
 * `scipy.optimize.root` and `scipy.optimize.nonlin`:
 * - Jacobian classes: `InverseJacobian`, `BroydenFirst`, `KrylovJacobian`
 * - Quasi-Newton / mixing solvers: `broyden1`, `broyden2`, `anderson`,
 *   `diagbroyden`, `linearmixing`, `excitingmixing`, `newtonKrylov`
 * - Spectral residual method (`df-sane`) & unified `rootResult` dispatcher
 *
 * @packageDocumentation
 */

import { numericJacobian } from '../root-finding/numeric-jacobian.js';
import { leastSquaresNonlinear } from './least-squares.js';
import { OptimizeResult } from './results.js';
import {
  SQRT_EPS,
  assertOptCallable,
  assertOptFiniteVector,
  assertKnownOptions,
  vecDot as dot,
  optEyeMatrix,
  optMatVec,
  norm2,
  vecNormInf as normInf,
  qrLeastSquares,
  optSolveLinear,
} from './validation.js';

/** Minimal Jacobian approximation interface shared by nonlinear system solvers. */
export interface JacobianApproximation {
  /** Initialize the approximation at `(x, F)` for residual function `func`. */
  setup(x: readonly number[], F: readonly number[], func: (x: number[]) => number[]): void;
  /** Solve `J * dx = v` for `dx`. */
  solve(v: readonly number[]): number[];
  /** Update the approximation with the new iterate `(x, F)`. */
  update(x: readonly number[], F: readonly number[]): void;
  /** Optional matrix-vector product `J * v`. */
  matvec?(v: readonly number[]): number[];
  /** Optional dense matrix realization of `J`. */
  todense?(): number[][];
}

/**
 * Inverse-Jacobian adapter wrapping a {@link JacobianApproximation} so that
 * `solve` and `matvec` swap roles, matching `scipy.optimize.InverseJacobian`.
 */
export class InverseJacobian implements JacobianApproximation {
  /** Underlying forward Jacobian approximation. */
  readonly jacobian: JacobianApproximation;

  /**
   * Wrap a Jacobian approximation as its inverse.
   *
   * @param jacobian - Underlying Jacobian operator.
   */
  constructor(jacobian: JacobianApproximation) {
    if (
      !jacobian ||
      typeof jacobian.solve !== 'function' ||
      typeof jacobian.update !== 'function'
    ) {
      throw new TypeError('InverseJacobian: jacobian must implement setup, solve, and update');
    }
    this.jacobian = jacobian;
  }

  /** Initialize the wrapped Jacobian. */
  setup(x: readonly number[], F: readonly number[], func: (x: number[]) => number[]): void {
    this.jacobian.setup(x, F, func);
  }

  /** Apply `J^{-1} * v` via `jacobian.solve(v)`. */
  matvec(v: readonly number[]): number[] {
    return this.jacobian.solve(v);
  }

  /** Solve `J^{-1} * u = v` (i.e. compute `J * v`) via `jacobian.matvec(v)`. */
  solve(v: readonly number[]): number[] {
    if (typeof this.jacobian.matvec === 'function') {
      return this.jacobian.matvec(v);
    }
    throw new Error('InverseJacobian.solve: wrapped jacobian does not implement matvec');
  }

  /** Update the wrapped Jacobian. */
  update(x: readonly number[], F: readonly number[]): void {
    this.jacobian.update(x, F);
  }

  /** Materialize the dense inverse Jacobian matrix by applying `matvec` to basis vectors. */
  todense(n?: number): number[][] {
    const dim =
      n ?? (typeof this.jacobian.todense === 'function' ? this.jacobian.todense().length : 0);
    if (dim <= 0) throw new RangeError('InverseJacobian.todense: supply dimension n');
    const cols: number[][] = [];
    const e = new Array<number>(dim).fill(0);
    for (let j = 0; j < dim; j++) {
      e[j] = 1;
      cols.push(this.matvec(e));
      e[j] = 0;
    }
    return Array.from({ length: dim }, (_, i) => Array.from({ length: dim }, (_, j) => cols[j][i]));
  }
}

/** Options for {@link BroydenFirst}. */
export interface BroydenFirstOptions {
  /** Initial inverse-Jacobian scale `alpha` (default auto-scaled from residual norm). */
  alpha?: number;
  /** Maximum rank of stored updates before restart (`undefined` -> dense exact matrix). */
  maxRank?: number;
}

/**
 * Good Broyden (rank-1 Jacobian) approximation class, matching
 * `scipy.optimize.BroydenFirst`.
 *
 * Updates the forward Jacobian approximation `B` by
 *   `B_{k+1} = B_k + ((df - B_k dx) dx^T) / (dx^T dx)`
 * and maintains its exact inverse `H = B^{-1}` via Sherman-Morrison.
 */
export class BroydenFirst implements JacobianApproximation {
  private readonly alphaOpt?: number;
  private n = 0;
  private B: number[][] = [];
  private H: number[][] = [];
  private lastX: number[] = [];
  private lastF: number[] = [];

  /**
   * Construct a {@link BroydenFirst} Jacobian approximation.
   *
   * @param opts - Optional initial scale `alpha` and `maxRank`.
   */
  constructor(opts: BroydenFirstOptions = {}) {
    this.alphaOpt = opts.alpha;
  }

  /** Initialize `B = (1 / alpha) * I` and `H = alpha * I`. */
  setup(x: readonly number[], F: readonly number[], _func: (x: number[]) => number[]): void {
    this.n = x.length;
    this.lastX = x.slice();
    this.lastF = F.slice();
    let alpha = this.alphaOpt;
    if (alpha === undefined) {
      const fNorm = norm2(F);
      const xNorm = Math.max(1, norm2(x));
      alpha = fNorm > 0 ? Math.min(1, 0.5 * (xNorm / fNorm)) : 0.5;
    } else {
      alpha = Math.abs(alpha);
    }
    if (alpha === 0) alpha = 0.5;
    this.B = optEyeMatrix(this.n, 1 / alpha);
    this.H = optEyeMatrix(this.n, alpha);
  }

  /** Compute `J^{-1} * v = H * v`. */
  solve(v: readonly number[]): number[] {
    return optMatVec(this.H, v);
  }

  /** Compute `J * v = B * v`. */
  matvec(v: readonly number[]): number[] {
    return optMatVec(this.B, v);
  }

  /** Apply Good Broyden rank-1 update to `B` and Sherman-Morrison update to `H`. */
  update(x: readonly number[], F: readonly number[]): void {
    const dx = x.map((v, i) => v - this.lastX[i]);
    const df = F.map((v, i) => v - this.lastF[i]);
    this.lastX = x.slice();
    this.lastF = F.slice();

    const dxNormSq = dot(dx, dx);
    if (dxNormSq <= 1e-30) return;

    // Update forward Jacobian B += ((df - B dx) dx^T) / (dx^T dx)
    const Bdx = optMatVec(this.B, dx);
    for (let i = 0; i < this.n; i++) {
      const diff = (df[i] - Bdx[i]) / dxNormSq;
      for (let j = 0; j < this.n; j++) {
        this.B[i][j] += diff * dx[j];
      }
    }

    // Sherman-Morrison inverse update: H += ((dx - H df) (dx^T H)) / (dx^T H df)
    const Hdf = optMatVec(this.H, df);
    const denom = dot(dx, Hdf);
    if (Math.abs(denom) <= 1e-24 * dxNormSq) return;
    const dxH = new Array<number>(this.n).fill(0);
    for (let j = 0; j < this.n; j++) {
      let s = 0;
      for (let i = 0; i < this.n; i++) s += dx[i] * this.H[i][j];
      dxH[j] = s;
    }
    for (let i = 0; i < this.n; i++) {
      const u = (dx[i] - Hdf[i]) / denom;
      for (let j = 0; j < this.n; j++) {
        this.H[i][j] += u * dxH[j];
      }
    }
  }

  /** Return dense copy of the current Jacobian approximation `B`. */
  todense(): number[][] {
    return this.B.map((row) => row.slice());
  }
}

/** Bad Broyden (rank-1 inverse Jacobian) approximation used by `broyden2`. */
class BroydenSecond implements JacobianApproximation {
  private readonly alphaOpt?: number;
  private n = 0;
  private H: number[][] = [];
  private lastX: number[] = [];
  private lastF: number[] = [];

  constructor(alpha?: number) {
    this.alphaOpt = alpha;
  }

  setup(x: readonly number[], F: readonly number[], _func: (x: number[]) => number[]): void {
    this.n = x.length;
    this.lastX = x.slice();
    this.lastF = F.slice();
    let alpha = this.alphaOpt;
    if (alpha === undefined) {
      const fNorm = norm2(F);
      const xNorm = Math.max(1, norm2(x));
      alpha = fNorm > 0 ? Math.min(1, 0.5 * (xNorm / fNorm)) : 0.5;
    } else {
      alpha = Math.abs(alpha);
    }
    if (alpha === 0) alpha = 0.5;
    this.H = optEyeMatrix(this.n, alpha);
  }

  solve(v: readonly number[]): number[] {
    return optMatVec(this.H, v);
  }

  update(x: readonly number[], F: readonly number[]): void {
    const dx = x.map((v, i) => v - this.lastX[i]);
    const df = F.map((v, i) => v - this.lastF[i]);
    this.lastX = x.slice();
    this.lastF = F.slice();

    const dfNormSq = dot(df, df);
    if (dfNormSq <= 1e-30) return;
    // H_{k+1} = H_k + ((dx - H_k df) df^T) / (df^T df)
    const Hdf = optMatVec(this.H, df);
    for (let i = 0; i < this.n; i++) {
      const u = (dx[i] - Hdf[i]) / dfNormSq;
      for (let j = 0; j < this.n; j++) {
        this.H[i][j] += u * df[j];
      }
    }
  }
}

/** Options for {@link KrylovJacobian}. */
export interface KrylovJacobianOptions {
  /** Relative step size for directional finite-difference Jacobian-vector products (default `sqrt(eps)`). */
  rdiff?: number;
  /** Maximum GMRES inner iterations (default `min(50, max(10, n))`). */
  innerMaxiter?: number;
  /** Inner GMRES relative tolerance (default `1e-4`). */
  innerTol?: number;
}

/**
 * Matrix-free Krylov Jacobian approximation using finite-difference directional derivatives
 * `J(x) v ≈ (F(x + eps v) - F(x)) / eps` solved by restarted GMRES, matching
 * `scipy.optimize.KrylovJacobian`.
 */
export class KrylovJacobian implements JacobianApproximation {
  private readonly rdiff: number;
  private readonly innerMaxiter?: number;
  private readonly innerTol: number;
  private x: number[] = [];
  private F: number[] = [];
  private func: ((x: number[]) => number[]) | null = null;

  /**
   * Construct a {@link KrylovJacobian}.
   *
   * @param opts - Directional step `rdiff`, `innerMaxiter`, and `innerTol`.
   */
  constructor(opts: KrylovJacobianOptions = {}) {
    this.rdiff = opts.rdiff ?? SQRT_EPS;
    this.innerMaxiter = opts.innerMaxiter;
    this.innerTol = opts.innerTol ?? 1e-4;
  }

  /** Bind current point `(x, F)` and residual callback `func`. */
  setup(x: readonly number[], F: readonly number[], func: (x: number[]) => number[]): void {
    this.x = x.slice();
    this.F = F.slice();
    this.func = func;
  }

  /** Update linearization point `(x, F)`. */
  update(x: readonly number[], F: readonly number[]): void {
    this.x = x.slice();
    this.F = F.slice();
  }

  /** Evaluate matrix-free Jacobian-vector product `J(x) * v`. */
  matvec(v: readonly number[]): number[] {
    if (!this.func) throw new Error('KrylovJacobian.matvec: not initialized; call setup() first');
    const vNorm = norm2(v);
    if (vNorm === 0) return new Array<number>(this.x.length).fill(0);
    const eps = (this.rdiff * Math.max(1, norm2(this.x))) / vNorm;
    const xPert = this.x.map((xi, i) => xi + eps * v[i]);
    const fPert = this.func(xPert);
    return fPert.map((fi, i) => (fi - this.F[i]) / eps);
  }

  /** Solve `J(x) * s = rhs` via Arnoldi GMRES. */
  solve(rhs: readonly number[]): number[] {
    const n = rhs.length;
    const bNorm = norm2(rhs);
    if (bNorm === 0) return new Array<number>(n).fill(0);

    const m = Math.min(n, this.innerMaxiter ?? Math.max(20, n));
    const V: number[][] = [rhs.map((v) => v / bNorm)];
    const H: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(m).fill(0));
    const cs = new Array<number>(m).fill(0);
    const sn = new Array<number>(m).fill(0);
    const e1 = new Array<number>(m + 1).fill(0);
    e1[0] = bNorm;

    let kUsed = 0;
    for (let j = 0; j < m; j++) {
      kUsed = j + 1;
      const w = this.matvec(V[j]);
      // Modified Gram-Schmidt orthogonalization.
      for (let i = 0; i <= j; i++) {
        const hij = dot(w, V[i]);
        H[i][j] = hij;
        for (let r = 0; r < n; r++) w[r] -= hij * V[i][r];
      }
      const wNorm = norm2(w);
      H[j + 1][j] = wNorm;
      if (wNorm > 1e-15) {
        V.push(w.map((val) => val / wNorm));
      } else {
        V.push(new Array<number>(n).fill(0));
      }

      // Apply previous Givens rotations to column j of H.
      for (let i = 0; i < j; i++) {
        const temp = cs[i] * H[i][j] + sn[i] * H[i + 1][j];
        H[i + 1][j] = -sn[i] * H[i][j] + cs[i] * H[i + 1][j];
        H[i][j] = temp;
      }

      // Compute new Givens rotation to eliminate H[j+1][j].
      const denom = Math.hypot(H[j][j], H[j + 1][j]);
      if (denom === 0) break;
      cs[j] = H[j][j] / denom;
      sn[j] = H[j + 1][j] / denom;
      H[j][j] = denom;
      H[j + 1][j] = 0;

      const tempE = cs[j] * e1[j] + sn[j] * e1[j + 1];
      e1[j + 1] = -sn[j] * e1[j] + cs[j] * e1[j + 1];
      e1[j] = tempE;

      if (Math.abs(e1[j + 1]) <= this.innerTol * bNorm) break;
    }

    // Back-substitution on upper-triangular H[0..kUsed-1][0..kUsed-1].
    const y = new Array<number>(kUsed).fill(0);
    for (let i = kUsed - 1; i >= 0; i--) {
      let s = e1[i];
      for (let j = i + 1; j < kUsed; j++) s -= H[i][j] * y[j];
      y[i] = Math.abs(H[i][i]) > 1e-30 ? s / H[i][i] : 0;
    }

    const sol = new Array<number>(n).fill(0);
    for (let j = 0; j < kUsed; j++) {
      for (let i = 0; i < n; i++) sol[i] += y[j] * V[j][i];
    }
    return sol;
  }
}

/** Shared options for quasi-Newton / mixing nonlinear solvers. */
export interface NonlinSolverOptions {
  /** Absolute tolerance on `max_i |F_i(x)|` (default `6e-6`). */
  fTol?: number;
  /** Alias for `fTol`. */
  tol?: number;
  /** Maximum iterations (default `200`). */
  maxIter?: number;
  /** Alias for `maxIter`. */
  iter?: number;
  /** Initial Jacobian scale `alpha`. */
  alpha?: number;
  /** Line search mode: `'armijo'` (default) or `'none'`. */
  lineSearch?: 'armijo' | 'none';
  /** When `true`, return {@link OptimizeResult} instead of `number[]`. */
  fullOutput?: boolean;
}

/** Options specific to {@link anderson}. */
export interface AndersonOptions extends NonlinSolverOptions {
  /** Maximum history size `M` for Anderson acceleration (default `5`). */
  M?: number;
  /** Regularization parameter `w0` for least-squares mixing weights (default `0.01`). */
  w0?: number;
}

/** Options specific to {@link excitingmixing}. */
export interface ExcitingMixingOptions extends NonlinSolverOptions {
  /** Maximum per-coordinate mixing step `alphamax` (default `1.0`). */
  alphamax?: number;
}

/** Options specific to {@link newtonKrylov}. */
export interface NewtonKrylovOptions extends NonlinSolverOptions {
  /** Relative step size for directional Jacobian-vector products. */
  rdiff?: number;
  /** Maximum inner GMRES iterations per Newton step. */
  innerMaxiter?: number;
  /** Inner GMRES tolerance. */
  innerTol?: number;
}

const NONLIN_ALLOWED = new Set([
  'fTol',
  'tol',
  'maxIter',
  'iter',
  'alpha',
  'lineSearch',
  'fullOutput',
]);
const ANDERSON_ALLOWED = new Set([...NONLIN_ALLOWED, 'M', 'w0']);
const EXCITING_ALLOWED = new Set([...NONLIN_ALLOWED, 'alphamax']);
const KRYLOV_ALLOWED = new Set([...NONLIN_ALLOWED, 'rdiff', 'innerMaxiter', 'innerTol']);

/** Generic nonlin_solve loop (matching `scipy.optimize._nonlin.nonlin_solve`). */
function nonlinSolveCore(
  methodName: string,
  F: (x: number[]) => number[],
  xin: readonly number[],
  jacobian: JacobianApproximation,
  opts: NonlinSolverOptions
): OptimizeResult {
  assertOptCallable(methodName, F, 'F');
  const start = assertOptFiniteVector(methodName, xin, 'xin');
  const fTol = opts.fTol ?? opts.tol ?? 6e-6;
  const maxIter = opts.maxIter ?? opts.iter ?? Math.max(200, 100 * start.length);
  const useLineSearch = (opts.lineSearch ?? 'armijo') !== 'none';

  let nfev = 0;
  const evalF = (pt: number[]): number[] => {
    nfev++;
    const r = F(pt);
    if (!Array.isArray(r) || r.length !== start.length) {
      throw new TypeError(`${methodName}: F(x) must return a number[] of length ${start.length}`);
    }
    return r;
  };

  let x = start.slice();
  let fx = evalF(x);
  if (!fx.every(Number.isFinite)) {
    throw new Error(`${methodName}: non-finite residual at initial guess`);
  }
  jacobian.setup(x, fx, evalF);

  let iter = 0;
  let fNormInf = normInf(fx);
  let fNorm2 = norm2(fx);

  while (fNormInf > fTol && iter < maxIter) {
    iter++;
    let dx = jacobian.solve(fx).map((v) => -v);
    if (!dx.every(Number.isFinite)) break;

    let alpha = 1.0;
    let xNext = x.map((v, i) => v + alpha * dx[i]);
    let fxNext = evalF(xNext);
    let nextNorm2 = norm2(fxNext);

    if (useLineSearch && (!Number.isFinite(nextNorm2) || nextNorm2 > (1 - 1e-4) * fNorm2)) {
      let bestAlpha = alpha;
      let bestX = xNext;
      let bestF = fxNext;
      let bestNorm = nextNorm2;
      for (let bt = 0; bt < 15; bt++) {
        alpha *= 0.5;
        const xTry = x.map((v, i) => v + alpha * dx[i]);
        const fTry = evalF(xTry);
        const nTry = norm2(fTry);
        if (Number.isFinite(nTry) && nTry < bestNorm) {
          bestAlpha = alpha;
          bestX = xTry;
          bestF = fTry;
          bestNorm = nTry;
        }
        if (Number.isFinite(nTry) && nTry <= (1 - 1e-4 * alpha) * fNorm2) {
          break;
        }
      }
      alpha = bestAlpha;
      xNext = bestX;
      fxNext = bestF;
      nextNorm2 = bestNorm;
    }

    if (!fxNext.every(Number.isFinite)) break;

    x = xNext;
    fx = fxNext;
    fNormInf = normInf(fx);
    fNorm2 = nextNorm2;

    if (fNormInf <= fTol) break;
    jacobian.update(x, fx);
  }

  const success = fNormInf <= fTol;
  return new OptimizeResult({
    x,
    fun: fNormInf,
    residuals: fx,
    success,
    status: success ? 1 : 0,
    message: success
      ? 'A solution was found at the specified tolerance.'
      : `Failed to converge within ${maxIter} iterations (max |F| = ${fNormInf}).`,
    nit: iter,
    nfev,
    method: methodName,
  });
}

/**
 * Find a root of a nonlinear system `F(x) = 0` using Good Broyden's first approximation,
 * matching `scipy.optimize.broyden1`.
 */
export function broyden1(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts?: NonlinSolverOptions & { fullOutput?: false }
): number[];
export function broyden1(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts: NonlinSolverOptions & { fullOutput: true }
): OptimizeResult;
export function broyden1(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts: NonlinSolverOptions = {}
): number[] | OptimizeResult {
  assertKnownOptions('broyden1', opts, NONLIN_ALLOWED);
  const res = nonlinSolveCore('broyden1', F, xin, new BroydenFirst({ alpha: opts.alpha }), opts);
  return opts.fullOutput ? res : res.x;
}

/**
 * Find a root of a nonlinear system `F(x) = 0` using Bad Broyden's second approximation,
 * matching `scipy.optimize.broyden2`.
 */
export function broyden2(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts?: NonlinSolverOptions & { fullOutput?: false }
): number[];
export function broyden2(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts: NonlinSolverOptions & { fullOutput: true }
): OptimizeResult;
export function broyden2(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts: NonlinSolverOptions = {}
): number[] | OptimizeResult {
  assertKnownOptions('broyden2', opts, NONLIN_ALLOWED);
  const res = nonlinSolveCore('broyden2', F, xin, new BroydenSecond(opts.alpha), opts);
  return opts.fullOutput ? res : res.x;
}

/** Anderson mixing Jacobian operator (DIIS / Type-II Anderson acceleration). */
class AndersonJacobian implements JacobianApproximation {
  private readonly M: number;
  private readonly w0: number;
  private alpha: number;
  private readonly alphaOpt?: number;
  private lastX: number[] = [];
  private lastF: number[] = [];
  private dxHist: number[][] = [];
  private dfHist: number[][] = [];

  constructor(alpha: number | undefined, M: number, w0: number) {
    this.alphaOpt = alpha;
    this.alpha = alpha ?? 1.0;
    this.M = M;
    this.w0 = w0;
  }

  setup(x: readonly number[], F: readonly number[], _func: (x: number[]) => number[]): void {
    this.lastX = x.slice();
    this.lastF = F.slice();
    this.dxHist = [];
    this.dfHist = [];
    if (this.alphaOpt !== undefined) {
      this.alpha = Math.abs(this.alphaOpt) || 0.5;
    } else {
      const fNorm = norm2(F);
      const xNorm = Math.max(1, norm2(x));
      this.alpha = fNorm > 0 ? Math.min(1, 0.5 * (xNorm / fNorm)) : 0.5;
    }
  }

  solve(f: readonly number[]): number[] {
    const n = f.length;
    const k = this.dfHist.length;
    // dx = -solve(f) = -alpha * f - sum_a gamma_a * (dx_a - alpha * df_a)
    const out = f.map((fi) => this.alpha * fi);
    if (k === 0 || this.M === 0) return out;

    // Solve regularized least squares: (dF^T dF + w0^2 * norm(dF)^2 I) gamma = dF^T f
    const G: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
    const rhs = new Array<number>(k).fill(0);
    let froSq = 0;
    for (let a = 0; a < k; a++) {
      rhs[a] = dot(this.dfHist[a], f);
      for (let b = a; b < k; b++) {
        const dab = dot(this.dfHist[a], this.dfHist[b]);
        G[a][b] = dab;
        G[b][a] = dab;
        froSq += a === b ? dab : 2 * dab;
      }
    }
    const reg = this.w0 * this.w0 * Math.max(1e-20, froSq);
    for (let a = 0; a < k; a++) G[a][a] += reg;

    let gamma: number[];
    try {
      gamma = optSolveLinear(G, rhs, 'anderson', 1e-14);
    } catch {
      gamma = qrLeastSquares(G, rhs).x;
    }

    for (let a = 0; a < k; a++) {
      const ga = gamma[a];
      const dxa = this.dxHist[a];
      const dfa = this.dfHist[a];
      for (let i = 0; i < n; i++) {
        out[i] += ga * (dxa[i] - this.alpha * dfa[i]);
      }
    }
    return out;
  }

  update(x: readonly number[], F: readonly number[]): void {
    const dx = x.map((v, i) => v - this.lastX[i]);
    const df = F.map((v, i) => v - this.lastF[i]);
    this.lastX = x.slice();
    this.lastF = F.slice();
    if (norm2(df) <= 1e-20) return;
    if (this.M > 0) {
      if (this.dxHist.length >= this.M) {
        this.dxHist.shift();
        this.dfHist.shift();
      }
      this.dxHist.push(dx);
      this.dfHist.push(df);
    }
  }
}

/**
 * Find a root of a nonlinear system `F(x) = 0` using Anderson mixing (DIIS acceleration),
 * matching `scipy.optimize.anderson`.
 */
export function anderson(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts?: AndersonOptions & { fullOutput?: false }
): number[];
export function anderson(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts: AndersonOptions & { fullOutput: true }
): OptimizeResult;
export function anderson(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts: AndersonOptions = {}
): number[] | OptimizeResult {
  assertKnownOptions('anderson', opts, ANDERSON_ALLOWED);
  const M = opts.M ?? 5;
  const w0 = opts.w0 ?? 0.01;
  const res = nonlinSolveCore('anderson', F, xin, new AndersonJacobian(opts.alpha, M, w0), opts);
  return opts.fullOutput ? res : res.x;
}

/** Diagonal Broyden Jacobian approximation used by `diagbroyden`. */
class DiagBroydenJacobian implements JacobianApproximation {
  private readonly alphaOpt?: number;
  private d: number[] = [];
  private lastX: number[] = [];
  private lastF: number[] = [];

  constructor(alpha?: number) {
    this.alphaOpt = alpha;
  }

  setup(x: readonly number[], F: readonly number[], _func: (x: number[]) => number[]): void {
    this.lastX = x.slice();
    this.lastF = F.slice();
    let alpha = this.alphaOpt;
    if (alpha === undefined) {
      const fNorm = norm2(F);
      const xNorm = Math.max(1, norm2(x));
      alpha = fNorm > 0 ? Math.min(1, 0.5 * (xNorm / fNorm)) : 0.5;
    } else {
      alpha = Math.abs(alpha);
    }
    this.d = new Array<number>(x.length).fill(1 / (alpha || 0.5));
  }

  solve(v: readonly number[]): number[] {
    return v.map((vi, i) => vi / (Math.abs(this.d[i]) > 1e-14 ? this.d[i] : 1));
  }

  update(x: readonly number[], F: readonly number[]): void {
    const dx = x.map((v, i) => v - this.lastX[i]);
    const df = F.map((v, i) => v - this.lastF[i]);
    this.lastX = x.slice();
    this.lastF = F.slice();
    const dxNormSq = dot(dx, dx);
    if (dxNormSq <= 1e-30) return;
    for (let i = 0; i < dx.length; i++) {
      this.d[i] += ((df[i] - this.d[i] * dx[i]) * dx[i]) / dxNormSq;
    }
  }
}

/**
 * Find a root of `F(x) = 0` using diagonal Broyden Jacobian approximation,
 * matching `scipy.optimize.diagbroyden`.
 */
export function diagbroyden(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts?: NonlinSolverOptions & { fullOutput?: false }
): number[];
export function diagbroyden(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts: NonlinSolverOptions & { fullOutput: true }
): OptimizeResult;
export function diagbroyden(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts: NonlinSolverOptions = {}
): number[] | OptimizeResult {
  assertKnownOptions('diagbroyden', opts, NONLIN_ALLOWED);
  const res = nonlinSolveCore('diagbroyden', F, xin, new DiagBroydenJacobian(opts.alpha), opts);
  return opts.fullOutput ? res : res.x;
}

/** Scalar linear mixing Jacobian approximation used by `linearmixing`. */
class LinearMixingJacobian implements JacobianApproximation {
  private alpha: number;
  private readonly alphaOpt?: number;

  constructor(alpha?: number) {
    this.alphaOpt = alpha;
    this.alpha = alpha ?? -1.0;
  }

  setup(x: readonly number[], F: readonly number[], _func: (x: number[]) => number[]): void {
    if (this.alphaOpt !== undefined) {
      this.alpha = this.alphaOpt;
    } else {
      const fNorm = norm2(F);
      const xNorm = Math.max(1, norm2(x));
      this.alpha = fNorm > 0 ? -Math.min(1, 0.5 * (xNorm / fNorm)) : -0.5;
    }
  }

  solve(v: readonly number[]): number[] {
    // SciPy convention: solve(f) = -alpha * f so dx = -solve(f) = +alpha * f (with negative alpha -> downhill).
    return v.map((vi) => -this.alpha * vi);
  }

  update(_x: readonly number[], _F: readonly number[]): void {
    // Fixed scalar mixing: no update.
  }
}

/**
 * Find a root of `F(x) = 0` using scalar linear mixing, matching `scipy.optimize.linearmixing`.
 */
export function linearmixing(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts?: NonlinSolverOptions & { fullOutput?: false }
): number[];
export function linearmixing(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts: NonlinSolverOptions & { fullOutput: true }
): OptimizeResult;
export function linearmixing(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts: NonlinSolverOptions = {}
): number[] | OptimizeResult {
  assertKnownOptions('linearmixing', opts, NONLIN_ALLOWED);
  const res = nonlinSolveCore('linearmixing', F, xin, new LinearMixingJacobian(opts.alpha), opts);
  return opts.fullOutput ? res : res.x;
}

/** Exciting mixing diagonal Jacobian approximation used by `excitingmixing`. */
class ExcitingMixingJacobian implements JacobianApproximation {
  private readonly alphaInit: number;
  private readonly alphamax: number;
  private beta: number[] = [];
  private lastF: number[] = [];

  constructor(alpha = 0.1, alphamax = 1.0) {
    this.alphaInit = Math.abs(alpha) || 0.1;
    this.alphamax = Math.abs(alphamax) || 1.0;
  }

  setup(x: readonly number[], F: readonly number[], _func: (x: number[]) => number[]): void {
    this.beta = new Array<number>(x.length).fill(this.alphaInit);
    this.lastF = F.slice();
  }

  solve(v: readonly number[]): number[] {
    // dx = -solve(f) = -beta * f
    return v.map((vi, i) => this.beta[i] * vi);
  }

  update(_x: readonly number[], F: readonly number[]): void {
    for (let i = 0; i < F.length; i++) {
      if (F[i] * this.lastF[i] > 0) {
        this.beta[i] = Math.min(this.alphamax, this.beta[i] + this.alphaInit);
      } else {
        this.beta[i] = this.alphaInit;
      }
    }
    this.lastF = F.slice();
  }
}

/**
 * Find a root of `F(x) = 0` using tuned diagonal exciting mixing,
 * matching `scipy.optimize.excitingmixing`.
 */
export function excitingmixing(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts?: ExcitingMixingOptions & { fullOutput?: false }
): number[];
export function excitingmixing(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts: ExcitingMixingOptions & { fullOutput: true }
): OptimizeResult;
export function excitingmixing(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts: ExcitingMixingOptions = {}
): number[] | OptimizeResult {
  assertKnownOptions('excitingmixing', opts, EXCITING_ALLOWED);
  const res = nonlinSolveCore(
    'excitingmixing',
    F,
    xin,
    new ExcitingMixingJacobian(opts.alpha ?? 0.1, opts.alphamax ?? 1.0),
    opts
  );
  return opts.fullOutput ? res : res.x;
}

/**
 * Find a root of a nonlinear system `F(x) = 0` using Jacobian-free Newton-Krylov
 * (GMRES inner solver), matching `scipy.optimize.newton_krylov`.
 */
export function newtonKrylov(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts?: NewtonKrylovOptions & { fullOutput?: false }
): number[];
export function newtonKrylov(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts: NewtonKrylovOptions & { fullOutput: true }
): OptimizeResult;
export function newtonKrylov(
  F: (x: number[]) => number[],
  xin: readonly number[],
  opts: NewtonKrylovOptions = {}
): number[] | OptimizeResult {
  assertKnownOptions('newtonKrylov', opts, KRYLOV_ALLOWED);
  const jac = new KrylovJacobian({
    rdiff: opts.rdiff,
    innerMaxiter: opts.innerMaxiter,
    innerTol: opts.innerTol,
  });
  const res = nonlinSolveCore('newtonKrylov', F, xin, jac, opts);
  return opts.fullOutput ? res : res.x;
}

/** Derivative-free Spectral Algorithm for Nonlinear Equations (DF-SANE, La Cruz et al. 2006). */
function dfSaneCore(
  F: (x: number[]) => number[],
  x0: readonly number[],
  tol = 1e-8,
  maxIter = 500
): OptimizeResult {
  let nfev = 0;
  const evalF = (pt: number[]): number[] => {
    nfev++;
    return F(pt);
  };
  let x = x0.slice();
  let fx = evalF(x);
  let fNormSq = dot(fx, fx);
  let sigma = 1.0;
  const M = 10;
  const hist: number[] = [fNormSq];
  let iter = 0;

  while (normInf(fx) > tol && iter < maxIter) {
    iter++;
    const fBar = Math.max(...hist);
    const eta = Math.sqrt(fNormSq) / (1 + iter * iter);
    let alpha = 1.0;
    let accepted = false;
    let xNew = x;
    let fxNew = fx;
    let fNewSq = fNormSq;

    // Try both signs +/- sigma_k * F(x_k)
    for (const sign of [-1, 1]) {
      const dir = fx.map((v) => sign * sigma * v);
      alpha = 1.0;
      for (let bt = 0; bt < 15; bt++) {
        const cand = x.map((v, i) => v + alpha * dir[i]);
        const fCand = evalF(cand);
        const fCandSq = dot(fCand, fCand);
        if (Number.isFinite(fCandSq) && fCandSq <= fBar + eta - 1e-4 * alpha * alpha * fNormSq) {
          xNew = cand;
          fxNew = fCand;
          fNewSq = fCandSq;
          accepted = true;
          break;
        }
        alpha *= 0.5;
      }
      if (accepted) break;
    }

    if (!accepted) break;
    const s = xNew.map((v, i) => v - x[i]);
    const y = fxNew.map((v, i) => v - fx[i]);
    const sy = dot(s, y);
    const ss = dot(s, s);
    if (Math.abs(sy) > 1e-20 && ss > 1e-30) {
      sigma = Math.max(-1e10, Math.min(1e10, ss / sy));
      if (Math.abs(sigma) < 1e-10) sigma = 1.0;
    } else {
      sigma = 1.0;
    }

    x = xNew;
    fx = fxNew;
    fNormSq = fNewSq;
    hist.push(fNormSq);
    if (hist.length > M) hist.shift();
  }

  const success = normInf(fx) <= tol;
  return new OptimizeResult({
    x,
    fun: normInf(fx),
    residuals: fx,
    success,
    status: success ? 1 : 0,
    message: success ? 'Successful function value convergence.' : 'Maximum iterations reached.',
    nit: iter,
    nfev,
    method: 'df-sane',
  });
}

/** Damped Newton / Hybrid nonlinear system solver supporting analytic `jac`. */
function hybrNewtonCore(
  F: (x: number[]) => number[],
  x0: readonly number[],
  jac: ((x: number[]) => number[][]) | undefined,
  tol = 1e-10,
  maxIter = 100
): OptimizeResult {
  let nfev = 0;
  let njev = 0;
  const evalF = (pt: number[]): number[] => {
    nfev++;
    return F(pt);
  };
  let x = x0.slice();
  let fx = evalF(x);
  if (!fx.every(Number.isFinite)) {
    throw new Error('root: non-finite residual at initial guess');
  }
  let iter = 0;
  let lastJ: number[][] | undefined;

  for (; iter < maxIter; iter++) {
    if (normInf(fx) < tol) break;
    const J = jac ? (njev++, jac(x.slice())) : (njev++, numericJacobian(evalF, x));
    lastJ = J;
    const rhs = fx.map((v) => -v);
    let delta: number[];
    try {
      delta = optSolveLinear(J, rhs, 'root', 1e-14);
    } catch {
      // Fallback to minimum-norm QR step when Jacobian is near-singular.
      delta = qrLeastSquares(J, rhs).x;
    }

    const rNorm = norm2(fx);
    let xNext = x.map((v, i) => v + delta[i]);
    let fxNext = evalF(xNext);
    let nextNorm = norm2(fxNext);

    if (!Number.isFinite(nextNorm) || nextNorm >= rNorm) {
      let lam = 1;
      for (let bt = 0; bt < 20; bt++) {
        lam *= 0.5;
        const xTry = x.map((v, i) => v + lam * delta[i]);
        const fTry = evalF(xTry);
        const nTry = norm2(fTry);
        if (Number.isFinite(nTry) && nTry < rNorm) {
          xNext = xTry;
          fxNext = fTry;
          break;
        }
      }
    }

    if (!fxNext.every(Number.isFinite)) break;
    x = xNext;
    fx = fxNext;
  }

  const success = normInf(fx) < tol;
  return new OptimizeResult({
    x,
    fun: normInf(fx),
    residuals: fx,
    jac: lastJ,
    success,
    status: success ? 1 : 0,
    message: success ? 'The solution converged.' : 'Maximum iterations reached.',
    nit: iter,
    nfev,
    njev,
    method: 'hybr',
  });
}

/** Supported methods for {@link rootResult}, `root`, and `fsolve`. */
export type RootSystemMethod =
  | 'hybr'
  | 'lm'
  | 'dogleg'
  | 'broyden1'
  | 'broyden2'
  | 'anderson'
  | 'linearmixing'
  | 'diagbroyden'
  | 'excitingmixing'
  | 'krylov'
  | 'df-sane';

/** Options for {@link rootResult}, matching `scipy.optimize.root`. */
export interface RootSystemOptions {
  /** Nonlinear system solver method (default `'hybr'`). */
  method?: RootSystemMethod;
  /** Analytic Jacobian `(x) => number[][]` (used by `'hybr'`, `'lm'`, `'dogleg'`). */
  jac?: (x: number[]) => number[][];
  /** Residual convergence tolerance (default `1e-10` for `hybr`/`lm`, `6e-6` for quasi-Newton). */
  tol?: number;
  /** Maximum iterations. */
  maxIter?: number;
}

const ROOT_RESULT_ALLOWED = new Set(['method', 'jac', 'tol', 'maxIter']);

/**
 * Find a root of a vector function `F(x) = 0` using the selected method, returning a
 * standardized {@link OptimizeResult}, matching `scipy.optimize.root`.
 *
 * @param F - Residual function `F(x): R^n -> R^n` (or scalar in 1-D).
 * @param x0 - Initial guess vector (or number in 1-D).
 * @param opts - Solver method (`hybr`, `lm`, `dogleg`, `broyden1`, `broyden2`, `anderson`,
 *   `linearmixing`, `diagbroyden`, `excitingmixing`, `krylov`, `df-sane`), optional `jac`, `tol`, `maxIter`.
 * @returns An {@link OptimizeResult}.
 */
export function rootResult(
  F: ((x: number[]) => number | number[]) | ((x: number) => number),
  x0: number | readonly number[],
  opts: RootSystemOptions = {}
): OptimizeResult {
  assertOptCallable('rootResult', F, 'F');
  assertKnownOptions('rootResult', opts, ROOT_RESULT_ALLOWED);

  const isScalar = typeof x0 === 'number';
  const start = isScalar
    ? [assertOptFiniteVector('rootResult', [x0], 'x0')[0]]
    : assertOptFiniteVector('rootResult', x0, 'x0');
  const n = start.length;
  const evalVec = (pt: number[]): number[] => {
    const out = isScalar
      ? (F as (v: number) => number)(pt[0])
      : (F as (v: number[]) => number | number[])(pt);
    if (typeof out === 'number') {
      if (n !== 1) throw new TypeError(`rootResult: F(x) must return a number[] of length ${n}`);
      return [out];
    }
    if (!Array.isArray(out) || out.length !== n) {
      throw new TypeError(`rootResult: F(x) must return a number[] of length ${n}`);
    }
    return out;
  };

  const method = opts.method ?? 'hybr';
  const tol = opts.tol;
  const maxIter = opts.maxIter;

  switch (method) {
    case 'hybr':
      return hybrNewtonCore(evalVec, start, opts.jac, tol ?? 1e-10, maxIter ?? 100);
    case 'lm':
    case 'dogleg': {
      const lsq = leastSquaresNonlinear(evalVec, start, {
        method: method === 'dogleg' ? 'dogbox' : 'lm',
        jac: opts.jac,
        ftol: tol !== undefined ? tol * tol : 1e-12,
        xtol: tol ?? 1e-10,
        gtol: tol ?? 1e-10,
        maxNfev: maxIter ? maxIter * Math.max(5, n * 3) : undefined,
      });
      const r = lsq.residuals ?? evalVec(lsq.x);
      const maxR = normInf(r);
      const ok = maxR <= (tol ?? 1e-8);
      return new OptimizeResult({
        x: lsq.x,
        fun: maxR,
        residuals: r,
        jac: lsq.jac,
        success: ok,
        status: ok ? 1 : 0,
        message: ok ? 'The solution converged.' : lsq.message,
        nit: lsq.nit,
        nfev: lsq.nfev,
        njev: lsq.njev,
        method,
      });
    }
    case 'broyden1':
      return broyden1(evalVec, start, { fTol: tol ?? 6e-6, maxIter, fullOutput: true });
    case 'broyden2':
      return broyden2(evalVec, start, { fTol: tol ?? 6e-6, maxIter, fullOutput: true });
    case 'anderson':
      return anderson(evalVec, start, { fTol: tol ?? 6e-6, maxIter, fullOutput: true });
    case 'diagbroyden':
      return diagbroyden(evalVec, start, { fTol: tol ?? 6e-6, maxIter, fullOutput: true });
    case 'linearmixing':
      return linearmixing(evalVec, start, { fTol: tol ?? 6e-6, maxIter, fullOutput: true });
    case 'excitingmixing':
      return excitingmixing(evalVec, start, { fTol: tol ?? 6e-6, maxIter, fullOutput: true });
    case 'krylov':
      return newtonKrylov(evalVec, start, { fTol: tol ?? 6e-6, maxIter, fullOutput: true });
    case 'df-sane':
      return dfSaneCore(evalVec, start, tol ?? 1e-8, maxIter ?? 500);
    default:
      throw new TypeError(`rootResult: unknown method "${String(method)}"`);
  }
}
