/**
 * Problem-based optimization (issue #1637): variables, expressions, constraints and problems
 * that choose their own solver, as in the MATLAB Optimization Toolbox.
 *
 * @packageDocumentation
 */

export type {
  ArrayIndex,
  ArrayShape,
  DimensionInput,
  Nested,
  NestedNumbers,
} from './array-indexing.js';
export type { SmoothFunctionName } from './scalar-terms.js';

export {
  OptimizationConstraint,
  OptimizationEquality,
  OptimizationExpression,
  OptimizationExpressionArray,
  OptimizationInequality,
  OptimizationVariable,
  fcn2optimexpr,
  optimconstr,
  optimeq,
  optimexpr,
  optimineq,
  optimvar,
} from './optim-expression.js';
export type {
  ConstraintElement,
  ConstraintRelation,
  ExpressionOperand,
  Fcn2optimexprOptions,
  OptimPoint,
  OptimVariableType,
  OptimvarOptions,
} from './optim-expression.js';

export { OptimizationValues } from './optim-values.js';
export type { OptimizationValue } from './optim-values.js';

export {
  EquationProblem,
  OptimizationProblem,
  eqnproblem,
  optimproblem,
} from './optim-problem-solver.js';
export type {
  ConstraintsInput,
  EqnproblemFields,
  ObjectiveInput,
  OptimLambda,
  OptimProgramStructure,
  OptimSolution,
  OptimSolveOptions,
  OptimSolverName,
  OptimproblemFields,
} from './optim-problem-solver.js';

export {
  evaluateOptimExpr,
  findiis,
  findindex,
  infeasibility,
  issatisfied,
  optimvalues,
  prob2struct,
  solveOptimProblem,
  solvers,
  varindex,
} from './optim-queries.js';
export type { FindiisFields, SatisfactionReport } from './optim-queries.js';
