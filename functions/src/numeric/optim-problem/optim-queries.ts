/**
 * Function forms of the problem-based methods, under their MATLAB names, and `findiis`.
 *
 * @packageDocumentation
 */

import {
  InfeasibleSubset,
  infeasibleSubset,
  type InfeasibleGroup,
} from '../mathprog/infeasible-subset.js';
import { readLinearConstraints, type LinearConstraintFields } from '../mathprog/program-inputs.js';
import { assertKnownOptions } from '../optimize/validation.js';
import {
  resolveNamedIndex,
  type ArrayIndex,
  type Nested,
  type NestedNumbers,
} from './array-indexing.js';
import {
  OptimizationConstraint,
  OptimizationExpression,
  type OptimPoint,
} from './optim-expression.js';
import {
  EquationProblem,
  OptimizationProblem,
  type OptimProgramStructure,
  type OptimSolution,
  type OptimSolveOptions,
  type OptimSolverName,
} from './optim-problem-solver.js';
import { OptimizationValues, type OptimizationValue } from './optim-values.js';
import { VariableLayout, compileConstraints } from './program-compiler.js';

function requireProblem(fn: string, p: unknown): OptimizationProblem | EquationProblem {
  if (p instanceof OptimizationProblem || p instanceof EquationProblem) return p;
  throw new TypeError(`${fn}: expected an optimization or equation problem`);
}

/**
 * Solve a problem in expressions, as MATLAB `solve(prob, x0)`. The name `solve` belongs to the
 * symbolic equation solver of this package.
 *
 * @param problem - Problem of `optimproblem` or `eqnproblem`.
 * @param x0 - Start point; linear, quadratic and cone problems do not need it.
 * @param options - Solver and its options.
 * @returns Solution, objective value, exit flag and multipliers.
 * @example
 * const x = optimvar('x');
 * solveOptimProblem(optimproblem({ objective: x.minus(2).power(2) })).sol; // { x: 2 }
 */
export function solveOptimProblem(
  problem: OptimizationProblem | EquationProblem,
  x0?: OptimPoint | OptimizationValues,
  options: OptimSolveOptions = {}
): OptimSolution {
  const p = requireProblem('solveOptimProblem', problem);
  if (p instanceof OptimizationProblem) return p.solve(x0, options);
  if (x0 instanceof OptimizationValues) {
    throw new TypeError('solveOptimProblem: an equation problem takes one start point');
  }
  return p.solve(x0, options);
}

/**
 * Value of an expression, or of the objective and constraints of a problem, at a point, as
 * MATLAB `evaluate(expr, pt)`. The name `evaluate` belongs to the expression parser.
 *
 * @param target - Expression or problem.
 * @param point - Value of each variable by name.
 * @returns A number or nested arrays; for a problem the {@link OptimizationValue}.
 * @example
 * evaluateOptimExpr(optimvar('x', 2).sum(), { x: [1, 2] }); // 3
 */
export function evaluateOptimExpr(target: OptimizationExpression, point: OptimPoint): NestedNumbers;
export function evaluateOptimExpr(
  target: OptimizationProblem | EquationProblem,
  point: OptimPoint
): OptimizationValue;
export function evaluateOptimExpr(
  target: OptimizationExpression | OptimizationProblem | EquationProblem,
  point: OptimPoint
): NestedNumbers | OptimizationValue {
  if (target instanceof OptimizationExpression) return target.evaluate(point);
  return requireProblem('evaluateOptimExpr', target).evaluate(point);
}

/**
 * Zero-based position of named indices, as MATLAB `findindex(var, names1, names2, ...)`.
 *
 * @param array - Variable, expression or constraint with index names.
 * @param indices - One index per dimension: a name, a position, a list, or `':'`.
 * @returns For one dimension the position or list of positions; else one entry per dimension.
 * @throws RangeError For an unknown name.
 * @example
 * const x = optimvar('x', ['north', 'south'], 3);
 * findindex(x, 'south', 2); // [1, 2]
 */
export function findindex(
  array: OptimizationExpression | OptimizationConstraint,
  ...indices: ArrayIndex[]
): number | number[] | (number | number[])[] {
  const fn = 'findindex';
  if (!(array instanceof OptimizationExpression) && !(array instanceof OptimizationConstraint)) {
    throw new TypeError(`${fn}: expected a variable, expression or constraint`);
  }
  if (indices.length !== array.size.length || indices.length === 0) {
    throw new RangeError(`${fn}: expected ${array.size.length} indices, got ${indices.length}`);
  }
  const found = indices.map((index, d) => {
    const { at, single } = resolveNamedIndex(fn, array, d, index);
    return single ? at[0] : at;
  });
  return found.length === 1 ? found[0] : found;
}

/**
 * Zero-based columns of a variable in the solver form of a problem, as MATLAB
 * `varindex(prob, name)`.
 *
 * @param problem - The problem.
 * @param name - Variable; without it the result has every variable.
 * @returns Columns of the elements in row-major order.
 */
export function varindex(problem: OptimizationProblem | EquationProblem): Record<string, number[]>;
export function varindex(problem: OptimizationProblem | EquationProblem, name: string): number[];
export function varindex(
  problem: OptimizationProblem | EquationProblem,
  name?: string
): number[] | Record<string, number[]> {
  const p = requireProblem('varindex', problem);
  return name === undefined ? p.varindex() : p.varindex(name);
}

/**
 * Violation of constraints at a point, as MATLAB `infeasibility(constr, pt)`.
 *
 * @param constraint - The constraint array.
 * @param point - Value of each variable by name.
 * @returns Non-negative violations with the size of the constraint array.
 * @example
 * const x = optimvar('x', 2);
 * infeasibility(x.le(1), { x: [0, 3] }); // [0, 2]
 */
export function infeasibility(
  constraint: OptimizationConstraint,
  point: OptimPoint
): NestedNumbers {
  if (!(constraint instanceof OptimizationConstraint)) {
    throw new TypeError('infeasibility: expected a constraint');
  }
  return constraint.infeasibility(point);
}

/** Result of {@link issatisfied} for a problem. */
export interface SatisfactionReport {
  /** Whether every constraint, bound and variable type holds. */
  allSatisfied: boolean;
  /** For each constraint array, whether each element holds. */
  constraints: Record<string, Nested<boolean>>;
  /** For each variable, whether each element meets its bounds and type. */
  variables: Record<string, Nested<boolean>>;
}

const mapNested = <T>(v: NestedNumbers, f: (x: number) => T): Nested<T> =>
  typeof v === 'number' ? f(v) : v.map((e) => mapNested(e, f));

const everyTrue = (v: Nested<boolean>): boolean =>
  typeof v === 'boolean' ? v : v.every(everyTrue);

/**
 * Whether a point meets constraints up to a tolerance, as MATLAB `issatisfied`.
 *
 * @param target - Constraint array, or a problem (then bounds and integer types count too).
 * @param point - Value of each variable by name.
 * @param tolerance - Accepted violation (default 1e-6).
 * @returns For a constraint, booleans with its size; for a problem a {@link SatisfactionReport}.
 * @example
 * const x = optimvar('x', 2);
 * issatisfied(x.le(1), { x: [0, 3] }); // [true, false]
 */
export function issatisfied(
  target: OptimizationConstraint,
  point: OptimPoint,
  tolerance?: number
): Nested<boolean>;
export function issatisfied(
  target: OptimizationProblem | EquationProblem,
  point: OptimPoint,
  tolerance?: number
): SatisfactionReport;
export function issatisfied(
  target: OptimizationConstraint | OptimizationProblem | EquationProblem,
  point: OptimPoint,
  tolerance = 1e-6
): Nested<boolean> | SatisfactionReport {
  const fn = 'issatisfied';
  if (typeof tolerance !== 'number' || !(tolerance >= 0)) {
    throw new RangeError(`${fn}: the tolerance must be a non-negative number`);
  }
  const holds = (v: NestedNumbers): Nested<boolean> => mapNested(v, (e) => e <= tolerance);
  if (target instanceof OptimizationConstraint) return holds(target.infeasibility(point));
  const p = requireProblem(fn, target);
  const constraints = Object.fromEntries(
    [...p.namedConstraints].map(([name, c]) => [name, holds(c.infeasibility(point))])
  );
  const variables = Object.fromEntries(
    Object.entries(p.variables).map(([name, v]) => {
      const { lower, upper } = v.flatBounds();
      let i = 0;
      return [
        name,
        mapNested(v.evaluate(point), (e) => {
          const k = i++;
          const inside = e >= lower[k] - tolerance && e <= upper[k] + tolerance;
          const whole = Math.abs(e - Math.round(e)) <= tolerance;
          if (v.type === 'continuous') return inside;
          if (v.type === 'integer') return inside && whole;
          if (Math.abs(e) <= tolerance) return true;
          return inside && (whole || v.type === 'semi-continuous');
        }),
      ];
    })
  );
  const allSatisfied = [...Object.values(constraints), ...Object.values(variables)].every(
    everyTrue
  );
  return { allSatisfied, constraints, variables };
}

/**
 * Evaluate a problem at a list of points, as MATLAB `optimvalues(prob, ...)`. The result can
 * be the start population of `solveOptimProblem`.
 *
 * @param problem - The problem.
 * @param points - Points, each with a value for every variable.
 * @returns Points with objective values and constraint violations.
 * @example
 * const x = optimvar('x');
 * const prob = optimproblem({ objective: x.power(2), constraints: x.ge(1) });
 * optimvalues(prob, [{ x: 0 }, { x: 2 }]).at(1).objective; // 4
 */
export function optimvalues(
  problem: OptimizationProblem | EquationProblem,
  points: readonly OptimPoint[]
): OptimizationValues {
  const p = requireProblem('optimvalues', problem);
  if (!Array.isArray(points)) throw new TypeError('optimvalues: points must be a list');
  return new OptimizationValues(points.map((pt: OptimPoint) => p.evaluate(pt)));
}

/**
 * Matrices and functions of a problem for a solver, as MATLAB `prob2struct(prob, x0)`.
 *
 * @param problem - The problem.
 * @param x0 - Start point to include.
 * @param options - Solver (default: the one that `solveOptimProblem` uses).
 * @returns The structure; columns follow `varindex`. A maximization is negated.
 * @example
 * const x = optimvar('x', 2, { lowerBound: 0 });
 * const s = prob2struct(optimproblem({ objective: x.dot([1, 2]), constraints: x.sum().ge(1) }));
 * s.f; // [1, 2]
 * s.Aineq; // [[-1, -1]]
 */
export function prob2struct(
  problem: OptimizationProblem | EquationProblem,
  x0?: OptimPoint,
  options: { solver?: OptimSolverName } = {}
): OptimProgramStructure {
  assertKnownOptions('prob2struct', options, new Set(['solver']));
  return requireProblem('prob2struct', problem).toStructure({
    ...options,
    ...(x0 ? { x0 } : {}),
  });
}

/**
 * The default solver of a problem and all solvers that accept it, as MATLAB `solvers(prob)`.
 *
 * @param problem - The problem.
 * @returns `default`, and `valid` with the default first.
 * @example
 * solvers(optimproblem({ objective: optimvar('x').power(2) })).default; // 'quadprog'
 */
export function solvers(problem: OptimizationProblem | EquationProblem): {
  default: OptimSolverName;
  valid: OptimSolverName[];
} {
  return requireProblem('solvers', problem).solvers();
}

/** Matrix form of {@link findiis}. */
export interface FindiisFields extends LinearConstraintFields {
  /** Zero-based indices of integer variables. */
  intcon?: readonly number[];
}

/**
 * Find an irreducible infeasible subset of the linear constraints and bounds, as MATLAB
 * `findiis`: the members contradict each other, and without any one of them the rest has a
 * solution.
 *
 * @param target - Problem with linear constraints, or the fields `A`, `b`, `Aeq`, `beq`, `lb`,
 *   `ub` and `intcon`.
 * @returns The subset; `infeasible` is false and `members` empty for a feasible problem.
 * @throws RangeError For nonlinear constraints or semicontinuous variables.
 * @example
 * const x = optimvar('x', 2, { lowerBound: 0 });
 * const prob = optimproblem({ constraints: { a: x.sum().le(1), b: x.at(0).ge(2), c: x.at(1).le(5) } });
 * findiis(prob).members.map((m) => m.name); // ['a', 'b', 'x[1]']
 */
export function findiis(
  target: OptimizationProblem | EquationProblem | FindiisFields
): InfeasibleSubset {
  const fn = 'findiis';
  if (target instanceof OptimizationProblem || target instanceof EquationProblem) {
    return problemSubset(target);
  }
  if (typeof target !== 'object' || target === null) {
    throw new TypeError(`${fn}: expected a problem or linear constraint fields`);
  }
  assertKnownOptions(fn, target, new Set(['A', 'b', 'Aeq', 'beq', 'lb', 'ub', 'intcon']));
  const { intcon = [], ...fields } = target;
  const n = columnCount(fields);
  for (const j of intcon) {
    if (!Number.isInteger(j) || j < 0 || j >= n) {
      throw new RangeError(`${fn}: intcon index ${String(j)} is not in 0..${n - 1}`);
    }
  }
  const labels: Record<InfeasibleGroup, string> = {
    ineqlin: 'A',
    eqlin: 'Aeq',
    lower: 'lb',
    upper: 'ub',
  };
  return infeasibleSubset(
    n,
    readLinearConstraints(fn, n, fields),
    intcon,
    (group, i) => `${labels[group]}[${i}]`
  );
}

/** Number of variables of matrix fields: columns of a matrix, else length of a bound. */
function columnCount(fields: LinearConstraintFields): number {
  for (const M of [fields.A, fields.Aeq]) {
    const rows = Array.isArray(M) ? M : (M as { toArray?: () => unknown[] } | null)?.toArray?.();
    const first = rows?.[0];
    if (Array.isArray(first)) return first.length;
  }
  for (const v of [fields.lb, fields.ub]) {
    if (typeof v === 'object' && v !== null && 'length' in v) return v.length;
  }
  throw new TypeError('findiis: give A, Aeq, or a list of bounds');
}

/** Subset of a problem with linear constraints; its objective does not matter. */
function problemSubset(problem: OptimizationProblem | EquationProblem): InfeasibleSubset {
  const fn = 'findiis';
  const constraints = problem.namedConstraints;
  const layout = new VariableLayout(
    [...constraints.values()].flatMap((c) => c.elements.flatMap((e) => (e ? [e.term] : [])))
  );
  if ([...layout.variables.values()].some((v) => v.type.startsWith('semi'))) {
    throw new RangeError(`${fn}: semicontinuous variables are not supported`);
  }
  const cons = compileConstraints(fn, layout, constraints);
  if (cons.cones.length + cons.nonlinear.length + cons.nonlinearEqualities.length > 0) {
    throw new RangeError(`${fn}: every constraint must be linear`);
  }
  const { lb, ub, intcon } = layout.domain();
  return infeasibleSubset(
    layout.cells.length,
    {
      A: cons.linear.map((r) => r.row),
      b: cons.linear.map((r) => r.rhs),
      Aeq: cons.equalities.map((r) => r.row),
      beq: cons.equalities.map((r) => r.rhs),
      lb,
      ub,
    },
    intcon?.integer ?? [],
    (group, i) => {
      if (group === 'ineqlin') return cons.linear[i].source.label;
      if (group === 'eqlin') return cons.equalities[i].source.label;
      return layout.cells[i].label;
    }
  );
}
