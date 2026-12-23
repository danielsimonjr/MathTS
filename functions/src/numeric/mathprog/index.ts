/**
 * Mathematical programming (issue #1637): mixed-integer, conic, convex, minimax and
 * parametric programs, with sensitivity and infeasibility analysis. `linprog` and `quadprog`
 * run on the solvers of this folder.
 *
 * @packageDocumentation
 */

export type {
  DenseLinearConstraints,
  LinearConstraintFields,
  ProgramBounds,
  ProgramMatrix,
  ProgramVector,
} from './program-inputs.js';
export type { ProgramMultipliers } from './qp-active-set.js';
export type { QuadprogOptions, QuadprogResult } from './quadratic-program.js';
export type { ConicSolverOptions } from './conic-solver.js';
export type { VariableKind } from './branch-and-bound.js';

export { OptimWarmStart, optimwarmstart } from './warm-start.js';
export type { OptimWarmStartOptions } from './warm-start.js';

export { IntegerConstraint, integerConstraint } from './integer-constraint.js';
export type { IntegerConstraintFields } from './integer-constraint.js';

export { milp, intlinprog } from './milp.js';
export type {
  IntlinprogOptions,
  IntlinprogResult,
  MilpOptions,
  MilpResult,
  MipLimits,
} from './milp.js';

export {
  SecondOrderConeConstraint,
  conicOptimization,
  conicOptimization as ConicOptimization,
  coneprog,
  secondOrderConeOptimization,
  secondOrderConeOptimization as SecondOrderConeOptimization,
  secondordercone,
  semidefiniteOptimization,
  semidefiniteOptimization as SemidefiniteOptimization,
} from './cone-programming.js';
export type {
  AffineEquality,
  ConeSpecification,
  ConeprogOptions,
  ConeprogResult,
  ConicConstraint,
  ConicOptimizationResult,
  NormConstraint,
} from './cone-programming.js';

export {
  convexOptimization,
  convexOptimization as ConvexOptimization,
  parametricConvexOptimization,
  parametricConvexOptimization as ParametricConvexOptimization,
  robustConvexOptimization,
  robustConvexOptimization as RobustConvexOptimization,
} from './convex-optimization.js';
export type {
  ConvexOptimizationOptions,
  ConvexOptimizationResult,
  ConvexProblem,
  ParametricConvexSolution,
  RobustConvexOptions,
  RobustConvexResult,
  RobustFunction,
  SmoothFunction,
  SmoothInput,
  UncertaintySet,
} from './convex-optimization.js';

export {
  geometricOptimization,
  geometricOptimization as GeometricOptimization,
  linearFractionalOptimization,
  linearFractionalOptimization as LinearFractionalOptimization,
} from './transformed-programs.js';
export type {
  FractionalObjective,
  GeometricConstraint,
  GeometricOptimizationResult,
  LinearFractionalResult,
  Monomial,
} from './transformed-programs.js';

export { fgoalattain, fminimax } from './minimax.js';
export type {
  FgoalattainOptions,
  FgoalattainResult,
  FminimaxOptions,
  FminimaxResult,
  VectorObjectiveOptions,
  VectorObjectiveResult,
} from './minimax.js';

export { InfeasibleSubset } from './infeasible-subset.js';
export type { InfeasibleGroup, InfeasibleMember } from './infeasible-subset.js';

export { SensitivityAnalysis } from './sensitivity.js';
export type {
  ConstraintSensitivity,
  SensitivityRange,
  VariableSensitivity,
} from './sensitivity.js';
