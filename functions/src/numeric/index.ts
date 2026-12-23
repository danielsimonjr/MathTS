export type {
  SolveODESolution,
  ODEMatrixSolution,
  ODEOptions,
  ForcingFunction,
  SolveODEFunction,
  StepMonitorCallback,
  StepMonitorEntry,
  StepMonitorRecorder,
  StepMonitorSpec,
  WorkingPrecisionSpec,
  WorkingPrecisionValue,
} from './ode/solveODE.js';

export {
  StepMonitor,
  WorkingPrecision,
  type StepMonitorFactory,
  type WorkingPrecisionFactory,
} from './ode/ode-options.js';

export { sbval, statespace, Stiffb, Stiffr } from './ode/mathcad-ode.js';
export type {
  SbvalOptions,
  StateSpaceInputForcing,
  StateSpaceOptions,
  StateSpaceSolution,
  MathcadStiffOptions,
  MathcadODESolution,
} from './ode/mathcad-ode.js';

export { SystemModelSimulate } from './ode/system-model-simulate.js';
export type {
  StateSpaceSystemModel,
  TransferFunctionSystemModel,
  NonlinearOdeSystemModel,
  SystemModelInput,
  SystemModelSimulateOptions,
  SystemModelSimulationResult,
} from './ode/system-model-simulate.js';

export {
  SolidDisplacementCondition,
  SolidFixedCondition,
  SolidMechanicsStrain,
  SolidMechanicsStress,
  VonMisesStress,
} from './mechanics/solid-mechanics.js';
export type {
  SolidBoundaryPredicate,
  PrescribedDisplacement,
  SolidDisplacementConditionOptions,
  SolidDisplacementConditionSpec,
  SolidFixedConditionOptions,
  SolidFixedConditionSpec,
  SolidMechanicsStrainOptions,
  SolidMechanicsStrainResult,
  SolidMechanicsMaterial,
  SolidMechanicsStressOptions,
  SolidMechanicsStressResult,
  VonMisesStressInput,
  VonMisesStressOptions,
} from './mechanics/solid-mechanics.js';

export { clamp, sigmoid } from './elementwise-and-fitting/cumulative-and-log-domain.js';

export type { VectorField, NumericJacobianOptions } from './root-finding/numeric-jacobian.js';

export { newton, secant, halley } from './root-finding/open-root-finders.js';
export type {
  NewtonOptions,
  SecantOptions,
  HalleyOptions,
} from './root-finding/open-root-finders.js';

export { fsolve, root } from './root-finding/fsolve.js';
export type { FsolveOptions } from './root-finding/fsolve.js';

export {
  cg,
  minres,
  gmres,
  bicgstab,
  incompleteLU,
  incompleteCholesky,
} from './matrix-numerics/krylov.js';
export type {
  LinearOperatorInput,
  Preconditioner,
  KrylovOptions,
  GmresOptions,
  KrylovResult,
} from './matrix-numerics/krylov.js';

export { eigsh } from './matrix-numerics/eigsh.js';
export type { EigshOperatorInput, EigshOptions, EigshResult } from './matrix-numerics/eigsh.js';

export { svds } from './matrix-numerics/svds.js';
export type { SvdsOptions, SvdsResult } from './matrix-numerics/svds.js';

export {
  thomasSolve,
  solveBanded,
  toeplitzSolve,
  ldl,
} from './matrix-numerics/structured-solvers.js';
export type {
  LDLResult,
  LDLUpperResult,
  LDLOptions,
} from './matrix-numerics/structured-solvers.js';

export {
  funm,
  cosm,
  sinm,
  complexCos,
  complexSin,
} from './matrix-numerics/complex-matrix-functions.js';
export type {
  ComplexValue,
  ComplexMatrix,
  ScalarComplexFunction,
  ScalarRealFunction,
} from './matrix-numerics/complex-matrix-functions.js';

export { dlyap, care, dare } from './matrix-numerics/control-equations.js';

export { minimizeScalar } from './optimizers/minimize-scalar.js';
export type {
  MinimizeScalarOptions,
  MinimizeScalarResult,
  UnitMinimizeScalarResult,
} from './optimizers/minimize-scalar.js';

export { quad } from './quadrature/adaptive-quad.js';
export type {
  AdaptiveQuadOptions as QuadOptions,
  AdaptiveQuadResult as QuadResult,
  UnitQuadResult,
} from './quadrature/adaptive-quad.js';

export { interpn } from './elementwise-and-fitting/interpn.js';
export type { NDArrayInput } from './elementwise-and-fitting/interpn.js';

export { bsplineFit, bsplineEval } from './elementwise-and-fitting/bspline.js';
export type { BSplineFitOptions, BSplineTuple } from './elementwise-and-fitting/bspline.js';

export { monteCarloIntegrate } from './quadrature/monte-carlo.js';
export type { Bound, MonteCarloOptions, MonteCarloResult } from './quadrature/monte-carlo.js';

export { bfgs } from './optimizers/bfgs.js';
export type { BfgsOptions, BfgsResult } from './optimizers/bfgs.js';

export { nnls, lsqBounded } from './optimizers/nnls.js';
export type {
  NnlsOptions,
  NnlsResult,
  LsqBoundedOptions,
  LsqBoundedResult,
} from './optimizers/nnls.js';

export { solveBoxLcp } from './optimizers/box-lcp.js';
export type { BoxLcpOptions, BoxLcpResult } from './optimizers/box-lcp.js';

export { rootsLegendre } from './quadrature/gauss-nodes.js';
export type { RootsLegendreResult } from './quadrature/gauss-nodes.js';

export {
  interval,
  Interval,
  isInterval,
  centeredInterval,
  CenteredInterval,
  isCenteredInterval,
  intervalUnion,
  intervalIntersection,
  intervalMemberQ,
} from './elementwise-and-fitting/interval.js';
export type { IntervalLike, IntervalInput } from './elementwise-and-fitting/interval.js';

export { differentialEvolution, simulatedAnnealing } from './optimizers/global-optimizers.js';
export type {
  DifferentialEvolutionOptions,
  EvolutionStrategy,
  GlobalOptimizeOptions,
  GlobalOptimizeResult,
  SimulatedAnnealingOptions,
} from './optimizers/global-optimizers.js';

export { minimizeConstrained } from './optimizers/constrained.js';
export type {
  ConstrainedOptions,
  ConstrainedResult,
  UnitConstrainedResult,
} from './optimizers/constrained.js';

export {
  rootsHermite,
  rootsLaguerre,
  rootsChebyshevC,
  rootsChebyshevT,
  rootsChebyshevU,
  rootsJacobi,
  gaussHermiteIntegrate,
  gaussLaguerreIntegrate,
} from './quadrature/weighted-gauss-nodes.js';
export type { GaussRule } from './quadrature/weighted-gauss-nodes.js';

export {
  tanhSinh,
  clenshawCurtis,
  dblquad,
  tplquad,
  integral2,
  integral3,
  quad2d,
  nquad,
} from './quadrature/rules-and-multiple-integrals.js';
export type {
  TanhSinhOptions,
  Limit1,
  Limit2,
  NQuadRange,
  NQuadOptionsInput,
  MultiIntegralOptions,
} from './quadrature/rules-and-multiple-integrals.js';

export type { QuadWeight, QuadWeightParam } from './quadrature/adaptive-quad.js';

export { quadVec, integral, quadgk } from './quadrature/quad-vec.js';
export type {
  QuadVecOutput,
  QuadVecRule,
  QuadVecNorm,
  QuadVecOptions,
  QuadVecResult,
  IntegralOptions,
  QuadgkOptions,
} from './quadrature/quad-vec.js';

export { fixedQuad, newtonCotes } from './quadrature/fixed-and-cotes.js';
export type { NewtonCotesResult } from './quadrature/fixed-and-cotes.js';

export { lebedevRule } from './quadrature/lebedev-rule.js';
export type { LebedevRuleResult } from './quadrature/lebedev-rule.js';

export { cubature } from './quadrature/cubature.js';
export type { CubatureRule, CubatureOptions, CubatureResult } from './quadrature/cubature.js';

export { qmcQuad } from './quadrature/qmc-quad.js';
export type { QmcQuadEngineInput, QmcQuadOptions, QmcQuadResult } from './quadrature/qmc-quad.js';

export { definiteIntegral } from './quadrature/definite-integral.js';
export type { DefiniteIntegralOptions, IntegralMethod } from './quadrature/definite-integral.js';
export { derivativeNumeric } from './differentiation/derivative-numeric.js';
export { nsum } from './quadrature/nsum.js';
export type { NsumOptions, NsumResult } from './quadrature/nsum.js';

export { IntegralInterpolant, integralInterpolant } from './quadrature/integral-interpolant.js';
export type { IntegralInterpolantOptions } from './quadrature/integral-interpolant.js';

export {
  trapezoid,
  simpsonSamples,
  cumulativeSimpson,
  romb,
} from './quadrature/sample-integrals.js';
export type {
  SampleIntegralOptions,
  CumulativeSimpsonOptions,
  RombOptions,
} from './quadrature/sample-integrals.js';

export { ediff1d } from './differentiation/finite-diff-nd.js';
export type { DifferencesOptions, Ediff1dOptions } from './differentiation/finite-diff-nd.js';

export { del2 } from './differentiation/gradient-nd.js';
export type { AxisSpacing, GradientOptions } from './differentiation/gradient-nd.js';

export type { NDNumericArray, NDNumericInput } from './differentiation/nd-array-utils.js';

export {
  riddersDerivative,
  differentiate,
  differentiateJacobian,
  differentiateHessian,
} from './differentiation/differentiate.js';
export type {
  RiddersDerivativeOptions,
  RiddersDerivativeResult,
  DifferentiateOptions,
  DifferentiateResult,
  DifferentiateMatrixResult,
} from './differentiation/differentiate.js';

export {
  DenseOutput,
  HermiteDenseOutput,
  PolynomialDenseOutput,
  OdeSolution,
} from './differentiation/dense-output.js';

export {
  finiteDifferenceCoefficients,
  ridders,
  fixedPoint,
} from './root-finding/finite-differences.js';
export type { ScalarSolveOptions, FixedPointOptions } from './root-finding/finite-differences.js';

// Gap-analysis Wave D — named optimizers + nonlinear least squares.
export { nelderMead, gradientDescent, levenbergMarquardt } from './optimizers/local-optimizers.js';
export type {
  LMResult,
  LMOptions,
  UnitLMResult,
  UnitLMOptions,
  NelderMeadOptions,
} from './optimizers/local-optimizers.js';

// Optimization front end, least squares, and root-finding parity (#1636).
export * from './optimize/index.js';

// Mathematical programming, global search and problem-based optimization (#1637).
export * from './mathprog/index.js';
export * from './global-search/index.js';
export * from './optim-problem/index.js';

export {
  tril,
  triu,
  vander,
  toeplitz,
  circulant,
  companion,
  logdet,
  laplacianMatrix,
  generalizedEig,
  qz,
} from './linalg-extra.js';
export type { VanderOptions } from './linalg-extra.js';

export { orth } from './linalg-svd-extra.js';

export type { OrthOptions } from './linalg-svd-extra.js';

export {
  CsrMatrix,
  CscMatrix,
  CooMatrix,
  DokMatrix,
  LilMatrix,
  DiaMatrix,
  BsrMatrix,
  tocsr,
  tocsc,
  tocoo,
  todok,
  tolil,
  todia,
  tobsr,
  issparse,
  isspmatrix,
  diags,
  spdiags,
  spones,
  spalloc,
  sprand,
  sprandn,
  sprandsym,
  nonzeros,
  spfun,
  sparseEye,
  sparseBlockDiag,
  sparseKron,
  sparseKronsum,
  sparseHstack,
  sparseVstack,
  sparseBmat,
  sparseFind,
  nnz,
  density,
  symrcm,
  symamd,
  colamd,
  colperm,
  dissect,
  etree,
  symbfact,
  sprank,
  dmperm,
  spbandwidth,
  isSptriangular,
  equilibrate,
  spaugment,
  unmesh,
  sparseConnectedComponents,
  SuperLU,
  splu,
  spilu,
  spsolve,
  spsolveTriangular,
  factorized,
  spnorm,
  sparseInv,
  sparseMatrixPower,
  sparseExpm,
  LinearOperator,
  isLinearOperator,
  aslinearoperator,
  LaplacianNd,
  bicg,
  bicgstabl,
  cgs,
  qmr,
  tfqmr,
  symmlq,
  lgmres,
  gcrotmk,
  pcg,
  lsqr,
  lsmr,
  onenormest,
  expmMultiply,
  funmMultiplyKrylov,
  lobpcg,
  eigsSparse,
} from './matrix-numerics/sparse-linalg.js';
export type {
  SparseFormat,
  AnySparseMatrix,
  SparseMatrixInput,
  SparseFindResult,
  SparseRngSeed,
  SprandsymOptions,
  SparseBlockEntry,
  EtreeMode,
  SymbfactResult,
  DmpermResult,
  SpbandwidthResult,
  IsSptriangularResult,
  EquilibrateResult,
  UnmeshResult,
  ConnectedComponentsOptions,
  ConnectedComponentsResult,
  PermcSpec,
  SparseSolveTrans,
  SpluOptions,
  SpiluOptions,
  SpsolveTriangularOptions,
  SparseNormOrd,
  SparseRhs,
  LinearOperatorConfig,
  LinearOperatorLike,
  LaplacianBoundaryCondition,
  LaplacianNdOptions,
  SparseOperatorInput,
  SparsePreconditioner,
  SparseKrylovOptions,
  SparseKrylovResult,
  BicgstablOptions,
  QmrOptions,
  LgmresOptions,
  GcrotmkOptions,
  PcgOptions,
  LsqrOptions,
  LsqrResult,
  LsmrOptions,
  LsmrResult,
  OneNormEstOptions,
  OneNormEstResult,
  ExpmMultiplyOptions,
  FunmMultiplyKrylovOptions,
  LobpcgOptions,
  LobpcgResult,
  EigsSparseWhich,
  SparseComplexValue,
  EigsSparseOptions,
  EigsSparseResult,
} from './matrix-numerics/sparse-linalg.js';

export { createMesh, createSpace } from './elementwise-and-fitting/mesh-space.js';
export type {
  ParametricTriple,
  MeshCallbackReturn,
  MeshFunction,
  MeshFunctionTuple,
  SpaceCurveFunction,
  SpaceCurveFunctionTuple,
  CoordinateMap3D,
  CreateMeshOptions,
  CreateSpaceOptions,
  MeshResult,
  SpaceResult,
} from './elementwise-and-fitting/mesh-space.js';

export {
  magic,
  rosser,
  wilkinson,
  gallery,
  invpascal,
  fiedler_companion,
  fiedlerCompanion,
  convolution_matrix,
  convolutionMatrix,
  BoxMatrix,
  CrossMatrix,
  DiamondMatrix,
  DiskMatrix,
  GaussianMatrix,
  GaborMatrix,
  ShenCastanMatrix,
  CauchyMatrix,
  JordanMatrix,
  PermutationMatrix,
  ReflectionMatrix,
  ScalingMatrix,
  ShearingMatrix,
  SymmetricMatrix,
  HermitianMatrix,
  LowerTriangularMatrix,
  UpperTriangularMatrix,
  OrthogonalMatrix,
  BlockLowerTriangularMatrix,
  BlockUpperTriangularMatrix,
  issymmetric,
  ishermitian,
  isdiag,
  istril,
  istriu,
  isbanded,
  SquareMatrixQ,
  VectorQ,
  SymmetricMatrixQ,
  AntisymmetricMatrixQ,
  HermitianMatrixQ,
  AntihermitianMatrixQ,
  DiagonalMatrixQ,
  LowerTriangularMatrixQ,
  UpperTriangularMatrixQ,
  OrthogonalMatrixQ,
  NormalMatrixQ,
  PositiveDefiniteMatrixQ,
  PositiveSemidefiniteMatrixQ,
  NegativeDefiniteMatrixQ,
  NegativeSemidefiniteMatrixQ,
  IndefiniteMatrixQ,
  DiagonalizableMatrixQ,
} from './matrix-numerics/special-matrices.js';
export type {
  InvPascalKind,
  ConvolutionMode,
  ToeplitzResult,
  GalleryName,
  KernelRadiusSpec,
  KernelWidthSpec,
  ScaleKernelSpec,
  GaussianMatrixOptions,
  GaborMatrixOptions,
  ShenCastanMatrixOptions,
  SymmetryMode,
  JordanBlockSpec,
  SkewFlag,
  TriangularPredicateOptions,
  ComplexEntry,
  ScalarEntry,
  BoxedMatrixLike,
  ComplexOrRealMatrixInput,
  SpecialMatrixVectorInput,
  ComplexVectorInput,
} from './matrix-numerics/special-matrices.js';
export * from './ode-1634/index.js';
export * from './splines-and-interpolation/index.js';
export * from './dierckx-splines/index.js';
export * from './pointwise-interpolants/index.js';
export * from './regression-fits/index.js';

export {
  eigvals,
  svd,
  lstsq,
  cholFlag,
  choFactor,
  cho_factor,
  choSolve,
  cho_solve,
  choleskyBanded,
  cholesky_banded,
  choSolveBanded,
  cho_solve_banded,
  luFactor,
  lu_factor,
  planerot,
  qrUpdate,
  qrupdate,
  qr_update,
  qrInsert,
  qrinsert,
  qr_insert,
  qrDelete,
  qrdelete,
  qr_delete,
  ordeig,
  rsf2csf,
  cdf2rdf,
  ordschur,
  ordqz,
  eigh,
  eigvalsh,
  svdvals,
  svdappend,
  svdsketch,
  gsvd,
  condeig,
  eigsK,
  balance,
  bunchKaufman,
  BunchKaufmanDecomposition,
  coreNilpotentDecomposition,
  CoreNilpotentDecomposition,
  clarksonWoodruffTransform,
  clarkson_woodruff_transform,
  jordanDecomposition,
  JordanDecomposition,
  MatrixDecomposition,
  decomposition,
  adjugate,
  Adjugate,
  minors,
  Minors,
  permanent,
  Permanent,
  bandwidth,
  rcond,
  normest,
  vecnorm,
  expmv,
  lscov,
  lstsqFull,
  lsqminnorm,
  cond1,
  conde,
  condi,
  norm1,
  norme,
  normi,
  matrixNorm,
  matrix_norm,
  vectorNorm,
  vector_norm,
  traceOffset,
  innerProduct,
  outer2d,
  Band,
  CenterArray,
  pagetranspose,
  pagectranspose,
  pageinv,
  pagemldivide,
  pagemrdivide,
  pagenorm,
  pageeig,
  pagesvd,
  detBatched,
  invBatched,
  solveBatched,
  choleskyBatched,
  eigBatched,
  svdBatched,
  crossBatched,
  matmulBatched,
  ArrayFilter,
  ArrayRules,
  ArrayDot,
  ArrayResample,
  Arrays,
  ArraySymbol,
  ArrayExpand,
  ArraySimplify,
  ComponentExpand,
} from './matrix-numerics/linalg-1703.js';
export type {
  EigResult,
  EigOptions,
  SVDResult,
  SVDOptions,
  CondNorm,
  QRResult,
  QRRResult,
  QRRawResult,
  QRMode,
  QROptions,
  LstsqOptions,
  LstsqResult,
  CholeskyOptions,
  CholeskyModeOption,
  CholeskyUpperResult,
  SchurResult,
  ComplexSchurResult,
  SchurOptions,
  LinalgMatrixInput,
  CholeskyTriangle,
  CholFlagResult,
  ChoFactorOptions,
  ChoFactorResult,
  ChoFactorInput,
  ChoSolveOptions,
  ChoBandedFactorInput,
  LuFactorResult,
  LuFactorOptions,
  PlanerotResult,
  QrUpdateResult,
  QrWhich,
  SchurEigenvalue,
  ComplexMatrixParts,
  Rsf2CsfResult,
  Cdf2RdfResult,
  OrdSchurResult,
  OrdQzResult,
  SchurSelect,
  EighOptions,
  EighResult,
  SvdAppendOptions,
  SvdAppendResult,
  SvdSketchOptions,
  SvdSketchResult,
  GsvdResult,
  CondeigOptions,
  CondeigFullResult,
  EigsSigma,
  EigsKOptions,
  EigsKResult,
  BalanceOptions,
  BalanceResult,
  BunchKaufmanOptions,
  BunchKaufmanResult,
  CoreNilpotentResult,
  ClarksonWoodruffOptions,
  JordanDecompositionResult,
  DecompositionType,
  DecompositionOptions,
  BandwidthResult,
  ExpmvOptions,
  LscovResult,
  LscovAlgorithm,
  LsqMinNormOptions,
  LsqMinNormInfo,
  MatrixNormOptions,
  VectorNormOptions,
  BandSpec,
  TensorBoxLike,
  PageArrayInput,
  PageAxisOrder,
  PageOrderOptions,
  PageNormOptions,
  PageEigOptions,
  PageEigResult,
  PageSvdOptions,
  PageSvdResult,
  CrossBatchedOptions,
  ArrayFilterPadding,
  ArrayFilterOptions,
  ArrayRuleEntry,
  ArrayRulesResult,
  ArrayRulesOptions,
  ArrayResampleMethod,
  ArrayResampleOptions,
  ArrayDomainName,
  ArraySymmetryName,
  ArrayDomainSpec,
  ArraySymbolExpr,
  ArrayZeroExpr,
  ArrayLiteralExpr,
  ArrayScaleExpr,
  ArrayAddExpr,
  ArrayDotExpr,
  ArrayTransposeExpr,
  SymbolicArrayExpr,
} from './matrix-numerics/linalg-1703.js';
// Scaled and shifted Gauss rules (#1632).
export {
  rootsChebys,
  rootsGegenbauer,
  rootsGenlaguerre,
  rootsHermitenorm,
  rootsShChebyt,
  rootsShChebyu,
  rootsShJacobi,
  rootsShLegendre,
} from './quadrature/shifted-gauss-nodes.js';

// Contour and principal-value integrals (#1631).
export { NContourIntegrate, principalValue } from './quadrature/contour-and-principal-value.js';
export type {
  ComplexIntegrand,
  CircleContour,
  PolylineContour,
  ParametricContour,
  Contour,
  SingularIntegralOptions,
  ContourIntegralResult,
  PrincipalValueResult,
} from './quadrature/contour-and-principal-value.js';

// Linear algebra options, batching & missing decompositions, part 2 (#1704)
export * from './matrix-numerics/linalg-1704.js';
export { NArgMax, NMaxValue, type GlobalMaximumOptions } from './optimizers/global-maximum.js';
