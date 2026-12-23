/**
 * Minimax and goal attainment problems (MATLAB `fminimax` and `fgoalattain`). Both add one
 * variable that bounds the objectives and solve the smooth problem with `fmincon`.
 *
 * @packageDocumentation
 */

import { fmincon, type FminconOptions } from '../optimize/constrained-solvers.js';
import {
  LinearConstraint,
  NonlinearConstraint,
  scalarConstraints,
  type ConstraintInput,
} from '../optimize/constraint-objects.js';
import type { LagrangeMultipliers, SciPyConstraint } from '../optimize/results.js';
import {
  assertKnownOptions,
  assertOptCallable,
  assertOptFiniteVector,
  toNumberArray,
} from '../optimize/validation.js';
import { readLinearConstraints, readProgramVector, type ProgramVector } from './program-inputs.js';

/** Constraints and settings of {@link fminimax} and {@link fgoalattain}. */
export interface VectorObjectiveOptions extends Omit<
  FminconOptions,
  'bounds' | 'eq' | 'ineq' | 'grad' | 'hess'
> {
  /** Jacobian of the objective vector, one row per objective (default: finite differences). */
  jac?: (x: number[]) => number[][];
}

/** Options of {@link fminimax}. */
export interface FminimaxOptions extends VectorObjectiveOptions {
  /** The first `absoluteMaxObjectiveCount` objectives count with their absolute value (default 0). */
  absoluteMaxObjectiveCount?: number;
}

/** Options of {@link fgoalattain}. */
export interface FgoalattainOptions extends VectorObjectiveOptions {
  /**
   * The first `equalityGoalCount` objectives must be near their goals from both sides
   * (default 0).
   */
  equalityGoalCount?: number;
}

/** Fields shared by the results of {@link fminimax} and {@link fgoalattain}. */
export interface VectorObjectiveResult {
  /** Solution. */
  x: number[];
  /** Objective vector at `x`. */
  fval: number[];
  /** Whether the first-order conditions hold at a feasible `x`. */
  success: boolean;
  /** MATLAB exit flag: 1 solved, 0 iteration limit, -2 no feasible point found. */
  exitflag: number;
  /** Largest constraint violation. */
  maxcv: number;
  /**
   * Multiplier of each objective (weights of an equivalent weighted sum; they sum to 1 for
   * {@link fminimax}).
   */
  objectiveMultipliers: number[];
  /** Multipliers of the other constraints: `eq`, `ineq` and the bounds. */
  lambda: LagrangeMultipliers;
  /** Iterations. */
  nit: number;
  /** Evaluations of the objective vector. */
  nfev: number;
}

/** Result of {@link fminimax}. */
export interface FminimaxResult extends VectorObjectiveResult {
  /** The minimized maximum. */
  maxfval: number;
}

/** Result of {@link fgoalattain}. */
export interface FgoalattainResult extends VectorObjectiveResult {
  /** Smallest `γ` with `F(x) - weight·γ ≤ goal`; negative when every goal is overachieved. */
  attainfactor: number;
}

const SHARED_KEYS = [
  'A',
  'b',
  'Aeq',
  'beq',
  'lb',
  'ub',
  'nonlcon',
  'constraints',
  'jac',
  'algorithm',
  'tol',
  'maxIter',
] as const;
const MINIMAX_ALLOWED = new Set<string>([...SHARED_KEYS, 'absoluteMaxObjectiveCount']);
const GOAL_ALLOWED = new Set<string>([...SHARED_KEYS, 'equalityGoalCount']);

/** One bound `sign · F_i(x) - weight · γ ≤ limit`. */
interface AttainmentRow {
  objective: number;
  sign: 1 | -1;
  weight: number;
  limit: number;
}

/** Extend the user constraints with the extra last variable `γ`, on which they do not depend. */
function liftConstraints(
  fn: string,
  opts: VectorObjectiveOptions,
  x0: number[]
): SciPyConstraint[] {
  const n = x0.length;
  const list: ConstraintInput[] = opts.constraints === undefined ? [] : [opts.constraints].flat(1);
  if (opts.nonlcon) {
    assertOptCallable(fn, opts.nonlcon, 'nonlcon');
    const { nonlcon } = opts;
    const sample = nonlcon(x0.slice());
    const add = (key: 'c' | 'ceq', gradKey: 'gradC' | 'gradCeq'): void => {
      const count = sample[key]?.length ?? 0;
      if (count === 0) return;
      const rows = (x: number[]): number[][] => nonlcon(x)[gradKey]!;
      list.push(
        new NonlinearConstraint(
          (x) => nonlcon(x)[key]!,
          key === 'c' ? -Infinity : 0,
          0,
          sample[gradKey] ? { jac: rows } : {}
        )
      );
    };
    add('c', 'gradC');
    add('ceq', 'gradCeq');
  }
  return list
    .flatMap((c): SciPyConstraint[] =>
      c instanceof LinearConstraint || c instanceof NonlinearConstraint
        ? scalarConstraints(c, x0)
        : [c]
    )
    .map((c) => {
      const { jac } = c;
      return {
        type: c.type,
        fun: (v) => c.fun(v.slice(0, n)),
        ...(jac
          ? {
              jac: (v: number[]): number[] | number[][] => {
                const J = jac(v.slice(0, n));
                return isRows(J) ? J.map((row) => [...row, 0]) : [...J, 0];
              },
            }
          : {}),
      };
    });
}

const isRows = (J: number[] | number[][]): J is number[][] => Array.isArray(J[0]);

/** Minimize `γ` over the attainment rows and the user constraints. */
function solveAttainment(
  fn: string,
  F: (x: number[]) => number[],
  start: number[],
  rows: readonly AttainmentRow[],
  opts: VectorObjectiveOptions,
  counts: { nfev: number }
): { result: VectorObjectiveResult; gamma: number } {
  const n = start.length;
  // Objective vector and Jacobian of the last point; each row of a point uses the same pair.
  let atX: number[] | null = null;
  let value: number[] = [];
  let slopes: number[][] | null = null;
  const load = (v: number[]): void => {
    if (atX && atX.every((e, i) => e === v[i])) return;
    atX = v.slice(0, n);
    value = F(atX);
    slopes = null;
  };
  const jacobian = (v: number[]): number[][] => {
    load(v);
    if (!slopes) {
      const x = v.slice(0, n);
      if (opts.jac) {
        slopes = opts.jac(x);
        if (slopes.length !== value.length || slopes.some((r) => r.length !== n)) {
          throw new RangeError(`${fn}: jac must return ${value.length} rows of ${n} entries`);
        }
      } else {
        const h = x.map((e) => Math.cbrt(Number.EPSILON) * Math.max(1, Math.abs(e)));
        const cols = x.map((_, j) => {
          const at = (d: number): number[] => F(x.map((e, k) => (k === j ? e + d : e)));
          const up = at(h[j]);
          const down = at(-h[j]);
          return up.map((e, i) => (e - down[i]) / (2 * h[j]));
        });
        slopes = value.map((_, i) => cols.map((c) => c[i]));
      }
    }
    return slopes;
  };
  const attain: SciPyConstraint[] = rows.map((r) => ({
    type: 'ineq',
    fun: (v) => {
      load(v);
      return r.limit + r.weight * v[n] - r.sign * value[r.objective];
    },
    jac: (v) => [...jacobian(v)[r.objective].map((d) => -r.sign * d), r.weight],
  }));
  const cons = readLinearConstraints(fn, n, opts);
  load(start);
  const gamma0 = Math.max(
    ...rows
      .filter((r) => r.weight !== 0)
      .map((r) => (r.sign * value[r.objective] - r.limit) / Math.abs(r.weight)),
    rows.every((r) => r.weight === 0) ? 0 : -Infinity
  );
  const r = fmincon((v) => v[n], [...start, gamma0], {
    A: cons.A.map((row) => [...row, 0]),
    b: cons.b,
    Aeq: cons.Aeq.map((row) => [...row, 0]),
    beq: cons.beq,
    lb: [...cons.lb, -Infinity],
    ub: [...cons.ub, Infinity],
    constraints: [...attain, ...liftConstraints(fn, opts, start)],
    grad: (v) => v.map((_, j) => (j === n ? 1 : 0)),
    algorithm: opts.algorithm,
    tol: opts.tol ?? 1e-10,
    maxIter: opts.maxIter ?? 400,
  });
  const x = r.x.slice(0, n);
  const ineq = r.lagrangeMultipliers?.ineq ?? attain.map(() => NaN);
  const weights = new Array<number>(value.length).fill(0);
  rows.forEach((row, i) => (weights[row.objective] += row.sign * ineq[i]));
  const maxcv = r.maxcv ?? 0;
  return {
    gamma: r.x[n],
    result: {
      x,
      fval: F(x),
      success: r.success,
      exitflag: r.success ? 1 : maxcv > 1e-6 ? -2 : 0,
      maxcv,
      objectiveMultipliers: weights,
      lambda: {
        eq: r.lagrangeMultipliers?.eq ?? [],
        ineq: ineq.slice(rows.length),
        lower: r.lagrangeMultipliers?.lower.slice(0, n) ?? [],
        upper: r.lagrangeMultipliers?.upper.slice(0, n) ?? [],
      },
      nit: r.nit,
      nfev: counts.nfev,
    },
  };
}

function vectorObjective(
  fn: string,
  fun: (x: number[]) => number[],
  x0: readonly number[]
): { F: (x: number[]) => number[]; start: number[]; m: number; counts: { nfev: number } } {
  assertOptCallable(fn, fun, 'fun');
  const start = assertOptFiniteVector(fn, x0, 'x0');
  const counts = { nfev: 0 };
  const F = (x: number[]): number[] => {
    counts.nfev++;
    return toNumberArray(fn, fun(x.slice()), 'fun(x)');
  };
  const first = F(start);
  if (first.length === 0 || !first.every(Number.isFinite)) {
    throw new RangeError(`${fn}: fun(x0) must be a non-empty vector of finite numbers`);
  }
  return { F, start, m: first.length, counts };
}

function readCount(fn: string, name: string, v: number | undefined, m: number): number {
  const count = v ?? 0;
  if (!Number.isInteger(count) || count < 0 || count > m) {
    throw new RangeError(`${fn}: ${name} must be an integer from 0 to ${m}`);
  }
  return count;
}

/**
 * Minimize the largest of several objectives, as MATLAB `fminimax`:
 * `min over x of max over i of F_i(x)`, subject to linear and nonlinear constraints.
 *
 * @param fun - Returns the vector of objectives.
 * @param x0 - Start point.
 * @param opts - Constraints, Jacobian and solver settings.
 * @returns Solution, objective vector and its maximum.
 * @throws TypeError For an unknown option.
 * @example
 * fminimax((x) => [x[0] ** 2, (x[0] - 2) ** 2], [0]).x; // [1]
 */
export function fminimax(
  fun: (x: number[]) => number[],
  x0: readonly number[],
  opts: FminimaxOptions = {}
): FminimaxResult {
  const fn = 'fminimax';
  assertKnownOptions(fn, opts, MINIMAX_ALLOWED);
  const { F, start, m, counts } = vectorObjective(fn, fun, x0);
  const both = readCount(fn, 'absoluteMaxObjectiveCount', opts.absoluteMaxObjectiveCount, m);
  const rows = Array.from({ length: m }, (_, i) =>
    (i < both ? ([1, -1] as const) : ([1] as const)).map((sign): AttainmentRow => ({
      objective: i,
      sign,
      weight: 1,
      limit: 0,
    }))
  ).flat();
  const { result } = solveAttainment(fn, F, start, rows, opts, counts);
  const maxfval = Math.max(...result.fval.map((v, i) => (i < both ? Math.abs(v) : v)));
  return { ...result, maxfval };
}

/**
 * Goal attainment, as MATLAB `fgoalattain`: minimize `γ` such that
 * `F_i(x) - weight_i γ ≤ goal_i`, subject to linear and nonlinear constraints.
 *
 * A zero weight makes a goal a hard limit. A negative weight turns the direction round, so
 * that `F_i` should be at least the goal, as in MATLAB.
 *
 * @param fun - Returns the vector of objectives.
 * @param x0 - Start point.
 * @param goal - Goal of each objective.
 * @param weight - Weight of each goal, or one weight for all.
 * @param opts - Constraints, Jacobian and solver settings.
 * @returns Solution, objective vector and attainment factor.
 * @example
 * // Two goals that conflict: both miss by the same amount
 * fgoalattain((x) => [x[0] ** 2, (x[0] - 2) ** 2], [0.5], [0, 0], [1, 1]).attainfactor; // 1
 */
export function fgoalattain(
  fun: (x: number[]) => number[],
  x0: readonly number[],
  goal: ProgramVector,
  weight: ProgramVector | number,
  opts: FgoalattainOptions = {}
): FgoalattainResult {
  const fn = 'fgoalattain';
  assertKnownOptions(fn, opts, GOAL_ALLOWED);
  const { F, start, m, counts } = vectorObjective(fn, fun, x0);
  const goals = readProgramVector(fn, goal, 'goal', { length: m });
  const weights = readProgramVector(
    fn,
    typeof weight === 'number' ? new Array<number>(m).fill(weight) : weight,
    'weight',
    { length: m }
  );
  if (weights.every((w) => w === 0)) throw new RangeError(`${fn}: every weight is zero`);
  const near = readCount(fn, 'equalityGoalCount', opts.equalityGoalCount, m);
  const rows = goals.flatMap((g, i): AttainmentRow[] => {
    const w = weights[i];
    const upper: AttainmentRow = { objective: i, sign: 1, weight: Math.abs(w), limit: g };
    const lower: AttainmentRow = { objective: i, sign: -1, weight: Math.abs(w), limit: -g };
    if (i < near) return [upper, lower];
    return [w < 0 ? lower : upper];
  });
  const { result, gamma } = solveAttainment(fn, F, start, rows, opts, counts);
  return { ...result, attainfactor: gamma };
}
