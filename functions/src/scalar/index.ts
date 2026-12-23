/**
 * Scalar expression trees, differentiation, fitting and search.
 *
 * @packageDocumentation
 */

// Scalar trees and unified operator registry. `ln` lowers to natural `log`, `log` lowers to `log10`.
// A formula string is rejected.
export {
  defineScalarOperator,
  getScalarBinaryOperator,
  getScalarNaryOperator,
  getScalarOperator,
  getScalarUnaryOperator,
  hasScalarBinaryOperator,
  hasScalarNaryOperator,
  hasScalarUnaryOperator,
  isCustomScalarOperator,
  listCustomScalarOperators,
  removeScalarOperator,
} from '@danielsimonjr/mathts-expression';
export type {
  CustomScalarOperatorName,
  ScalarArgumentDimensionRule,
  ScalarBinaryDimensionRule,
  ScalarBinaryOperatorName,
  ScalarBinaryOperatorSpec,
  ScalarBridgeTarget,
  ScalarNaryOperatorName,
  ScalarNaryOperatorSpec,
  ScalarOperatorDefinition,
  ScalarOperatorHandle,
  ScalarOperatorSpec,
  ScalarOperatorTraits,
  ScalarUnaryDimensionRule,
  ScalarUnaryOperatorName,
  ScalarUnaryOperatorSpec,
} from '@danielsimonjr/mathts-expression';
// User-defined operators: a formula, and operators keyed by arity (#1647).
export { defineScalarOperatorFromFormula } from './user-operators/formula-operator.js';
export type { FormulaOperatorOptions } from './user-operators/formula-operator.js';
export { scalarOperatorSet } from './user-operators/operator-set.js';
export type {
  ScalarOperatorEntry,
  ScalarOperatorFormula,
  ScalarOperatorsByArity,
} from './user-operators/operator-set.js';
export { evaluateScalar, scalar, ScalarEvalError } from './scalar-eval.js';
export type { ScalarScope } from './scalar-eval.js';
export {
  compileScalar,
  compileScalarGradient,
  compileScalarVariableGradient,
  evalDiffTreeArray,
} from './scalar-compile.js';
export type {
  CompileScalarOptions,
  ScalarBatchResult,
  CompiledScalar,
  CompiledScalarGradient,
  CompiledScalarVariableGradient,
  EvalDiffTreeArrayOptions,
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
  SearchCheckpoint,
  SearchProgress,
  SerializedComplexityFrequency,
  SerializedHallOfFame,
  SerializedIndividual,
  SerializedIsland,
  SerializedSearchNumber,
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

// Symbolic regression estimator, persistence, monitoring, operator extensions, and exports (#1653).
export {
  bindScalarParameters,
  frontToCsv,
  parseEquationCsv,
  scalarToEquationString,
  sympy2jax,
  sympy2torch,
  toJaxSource,
  toJsSource,
  toOnnxGraph,
  toSympySource,
  toTensorFlowGraph,
  toTorchSource,
} from './scalar-export.js';
export type {
  EquationCsvRow,
  FrontCsvOptions,
  JaxExport,
  OnnxGraphDescriptor,
  OnnxGraphInitializer,
  OnnxGraphNode,
  ScalarCodeExportOptions,
  ScalarFormatOptions,
  ScalarGraphExportOptions,
  TensorFlowGraphDescriptor,
  TensorFlowGraphNode,
  TorchExport,
} from './scalar-export.js';

export { StructuredLoggerSpec, TensorBoardLoggerSpec } from './scalar-logger.js';
export type {
  AbstractLoggerSpec,
  LoggerEndSummary,
  LoggerScalarEvent,
  LoggerStartMetadata,
  StructuredLoggerOptions,
  TensorBoardLoggerOptions,
  TensorBoardScalarRecord,
  TracingFrontEntry,
  TracingRecord,
} from './scalar-logger.js';

export {
  createBreakConnectionMutation,
  createFormConnectionMutation,
  DEFAULT_BINARY_OPERATORS,
  DEFAULT_UNARY_OPERATORS,
  extendOperators,
  extractExtraMappings,
} from './scalar-extensions.js';
export type {
  BreakConnectionMutation,
  ExpressionSpec,
  FormConnectionMutation,
  GraphMutationConfig,
  OperatorDescriptor,
  OperatorExtensionBase,
  OperatorExtensionResult,
  OperatorExtraMappings,
} from './scalar-extensions.js';

export { MultitargetSymbolicRegressor, SymbolicRegressor } from './scalar-regressor.js';
export type {
  ColumnarFeatureInput,
  FeatureMatrixInput,
  MultiTargetMatrixInput,
  RegressorDeserializeOptions,
  RegressorEquationRow,
  RegressorEquationsOptions,
  RegressorStorageAdapter,
  SerializedMultitargetSymbolicRegressor,
  SerializedRegressorRow,
  SerializedSymbolicRegressor,
  SymbolicRegressorFitOptions,
  SymbolicRegressorOptions,
  TargetVectorInput,
} from './scalar-regressor.js';

// Expression specifications: templates, shared subexpressions, composition (#1654).
export { AbstractExpressionSpec } from './expression-specs/abstract-expression-spec.js';
export type {
  ExpressionSpecContext,
  ExpressionSpecExports,
  GenotypeMutation,
  ScalarExpressionView,
  ScalarGenotype,
} from './expression-specs/abstract-expression-spec.js';
export { ComposableExpression } from './expression-specs/composable-expression.js';
export type {
  ComposableArgument,
  ComposableColumn,
} from './expression-specs/composable-expression.js';
export { GraphExpressionSpec } from './expression-specs/graph-expression.js';
export type { GraphExpressionOptions } from './expression-specs/graph-expression.js';
export { scalarDerivative } from './expression-specs/scalar-tree-derivative.js';
export { StandardExpressionSpec } from './expression-specs/standard-expression.js';
export {
  TemplateExpression,
  TemplateExpressionSpec,
  templateSpec,
} from './expression-specs/template-expression.js';
export type { TemplateExpressionDefinition } from './expression-specs/template-expression.js';
export type {
  TemplateCombiner,
  TemplateFunction,
  TemplateParameter,
} from './expression-specs/template-combiner.js';
export type { ScalarPrecision } from './tape-engine/scalar-precision.js';
export {
  compileScalarTyped,
  complexScalarType,
  ScalarTypeSpec,
} from './typed-values/scalar-type-spec.js';
export type {
  CompiledTypedScalar,
  CompileScalarTypedOptions,
  ComplexScalarTypeOptions,
  ScalarTypeDefinition,
  TypedBatchResult,
} from './typed-values/scalar-type-spec.js';
export { searchTypedScalars } from './typed-values/typed-search.js';
export type {
  TypedEquation,
  TypedSearchOptions,
  TypedSearchProblem,
  TypedSearchResult,
} from './typed-values/typed-search.js';

// Evolution controls: mutations, plugins and migration (#1651).
export {
  AbstractMutation,
  BacksolveMutation,
  builtInMutation,
  ConstantMutation,
  OperatorMutation,
  OptimizeMutation,
  SimplifyMutation,
} from './evolution/scalar-mutations.js';
export type {
  ConstantMutationOptions,
  MutationOutcome,
  MutationWeights,
  SimplifyMutationMode,
} from './evolution/scalar-mutations.js';
export type { BacksolveOptions } from './evolution/backsolve.js';
export type { ScalarEvolutionOptions } from './evolution/evolution-options.js';
export {
  AbstractPlugin,
  AdaptiveMutationWeightsPlugin,
  AdaptiveParsimonyPlugin,
  MutationBurstPlugin,
  SimulatedAnnealingPlugin,
} from './evolution/evolution-plugins.js';
export type {
  MutationEvent,
  MutationStep,
  PluginHooks,
  PluginIslandContext,
  PluginMember,
  PluginSearchEvent,
} from './evolution/evolution-plugins.js';
export type { MutationSearchAccess } from './scalar-mutate.js';

// Row batches and data preparation (#1652).
export { denoiseTarget } from './data-scale/denoise.js';
export type { DenoisedTarget, DenoiseTargetOptions } from './data-scale/denoise.js';
export { forestFeatureImportances, selectKFeatures } from './data-scale/feature-selection.js';
export type { FeatureForestOptions } from './data-scale/feature-selection.js';
export type { ScalarBatchingOptions } from './data-scale/row-batches.js';

// Derivative modes (#1649).
export type { CompileScalarGradientOptions } from './scalar-compile.js';
export type { ScalarAutodiffMode } from './tape-engine/reverse-sweep.js';
