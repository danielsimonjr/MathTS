/**
 * Programs that become linear or conic after a change of variables: linear fractional
 * programs (Charnes-Cooper) and geometric programs (logarithmic variables with exponential
 * cones).
 *
 * @packageDocumentation
 */

import { assertKnownOptions } from '../optimize/validation.js';
import type { ConeBlock } from './cones.js';
import { solveConicProgram, type ConicSolverOptions } from './conic-solver.js';
import { BoundedSimplex } from './lp-simplex.js';
import {
  readProgramMatrix,
  readProgramVector,
  type ProgramMatrix,
  type ProgramVector,
} from './program-inputs.js';
import type { AffineEquality } from './cone-programming.js';

/** Objective `(alpha.x + beta) / (gamma.x + delta)` of {@link linearFractionalOptimization}. */
export interface FractionalObjective {
  /** Numerator coefficients. */
  alpha: ProgramVector;
  /** Numerator constant. */
  beta: number;
  /** Denominator coefficients. */
  gamma: ProgramVector;
  /** Denominator constant. */
  delta: number;
}

/** Result of {@link linearFractionalOptimization}. */
export interface LinearFractionalResult {
  /** The minimizer (`NaN` entries when there is none). */
  x: number[];
  /** Minimum of the ratio. */
  fun: number;
  /** Whether `x` attains the minimum. */
  success: boolean;
  /**
   * `'unattained'`: `fun` is the infimum, approached only along an unbounded direction.
   */
  status: 'optimal' | 'infeasible' | 'unbounded' | 'unattained' | 'iteration-limit';
}

/**
 * Minimize a ratio of affine functions over a polyhedron, as Wolfram
 * `LinearFractionalOptimization[{α, β, γ, δ}, {a, b}, {aeq, beq}]`: minimize
 * `(α.x + β) / (γ.x + δ)` subject to `a.x + b ≥ 0` and `aeq.x + beq = 0`.
 *
 * The Charnes-Cooper substitution `y = x / (γ.x + δ)` gives one linear program.
 *
 * @param objective - The ratio.
 * @param inequality - `a.x + b ≥ 0`, or omitted.
 * @param equality - `aeq.x + beq = 0`, or omitted.
 * @returns Minimizer and minimum.
 * @throws RangeError When the denominator takes both signs on the feasible set.
 * @example
 * // min (x + 1)/(x + 2) for 0 ≤ x ≤ 3
 * linearFractionalOptimization({ alpha: [1], beta: 1, gamma: [1], delta: 2 },
 *   { a: [[1], [-1]], b: [0, 3] }); // { x: [0], fun: 0.5, ... }
 */
export function linearFractionalOptimization(
  objective: FractionalObjective,
  inequality?: { a: ProgramMatrix; b: ProgramVector },
  equality?: AffineEquality
): LinearFractionalResult {
  const fn = 'linearFractionalOptimization';
  if (typeof objective !== 'object' || objective === null) {
    throw new TypeError(`${fn}: objective must be { alpha, beta, gamma, delta }`);
  }
  const alpha = readProgramVector(fn, objective.alpha, 'alpha');
  const n = alpha.length;
  const gamma = readProgramVector(fn, objective.gamma, 'gamma', { length: n });
  for (const key of ['beta', 'delta'] as const) {
    if (typeof objective[key] !== 'number' || !Number.isFinite(objective[key])) {
      throw new TypeError(`${fn}: ${key} must be a finite number`);
    }
  }
  const { beta, delta } = objective;
  const a = inequality ? readProgramMatrix(fn, inequality.a, 'a', n) : [];
  const b = inequality ? readProgramVector(fn, inequality.b, 'b', { length: a.length }) : [];
  const e = equality ? readProgramMatrix(fn, equality.aeq, 'aeq', n) : [];
  const h =
    equality?.beq === undefined
      ? e.map(() => 0)
      : readProgramVector(fn, equality.beq, 'beq', { length: e.length });
  const none = (status: LinearFractionalResult['status'], fun: number): LinearFractionalResult => ({
    x: new Array<number>(n).fill(NaN),
    fun,
    success: false,
    status,
  });

  const free = new Array<number>(n).fill(-Infinity);
  const range = (c: number[]) =>
    new BoundedSimplex({
      c,
      A: [...a, ...e],
      rowLo: [...b.map((v) => -v), ...h.map((v) => -v)],
      rowHi: [...b.map(() => Infinity), ...h.map((v) => -v)],
      lb: free,
      ub: free.map(() => Infinity),
    }).solve();
  const low = range(gamma);
  if (low.status === 'infeasible') return none('infeasible', Infinity);
  const high = range(gamma.map((v) => -v));
  const min = low.status === 'unbounded' ? -Infinity : low.fun + delta;
  const max = high.status === 'unbounded' ? Infinity : delta - high.fun;
  const tiny = 1e-12 * (1 + Math.abs(delta));
  if (min < -tiny && max > tiny) {
    throw new RangeError(`${fn}: the denominator changes sign on the feasible set`);
  }
  if (Math.abs(min) <= tiny && Math.abs(max) <= tiny) {
    throw new RangeError(`${fn}: the denominator is zero on the feasible set`);
  }
  const sign = max > tiny ? 1 : -1;

  // Variables (y, t) with y = x t and t = 1 / (sign (γ.x + δ)).
  const lp = {
    c: [...alpha, beta].map((v) => v * sign),
    A: [
      ...a.map((row, i) => [...row, b[i]]),
      ...e.map((row, i) => [...row, h[i]]),
      [...gamma, delta].map((v) => v * sign),
    ],
    rowLo: [...a.map(() => 0), ...e.map(() => 0), 1],
    rowHi: [...a.map(() => Infinity), ...e.map(() => 0), 1],
    lb: [...free, 0],
    ub: new Array<number>(n + 1).fill(Infinity),
  };
  const r = new BoundedSimplex(lp).solve();
  if (r.status === 'unbounded') return none('unbounded', -Infinity);
  if (r.status !== 'optimal') return none('iteration-limit', NaN);
  let point = r.x;
  if (!(point[n] > 1e-12)) {
    // The optimal face may still hold a point with t > 0: maximize t on it.
    const face = new BoundedSimplex({
      ...lp,
      c: point.map((_, j) => (j === n ? -1 : 0)),
      A: [...lp.A, lp.c],
      rowLo: [...lp.rowLo, r.fun],
      rowHi: [...lp.rowHi, r.fun],
      ub: point.map((_, j) => (j === n ? 1 : Infinity)),
    }).solve();
    if (face.status !== 'optimal' || !(face.x[n] > 1e-9)) return none('unattained', r.fun);
    point = face.x;
  }
  const x = point.slice(0, n).map((v) => v / point[n] + 0);
  const num = alpha.reduce((s, v, j) => s + v * x[j], beta);
  const den = gamma.reduce((s, v, j) => s + v * x[j], delta);
  return { x, fun: num / den, success: true, status: 'optimal' };
}

/** Monomial `coef · x₁^p₁ · x₂^p₂ · …` with a positive coefficient. */
export interface Monomial {
  /** Positive coefficient. */
  coef: number;
  /** One real exponent per variable. */
  powers: readonly number[];
}

/** Constraint of a geometric program. */
export type GeometricConstraint =
  | {
      /** Posynomial: a sum of monomials. */
      posynomial: readonly Monomial[];
      /** Monomial upper bound (default 1). */
      atMost?: Monomial | number;
    }
  | {
      /** Monomial equality. */
      monomial: Monomial;
      /** Value or monomial it equals. */
      equals: Monomial | number;
    };

/** Result of {@link geometricOptimization}. */
export interface GeometricOptimizationResult {
  /** The positive minimizer (`NaN` entries when there is none). */
  x: number[];
  /** Minimum of the posynomial objective. */
  fun: number;
  /** Whether `x` is the solution. */
  success: boolean;
  /** Why the solver ended; an infimum of 0 that is not attained is `'unbounded'`. */
  status: 'optimal' | 'infeasible' | 'unbounded' | 'iteration-limit';
  /** Interior-point iterations. */
  nit: number;
}

/**
 * Geometric programming, as Wolfram `GeometricOptimization`: minimize a posynomial over
 * `x > 0` subject to posynomial constraints `p(x) ≤ m(x)` and monomial equalities.
 *
 * With `x = exp(y)` the problem is convex, and each posynomial becomes a sum of exponential
 * cones.
 *
 * @param objective - Posynomial to minimize, as an array of {@link Monomial}.
 * @param constraints - Constraints.
 * @param opts - Tolerance and iteration limit.
 * @returns Minimizer and minimum.
 * @example
 * // min x + y with x·y ≥ 4, written as 4 x⁻¹ y⁻¹ ≤ 1
 * geometricOptimization(
 *   [{ coef: 1, powers: [1, 0] }, { coef: 1, powers: [0, 1] }],
 *   [{ posynomial: [{ coef: 4, powers: [-1, -1] }] }]
 * ).x; // [2, 2]
 */
export function geometricOptimization(
  objective: readonly Monomial[],
  constraints: readonly GeometricConstraint[] = [],
  opts: ConicSolverOptions = {}
): GeometricOptimizationResult {
  const fn = 'geometricOptimization';
  assertKnownOptions(fn, opts, new Set(['tol', 'maxIter']));
  if (!Array.isArray(objective) || objective.length === 0) {
    throw new TypeError(`${fn}: the objective must be a non-empty array of monomials`);
  }
  const n = (objective[0] as Monomial).powers?.length ?? 0;
  const logOf = (m: Monomial | number, label: string): { a: number[]; b: number } => {
    const mono = typeof m === 'number' ? { coef: m, powers: new Array<number>(n).fill(0) } : m;
    if (typeof mono !== 'object' || mono === null || typeof mono.coef !== 'number') {
      throw new TypeError(`${fn}: ${label} must be { coef, powers }`);
    }
    if (!(mono.coef > 0) || !Number.isFinite(mono.coef)) {
      throw new RangeError(`${fn}: ${label} must have a positive coefficient`);
    }
    return {
      a: readProgramVector(fn, mono.powers, `${label}.powers`, { length: n }),
      b: Math.log(mono.coef),
    };
  };
  const posynomial = (p: unknown, label: string): { a: number[]; b: number }[] => {
    if (!Array.isArray(p) || p.length === 0) {
      throw new TypeError(`${fn}: ${label} must be a non-empty array of monomials`);
    }
    return p.map((m: Monomial, k) => logOf(m, `${label}[${k}]`));
  };

  // Variables: y (n), epigraph t of the log objective, then one u per term of a sum.
  interface Row {
    y: number[];
    t: number;
    u: [number, number][];
    c: number;
  }
  const eq: Row[] = [];
  const ineq: Row[] = [];
  const exp: Row[] = [];
  let extra = 0;
  const zeros = new Array<number>(n).fill(0);
  /** log Σ exp(aₖ.y + bₖ - bound) ≤ 0, where the bound is affine in (y, t). */
  const logSum = (
    terms: { a: number[]; b: number }[],
    bound: { a: number[]; b: number; t: number }
  ): void => {
    const shifted = terms.map((m) => ({
      y: m.a.map((v, j) => v - bound.a[j]),
      t: -bound.t,
      c: m.b - bound.b,
    }));
    if (shifted.length === 1) {
      const m = shifted[0];
      ineq.push({ y: m.y.map((v) => 0 - v), t: 0 - m.t, u: [], c: 0 - m.c });
      return;
    }
    const ids = shifted.map(() => extra++);
    shifted.forEach((m, k) => {
      exp.push({ y: m.y, t: m.t, u: [], c: m.c });
      exp.push({ y: zeros, t: 0, u: [], c: 1 });
      exp.push({ y: zeros, t: 0, u: [[ids[k], 1]], c: 0 });
    });
    ineq.push({ y: zeros, t: 0, u: ids.map((i): [number, number] => [i, -1]), c: 1 });
  };
  const objectiveTerms = posynomial(objective, 'objective');
  logSum(objectiveTerms, { a: zeros, b: 0, t: 1 });
  if (!Array.isArray(constraints)) throw new TypeError(`${fn}: constraints must be an array`);
  constraints.forEach((con: GeometricConstraint, i) => {
    const label = `constraints[${i}]`;
    if (typeof con === 'object' && con !== null && 'posynomial' in con) {
      const bound = logOf(con.atMost ?? 1, `${label}.atMost`);
      logSum(posynomial(con.posynomial, `${label}.posynomial`), { ...bound, t: 0 });
    } else if (typeof con === 'object' && con !== null && 'monomial' in con) {
      const l = logOf(con.monomial, `${label}.monomial`);
      const r = logOf(con.equals, `${label}.equals`);
      eq.push({ y: l.a.map((v, j) => v - r.a[j]), t: 0, u: [], c: l.b - r.b });
    } else {
      throw new TypeError(`${fn}: ${label} must have a posynomial or a monomial`);
    }
  });
  const size = n + 1 + extra;
  const rows = [...eq, ...ineq, ...exp];
  const cones: ConeBlock[] = [
    { kind: 'zero', dim: eq.length },
    { kind: 'nonneg', dim: ineq.length },
    ...Array.from({ length: exp.length / 3 }, (): ConeBlock => ({ kind: 'exp' })),
  ];
  const r = solveConicProgram(
    {
      q: Array.from({ length: size }, (_, j) => (j === n ? 1 : 0)),
      A: rows.map((row) => {
        const out = new Array<number>(size).fill(0);
        row.y.forEach((v, j) => (out[j] = 0 - v));
        out[n] = 0 - row.t;
        for (const [k, v] of row.u) out[n + 1 + k] = 0 - v;
        return out;
      }),
      b: rows.map((row) => row.c),
      cones,
    },
    opts
  );
  const success = r.status === 'optimal';
  const x = success ? r.x.slice(0, n).map(Math.exp) : new Array<number>(n).fill(NaN);
  const fun = success
    ? objectiveTerms.reduce((s, m) => s + Math.exp(m.a.reduce((e, v, j) => e + v * r.x[j], m.b)), 0)
    : { infeasible: Infinity, unbounded: 0, 'iteration-limit': NaN, optimal: NaN }[r.status];
  return { x, fun, success, status: r.status, nit: r.iterations };
}
