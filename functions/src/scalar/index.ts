/**
 * Scalar expression trees, differentiation, fitting and search.
 *
 * @packageDocumentation
 */

// Scalar trees. `ln` lowers to natural `log`, `log` lowers to `log10`.
// A formula string is rejected.
export { evaluateScalar, scalar, ScalarEvalError } from './scalar-eval.js';
export type { ScalarScope } from './scalar-eval.js';
export { compileScalar, compileScalarGradient } from './scalar-compile.js';
export type {
  CompileScalarOptions,
  ScalarBatchResult,
  CompiledScalar,
  CompiledScalarGradient,
} from './scalar-compile.js';
export {
  addNode,
  crossoverSubtrees,
  DEFAULT_MUTATION_WEIGHTS,
  deleteNode,
  identityMutation,
  insertNode,
  mutateConstant,
  mutateFeature,
  mutateOperator,
  MUTATE_CONSTANT_NEGATE_PROBABILITY,
  randomizeTree,
  rotateTree,
  simplifyConstants,
  swapOperands,
  weightedMutation,
} from './scalar-mutate.js';
export type {
  MutationWeightKey,
  ScalarMutationContext,
  ScalarMutationOperator,
} from './scalar-mutate.js';
export { runScalarSearch, searchScalars } from './scalar-search.js';
export type {
  ScalarDimensionFilter,
  ScalarEarlyStopOptions,
  ScalarFitOptions,
  ScalarLossFunction,
  ScalarLossFunctionExpression,
  ScalarObjectiveDataset,
  ScalarObjectiveExpression,
  ScalarSearchOptions,
  ScalarSearchProblem,
  ScalarSearchResult,
  ScalarSearchRunOptions,
  ScalarSearchRunProblem,
  ScalarSearchStopReason,
  ScalarWarmupMaxSizeOptions,
  SearchProgress,
} from './scalar-search.js';
export type { ScalarPopulationParallelOptions } from './scalar-batch-parallel.js';

export { paretoFront, scoreFront, selectFrontModel, ParetoFrontError } from './pareto-front.js';
export type { FrontCandidate, ScoredCandidate } from './pareto-front.js';

export { numericallyEquivalent, NumericEquivalenceError } from './numeric-equivalence.js';
export type { NumericEquivalenceOptions, NumericEquivalence } from './numeric-equivalence.js';
export {
  inferScalarDimension,
  solveParameterDimensions,
  unitToRationalDimension,
} from './scalar-dimension.js';
export type {
  DimensionInference,
  ParameterDimensionResult,
  RationalDimension,
  UnitDimensionOptions,
} from './scalar-dimension.js';

// Forward-mode AD over the plain functions surface (Dual-number overloading).
export { derivativeAt, valueAndDerivativeAt, gradientAt } from './grad-forward.js';
export type { DualFn, UnitValueAndDerivative } from './grad-forward.js';

export { fitScalarParameters } from './fit-scalar.js';
export type { FitScalarOptions, FitScalarResult } from './fit-scalar.js';

export {
  dwdMarginLoss,
  epsilonInsLoss,
  expLoss,
  hingeLoss,
  huberLoss,
  l1DistLoss,
  l1EpsilonInsLoss,
  l1HingeLoss,
  l2DistLoss,
  l2EpsilonInsLoss,
  l2HingeLoss,
  l2MarginLoss,
  logCoshLoss,
  logitDistLoss,
  logitMarginLoss,
  lpDistLoss,
  modifiedHuberLoss,
  perceptronLoss,
  periodicLoss,
  quantileLoss,
  sigmoidLoss,
  smoothedL1HingeLoss,
  zeroOneLoss,
} from './scalar-losses.js';
export type {
  DistanceScalarLossName,
  ElementwiseScalarLossFn,
  MarginScalarLossName,
  NamedScalarLoss,
  NamedScalarLossName,
  ParameterizedScalarLoss,
  ScalarLossDescriptor,
  ScalarLossOption,
  ScalarLossReduction,
} from './scalar-losses.js';
