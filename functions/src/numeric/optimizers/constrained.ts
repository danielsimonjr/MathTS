/**
 * Constrained minimization by the augmented Lagrangian method
 * (Powell–Hestenes–Rockafellar).
 *
 * Equality constraints `h_i(x) = 0` and inequality constraints `g_j(x) ≤ 0`
 * are handled by an augmented Lagrangian
 *
 *   L(x) = f + Σ_i [λ_i h_i + (μ/2) h_i²]
 *            + Σ_j (1/(2μ)) [max(0, λ_j + μ g_j)² − λ_j²]
 *
 * minimized in `x` by the projected BFGS of `./bfgs.js` (bounds are passed
 * through as its projection). Multipliers are updated after each inner solve,
 * `λ_i ← λ_i + μ h_i` and `λ_j ← max(0, λ_j + μ g_j)`, and the penalty `μ` is
 * multiplied by 10 whenever the constraint violation has not dropped by a
 * factor of 4.
 *
 * @packageDocumentation
 */
import {
  optimizerBounds,
  optimizerPoint,
  type OptimizerBounds,
  type OptimizerPoint,
} from './inputs.js';
import { bfgs } from './bfgs.js';
import { fmincon } from '../optimize/constrained-solvers.js';
import type { LagrangeMultipliers } from '../optimize/results.js';
import { assertKnownOptions } from '../optimize/validation.js';

/** Options for {@link minimizeConstrained}. */
export interface ConstrainedOptions {
  /** Equality constraints `h(x) = 0`. */
  eq?: ReadonlyArray<(x: number[]) => number>;
  /** Inequality constraints `g(x) ≤ 0`. */
  ineq?: ReadonlyArray<(x: number[]) => number>;
  /** Box constraints `[lo, hi]` per coordinate. */
  bounds?: OptimizerBounds;
  /** Analytic objective gradient `(x) => number[]`. */
  grad?: (x: number[]) => number[];
  /** Analytic objective Hessian `(x) => number[][]`. */
  hess?: (x: number[]) => number[][];
  /** Algorithm: `'augmented-lagrangian'` (default), `'sqp'`, or `'interior-point'`. */
  method?: 'augmented-lagrangian' | 'sqp' | 'interior-point';
  /** Feasibility tolerance on the maximum constraint violation (default 1e-8). */
  tol?: number;
  /** Maximum number of outer (multiplier) iterations (default 50). */
  maxOuter?: number;
  /** Initial penalty parameter `μ` (default 10). */
  mu0?: number;
}

/** Result of {@link minimizeConstrained}. */
export interface ConstrainedResult {
  /** The constrained minimizer estimate. */
  x: number[];
  /** Objective value `f(x)` (not the augmented Lagrangian). */
  fx: number;
  /** Maximum of `|h_i(x)|` and `max(0, g_j(x))` at the returned point. */
  constraintViolation: number;
  /** Number of outer iterations performed. */
  outerIterations: number;
  /** Whether the constraint violation fell below `tol`. */
  converged: boolean;
  /**
   * `'optimal'` when the constraints are satisfied at the returned point, `'infeasible'` when
   * the constraint violation stayed above `tol` and stopped decreasing while the penalty grew
   * (no feasible point was found), and `'max-iterations'` when the outer loop ran out before
   * either happened.
   */
  status: 'optimal' | 'infeasible' | 'max-iterations';
  /** Optional Lagrange multipliers (populated by `'sqp'` and `'interior-point'` methods). */
  lagrangeMultipliers?: LagrangeMultipliers;
}

const CONSTRAINED_ALLOWED = new Set([
  'eq',
  'ineq',
  'bounds',
  'grad',
  'hess',
  'method',
  'tol',
  'maxOuter',
  'mu0',
]);

const INNER_TOL = 1e-10;
const INNER_MAX_ITER = 500;

/**
 * Minimize `f` from `x0` subject to the constraints in `opts`.
 *
 * With no equality or inequality constraints this is a single {@link bfgs}
 * call (projected onto `bounds` if given).
 *
 * @example
 * // min x² + y²  s.t.  x + y = 1  →  x ≈ [0.5, 0.5], fx ≈ 0.5
 * minimizeConstrained((v) => v[0] ** 2 + v[1] ** 2, [0, 0], {
 *   eq: [(v) => v[0] + v[1] - 1],
 * });
 */
export function minimizeConstrained(
  f: (x: number[]) => number,
  initial: OptimizerPoint,
  opts: ConstrainedOptions = {}
): ConstrainedResult {
  assertKnownOptions('minimizeConstrained', opts, CONSTRAINED_ALLOWED);
  const x0 = optimizerPoint('minimizeConstrained', initial);
  const eq = opts.eq ?? [];
  const ineq = opts.ineq ?? [];
  const tol = opts.tol ?? 1e-8;
  const maxOuter = opts.maxOuter ?? 50;
  const mu0 = opts.mu0 ?? 10;
  const bounds = opts.bounds === undefined ? undefined : optimizerBounds(opts.bounds);
  const method = opts.method ?? 'augmented-lagrangian';

  if (method !== 'augmented-lagrangian' && method !== 'sqp' && method !== 'interior-point') {
    throw new TypeError(`minimizeConstrained: unknown method "${String(method)}"`);
  }

  if (method === 'sqp' || method === 'interior-point') {
    const res = fmincon(f, x0, {
      eq,
      ineq,
      bounds,
      grad: opts.grad,
      hess: opts.hess,
      algorithm: method,
      tol,
      maxIter: Math.max(maxOuter * 4, 200),
    });
    const viol = res.maxcv ?? 0;
    const conv = res.success && viol <= tol;
    return {
      x: res.x,
      fx: res.fun,
      constraintViolation: viol,
      outerIterations: res.nit,
      converged: conv,
      status: conv ? 'optimal' : viol > tol ? 'infeasible' : 'max-iterations',
      ...(res.lagrangeMultipliers ? { lagrangeMultipliers: res.lagrangeMultipliers } : {}),
    };
  }

  const innerOpts = {
    tol: INNER_TOL,
    maxIter: INNER_MAX_ITER,
    ...(opts.grad && eq.length === 0 && ineq.length === 0 ? { grad: opts.grad } : {}),
    ...(bounds ? { bounds } : {}),
  };

  const violationAt = (x: number[]): number => {
    let v = 0;
    for (const h of eq) v = Math.max(v, Math.abs(h(x)));
    for (const g of ineq) v = Math.max(v, Math.max(0, g(x)));
    return v;
  };

  if (eq.length === 0 && ineq.length === 0) {
    const r = bfgs(f, x0, innerOpts);
    return {
      x: r.x,
      fx: r.fval,
      constraintViolation: 0,
      outerIterations: 0,
      converged: r.converged,
      status: r.converged ? 'optimal' : 'max-iterations',
    };
  }

  const lambdaEq = eq.map(() => 0);
  const lambdaIneq = ineq.map(() => 0);
  let mu = mu0;
  let x = x0;
  let prevViolation = Number.POSITIVE_INFINITY;
  let outer = 0;
  let violation = violationAt(x);
  // Best finite point seen, ranked by constraint violation and then by objective, so an
  // infeasible or diverging solve never returns NaN (#1599).
  let bestX: number[] | null = null;
  let bestV = Number.POSITIVE_INFINITY;
  let bestF = Number.POSITIVE_INFINITY;
  const consider = (y: number[], v: number): void => {
    if (!y.every(Number.isFinite) || !Number.isFinite(v)) return;
    const fy = f(y);
    if (v < bestV - 1e-15 || (Math.abs(v - bestV) <= 1e-15 && fy < bestF)) {
      bestX = y.slice();
      bestV = v;
      bestF = fy;
    }
  };
  consider(x0, violation);
  let stalled = 0;

  while (outer < maxOuter) {
    const muNow = mu;
    const lEq = lambdaEq.slice();
    const lIneq = lambdaIneq.slice();
    const augmented = (y: number[]): number => {
      let val = f(y);
      eq.forEach((h, i) => {
        const hv = h(y);
        val += lEq[i] * hv + (muNow / 2) * hv * hv;
      });
      ineq.forEach((g, j) => {
        const t = Math.max(0, lIneq[j] + muNow * g(y));
        val += (t * t - lIneq[j] * lIneq[j]) / (2 * muNow);
      });
      return Number.isFinite(val) ? val : Number.POSITIVE_INFINITY;
    };

    x = bfgs(augmented, x, innerOpts).x;
    outer++;

    eq.forEach((h, i) => {
      lambdaEq[i] += mu * h(x);
    });
    ineq.forEach((g, j) => {
      lambdaIneq[j] = Math.max(0, lambdaIneq[j] + mu * g(x));
    });

    violation = violationAt(x);
    consider(x, violation);
    if (violation <= tol && x.every(Number.isFinite)) break;
    if (violation > 0.25 * prevViolation) mu *= 10;
    // Count outer iterations whose violation did not improve by at least 1%.
    // A non-finite point (the penalty diverged) counts as no improvement.
    if (!Number.isFinite(violation) || violation > 0.99 * prevViolation) stalled++;
    else stalled = 0;
    prevViolation = Math.min(prevViolation, violation);
  }

  let converged = violation <= tol && x.every(Number.isFinite);
  if (
    bestX !== null &&
    !converged &&
    (bestV <= tol || !x.every(Number.isFinite) || bestV < violation)
  ) {
    x = bestX;
    violation = bestV;
    converged = bestV <= tol;
  }
  const status: ConstrainedResult['status'] = converged
    ? 'optimal'
    : outer >= maxOuter && stalled >= 3
      ? 'infeasible'
      : 'max-iterations';

  return {
    x,
    fx: f(x),
    constraintViolation: violation,
    outerIterations: outer,
    converged,
    status,
  };
}
