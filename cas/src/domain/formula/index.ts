/**
 * CAS formula manipulation, equation operations, simplification options,
 * function analysis predicates, and special-function reductions (#1618).
 *
 * @packageDocumentation
 */

export {
  coeffs,
  coeffsWithTerms,
  compose,
  horner,
  numden,
  simplifyFraction,
  subexpr,
  expandNumerator,
  expandDenominator,
  partialFractions,
  partialFractionElements,
  polynomialExpressionQ,
  rationalExpressionQ,
  type CoeffsMode,
  type CoeffsWithTermsResult,
  type PartialFractionDecomposition,
  type PartialFractionTerm,
  type SimplifyFractionOptions,
  type SubexprReplacement,
  type SubexprResult,
} from './formula-ops.js';

export {
  lhs,
  rhs,
  addSides,
  subtractSides,
  multiplySides,
  divideSides,
  applySides,
  between,
  strictInequalities,
  isStrictInequality,
  regionFunction,
  type ClosedInterval,
  type RegionPredicate,
} from './equations.js';

export {
  refine,
  complexityFunction,
  excludedForms,
  generateConditions,
  timeConstraint,
  transformationFunctions,
  type CasSimplifyOptions,
  type ComplexityFunction,
  type ExcludedFormPattern,
  type ExcludedFormsSpec,
  type GeneratedConditionsResult,
  type TimeConstraintSpec,
  type TransformationFunctionsSpec,
  type TransformationStep,
} from './simplify-api.js';

export {
  functionDiscontinuities,
  functionContinuous,
  functionAnalytic,
  functionMeromorphic,
  functionConvexity,
  functionSurjective,
  functionBijective,
  type AnalysisDomain,
  type FunctionConvexityResult,
  type FunctionDiscontinuitiesResult,
} from './function-analysis.js';

export {
  meijerGReduce,
  foxHReduce,
  type FoxHForm,
  type FoxHParam,
  type HypergeometricOrders,
  type MeijerGForm,
} from './special-reduce.js';
