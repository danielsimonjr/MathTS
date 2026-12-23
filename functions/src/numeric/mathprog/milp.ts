/**
 * Mixed-integer linear programming: SciPy `milp` and MATLAB `intlinprog` interfaces over the
 * branch and bound of `branch-and-bound.ts`.
 *
 * @packageDocumentation
 */

import { Bounds, LinearConstraint } from '../optimize/constraint-objects.js';
import {
  assertKnownOptions,
  normalizeBounds,
  type BoxBoundsInput,
} from '../optimize/validation.js';
import {
  solveMixedInteger,
  type MixedIntegerSolution,
  type VariableKind,
} from './branch-and-bound.js';
import { IntegerConstraint } from './integer-constraint.js';
import {
  readLinearConstraints,
  readProgramVector,
  type LinearConstraintFields,
  type ProgramVector,
} from './program-inputs.js';

/** Limits shared by {@link milp} and {@link intlinprog}. */
export interface MipLimits {
  /** Most branch-and-bound nodes (default: no limit). */
  nodeLimit?: number;
  /** Time limit in seconds (default: no limit). */
  timeLimit?: number;
  /**
   * Relative gap at which the search may stop (default `0`: the result is proven optimal;
   * SciPy's own default is `1e-4`).
   */
  mipRelGap?: number;
}

/** Options of {@link milp}. */
export interface MilpOptions extends MipLimits {
  /**
   * Kind of each variable, or one code for all: 0 continuous (default), 1 integer,
   * 2 semi-continuous, 3 semi-integer.
   */
  integrality?: VariableKind | readonly VariableKind[];
  /** Variable bounds (default `x ≥ 0`): a `Bounds` object, `[lo, hi]` pairs or `{ lb, ub }`. */
  bounds?: Bounds | BoxBoundsInput;
  /** One or more `LinearConstraint` objects. */
  constraints?: LinearConstraint | readonly LinearConstraint[];
}

/** Result of {@link milp} and {@link intlinprog}. */
export interface MilpResult {
  /** Best integral point; `NaN` entries when none was found. */
  x: number[];
  /** Objective value at `x`. */
  fun: number;
  /** Whether `x` is proven optimal (within `mipRelGap`). */
  success: boolean;
  /** Why the solver ended. */
  status: MixedIntegerSolution['status'];
  /** Explanation of `status`. */
  message: string;
  /** Branch-and-bound nodes solved. */
  mipNodeCount: number;
  /** Proven lower bound on the optimal objective value. */
  mipDualBound: number;
  /** Relative gap `|fun - bound| / |fun|` (`NaN` without a point). */
  mipGap: number;
}

/** Result of {@link intlinprog}: a {@link MilpResult} with the MATLAB exit flag. */
export interface IntlinprogResult extends MilpResult {
  /** 1 optimal, 2 stopped early with a feasible point, 0 stopped without one, -2 infeasible, -3 unbounded. */
  exitflag: number;
}

const LIMIT_KEYS = ['nodeLimit', 'timeLimit', 'mipRelGap'] as const;
const MILP_ALLOWED = new Set<string>(['integrality', 'bounds', 'constraints', ...LIMIT_KEYS]);
const INTLINPROG_ALLOWED = new Set<string>([
  'A',
  'b',
  'Aeq',
  'beq',
  'lb',
  'ub',
  'x0',
  ...LIMIT_KEYS,
]);

const MESSAGES: Record<MixedIntegerSolution['status'], string> = {
  optimal: 'Optimal solution found.',
  infeasible: 'The problem is infeasible.',
  unbounded: 'The problem is unbounded.',
  'node-limit': 'The node limit was reached.',
  'time-limit': 'The time limit was reached.',
  'iteration-limit': 'The simplex pivot limit was reached.',
};

function checkLimits(fn: string, opts: MipLimits): void {
  for (const key of LIMIT_KEYS) {
    const v = opts[key];
    if (v !== undefined && (typeof v !== 'number' || !(v >= 0))) {
      throw new RangeError(`${fn}: ${key} must be a non-negative number`);
    }
  }
}

function toResult(n: number, r: MixedIntegerSolution): MilpResult {
  const gap = Math.abs(r.fun - r.bound);
  return {
    x: r.x ?? new Array<number>(n).fill(NaN),
    fun: r.fun,
    success: r.status === 'optimal',
    status: r.status,
    message: MESSAGES[r.status],
    mipNodeCount: r.nodes,
    mipDualBound: r.bound,
    mipGap: gap === 0 ? 0 : gap / Math.abs(r.fun),
  };
}

/**
 * Mixed-integer linear programming, as `scipy.optimize.milp`: minimize `cᵀx` subject to
 * `lb ≤ A x ≤ ub` rows and variable bounds, with integer, semi-continuous and semi-integer
 * variables.
 *
 * @param c - Objective coefficients.
 * @param opts - Integrality, bounds (default `x ≥ 0`), constraints and limits.
 * @returns Best point with the proven bound.
 * @throws TypeError For an unknown option or a wrong input type.
 * @example
 * // max x + y, 2x + 2y ≤ 3, x and y integers: the relaxation gives 1.5, the integers 1
 * milp([-1, -1], { integrality: 1, constraints: new LinearConstraint([[2, 2]], -Infinity, 3) }).fun; // -1
 */
export function milp(c: ProgramVector, opts: MilpOptions = {}): MilpResult {
  const fn = 'milp';
  assertKnownOptions(fn, opts, MILP_ALLOWED);
  checkLimits(fn, opts);
  const cost = readProgramVector(fn, c, 'c');
  const n = cost.length;
  const codes = opts.integrality ?? 0;
  const kind = typeof codes === 'number' ? new Array<VariableKind>(n).fill(codes) : codes.slice();
  if (kind.length !== n) throw new RangeError(`${fn}: integrality must have ${n} entries`);
  for (const k of kind) {
    if (k !== 0 && k !== 1 && k !== 2 && k !== 3) {
      throw new RangeError(`${fn}: integrality codes are 0, 1, 2 and 3, got ${String(k)}`);
    }
  }
  const box: [number, number][] =
    opts.bounds instanceof Bounds
      ? opts.bounds.toPairs(n)
      : (normalizeBounds(fn, opts.bounds, n) ??
        Array.from({ length: n }, (): [number, number] => [0, Infinity]));
  const list = opts.constraints === undefined ? [] : [opts.constraints].flat(1);
  const A: number[][] = [];
  const rowLo: number[] = [];
  const rowHi: number[] = [];
  for (const item of list) {
    if (!(item instanceof LinearConstraint)) {
      throw new TypeError(`${fn}: constraints must be LinearConstraint objects`);
    }
    if (item.A[0].length !== n) {
      throw new RangeError(
        `${fn}: a constraint has ${item.A[0].length} columns for ${n} variables`
      );
    }
    A.push(...item.A);
    rowLo.push(...item.lb);
    rowHi.push(...item.ub);
  }
  const lp = { c: cost, A, rowLo, rowHi, lb: box.map((p) => p[0]), ub: box.map((p) => p[1]) };
  kind.forEach((k, j) => {
    if (k >= 2 && !Number.isFinite(lp.ub[j])) {
      throw new RangeError(`${fn}: semi-continuous variable ${j} needs a finite upper bound`);
    }
  });
  return toResult(n, solveMixedInteger(lp, kind, opts));
}

/** Constraints, start point and limits of {@link intlinprog}. */
export interface IntlinprogOptions extends LinearConstraintFields, MipLimits {
  /** Start point; when it is feasible it bounds the search from the start. */
  x0?: ProgramVector;
}

/**
 * Mixed-integer linear programming with the arguments of MATLAB `intlinprog`: minimize `fᵀx`
 * subject to `A x ≤ b`, `Aeq x = beq`, `lb ≤ x ≤ ub` and `x[j]` integer for `j` in `intcon`.
 *
 * Differences from MATLAB: `intcon` holds zero-based indices, and the constraints are named
 * fields. As in MATLAB, a variable without bounds is free.
 *
 * @param f - Objective coefficients.
 * @param intcon - Zero-based indices of the integer variables, or an `integerConstraint` with
 *   semicontinuous and semi-integer variables.
 * @param opts - Constraints, start point and limits.
 * @returns Best point with the MATLAB exit flag.
 * @example
 * // min 8x₁ + x₂, x₂ integer, x₁ + 2x₂ ≥ -14, -4x₁ - x₂ ≤ -33, 2x₁ + x₂ ≤ 20
 * intlinprog([8, 1], [1], { A: [[-1, -2], [-4, -1], [2, 1]], b: [14, -33, 20] }).x; // [6.5, 7]
 */
export function intlinprog(
  f: ProgramVector,
  intcon: readonly number[] | IntegerConstraint,
  opts: IntlinprogOptions = {}
): IntlinprogResult {
  const fn = 'intlinprog';
  assertKnownOptions(fn, opts, INTLINPROG_ALLOWED);
  checkLimits(fn, opts);
  const cost = readProgramVector(fn, f, 'f');
  const n = cost.length;
  let groups: readonly (readonly [readonly number[], VariableKind])[];
  if (intcon instanceof IntegerConstraint) {
    groups = [
      [intcon.integer, 1],
      [intcon.semiContinuous, 2],
      [intcon.semiInteger, 3],
    ];
  } else if (Array.isArray(intcon)) groups = [[intcon, 1]];
  else throw new TypeError(`${fn}: intcon must be an array of indices or an integerConstraint`);
  const kind = new Array<VariableKind>(n).fill(0);
  const cons = readLinearConstraints(fn, n, opts);
  for (const [list, code] of groups) {
    for (const j of list) {
      if (!Number.isInteger(j) || j < 0 || j >= n) {
        throw new RangeError(`${fn}: intcon index ${String(j)} is not in 0..${n - 1}`);
      }
      if (code >= 2 && !Number.isFinite(cons.ub[j])) {
        throw new RangeError(`${fn}: semicontinuous variable ${j} needs a finite upper bound`);
      }
      kind[j] = code;
    }
  }
  const r = solveMixedInteger(
    {
      c: cost,
      A: [...cons.A, ...cons.Aeq],
      rowLo: [...cons.A.map(() => -Infinity), ...cons.beq],
      rowHi: [...cons.b, ...cons.beq],
      lb: cons.lb,
      ub: cons.ub,
    },
    kind,
    {
      nodeLimit: opts.nodeLimit,
      timeLimit: opts.timeLimit,
      mipRelGap: opts.mipRelGap,
      ...(opts.x0 === undefined
        ? {}
        : { start: readProgramVector(fn, opts.x0, 'x0', { length: n }) }),
    }
  );
  const exitflag =
    r.status === 'optimal'
      ? 1
      : r.status === 'infeasible'
        ? -2
        : r.status === 'unbounded'
          ? -3
          : r.x
            ? 2
            : 0;
  return { ...toResult(n, r), exitflag };
}
