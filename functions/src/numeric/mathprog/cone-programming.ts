/**
 * Conic programming front ends: MATLAB `coneprog` with `secondordercone`, and the Wolfram
 * Language matrix forms of ConicOptimization, SecondOrderConeOptimization and
 * SemidefiniteOptimization. All of them run the interior-point solver of `conic-solver.ts`.
 *
 * @packageDocumentation
 */

import { assertKnownOptions } from '../optimize/validation.js';
import { coneBlockSize, symmetricToVector, vectorToSymmetric, type ConeBlock } from './cones.js';
import { solveConicProgram, type ConicSolution, type ConicSolverOptions } from './conic-solver.js';
import {
  readLinearConstraints,
  readProgramMatrix,
  readProgramVector,
  readSymmetricMatrix,
  type LinearConstraintFields,
  type ProgramMatrix,
  type ProgramVector,
} from './program-inputs.js';
import type { ProgramMultipliers } from './qp-active-set.js';

const SOLVER_KEYS = ['tol', 'maxIter'] as const;

/** Rows `A x + s = b` with their cone, collected from the pieces of a problem. */
class RowCollector {
  readonly A: number[][] = [];
  readonly b: number[] = [];
  readonly cones: ConeBlock[] = [];

  /** Add `G x + g ∈ cone`; returns the offset of the first row. */
  add(G: readonly (readonly number[])[], g: readonly number[], cone: ConeBlock): number {
    const at = this.A.length;
    if (coneBlockSize(cone) !== G.length) throw new RangeError('conic rows do not match the cone');
    for (let i = 0; i < G.length; i++) {
      this.A.push(G[i].map((v) => 0 - v));
      this.b.push(g[i]);
    }
    if (G.length > 0) this.cones.push(cone);
    return at;
  }

  solve(q: readonly number[], opts: ConicSolverOptions): ConicSolution {
    return solveConicProgram({ q, A: this.A, b: this.b, cones: this.cones }, opts);
  }
}

/**
 * Second-order cone constraint `‖A x - b‖₂ ≤ dᵀx - gamma`, as the MATLAB object of this name.
 * Create it with {@link secondordercone}.
 */
export class SecondOrderConeConstraint {
  /** Matrix inside the norm. */
  readonly A: number[][];
  /** Vector inside the norm. */
  readonly b: number[];
  /** Linear bound on the norm. */
  readonly d: number[];
  /** Constant of the bound; the constraint is `‖A x - b‖ ≤ dᵀx - gamma`. */
  readonly gamma: number;

  /**
   * Create the constraint `‖A x - b‖₂ ≤ dᵀx - gamma`.
   *
   * @param A - Matrix with one column per variable.
   * @param b - Vector with one entry per row of `A`.
   * @param d - Vector with one entry per variable.
   * @param gamma - Real constant.
   */
  constructor(A: ProgramMatrix, b: ProgramVector, d: ProgramVector, gamma: number) {
    const fn = 'secondordercone';
    this.d = readProgramVector(fn, d, 'd');
    this.A = readProgramMatrix(fn, A, 'A', this.d.length);
    this.b = readProgramVector(fn, b, 'b', { length: this.A.length });
    if (typeof gamma !== 'number' || !Number.isFinite(gamma)) {
      throw new TypeError(`${fn}: gamma must be a finite number`);
    }
    this.gamma = gamma;
  }

  /** Value `‖A x - b‖ - (dᵀx - gamma)`; positive when `x` violates the constraint. */
  violation(x: readonly number[]): number {
    const r = this.A.map((row, i) => row.reduce((s, a, j) => s + a * x[j], -this.b[i]));
    return Math.hypot(...r) - (this.d.reduce((s, a, j) => s + a * x[j], 0) - this.gamma);
  }
}

/**
 * Create the second-order cone constraint `‖A x - b‖₂ ≤ dᵀx - gamma` (MATLAB
 * `secondordercone(A, bc, d, gamma)`).
 *
 * @param A - Matrix with one column per variable.
 * @param b - Vector with one entry per row of `A`.
 * @param d - Vector with one entry per variable.
 * @param gamma - Real constant.
 * @returns A constraint for {@link coneprog}.
 * @example
 * // ‖x‖ ≤ 1 in the plane
 * const ball = secondordercone([[1, 0], [0, 1]], [0, 0], [0, 0], -1);
 * coneprog([-1, -1], ball).x; // [0.7071, 0.7071]
 */
export function secondordercone(
  A: ProgramMatrix,
  b: ProgramVector,
  d: ProgramVector,
  gamma: number
): SecondOrderConeConstraint {
  return new SecondOrderConeConstraint(A, b, d, gamma);
}

/** Linear constraints, bounds and solver settings of {@link coneprog}. */
export interface ConeprogOptions extends LinearConstraintFields, ConicSolverOptions {}

/** Result of {@link coneprog}. */
export interface ConeprogResult {
  /** The minimizer (`NaN` entries when there is none). */
  x: number[];
  /** Objective value `fᵀx`. */
  fun: number;
  /** Whether `x` is the solution. */
  success: boolean;
  /** Why the solver ended. */
  status: ConicSolution['status'];
  /** MATLAB exit flag: 1 solved, 0 iteration limit, -2 infeasible, -3 unbounded. */
  exitflag: number;
  /**
   * Multipliers of the linear constraints and bounds, and one dual cone vector `[z₀, z₁…]`
   * per cone with `z₀ ≥ ‖z₁…‖`:
   * `f + Aᵀ·ineqlin + Aeqᵀ·eqlin - lower + upper - Σ (z₀ d + A_socᵀ z₁) = 0`.
   */
  lambda: ProgramMultipliers & { soc: number[][] };
  /** Interior-point iterations. */
  nit: number;
}

const CONEPROG_ALLOWED = new Set<string>(['A', 'b', 'Aeq', 'beq', 'lb', 'ub', ...SOLVER_KEYS]);
const EXIT = { optimal: 1, 'iteration-limit': 0, infeasible: -2, unbounded: -3 } as const;

/** Add linear constraints and bounds, and return a reader of their multipliers. */
function addLinear(
  rows: RowCollector,
  n: number,
  cons: ReturnType<typeof readLinearConstraints>
): (z: readonly number[]) => ProgramMultipliers {
  const unit = (j: number, v: number): number[] =>
    Array.from({ length: n }, (_, k) => (k === j ? v : 0));
  const eqAt = rows.add(
    cons.Aeq,
    cons.beq.map((v) => 0 - v),
    { kind: 'zero', dim: cons.Aeq.length }
  );
  const G: number[][] = [];
  const g: number[] = [];
  const at: ['ineqlin' | 'lower' | 'upper', number][] = [];
  cons.A.forEach((row, i) => {
    if (cons.b[i] === Infinity) return;
    G.push(row.map((v) => 0 - v));
    g.push(cons.b[i]);
    at.push(['ineqlin', i]);
  });
  for (let j = 0; j < n; j++) {
    if (cons.lb[j] !== -Infinity) {
      G.push(unit(j, 1));
      g.push(-cons.lb[j]);
      at.push(['lower', j]);
    }
    if (cons.ub[j] !== Infinity) {
      G.push(unit(j, -1));
      g.push(cons.ub[j]);
      at.push(['upper', j]);
    }
  }
  const ineqAt = rows.add(G, g, { kind: 'nonneg', dim: G.length });
  return (z) => {
    const out: ProgramMultipliers = {
      ineqlin: cons.A.map(() => 0),
      // Row `Aeq x - beq = 0` is stored as `-Aeq x + s = -beq`.
      eqlin: cons.Aeq.map((_, i) => 0 - z[eqAt + i]),
      lower: new Array<number>(n).fill(0),
      upper: new Array<number>(n).fill(0),
    };
    at.forEach(([group, i], k) => (out[group][i] = z[ineqAt + k]));
    return out;
  };
}

/**
 * Second-order cone programming, as MATLAB `coneprog`: minimize `fᵀx` subject to
 * `‖A_i x - b_i‖ ≤ d_iᵀx - gamma_i`, `A x ≤ b`, `Aeq x = beq` and `lb ≤ x ≤ ub`.
 *
 * @param f - Objective vector.
 * @param cones - One or more {@link secondordercone} constraints, or `[]`.
 * @param opts - Linear constraints, bounds, tolerance and iteration limit.
 * @returns Solution with exit flag and multipliers. An infeasible or unbounded problem is
 *   reported in `status`.
 */
export function coneprog(
  f: ProgramVector,
  cones: SecondOrderConeConstraint | readonly SecondOrderConeConstraint[],
  opts: ConeprogOptions = {}
): ConeprogResult {
  const fn = 'coneprog';
  assertKnownOptions(fn, opts, CONEPROG_ALLOWED);
  const c = readProgramVector(fn, f, 'f');
  const n = c.length;
  const rows = new RowCollector();
  const readLinear = addLinear(rows, n, readLinearConstraints(fn, n, opts));
  const list = [cones].flat(1);
  const at = list.map((cone) => {
    if (!(cone instanceof SecondOrderConeConstraint)) {
      throw new TypeError(`${fn}: cones must be made with secondordercone`);
    }
    if (cone.d.length !== n)
      throw new RangeError(`${fn}: a cone has ${cone.d.length} variables, expected ${n}`);
    return rows.add([cone.d, ...cone.A], [-cone.gamma, ...cone.b.map((v) => 0 - v)], {
      kind: 'soc',
      dim: cone.A.length + 1,
    });
  });
  const r = rows.solve(c, opts);
  const success = r.status === 'optimal';
  const z = success ? r.z : r.z.map(() => NaN);
  return {
    x: success ? r.x : c.map(() => NaN),
    fun: success ? r.primalObjective : r.status === 'iteration-limit' ? NaN : r.primalObjective,
    success,
    status: r.status,
    exitflag: EXIT[r.status],
    lambda: {
      ...readLinear(z),
      soc: at.map((o, i) => z.slice(o, o + list[i].A.length + 1)),
    },
    nit: r.iterations,
  };
}

/**
 * Cone names of the Wolfram Language for {@link conicOptimization}. The value
 * `v = a.x + b` of a constraint must satisfy:
 * - `'NonNegativeCone'`: `v ≥ 0`; `'ZeroCone'`: `v = 0` (an equality);
 * - `'NormCone'`: `‖(v₁, …, vₖ₋₁)‖ ≤ vₖ` (the bound comes last);
 * - `'SemidefiniteCone'`: `v` is a positive semidefinite matrix;
 * - `'ExponentialCone'`: `v₁ ≥ v₂ exp(v₃/v₂)`, `v₂ > 0`;
 * - `'DualExponentialCone'`: `v₁ ≥ -v₃ exp(v₂/v₃ - 1)`, `v₃ < 0`;
 * - `['PowerCone', α]`: `v₁^α v₂^(1-α) ≥ |v₃|`, `v₁, v₂ ≥ 0`;
 * - `['DualPowerCone', α]`: `(v₁/α)^α (v₂/(1-α))^(1-α) ≥ |v₃|`, `v₁, v₂ ≥ 0`.
 */
export type ConeSpecification =
  | 'NonNegativeCone'
  | 'ZeroCone'
  | 'NormCone'
  | 'SemidefiniteCone'
  | 'ExponentialCone'
  | 'DualExponentialCone'
  | readonly ['PowerCone' | 'DualPowerCone', number];

/** One constraint `a.x + b ∈ cone` of {@link conicOptimization}. */
export interface ConicConstraint {
  /**
   * Coefficients: a matrix with one column per variable. For `'SemidefiniteCone'`: one
   * symmetric matrix per variable.
   */
  a: ProgramMatrix | readonly ProgramMatrix[];
  /** Constant: a vector; for `'SemidefiniteCone'` a symmetric matrix. Default zero. */
  b?: ProgramVector | ProgramMatrix;
  /** The cone (default `'NonNegativeCone'`). */
  cone?: ConeSpecification;
}

/** Result of the conic optimization functions with Wolfram names. */
export interface ConicOptimizationResult {
  /** The minimizer (`NaN` entries when there is none). */
  x: number[];
  /** Minimum value; `Infinity` for an infeasible and `-Infinity` for an unbounded problem. */
  fun: number;
  /** Maximum of the dual problem; equals `fun` at a solution. */
  dualMaximum: number;
  /** Whether `x` is the solution. */
  success: boolean;
  /** Why the solver ended. */
  status: ConicSolution['status'];
  /** Value `a.x + b` of each constraint, in input order. */
  slack: (number[] | number[][])[];
  /** Dual variable of each constraint in the dual cone, in input order and shape. */
  dual: (number[] | number[][])[];
  /** Interior-point iterations. */
  nit: number;
}

/** One constraint compiled to solver rows, with the map from solver rows back to the input. */
interface CompiledCone {
  G: number[][];
  g: number[];
  cone: ConeBlock;
  slack: (s: readonly number[]) => number[] | number[][];
  dual: (z: readonly number[]) => number[] | number[][];
}

function compileCone(fn: string, c: ConicConstraint, n: number, label: string): CompiledCone {
  const spec = c.cone ?? 'NonNegativeCone';
  const name = typeof spec === 'string' ? spec : spec[0];
  if (name === 'SemidefiniteCone') {
    const mats = c.a as readonly unknown[];
    if (!Array.isArray(mats) || mats.length !== n) {
      throw new RangeError(`${fn}: ${label}.a must hold one symmetric matrix per variable (${n})`);
    }
    const first: unknown = mats[0];
    const order = Array.isArray(first) ? first.length : (first as { size(): number[] }).size()[0];
    const cols = mats.map((M, j) =>
      symmetricToVector(readSymmetricMatrix(fn, M, `${label}.a[${j}]`, order, true))
    );
    const g =
      c.b === undefined
        ? new Array<number>((order * (order + 1)) / 2).fill(0)
        : symmetricToVector(readSymmetricMatrix(fn, c.b, `${label}.b`, order, true));
    const back = (v: readonly number[]): number[][] => vectorToSymmetric(v, order);
    return {
      G: g.map((_, i) => cols.map((col) => col[i])),
      g,
      cone: { kind: 'psd', order },
      slack: back,
      dual: back,
    };
  }
  const A = readProgramMatrix(fn, c.a, `${label}.a`, n);
  const m = A.length;
  const b =
    c.b === undefined
      ? new Array<number>(m).fill(0)
      : readProgramVector(fn, c.b, `${label}.b`, { length: m });
  // Solver row k is `scale[k]` times input row `order[k]`.
  const mapped = (order: number[], scale: number[], cone: ConeBlock): CompiledCone => {
    if (order.length !== m) {
      throw new RangeError(`${fn}: ${label} needs ${order.length} rows for ${name}, got ${m}`);
    }
    const unmap = (v: readonly number[], f: (s: number) => number): number[] => {
      const out = new Array<number>(m);
      order.forEach((i, k) => (out[i] = v[k] * f(scale[k])));
      return out;
    };
    return {
      G: order.map((i, k) => A[i].map((v) => v * scale[k])),
      g: order.map((i, k) => b[i] * scale[k]),
      cone,
      slack: (s) => unmap(s, (t) => 1 / t),
      dual: (z) => unmap(z, (t) => t),
    };
  };
  const same = Array.from({ length: m }, (_, i) => i);
  const ones = new Array<number>(m).fill(1);
  switch (name) {
    case 'NonNegativeCone':
      return mapped(same, ones, { kind: 'nonneg', dim: m });
    case 'ZeroCone':
      return mapped(same, ones, { kind: 'zero', dim: m });
    case 'NormCone':
      return mapped([m - 1, ...same.slice(0, -1)], ones, { kind: 'soc', dim: m });
    case 'ExponentialCone':
      return mapped([2, 1, 0], [1, 1, 1], { kind: 'exp' });
    case 'DualExponentialCone':
      // (v₁, v₂, v₃) is in the dual cone when (-v₂, -v₃, e v₁) is in the primal one.
      return mapped([1, 2, 0], [-1, -1, Math.E], { kind: 'exp' });
    case 'PowerCone':
    case 'DualPowerCone': {
      const alpha = spec[1];
      if (typeof alpha !== 'number' || !(alpha > 0 && alpha < 1)) {
        throw new RangeError(`${fn}: the power cone parameter must be in (0, 1)`);
      }
      const scale = name === 'PowerCone' ? [1, 1, 1] : [1 / alpha, 1 / (1 - alpha), 1];
      return mapped([0, 1, 2], scale, { kind: 'pow', alpha });
    }
    default:
      throw new TypeError(`${fn}: unknown cone "${String(name)}"`);
  }
}

function runConic(
  fn: string,
  c: ProgramVector,
  constraints: readonly ConicConstraint[],
  opts: ConicSolverOptions
): ConicOptimizationResult {
  assertKnownOptions(fn, opts, new Set<string>(SOLVER_KEYS));
  const q = readProgramVector(fn, c, 'c');
  const rows = new RowCollector();
  const parts = constraints.map((con, i) => {
    if (typeof con !== 'object' || con === null) {
      throw new TypeError(`${fn}: constraint ${i} must be an object { a, b, cone }`);
    }
    const part = compileCone(fn, con, q.length, `constraints[${i}]`);
    return { part, at: rows.add(part.G, part.g, part.cone) };
  });
  const r = rows.solve(q, opts);
  const success = r.status === 'optimal';
  const cut = (v: number[], at: number, part: CompiledCone): number[] =>
    v.slice(at, at + part.G.length).map((e) => (success ? e : NaN));
  return {
    x: success ? r.x : q.map(() => NaN),
    fun: r.status === 'iteration-limit' ? NaN : r.primalObjective,
    dualMaximum: r.status === 'iteration-limit' ? NaN : r.dualObjective,
    success,
    status: r.status,
    slack: parts.map(({ part, at }) => part.slack(cut(r.s, at, part))),
    dual: parts.map(({ part, at }) => part.dual(cut(r.z, at, part))),
    nit: r.iterations,
  };
}

/**
 * Linear objective over an intersection of cones, as Wolfram `ConicOptimization[c, cons]`:
 * minimize `c.x` subject to `aⱼ.x + bⱼ ∈ κⱼ`. See {@link ConeSpecification} for the cones.
 *
 * @param c - Objective vector.
 * @param constraints - The constraints; use the cone `'ZeroCone'` for an equality.
 * @param opts - Tolerance and iteration limit.
 * @returns Minimum, minimizer, slacks and duals.
 * @example
 * // min x with x ≥ exp(1): v = (x, 1, 1) in the exponential cone
 * conicOptimization([1], [{ a: [[1], [0], [0]], b: [0, 1, 1], cone: 'ExponentialCone' }]).fun; // 2.71828…
 */
export function conicOptimization(
  c: ProgramVector,
  constraints: readonly ConicConstraint[],
  opts: ConicSolverOptions = {}
): ConicOptimizationResult {
  if (!Array.isArray(constraints)) {
    throw new TypeError('conicOptimization: constraints must be an array');
  }
  return runConic('conicOptimization', c, constraints, opts);
}

/** Equality constraint `aeq.x + beq = 0` of the Wolfram matrix forms. */
export interface AffineEquality {
  /** Coefficient matrix. */
  aeq: ProgramMatrix;
  /** Constant vector (default zero). */
  beq?: ProgramVector;
}

const equalityCone = (eq: AffineEquality | undefined): ConicConstraint[] =>
  eq ? [{ a: eq.aeq, b: eq.beq, cone: 'ZeroCone' }] : [];

/** One constraint `‖a.x + b‖ ≤ alpha.x + beta` of {@link secondOrderConeOptimization}. */
export interface NormConstraint {
  /** Matrix inside the norm. */
  a: ProgramMatrix;
  /** Vector inside the norm. */
  b: ProgramVector;
  /** Linear part of the bound. */
  alpha: ProgramVector;
  /** Constant part of the bound. */
  beta: number;
}

/**
 * Second-order cone optimization, as Wolfram `SecondOrderConeOptimization`: minimize `c.x`
 * subject to `‖aⱼ.x + bⱼ‖ ≤ αⱼ.x + βⱼ` and `aeq.x + beq = 0`.
 *
 * @param c - Objective vector.
 * @param norms - The norm constraints.
 * @param equality - Optional equality constraint.
 * @param opts - Tolerance and iteration limit.
 * @returns Minimum, minimizer, slacks and duals; the equality comes last.
 */
export function secondOrderConeOptimization(
  c: ProgramVector,
  norms: readonly NormConstraint[],
  equality?: AffineEquality,
  opts: ConicSolverOptions = {}
): ConicOptimizationResult {
  const fn = 'secondOrderConeOptimization';
  const n = readProgramVector(fn, c, 'c').length;
  if (!Array.isArray(norms)) throw new TypeError(`${fn}: norms must be an array`);
  const cones = norms.map((k: NormConstraint, i): ConicConstraint => {
    const A = readProgramMatrix(fn, k.a, `norms[${i}].a`, n);
    const alpha = readProgramVector(fn, k.alpha, `norms[${i}].alpha`, { length: n });
    const b = readProgramVector(fn, k.b, `norms[${i}].b`, { length: A.length });
    return { a: [...A, alpha], b: [...b, k.beta], cone: 'NormCone' };
  });
  return runConic(fn, c, [...cones, ...equalityCone(equality)], opts);
}

/**
 * Semidefinite optimization, as Wolfram `SemidefiniteOptimization[c, {a0, a1, …, ak}]`:
 * minimize `c.x` subject to the linear matrix inequality `a₀ + a₁x₁ + … + aₖxₖ ⪰ 0`.
 *
 * @param c - Objective vector with `k` entries.
 * @param matrices - Symmetric matrices `[a0, a1, …, ak]`.
 * @param equality - Optional equality constraint `aeq.x + beq = 0`.
 * @param opts - Tolerance and iteration limit.
 * @returns Minimum and minimizer; `slack[0]` is the matrix and `dual[0]` the dual matrix.
 * @example
 * // Largest eigenvalue of M as min t with t·I - M ⪰ 0
 * semidefiniteOptimization([1], [[[-2, -1], [-1, -2]], [[1, 0], [0, 1]]]).fun; // 3
 */
export function semidefiniteOptimization(
  c: ProgramVector,
  matrices: readonly ProgramMatrix[],
  equality?: AffineEquality,
  opts: ConicSolverOptions = {}
): ConicOptimizationResult {
  const fn = 'semidefiniteOptimization';
  if (!Array.isArray(matrices) || matrices.length < 2) {
    throw new TypeError(`${fn}: matrices must be [a0, a1, ..., ak]`);
  }
  return runConic(
    fn,
    c,
    [{ a: matrices.slice(1), b: matrices[0], cone: 'SemidefiniteCone' }, ...equalityCone(equality)],
    opts
  );
}
