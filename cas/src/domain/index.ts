/**
 * Computer algebra shared by the CAS and functions entry points.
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

// Mathcad worksheets: the notation is in the expression package, the calculus is here
export { worksheet, type WorksheetHostOptions } from './worksheet-host/worksheet.js';
export { symbolicEvaluate } from './worksheet-host/symbolic-steps.js';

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
// Poles, residues and contour integrals of expressions (#1629).
export {
  functionPoles,
  type FunctionPole,
  type FunctionPolesOptions,
  type PoleRegion,
} from './symbolic-toolbox/function-poles.js';
export {
  contourIntegrate,
  type CirclePath,
  type ContourIntegrateResult,
  type PolygonPath,
} from './symbolic-toolbox/contour-integrate.js';
// Integration, differentiation, vector calculus, asymptotics and differential equations (#1619)
export {
  ArcCurvature,
  hessian,
  Normalize,
  potential,
  vectorPotential,
} from './vector-fields/symbolic-operators.js';
export { TransformedField, type FieldChart } from './vector-fields/transformed-field.js';
export {
  Area,
  LineIntegrate,
  NLineIntegrate,
  NSurfaceIntegrate,
  SurfaceIntegrate,
  Volume,
  type CircleCurve,
  type CurveInput,
  type ParametricCurve,
  type ParametricSolid,
  type ParametricSurface,
  type SphereSurface,
  type SurfaceInput,
  type TriangleSurface,
} from './vector-fields/curve-surface-integrals.js';
export type { ParameterRange } from './vector-fields/field-input.js';
export {
  changeIntegrationVariable,
  IntegrateChangeVariables,
  integrateByParts,
} from './integration-transforms/change-variables.js';
export {
  Dt,
  functionalDerivative,
  type TotalDerivativeOptions,
} from './variational-calculus/total-derivative.js';
export { FunctionDomain, FunctionRange } from './domain-and-range/function-domain.js';
export {
  vpaintegral,
  vpasum,
  type VpaIntegralOptions,
  type VpaOptions,
} from './vpa-calculus/vpa-integral-sum.js';
export {
  AsymptoticEqual,
  AsymptoticEquivalent,
  AsymptoticGreater,
  AsymptoticGreaterEqual,
  AsymptoticLess,
  AsymptoticLessEqual,
  MaxLimit,
  MinLimit,
  type LimitBoundOptions,
  type LimitDirection,
} from './asymptotic-analysis/limit-bounds.js';
export {
  AsymptoticExpectation,
  AsymptoticIntegrate,
  AsymptoticProbability,
  DiscreteAsymptotic,
  type AsymptoticDistribution,
  type AsymptoticOptions,
} from './asymptotic-analysis/asymptotic-integrals.js';
export {
  symCumprod,
  symCumsum,
  type CumulativeDirection,
  type CumulativeInput,
  type CumulativeResult,
} from './symbolic-toolbox/sym-cumulative.js';
export { DSolveValue } from './differential-equations/dsolve-value.js';
export { DSolveChangeVariables } from './differential-equations/change-ode-variables.js';
export {
  DifferentialRootReduce,
  type DifferentialRootForm,
} from './differential-equations/differential-root.js';
export { GreenFunction } from './differential-equations/green-function.js';
export {
  DEigensystem,
  DEigenvalues,
  type EigensystemOptions,
  type SymbolicEigensystem,
} from './differential-equations/symbolic-eigen.js';
export {
  NDEigensystem,
  NDEigenvalues,
  type NDEigenOptions,
  type NumericEigensystem,
} from './differential-equations/numeric-eigen.js';
export {
  NDSolveValue,
  type InterpolatedSolution,
} from './differential-equations/nd-solve-value.js';
export type { InterpolatedField } from './differential-equations/nd-evolution.js';
// Integral transforms, symbolic sums and recurrences (#1622)
export {
  LaplaceTransform,
  InverseLaplaceTransform,
  ilaplace,
  BilateralLaplaceTransform,
  InverseBilateralLaplaceTransform,
  type InverseBilateralLaplaceOptions,
} from './integral-transforms/laplace-transforms.js';
export {
  FourierTransform,
  InverseFourierTransform,
  symbolicFourier,
  ifourier,
  FourierCosTransform,
  FourierSinTransform,
  InverseFourierCosTransform,
  InverseFourierSinTransform,
  type FourierTransformOptions,
} from './integral-transforms/fourier-transforms.js';
export {
  FourierCosCoefficient,
  FourierSinCoefficient,
  FourierCosSeries,
  FourierSinSeries,
  FourierTrigSeries,
  type FourierSeriesOptions,
} from './integral-transforms/fourier-series.js';
export {
  htrans,
  ihtrans,
  InverseHilbertTransform,
} from './integral-transforms/hilbert-transforms.js';
export {
  MellinTransform,
  InverseMellinTransform,
  MellinConvolve,
  type InverseMellinOptions,
} from './integral-transforms/mellin-transforms.js';
export {
  HankelTransform,
  InverseHankelTransform,
  type HankelTransformOptions,
} from './integral-transforms/hankel-transforms.js';
export { RadonTransform, InverseRadonTransform } from './integral-transforms/radon-transforms.js';
export { UnilateralConvolve } from './integral-transforms/unilateral-convolve.js';
export {
  ZTransform,
  ztrans,
  InverseZTransform,
  iztrans,
  GeneratingFunction,
  ExponentialGeneratingFunction,
  FourierSequenceTransform,
} from './symbolic-sums/sequence-transforms.js';
export { symsum, symprod, TruncateSum } from './symbolic-sums/symbolic-sums.js';
export { type SumBound } from './symbolic-sums/sum-bounds.js';
export { NSum, NProduct, type NSumMethod, type NSumOptions } from './symbolic-sums/numeric-sums.js';
export { AsymptoticSum, AsymptoticProduct } from './symbolic-asymptotics/asymptotic-sums.js';
export {
  SumConvergence,
  type ConvergenceCondition,
} from './symbolic-asymptotics/sum-convergence.js';
export { DifferenceDelta, DifferenceQuotient } from './recurrences/difference-operators.js';
export {
  LinearRecurrence,
  FindLinearRecurrence,
  FindGeneratingFunction,
  type ExactEntry as SequenceEntry,
} from './recurrences/linear-recurrences.js';
export {
  DifferenceRootReduce,
  RSolveValue,
  type DifferenceRootReduction,
} from './recurrences/difference-root-reduce.js';
// dsolve, reduction of differential-algebraic systems and parametric solutions (#1623)
export { dsolve, type DsolveOptions } from './differential-equations/matlab-dsolve.js';
export {
  ParametricNDSolveValue,
  type ParametricSolutionValue,
  type ParametricValue,
} from './differential-equations/parametric-nd-solve-value.js';
export { type DaeOptions } from './dae-systems/dae-text.js';
export {
  reduceDifferentialOrder,
  odeToVectorField,
  type DerivativeRelation,
  type ReducedOrderSystem,
  type OdeVectorField,
} from './dae-systems/order-reduction.js';
export {
  odeFunction,
  daeFunction,
  massMatrixForm,
  type OdeFunctionOptions,
  type OdeState,
  type OdeCallback,
  type DaeCallback,
  type MassMatrixForm,
} from './dae-systems/ode-function.js';
export {
  isLowIndexDAE,
  daeIncidenceMatrix,
  reduceDAEIndex,
  reduceDAEToODE,
  type DaeToOdeResult,
  type ReducedIndexSystem,
} from './dae-systems/index-reduction.js';
export {
  reduceRedundancies,
  type ReducedRedundancies,
  type ReplacedFunction,
} from './dae-systems/redundancies.js';

// Finite and number fields, polynomial algebra, exact cylindrical decomposition, quantifiers, symbolic
// matrices and functions, and the Mathcad symbolic keywords (#1625; `ToNumberField`: #1626)
export {
  ToNumberField,
  IsolatingInterval,
  RootApproximant,
  QuadraticIrrationalQ,
  type IsolatingRectangle,
} from './number-fields/number-field-forms.js';
export type { AlgebraicInputValue, NumberFieldElement } from './number-fields/algebraic-tower.js';
export {
  FiniteField,
  FiniteFieldElement,
  PrimitivePolynomialQ,
  type FiniteFieldObject,
  type FiniteFieldOptions,
  type FiniteFieldRepresentation,
  type FiniteFieldValue,
} from './finite-fields/finite-field-core.js';
export {
  FiniteFieldElementNorm,
  FiniteFieldElementTrace,
  FiniteFieldElementPrimitiveQ,
  FrobeniusAutomorphism,
  FiniteFieldIndex,
  FromFiniteFieldIndex,
  FromFiniteField,
  ToFiniteField,
  FiniteFieldEmbedding,
  type FiniteFieldEmbeddingMap,
  type FiniteFieldSource,
} from './finite-fields/finite-field-maps.js';
export {
  PolynomialExtendedGCD,
  PolynomialMod,
  PolynomialQuotientRemainder,
  PolynomialReduce,
  PolynomialReduction,
  polynomialReduce,
  type MonomialOrderOptions,
  type PolynomialModulusOption,
  type PolynomialReduceResult,
} from './polynomial-algebra/polynomial-division.js';
export {
  Subresultants,
  SubresultantPolynomials,
  SubresultantPolynomialRemainders,
} from './polynomial-algebra/subresultants.js';
export {
  SymmetricPolynomial,
  SymmetricReduction,
} from './polynomial-algebra/symmetric-polynomials.js';
export {
  CoefficientRules,
  Cyclotomic,
  MonomialList,
  poly2sym,
  polynomialDegree,
  sym2poly,
  type CoefficientRule,
} from './polynomial-algebra/polynomial-terms.js';
export {
  ApartSquareFree,
  FactorSquareFreeList,
  FactorTerms,
  FactorTermsList,
  IrreduciblePolynomialQ,
  type IrreducibleOptions,
} from './polynomial-algebra/polynomial-factors.js';
export { RootSum, SolveAlways, type RootSumResult } from './polynomial-algebra/root-sum.js';
export { PolynomialSumOfSquaresList } from './polynomial-algebra/sum-of-squares.js';
export {
  AsymptoticSolve,
  type AsymptoticSolveOptions,
} from './polynomial-algebra/asymptotic-solve.js';
export {
  symNthroot,
  symReshape,
  symSort,
  symTranspose,
  symTril,
  symTriu,
  symVertcat,
  type SymSortOptions,
  type SymSortResult,
} from './symbolic-matrix/symbolic-arrays.js';
export type { SymArrayInput } from './symbolic-matrix/exact-rows.js';
export {
  symNorm,
  symOrth,
  symPinv,
  symQr,
  symRref,
  symSqrtm,
  symSvd,
  type SymbolicQrResult,
  type SymbolicSvdResult,
  type SymNormOrder,
  type SymOrthOptions,
} from './symbolic-matrix/symbolic-factorizations.js';
export { symfalse, symfun, symFunType, symtrue } from './symbolic-toolbox/sym-function-types.js';
export {
  symfunmatrix,
  symfunmatrix2symfun,
  symmatrix,
  symmatrix2sym,
  SymMatrixExpr,
  SymMatrixFunction,
  type SymMatrixOperand,
} from './symbolic-toolbox/sym-matrix-variables.js';
export { sympref, type SymPreferenceName } from './symbolic-toolbox/sym-preference-access.js';
export type { SymPreferences } from './symbolic-core/sym-preferences.js';
export { Complexes, Reals } from './symbolic-logic/domains.js';
export {
  CylindricalDecompositionFunction,
  GenericCylindricalDecomposition,
  SemialgebraicComponentInstances,
  type CylindricalDecompositionFunctionResult,
  type GenericDecomposition,
} from './cell-decomposition/real-decomposition.js';
export { Resolve } from './cell-decomposition/resolve.js';
export { denom, numer } from './expression-forms/rational-parts.js';
export { rectangular } from './expression-forms/rectangular-form.js';
export {
  decomp,
  explicit,
  type DecompOptions,
  type DecompPart,
  type DecompResult,
} from './expression-forms/explicit-values.js';
export {
  confrac,
  type ConfracOptions,
  type ConfracResult,
} from './expression-forms/function-continued-fraction.js';
export { symbolicPrincipalValue } from './expression-forms/symbolic-principal-value.js';

export { hamiltonianVectorField, poissonBracket } from './vector-fields/hamiltonian.js';
