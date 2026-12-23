/**
 * Constraint objects of `scipy.optimize`: {@link Bounds}, {@link LinearConstraint} and
 * {@link NonlinearConstraint}. The constrained minimizers of this folder accept them in
 * `bounds` and `constraints`, and `milp` accepts the first two.
 *
 * @packageDocumentation
 */

import {
  CBRT_EPS,
  SQRT_EPS,
  assertKnownOptions,
  assertOptCallable,
  toNumberArray,
} from './validation.js';
import type { SciPyConstraint } from './results.js';

type LimitInput = number | readonly number[];

function readLimits(fn: string, input: unknown, label: string): number[] | number {
  if (typeof input === 'number') {
    if (Number.isNaN(input)) throw new RangeError(`${fn}: ${label} must not be NaN`);
    return input;
  }
  const v = toNumberArray(fn, input, label);
  if (v.some(Number.isNaN)) throw new RangeError(`${fn}: ${label} must not hold NaN`);
  return v;
}

function limitPair(
  fn: string,
  lb: unknown,
  ub: unknown
): { lb: number | number[]; ub: number | number[] } {
  const lo = readLimits(fn, lb, 'lb');
  const hi = readLimits(fn, ub, 'ub');
  if (typeof lo !== 'number' && typeof hi !== 'number' && lo.length !== hi.length) {
    throw new RangeError(`${fn}: lb and ub must have the same length`);
  }
  const n = typeof lo !== 'number' ? lo.length : typeof hi !== 'number' ? hi.length : 1;
  for (let i = 0; i < n; i++) {
    const l = typeof lo === 'number' ? lo : lo[i];
    const h = typeof hi === 'number' ? hi : hi[i];
    if (l > h)
      throw new RangeError(`${fn}: lower limit ${l} exceeds upper limit ${h} at index ${i}`);
  }
  return { lb: lo, ub: hi };
}

/** Expand a scalar limit to `n` entries, or check the length of a vector limit. */
export function expandLimits(fn: string, v: number | readonly number[], n: number): number[] {
  if (typeof v === 'number') return new Array<number>(n).fill(v);
  if (v.length === 1 && n !== 1) return new Array<number>(n).fill(v[0]);
  if (v.length !== n) throw new RangeError(`${fn}: expected ${n} limits, got ${v.length}`);
  return v.slice();
}

/**
 * Variable bounds `lb ≤ x ≤ ub`, as `scipy.optimize.Bounds`. A number applies to every
 * variable; use `±Infinity` for an open side.
 *
 * @example
 * minimizeResult((x) => (x[0] - 2) ** 2, [0], { bounds: new Bounds([0], [1]) }).x; // [1]
 */
export class Bounds {
  /** Lower bounds. */
  readonly lb: number | number[];
  /** Upper bounds. */
  readonly ub: number | number[];
  /**
   * Whether iterates must stay inside the bounds. Every bounded solver of this package
   * projects its iterates, so this flag never changes a result.
   */
  readonly keepFeasible: boolean;

  /**
   * Create bounds.
   *
   * @param lb - Lower bounds (default `-Infinity`).
   * @param ub - Upper bounds (default `Infinity`).
   * @param keepFeasible - See {@link Bounds.keepFeasible}.
   */
  constructor(lb: LimitInput = -Infinity, ub: LimitInput = Infinity, keepFeasible = false) {
    const lim = limitPair('Bounds', lb, ub);
    this.lb = lim.lb;
    this.ub = lim.ub;
    this.keepFeasible = keepFeasible;
  }

  /** The bounds as `[lower, upper]` pairs for `n` variables. */
  toPairs(n: number): [number, number][] {
    const lo = expandLimits('Bounds', this.lb, n);
    const hi = expandLimits('Bounds', this.ub, n);
    return lo.map((l, i) => [l, hi[i]]);
  }

  /**
   * Distances `x - lb` and `ub - x` (SciPy `Bounds.residual`); a negative entry is a violation.
   *
   * @param x - Point to test.
   */
  residual(x: readonly number[]): { lower: number[]; upper: number[] } {
    const pairs = this.toPairs(x.length);
    return {
      lower: x.map((v, i) => v - pairs[i][0]),
      upper: x.map((v, i) => pairs[i][1] - v),
    };
  }
}

/**
 * Linear constraint `lb ≤ A x ≤ ub`, as `scipy.optimize.LinearConstraint`.
 *
 * @example
 * new LinearConstraint([[1, 1]], 2, 2); // x + y = 2
 */
export class LinearConstraint {
  /** Constraint rows. */
  readonly A: number[][];
  /** Lower limits, one per row. */
  readonly lb: number[];
  /** Upper limits, one per row. */
  readonly ub: number[];

  /**
   * Create a linear constraint.
   *
   * @param A - Matrix, or one row as a flat array.
   * @param lb - Lower limits (default `-Infinity`).
   * @param ub - Upper limits (default `Infinity`).
   */
  constructor(
    A: readonly (readonly number[])[] | readonly number[],
    lb: LimitInput = -Infinity,
    ub: LimitInput = Infinity
  ) {
    if (!Array.isArray(A) || A.length === 0) {
      throw new TypeError('LinearConstraint: A must be a non-empty matrix');
    }
    const rows: unknown[] = Array.isArray(A[0]) ? A : [A];
    this.A = rows.map((row, i) => {
      const r = toNumberArray('LinearConstraint', row, `A[${i}]`);
      if (!r.every(Number.isFinite)) {
        throw new RangeError(`LinearConstraint: A[${i}] must hold finite numbers`);
      }
      return r;
    });
    if (this.A.some((r) => r.length !== this.A[0].length)) {
      throw new RangeError('LinearConstraint: the rows of A must have equal length');
    }
    const lim = limitPair('LinearConstraint', lb, ub);
    this.lb = expandLimits('LinearConstraint', lim.lb, this.A.length);
    this.ub = expandLimits('LinearConstraint', lim.ub, this.A.length);
  }

  /** Distances `A x - lb` and `ub - A x`; a negative entry is a violation. */
  residual(x: readonly number[]): { lower: number[]; upper: number[] } {
    const Ax = this.A.map((row) => row.reduce((s, a, j) => s + a * x[j], 0));
    return { lower: Ax.map((v, i) => v - this.lb[i]), upper: Ax.map((v, i) => this.ub[i] - v) };
  }
}

/** Derivative settings of {@link NonlinearConstraint}. */
export interface NonlinearConstraintOptions {
  /**
   * Jacobian: a function returning one row per constraint value (or the gradient of a scalar
   * constraint), or the finite-difference scheme `'2-point'` or `'3-point'` (default).
   */
  jac?: ((x: number[]) => number[] | number[][]) | '2-point' | '3-point';
  /** Hessian of `v · fun(x)` for multipliers `v`; used by solvers that take a Hessian. */
  hess?: (x: number[], v: number[]) => number[][];
  /** Relative finite-difference step (default `eps^(1/2)` or `eps^(1/3)` by scheme). */
  finiteDiffRelStep?: number;
}

const NONLINEAR_ALLOWED = new Set(['jac', 'hess', 'finiteDiffRelStep']);

/**
 * Nonlinear constraint `lb ≤ fun(x) ≤ ub`, as `scipy.optimize.NonlinearConstraint`. An entry
 * with equal limits is an equality.
 *
 * @example
 * // 1 ≤ x² + y² ≤ 4
 * new NonlinearConstraint((x) => x[0] ** 2 + x[1] ** 2, 1, 4, { jac: (x) => [2 * x[0], 2 * x[1]] });
 */
export class NonlinearConstraint {
  /** Constraint function, one value or a vector of values. */
  readonly fun: (x: number[]) => number | number[];
  /** Lower limits. */
  readonly lb: number | number[];
  /** Upper limits. */
  readonly ub: number | number[];
  /** Derivative settings. */
  readonly options: Readonly<NonlinearConstraintOptions>;

  /**
   * Create a nonlinear constraint.
   *
   * @param fun - Constraint function.
   * @param lb - Lower limits.
   * @param ub - Upper limits.
   * @param options - Jacobian, Hessian and finite-difference settings.
   */
  constructor(
    fun: (x: number[]) => number | number[],
    lb: LimitInput,
    ub: LimitInput,
    options: NonlinearConstraintOptions = {}
  ) {
    const fn = 'NonlinearConstraint';
    assertOptCallable(fn, fun, 'fun');
    assertKnownOptions(fn, options, NONLINEAR_ALLOWED);
    const { jac, hess, finiteDiffRelStep: step } = options;
    if (jac !== undefined && typeof jac !== 'function' && jac !== '2-point' && jac !== '3-point') {
      throw new TypeError(`${fn}: jac must be a function, '2-point' or '3-point'`);
    }
    if (hess !== undefined) assertOptCallable(fn, hess, 'hess');
    if (step !== undefined && !(typeof step === 'number' && step > 0 && step < 1)) {
      throw new RangeError(`${fn}: finiteDiffRelStep must be in (0, 1)`);
    }
    const lim = limitPair(fn, lb, ub);
    this.fun = fun;
    this.lb = lim.lb;
    this.ub = lim.ub;
    this.options = { ...options };
  }

  /** Constraint values as a vector. */
  values(x: readonly number[]): number[] {
    const v = this.fun(x.slice());
    return typeof v === 'number' ? [v] : toNumberArray('NonlinearConstraint', v, 'fun(x)');
  }

  /** Jacobian rows at `x`, by the user function or by finite differences. */
  jacobian(x: readonly number[]): number[][] {
    const { jac, finiteDiffRelStep } = this.options;
    if (typeof jac === 'function') {
      const J = jac(x.slice());
      return (Array.isArray(J[0]) ? J : [J]) as number[][];
    }
    const forward = jac === '2-point';
    const rel = finiteDiffRelStep ?? (forward ? SQRT_EPS : CBRT_EPS);
    const base = this.values(x);
    const J = base.map(() => new Array<number>(x.length));
    for (let j = 0; j < x.length; j++) {
      const h = rel * Math.max(1, Math.abs(x[j]));
      const at = (d: number): number[] => this.values(x.map((v, k) => (k === j ? v + d : v)));
      const plus = at(h);
      const minus = forward ? base : at(-h);
      for (let i = 0; i < base.length; i++) J[i][j] = (plus[i] - minus[i]) / (forward ? h : 2 * h);
    }
    return J;
  }

  /** Distances `fun(x) - lb` and `ub - fun(x)`; a negative entry is a violation. */
  residual(x: readonly number[]): { lower: number[]; upper: number[] } {
    const v = this.values(x);
    const lo = expandLimits('NonlinearConstraint', this.lb, v.length);
    const hi = expandLimits('NonlinearConstraint', this.ub, v.length);
    return { lower: v.map((c, i) => c - lo[i]), upper: v.map((c, i) => hi[i] - c) };
  }
}

/** Any constraint that `minimizeResult`, `fminSlsqp` and `fminCobyla` accept. */
export type ConstraintInput = SciPyConstraint | LinearConstraint | NonlinearConstraint;

/** One scalar constraint in the form `fun(x) = 0` or `fun(x) ≥ 0`. */
export interface ScalarConstraint {
  /** `'eq'` for `fun(x) = 0`, `'ineq'` for `fun(x) ≥ 0`. */
  readonly type: 'eq' | 'ineq';
  /** Constraint value. */
  readonly fun: (x: number[]) => number;
  /** Gradient of `fun`. */
  readonly jac?: (x: number[]) => number[];
  /** Hessian of `fun`. */
  readonly hess?: (x: number[]) => number[][];
}

/**
 * Split a two-sided constraint object into scalar constraints.
 *
 * @param c - A linear or nonlinear constraint.
 * @param x - A sample point, which fixes the number of nonlinear constraint values.
 * @returns Equalities `c = 0` and inequalities `c ≥ 0`; infinite limits give nothing.
 */
export function scalarConstraints(
  c: LinearConstraint | NonlinearConstraint,
  x: readonly number[]
): ScalarConstraint[] {
  const n = x.length;
  const linear = c instanceof LinearConstraint;
  if (linear && c.A[0].length !== n) {
    throw new RangeError(`LinearConstraint: A has ${c.A[0].length} columns for ${n} variables`);
  }
  const m = linear ? c.A.length : c.values(x).length;
  const lo = expandLimits(c.constructor.name, c.lb, m);
  const hi = expandLimits(c.constructor.name, c.ub, m);
  const out: ScalarConstraint[] = [];
  for (let i = 0; i < m; i++) {
    const value = linear
      ? (p: number[]) => c.A[i].reduce((s, a, j) => s + a * p[j], 0)
      : (p: number[]) => c.values(p)[i];
    const grad = linear ? () => c.A[i].slice() : (p: number[]) => c.jacobian(p)[i];
    const userHess = linear ? undefined : c.options.hess;
    const hess = linear
      ? () => Array.from({ length: n }, () => new Array<number>(n).fill(0))
      : userHess
        ? (p: number[]) =>
            userHess(
              p,
              Array.from({ length: m }, (_, k) => (k === i ? 1 : 0))
            )
        : undefined;
    const push = (type: 'eq' | 'ineq', sign: 1 | -1, offset: number): void => {
      out.push({
        type,
        fun: (p) => sign * (value(p) - offset),
        jac: (p) => grad(p).map((v) => sign * v),
        ...(hess ? { hess: (p) => hess(p).map((row) => row.map((v) => sign * v)) } : {}),
      });
    };
    if (lo[i] === hi[i]) push('eq', 1, lo[i]);
    else {
      if (lo[i] !== -Infinity) push('ineq', 1, lo[i]);
      if (hi[i] !== Infinity) push('ineq', -1, hi[i]);
    }
  }
  return out;
}
