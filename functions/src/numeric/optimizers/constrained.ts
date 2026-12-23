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
import type { UnitInstance } from '@danielsimonjr/mathts-core';
import {
  createUnitVectorCallbackAdapter,
  normalizeUnitBounds,
  wrapUnit,
  wrapUnitVector,
  type NumericOrUnit,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  extractOptimizerPoint,
  type OptimizerPoint,
  type UnitOptimizerBounds,
  type UnitOptimizerPoint,
} from './inputs.js';
import { bfgs } from './bfgs.js';
import {
  Bounds,
  LinearConstraint,
  NonlinearConstraint,
  scalarConstraints,
} from '../optimize/constraint-objects.js';
import { fmincon } from '../optimize/constrained-solvers.js';
import type { LagrangeMultipliers } from '../optimize/results.js';
import { assertKnownOptions } from '../optimize/validation.js';

/** Options for {@link minimizeConstrained}. */
export interface ConstrainedOptions<X extends NumericOrUnit = number> {
  /** Equality constraints `h(x) = 0`. */
  eq?: ReadonlyArray<(x: X[]) => NumericOrUnit>;
  /** Inequality constraints `g(x) ≤ 0`. */
  ineq?: ReadonlyArray<(x: X[]) => NumericOrUnit>;
  /**
   * `LinearConstraint` and `NonlinearConstraint` objects (`lb ≤ c(x) ≤ ub`) in the numeric
   * values of the coordinates. Their Jacobian and Hessian functions are used by the methods
   * `'sqp'` (the default when this option is set) and `'interior-point'`.
   */
  constraints?:
    LinearConstraint | NonlinearConstraint | ReadonlyArray<LinearConstraint | NonlinearConstraint>;
  /** Box constraints: `[lo, hi]` per coordinate (numbers or compatible Units) or a `Bounds` object. */
  bounds?: UnitOptimizerBounds | Bounds;
  /** Analytic objective gradient `(x) => number[]`. */
  grad?: (x: number[]) => number[];
  /** Analytic objective Hessian `(x) => number[][]`. */
  hess?: (x: number[]) => number[][];
  /**
   * Algorithm: `'augmented-lagrangian'` (default without `constraints`), `'sqp'`, or
   * `'interior-point'`.
   */
  method?: 'augmented-lagrangian' | 'sqp' | 'interior-point';
  /** Feasibility tolerance on the maximum constraint violation (default 1e-8). */
  tol?: number;
  /** Maximum number of outer (multiplier) iterations (default 50). */
  maxOuter?: number;
  /** Initial penalty parameter `μ` (default 10). */
  mu0?: number;
}

/** Result of {@link minimizeConstrained} for plain numeric problems. */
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

/** Result of {@link minimizeConstrained} when coordinates or objective carry physical Units. */
export interface UnitConstrainedResult {
  /** The constrained minimizer estimate, carrying coordinate Units. */
  x: NumericOrUnit[];
  /** Objective value `f(x)`, carrying the objective Unit when returned. */
  fx: NumericOrUnit;
  /** Maximum of `|h_i(x)|` and `max(0, g_j(x))` in each constraint's unit at the returned point. */
  constraintViolation: number;
  /** Number of outer iterations performed. */
  outerIterations: number;
  /** Whether the constraint violation fell below `tol`. */
  converged: boolean;
  /** Convergence classification matching {@link ConstrainedResult.status}. */
  status: 'optimal' | 'infeasible' | 'max-iterations';
  /** Optional Lagrange multipliers (populated by `'sqp'` and `'interior-point'` methods). */
  lagrangeMultipliers?: LagrangeMultipliers;
}

const CONSTRAINED_ALLOWED = new Set([
  'eq',
  'ineq',
  'constraints',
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
 * call (projected onto `bounds` if given). Accepts plain numbers or physical
 * Units (homogeneous or heterogeneous per coordinate, with Unit bounds,
 * objective, and constraints).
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
  opts?: ConstrainedOptions<number>
): ConstrainedResult;
export function minimizeConstrained(
  f: (x: UnitInstance[]) => NumericOrUnit,
  initial: readonly UnitInstance[],
  opts?: ConstrainedOptions<UnitInstance>
): UnitConstrainedResult;
export function minimizeConstrained(
  f: (x: NumericOrUnit[]) => NumericOrUnit,
  initial: readonly NumericOrUnit[] | ReadonlyArray<readonly NumericOrUnit[]>,
  opts?: ConstrainedOptions<NumericOrUnit>
): UnitConstrainedResult;
export function minimizeConstrained(
  f: (x: number[]) => UnitInstance,
  initial: OptimizerPoint,
  opts?: ConstrainedOptions<number>
): UnitConstrainedResult;
export function minimizeConstrained(
  f: (x: NumericOrUnit[]) => NumericOrUnit,
  initial: UnitOptimizerPoint,
  opts?: ConstrainedOptions<NumericOrUnit>
): ConstrainedResult | UnitConstrainedResult;
export function minimizeConstrained(
  f: (x: never) => unknown,
  initial: UnitOptimizerPoint,
  opts: ConstrainedOptions<never> = {}
): ConstrainedResult | UnitConstrainedResult {
  assertKnownOptions('minimizeConstrained', opts, CONSTRAINED_ALLOWED);
  const {
    values: x0,
    units: xUnits,
    hasUnits,
  } = extractOptimizerPoint('minimizeConstrained', initial);
  const fAdapter = createUnitVectorCallbackAdapter('minimizeConstrained', f, xUnits, 'objective');
  const eq = (opts.eq ?? []).map(
    (h, i) =>
      createUnitVectorCallbackAdapter(
        'minimizeConstrained',
        h as (x: never) => unknown,
        xUnits,
        `eq[${i}]`
      ).call
  );
  const ineq = (opts.ineq ?? []).map(
    (g, j) =>
      createUnitVectorCallbackAdapter(
        'minimizeConstrained',
        g as (x: never) => unknown,
        xUnits,
        `ineq[${j}]`
      ).call
  );
  const tol = opts.tol ?? 1e-8;
  const maxOuter = opts.maxOuter ?? 50;
  const mu0 = opts.mu0 ?? 10;
  const bounds =
    opts.bounds === undefined
      ? undefined
      : normalizeUnitBounds(
          'minimizeConstrained',
          opts.bounds instanceof Bounds ? opts.bounds.toPairs(x0.length) : opts.bounds,
          xUnits
        );
  const objects = opts.constraints === undefined ? [] : [opts.constraints].flat(1);
  for (const c of objects) {
    if (!(c instanceof LinearConstraint) && !(c instanceof NonlinearConstraint)) {
      throw new TypeError(
        'minimizeConstrained: constraints must be LinearConstraint or NonlinearConstraint objects'
      );
    }
  }
  const method = opts.method ?? (objects.length > 0 ? 'sqp' : 'augmented-lagrangian');

  if (method !== 'augmented-lagrangian' && method !== 'sqp' && method !== 'interior-point') {
    throw new TypeError(`minimizeConstrained: unknown method "${String(method)}"`);
  }

  const packResult = (
    solX: number[],
    solFx: number,
    constraintViolation: number,
    outerIterations: number,
    converged: boolean,
    status: ConstrainedResult['status'],
    lagrangeMultipliers?: LagrangeMultipliers
  ): ConstrainedResult | UnitConstrainedResult => {
    const extra = lagrangeMultipliers ? { lagrangeMultipliers } : {};
    const yUnit = fAdapter.getYUnit() ?? null;
    if (!hasUnits && yUnit === null) {
      return {
        x: solX,
        fx: solFx,
        constraintViolation,
        outerIterations,
        converged,
        status,
        ...extra,
      };
    }
    return {
      x: hasUnits ? wrapUnitVector(solX, xUnits) : solX,
      fx: wrapUnit(solFx, yUnit),
      constraintViolation,
      outerIterations,
      converged,
      status,
      ...extra,
    };
  };

  if (method === 'sqp' || method === 'interior-point') {
    const res = fmincon(fAdapter.call, x0, {
      eq,
      ineq,
      constraints: objects,
      bounds,
      grad: opts.grad,
      hess: opts.hess,
      algorithm: method,
      tol,
      maxIter: Math.max(maxOuter * 4, 200),
    });
    const viol = res.maxcv ?? 0;
    const conv = res.success && viol <= tol;
    return packResult(
      res.x,
      res.fun,
      viol,
      res.nit,
      conv,
      conv ? 'optimal' : viol > tol ? 'infeasible' : 'max-iterations',
      res.lagrangeMultipliers
    );
  }

  for (const part of objects.flatMap((c) => scalarConstraints(c, x0))) {
    if (part.type === 'eq') eq.push(part.fun);
    else ineq.push((x) => -part.fun(x));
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
    const r = bfgs(fAdapter.call, x0, innerOpts);
    return packResult(r.x, r.fval, 0, 0, r.converged, r.converged ? 'optimal' : 'max-iterations');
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
    const fy = fAdapter.call(y);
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
      let val = fAdapter.call(y);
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

  return packResult(x, fAdapter.call(x), violation, outer, converged, status);
}
