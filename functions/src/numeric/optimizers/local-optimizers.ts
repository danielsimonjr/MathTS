/**
 * Named optimizers (Wave D / remaining). Derivative-free simplex (`nelderMead`;
 * `minimize` is the absolute-step wrapper), gradient descent, and Levenberg–Marquardt
 * nonlinear least squares. LM solves the damped normal equations with the pivoted
 * elimination that `linsolve` uses (`numeric/matrix-numerics/solve-pivoted.ts`).
 */
import { hypotList } from '@danielsimonjr/mathts-core/factory-substrate';
import { pairwiseDot } from '@danielsimonjr/mathts-core';
import { solvePivoted } from '../matrix-numerics/solve-pivoted.js';
import { centralDifferenceGradient, numericJacobian } from '../root-finding/numeric-jacobian.js';
import { leastSquaresNonlinear, type RobustLoss } from '../optimize/least-squares.js';
import { OptimizeResult } from '../optimize/results.js';
import { assertKnownOptions, type BoxBoundsInput } from '../optimize/validation.js';

import { vectorCoordinates, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';

export { OptimizeResult };

/**
 * Options for {@link nelderMead}. Defaults use a relative simplex step and relative
 * convergence test (SciPy-style); set `stepRule` / `tolRule` to `'absolute'` for the
 * contract used by {@link minimize}.
 */
export interface NelderMeadOptions {
  maxIter?: number;
  tol?: number;
  step?: number;
  /** `'relative'` (default): perturb each coordinate by `step * x_j` (or `step` at zero). */
  stepRule?: 'relative' | 'absolute';
  /**
   * Convergence needs both the function values and the vertex positions to settle.
   * `'relative'` (default): `|f_worst−f_best| ≤ tol·(|f_best|+tol)` and the largest
   * vertex distance from the best vertex `≤ tol·(max_j |x_best_j| + tol)`.
   * `'absolute'`: max spread of the function values `< tol` and max spread of the
   * vertex coordinates `< tol`.
   */
  tolRule?: 'relative' | 'absolute';
}

const NELDER_MEAD_ALLOWED = new Set(['maxIter', 'tol', 'step', 'stepRule', 'tolRule']);
const GRADIENT_DESCENT_ALLOWED = new Set(['grad', 'rate', 'maxIter', 'tol']);
const LM_ALLOWED = new Set(['maxIter', 'tol', 'jacobian', 'jac', 'bounds', 'loss', 'fScale']);

/**
 * Nelder–Mead downhill-simplex minimization of `f: ℝⁿ → ℝ` from `x0`. Derivative-free.
 * Matches `scipy.optimize.minimize(method='Nelder-Mead')` to the requested tolerance.
 *
 * @example
 * nelderMead((x) => (x[0] - 1) ** 2, [2]) // => { x: ~[1], … }; relative step 0.05 by default
 */
export function nelderMead(
  f: (x: number[]) => number,
  initial: readonly number[] | VectorMatrix,
  opts: NelderMeadOptions = {}
): OptimizeResult {
  assertKnownOptions('nelderMead', opts, NELDER_MEAD_ALLOWED);
  const x0 = 'toArray' in initial ? vectorCoordinates('nelderMead', initial) : initial;
  const {
    maxIter = 2000,
    tol = 1e-8,
    step = 0.05,
    stepRule = 'relative',
    tolRule = 'relative',
  } = opts;
  const n = x0.length;
  // initial simplex
  let simplex: number[][] = [Array.from(x0)];
  for (let i = 0; i < n; i++) {
    const p = Array.from(x0);
    if (stepRule === 'absolute') {
      p[i] += step;
    } else {
      p[i] += p[i] !== 0 ? step * p[i] : step;
    }
    simplex.push(p);
  }
  let fv = simplex.map(f);
  let iter = 0;
  const centroid = (pts: number[][]): number[] => {
    const c = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c[j] += pts[i][j] / n;
    return c;
  };
  const add = (a: number[], b: number[], s: number): number[] => a.map((v, i) => v + s * b[i]);
  const sub = (a: number[], b: number[]): number[] => a.map((v, i) => v - b[i]);

  for (; iter < maxIter; iter++) {
    // sort by value
    const order = fv.map((_, i) => i).sort((i, j) => fv[i] - fv[j]);
    simplex = order.map((i) => simplex[i]);
    fv = order.map((i) => fv[i]);
    // Spread of the vertices in x around the best vertex, as in
    // scipy.optimize._minimize_neldermead (xatol). Function values alone are not
    // enough: in 1-D the two vertices can straddle the minimum at equal distance,
    // so f is equal while the vertices are still far apart.
    const best = simplex[0];
    const xSpread = Math.max(
      ...simplex.flatMap((vertex) => vertex.map((v, j) => Math.abs(v - best[j])))
    );
    const xScale = Math.max(...best.map(Math.abs));
    if (tolRule === 'absolute') {
      let maxDiff = 0;
      for (let i = 1; i <= n; i++) maxDiff = Math.max(maxDiff, Math.abs(fv[i] - fv[0]));
      if (maxDiff < tol && xSpread < tol) break;
    } else if (
      Math.abs(fv[n] - fv[0]) <= tol * (Math.abs(fv[0]) + tol) &&
      xSpread <= tol * (xScale + tol)
    ) {
      break;
    }
    const c = centroid(simplex.slice(0, n));
    const xr = add(c, sub(c, simplex[n]), 1);
    const fr = f(xr);
    if (fr < fv[0]) {
      const xe = add(c, sub(c, simplex[n]), 2);
      const fe = f(xe);
      if (fe < fr) {
        simplex[n] = xe;
        fv[n] = fe;
      } else {
        simplex[n] = xr;
        fv[n] = fr;
      }
    } else if (fr < fv[n - 1]) {
      simplex[n] = xr;
      fv[n] = fr;
    } else {
      const xc = add(c, sub(simplex[n], c), 0.5);
      const fc = f(xc);
      if (fc < fv[n]) {
        simplex[n] = xc;
        fv[n] = fc;
      } else {
        for (let i = 1; i <= n; i++) {
          simplex[i] = add(simplex[0], sub(simplex[i], simplex[0]), 0.5);
          fv[i] = f(simplex[i]);
        }
      }
    }
  }
  const best = fv.map((_, i) => i).sort((i, j) => fv[i] - fv[j])[0];
  const success = iter < maxIter;
  const fun = fv[best];
  return {
    x: simplex[best],
    fun,
    fx: fun,
    success,
    converged: success,
    status: success ? 0 : 1,
    message: success ? 'Optimization terminated successfully.' : 'Maximum iterations reached.',
    nit: iter,
    iterations: iter,
    nfev: n + 1 + iter,
    method: 'Nelder-Mead',
  };
}

/**
 * Gradient-descent minimization with optional backtracking line search. `grad` may
 * be supplied; otherwise a central-difference gradient with constant step `1e-6`
 * is used ({@link centralDifferenceGradient}). That step is not the
 * `max(1, |x_i|) · cbrt(eps)` step `bfgs` uses.
 */
export function gradientDescent(
  f: (x: number[]) => number,
  initial: readonly number[] | VectorMatrix,
  opts: { grad?: (x: number[]) => number[]; rate?: number; maxIter?: number; tol?: number } = {}
): OptimizeResult {
  assertKnownOptions('gradientDescent', opts, GRADIENT_DESCENT_ALLOWED);
  const x0 = 'toArray' in initial ? vectorCoordinates('gradientDescent', initial) : initial;
  const { rate = 0.1, maxIter = 10000, tol = 1e-8 } = opts;
  const grad =
    opts.grad ?? ((x: number[]): number[] => centralDifferenceGradient(f, x, () => 1e-6));
  let x = Array.from(x0);
  let iter = 0;
  for (; iter < maxIter; iter++) {
    const g = grad(x);
    const gnorm = hypotList(g);
    if (gnorm <= tol) break;
    // backtracking line search
    let t = rate;
    const fx = f(x);
    while (t > 1e-15 && f(x.map((v, i) => v - t * g[i])) > fx - 0.5 * t * gnorm * gnorm) t *= 0.5;
    x = x.map((v, i) => v - t * g[i]);
  }
  const success = iter < maxIter;
  const fun = f(x);
  return {
    x,
    fun,
    fx: fun,
    success,
    converged: success,
    status: success ? 0 : 1,
    message: success ? 'Optimization terminated successfully.' : 'Maximum iterations reached.',
    nit: iter,
    iterations: iter,
    nfev: iter + 1,
    method: 'gradient-descent',
  };
}

/**
 * Result of `levenbergMarquardt`: the solution `x`, the residual norm, the iteration
 * count, and a convergence flag.
 */
export interface LMResult {
  x: number[];
  residualNorm: number;
  iterations: number;
  converged: boolean;
}

/** Options for {@link levenbergMarquardt}. */
export interface LMOptions {
  maxIter?: number;
  tol?: number;
  /**
   * Analytic Jacobian `J` with `J[i][j] = ∂r_i/∂x_j`. When omitted, a forward
   * difference via {@link numericJacobian} is used (`h = 1e-7`).
   */
  jacobian?: (x: number[]) => number[][];
  /** Alias for `jacobian`. */
  jac?: (x: number[]) => number[][];
  /** Optional box constraints `[lo, hi][]` or `{ lb, ub }` (dispatches to TRF). */
  bounds?: BoxBoundsInput;
  /** Robust loss function (`'linear'` default, `'soft_l1'`, `'huber'`, `'cauchy'`, `'arctan'`). */
  loss?: RobustLoss;
  /** Soft margin scale for robust loss (default `1.0`). */
  fScale?: number;
}

/**
 * Levenberg–Marquardt nonlinear least squares: minimize ½‖r(x)‖² for a vector
 * residual `r`. Uses `opts.jacobian` when provided, otherwise a forward-difference
 * {@link numericJacobian} (`h = 1e-7`). Damped normal equations `(JᵀJ + λI)δ = Jᵀr`
 * solved by pivoted Gaussian elimination. When `bounds` or a robust `loss` is supplied,
 * delegates to trust-region reflective least squares ({@link leastSquaresNonlinear}).
 * Mirrors `scipy.optimize.least_squares(method='lm')`.
 */
export function levenbergMarquardt(
  residual: (x: number[]) => number[],
  initial: readonly number[] | VectorMatrix,
  opts: LMOptions = {}
): LMResult {
  assertKnownOptions('levenbergMarquardt', opts, LM_ALLOWED);
  const x0 = 'toArray' in initial ? vectorCoordinates('levenbergMarquardt', initial) : initial;
  const { maxIter = 200, tol = 1e-10, bounds, loss, fScale } = opts;
  const jacobian = opts.jacobian ?? opts.jac;

  if (bounds !== undefined || (loss !== undefined && loss !== 'linear')) {
    const res = leastSquaresNonlinear(residual, x0, {
      bounds,
      loss: loss ?? 'linear',
      fScale: fScale ?? 1.0,
      jac: jacobian,
      method: 'trf',
      ftol: tol,
      xtol: tol,
      gtol: tol,
      maxNfev: maxIter * Math.max(5, x0.length * 3),
    });
    const rFinal = res.residuals ?? residual(res.x);
    return {
      x: res.x,
      residualNorm: Math.sqrt(pairwiseDot(rFinal, rFinal)),
      iterations: res.nit,
      converged: res.success,
    };
  }

  const n = x0.length;
  let x = Array.from(x0);
  let lambda = 1e-3;
  let r = residual(x);
  let cost = pairwiseDot(r, r);
  let iter = 0;
  for (; iter < maxIter; iter++) {
    if (cost === 0 && r.every((value) => value === 0)) break;
    const J = jacobian
      ? (() => {
          const Jx = jacobian(x);
          if (Jx.length !== r.length) {
            throw new TypeError(
              `levenbergMarquardt: jacobian returned ${Jx.length} rows, expected ${r.length}`
            );
          }
          for (let i = 0; i < Jx.length; i++) {
            if (Jx[i].length < n) {
              throw new TypeError(
                `levenbergMarquardt: jacobian row ${i} has length ${Jx[i].length}, expected ${n}`
              );
            }
          }
          return Jx;
        })()
      : numericJacobian(residual, x, { h: 1e-7, scheme: 'forward' });
    const m = r.length;
    // JᵀJ and Jᵀr
    const JtJ: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const Jtr = new Array<number>(n).fill(0);
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        let s = 0;
        for (let i = 0; i < m; i++) s += J[i][a] * J[i][b];
        JtJ[a][b] = s;
      }
      let sr = 0;
      for (let i = 0; i < m; i++) sr += J[i][a] * r[i];
      Jtr[a] = sr;
    }
    // damped solve (JᵀJ + λ diag(JᵀJ)) δ = −Jᵀr
    const A = JtJ.map((row, a) => row.map((v, b) => v + (a === b ? lambda * JtJ[a][a] : 0)));
    let delta: number[];
    try {
      delta = solvePivoted(
        A,
        Jtr.map((v) => -v),
        0,
        'levenbergMarquardt'
      );
    } catch (e) {
      // A singular damped normal-equations matrix is the one expected failure —
      // bumping λ adds to the diagonal and restores invertibility. Any OTHER error
      // must not be silently retried as "bump λ"; re-throw it so a real bug surfaces
      // instead of being reported as converged:false. (A is always square/numeric, so
      // in practice only the singular case reaches here — matches solvePivoted's exact-zero pivot test.)
      if (e instanceof Error && /determinant is zero|singular|zero pivot/i.test(e.message)) {
        lambda *= 10;
        continue;
      }
      throw e;
    }
    const xNew = x.map((v, i) => v + delta[i]);
    const rNew = residual(xNew);
    const costNew = pairwiseDot(rNew, rNew);
    if (costNew < cost) {
      x = xNew;
      r = rNew;
      if (Math.abs(cost - costNew) <= tol * cost) {
        cost = costNew;
        break;
      }
      cost = costNew;
      lambda = Math.max(lambda / 3, 1e-12);
    } else {
      lambda *= 3;
    }
  }
  return { x, residualNorm: Math.sqrt(cost), iterations: iter, converged: iter < maxIter };
}
