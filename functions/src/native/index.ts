/**
 * Machine learning, graph, number theory and scalar search modules
 * without `mathTyped` dispatch overhead (#2682).
 *
 * @packageDocumentation
 */

export { ols } from './ml/ols.js';
export type { OlsOptions, OlsResult } from './ml/ols.js';

export { ridge, lasso, elasticNet } from './ml/regularized-regression.js';
export type {
  RidgeOptions,
  CoordinateDescentOptions,
  RegularizedRegressionResult,
} from './ml/regularized-regression.js';

export { logisticRegression } from './ml/logistic-regression.js';
export type {
  LogisticRegressionOptions,
  LogisticRegressionResult,
} from './ml/logistic-regression.js';

export { dbscan, knnClassify, knnRegress } from './ml/dbscan-knn.js';

export { gaussianKDE } from './ml/kde.js';
export type { GaussianKDEOptions, GaussianKDEResult } from './ml/kde.js';

export { glm } from './ml/glm.js';
export type { GlmFamily, GlmLink, GlmOptions, GlmResult } from './ml/glm.js';

export {
  bfs,
  dfs,
  floydWarshall,
  bellmanFord,
  closenessCentrality,
  harmonicCentrality,
} from './graph/traversal-centrality.js';
export type { BellmanFordResult } from './graph/traversal-centrality.js';

export { maxFlow, minCut, astar, hungarian } from './graph/optimization.js';
export type {
  MaxFlowResult,
  MinCutResult,
  AStarResult,
  HungarianResult,
} from './graph/optimization.js';

export {
  graphColoring,
  maxClique,
  louvainCommunities,
  katzCentrality,
  isIsomorphic,
} from './graph/community-coloring.js';

export {
  continuedFraction,
  eulerNumbers,
  stirlingS1,
  discreteLog,
  primitiveRoot,
  multiplicativeOrder,
  kroneckerSymbol,
  permutationsGen,
  combinationsGen,
} from './numbertheory/extra.js';

export {
  modPow,
  prevPrime,
  legendreSymbol,
  sqrtMod,
  isCarmichael,
} from './numbertheory/modular.js';

export {
  isSquarefree,
  radical,
  bigOmega,
  smallOmega,
  liouvilleLambda,
  vonMangoldt,
  mertens,
  isPerfect,
  isPerfectPower,
  isPrimePower,
  integerSqrt,
  integerNthRoot,
  digitSum,
  digitalRoot,
  collatzSteps,
  primorial,
} from './numbertheory/arithmetic-functions.js';

export {
  motzkin,
  narayana,
  schroder,
  delannoy,
  pell,
  tribonacci,
  eulerianNumber,
  lahNumber,
  integerPartitionsGen,
  compositionsGen,
  grayCode,
  binomialMod,
} from './numbertheory/sequences.js';

export {
  linearDiophantine,
  pellSolve,
  frobeniusNumber,
  zeckendorf,
  sumOfTwoSquares,
  egyptianFraction,
  fareySequence,
} from './numbertheory/diophantine.js';

export { hermiteNormalForm, smithNormalForm, lll } from './numbertheory/integer-matrices.js';

// Scalar trees. `ln` lowers to natural `log`, `log` lowers to `log10`.
// A formula string is rejected.
export { evaluateScalar, scalar, ScalarEvalError } from './scalar/scalar-eval.js';
export type { ScalarScope } from './scalar/scalar-eval.js';
export { compileScalar, compileScalarGradient } from './scalar/scalar-compile.js';
export type {
  CompileScalarOptions,
  ScalarBatchResult,
  CompiledScalar,
  CompiledScalarGradient,
} from './scalar/scalar-compile.js';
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
} from './scalar/scalar-mutate.js';
export type {
  MutationWeightKey,
  ScalarMutationContext,
  ScalarMutationOperator,
} from './scalar/scalar-mutate.js';
export { runScalarSearch, searchScalars } from './scalar/scalar-search.js';
export type {
  ScalarDimensionFilter,
  ScalarFitOptions,
  ScalarSearchOptions,
  ScalarSearchProblem,
  ScalarSearchResult,
  ScalarSearchRunOptions,
  ScalarSearchRunProblem,
  ScalarSearchStopReason,
  SearchProgress,
} from './scalar/scalar-search.js';
export type { ScalarPopulationParallelOptions } from './scalar/scalar-batch-parallel.js';

export {
  paretoFront,
  scoreFront,
  selectFrontModel,
  ParetoFrontError,
} from './scalar/pareto-front.js';
export type { FrontCandidate, ScoredCandidate } from './scalar/pareto-front.js';

export { numericallyEquivalent, NumericEquivalenceError } from './scalar/numeric-equivalence.js';
export type {
  NumericEquivalenceOptions,
  NumericEquivalence,
} from './scalar/numeric-equivalence.js';
export {
  inferScalarDimension,
  solveParameterDimensions,
  unitToRationalDimension,
} from './scalar/scalar-dimension.js';
export type {
  DimensionInference,
  ParameterDimensionResult,
  RationalDimension,
  UnitDimensionOptions,
} from './scalar/scalar-dimension.js';

// Forward-mode AD over the plain functions surface (Dual-number overloading).
export { derivativeAt, valueAndDerivativeAt, gradientAt } from './scalar/grad-forward.js';
export type { DualFn } from './scalar/grad-forward.js';

export { fitScalarParameters } from './scalar/fit-scalar.js';
export type { FitScalarOptions, FitScalarResult } from './scalar/fit-scalar.js';
