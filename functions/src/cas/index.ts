/**
 * Computer-algebra barrel of `@danielsimonjr/mathts-functions` (#2682).
 *
 * The CAS sits above the expression evaluator (`support/evaluate.ts`), which
 * itself reads the `typed/` barrel, so it is its own layer: `cas/` may import
 * domain modules, `typed/`, `factories/` and `shared/`. No other layer may import
 * `cas/` (checker rule `layerImportsCas`). The polynomial leaves that `typed/`
 * and `algebra/` need (`polynomial/render`, `polynomial/size-limits`,
 * `polynomial/canonical-form`, `exact/polynomial-identity`, `polynomial/real-roots`)
 * live in `typed/`.
 *
 * @packageDocumentation
 */

export * from './symbolic-core/symbolic.js';
export * from './formula/index.js';

export { symbolicIntegral } from './integration/symbolic-integral.js';

// First-order uncertainty propagation: it evaluates expressions with the
// evaluator (`support/evaluate.ts`) and differentiates them symbolically, so it
// belongs to the CAS layer.
export {
  propagateUncertainty,
  computeUncertainty,
  type UncertaintyExpression,
  type UncertaintyPropagationOptions,
  type UncertaintyPropagationResult,
} from './symbolic-core/propagate-uncertainty.js';

export {
  functionSingularities,
  type FunctionSingularitiesOptions,
  type FunctionSingularitiesResult,
  type FunctionSingularity,
  type PeriodicSingularity,
  type SingularityKind,
} from './symbolic-core/singularities.js';

export { Wronskian, type WronskianOptions } from './symbolic-core/wronskian.js';
export { RSolve, type RSolveResult } from './equation-solving/rsolve.js';
// Symbolic polynomial algebra, extraction, extended factorization, Groebner/Eliminate, Convergents
export {
  extractSymbolicPolynomial,
  Coefficient,
  CoefficientList,
  Exponent,
  Collect,
  CoefficientArrays,
  Resultant,
  Discriminant,
  PolynomialGCD,
  Decompose,
  type ExtractedSymbolicPoly,
  type NestedCoefficientList,
  type CoefficientTensor,
  type PolynomialGCDOptions,
} from './symbolic-polynomial/poly-extract.js';

export {
  Factor,
  FactorList,
  FactorSquareFree,
  type FactorOptions,
  type FactorListEntry,
} from './symbolic-polynomial/poly-factor-ext.js';

export { GroebnerBasis, Eliminate } from './symbolic-polynomial/groebner-ext.js';
export { Convergents } from './symbolic-polynomial/convergents.js';

// Parametric, multivariate, high-degree complex equation solving and FindInstance
export {
  Solve,
  SolveValues,
  NSolveValues,
  FindInstance,
  type SolveValue,
  type SymbolicSolveOptions,
  type InstanceDomain,
} from './symbolic-solve/parametric-system-solve.js';

// Symbolic linear algebra & unified numeric/symbolic MATLAB matrix functions
export {
  SymbolicMatrix,
  symMatrix,
  symDet,
  symInv,
  symEig,
  symLu,
  symChol,
  symColspace,
  symCond,
  symCtranspose,
  symDiag,
  symExpm,
  symLogm,
  symFunm,
  symRank,
  symJordan,
  adjoint,
  unifiedChol as chol,
  colspace,
  unifiedEig as eig,
  jordan,
  logm,
  lu,
  type SymEntryInput,
  type SymMatrixInput,
  type SymbolicEigResult,
  type SymbolicLuResult,
  type SymbolicJordanResult,
} from './symbolic-matrix/symbolic-matrix.js';

// MATLAB & Mathcad symbolic core toolbox
export {
  SymExpr,
  SymFunction,
  sym,
  syms,
  vpa,
  floatDigits,
  argnames,
  formula,
  has,
  findSymType,
  hasSymType,
  isSymType,
  mapSymType,
  unifiedFold as fold,
  type SymInput,
  type SymFlag,
} from './symbolic-toolbox/sym-core.js';

// MATLAB relational, predicate, array construction, and symbolic-aware operators
export {
  all,
  any,
  eq,
  ne,
  lt,
  le,
  gt,
  ge,
  isequaln,
  isfinite,
  isinf,
  isnan,
  logical,
  symCat,
  unifiedCat as cat,
  unifiedHorzcat as horzcat,
  colon,
  ldivide,
  unifiedMpower as mpower,
  unifiedMldivide as mldivide,
  unifiedMrdivide as mrdivide,
  mtimes,
  symMax,
  symMin,
} from './symbolic-toolbox/sym-operators.js';

// Symbolic domains, Boolean algebra, CAD, quantifiers, and theorem proving
export {
  Integers,
  GaussianIntegers,
  Algebraics,
  inDomain,
  symIn,
  type DomainValue,
  type SymbolicDomain,
  type DomainName,
} from './symbolic-logic/domains.js';
export { notElement } from './symbolic-logic/not-element.js';

export {
  LogicalExpand,
  CylindricalDecomposition,
  Exists,
  ForAll,
  isAlways,
  type QuantifierDomain,
  type IsAlwaysOptions,
} from './symbolic-logic/logic-cad.js';

// Mathcad solve blocks: numeric, symbolic and differential equations over one region
export { solveBlock } from './solve-block/index.js';
export type {
  OdeBlockFunction,
  OdeBlockOptions,
  SolveBlock,
  SolveBlockDefinition,
  SolveBlockFunction,
  SolveBlockGuess,
  SolveBlockMethod,
  SolveBlockMultiStart,
  SolveBlockObjective,
  SolveBlockParameters,
  SolveBlockSolution,
  SolveBlockValues,
  SymbolicSolution,
} from './solve-block/index.js';
// Exact equation solving, differential and recurrence equations (#1621)
export {
  Roots,
  NRoots,
  NSolve,
  ToRadicals,
  RootReduce,
  type RadicalOptions,
} from './equation-solving/root-forms.js';
export {
  isolate,
  finverse,
  poles,
  equationsToMatrix,
  symLinsolve,
  findDecoupledBlocks,
  type IsolateOptions,
  type PoleResult,
  type EquationMatrix,
  type SymbolicLinearSolution,
  type DecoupledBlocks,
} from './equation-solving/equation-tools.js';
export { DSolve, type DSolveResult } from './differential-equations/dsolve.js';
export {
  NDSolve,
  ParametricNDSolve,
  type OdeSolutionFunction,
  type NDSolveOptions,
  type NDSolveResult,
  type ParametricSolution,
} from './differential-equations/ndsolve.js';
export { AsymptoticDSolveValue } from './differential-equations/series-dsolve.js';
export {
  pdeCoefficients,
  pdeCoefficientsToDouble,
  type PdeCoefficients,
  type PdeCoefficientsOptions,
  type PdeCoefficientState,
  type NumericPdeCoefficient,
} from './differential-equations/pde-coefficients.js';
export {
  RecurrenceTable,
  solveRecurrence,
  type RecurrenceTableOptions,
  type RecurrenceSolution,
} from './recurrence-equations/recurrence-table.js';
export { AsymptoticRSolveValue } from './recurrence-equations/asymptotic-recurrence.js';

// Series, limits, function analysis and discrete calculus (#1620)
export {
  SeriesData,
  Series,
  SeriesCoefficient,
  SeriesNormal,
  BigO,
  ComposeSeries,
  InverseSeries,
  type SeriesCenter,
  type SeriesOptions,
} from './series/series-data.js';
export {
  Limit,
  DiscreteLimit,
  DiscreteMaxLimit,
  DiscreteMinLimit,
  type LimitOptions,
  type DiscreteLimitOptions,
} from './limits/exact-limit.js';
export {
  D,
  type DerivativeSpec,
  type DerivativeOptions,
  type DerivativeResult,
} from './function-properties/derivative-operator.js';
export {
  discontPoints,
  isContinuous,
  type DiscontinuityKind,
  type DiscontinuityPoint,
} from './function-properties/continuity.js';
export {
  localExtrema,
  localMaxima,
  localMinima,
  globalExtrema,
  globalMaxima,
  globalMinima,
  FunctionMonotonicity,
  FunctionPeriod,
  functionAnalysis,
  type ExtremumPoint,
  type MonotonicityOptions,
  type MonotonicityResult,
  type FunctionAnalysis,
} from './function-properties/extrema.js';
export { Reduce, type SymbolicReduceOptions } from './function-properties/reduce-conditions.js';
export {
  UnitStep,
  DiscreteDelta,
  DiscreteConvolve,
  UnilateralDiscreteConvolve,
  BilateralZTransform,
  InverseBilateralZTransform,
  InverseFourierSequenceTransform,
  ListZTransform,
  type BilateralZTransformResult,
  type InverseBilateralZTransformOptions,
  type ListZTransformEntry,
} from './discrete-calculus/discrete-transforms.js';
export {
  DiscreteShift,
  DiscreteRatio,
  Casoratian,
  ContinuedFractionK,
  RFixedPoints,
  RStabilityConditions,
  type ShiftSpec,
  type ContinuedFractionOptions,
  type StabilityCondition,
} from './discrete-calculus/shift-operators.js';
export {
  DirichletTransform,
  DirichletConvolve,
  NorlundB,
} from './discrete-calculus/dirichlet-series.js';
export {
  FindRepeat,
  FindTransientRepeat,
  FindSequenceFunction,
} from './discrete-calculus/find-patterns.js';
export { ResidueSum, type ResidueSumOptions } from './symbolic-toolbox/residue-sum.js';
// #1666, #1667: nonlinear and input-affine control systems
export {
  AffineStateSpaceModel,
  NonlinearStateSpaceModel,
  affineStateSpaceModel,
  nonlinearStateSpaceModel,
  stateSpaceTransform,
  systemsModelLinearity,
  systemsModelVectorRelativeOrders,
  type AffineEquations,
  type ModelLinearity,
  type NonlinearEquations,
  type NonlinearModelOptions,
  type NonlinearTransformation,
  type ControlModelInput,
} from './control-symbolic/nonlinear-models.js';
export {
  asymptoticOutputTracker,
  carlemanLinearize,
  feedbackLinearize,
  stateTransformationLinearize,
  type CarlemanLinearization,
  type FeedbackLinearization,
  type OutputTracker,
  type StateTransformationLinearization,
} from './control-symbolic/exact-linearization.js';
