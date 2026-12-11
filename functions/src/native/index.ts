/**
 * Native plain TypeScript mathematical modules over `number[]` / `Float64Array`
 * without `mathTyped` dispatch overhead (#2682).
 *
 * @packageDocumentation
 */

export type {
  SolveODESolution,
  ODEMatrixSolution,
  ODEOptions,
  ForcingFunction,
  SolveODEFunction,
} from './numeric/solveODE.js';

export { clamp, sigmoid } from './numeric/numeric-extra.js';

export type { VectorField, NumericJacobianOptions } from './numeric/numeric-jacobian.js';

export { newton, secant, halley } from './numeric/open-root-finders.js';
export type { NewtonOptions, SecantOptions, HalleyOptions } from './numeric/open-root-finders.js';

export { fsolve, root } from './numeric/fsolve.js';
export type { FsolveOptions } from './numeric/fsolve.js';

export { cg, minres, gmres, bicgstab, incompleteLU, incompleteCholesky } from './numeric/krylov.js';
export type {
  LinearOperatorInput,
  Preconditioner,
  KrylovOptions,
  GmresOptions,
  KrylovResult,
} from './numeric/krylov.js';

export { eigsh } from './numeric/eigsh.js';
export type { EigshOperatorInput, EigshOptions, EigshResult } from './numeric/eigsh.js';

export { svds } from './numeric/svds.js';
export type { SvdsOptions, SvdsResult } from './numeric/svds.js';

export { thomasSolve, solveBanded, toeplitzSolve, ldl } from './numeric/structured-solvers.js';
export type { LDLResult } from './numeric/structured-solvers.js';

export { funm, cosm, sinm, complexCos, complexSin } from './numeric/matrix-functions.js';
export type {
  ComplexValue,
  ComplexMatrix,
  ScalarComplexFunction,
} from './numeric/matrix-functions.js';

export { dlyap, care, dare } from './numeric/control-equations.js';

export { minimizeScalar } from './numeric/minimize-scalar.js';
export type { MinimizeScalarOptions, MinimizeScalarResult } from './numeric/minimize-scalar.js';

export { quad } from './numeric/adaptive-quad.js';
export type { QuadOptions, QuadResult } from './numeric/adaptive-quad.js';

export { interpn } from './numeric/interpn.js';
export type { NDArrayInput } from './numeric/interpn.js';

export { bsplineFit, bsplineEval } from './numeric/bspline.js';
export type { BSplineFitOptions, BSplineTuple } from './numeric/bspline.js';

export { monteCarloIntegrate } from './numeric/monte-carlo.js';
export type { Bound, MonteCarloOptions, MonteCarloResult } from './numeric/monte-carlo.js';

export { bfgs } from './numeric/bfgs.js';
export type { BfgsOptions, BfgsResult } from './numeric/bfgs.js';

export { nnls, lsqBounded } from './numeric/nnls.js';
export type {
  NnlsOptions,
  NnlsResult,
  LsqBoundedOptions,
  LsqBoundedResult,
} from './numeric/nnls.js';

export { solveBoxLcp } from './numeric/box-lcp.js';
export type { BoxLcpOptions, BoxLcpResult } from './numeric/box-lcp.js';

export { rootsLegendre } from './numeric/gauss-nodes.js';
export type { RootsLegendreResult } from './numeric/gauss-nodes.js';

export { interval, Interval } from './numeric/interval.js';

export { differentialEvolution, simulatedAnnealing } from './numeric/global-optimizers.js';
export type {
  GlobalOptimizeOptions,
  GlobalOptimizeResult,
  SimulatedAnnealingOptions,
} from './numeric/global-optimizers.js';

export { minimizeConstrained } from './numeric/constrained.js';
export type { ConstrainedOptions, ConstrainedResult } from './numeric/constrained.js';

export {
  rootsHermite,
  rootsLaguerre,
  rootsChebyshevT,
  rootsChebyshevU,
  rootsJacobi,
  gaussHermiteIntegrate,
  gaussLaguerreIntegrate,
} from './numeric/gauss-nodes-extra.js';
export type { GaussRule } from './numeric/gauss-nodes-extra.js';

export { tanhSinh, clenshawCurtis, dblquad, tplquad } from './numeric/quadrature-extra.js';
export type { TanhSinhOptions, Limit1, Limit2 } from './numeric/quadrature-extra.js';

export { finiteDifferenceCoefficients, ridders, fixedPoint } from './numeric/finite-differences.js';
export type { ScalarSolveOptions, FixedPointOptions } from './numeric/finite-differences.js';

export {
  normalQuantile,
  studentTCDF,
  studentTQuantile,
  studentTTwoSidedP,
  chiSquaredCDF,
  chiSquaredQuantile,
  chiSquaredSF,
  fCDF,
  fQuantile,
  fSF,
  gammaCDF,
  gammaQuantile,
  betaCDF,
  betaQuantile,
  cauchyPDF,
  cauchyCDF,
  cauchyQuantile,
  laplacePDF,
  laplaceCDF,
  laplaceQuantile,
  logisticPDF,
  logisticCDF,
  logisticQuantile,
} from './stats/distribution-functions.js';

export {
  fTest,
  jarqueBera,
  kruskalWallis,
  wilcoxon,
  fisherExact,
  studentizedRangeCDF,
  studentizedRangeQuantile,
  tukeyHSD,
} from './stats/hypothesis-extra.js';
export type {
  FTestResult,
  JarqueBeraResult,
  KruskalResult,
  WilcoxonResult,
  FisherExactResult,
  TukeyComparison,
} from './stats/hypothesis-extra.js';

export { movingAverage, ewma, detrend, acf } from './stats/timeseries-extra.js';

export { pacf, ljungBox, durbinWatson, adfuller } from './stats/timeseries.js';
export type { LjungBoxResult, AdfullerResult } from './stats/timeseries.js';

export { linearRegression } from './stats/regression-extra.js';
export type { LinregressResult } from './stats/regression-extra.js';

export { chi2Contingency, multipleTest } from './stats/inference-extra.js';
export type {
  Chi2ContingencyOptions,
  Chi2ContingencyResult,
  MultipleTestMethod,
} from './stats/inference-extra.js';

export { fitDistribution } from './stats/fit-distribution.js';
export type { DistributionName, FitDistributionResult } from './stats/fit-distribution.js';

export {
  noncentralChi2CDF,
  noncentralFCDF,
  noncentralTCDF,
  circmean,
  circstd,
  circvar,
  vonMisesPDF,
  mcnemar,
  cochranQ,
} from './stats/inference-extra2.js';
export type {
  CircularOptions,
  McNemarOptions,
  McNemarResult,
  CochranQResult,
} from './stats/inference-extra2.js';

export {
  wilsonInterval,
  newcombePairedInterval,
  cohensKappa,
} from './stats/proportion-intervals.js';

export { mvnPdf, mvnSample } from './stats/mvn.js';
export type { MvnVector, MvnCov, MvnSampleOptions } from './stats/mvn.js';

export { tTestPower } from './stats/power-analysis.js';
export type { TTestPowerAlternative, TTestPowerOptions } from './stats/power-analysis.js';

export { gaussianProcessRegression, gpRegression } from './stats/gaussian-process.js';
export type { GPKernel, GPOptions, GPPrediction, GPModel } from './stats/gaussian-process.js';

export { dirichletSample, dirichletPdf, wishartSample } from './stats/multivariate-sampling.js';
export type { SampleSeedOptions } from './stats/multivariate-sampling.js';

export {
  weightedMean,
  weightedVariance,
  weightedMedian,
  weightedQuantile,
} from './stats/weighted-stats.js';

export {
  pmean,
  gstd,
  gzscore,
  theilSen,
  siegelSlopes,
  partialCorrelation,
} from './stats/robust-stats.js';

export { cohensD, hedgesG, glassDelta, etaSquared, rankBiserial } from './stats/effect-sizes.js';

export {
  owensT,
  skewNormalPDF,
  skewNormalCDF,
  truncatedNormalPDF,
  truncatedNormalCDF,
  truncatedNormalMean,
  inverseGammaPDF,
  inverseGammaCDF,
  gevCDF,
  gevPDF,
  skellamPMF,
  zipfPMF,
  nakagamiPDF,
  ricePDF,
} from './stats/distributions-extra.js';

export {
  signTest,
  runsTest,
  moodMedianTest,
  powerDivergence,
  gTest,
  jackknife,
} from './stats/nonparametric-extra.js';

export { wassersteinDistance, energyDistance, mutualInformation, ecdf } from './stats/distances.js';

export type { FrequencyResponse, FreqzFunction } from './signal/freqz.js';
export type { TransferFunction, ZPKValue, Zpk2tfFunction } from './signal/zpk2tf.js';

export { cheby1, cheby2, ellip, sosfilt, zpk2sos, bilinear, buttord } from './signal/iir-design.js';

export {
  firwinBandpass,
  firls,
  remez,
  savgol,
  wiener,
  deconvolve,
} from './signal/fir-smoothing.js';
export type { DeconvolveResult } from './signal/fir-smoothing.js';
export type { RemezType } from './signal/remez-exchange.js';

export { idwt, wavedec, waverec, cwt } from './signal/wavelets.js';

export {
  findPeaks,
  peakWidths,
  csd,
  coherence,
  stft,
  istft,
  decimate,
} from './signal/spectral-peaks.js';
export type {
  FindPeaksOptions,
  CsdOptions,
  StftOptions,
  StftResult,
} from './signal/spectral-peaks.js';

export { conv2 } from './signal/conv.js';
export type { ConvMode } from './signal/conv.js';

export {
  kaiserWindow,
  gaussianWindow,
  tukeyWindow,
  blackmanHarrisWindow,
  nuttallWindow,
  flattopWindow,
  bohmanWindow,
  parzenWindow,
  cosineWindow,
  exponentialWindow,
  getWindow,
} from './signal/windows-extra.js';
export type { ExtraWindowName, WindowOptions } from './signal/windows-extra.js';

export {
  chirp,
  squareWave,
  sawtooth,
  gaussPulse,
  unitImpulse,
  sweepPoly,
} from './signal/waveforms.js';
export type { ChirpMethod, ChirpOptions } from './signal/waveforms.js';

export { lombScargle } from './signal/lomb-scargle.js';
export type { LombScargleOptions } from './signal/lomb-scargle.js';

export {
  impulseResponse,
  stepResponse,
  tf2ss,
  ss2tf,
  cont2discrete,
  iirNotch,
  iirPeak,
  tf2zpk,
  sos2tf,
} from './signal/system-response.js';
export type { StateSpace, DiscretizeMethod, BiquadCoefficients } from './signal/system-response.js';

export { dtw } from './signal/dtw.js';
export type { DtwOptions, DtwResult } from './signal/dtw.js';

export { haversine, EARTH_RADIUS_KM, slerp } from './geometry-extra.js';

export {
  quaternionMultiply,
  quaternionConjugate,
  quaternionNormalize,
  quaternionInverse,
  quaternionFromAxisAngle,
  quaternionRotate,
  quaternionToRotationMatrix,
  quaternionSlerp,
  quaternionToEuler,
  quaternionLog,
  quaternionExp,
  quaternionPow,
  quaternionToAxisAngle,
  quaternionFromRotationMatrix,
  quaternionFromEuler,
} from './geometry/quaternion.js';

export * from './geometry/kernels.generated.js';
export * from './geometry/sym3.js';
export * from './geometry/mat4.js';
export * from './geometry/frustum.js';

export {
  boundingBox,
  procrustes,
  kdTreeKNN,
  kdTreeRadius,
  setIsSuperset,
  setEqual,
  setDisjoint,
} from './geometry/geometry-extra.js';
export type { ProcrustesResult } from './geometry/geometry-extra.js';

export {
  rayTriangleIntersect,
  rayPlaneIntersect,
  segmentSegmentClosest,
} from './geometry/intersect3d.js';
export type { RayHit, SegmentClosestResult } from './geometry/intersect3d.js';

export { convexHull } from './geometry/hull.js';
export type { ConvexHullResult } from './geometry/hull.js';
export { delaunay } from './geometry/delaunay.js';
export type { DelaunayResult } from './geometry/delaunay.js';
export { voronoi } from './geometry/voronoi.js';
export type { VoronoiResult } from './geometry/voronoi.js';
export { alphaShape } from './geometry/alpha-shape.js';
export type { AlphaShapeResult } from './geometry/alpha-shape.js';
export { sphericalVoronoi } from './geometry/spherical-voronoi.js';
export type { SphericalVoronoiResult } from './geometry/spherical-voronoi.js';
export { halfspaceIntersection } from './geometry/halfspace-intersection.js';
export type { HalfspaceIntersectionResult } from './geometry/halfspace-intersection.js';
export { massProperties, MASS_PROPERTY_SHAPES } from './geometry/mass-properties.js';
export type {
  MassProperties2D,
  MassProperties3D,
  MassPropertyShape,
  MassPropertyShapeRecord,
} from './geometry/mass-properties.js';

export {
  orient2D,
  orient3D,
  inCircle,
  pointInTriangle,
  barycentricCoordinates,
  polygonIsConvex,
} from './geometry/predicates.js';
export { polygonClip, minkowskiSum, earClipping } from './geometry/polygon-ops.js';
export {
  douglasPeucker,
  hausdorffDistance,
  frechetDistance,
  closestPair,
  minimumEnclosingCircle,
  catmullRom,
  arcLength,
  curvature,
} from './geometry/curves.js';

export { hyp0f1, hyp1f1, hyp2f1, pFq } from './special/hypergeometric.js';
export { polygamma, trigamma, jacobiP, gegenbauerC } from './special/polygamma-orthopoly.js';
export { jacobiSN, jacobiCN, jacobiDN } from './special/jacobi-elliptic.js';
export { polylog, struveH, struveL, kelvinBer, kelvinBei, barnesG } from './special/niche.js';
export {
  siegelZ,
  riemannSiegelZ,
  lerchPhi,
  parabolicCylinderD,
  coulombF,
  coulombG,
  coulombFG,
} from './special/wave-functions.js';
export type { CoulombFG } from './special/wave-functions.js';
export { mathieuA, mathieuB, mathieuCe, mathieuSe } from './special/mathieu.js';
export {
  spheroidalLambda,
  spheroidalCharacteristic,
  spheroidalAngular,
  spheroidalRadial,
  ferrersP,
} from './special/spheroidal.js';
export { erfinv, erfcinv, erfcx, dawson } from './special/erf-extra.js';
export { expIntegralE1, expn, sinhIntegral, coshIntegral } from './special/exp-integrals.js';
export {
  sphericalBesselJ,
  sphericalBesselY,
  sphericalBesselI,
  sphericalBesselK,
  hankelH1,
  hankelH2,
  besselJZeros,
} from './special/spherical-bessel.js';
export {
  wigner3j,
  clebschGordan,
  wigner6j,
  sphericalHarmonic,
} from './special/angular-momentum.js';
export {
  hurwitzZeta,
  dirichletEta,
  bernoulliPolynomial,
  eulerPolynomial,
} from './special/zeta-extra.js';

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

// Former direct re-exports of `src/index.ts` (#2682 PR 12): stats, linalg,
// optimization, clustering, filter-design and FFT helpers, uncertainty propagation.
// First-order uncertainty propagation. Kept off `typed/index.js` for the same
// reason as the CAS barrel (`cas/index.js`): this module imports the expression evaluator, and the
// evaluator imports the typed barrel.
export {
  propagateUncertainty,
  type UncertaintyExpression,
  type UncertaintyPropagationOptions,
  type UncertaintyPropagationResult,
} from '../numeric/propagate-uncertainty.js';

// Gap-analysis Wave A — descriptive-statistics composites (reuse mean/std/quantileSeq).
export {
  gmean,
  hmean,
  moment,
  skewness,
  kurtosis,
  iqr,
  sem,
  zscore,
  cov,
  corrcoef,
  rankdata,
  spearman,
  kendallTau,
  linregress,
  pearsonr,
  spearmanr,
  kendalltau,
  kendallTauTest,
  ptp,
  variation,
  trimmedMean,
  describe,
  histogram,
} from '../descriptive-stats.js';
export { nanmedian } from '../statistics/nan-reductions.js';
export type {
  LinRegressResult,
  CorrelationTestResult,
  KendallTauTestResult,
  DescribeResult,
  HistogramResult,
} from '../descriptive-stats.js';

// Gap-analysis Wave C — structured-matrix constructors + logdet + graph Laplacian
// (bridges C2, C5, C6).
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
} from '../linalg-extra.js';

// orth: orthonormal column-space basis, built on matrix's svd U.
export { orth } from '../linalg-svd-extra.js';
export type { OrthOptions } from '../linalg-svd-extra.js';

// Phase 1 Task 2 — open (non-bracketing) scalar root-finders. Complement the
// bracketing `findRoot` (bisection/Brent, typed/numeric.ts).

// Phase 1 Task 3 — nonlinear system solver (damped Newton), reusing
// numericJacobian (Task 1) + linsolve (typed/numeric.ts). `root` is an alias.

// Phase 7 Task 1 — iterative Krylov-subspace linear solvers (cg/minres for
// symmetric systems, gmres/bicgstab for general nonsymmetric ones) for the
// large sparse systems a dense factorization can't handle. Each accepts a
// dense matrix or a matvec callback plus an optional Jacobi preconditioner.

// Phase 7 Task 2 — eigsh: iterative Lanczos symmetric eigensolver returning
// the k largest/smallest eigenpairs of a symmetric matrix (dense or matvec),
// for large problems where the dense `eigs` (full eigendecomposition) is
// prohibitive.

// Sparse / partial SVD — the top-k singular triplets via Lanczos on the
// smaller normal operator (AᵀA / AAᵀ), for large/sparse A where a full `svd`
// is wasteful. Singular values returned descending (opposite of scipy svds).

// Phase 7 Task 3 — structured & indefinite direct solvers: O(n) tridiagonal
// (thomasSolve), banded-aware Gaussian elimination (solveBanded), O(n^2)
// Toeplitz via Levinson-Durbin (toeplitzSolve), and Bunch-Kaufman-pivoted
// LDL^T for symmetric indefinite matrices (ldl) — for structure `lusolve`/
// `cholesky` don't exploit.

// Phase 7 Task 4 — complex matrix functions: `funm(A, f)` evaluates a general
// matrix function returning a complex-valued result (via diagonal fast path
// or Lagrange-Sylvester interpolation on the spectrum for diagonalizable
// matrices with distinct eigenvalues), plus `cosm`/`sinm` built on it — so
// indefinite/complex-spectrum inputs work where `sqrtm`/`matrixLogm` only
// handle real positive spectra.

// Phase 7 Task 5 — control-theory matrix equations for LQR/Kalman design:
// `dlyap` (discrete Lyapunov, via an explicit Kronecker-product linear
// system), `care`/`dare` (continuous/discrete algebraic Riccati, via the
// matrix sign function / structure-preserving doubling algorithm — neither
// needs a stabilizing initial gain or complex eigenvectors), complementing
// the existing continuous `sylvester`/`lyap`.

// Phase 1 Task 4 — scalar minimizer (Brent's method: golden-section +
// parabolic interpolation). Distinct from root-finding; complements the
// vector Nelder–Mead `minimize` (typed/numeric.ts) for the 1-D case.

// Phase 1 Task 5 — adaptive Gauss-Kronrod (G7-K15) quadrature. `nintegrate`
// (typed/numeric.ts) now routes through this, fixing its endpoint-singular
// accuracy (was ~1.7e-6 off on x^-1/2, now ~1e-10).

// Phase 8 Task 4 — regular-grid N-D multilinear interpolation, matching
// `scipy.interpolate.interpn`. Distinct from `griddata`/`rbfInterpolate`
// (scattered-data) — this requires a rectilinear grid but is exact O(2^n)
// per query rather than a scattered-data reconstruction.

// B-spline fitting (de Boor collocation for s=0 interpolation, least-squares
// smoothing for s>0) + de Boor evaluation. Distinct from the existing
// control-point `bspline(controlPoints, degree, t)` curve evaluator
// (typed/numeric.ts) — this fits data (x, y), matching scipy's
// `splrep`/`splev` tck-tuple convention.

// Monte-Carlo / quasi-Monte-Carlo integration over an axis-aligned box:
// uniform (seeded RNG, variance-based stderr), Halton (dimension-general
// low-discrepancy), Sobol (dimensions 1-2, forced direction numbers, no
// external table — see monte-carlo.ts module doc).

// Gap-analysis Wave D — named optimizers + nonlinear least squares.
export { nelderMead, gradientDescent, levenbergMarquardt } from '../optimization-extra.js';
export type {
  OptimizeResult,
  LMResult,
  LMOptions,
  NelderMeadOptions,
} from '../optimization-extra.js';

// Gap-analysis Wave D — clustering (kmeans + spectral, reuse laplacianMatrix + eigs).
export { kmeans, spectralClustering } from '../clustering-extra.js';

// Phase 2 Task 1 — BFGS quasi-Newton minimizer (inverse-Hessian update +
// Armijo line search; optional analytic gradient or box-bounds projection).
// The smooth-optimization workhorse complementing derivative-free `minimize`
// / `nelderMead`.
export type { KMeansResult } from '../clustering-extra.js';

// Phase 2 Task 2 — nnls (Lawson-Hanson non-negative least squares) + lsqBounded
// (projected-gradient box-constrained least squares); complements the
// unconstrained `leastSquares` (typed/numeric.ts).

// Issue 379 — box-constrained LCP (projected Gauss-Seidel) for contact and joint impulses.

// Gap-analysis Wave D — digital filter design + application (vs scipy.signal).
export { firwin, butter, lfilter, lfilterZi, filtfilt } from '../signal-filter-extra.js';

// Phase 6 Task 1 — numpy.fft-style helpers (rfft/irfft, fftshift/ifftshift, fftfreq/rfftfreq, fftn).
export {
  rfft,
  irfft,
  fftshift,
  ifftshift,
  fftfreq,
  rfftfreq,
  fftn,
} from '../signal/fft-helpers.js';

// Note: the rendering generators (toMathML/toHTML/…) live in and are imported
// directly from `@danielsimonjr/mathts-expression`; re-exporting them here broke
// cross-package type resolution (the package-name re-export poisoned this
// module's export list for consumers).

// Gap-analysis 2026-11-04 Batch C — numerical methods (global optimizers, constrained, Gauss nodes, quadrature, finite differences).

// Gap-analysis 2026-11-04 Batch E1 — signal processing (sinc re-export; other signal modules live in ./native/index.js).
export { sinc } from '../signal-filter-extra.js';

// Gap-analysis 2026-11-04 Batch E2 — special matrices, linalg extras, geometry predicates/curves.
export {
  hilbertMatrix,
  invHilbertMatrix,
  hadamardMatrix,
  pascalMatrix,
  dftMatrix,
  hankelMatrix,
  blockDiag,
  khatriRao,
  fiedlerMatrix,
  leslieMatrix,
  helmertMatrix,
} from '../linalg-special-matrices.js';
export {
  subspaceAngles,
  signm,
  fractionalMatrixPower,
  choleskyUpdate,
  choleskyDowndate,
} from '../linalg-extra2.js';
