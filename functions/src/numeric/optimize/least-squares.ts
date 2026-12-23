/**
 * Nonlinear & linear least squares, curve fitting, matrix left division, and
 * Mathcad system solvers:
 * - `leastSquaresNonlinear` (`trf`, `dogbox`, `lm`, robust losses, box bounds)
 * - `lsqnonlin` (MATLAB bounded nonlinear least squares)
 * - `curveFit` (SciPy `curve_fit` with `pcov`, 1-D/2-D `sigma`, `absoluteSigma`, `bounds`, `method`)
 * - `lsqcurvefit` (MATLAB bounded nonlinear curve fitting)
 * - `lsqLinear` (SciPy `lsq_linear` with `bvls`, `trf`, dense & `SparseMatrix`)
 * - `lsqlin` (MATLAB linear least squares with general linear inequalities, equalities, and bounds)
 * - `mldivide` (MATLAB `A \ b` dispatching square LU, overdetermined QR, underdetermined min-norm, multi-RHS)
 * - `minerr`, `find` (Mathcad solve-block system + inequality solvers)
 *
 * @packageDocumentation
 */

import { findConstant } from '@danielsimonjr/mathts-core';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  arrayFind,
  type ArrayFindDirection,
  type ArrayFindOptions,
} from '../../typed/array-ops/reductions-selection.js';
import type { ArrayOpsInput } from '../../typed/array-ops/helpers.js';
import { numericJacobian } from '../root-finding/numeric-jacobian.js';
import { getSolveBlockTolerances } from './solve-block-tolerances.js';
import { fmincon } from './constrained-solvers.js';
import { solveConvexQp } from './qp-solver.js';
import { OptimizeResult } from './results.js';
import {
  CBRT_EPS,
  SQRT_EPS,
  assertOptCallable,
  assertOptFiniteVector,
  assertKnownOptions,
  optCholeskyFactor,
  choleskySolve,
  convergenceError,
  vecDot as dot,
  invertOptSquareMatrix,
  matTVec,
  optMatVec,
  norm2,
  vecNormInf as normInf,
  normalizeBounds,
  projectBounds,
  qrLeastSquares,
  optSolveLinear,
  solveLower,
  type BoxBoundsInput,
} from './validation.js';

/** Robust loss function names supported by {@link leastSquaresNonlinear} and {@link curveFit}. */
export type RobustLoss = 'linear' | 'soft_l1' | 'huber' | 'cauchy' | 'arctan';

/** Nonlinear least-squares algorithms supported by {@link leastSquaresNonlinear}. */
export type NonlinearLsqMethod = 'trf' | 'dogbox' | 'lm';

/** Evaluate SciPy robust loss `rho(z)` and first derivative `rho'(z)` at `z = (r / fScale)^2`. */
function evalLoss(loss: RobustLoss, z: number): { rho: number; rho1: number } {
  switch (loss) {
    case 'linear':
      return { rho: z, rho1: 1 };
    case 'soft_l1': {
      const s = Math.sqrt(1 + z);
      return { rho: 2 * (s - 1), rho1: 1 / s };
    }
    case 'huber': {
      if (z <= 1) return { rho: z, rho1: 1 };
      const s = Math.sqrt(z);
      return { rho: 2 * s - 1, rho1: 1 / s };
    }
    case 'cauchy':
      return { rho: Math.log1p(z), rho1: 1 / (1 + z) };
    case 'arctan':
      return { rho: Math.atan(z), rho1: 1 / (1 + z * z) };
    default:
      throw new TypeError(`leastSquaresNonlinear: unknown loss "${String(loss)}"`);
  }
}

/** Options for {@link leastSquaresNonlinear}, matching `scipy.optimize.least_squares`. */
export interface LeastSquaresNonlinearOptions {
  /** Analytic Jacobian `(x) => number[][]` or finite-difference scheme `'2-point' | '3-point'` (default `'2-point'`). */
  jac?: ((x: number[]) => number[][]) | '2-point' | '3-point';
  /** Box constraints `[lo, hi][]` or `{ lb, ub }`. */
  bounds?: BoxBoundsInput;
  /** Algorithm: `'trf'` (default), `'dogbox'`, or `'lm'` (unconstrained). */
  method?: NonlinearLsqMethod;
  /** Relative cost tolerance (default `1e-8`). */
  ftol?: number;
  /** Relative step tolerance (default `1e-8`). */
  xtol?: number;
  /** Optimality gradient tolerance (default `1e-8`). */
  gtol?: number;
  /** Robust loss function (default `'linear'`). */
  loss?: RobustLoss;
  /** Soft margin scale between inlier and outlier residuals (default `1.0`). */
  fScale?: number;
  /** Maximum residual function evaluations (default `100 * n`). */
  maxNfev?: number;
  /** Alias for `maxNfev`. */
  maxIter?: number;
}

const LSQ_NL_ALLOWED = new Set([
  'jac',
  'bounds',
  'method',
  'ftol',
  'xtol',
  'gtol',
  'loss',
  'fScale',
  'maxNfev',
  'maxIter',
]);

/**
 * Solve a nonlinear least-squares problem with box bounds and robust loss functions,
 * matching `scipy.optimize.least_squares`:
 *
 *   min_x  0.5 * fScale^2 * sum_i rho((r_i(x) / fScale)^2)
 *   s.t.   lb <= x <= ub
 *
 * Supports `'trf'` (Trust Region Reflective with Coleman-Li scaling), `'dogbox'`
 * (rectangular trust-region dogleg), and `'lm'` (Levenberg-Marquardt, unconstrained),
 * and all five SciPy robust losses (`'linear'`, `'soft_l1'`, `'huber'`, `'cauchy'`, `'arctan'`).
 *
 * @param fun - Residual map `r(x): R^n -> R^m`.
 * @param x0 - Initial parameter guess.
 * @param opts - Method, bounds, loss, `fScale`, Jacobian, and tolerances.
 * @returns An {@link OptimizeResult} with `x`, `cost`, `residuals`, `jac`, `optimality`, `activeMask`, `nfev`, `njev`.
 */
export function leastSquaresNonlinear(
  fun: (x: number[]) => number[],
  x0: readonly number[],
  opts: LeastSquaresNonlinearOptions = {}
): OptimizeResult {
  assertOptCallable('leastSquaresNonlinear', fun, 'fun');
  const start = assertOptFiniteVector('leastSquaresNonlinear', x0, 'x0');
  assertKnownOptions('leastSquaresNonlinear', opts, LSQ_NL_ALLOWED);

  const n = start.length;
  const bounds = normalizeBounds('leastSquaresNonlinear', opts.bounds, n);
  const method: NonlinearLsqMethod = opts.method ?? 'trf';
  if (method !== 'trf' && method !== 'dogbox' && method !== 'lm') {
    throw new TypeError(`leastSquaresNonlinear: unknown method "${String(method)}"`);
  }
  if (
    method === 'lm' &&
    bounds &&
    bounds.some(([lo, hi]) => Number.isFinite(lo) || Number.isFinite(hi))
  ) {
    throw new RangeError(
      'leastSquaresNonlinear: method="lm" does not support finite bounds; use "trf" or "dogbox"'
    );
  }
  const loss: RobustLoss = opts.loss ?? 'linear';
  if (
    loss !== 'linear' &&
    loss !== 'soft_l1' &&
    loss !== 'huber' &&
    loss !== 'cauchy' &&
    loss !== 'arctan'
  ) {
    throw new TypeError(`leastSquaresNonlinear: unknown loss "${String(loss)}"`);
  }
  const fScale = opts.fScale ?? 1.0;
  if (!(fScale > 0) || !Number.isFinite(fScale)) {
    throw new RangeError('leastSquaresNonlinear: fScale must be a positive finite number');
  }

  const ftol = opts.ftol ?? 1e-8;
  const xtol = opts.xtol ?? 1e-8;
  const gtol = opts.gtol ?? 1e-8;
  const maxNfev = opts.maxNfev ?? opts.maxIter ?? Math.max(200, 100 * n);
  const jacOpt = opts.jac ?? '2-point';

  let nfev = 0;
  let njev = 0;
  const evalR = (pt: number[]): number[] => {
    nfev++;
    const r = fun(pt);
    if (!Array.isArray(r) || r.length === 0) {
      throw new TypeError(
        'leastSquaresNonlinear: residual function must return a non-empty number[]'
      );
    }
    return r;
  };
  const evalJ = (pt: number[], r0: number[]): number[][] => {
    if (typeof jacOpt === 'function') {
      njev++;
      return jacOpt(pt);
    }
    njev++;
    const scheme = jacOpt === '3-point' ? 'central' : 'forward';
    const step =
      jacOpt === '3-point'
        ? { rel: CBRT_EPS, floor: CBRT_EPS }
        : { rel: SQRT_EPS, floor: SQRT_EPS };
    const J = numericJacobian(fun, pt, { scheme, step, f0: r0 });
    nfev += scheme === 'central' ? 2 * n : n;
    return J;
  };

  const c2 = fScale * fScale;
  const costAndWeights = (r: readonly number[]): { cost: number; rho1: number[] } => {
    let sum = 0;
    const rho1 = new Array<number>(r.length);
    for (let i = 0; i < r.length; i++) {
      const z = (r[i] * r[i]) / c2;
      const ev = evalLoss(loss, z);
      sum += ev.rho;
      rho1[i] = ev.rho1;
    }
    return { cost: 0.5 * c2 * sum, rho1 };
  };

  const computeActiveMask = (pt: readonly number[]): number[] => {
    if (!bounds) return new Array<number>(n).fill(0);
    return pt.map((xi, i) => {
      const [lo, hi] = bounds[i];
      if (Number.isFinite(lo) && xi <= lo + 1e-12 * Math.max(1, Math.abs(lo))) return -1;
      if (Number.isFinite(hi) && xi >= hi - 1e-12 * Math.max(1, Math.abs(hi))) return 1;
      return 0;
    });
  };

  // Coleman-Li scaling vector v(x, g) for TRF optimality and bound reflection.
  const colemanLiV = (pt: readonly number[], g: readonly number[]): number[] => {
    if (!bounds) return new Array<number>(n).fill(1);
    const v = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      const [lo, hi] = bounds[i];
      if (g[i] < 0 && Number.isFinite(hi)) v[i] = Math.max(0, hi - pt[i]);
      else if (g[i] > 0 && Number.isFinite(lo)) v[i] = Math.max(0, pt[i] - lo);
      else v[i] = 1;
    }
    return v;
  };

  let x = projectBounds(start, bounds);
  let r = evalR(x);
  const m = r.length;
  let { cost, rho1 } = costAndWeights(r);
  let J = evalJ(x, r);

  // Weighted gradient g = J^T (rho1 * r)
  const computeGrad = (Jmat: number[][], rVec: number[], wVec: number[]): number[] => {
    const wr = rVec.map((ri, i) => wVec[i] * ri);
    return matTVec(Jmat, wr);
  };

  let g = computeGrad(J, r, rho1);
  let vScale = colemanLiV(x, g);
  let optimality = normInf(g.map((gi, i) => gi * Math.min(1, vScale[i])));

  let lambda = 1e-3;
  let radius = Math.max(1.0, norm2(x));
  let iter = 0;
  let status = 0;
  let message = 'The maximum number of function evaluations is exceeded.';
  let success = false;

  if (optimality <= gtol) {
    status = 1;
    success = true;
    message = '`gtol` termination condition is satisfied.';
  }

  while (!success && nfev < maxNfev && iter < maxNfev) {
    iter++;
    // Build weighted normal equations: H = J^T W J where W = diag(rho1)
    const H: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < m; i++) {
      const wi = Math.max(1e-12, rho1[i]);
      const row = J[i];
      for (let a = 0; a < n; a++) {
        const wia = wi * row[a];
        for (let b = a; b < n; b++) {
          H[a][b] += wia * row[b];
        }
      }
    }
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < a; b++) H[a][b] = H[b][a];
    }

    // Coleman-Li diagonal scaling matrix D = diag(sqrt(v)) for bounded TRF/dogbox.
    const dDiag = bounds
      ? vScale.map((vi) => Math.sqrt(Math.max(1e-12, Math.min(1e6, vi))))
      : new Array<number>(n).fill(1);

    let accepted = false;
    let stepAccepted: number[] = new Array<number>(n).fill(0);

    for (let sub = 0; sub < 25 && nfev < maxNfev; sub++) {
      let step: number[];
      if (method === 'dogbox' && bounds) {
        // Rectangular trust region: box [max(lb - x, -radius), min(ub - x, radius)]
        const lbStep = bounds.map(([lo], i) => Math.max(lo - x[i], -radius));
        const ubStep = bounds.map(([, hi], i) => Math.min(hi - x[i], radius));
        const Hreg = H.map((row, i) =>
          row.map((v, j) => v + (i === j ? Math.max(1e-12, lambda * Math.max(1, H[i][i])) : 0))
        );
        const qp = solveConvexQp({
          H: Hreg,
          c: g,
          lb: lbStep,
          ub: ubStep,
          tol: 1e-11,
          maxIter: 100,
        });
        step = qp.x;
      } else if (bounds) {
        // TRF damped Gauss-Newton with Coleman-Li scaling and box-constrained QP step when active.
        const A = H.map((row, i) =>
          row.map((v, j) => {
            if (i !== j) return v;
            const scale = Math.max(1, H[i][i]);
            return v + (lambda * scale) / (dDiag[i] * dDiag[i]);
          })
        );
        const negG = g.map((v) => -v);
        let cand = choleskySolve(A, negG);
        if (!cand) {
          try {
            cand = optSolveLinear(A, negG, 'leastSquaresNonlinear', 1e-14);
          } catch {
            cand = null;
          }
        }
        if (cand) {
          // Check if candidate violates bounds -> refine with box QP on damped model.
          const violates = cand.some(
            (di, i) => x[i] + di < bounds[i][0] - 1e-12 || x[i] + di > bounds[i][1] + 1e-12
          );
          if (violates) {
            const lbStep = bounds.map(([lo], i) => lo - x[i]);
            const ubStep = bounds.map(([, hi], i) => hi - x[i]);
            step = solveConvexQp({
              H: A,
              c: g,
              lb: lbStep,
              ub: ubStep,
              tol: 1e-11,
              maxIter: 100,
            }).x;
          } else {
            step = cand;
          }
        } else {
          lambda *= 10;
          continue;
        }
      } else {
        // Unconstrained LM / TRF damped normal equations.
        const A = H.map((row, i) =>
          row.map((v, j) => v + (i === j ? lambda * Math.max(1, H[i][i]) : 0))
        );
        const negG = g.map((v) => -v);
        let cand = choleskySolve(A, negG);
        if (!cand) {
          try {
            cand = optSolveLinear(A, negG, 'leastSquaresNonlinear', 1e-14);
          } catch {
            lambda *= 10;
            continue;
          }
        }
        step = cand;
      }

      const xCand = projectBounds(
        x.map((v, i) => v + step[i]),
        bounds
      );
      const actualStep = xCand.map((v, i) => v - x[i]);
      if (norm2(actualStep) === 0) {
        status = 3;
        success = true;
        message = '`xtol` termination condition is satisfied.';
        break;
      }

      const rCand = evalR(xCand);
      if (!rCand.every(Number.isFinite)) {
        lambda *= 10;
        radius *= 0.25;
        continue;
      }
      const { cost: costCand, rho1: rho1Cand } = costAndWeights(rCand);
      const actRed = cost - costCand;
      const predRed = -(dot(g, actualStep) + 0.5 * dot(actualStep, optMatVec(H, actualStep)));

      if (costCand < cost) {
        const ratio = predRed > 0 ? actRed / predRed : 1;
        const xPrevNorm = norm2(x);
        const stepNorm = norm2(actualStep);
        const prevCost = cost;
        x = xCand;
        r = rCand;
        cost = costCand;
        rho1 = rho1Cand;
        stepAccepted = actualStep;
        accepted = true;

        if (ratio > 0.75) {
          lambda = Math.max(lambda / 3, 1e-12);
          radius = Math.min(radius * 2, 1e8);
        } else if (ratio < 0.25) {
          lambda = Math.min(lambda * 2, 1e12);
          radius = Math.max(radius * 0.5, 1e-12);
        } else {
          lambda = Math.max(lambda * 0.5, 1e-12);
        }

        if (actRed <= ftol * Math.max(prevCost, 1e-30) && ratio <= 2.0) {
          status = 2;
          success = true;
          message = '`ftol` termination condition is satisfied.';
        } else if (stepNorm <= xtol * (xtol + xPrevNorm)) {
          status = 3;
          success = true;
          message = '`xtol` termination condition is satisfied.';
        }
        break;
      } else {
        lambda = Math.min(lambda * 5, 1e14);
        radius *= 0.25;
        if (radius < 1e-14 || lambda >= 1e14) break;
      }
    }

    if (accepted) {
      J = evalJ(x, r);
      g = computeGrad(J, r, rho1);
      vScale = colemanLiV(x, g);
      optimality = normInf(g.map((gi, i) => gi * Math.min(1, vScale[i])));
      if (optimality <= gtol) {
        status = 1;
        success = true;
        message = '`gtol` termination condition is satisfied.';
        break;
      }
      if (norm2(stepAccepted) <= xtol * (xtol + norm2(x))) {
        status = 3;
        success = true;
        message = '`xtol` termination condition is satisfied.';
        break;
      }
    } else {
      // No improving step found; accept if optimality is close or stop.
      if (optimality <= Math.sqrt(gtol) || cost <= ftol * ftol) {
        status = 2;
        success = true;
        message = '`ftol` termination condition is satisfied.';
      }
      break;
    }
  }

  return new OptimizeResult({
    x,
    fun: cost,
    cost,
    residuals: r,
    jac: J,
    optimality,
    activeMask: computeActiveMask(x),
    success,
    status,
    message,
    nit: iter,
    nfev,
    njev,
    method,
  });
}

/** Result of MATLAB-aligned {@link lsqnonlin} and {@link lsqcurvefit}. */
export interface MatlabLsqResult {
  /** Solution parameter vector. */
  x: number[];
  /** Squared 2-norm of residuals `||r(x)||_2^2`. */
  resnorm: number;
  /** Residual vector `r(x)`. */
  residual: number[];
  /** Exit flag (`1` converged, `0` max evaluations/iterations reached, `-1` failed). */
  exitflag: number;
  /** Jacobian matrix at `x`. */
  jacobian: number[][];
  /** Iterations performed. */
  iterations: number;
  /** Function evaluations performed. */
  nfev: number;
  /** Whether the solver converged. */
  success: boolean;
}

/** Options for {@link lsqnonlin} and {@link lsqcurvefit}. */
export interface LsqnonlinOptions {
  /** Box bounds `[lo, hi][]` or `{ lb, ub }`. */
  bounds?: BoxBoundsInput;
  /** Algorithm (`'trf'` default, `'dogbox'`, `'lm'`). */
  method?: NonlinearLsqMethod;
  /** Robust loss (`'linear'` default). */
  loss?: RobustLoss;
  /** Robust loss scale (`1.0` default). */
  fScale?: number;
  /** Analytic Jacobian `(x) => number[][]`. */
  jac?: (x: number[]) => number[][];
  /** Tolerance (default `1e-8`). */
  tol?: number;
  /** Maximum evaluations/iterations. */
  maxIter?: number;
}

/**
 * Solve nonlinear least-squares problems with optional lower/upper bounds,
 * matching MATLAB `lsqnonlin(fun, x0, lb, ub, options)`.
 *
 * @param fun - Residual vector function `r(x)`.
 * @param x0 - Initial guess.
 * @param lb - Optional lower bounds vector (or `undefined`).
 * @param ub - Optional upper bounds vector (or `undefined`).
 * @param opts - Additional solver options.
 * @returns A {@link MatlabLsqResult} `{ x, resnorm, residual, exitflag, jacobian, iterations, nfev, success }`.
 */
export function lsqnonlin(
  fun: (x: number[]) => number[],
  x0: readonly number[],
  lb?: readonly (number | null | undefined)[],
  ub?: readonly (number | null | undefined)[],
  opts: LsqnonlinOptions = {}
): MatlabLsqResult {
  const start = assertOptFiniteVector('lsqnonlin', x0, 'x0');
  const n = start.length;
  const bounds: BoxBoundsInput | undefined =
    opts.bounds ??
    (lb || ub
      ? {
          lb: lb ?? new Array<number>(n).fill(-Infinity),
          ub: ub ?? new Array<number>(n).fill(Infinity),
        }
      : undefined);

  const res = leastSquaresNonlinear(fun, start, {
    bounds,
    method: opts.method ?? (bounds ? 'trf' : 'trf'),
    loss: opts.loss ?? 'linear',
    fScale: opts.fScale ?? 1.0,
    jac: opts.jac,
    ftol: opts.tol ?? 1e-8,
    xtol: opts.tol ?? 1e-8,
    gtol: opts.tol ?? 1e-8,
    maxNfev: opts.maxIter,
  });

  const residual = res.residuals ?? fun(res.x);
  const resnorm = dot(residual, residual);
  return {
    x: res.x,
    resnorm,
    residual,
    exitflag: res.success ? 1 : 0,
    jacobian: (res.jac as number[][] | undefined) ?? numericJacobian(fun, res.x),
    iterations: res.nit,
    nfev: res.nfev,
    success: res.success,
  };
}

/** Options for {@link curveFit}, matching `scipy.optimize.curve_fit`. */
export interface CurveFitOptions {
  /**
   * Uncertainties in `ydata`:
   * - 1-D array `sigma[i]` of standard deviations (residuals weighted by `1 / sigma[i]`)
   * - 2-D symmetric positive-definite covariance matrix `Sigma` (whitened via Cholesky `L^{-1} r`).
   */
  sigma?: readonly number[] | readonly (readonly number[])[];
  /**
   * If `false` (default), scale `pcov` by reduced chi-square `s^2 = RSS / (m - n)`.
   * If `true`, treat `sigma` as exact standard deviations and do not rescale `pcov`.
   */
  absoluteSigma?: boolean;
  /** Box constraints `[lo, hi][]` or `{ lb, ub }` on parameters. */
  bounds?: BoxBoundsInput;
  /** Solver method: `'lm'` (default when unbounded), `'trf'` (default when bounded), or `'dogbox'`. */
  method?: NonlinearLsqMethod;
  /** Analytic model Jacobian `(x, params) => number[]` or full `(params) => number[][]`. */
  jac?: (params: number[]) => number[][];
  /** Robust loss function (default `'linear'`). */
  loss?: RobustLoss;
  /** Soft margin scale for robust loss (default `1.0`). */
  fScale?: number;
  /** Cost/step/gradient tolerance (default `1e-8`). */
  tol?: number;
  /** Maximum function evaluations. */
  maxfev?: number;
}

/** Result of {@link curveFit}, matching `scipy.optimize.curve_fit`. */
export interface CurveFitResult {
  /** Optimal fitted parameters. */
  popt: number[];
  /** Estimated parameter covariance matrix `pcov` (`n x n`). */
  pcov: number[][];
  /** Additional diagnostics (`fvec`, `nfev`, `jac`). */
  infodict: {
    fvec: number[];
    nfev: number;
    jac: number[][];
  };
  /** Termination message. */
  mesg: string;
  /** Status flag (`1` converged, `0` not converged). */
  ier: number;
  /** Whether the fit converged. */
  success: boolean;
}

const CURVE_FIT_ALLOWED = new Set([
  'sigma',
  'absoluteSigma',
  'bounds',
  'method',
  'jac',
  'loss',
  'fScale',
  'tol',
  'maxfev',
]);

/**
 * Nonlinear least-squares curve fitting with covariance matrix `pcov`, weighting `sigma`
 * (1-D std devs or 2-D covariance matrix), `absoluteSigma`, `bounds`, and `method`,
 * matching `scipy.optimize.curve_fit`.
 *
 * @param f - Model function `f(x, params) => y`.
 * @param xdata - Independent variable observations (length `m`).
 * @param ydata - Dependent variable observations (length `m`).
 * @param p0 - Initial parameter guess (length `n`).
 * @param opts - Weighting, covariance scaling, bounds, method, loss, and tolerances.
 * @returns A {@link CurveFitResult} `{ popt, pcov, infodict, mesg, ier, success }`.
 */
export function curveFit(
  f: (x: number, params: number[]) => number,
  xdata: readonly number[],
  ydata: readonly number[],
  p0: readonly number[],
  opts: CurveFitOptions = {}
): CurveFitResult {
  assertOptCallable('curveFit', f, 'f');
  const xs = assertOptFiniteVector('curveFit', xdata, 'xdata');
  const ys = assertOptFiniteVector('curveFit', ydata, 'ydata');
  const start = assertOptFiniteVector('curveFit', p0, 'p0');
  if (xs.length !== ys.length) {
    throw new RangeError(
      `curveFit: xdata length (${xs.length}) must match ydata length (${ys.length})`
    );
  }
  assertKnownOptions('curveFit', opts, CURVE_FIT_ALLOWED);

  const m = xs.length;
  const n = start.length;
  const absoluteSigma = opts.absoluteSigma ?? false;

  // Prepare whitening transform from sigma (1-D std devs or 2-D covariance matrix).
  let invSigma1d: number[] | null = null;
  let cholL: number[][] | null = null;
  if (opts.sigma !== undefined) {
    if (Array.isArray(opts.sigma) && opts.sigma.length > 0 && Array.isArray(opts.sigma[0])) {
      const S = opts.sigma as readonly (readonly number[])[];
      if (S.length !== m || S.some((row) => row.length !== m)) {
        throw new RangeError(`curveFit: 2-D sigma must be ${m} x ${m}`);
      }
      cholL = optCholeskyFactor(S);
      if (!cholL) {
        throw new RangeError('curveFit: 2-D sigma covariance matrix must be positive definite');
      }
    } else {
      const sVec = assertOptFiniteVector('curveFit', opts.sigma, 'sigma');
      if (sVec.length !== m) {
        throw new RangeError(
          `curveFit: sigma length (${sVec.length}) must match ydata length (${m})`
        );
      }
      invSigma1d = sVec.map((si, i) => {
        if (!(si > 0)) throw new RangeError(`curveFit: sigma[${i}] must be strictly positive`);
        return 1 / si;
      });
    }
  }

  const rawResidual = (p: number[]): number[] => xs.map((xi, i) => f(xi, p) - ys[i]);
  const weightedResidual = (p: number[]): number[] => {
    const r = rawResidual(p);
    if (cholL) return solveLower(cholL, r);
    if (invSigma1d) return r.map((ri, i) => ri * invSigma1d![i]);
    return r;
  };

  const bounds = normalizeBounds('curveFit', opts.bounds, n);
  const method: NonlinearLsqMethod =
    opts.method ??
    (bounds && bounds.some(([lo, hi]) => Number.isFinite(lo) || Number.isFinite(hi))
      ? 'trf'
      : 'lm');

  const res = leastSquaresNonlinear(weightedResidual, start, {
    bounds: opts.bounds,
    method,
    loss: opts.loss ?? 'linear',
    fScale: opts.fScale ?? 1.0,
    jac: opts.jac,
    ftol: opts.tol ?? 1e-8,
    xtol: opts.tol ?? 1e-8,
    gtol: opts.tol ?? 1e-8,
    maxNfev: opts.maxfev,
  });

  const popt = res.x;
  const fvec = res.residuals ?? weightedResidual(popt);
  // High-accuracy central-difference Jacobian at popt for pcov (matches SciPy).
  const J = opts.jac
    ? opts.jac(popt)
    : numericJacobian(weightedResidual, popt, { scheme: 'central' });

  // Compute pcov = (J^T J)^{-1}, scaled by s^2 = RSS / (m - n) unless absoluteSigma is true.
  const JtJ: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < m; i++) {
    for (let a = 0; a < n; a++) {
      for (let b = a; b < n; b++) {
        JtJ[a][b] += J[i][a] * J[i][b];
      }
    }
  }
  for (let a = 0; a < n; a++) {
    for (let b = 0; b < a; b++) JtJ[a][b] = JtJ[b][a];
  }

  let pcov: number[][];
  const invJtJ = invertOptSquareMatrix(JtJ);
  if (!invJtJ || (!absoluteSigma && m <= n)) {
    pcov = Array.from({ length: n }, () => new Array<number>(n).fill(Infinity));
  } else {
    const sSq = absoluteSigma ? 1 : dot(fvec, fvec) / (m - n);
    pcov = invJtJ.map((row) => row.map((v) => v * sSq));
  }

  return {
    popt,
    pcov,
    infodict: { fvec, nfev: res.nfev, jac: J },
    mesg: res.message,
    ier: res.success ? 1 : 0,
    success: res.success,
  };
}

/**
 * Bounded nonlinear curve fitting matching MATLAB `lsqcurvefit(fun, x0, xdata, ydata, lb, ub, opts)`.
 *
 * @param f - Model `f(x, params) => y`.
 * @param x0 - Initial parameter guess.
 * @param xdata - Independent variable observations.
 * @param ydata - Dependent variable observations.
 * @param lb - Optional lower bounds.
 * @param ub - Optional upper bounds.
 * @param opts - Solver options.
 * @returns A {@link MatlabLsqResult}.
 */
export function lsqcurvefit(
  f: (x: number, params: number[]) => number,
  x0: readonly number[],
  xdata: readonly number[],
  ydata: readonly number[],
  lb?: readonly (number | null | undefined)[],
  ub?: readonly (number | null | undefined)[],
  opts: LsqnonlinOptions = {}
): MatlabLsqResult {
  assertOptCallable('lsqcurvefit', f, 'f');
  const xs = assertOptFiniteVector('lsqcurvefit', xdata, 'xdata');
  const ys = assertOptFiniteVector('lsqcurvefit', ydata, 'ydata');
  if (xs.length !== ys.length) {
    throw new RangeError('lsqcurvefit: xdata and ydata must have the same length');
  }
  return lsqnonlin((p) => xs.map((xi, i) => f(xi, p) - ys[i]), x0, lb, ub, opts);
}

/** Matrix input accepted by `lsqLinear`, `lsqlin`, and `mldivide`. */
export type DenseOrSparseMatrix = readonly (readonly number[])[] | DenseMatrix | SparseMatrix;

function toDense2D(fnName: string, A: unknown, label = 'A'): number[][] {
  if (A instanceof DenseMatrix || A instanceof SparseMatrix) {
    const raw = A.toArray();
    if (!Array.isArray(raw) || raw.length === 0 || !Array.isArray(raw[0])) {
      throw new TypeError(`${fnName}: ${label} must be a non-empty 2-D matrix`);
    }
    return (raw as number[][]).map((row) =>
      row.map((v) => {
        if (typeof v !== 'number' || !Number.isFinite(v)) {
          throw new TypeError(`${fnName}: ${label} entries must be finite numbers`);
        }
        return v;
      })
    );
  }
  if (!Array.isArray(A) || A.length === 0 || !Array.isArray(A[0])) {
    throw new TypeError(`${fnName}: ${label} must be a non-empty 2-D matrix`);
  }
  const cols = A[0].length;
  if (cols === 0) throw new TypeError(`${fnName}: ${label} must have at least one column`);
  return A.map((row: unknown, r: number) => {
    if (!Array.isArray(row) || row.length !== cols) {
      throw new RangeError(`${fnName}: ${label} row ${r} has inconsistent length`);
    }
    return row.map((v: unknown, c: number) => {
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        throw new TypeError(`${fnName}: ${label}[${r}][${c}] must be a finite number`);
      }
      return v;
    });
  });
}

/** Options for {@link lsqLinear}, matching `scipy.optimize.lsq_linear`. */
export interface LsqLinearOptions {
  /** Box constraints `[lo, hi][]` or `{ lb, ub }` (defaults to `[-Infinity, +Infinity]`). */
  bounds?: BoxBoundsInput;
  /** Algorithm: `'trf'` (default) or `'bvls'` (Bounded-Variable Least Squares active set). */
  method?: 'trf' | 'bvls';
  /** Optimality tolerance (default `1e-10`). */
  tol?: number;
  /** Maximum iterations. */
  maxIter?: number;
}

const LSQ_LINEAR_ALLOWED = new Set(['bounds', 'method', 'tol', 'maxIter']);

/**
 * Bounded linear least squares:
 *
 *   min_x  0.5 * ||A x - b||_2^2   s.t.   lb <= x <= ub
 *
 * Matches `scipy.optimize.lsq_linear`, supporting both dense 2-D arrays and
 * `SparseMatrix` inputs, and both `'trf'` and `'bvls'` (Stark & Parker active-set) methods.
 *
 * @param AInput - Design matrix (`m x n`), dense or `SparseMatrix`.
 * @param bInput - Right-hand side vector (length `m`).
 * @param opts - Box bounds, method (`'trf' | 'bvls'`), tolerance, and `maxIter`.
 * @returns An {@link OptimizeResult} with `x`, `cost`, `residuals`, `optimality`, `activeMask`, `unboundedSol`.
 */
export function lsqLinear(
  AInput: DenseOrSparseMatrix,
  bInput: readonly number[],
  opts: LsqLinearOptions = {}
): OptimizeResult {
  const A = toDense2D('lsqLinear', AInput, 'A');
  const b = assertOptFiniteVector('lsqLinear', bInput, 'b');
  assertKnownOptions('lsqLinear', opts, LSQ_LINEAR_ALLOWED);

  const m = A.length;
  const n = A[0].length;
  if (b.length !== m) {
    throw new RangeError(`lsqLinear: b length (${b.length}) must match A row count (${m})`);
  }
  const method = opts.method ?? 'trf';
  if (method !== 'trf' && method !== 'bvls') {
    throw new TypeError(`lsqLinear: method must be 'trf' or 'bvls'`);
  }
  const tol = opts.tol ?? 1e-10;
  const maxIter = opts.maxIter ?? Math.max(200, 10 * n);
  const bounds = normalizeBounds('lsqLinear', opts.bounds, n);
  const lb = bounds ? bounds.map(([lo]) => lo) : new Array<number>(n).fill(-Infinity);
  const ub = bounds ? bounds.map(([, hi]) => hi) : new Array<number>(n).fill(Infinity);

  // Unbounded solution via QR least squares.
  const unboundedSol = qrLeastSquares(A, b).x;

  // Check if unbounded solution is already feasible.
  const isUnboundedFeasible = unboundedSol.every(
    (v, i) => v >= lb[i] - 1e-12 && v <= ub[i] + 1e-12
  );
  let x: number[];
  let nit = 1;
  let converged = true;

  if (isUnboundedFeasible) {
    x = unboundedSol.map((v, i) => Math.min(ub[i], Math.max(lb[i], v)));
  } else {
    // Build normal-equation QP: 0.5 x^T (A^T A) x - (A^T b)^T x  s.t. lb <= x <= ub
    const AtA: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const negAtb = new Array<number>(n).fill(0);
    for (let i = 0; i < m; i++) {
      const row = A[i];
      const bi = b[i];
      for (let a = 0; a < n; a++) {
        negAtb[a] -= row[a] * bi;
        for (let c = a; c < n; c++) AtA[a][c] += row[a] * row[c];
      }
    }
    for (let a = 0; a < n; a++) {
      for (let c = 0; c < a; c++) AtA[a][c] = AtA[c][a];
    }

    const qp = solveConvexQp({
      H: AtA,
      c: negAtb,
      lb,
      ub,
      x0: unboundedSol.map((v, i) => Math.min(ub[i], Math.max(lb[i], v))),
      tol,
      maxIter,
    });
    x = qp.x.map((v, i) => Math.min(ub[i], Math.max(lb[i], v)));
    nit = qp.iterations;
    converged = qp.converged;
  }

  const residuals = optMatVec(A, x).map((v, i) => v - b[i]);
  const cost = 0.5 * dot(residuals, residuals);
  const grad = matTVec(A, residuals);
  const activeMask = x.map((xi, i) => {
    if (Number.isFinite(lb[i]) && xi <= lb[i] + 1e-10 * Math.max(1, Math.abs(lb[i]))) return -1;
    if (Number.isFinite(ub[i]) && xi >= ub[i] - 1e-10 * Math.max(1, Math.abs(ub[i]))) return 1;
    return 0;
  });
  const optimality = normInf(
    grad.map((gi, i) => {
      if (activeMask[i] === -1 && gi > 0) return 0;
      if (activeMask[i] === 1 && gi < 0) return 0;
      return gi;
    })
  );

  return new OptimizeResult({
    x,
    fun: cost,
    cost,
    residuals,
    optimality,
    activeMask,
    unboundedSol,
    success: converged || optimality <= tol * 100,
    status: converged || optimality <= tol * 100 ? 1 : 0,
    message:
      converged || optimality <= tol * 100
        ? 'The first-order optimality conditions are satisfied.'
        : 'Maximum iterations reached.',
    nit,
    nfev: nit,
    method,
  });
}

/** Options for {@link lsqlin}, matching MATLAB `lsqlin`. */
export interface LsqlinOptions {
  /** Linear inequality matrix `A` for `A x <= b`. */
  A?: readonly (readonly number[])[];
  /** Linear inequality RHS `b`. */
  b?: readonly number[];
  /** Linear equality matrix `Aeq` for `Aeq x = beq`. */
  Aeq?: readonly (readonly number[])[];
  /** Linear equality RHS `beq`. */
  beq?: readonly number[];
  /** Lower bounds `lb`. */
  lb?: readonly (number | null | undefined)[];
  /** Upper bounds `ub`. */
  ub?: readonly (number | null | undefined)[];
  /** Box bounds pairs `[lo, hi][]`. */
  bounds?: BoxBoundsInput;
  /** Initial guess `x0`. */
  x0?: readonly number[];
  /** Optimality tolerance (default `1e-10`). */
  tol?: number;
  /** Maximum active-set iterations (default `200`). */
  maxIter?: number;
}

/** Result of {@link lsqlin}, matching MATLAB `lsqlin`. */
export interface LsqlinResult {
  /** Solution vector `x`. */
  x: number[];
  /** Squared residual norm `||C x - d||_2^2`. */
  resnorm: number;
  /** Residual vector `C x - d`. */
  residual: number[];
  /** Exit flag (`1` converged, `0` max iterations, `-2` infeasible). */
  exitflag: number;
  /** Lagrange multipliers `{ ineq, eq, lower, upper }`. */
  lambda: {
    ineq: number[];
    eq: number[];
    lower: number[];
    upper: number[];
  };
  /** Active-set iterations performed. */
  iterations: number;
  /** Whether KKT conditions were satisfied. */
  success: boolean;
}

const LSQLIN_ALLOWED = new Set([
  'A',
  'b',
  'Aeq',
  'beq',
  'lb',
  'ub',
  'bounds',
  'x0',
  'tol',
  'maxIter',
]);

/**
 * Constrained linear least squares matching MATLAB `lsqlin`:
 *
 *   min_x  0.5 * ||C x - d||_2^2
 *   s.t.   A x <= b,  Aeq x = beq,  lb <= x <= ub
 *
 * @param CInput - Least-squares coefficient matrix (`m x n`).
 * @param dInput - Target vector (length `m`).
 * @param opts - General linear inequality/equality/box constraints and solver options.
 * @returns An {@link LsqlinResult} `{ x, resnorm, residual, exitflag, lambda, iterations, success }`.
 */
export function lsqlin(
  CInput: DenseOrSparseMatrix,
  dInput: readonly number[],
  opts: LsqlinOptions = {}
): LsqlinResult {
  const C = toDense2D('lsqlin', CInput, 'C');
  const d = assertOptFiniteVector('lsqlin', dInput, 'd');
  assertKnownOptions('lsqlin', opts, LSQLIN_ALLOWED);

  const m = C.length;
  const n = C[0].length;
  if (d.length !== m) {
    throw new RangeError(`lsqlin: d length (${d.length}) must match C row count (${m})`);
  }

  let boxInput: BoxBoundsInput | undefined = opts.bounds;
  if (!boxInput && (opts.lb || opts.ub)) {
    boxInput = {
      lb: opts.lb ?? new Array<number>(n).fill(-Infinity),
      ub: opts.ub ?? new Array<number>(n).fill(Infinity),
    };
  }
  const bounds = normalizeBounds('lsqlin', boxInput, n);
  const lb = bounds ? bounds.map(([lo]) => lo) : undefined;
  const ub = bounds ? bounds.map(([, hi]) => hi) : undefined;

  if (opts.A && opts.b && opts.A.length !== opts.b.length) {
    throw new RangeError('lsqlin: A row count must match b length');
  }
  if (opts.Aeq && opts.beq && opts.Aeq.length !== opts.beq.length) {
    throw new RangeError('lsqlin: Aeq row count must match beq length');
  }

  // H = C^T C, c = -C^T d
  const H: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const c = new Array<number>(n).fill(0);
  for (let i = 0; i < m; i++) {
    const row = C[i];
    const di = d[i];
    for (let a = 0; a < n; a++) {
      c[a] -= row[a] * di;
      for (let b = a; b < n; b++) H[a][b] += row[a] * row[b];
    }
  }
  for (let a = 0; a < n; a++) {
    for (let b = 0; b < a; b++) H[a][b] = H[b][a];
  }

  const qp = solveConvexQp({
    H,
    c,
    Aeq: opts.Aeq,
    beq: opts.beq,
    Aineq: opts.A,
    bineq: opts.b,
    lb,
    ub,
    x0: opts.x0,
    tol: opts.tol ?? 1e-10,
    maxIter: opts.maxIter ?? Math.max(200, 10 * n),
  });

  const residual = optMatVec(C, qp.x).map((v, i) => v - d[i]);
  const resnorm = dot(residual, residual);
  const exitflag = qp.converged ? 1 : qp.maxViolation > 1e-5 ? -2 : 0;

  return {
    x: qp.x,
    resnorm,
    residual,
    exitflag,
    lambda: {
      ineq: qp.lambdaIneq,
      eq: qp.lambdaEq,
      lower: qp.lambdaLower,
      upper: qp.lambdaUpper,
    },
    iterations: qp.iterations,
    success: qp.converged,
  };
}

/**
 * Matrix left division `A \ b`, matching MATLAB `mldivide`:
 * - Square non-singular `A` (`m == n`): LU with partial pivoting.
 * - Overdetermined (`m > n`): QR least-squares solution `min ||A x - b||_2`.
 * - Underdetermined (`m < n`) or rank-deficient: minimum-norm least-squares solution.
 * - Accepts a 1-D vector `b` or a 2-D multi-RHS matrix `B` (`m x k`), and both dense
 *   arrays and `DenseMatrix` / `SparseMatrix`.
 *
 * @param AInput - Coefficient matrix (`m x n`).
 * @param BInput - Right-hand side vector (`m`) or matrix (`m x k`).
 * @returns Solution vector (`n`) for vector RHS, or matrix (`n x k`) for matrix RHS.
 */
export function mldivideNumeric(AInput: DenseOrSparseMatrix, BInput: readonly number[]): number[];
export function mldivideNumeric(
  AInput: DenseOrSparseMatrix,
  BInput: DenseOrSparseMatrix
): number[][];
export function mldivideNumeric(AInput: unknown, BInput: unknown): number[] | number[][];
export function mldivideNumeric(AInput: unknown, BInput: unknown): number[] | number[][] {
  const A = toDense2D('mldivide', AInput, 'A');
  const m = A.length;
  const n = A[0].length;

  const solveOne = (rhs: number[]): number[] => {
    if (rhs.length !== m) {
      throw new RangeError(`mldivide: RHS length (${rhs.length}) must match A row count (${m})`);
    }
    if (m === n) {
      try {
        return optSolveLinear(A, rhs, 'mldivide', 1e-13);
      } catch {
        // Rank-deficient square system: fall back to minimum-norm QR least squares.
        return qrLeastSquares(A, rhs).x;
      }
    }
    return qrLeastSquares(A, rhs).x;
  };

  // Detect 2-D RHS (nested array or Matrix instance).
  if (BInput instanceof DenseMatrix || BInput instanceof SparseMatrix) {
    const raw = BInput.toArray();
    if (Array.isArray(raw) && raw.length > 0 && !Array.isArray(raw[0])) {
      return solveOne(assertOptFiniteVector('mldivide', raw, 'b'));
    }
    const B = toDense2D('mldivide', BInput, 'B');
    const k = B[0].length;
    const cols: number[][] = [];
    for (let c = 0; c < k; c++) {
      cols.push(solveOne(B.map((row) => row[c])));
    }
    return Array.from({ length: n }, (_, i) => Array.from({ length: k }, (_, c) => cols[c][i]));
  }

  if (Array.isArray(BInput) && BInput.length > 0 && Array.isArray(BInput[0])) {
    const B = toDense2D('mldivide', BInput, 'B');
    const k = B[0].length;
    const cols: number[][] = [];
    for (let c = 0; c < k; c++) {
      cols.push(solveOne(B.map((row) => row[c])));
    }
    return Array.from({ length: n }, (_, i) => Array.from({ length: k }, (_, c) => cols[c][i]));
  }

  const bVec = assertOptFiniteVector('mldivide', BInput, 'b');
  return solveOne(bVec);
}

/** Options shared by Mathcad-style {@link find} and {@link minerr}. */
export interface SolveBlockOptions {
  /** Inequality constraints `g(x) <= 0`. */
  ineq?: ReadonlyArray<(x: number[]) => number>;
  /** Box constraints `[lo, hi][]` or `{ lb, ub }`. */
  bounds?: BoxBoundsInput;
  /** Residual/constraint tolerance (default: see {@link setSolveBlockTolerances}, `1e-8`). */
  tol?: number;
  /** Maximum iterations (default `200`). */
  maxIter?: number;
}

/** Result of Mathcad-style {@link minerr}. */
export interface MinerrResult {
  /** Best approximate solution vector `x`. */
  x: number[];
  /** Euclidean norm of the residuals and constraint violations `err`. */
  err: number;
  /** Residual vector at `x`. */
  residuals: number[];
  /** Iterations performed. */
  iterations: number;
  /** Whether the residual norm fell below `tol`. */
  converged: boolean;
}

const SOLVE_BLOCK_ALLOWED = new Set(['ineq', 'bounds', 'tol', 'maxIter']);

/**
 * Mathcad `Minerr`: find the best approximate solution minimizing the sum of squared
 * equation residuals `||F(x)||_2^2`, optionally subject to inequality constraints `g(x) <= 0`
 * and box `bounds`. Always returns the best least-squares approximation even when no exact
 * root exists.
 *
 * @param equations - Vector residual `F(x) => number[]` or array of scalar equations `f_i(x) = 0`.
 * @param guess - Initial guess vector.
 * @param opts - Optional inequalities `ineq`, box `bounds`, `tol`, and `maxIter`.
 * @returns A {@link MinerrResult} `{ x, err, residuals, iterations, converged }`.
 */
export function minerr(
  equations: ((x: number[]) => number[]) | ReadonlyArray<(x: number[]) => number>,
  guess: readonly number[],
  opts: SolveBlockOptions = {}
): MinerrResult {
  const start = assertOptFiniteVector('minerr', guess, 'guess');
  assertKnownOptions('minerr', opts, SOLVE_BLOCK_ALLOWED);

  const evalEq: (x: number[]) => number[] = Array.isArray(equations)
    ? (x) => (equations as ReadonlyArray<(v: number[]) => number>).map((fn) => fn(x))
    : (() => {
        assertOptCallable('minerr', equations, 'equations');
        return equations as (x: number[]) => number[];
      })();

  const tol = opts.tol ?? getSolveBlockTolerances().TOL;
  const maxIter = opts.maxIter ?? 200;
  const ineq = opts.ineq ?? [];

  if (ineq.length === 0) {
    const res = leastSquaresNonlinear(evalEq, start, {
      bounds: opts.bounds,
      ftol: tol * tol,
      xtol: tol,
      gtol: tol,
      maxNfev: maxIter * Math.max(5, start.length * 4),
    });
    const r = res.residuals ?? evalEq(res.x);
    const err = norm2(r);
    return {
      x: res.x,
      err,
      residuals: r,
      iterations: res.nit,
      converged: err <= tol,
    };
  }

  // With inequalities: minimize 0.5 ||F(x)||^2 subject to g(x) <= 0 and bounds via SQP (`fmincon`),
  // then apply feasible Gauss-Newton polish so exact roots reach full tolerance.
  const obj = (x: number[]): number => {
    const r = evalEq(x);
    return 0.5 * dot(r, r);
  };
  const res = fmincon(obj, start, {
    ineq,
    bounds: opts.bounds,
    tol: Math.min(1e-12, tol * tol),
    maxIter,
  });
  let x = res.x.slice();
  const boundsNorm = normalizeBounds('minerr', opts.bounds, x.length);
  const isFeasible = (pt: number[]): boolean => {
    if (boundsNorm) {
      for (let i = 0; i < pt.length; i++) {
        if (pt[i] < boundsNorm[i][0] - tol || pt[i] > boundsNorm[i][1] + tol) return false;
      }
    }
    for (const g of ineq) {
      if (g(pt) > tol) return false;
    }
    return true;
  };
  for (let polish = 0; polish < 8; polish++) {
    const rNow = evalEq(x);
    const nNow = norm2(rNow);
    if (nNow <= tol * 0.1) break;
    const J = numericJacobian(evalEq, x);
    const negR = rNow.map((v) => -v);
    const dx = qrLeastSquares(J, negR).x;
    let alpha = 1.0;
    let improved = false;
    for (let bt = 0; bt < 10; bt++) {
      const cand = projectBounds(
        x.map((v, i) => v + alpha * dx[i]),
        boundsNorm
      );
      if (isFeasible(cand) && norm2(evalEq(cand)) < nNow) {
        x = cand;
        improved = true;
        break;
      }
      alpha *= 0.5;
    }
    if (!improved) break;
  }
  const r = evalEq(x);
  const ineqViols = ineq.map((g) => Math.max(0, g(x)));
  const err = norm2([...r, ...ineqViols]);
  return {
    x,
    err,
    residuals: r,
    iterations: res.nit,
    converged: err <= tol,
  };
}

type SolveBlockEquations = ((x: number[]) => number[]) | ReadonlyArray<(x: number[]) => number>;

function isSolveBlockCall(first: unknown, second: unknown): first is SolveBlockEquations {
  if (typeof first === 'function') return true;
  if (Array.isArray(first)) {
    if (first.length > 0 && typeof first[0] === 'function') return true;
    if (first.length === 0 && Array.isArray(second)) return true;
  }
  return false;
}

/**
 * Unified `find` supporting:
 * 1. **SciPy `scipy.constants.find`**: return matching CODATA constant names when called with no
 *    arguments or a string query.
 * 2. **Mathcad `Find`**: solve a system of nonlinear equations `F(x) = 0`, optionally subject to
 *    inequality constraints `g(x) <= 0` and box `bounds` (when the first argument is a function
 *    or array of functions). Throws `NumericError` if no exact feasible solution satisfying
 *    `||F(x)||_2 <= tol` is found.
 * 3. **MATLAB `find`**: return linear indices of nonzero (truthy) elements of a scalar, array,
 *    TypedArray, Matrix, or Tensor, with optional limit `k`, direction `'first' | 'last'`,
 *    and `{ oneBased, order }` options.
 *
 * @param first - Optional constant substring (SciPy), residual function(s) (solve-block), or array/scalar input (MATLAB).
 * @param second - Initial guess vector (solve-block), or optional `k` / options (MATLAB).
 * @param third - Optional {@link SolveBlockOptions} (solve-block), or direction / options (MATLAB).
 * @param fourth - Optional {@link ArrayFindOptions} (MATLAB).
 * @returns Matching constant names (SciPy), solution vector `x` (solve-block), or linear indices (MATLAB).
 */
export function unifiedFind(sub?: string): string[];
export function unifiedFind(
  equations: ((x: number[]) => number[]) | ReadonlyArray<(x: number[]) => number>,
  guess: readonly number[],
  opts?: SolveBlockOptions
): number[];
export function unifiedFind(
  x: ArrayOpsInput,
  k?: number | ArrayFindOptions,
  direction?: ArrayFindDirection | ArrayFindOptions,
  options?: ArrayFindOptions
): number[];
export function unifiedFind(
  first?: unknown,
  second?: unknown,
  third?: unknown,
  fourth?: unknown
): string[] | number[] {
  if (arguments.length === 0 || typeof first === 'string') {
    return findConstant(first as string | undefined);
  }
  if (isSolveBlockCall(first, second)) {
    const opts = (third ?? {}) as SolveBlockOptions;
    const tol = opts.tol ?? getSolveBlockTolerances().CTOL;
    const res = minerr(first, second as readonly number[], opts);
    if (res.err > tol) {
      throw convergenceError(
        'find',
        `find: no solution found within tolerance ${tol} (residual norm = ${res.err})`
      );
    }
    return res.x;
  }
  return arrayFind(first, second, third, fourth);
}
