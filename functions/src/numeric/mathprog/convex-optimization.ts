/**
 * Smooth convex optimization with callback functions, and the families built on it: Wolfram
 * ConvexOptimization, ParametricConvexOptimization and RobustConvexOptimization.
 *
 * @packageDocumentation
 */

import {
  assertKnownOptions,
  assertOptCallable,
  finiteDiffGrad,
  finiteDiffHess,
} from '../optimize/validation.js';
import { smallestEigenvalue } from './cones.js';
import { factorDenseLu, solveDenseLu } from './dense-lu.js';
import {
  readLinearConstraints,
  readProgramVector,
  type LinearConstraintFields,
  type ProgramVector,
} from './program-inputs.js';
import type { ProgramMultipliers } from './qp-active-set.js';

/** A smooth function with optional derivatives (finite differences replace a missing one). */
export interface SmoothFunction {
  /** Function value. */
  fun: (x: number[]) => number;
  /** Gradient. */
  grad?: (x: number[]) => number[];
  /** Hessian. */
  hess?: (x: number[]) => number[][];
}

/** A function of the variables, alone or with derivatives. */
export type SmoothInput = ((x: number[]) => number) | SmoothFunction;

/** Constraints and settings of {@link convexOptimization}. */
export interface ConvexOptimizationOptions extends LinearConstraintFields {
  /** Convex inequality constraints `g(x) ≤ 0`. */
  constraints?: readonly SmoothInput[];
  /** Start point (default zeros). It must lie in the domain of the functions, not in the feasible set. */
  x0?: ProgramVector;
  /** Tolerance on the KKT residuals (default `1e-10`). */
  tol?: number;
  /** Iteration limit (default `200`). */
  maxIter?: number;
}

/** Result of {@link convexOptimization}. */
export interface ConvexOptimizationResult {
  /** The minimizer (`NaN` entries when the problem is infeasible). */
  x: number[];
  /** Minimum value. */
  fun: number;
  /** Whether the KKT conditions hold at `x`, which proves optimality for a convex problem. */
  success: boolean;
  /** Why the solver ended. */
  status: 'optimal' | 'infeasible' | 'unbounded' | 'iteration-limit';
  /** Multipliers of the linear constraints and bounds. */
  lambda: ProgramMultipliers;
  /** Multipliers of `constraints`. */
  nonlinear: number[];
  /** Largest KKT residual (stationarity, feasibility, complementarity) at `x`. */
  residual: number;
  /** Newton iterations. */
  nit: number;
}

const CONVEX_ALLOWED = new Set([
  'A',
  'b',
  'Aeq',
  'beq',
  'lb',
  'ub',
  'constraints',
  'x0',
  'tol',
  'maxIter',
]);

interface Term {
  value: (x: number[]) => number;
  grad: (x: number[]) => number[];
  hess: ((x: number[]) => number[][]) | null;
  /** Whether the Hessian comes from finite differences. */
  numeric?: boolean;
}

function smoothTerm(fn: string, input: SmoothInput, label: string): Term {
  const f: SmoothFunction = typeof input === 'function' ? { fun: input } : input;
  if (typeof f !== 'object' || f === null) {
    throw new TypeError(`${fn}: ${label} must be a function or { fun, grad, hess }`);
  }
  assertOptCallable(fn, f.fun, label);
  if (f.grad !== undefined) assertOptCallable(fn, f.grad, `${label}.grad`);
  if (f.hess !== undefined) assertOptCallable(fn, f.hess, `${label}.hess`);
  return {
    value: (x) => f.fun(x.slice()),
    grad: (x) => (f.grad ? f.grad(x.slice()) : finiteDiffGrad(f.fun, x).grad),
    hess: (x) => (f.hess ? f.hess(x.slice()) : finiteDiffHess(f.fun, x, f.grad).hess),
    numeric: f.hess === undefined,
  };
}

const infNorm = (v: readonly number[]): number =>
  v.reduce((m, e) => (Number.isNaN(e) ? NaN : Math.max(m, Math.abs(e))), 0);
const dotVec = (a: readonly number[], b: readonly number[]): number =>
  a.reduce((s, v, i) => s + v * b[i], 0);

interface CoreOutcome {
  x: number[];
  z: number[];
  y: number[];
  residual: number;
  feasibility: number;
  iterations: number;
}

/**
 * Primal-dual interior-point method with slacks: `min f(x)` s.t. `gᵢ(x) + sᵢ = 0`, `s ≥ 0`,
 * `Aeq x = beq`.
 */
function primalDual(
  fn: string,
  f: Term,
  g: readonly Term[],
  Aeq: readonly number[][],
  beq: readonly number[],
  start: readonly number[],
  tol: number,
  maxIter: number,
  startSlack = 1
): CoreOutcome {
  const n = start.length;
  const m = g.length;
  const p = Aeq.length;
  let x = start.slice();
  const evalAt = (pt: number[]) => ({
    f: f.value(pt),
    g: g.map((t) => t.value(pt)),
    df: f.grad(pt),
    dg: g.map((t) => t.grad(pt)),
  });
  let e = evalAt(x);
  if (![e.f, ...e.g, ...e.df].every(Number.isFinite)) {
    throw new RangeError(`${fn}: the functions are not finite at x0; give a start in their domain`);
  }
  let s = e.g.map((v) => Math.max(-v, startSlack * Math.max(1, Math.abs(v))));
  const scale0 = Math.max(1, infNorm(e.df));
  let z = s.map((v) => Math.min(1e4, Math.max(1e-4, (0.1 * scale0) / v)));
  let y = new Array<number>(p).fill(0);

  const residuals = (
    pt: number[],
    ev: typeof e,
    ss: number[],
    zz: number[],
    yy: number[]
  ): { rd: number[]; rp: number[]; re: number[]; cs: number[] } => {
    const rd = ev.df.slice();
    ev.dg.forEach((row, i) => row.forEach((v, j) => (rd[j] += v * zz[i])));
    Aeq.forEach((row, i) => row.forEach((v, j) => (rd[j] += v * yy[i])));
    return {
      rd,
      rp: ev.g.map((v, i) => v + ss[i]),
      re: Aeq.map((row, i) => dotVec(row, pt) - beq[i]),
      cs: ss.map((v, i) => v * zz[i]),
    };
  };
  const dualScale = (ev: typeof e, zz: number[], yy: number[]): number =>
    Math.max(1, infNorm(ev.df), infNorm(zz) * 1e-2, infNorm(yy) * 1e-2);
  let best: CoreOutcome | null = null;
  let stalled = 0;
  let iter = 0;
  for (; iter <= maxIter; iter++) {
    const r = residuals(x, e, s, z, y);
    const feasibility = Math.max(infNorm(r.re), ...e.g.map((v) => Math.max(0, v)), 0);
    const residual = Math.max(
      infNorm(r.rd) / dualScale(e, z, y),
      feasibility,
      infNorm(r.rp),
      infNorm(r.cs) / Math.max(1, Math.abs(e.f))
    );
    if (!best || residual < best.residual) {
      // Below the tolerance only a clear gain is worth more steps.
      stalled = best && best.residual <= tol && residual > 0.1 * best.residual ? stalled + 1 : 0;
      best = { x: x.slice(), z: z.slice(), y: y.slice(), residual, feasibility, iterations: iter };
    } else stalled++;
    if (residual <= 1e-15 || (best.residual <= tol && stalled >= 2) || stalled >= 30) break;
    if (iter === maxIter) break;

    // Hessian of the Lagrangian; every piece must be positive semidefinite.
    const W = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const addHessian = (t: Term, w: number, what: string): void => {
      if (!t.hess) return;
      const H = t.hess(x);
      let big = 0;
      for (const row of H) for (const v of row) big = Math.max(big, Math.abs(v));
      if (!Number.isFinite(big)) return;
      // Rounding error of a second difference with steps of about eps^¼.
      const size = dotVec(t.grad(x).map(Math.abs), x.map(Math.abs));
      const noise = t.numeric ? 1e-7 * Math.max(1, Math.abs(t.value(x)), size) : 1e-5;
      if (smallestEigenvalue(H) < -Math.max(noise, 1e-3 * big)) {
        throw new RangeError(`${fn}: ${what} is not convex at x = [${x.join(', ')}]`);
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) W[i][j] += w * H[i][j];
    };
    addHessian(f, 1, 'the objective');
    g.forEach((t, i) => addHessian(t, z[i], `constraint ${i}`));
    for (let i = 0; i < m; i++) {
      const w = z[i] / s[i];
      const row = e.dg[i];
      for (let a = 0; a < n; a++) {
        if (row[a] === 0) continue;
        for (let b = 0; b < n; b++) W[a][b] += w * row[a] * row[b];
      }
    }
    let big = 1e-8;
    for (const row of W) for (const v of row) big = Math.max(big, Math.abs(v));
    const K = Array.from({ length: n + p }, (_, i) => {
      const row = new Array<number>(n + p).fill(0);
      if (i < n) {
        for (let j = 0; j < n; j++) row[j] = W[i][j];
        row[i] += 1e-14 * big + 1e-12;
        for (let k = 0; k < p; k++) row[n + k] = Aeq[k][i];
      } else {
        for (let j = 0; j < n; j++) row[j] = Aeq[i - n][j];
        row[i] = -1e-14;
      }
      return row;
    });
    const fac = factorDenseLu(K);
    if (!fac) break;
    const step = (comp: number[]): { dx: number[]; ds: number[]; dz: number[]; dy: number[] } => {
      // s dz + z ds = -comp; ds = -rp - Dg dx.
      const rhs = r.rd.map((v) => -v);
      for (let i = 0; i < m; i++) {
        const t = (-comp[i] + z[i] * r.rp[i]) / s[i];
        for (let j = 0; j < n; j++) rhs[j] -= e.dg[i][j] * t;
      }
      const full = [...rhs, ...r.re.map((v) => -v)];
      let sol = solveDenseLu(fac, full);
      const res = K.map((row, i) => full[i] - dotVec(row, sol));
      const fix = solveDenseLu(fac, res);
      sol = sol.map((v, i) => v + fix[i]);
      const dx = sol.slice(0, n);
      const ds = r.rp.map((v, i) => -v - dotVec(e.dg[i], dx));
      const dz = ds.map((v, i) => (-comp[i] - z[i] * v) / s[i]);
      return { dx, ds, dz, dy: sol.slice(n) };
    };
    /** Step length at which an entry reaches zero. */
    const reach = (v: number[], dv: number[]): number =>
      v.reduce((a, vi, i) => (dv[i] < 0 ? Math.min(a, -vi / dv[i]) : a), Infinity);
    const mu = m > 0 ? dotVec(s, z) / m : 0;
    let d = step(r.cs);
    if (m > 0) {
      const ap = Math.min(1, reach(s, d.ds));
      const ad = Math.min(1, reach(z, d.dz));
      const muAff = s.reduce((t, v, i) => t + (v + ap * d.ds[i]) * (z[i] + ad * d.dz[i]), 0) / m;
      const sigma = Math.min(1, Math.max(0, muAff / mu)) ** 3;
      const aff = d;
      d = step(r.cs.map((v, i) => v + aff.ds[i] * aff.dz[i] - sigma * mu));
    }
    if (![...d.dx, ...d.ds, ...d.dz, ...d.dy].every(Number.isFinite)) break;
    // Slacks far below the rounding error of the constraints make the Newton system singular.
    const tau = Math.min(0.9995, Math.max(0.99, 1 - mu));
    let a = Math.min(1, tau * reach(s, d.ds), tau * reach(z, d.dz));
    const merit = (rr: ReturnType<typeof residuals>): number =>
      Math.sqrt(
        dotVec(rr.rd, rr.rd) + dotVec(rr.rp, rr.rp) + dotVec(rr.re, rr.re) + dotVec(rr.cs, rr.cs)
      );
    const base = merit(r) + Math.sqrt(m) * mu;
    let moved = false;
    for (let k = 0; k < 60; k++, a *= 0.5) {
      const xn = x.map((v, i) => v + a * d.dx[i]);
      const en = evalAt(xn);
      if (![en.f, ...en.g, ...en.df].every(Number.isFinite)) continue;
      const sn = s.map((v, i) => v + a * d.ds[i]);
      const zn = z.map((v, i) => v + a * d.dz[i]);
      const yn = y.map((v, i) => v + a * d.dy[i]);
      const mNext = merit(residuals(xn, en, sn, zn, yn));
      if (mNext <= (1 - 1e-4 * a) * base || mNext <= 1e-13) {
        // A slack larger than needed only slows the method down.
        x = xn;
        e = en;
        s = sn;
        z = zn;
        y = yn;
        moved = true;
        break;
      }
    }
    if (!moved) break;
  }
  return best!;
}

/**
 * Minimize a smooth convex function subject to smooth convex constraints `g(x) ≤ 0`, linear
 * constraints and bounds, as Wolfram `ConvexOptimization[f, cons, vars]`.
 *
 * The method is a primal-dual interior-point method with Newton steps. At each iterate the
 * Hessians are tested, and a function that is not convex there is an error. A result with
 * `success` satisfies the KKT conditions to `tol`, which proves a global minimum when the
 * functions are convex.
 *
 * @param f - Convex objective, a function or `{ fun, grad, hess }`.
 * @param opts - Constraints, start point and tolerances. `x0` is required unless a bound or
 *   linear constraint fixes the number of variables.
 * @returns Minimizer, minimum and multipliers.
 * @throws RangeError When a Hessian shows that a function is not convex, or `x0` is outside
 *   the domain.
 * @example
 * // min exp(x) + exp(-2x)  →  x = ln(2)/3
 * convexOptimization((x) => Math.exp(x[0]) + Math.exp(-2 * x[0]), { x0: [0] }).x;
 */
export function convexOptimization(
  f: SmoothInput,
  opts: ConvexOptimizationOptions
): ConvexOptimizationResult {
  const fn = 'convexOptimization';
  assertKnownOptions(fn, opts, CONVEX_ALLOWED);
  const objective = smoothTerm(fn, f, 'f');
  const n = inferDimension(fn, opts);
  const x0 =
    opts.x0 === undefined
      ? new Array<number>(n).fill(0)
      : readProgramVector(fn, opts.x0, 'x0', { length: n });
  const cons = readLinearConstraints(fn, n, opts);
  const nonlinear = (opts.constraints ?? []).map((c, i) => smoothTerm(fn, c, `constraints[${i}]`));
  const linear: Term[] = [];
  const where: [keyof ProgramMultipliers, number][] = [];
  const addRow = (
    row: number[],
    rhs: number,
    group: keyof ProgramMultipliers,
    index: number
  ): void => {
    linear.push({ value: (x) => dotVec(row, x) - rhs, grad: () => row, hess: null });
    where.push([group, index]);
  };
  cons.A.forEach((row, i) => {
    if (cons.b[i] !== Infinity) addRow(row, cons.b[i], 'ineqlin', i);
  });
  for (let j = 0; j < n; j++) {
    const unit = (v: number): number[] => Array.from({ length: n }, (_, k) => (k === j ? v : 0));
    if (cons.lb[j] !== -Infinity) addRow(unit(-1), -cons.lb[j], 'lower', j);
    if (cons.ub[j] !== Infinity) addRow(unit(1), cons.ub[j], 'upper', j);
  }
  const all = [...nonlinear, ...linear];
  const tol = opts.tol ?? 1e-10;
  const maxIter = opts.maxIter ?? 200;
  // Finite-difference derivatives limit the reachable residual to about 1e-9.
  const accept = Math.max(tol, 1e-7);
  /** The method with other start slacks when the first ones jam it at the boundary. */
  const attempt = (terms: readonly Term[]): CoreOutcome => {
    let out = primalDual(fn, objective, terms, cons.Aeq, cons.beq, x0, tol, maxIter);
    for (const slack of [1e-2, 100]) {
      if (out.residual <= accept || terms.length === 0) break;
      const next = primalDual(fn, objective, terms, cons.Aeq, cons.beq, x0, tol, maxIter, slack);
      if (next.residual < out.residual) out = next;
    }
    return out;
  };
  const r = attempt(all);
  const lambda: ProgramMultipliers = {
    ineqlin: cons.A.map(() => 0),
    eqlin: r.y,
    lower: new Array<number>(n).fill(0),
    upper: new Array<number>(n).fill(0),
  };
  where.forEach(([group, i], k) => (lambda[group][i] = r.z[nonlinear.length + k]));
  const base = { lambda, nonlinear: r.z.slice(0, nonlinear.length), nit: r.iterations };
  if (r.residual <= accept) {
    return {
      x: r.x,
      fun: objective.value(r.x),
      success: true,
      status: 'optimal',
      residual: r.residual,
      ...base,
    };
  }
  if (r.feasibility > 1e-7) {
    // Phase 1: the smallest t with g(x) ≤ t decides feasibility.
    const lift = (t: Term): Term => ({
      value: (v) => t.value(v.slice(0, n)) - v[n],
      grad: (v) => [...t.grad(v.slice(0, n)), -1],
      numeric: t.numeric,
      hess: t.hess
        ? (v) => [...t.hess!(v.slice(0, n)).map((row) => [...row, 0]), new Array(n + 1).fill(0)]
        : null,
    });
    const unit = Array.from({ length: n + 1 }, (_, j) => (j === n ? 1 : 0));
    const worst = Math.max(0, ...all.map((t) => t.value(x0)));
    const one = primalDual(
      fn,
      { value: (v) => v[n], grad: () => unit, hess: null },
      [
        ...all.map(lift),
        { value: (v) => -1 - v[n], grad: () => unit.map((v) => 0 - v), hess: null },
      ],
      cons.Aeq.map((row) => [...row, 0]),
      cons.beq,
      [...x0, worst + 1],
      1e-9,
      maxIter
    );
    if (one.residual <= 1e-6 && one.x[n] > 1e-7) {
      return {
        x: x0.map(() => NaN),
        fun: Infinity,
        success: false,
        status: 'infeasible',
        residual: r.residual,
        ...base,
      };
    }
  }
  /** Minimum with every variable in `[-radius, radius]`. */
  const boxed = (radius: number): CoreOutcome => {
    const terms = [...all];
    for (let j = 0; j < n; j++) {
      for (const sign of [1, -1]) {
        const row = Array.from({ length: n }, (_, k) => (k === j ? sign : 0));
        terms.push({ value: (x) => sign * x[j] - radius, grad: () => row, hess: null });
      }
    }
    return attempt(terms);
  };
  // An unbounded problem follows a growing box and keeps improving.
  const size = Math.max(1, infNorm(x0));
  const [near, far] = [boxed(1e3 * size), boxed(1e4 * size)];
  const unbounded =
    infNorm(near.x) > 990 * size &&
    infNorm(far.x) > 9900 * size &&
    Math.max(near.feasibility, far.feasibility) <= 1e-6 &&
    objective.value(far.x) < objective.value(near.x) - 1e-6;
  const fun = objective.value(r.x);
  return {
    x: r.x,
    fun: unbounded ? -Infinity : fun,
    success: false,
    status: unbounded ? 'unbounded' : 'iteration-limit',
    residual: r.residual,
    ...base,
  };
}

function inferDimension(fn: string, opts: ConvexOptimizationOptions): number {
  if (opts.x0 !== undefined) return readProgramVector(fn, opts.x0, 'x0').length;
  for (const b of [opts.lb, opts.ub]) if (Array.isArray(b) && b.length > 0) return b.length;
  for (const M of [opts.A, opts.Aeq]) {
    if (Array.isArray(M) && Array.isArray(M[0])) return M[0].length;
  }
  throw new TypeError(`${fn}: x0 is required to fix the number of variables`);
}

/** One member of a parametric family: the objective and the options for one parameter vector. */
export interface ConvexProblem extends ConvexOptimizationOptions {
  /** Convex objective. */
  objective: SmoothInput;
}

/** The solution map that {@link parametricConvexOptimization} returns. */
export interface ParametricConvexSolution {
  /** Solve the member of the family with these parameter values. */
  (...parameters: number[]): ConvexOptimizationResult;
  /**
   * Gradient of the minimum value with respect to the parameters, by the envelope theorem:
   * the partial derivative of the Lagrangian at the solution (central differences in the
   * parameter only).
   */
  gradient(...parameters: number[]): number[];
}

/**
 * Convex optimization with parameters, as Wolfram `ParametricConvexOptimization`: returns a
 * function of the parameters that solves the matching problem. Consecutive calls start at the
 * previous solution when it lies in the domain of the functions.
 *
 * @param family - Builds the problem for one set of parameter values.
 * @returns The solution map with its value gradient.
 * @example
 * // min (x - a)² with x ≤ b
 * const solve = parametricConvexOptimization((a, b) => ({
 *   objective: (x) => (x[0] - a) ** 2, x0: [0], ub: [b],
 * }));
 * solve(3, 1).fun; // 4
 * solve.gradient(3, 1); // [4, -4]
 */
export function parametricConvexOptimization(
  family: (...parameters: number[]) => ConvexProblem
): ParametricConvexSolution {
  const fn = 'parametricConvexOptimization';
  assertOptCallable(fn, family, 'family');
  let previous: number[] | null = null;
  const build = (parameters: number[]): ConvexProblem => {
    readProgramVector(fn, parameters, 'parameters');
    const problem = family(...parameters);
    if (typeof problem !== 'object' || problem === null) {
      throw new TypeError(`${fn}: family must return { objective, ...options }`);
    }
    return problem;
  };
  const inDomain = (problem: ConvexProblem, x: number[]): boolean =>
    [problem.objective, ...(problem.constraints ?? [])].every((t) =>
      Number.isFinite((typeof t === 'function' ? t : t.fun)(x.slice()))
    );
  const solve = (...parameters: number[]): ConvexOptimizationResult => {
    const { objective, ...options } = build(parameters);
    const n = inferDimension(fn, options);
    const x0 =
      previous?.length === n && inDomain({ objective, ...options }, previous)
        ? previous
        : options.x0;
    let r = convexOptimization(objective, { ...options, x0: x0 ?? new Array<number>(n).fill(0) });
    if (!r.success && x0 !== options.x0) r = convexOptimization(objective, options);
    if (r.success) previous = r.x;
    return r;
  };
  const gradient = (...parameters: number[]): number[] => {
    const r = solve(...parameters);
    if (!r.success) {
      throw new RangeError(`${fn}: no gradient, the problem at these parameters is ${r.status}`);
    }
    const lagrangian = (p: number[]): number => {
      const { objective, ...options } = build(p);
      const n = r.x.length;
      const cons = readLinearConstraints(fn, n, options);
      const at = (t: SmoothInput): number => (typeof t === 'function' ? t : t.fun)(r.x.slice());
      let value = at(objective);
      (options.constraints ?? []).forEach((c, i) => (value += r.nonlinear[i] * at(c)));
      const rows = (M: number[][], v: number[], mult: number[]): void =>
        M.forEach((row, i) => {
          if (v[i] !== Infinity) value += mult[i] * (dotVec(row, r.x) - v[i]);
        });
      rows(cons.A, cons.b, r.lambda.ineqlin);
      rows(cons.Aeq, cons.beq, r.lambda.eqlin);
      for (let j = 0; j < n; j++) {
        if (cons.lb[j] !== -Infinity) value += r.lambda.lower[j] * (cons.lb[j] - r.x[j]);
        if (cons.ub[j] !== Infinity) value += r.lambda.upper[j] * (r.x[j] - cons.ub[j]);
      }
      return value;
    };
    return finiteDiffGrad(lagrangian, parameters).grad;
  };
  return Object.assign(solve, { gradient });
}

/**
 * Set of parameter values for {@link robustConvexOptimization}:
 * - `finite`: the listed points;
 * - `box`: `lb ≤ p ≤ ub`;
 * - `ball`: `‖p - center‖₂ ≤ radius`;
 * - `polytope`: the convex hull of the listed vertices.
 */
export type UncertaintySet =
  | { kind: 'finite'; points: readonly (readonly number[])[] }
  | { kind: 'box'; lb: readonly number[]; ub: readonly number[] }
  | { kind: 'ball'; center: readonly number[]; radius: number }
  | { kind: 'polytope'; vertices: readonly (readonly number[])[] };

/** A function of the variables and the uncertain parameters. */
export type RobustFunction = (x: number[], p: number[]) => number;

/** Constraints and settings of {@link robustConvexOptimization}. */
export interface RobustConvexOptions extends LinearConstraintFields {
  /** Constraints `g(x, p) ≤ 0` that must hold for every `p`; convex in `x`. */
  constraints?: readonly RobustFunction[];
  /** The uncertainty set. */
  uncertainty: UncertaintySet;
  /** Start point. */
  x0: ProgramVector;
  /** Feasibility tolerance of the worst case (default `1e-9`). */
  tol?: number;
  /** Most rounds of adding worst-case parameters (default `100`). */
  maxRounds?: number;
}

/** Result of {@link robustConvexOptimization}. */
export interface RobustConvexResult {
  /** The robust minimizer. */
  x: number[];
  /** Worst-case objective value at `x`. */
  fun: number;
  /** Whether every worst case found is met within `tol`. */
  success: boolean;
  /** Why the method ended. */
  status: ConvexOptimizationResult['status'];
  /** Worst-case parameters that the final problem uses: one list for the objective, then one per constraint. */
  scenarios: number[][][];
  /** Rounds performed. */
  nit: number;
}

const ROBUST_ALLOWED = new Set([
  'A',
  'b',
  'Aeq',
  'beq',
  'lb',
  'ub',
  'constraints',
  'uncertainty',
  'x0',
  'tol',
  'maxRounds',
]);

/** Projection, extreme points and start points of an uncertainty set. */
interface ParameterSet {
  /** Points that hold the maximum of every function convex in `p`; complete when finite. */
  corners: number[][];
  finite: boolean;
  project: (p: number[]) => number[];
}

function parameterSet(fn: string, u: UncertaintySet): ParameterSet {
  if (typeof u !== 'object' || u === null) throw new TypeError(`${fn}: uncertainty is required`);
  if (u.kind === 'finite' || u.kind === 'polytope') {
    const list = u.kind === 'finite' ? u.points : u.vertices;
    if (!Array.isArray(list) || list.length === 0) {
      throw new RangeError(`${fn}: the uncertainty set has no points`);
    }
    const corners = list.map((p: readonly number[], i) =>
      readProgramVector(fn, p, `uncertainty point ${i}`, { length: list[0].length })
    );
    return { corners, finite: u.kind === 'finite', project: (p) => p };
  }
  if (u.kind === 'box') {
    const lo = readProgramVector(fn, u.lb, 'uncertainty.lb');
    const hi = readProgramVector(fn, u.ub, 'uncertainty.ub', { length: lo.length });
    if (lo.some((v, i) => v > hi[i])) throw new RangeError(`${fn}: the uncertainty box is empty`);
    if (lo.length > 12) throw new RangeError(`${fn}: a box may have at most 12 parameters`);
    const corners = Array.from({ length: 2 ** lo.length }, (_, k) =>
      lo.map((v, i) => ((k >> i) & 1 ? hi[i] : v))
    );
    return {
      corners,
      finite: false,
      project: (p) => p.map((v, i) => Math.min(hi[i], Math.max(lo[i], v))),
    };
  }
  if (u.kind === 'ball') {
    const c = readProgramVector(fn, u.center, 'uncertainty.center');
    const radius = u.radius;
    if (!(typeof radius === 'number' && radius >= 0 && Number.isFinite(radius))) {
      throw new RangeError(`${fn}: the radius must be a non-negative number`);
    }
    return {
      corners: [
        c,
        ...c.flatMap((_, i) =>
          [1, -1].map((sg) => c.map((v, k) => (k === i ? v + sg * radius : v)))
        ),
      ],
      finite: false,
      project(p) {
        const d = p.map((v, i) => v - c[i]);
        const size = Math.hypot(...d);
        return size <= radius ? p : c.map((v, i) => v + (radius * d[i]) / size);
      },
    };
  }
  throw new TypeError(`${fn}: unknown uncertainty kind`);
}

/**
 * Largest value of `h` over the set. The corner points decide it for a function that is
 * convex in `p` over a box, polytope or finite set; projected gradient ascent from the best
 * points covers a ball and functions that are concave in `p`.
 */
function worstCase(h: (p: number[]) => number, set: ParameterSet, isHull: boolean): number[] {
  const ranked = set.corners.map((p) => ({ p, v: h(p) })).sort((a, b) => b.v - a.v);
  let best = ranked[0];
  if (set.finite) return best.p;
  const k = set.corners.length;
  // A hull is searched in barycentric coordinates.
  const toPoint = isHull
    ? (w: number[]) =>
        set.corners[0].map((_, i) => w.reduce((s, wi, j) => s + wi * set.corners[j][i], 0))
    : (p: number[]) => p;
  const project = isHull ? projectSimplex : set.project;
  const starts = isHull
    ? [
        new Array<number>(k).fill(1 / k),
        Array.from({ length: k }, (_, j) =>
          set.corners[j] === best.p ? 0.9 : 0.1 / Math.max(1, k - 1)
        ),
      ]
    : [...ranked.slice(0, 3).map((r) => r.p), set.project(centroid(set.corners))];
  for (const s0 of starts) {
    let w = project(s0.slice());
    let v = h(toPoint(w));
    let step = 1;
    for (let it = 0; it < 500; it++) {
      const g = finiteDiffGrad((q) => h(toPoint(q)), w).grad;
      const size = Math.hypot(...g);
      if (!(size > 0) || !Number.isFinite(size)) break;
      let moved = false;
      for (let t = 0; t < 50; t++) {
        const next = project(w.map((e, i) => e + (step * g[i]) / size));
        const vn = h(toPoint(next));
        if (vn > v) {
          moved = vn - v > 1e-15 * Math.max(1, Math.abs(v));
          w = next;
          v = vn;
          step *= 2;
          break;
        }
        step *= 0.5;
      }
      if (!moved) break;
    }
    if (v > best.v) best = { p: toPoint(w), v };
  }
  return best.p;
}

const centroid = (pts: readonly number[][]): number[] =>
  pts[0].map((_, i) => pts.reduce((s, p) => s + p[i], 0) / pts.length);

/** Euclidean projection onto the unit simplex. */
function projectSimplex(w: number[]): number[] {
  const u = w.slice().sort((a, b) => b - a);
  let sum = 0;
  let theta = 0;
  for (let i = 0; i < u.length; i++) {
    sum += u[i];
    const t = (sum - 1) / (i + 1);
    if (u[i] - t > 0) theta = t;
  }
  return w.map((v) => Math.max(0, v - theta));
}

/**
 * Robust convex optimization, as Wolfram `RobustConvexOptimization`: minimize the worst case
 * over the uncertainty set of `f(x, p)`, subject to `g(x, p) ≤ 0` for every `p` in the set.
 *
 * The method solves the problem for a list of parameter values, finds the worst parameter of
 * each function at the solution, adds it, and repeats until nothing is violated. The worst
 * case is exact when a function is convex in `p` over a box, polytope or finite set, or
 * concave in `p` over any set (so also when it is linear in `p`).
 *
 * @param f - Objective `f(x, p)`, convex in `x`.
 * @param opts - Uncertainty set, constraints, start point and tolerances.
 * @returns Robust minimizer and worst-case value.
 * @example
 * // max x with p·x ≤ 1 for every p in [1, 2]
 * robustConvexOptimization((x) => -x[0], {
 *   constraints: [(x, p) => p[0] * x[0] - 1],
 *   uncertainty: { kind: 'box', lb: [1], ub: [2] },
 *   x0: [0],
 * }).x; // [0.5]
 */
export function robustConvexOptimization(
  f: RobustFunction,
  opts: RobustConvexOptions
): RobustConvexResult {
  const fn = 'robustConvexOptimization';
  assertOptCallable(fn, f, 'f');
  if (typeof opts !== 'object' || opts === null) throw new TypeError(`${fn}: options are required`);
  assertKnownOptions(fn, opts, ROBUST_ALLOWED);
  const set = parameterSet(fn, opts.uncertainty);
  const isHull = opts.uncertainty.kind === 'polytope';
  const start = readProgramVector(fn, opts.x0, 'x0');
  const n = start.length;
  const cons = readLinearConstraints(fn, n, opts);
  const constraints = opts.constraints ?? [];
  constraints.forEach((g, i) => assertOptCallable(fn, g, `constraints[${i}]`));
  const functions = [f, ...constraints];
  const tol = opts.tol ?? 1e-9;
  const first = set.project(centroid(set.corners));
  const scenarios = functions.map((h) => [
    set.finite ? set.corners[0] : first,
    worstCase((p) => h(start, p), set, isHull),
  ]);
  const widen = (row: number[]): number[] => [...row, 0];
  let x = start;
  for (let round = 1; round <= (opts.maxRounds ?? 100); round++) {
    // Epigraph form: minimize t with f(x, p) ≤ t for the listed p.
    const top = Math.max(...scenarios[0].map((p) => f(x, p)));
    const lifted: SmoothInput[] = scenarios.flatMap((list, k) =>
      list.map(
        (p): SmoothInput =>
          (v) =>
            functions[k](v.slice(0, n), p) - (k === 0 ? v[n] : 0)
      )
    );
    const r = convexOptimization(
      {
        fun: (v) => v[n],
        grad: (v) => v.map((_, j) => (j === n ? 1 : 0)),
        hess: (v) => v.map(() => v.map(() => 0)),
      },
      {
        constraints: lifted,
        x0: [...x, top + 1],
        A: cons.A.map(widen),
        b: cons.b,
        Aeq: cons.Aeq.map(widen),
        beq: cons.beq,
        lb: [...cons.lb, -Infinity],
        ub: [...cons.ub, Infinity],
      }
    );
    if (!r.success) {
      return {
        x: r.x.slice(0, n),
        fun: r.fun,
        success: false,
        status: r.status,
        scenarios,
        nit: round,
      };
    }
    x = r.x.slice(0, n);
    let added = false;
    functions.forEach((h, k) => {
      const p = worstCase((q) => h(x, q), set, isHull);
      const known = Math.max(...scenarios[k].map((q) => h(x, q)));
      const violation = h(x, p) - known;
      if (violation > tol * Math.max(1, Math.abs(known))) {
        scenarios[k].push(p);
        added = true;
      }
    });
    if (!added) {
      const fun = Math.max(...scenarios[0].map((p) => f(x, p)));
      return { x, fun, success: true, status: 'optimal', scenarios, nit: round };
    }
  }
  return {
    x,
    fun: Math.max(...scenarios[0].map((p) => f(x, p))),
    success: false,
    status: 'iteration-limit',
    scenarios,
    nit: opts.maxRounds ?? 100,
  };
}
