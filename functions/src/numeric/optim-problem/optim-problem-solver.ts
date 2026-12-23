/**
 * Optimization and equation problems made of expressions, and their solution with the solver
 * that fits the structure of the problem.
 *
 * @packageDocumentation
 */

import { linprog } from '../../typed/numeric/other.js';
import { GlobalSearch, MultiStart, createOptimProblem } from '../global-search/multi-start.js';
import { ga, type GaOptions } from '../global-search/genetic-search.js';
import {
  gamultiobj,
  paretosearch,
  type GamultiobjOptions,
  type ParetosearchOptions,
} from '../global-search/pareto-search.js';
import { particleswarm, type ParticleswarmOptions } from '../global-search/particle-swarm.js';
import { patternsearch, type PatternsearchOptions } from '../global-search/pattern-search.js';
import { simulannealbnd, type SimulannealbndOptions } from '../global-search/bounded-annealing.js';
import { surrogateopt, type SurrogateoptOptions } from '../global-search/surrogate-search.js';
import { factorDenseLu, solveDenseLu } from '../mathprog/dense-lu.js';
import { coneprog, type ConeprogOptions } from '../mathprog/cone-programming.js';
import type { IntegerConstraint } from '../mathprog/integer-constraint.js';
import { intlinprog, type MipLimits } from '../mathprog/milp.js';
import { solveQuadprog, type QuadprogOptions } from '../mathprog/quadratic-program.js';
import type { SecondOrderConeConstraint } from '../mathprog/cone-programming.js';
import { fmincon, type FminconOptions } from '../optimize/constrained-solvers.js';
import { lsqnonlin, type LsqnonlinOptions } from '../optimize/least-squares.js';
import { fminunc, type FminuncOptions } from '../optimize/unconstrained.js';
import { assertKnownOptions } from '../optimize/validation.js';
import { nestValues, type NestedNumbers } from './array-indexing.js';
import {
  OptimizationConstraint,
  OptimizationEquality,
  OptimizationExpression,
  evaluatorAt,
  type OptimPoint,
  type OptimizationVariable,
} from './optim-expression.js';
import { OptimizationValues, type OptimizationValue } from './optim-values.js';
import {
  VariableLayout,
  compileConstraints,
  type CompiledConstraints,
  type ConstraintSource,
} from './program-compiler.js';
import { ZERO_TERM, combineTerms, type ScalarTerm } from './scalar-terms.js';

/** Solvers of optimization and equation problems. */
export type OptimSolverName =
  | 'linprog'
  | 'intlinprog'
  | 'quadprog'
  | 'coneprog'
  | 'fminunc'
  | 'fmincon'
  | 'lsqnonlin'
  | 'ga'
  | 'gamultiobj'
  | 'paretosearch'
  | 'particleswarm'
  | 'patternsearch'
  | 'simulannealbnd'
  | 'surrogateopt'
  | 'mldivide'
  | 'fsolve';

/** Constraints given to a problem: one array, or named arrays. */
export type ConstraintsInput = OptimizationConstraint | Record<string, OptimizationConstraint>;
/** Objective given to a problem: one expression, or named expressions for several objectives. */
export type ObjectiveInput = OptimizationExpression | Record<string, OptimizationExpression>;

/** Options of a solve. */
export interface OptimSolveOptions {
  /** Solver name (default: chosen from the problem), or a `GlobalSearch` or `MultiStart`. */
  solver?: OptimSolverName | GlobalSearch | MultiStart;
  /** Start points for a `MultiStart` solver (default 20). */
  minNumStartPoints?: number;
  /** Options handed to the solver function. */
  options?: Record<string, unknown>;
}

/** Multipliers of a solution. */
export interface OptimLambda {
  /** Multipliers of the bounds of each variable. */
  variables: Record<string, { lower: NestedNumbers; upper: NestedNumbers }>;
  /** Multipliers of each constraint array. */
  constraints: Record<string, NestedNumbers>;
}

/** Result of solving a problem. */
export interface OptimSolution {
  /** Value of each variable; `NaN` entries when there is no solution. */
  sol: Record<string, NestedNumbers>;
  /** Objective value in the sense of the problem, or the equation values. */
  fval: NestedNumbers | Record<string, NestedNumbers>;
  /** Exit flag of the solver: positive for success, 0 for a limit, negative for failure. */
  exitflag: number;
  /** Whether the solver succeeded. */
  success: boolean;
  /** Solver that ran. */
  solver: string;
  /** Result object of the solver function, in the column layout of `prob2struct`. */
  output: object;
  /** Multipliers for a minimization, from solvers that return them. */
  lambda?: OptimLambda;
  /** Pareto points of a multiobjective problem. */
  pareto?: OptimizationValues;
}

/** Matrices and functions of a problem, as `prob2struct` returns them. */
export interface OptimProgramStructure {
  /** Solver that the structure is made for. */
  solver: OptimSolverName;
  /** Linear objective coefficients (linear and quadratic solvers). */
  f?: number[];
  /** Hessian of `½ xᵀH x + fᵀx` (quadratic solver). */
  H?: number[][];
  /** Constant that the matrix form of the objective leaves out. */
  f0?: number;
  /** Objective function (nonlinear solvers); several values for `lsqnonlin` and `gamultiobj`. */
  objective?: ((x: number[]) => number) | ((x: number[]) => number[]);
  /** Gradient of the objective. */
  gradient?: (x: number[]) => number[];
  /** Linear inequality matrix. */
  Aineq: number[][];
  /** Linear inequality right-hand side. */
  bineq: number[];
  /** Linear equality matrix. */
  Aeq: number[][];
  /** Linear equality right-hand side. */
  beq: number[];
  /** Lower bounds. */
  lb: number[];
  /** Upper bounds. */
  ub: number[];
  /** Integer constraints, when a variable is not continuous. */
  intcon?: IntegerConstraint;
  /** Second-order cones (`coneprog`). */
  socConstraints?: SecondOrderConeConstraint[];
  /** Nonlinear constraints with gradients, one row per constraint. */
  nonlcon?: (x: number[]) => {
    c: number[];
    ceq: number[];
    gradC: number[][];
    gradCeq: number[][];
  };
  /** Equation functions and their Jacobian (`fsolve`). */
  equations?: { fun: (x: number[]) => number[]; jac: (x: number[]) => number[][] };
  /** Start point. */
  x0?: number[];
}

function asRecord<T>(
  fn: string,
  value: T | Record<string, T> | undefined,
  type: new (...args: never[]) => T,
  fallback: string,
  what: string
): Map<string, T> {
  if (value === undefined) return new Map();
  if (value instanceof type) return new Map([[fallback, value]]);
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError(`${fn}: ${what}`);
  }
  const entries = Object.entries(value as Record<string, T>);
  for (const [, v] of entries) if (!(v instanceof type)) throw new TypeError(`${fn}: ${what}`);
  return new Map(entries);
}

/** Whether a symmetric matrix is positive semidefinite up to rounding. */
function isConvex(H: readonly (readonly number[])[]): boolean {
  const n = H.length;
  const size = Math.max(...H.map((r) => Math.max(...r.map(Math.abs))));
  const M = H.map((r) => r.slice());
  // Pivoted LDLᵀ: every pivot of a semidefinite matrix is non-negative.
  const left = new Set(H.keys());
  for (let step = 0; step < n; step++) {
    let p = -1;
    for (const i of left) if (p < 0 || M[i][i] > M[p][p]) p = i;
    const pivot = M[p][p];
    if (pivot <= 1e-12 * size) {
      return [...left].every((i) => [...left].every((j) => Math.abs(M[i][j]) <= 1e-10 * size));
    }
    left.delete(p);
    for (const i of left) {
      const f = M[i][p] / pivot;
      for (const j of left) M[i][j] -= f * M[p][j];
    }
    for (const i of left) if (M[i][i] < -1e-10 * size) return false;
  }
  return true;
}

/** Residual terms when an objective is a sum of squares of nonlinear terms, or null. */
function residualTerms(t: ScalarTerm): ScalarTerm[] | null {
  if (t.constant !== 0 || t.linear.size > 0 || t.quadratic.size > 0 || t.atoms.size === 0) {
    return null;
  }
  const out: ScalarTerm[] = [];
  for (const [a, w] of t.atoms) {
    if (a.kind !== 'power' || a.exponent !== 2 || w < 0) return null;
    out.push(combineTerms([[Math.sqrt(w), a.args[0]]]));
  }
  return out;
}

interface CompiledProblem {
  layout: VariableLayout;
  cons: CompiledConstraints;
  /** Objective terms of a minimization. */
  objective: ScalarTerm[];
  lb: number[];
  ub: number[];
  intcon: IntegerConstraint | null;
}

/** Fields of {@link optimproblem}. */
export interface OptimproblemFields {
  /** Objective: a scalar expression, or an array or named expressions for several objectives. */
  objective?: ObjectiveInput;
  /** Constraints. */
  constraints?: ConstraintsInput;
  /** `'minimize'` (default) or `'maximize'`. */
  objectiveSense?: 'minimize' | 'maximize';
  /** Text for the reader. */
  description?: string;
}

/**
 * An optimization problem in expressions: an objective and named constraints. Make it with
 * {@link optimproblem}; the fields can also be assigned later.
 */
export class OptimizationProblem {
  /** Objective: a scalar expression, or an array or named expressions for several objectives. */
  objective: ObjectiveInput | undefined;
  /** Constraints: one array, or named arrays. */
  constraints: ConstraintsInput | undefined;
  /** Whether to minimize or maximize every objective. */
  objectiveSense: 'minimize' | 'maximize';
  /** Text for the reader. */
  description: string;

  /**
   * Create a problem.
   *
   * @param fields - Objective, sense, constraints and description.
   */
  constructor(fields: OptimproblemFields = {}) {
    const fn = 'optimproblem';
    assertKnownOptions(
      fn,
      fields,
      new Set(['objective', 'constraints', 'objectiveSense', 'description'])
    );
    this.objective = fields.objective;
    this.constraints = fields.constraints;
    this.objectiveSense = fields.objectiveSense ?? 'minimize';
    this.description = fields.description ?? '';
    this.objectiveMap(fn);
    this.constraintMap(fn);
  }

  private objectiveMap(fn: string): Map<string, OptimizationExpression> {
    if (this.objectiveSense !== 'minimize' && this.objectiveSense !== 'maximize') {
      throw new TypeError(`${fn}: objectiveSense must be 'minimize' or 'maximize'`);
    }
    return asRecord<OptimizationExpression>(
      fn,
      this.objective,
      OptimizationExpression,
      'objective',
      'the objective must be an expression or an object of expressions'
    );
  }

  private constraintMap(fn: string): Map<string, OptimizationConstraint> {
    return asRecord<OptimizationConstraint>(
      fn,
      this.constraints,
      OptimizationConstraint,
      'constraints',
      'the constraints must be a constraint or an object of constraints'
    );
  }

  /** Constraint arrays by name; a single unnamed array has the name `constraints`. */
  get namedConstraints(): Map<string, OptimizationConstraint> {
    return this.constraintMap('OptimizationProblem');
  }

  /** Variables in alphabetical order; the solver columns follow this order. */
  get variables(): Record<string, OptimizationVariable> {
    return Object.fromEntries(this.layout('OptimizationProblem').variables);
  }

  private layout(fn: string): VariableLayout {
    return new VariableLayout([
      ...[...this.objectiveMap(fn).values()].flatMap((e) => e.terms),
      ...[...this.constraintMap(fn).values()].flatMap((c) =>
        c.elements.flatMap((e) => (e ? [e.term] : []))
      ),
    ]);
  }

  private compile(fn: string): CompiledProblem {
    const layout = this.layout(fn);
    if (layout.cells.length === 0) throw new RangeError(`${fn}: the problem has no variables`);
    const terms = [...this.objectiveMap(fn).values()].flatMap((e) => e.terms);
    return {
      layout,
      cons: compileConstraints(fn, layout, this.constraintMap(fn)),
      objective:
        this.objectiveSense === 'maximize' ? terms.map((t) => combineTerms([[-1, t]])) : terms,
      ...layout.domain(),
    };
  }

  /**
   * Zero-based columns of the variables in the solver form, as MATLAB `varindex(prob, name)`.
   *
   * @param name - Variable; without it the result has every variable.
   */
  varindex(): Record<string, number[]>;
  varindex(name: string): number[];
  varindex(name?: string): number[] | Record<string, number[]> {
    const layout = this.layout('varindex');
    if (name === undefined) {
      return Object.fromEntries([...layout.variables.keys()].map((k) => [k, layout.columns(k)]));
    }
    if (!layout.variables.has(name)) {
      throw new RangeError(`varindex: the problem has no variable "${name}"`);
    }
    return layout.columns(name);
  }

  /** The solver that `solve` uses, and every solver that accepts the problem. */
  solvers(): { default: OptimSolverName; valid: OptimSolverName[] } {
    return validSolvers(this.compile('solvers'));
  }

  /**
   * Matrices and functions of the problem for one solver.
   *
   * @param options - Solver name, and start point `x0`.
   */
  toStructure(options: { solver?: OptimSolverName; x0?: OptimPoint } = {}): OptimProgramStructure {
    const fn = 'prob2struct';
    assertKnownOptions(fn, options, new Set(['solver', 'x0']));
    const p = this.compile(fn);
    const s = structureFor(p, pickSolver(fn, p, options.solver));
    return options.x0 ? { ...s, x0: p.layout.pack(fn, options.x0) } : s;
  }

  /** Objective value and constraint violations at a point. */
  evaluate(point: OptimPoint): OptimizationValue {
    const objectives = this.objectiveMap('evaluate');
    const value: OptimizationValue = {
      point,
      infeasibility: Object.fromEntries(
        [...this.namedConstraints].map(([name, c]) => [name, c.infeasibility(point)])
      ),
    };
    if (this.objective instanceof OptimizationExpression) {
      value.objective = this.objective.evaluate(point);
    } else if (this.objective) {
      value.objective = Object.fromEntries(
        [...objectives].map(([name, e]) => [name, e.evaluate(point)])
      );
    }
    return value;
  }

  /**
   * Solve the problem, as MATLAB `solve(prob, x0, ...)`.
   *
   * @param x0 - Start point. Nonlinear problems need it, except with a population solver.
   * @param options - Solver and its options.
   * @returns Solution, objective value and multipliers.
   * @throws RangeError When the solver does not accept the problem.
   * @throws TypeError When a start point is missing.
   */
  solve(x0?: OptimPoint | OptimizationValues, options: OptimSolveOptions = {}): OptimSolution {
    const fn = 'solveOptimProblem';
    assertKnownOptions(fn, options, new Set(['solver', 'minNumStartPoints', 'options']));
    const p = this.compile(fn);
    const start = (x0 instanceof OptimizationValues ? x0.points : x0 ? [x0] : []).map((pt) =>
      p.layout.pack(fn, pt)
    );
    const global = options.solver instanceof GlobalSearch || options.solver instanceof MultiStart;
    const name = pickSolver(fn, p, global ? 'fmincon' : (options.solver as OptimSolverName));
    const s = structureFor(p, name);
    const extra = options.options ?? {};
    let run: SolverRun;
    if (global) {
      const problem = createOptimProblem('fmincon', {
        objective: s.objective as (x: number[]) => number,
        x0: requireStart(fn, name, start),
        ...(s.Aineq.length > 0 ? { Aineq: s.Aineq, bineq: s.bineq } : {}),
        ...(s.Aeq.length > 0 ? { Aeq: s.Aeq, beq: s.beq } : {}),
        lb: s.lb,
        ub: s.ub,
        ...(s.nonlcon ? { nonlcon: s.nonlcon } : {}),
        options: { grad: s.gradient, ...extra },
      });
      const r =
        options.solver instanceof GlobalSearch
          ? options.solver.run(problem)
          : (options.solver as MultiStart).run(problem, options.minNumStartPoints ?? 20);
      run = { x: r.x, exitflag: r.exitflag, output: r };
    } else run = runSolver(fn, s, start, extra);
    const ok = run.exitflag > 0 || (name === 'surrogateopt' && run.exitflag === 0);
    const usable = run.x.length === p.layout.cells.length && run.x.every(Number.isFinite);
    const sol = p.layout.unpack(usable ? run.x : p.layout.cells.map(() => NaN));
    const value = usable ? this.evaluate(sol).objective : undefined;
    return {
      sol,
      fval: value ?? (this.objective ? NaN : 0),
      exitflag: run.exitflag,
      success: ok,
      solver: global
        ? options.solver instanceof GlobalSearch
          ? 'GlobalSearch'
          : 'MultiStart'
        : name,
      output: run.output,
      ...(run.lambda && usable ? { lambda: nameMultipliers(this, p, run.lambda) } : {}),
      ...(run.pareto
        ? {
            pareto: new OptimizationValues(
              run.pareto.map((x) => this.evaluate(p.layout.unpack(x)))
            ),
          }
        : {}),
    };
  }

  /** Text of the problem. */
  toString(): string {
    const lines = this.description ? [this.description] : [];
    const head = this.objectiveSense === 'maximize' ? 'maximize' : 'minimize';
    for (const [name, e] of this.objectiveMap('OptimizationProblem')) {
      lines.push(
        `${head} ${name}:`,
        ...e
          .toString()
          .split('\n')
          .map((l) => `  ${l}`)
      );
    }
    for (const [name, c] of this.namedConstraints) {
      lines.push(
        `subject to ${name}:`,
        ...c
          .toString()
          .split('\n')
          .map((l) => `  ${l}`)
      );
    }
    return lines.join('\n');
  }
}

/**
 * Create an optimization problem, as MATLAB `optimproblem`.
 *
 * @param fields - Objective, sense, constraints and description.
 * @returns The problem; `solve` picks a solver that fits it.
 * @example
 * const x = optimvar('x', 2, { lowerBound: 0 });
 * const prob = optimproblem({
 *   objectiveSense: 'maximize',
 *   objective: x.dot([3, 2]),
 *   constraints: { labor: x.sum().le(4), wood: x.dot([1, 3]).le(6) },
 * });
 * prob.solve().sol.x; // [4, 0]
 */
export function optimproblem(fields: OptimproblemFields = {}): OptimizationProblem {
  return new OptimizationProblem(fields);
}

/** Solvers that accept a problem, the default first. */
function validSolvers(p: CompiledProblem): { default: OptimSolverName; valid: OptimSolverName[] } {
  const valid: OptimSolverName[] = [];
  const several = p.objective.length > 1;
  const degree = Math.max(0, ...p.objective.map((t) => t.degree));
  const curved = p.cons.nonlinear.length + p.cons.nonlinearEqualities.length > 0;
  const cones = p.cons.cones.length > 0;
  const equal = p.cons.equalities.length + p.cons.nonlinearEqualities.length > 0;
  const semi =
    p.intcon !== null && p.intcon.semiContinuous.length + p.intcon.semiInteger.length > 0;
  const integer = p.intcon !== null;
  const box = [...p.lb, ...p.ub].every(Number.isFinite);
  const free = [...p.lb, ...p.ub].every((v) => !Number.isFinite(v));
  const linearCons = !curved && !cones;
  if (several) {
    if (!semi) valid.push('gamultiobj');
    if (!integer) valid.push('paretosearch');
  } else if (integer) {
    if (degree <= 1 && linearCons) valid.push('intlinprog');
    if (!semi) {
      valid.push('ga');
      if (box) valid.push('surrogateopt');
    }
  } else {
    if (degree <= 1 && linearCons) valid.push('linprog');
    if (degree <= 1 && !curved) valid.push('coneprog');
    if (degree <= 2 && linearCons && isConvex(p.layout.hessian(p.objective[0] ?? ZERO_TERM))) {
      valid.push('quadprog');
    }
    const plain = linearCons && p.cons.linear.length === 0 && !equal;
    if (plain && residualTerms(p.objective[0] ?? ZERO_TERM)) valid.push('lsqnonlin');
    if (plain && free) valid.push('fminunc');
    valid.push('fmincon', 'ga', 'patternsearch');
    if (plain) valid.push('particleswarm', 'simulannealbnd');
    if (box) valid.push('surrogateopt');
  }
  if (valid.length === 0) {
    throw new RangeError('OptimizationProblem: no solver accepts this problem');
  }
  return { default: valid[0], valid };
}

function pickSolver(fn: string, p: CompiledProblem, wanted?: OptimSolverName): OptimSolverName {
  const list = validSolvers(p);
  if (wanted === undefined) return list.default;
  if (!list.valid.includes(wanted)) {
    throw new RangeError(
      `${fn}: ${String(wanted)} does not accept this problem; use ${list.valid.join(', ')}`
    );
  }
  return wanted;
}

/** Matrices and functions of a compiled problem for a solver. */
function structureFor(p: CompiledProblem, solver: OptimSolverName): OptimProgramStructure {
  const { layout, cons } = p;
  const s: OptimProgramStructure = {
    solver,
    Aineq: cons.linear.map((r) => r.row),
    bineq: cons.linear.map((r) => r.rhs),
    Aeq: cons.equalities.map((r) => r.row),
    beq: cons.equalities.map((r) => r.rhs),
    lb: p.lb,
    ub: p.ub,
    ...(p.intcon ? { intcon: p.intcon } : {}),
  };
  const objective = p.objective[0] ?? ZERO_TERM;
  if (['linprog', 'intlinprog', 'quadprog', 'coneprog'].includes(solver)) {
    s.f = layout.coefficients(objective);
    s.f0 = objective.constant;
    if (solver === 'quadprog') s.H = layout.hessian(objective);
    if (solver === 'coneprog') s.socConstraints = cons.cones.map((c) => c.cone);
    return s;
  }
  const residuals = solver === 'lsqnonlin' ? residualTerms(objective) : null;
  const outputs = residuals ?? p.objective;
  if (residuals || p.objective.length > 1) {
    s.objective = (x: number[]) => {
      const at = layout.at(x);
      return outputs.map((t) => at.value(t));
    };
  } else {
    s.objective = (x: number[]) => layout.at(x).value(objective);
    s.gradient = (x) => layout.gradient(layout.at(x), objective);
  }
  const c = [...cons.cones.map((k) => k.term), ...cons.nonlinear.map((k) => k.term)];
  const ceq = cons.nonlinearEqualities.map((k) => k.term);
  if (c.length + ceq.length > 0) {
    s.nonlcon = (x) => {
      const at = layout.at(x);
      return {
        c: c.map((t) => at.value(t)),
        ceq: ceq.map((t) => at.value(t)),
        gradC: c.map((t) => layout.gradient(at, t)),
        gradCeq: ceq.map((t) => layout.gradient(at, t)),
      };
    };
  }
  return s;
}

/** Multipliers in solver order. */
interface RawMultipliers {
  ineqlin: readonly number[];
  eqlin: readonly number[];
  lower: readonly number[];
  upper: readonly number[];
  cones?: readonly number[];
  ineqnonlin?: readonly number[];
  eqnonlin?: readonly number[];
}

interface SolverRun {
  x: number[];
  exitflag: number;
  output: object;
  lambda?: RawMultipliers;
  pareto?: number[][];
}

function requireStart(fn: string, solver: string, start: readonly number[][]): number[] {
  if (start.length === 0) throw new TypeError(`${fn}: ${solver} needs a start point x0`);
  return start[0];
}

/** Call the solver function of a structure. */
function runSolver(
  fn: string,
  s: OptimProgramStructure,
  start: readonly number[][],
  extra: Record<string, unknown>
): SolverRun {
  const linear = {
    ...(s.Aineq.length > 0 ? { A: s.Aineq, b: s.bineq } : {}),
    ...(s.Aeq.length > 0 ? { Aeq: s.Aeq, beq: s.beq } : {}),
  };
  const box = { lb: s.lb, ub: s.ub };
  const scalar = s.objective as (x: number[]) => number;
  const vector = s.objective as (x: number[]) => number[];
  const n = s.lb.length;
  const nonlinear = s.nonlcon ? { nonlcon: s.nonlcon } : {};
  const intcon = s.intcon ? { intcon: s.intcon.integer } : {};
  switch (s.solver) {
    case 'linprog': {
      const flags = { optimal: 1, infeasible: -2, unbounded: -3, 'iteration-limit': 0 };
      const r = linprog(s.f!, {
        ...(s.Aineq.length > 0 ? { A_ub: s.Aineq, b_ub: s.bineq } : {}),
        ...(s.Aeq.length > 0 ? { A_eq: s.Aeq, b_eq: s.beq } : {}),
        bounds: s.lb.map((lo, j) => [lo, s.ub[j]] as [number, number]),
        algorithm: 'dual-simplex',
        ...extra,
      });
      return { x: r.x, exitflag: flags[r.status], output: r, lambda: r.lambda };
    }
    case 'intlinprog': {
      const r = intlinprog(s.f!, s.intcon!, {
        ...linear,
        ...box,
        ...(start.length > 0 ? { x0: start[0] } : {}),
        ...(extra as MipLimits),
      });
      return { x: r.x, exitflag: r.exitflag, output: r };
    }
    case 'quadprog': {
      const r = solveQuadprog(s.H, s.f, {
        ...linear,
        ...box,
        ...(start.length > 0 ? { x0: start[0] } : {}),
        ...(extra as QuadprogOptions),
      });
      return { x: r.x, exitflag: r.exitflag, output: r, lambda: r.lambda };
    }
    case 'coneprog': {
      const r = coneprog(s.f!, s.socConstraints!, {
        ...linear,
        ...box,
        ...(extra as ConeprogOptions),
      });
      const cones = r.lambda.soc.map((z) => z[0]);
      return { x: r.x, exitflag: r.exitflag, output: r, lambda: { ...r.lambda, cones } };
    }
    case 'fminunc': {
      const r = fminunc(scalar, requireStart(fn, s.solver, start), {
        grad: s.gradient,
        ...(extra as FminuncOptions),
      });
      return { x: r.x, exitflag: r.success ? 1 : 0, output: r };
    }
    case 'fmincon': {
      const r = fmincon(scalar, requireStart(fn, s.solver, start), {
        ...linear,
        ...box,
        ...nonlinear,
        grad: s.gradient,
        ...(extra as FminconOptions),
      });
      const infeasible = (r.maxcv ?? 0) > 1e-6;
      const m = r.lagrangeMultipliers;
      const [p, q] = [s.Aineq.length, s.Aeq.length];
      return {
        x: r.x,
        exitflag: infeasible ? -2 : r.success ? 1 : 0,
        output: r,
        ...(m
          ? {
              lambda: {
                ineqlin: m.ineq.slice(0, p),
                ineqnonlin: m.ineq.slice(p),
                eqlin: m.eq.slice(0, q),
                eqnonlin: m.eq.slice(q),
                lower: m.lower,
                upper: m.upper,
              },
            }
          : {}),
      };
    }
    case 'lsqnonlin': {
      const r = lsqnonlin(
        vector,
        requireStart(fn, s.solver, start),
        s.lb,
        s.ub,
        extra as LsqnonlinOptions
      );
      return { x: r.x, exitflag: r.exitflag, output: r };
    }
    case 'ga': {
      const r = ga(scalar, n, {
        ...linear,
        ...box,
        ...nonlinear,
        ...intcon,
        ...(start.length > 0 ? { initialPopulation: start } : {}),
        ...(extra as GaOptions),
      });
      return { x: r.x, exitflag: r.exitflag, output: r };
    }
    case 'particleswarm': {
      const r = particleswarm(scalar, n, {
        ...box,
        ...(start.length > 0 ? { initialPoints: start } : {}),
        ...(extra as ParticleswarmOptions),
      });
      return { x: r.x, exitflag: r.exitflag, output: r };
    }
    case 'patternsearch': {
      const r = patternsearch(scalar, requireStart(fn, s.solver, start), {
        ...linear,
        ...box,
        ...nonlinear,
        ...(extra as PatternsearchOptions),
      });
      return { x: r.x, exitflag: r.exitflag, output: r };
    }
    case 'simulannealbnd': {
      const r = simulannealbnd(scalar, requireStart(fn, s.solver, start), {
        ...box,
        ...(extra as SimulannealbndOptions),
      });
      return { x: r.x, exitflag: r.exitflag, output: r };
    }
    case 'surrogateopt': {
      const cons = s.nonlcon;
      const fun = cons
        ? (x: number[]) => {
            const { c, ceq } = cons(x);
            return { Fval: scalar(x), Ineq: [...c, ...ceq.flatMap((v) => [v - 1e-6, -v - 1e-6])] };
          }
        : scalar;
      const r = surrogateopt(fun, s.lb, s.ub, {
        ...linear,
        ...intcon,
        ...(start.length > 0 ? { initialPoints: start } : {}),
        ...(extra as SurrogateoptOptions),
      });
      return { x: r.x, exitflag: r.exitflag, output: r };
    }
    case 'gamultiobj':
    case 'paretosearch': {
      const common = { ...linear, ...box, ...nonlinear };
      const r =
        s.solver === 'gamultiobj'
          ? gamultiobj(vector, n, {
              ...common,
              ...intcon,
              ...(start.length > 0 ? { initialPopulation: start } : {}),
              ...(extra as GamultiobjOptions),
            })
          : paretosearch(vector, n, {
              ...common,
              ...(start.length > 0 ? { initialPoints: start } : {}),
              ...(extra as ParetosearchOptions),
            });
      return { x: r.x[0] ?? [], exitflag: r.exitflag, output: r, pareto: r.x };
    }
    default:
      throw new RangeError(`${fn}: ${s.solver} solves equation problems only`);
  }
}

/** Sort multipliers by variable and constraint name. */
function nameMultipliers(
  problem: OptimizationProblem,
  p: CompiledProblem,
  raw: RawMultipliers
): OptimLambda {
  const { layout, cons } = p;
  const arrays = new Map(
    [...problem.namedConstraints].map(([name, c]) => [name, new Array<number>(c.length).fill(0)])
  );
  const place = (
    list: readonly { source: ConstraintSource }[],
    values: readonly number[] | undefined
  ): void => {
    list.forEach(({ source }, i) => (arrays.get(source.name)![source.index] = values?.[i] ?? 0));
  };
  place(cons.linear, raw.ineqlin);
  place(cons.equalities, raw.eqlin);
  place(cons.cones, raw.cones ?? raw.ineqnonlin);
  place(cons.nonlinear, raw.ineqnonlin?.slice(cons.cones.length));
  place(cons.nonlinearEqualities, raw.eqnonlin);
  const lower = layout.unpack(raw.lower);
  const upper = layout.unpack(raw.upper);
  return {
    variables: Object.fromEntries(
      [...layout.variables.keys()].map((k) => [k, { lower: lower[k], upper: upper[k] }])
    ),
    constraints: Object.fromEntries(
      [...problem.namedConstraints].map(([name, c]) => [
        name,
        nestValues(c.size, arrays.get(name)!),
      ])
    ),
  };
}

/** Fields of {@link eqnproblem}. */
export interface EqnproblemFields {
  /** Equations: one array, or named arrays. */
  equations?: OptimizationEquality | Record<string, OptimizationEquality>;
  /** Text for the reader. */
  description?: string;
}

/** A system of equations in expressions. Make it with {@link eqnproblem}. */
export class EquationProblem {
  /** Equations: one array, or named arrays. */
  equations: OptimizationEquality | Record<string, OptimizationEquality> | undefined;
  /** Text for the reader. */
  description: string;

  /**
   * Create the problem.
   *
   * @param fields - Equations and description.
   */
  constructor(fields: EqnproblemFields = {}) {
    assertKnownOptions('eqnproblem', fields, new Set(['equations', 'description']));
    this.equations = fields.equations;
    this.description = fields.description ?? '';
    this.equationMap('eqnproblem');
  }

  private equationMap(fn: string): Map<string, OptimizationEquality> {
    return asRecord<OptimizationEquality>(
      fn,
      this.equations,
      OptimizationEquality,
      'equations',
      'the equations must be an equality or an object of equalities'
    );
  }

  /** Equation arrays by name; a single unnamed array has the name `equations`. */
  get namedConstraints(): Map<string, OptimizationConstraint> {
    return this.equationMap('EquationProblem');
  }

  private compile(fn: string): {
    layout: VariableLayout;
    terms: ScalarTerm[];
    lb: number[];
    ub: number[];
  } {
    const equations = this.equationMap(fn);
    const terms = [...equations].flatMap(([name, c]) =>
      c.elements.map((e, i) => {
        if (!e) throw new RangeError(`${fn}: equation ${i} of "${name}" has not been assigned`);
        return e.term;
      })
    );
    const layout = new VariableLayout(terms);
    if (layout.cells.length === 0) throw new RangeError(`${fn}: the problem has no variables`);
    const { lb, ub, intcon } = layout.domain();
    if (intcon) throw new RangeError(`${fn}: equation problems need continuous variables`);
    return { layout, terms, lb, ub };
  }

  /** Variables in alphabetical order; the solver columns follow this order. */
  get variables(): Record<string, OptimizationVariable> {
    return Object.fromEntries(this.compile('EquationProblem').layout.variables);
  }

  /** Zero-based columns of the variables in the solver form. */
  varindex(): Record<string, number[]>;
  varindex(name: string): number[];
  varindex(name?: string): number[] | Record<string, number[]> {
    const { layout } = this.compile('varindex');
    if (name === undefined) {
      return Object.fromEntries([...layout.variables.keys()].map((k) => [k, layout.columns(k)]));
    }
    if (!layout.variables.has(name)) {
      throw new RangeError(`varindex: the problem has no variable "${name}"`);
    }
    return layout.columns(name);
  }

  /** The solver that `solve` uses, and every solver that accepts the problem. */
  solvers(): { default: OptimSolverName; valid: OptimSolverName[] } {
    const { layout, terms, lb, ub } = this.compile('solvers');
    const free = [...lb, ...ub].every((v) => !Number.isFinite(v));
    const square = terms.length === layout.cells.length;
    const valid: OptimSolverName[] = [];
    if (free && square && terms.every((t) => t.degree <= 1)) valid.push('mldivide');
    if (free && square) valid.push('fsolve');
    valid.push('lsqnonlin');
    return { default: valid[0], valid };
  }

  /** Matrices and functions of the problem for one solver. */
  toStructure(options: { solver?: OptimSolverName; x0?: OptimPoint } = {}): OptimProgramStructure {
    const fn = 'prob2struct';
    assertKnownOptions(fn, options, new Set(['solver', 'x0']));
    const { layout, terms, lb, ub } = this.compile(fn);
    const { default: first, valid } = this.solvers();
    const solver = options.solver ?? first;
    if (!valid.includes(solver)) {
      throw new RangeError(`${fn}: ${String(solver)} does not accept this problem`);
    }
    const linear = solver === 'mldivide';
    return {
      solver,
      Aineq: [],
      bineq: [],
      Aeq: linear ? terms.map((t) => layout.coefficients(t)) : [],
      beq: linear ? terms.map((t) => 0 - t.constant) : [],
      lb,
      ub,
      ...(linear
        ? {}
        : {
            equations: {
              fun: (x: number[]) => {
                const at = layout.at(x);
                return terms.map((t) => at.value(t));
              },
              jac: (x: number[]) => {
                const at = layout.at(x);
                return terms.map((t) => layout.gradient(at, t));
              },
            },
          }),
      ...(options.x0 ? { x0: layout.pack(fn, options.x0) } : {}),
    };
  }

  /** Difference between the two sides of every equation at a point. */
  evaluate(point: OptimPoint): OptimizationValue {
    return {
      point,
      objective: this.residuals(point),
      infeasibility: Object.fromEntries(
        [...this.namedConstraints].map(([name, c]) => [name, c.infeasibility(point)])
      ),
    };
  }

  private residuals(point: OptimPoint): Record<string, NestedNumbers> {
    return Object.fromEntries(
      [...this.namedConstraints].map(([name, c]) => {
        const terms = c.elements.map((e) => e?.term ?? ZERO_TERM);
        const at = evaluatorAt('evaluate', point, terms);
        return [
          name,
          nestValues(
            c.size,
            terms.map((t) => at.value(t))
          ),
        ];
      })
    );
  }

  /**
   * Solve the equations, as MATLAB `solve(prob, x0, ...)`.
   *
   * @param x0 - Start point; nonlinear equations need it.
   * @param options - Solver and its options.
   * @returns Solution; `fval` holds left side minus right side of each equation.
   */
  solve(x0?: OptimPoint, options: OptimSolveOptions = {}): OptimSolution {
    const fn = 'solveOptimProblem';
    assertKnownOptions(fn, options, new Set(['solver', 'options']));
    if (typeof options.solver === 'object') {
      throw new RangeError(`${fn}: GlobalSearch and MultiStart do not solve equation problems`);
    }
    const s = this.toStructure({ solver: options.solver, x0 });
    const { layout } = this.compile(fn);
    let x: number[];
    let exitflag: number;
    let output: object;
    if (s.solver === 'mldivide') {
      assertKnownOptions(fn, options.options ?? {}, new Set());
      const factors = factorDenseLu(s.Aeq);
      x = factors ? solveDenseLu(factors, s.beq) : s.beq.map(() => NaN);
      if (x.some((v) => !Number.isFinite(v))) x = x.map(() => NaN);
      exitflag = Number.isNaN(x[0]) ? -2 : 1;
      output = { x, exitflag };
    } else {
      const { fun, jac } = s.equations!;
      const start = requireStart(fn, s.solver, s.x0 ? [s.x0] : []);
      const extra = (options.options ?? {}) as LsqnonlinOptions;
      const bounded = s.solver === 'lsqnonlin';
      const r = lsqnonlin(fun, start, bounded ? s.lb : undefined, bounded ? s.ub : undefined, {
        jac,
        tol: 1e-12,
        ...(bounded ? {} : { method: 'lm' as const }),
        ...extra,
      });
      x = r.x;
      const worst = Math.max(0, ...r.residual.map(Math.abs));
      // A least-squares minimum that is not a zero does not solve the equations.
      exitflag = worst <= 1e-6 ? 1 : r.exitflag > 0 ? -2 : r.exitflag;
      output = r;
    }
    const sol = layout.unpack(x);
    const named = x.every(Number.isFinite)
      ? this.residuals(sol)
      : Object.fromEntries([...this.namedConstraints.keys()].map((k) => [k, NaN]));
    return {
      sol,
      fval: this.equations instanceof OptimizationEquality ? named.equations : named,
      exitflag,
      success: exitflag > 0,
      solver: s.solver,
      output,
    };
  }

  /** Text of the equations. */
  toString(): string {
    return [
      ...(this.description ? [this.description] : []),
      ...[...this.namedConstraints].flatMap(([name, c]) => [
        `solve ${name}:`,
        ...c
          .toString()
          .split('\n')
          .map((l) => `  ${l}`),
      ]),
    ].join('\n');
  }
}

/**
 * Create a system of equations, as MATLAB `eqnproblem`.
 *
 * @param fields - Equations and description.
 * @returns The problem.
 * @example
 * const x = optimvar('x');
 * const y = optimvar('y');
 * const prob = eqnproblem({
 *   equations: {
 *     circle: x.power(2).plus(y.power(2)).eq(5),
 *     line: y.minus(x).eq(1),
 *   },
 * });
 * prob.solve({ x: 2, y: 2 }).sol; // { x: 1, y: 2 }
 */
export function eqnproblem(fields: EqnproblemFields = {}): EquationProblem {
  return new EquationProblem(fields);
}
