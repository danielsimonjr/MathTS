/**
 * Typed surface for `factories/evaluate.ts` and the `@danielsimonjr/mathts-functions/evaluate`
 * subpath — same symbols as `typed/index.ts` but without the WebGPU opt-in graph
 * (`@danielsimonjr/mathts-gpu`, `fast-paths/gpu.js`, fused GPU dispatch).
 *
 * @packageDocumentation
 */

import { mathTyped } from '@danielsimonjr/mathts-core';
import { chiSquareTest as chiSquareTestAsync } from './hypothesis.js';

// Arithmetic functions (includes parallel Float64Array support)
export {
  add,
  subtract,
  multiply,
  divide,
  unaryMinus,
  unaryPlus,
  abs,
  sign,
  pow,
  sqrt,
  square,
  cube,
  cbrt,
  nthRoot,
  exp,
  log,
  log10,
  log2,
  log1p,
  expm1,
  round,
  floor,
  ceil,
  fix,
  mod,
  gcd,
  lcm,
  xgcd,
  norm,
  sinh,
  cosh,
  tanh,
  equal,
  smaller,
  larger,
  smallerEq,
  largerEq,
  compare,
  min,
  max,
  sum,
  mean,
  variance,
  std,
  dot,
  typedArithmetic,
} from '@danielsimonjr/mathts-arithmetic';
export { num, den } from './exact/fraction-parts.js';
export {
  floorDivide,
  fsum,
  nanmean,
  nanvariance,
  nanstd,
  matmul,
  transpose,
  matvec,
  outer,
  initializePool,
  terminatePool,
  shouldParallelize,
  getComputePool,
  type GcdFunction,
  type VarNormalization,
} from '@danielsimonjr/mathts-arithmetic/internal';

// Typed trigonometry is owned by its domain package.

export {
  sin,
  cos,
  tan,
  csc,
  sec,
  cot,
  asin,
  acos,
  atan,
  atan2,
  acsc,
  asec,
  acot,
  asinh,
  acosh,
  atanh,
  toRadians,
  toDegrees,
  hypot,
  typedTrigonometry,
} from '@danielsimonjr/mathts-trigonometry';

// Statistics functions (parallel-first)
export * from './statistics.js';
export { multipleTest } from '../statistics/inference/contingency-and-multiple-testing.js';
export { fitDistribution } from '../statistics/distributions/fit-distribution.js';
export { gaussianKDE } from '../ml/kde.js';
export { tukeyHSD } from '../statistics/inference/hypothesis-tests.js';
export * from './expression-adapters/robust-distance-expressions.js';
export { iqr } from '../composite/descriptive-stats.js';
export {
  pacf,
  ljungBox,
  durbinWatson,
  adfuller,
} from '../statistics/regression/timeseries-diagnostics.js';
export {
  circmean,
  circstd,
  circvar,
} from '../statistics/inference/noncentral-circular-categorical.js';
export { typedStatistics } from './statistics.js';
export {
  weightedMean,
  weightedVariance,
  weightedMedian,
  weightedQuantile,
} from '../statistics/reductions/weighted-stats.js';
export {
  gTest,
  moodMedianTest,
  powerDivergence,
  runsTest,
  signTest,
} from '../statistics/inference/nonparametric-tests.js';
export {
  cohensD,
  hedgesG,
  glassDelta,
  rankBiserial,
  etaSquared,
} from '../statistics/inference/effect-sizes.js';

// Signal processing functions (parallel-first)
export * from './signal.js';
export { firls, remez, savgol, wiener, deconvolve } from '../signal/filters/fir-smoothing.js';
export { zpk2sos, sosfilt, bilinear } from '../signal/filters/iir-design.js';
export { chirpZExpression as chirpZTransform } from './expression-adapters/chirp-z-expression.js';
export { cwt, idwt, wavedec, waverec } from '../signal/wavelets/wavelet-transforms.js';
export {
  findPeaks,
  peakWidths,
  csd,
  coherence,
  stft,
  istft,
} from '../signal/spectral/spectral-peaks.js';
export { typedSignal } from './signal.js';

export {
  chirp,
  squareWave,
  sawtooth,
  gaussPulse,
  sweepPoly,
} from '../signal/windows-waveforms/waveforms.js';

// Bitwise functions (Int32Array elementwise via ComputePool)
export * from './bitwise.js';
export { typedBitwise } from './bitwise.js';

// Logical functions (and / or / xor / not / nullish across all numeric types)
export * from './logical.js';
export { typedLogical } from './logical.js';

// Complex helper functions (arg / conj / im / re across numeric + Complex types)
export * from './complex.js';
export { typedComplex } from './complex.js';

// Set functions
export {
  setCartesian,
  setDifference,
  setDisjoint,
  setEqual,
  setIsSuperset,
  setDistinct,
  setIntersect,
  setIsSubset,
  setMultiplicity,
  setPowerset,
  setSize,
  setSymDifference,
  setUnion,
  typedSet,
} from './set.js';

// Special functions (erf, beta, bessel, etc.)
export * from './special.js';
export * from './fast-paths/fused.js';
export { typedSpecial } from './special.js';

// Probability distribution functions
export * from './distributions.js';
export { mvnPdf } from '../statistics/distributions/mvn.js';
export { dirichletPdf } from '../statistics/distributions/multivariate-sampling.js';
export { pFq } from '../special/integrals-and-elliptic/hypergeometric.js';
export { typedDistributions } from './distributions.js';
export { workerKernel } from './fast-paths/worker-kernels.js';

// Geometry functions (pure math)
export * from './geometry.js';
export { knnClassify, knnRegress } from '../ml/dbscan-knn.js';
export { slerp } from '../geometry/transforms/geodesy.js';
export {
  rayTriangleIntersect,
  rayPlaneIntersect,
  segmentSegmentClosest,
} from '../geometry/intersections/intersect3d.js';
export { kdTreeKNN, kdTreeRadius } from '../geometry/hulls-tessellation/point-sets.js';
export {
  orient2D,
  orient3D,
  inCircle,
  barycentricCoordinates,
  pointInTriangle,
  polygonIsConvex,
} from '../geometry/polygons-predicates/predicates.js';
export {
  quaternionToAxisAngle,
  quaternionFromRotationMatrix,
  quaternionToRotationMatrix,
  quaternionMultiply,
  quaternionConjugate,
  quaternionNormalize,
  quaternionInverse,
  quaternionFromAxisAngle,
  quaternionRotate,
  quaternionSlerp,
  quaternionToEuler,
  quaternionLog,
  quaternionExp,
  quaternionPow,
  quaternionFromEuler,
} from '../geometry/transforms/quaternion.js';

export { fftshift, ifftshift, rfft, irfft } from '../composite/fft-helpers.js';

// Algebra functions (polynomial, expression manipulation)
export * from './algebra.js';
export { typedAlgebra } from './algebra.js';

export {
  logsumexp,
  softmax,
  cumprod,
  cummax,
  cummin,
  cumtrapz,
} from './expression-adapters/sample-reductions.js';

export { clamp, sigmoid } from '../numeric/elementwise-and-fitting/cumulative-and-log-domain.js';
export { gradient } from './expression-adapters/sample-gradient.js';
export { funm } from '../numeric/matrix-numerics/complex-matrix-functions.js';

// Numerical integration functions (plain exports - callback arguments)
export * from './integration.js';

export { monteCarloIntegrate } from '../numeric/quadrature/monte-carlo.js';

// Interpolation functions (plain exports - return functions)
export * from './interpolation.js';

// Numerical methods (root finding, optimization, ODE, curve fitting, etc.)
export * from './numeric.js';
export { fsolve, root } from '../numeric/root-finding/fsolve.js';
export {
  thomasSolve,
  toeplitzSolve,
  solveBanded,
} from '../numeric/matrix-numerics/structured-solvers.js';
export { gradientAtExpression as gradientAt } from '../scalar/grad-forward.js';
export { hessian, numericJacobian } from './expression-adapters/numeric-derivatives.js';
export { bfgs } from '../numeric/optimizers/bfgs.js';
export {
  gradientDescent,
  levenbergMarquardt,
  nelderMead,
} from '../numeric/optimizers/local-optimizers.js';
export {
  differentialEvolution,
  simulatedAnnealing,
} from '../numeric/optimizers/global-optimizers.js';
export { minimizeConstrained } from '../numeric/optimizers/constrained.js';
export { eigsh } from '../numeric/matrix-numerics/eigsh.js';
export { nnls, lsqBounded } from '../numeric/optimizers/nnls.js';
export { cg, minres, gmres, bicgstab } from '../numeric/matrix-numerics/krylov.js';

export { finiteDifferenceCoefficients } from '../numeric/root-finding/finite-differences.js';
export { frobeniusNumber } from '../numbertheory/diophantine.js';
export {
  sturmSequenceExpression as sturmSequence,
  sturmRootCountExpression as sturmRootCount,
  descartesSignChangesExpression as descartesSignChanges,
  isolateRealRootsExpression as isolateRealRoots,
  realRootsExpression as realRoots,
  polyvalExpression as polyval,
  degreeExpression as degree,
  discriminantExpression as discriminant,
  resultantExpression as resultant,
  residueExpression as residue,
  padeApproximantExpression as padeApproximant,
} from './expression-adapters/polynomial-root-expressions.js';

// Extended combinatorics functions (mathTyped dispatch)
export * from './combinatorics.js';

// Graph theory functions (pure exports)
export * from './graph.js';
export { astar, maxFlow, minCut, hungarian } from '../graph/optimization.js';
export { bellmanFord } from '../graph/traversal-centrality.js';
export { isIsomorphic } from '../graph/community-coloring.js';
export { tril, triu } from '../matrix-functions/shape/triangular-part.js';

// Filter responses and transfer-function / state-space conversions.
export {
  impulseResponse,
  stepResponse,
  tf2ss,
  tf2zpk,
  ss2tf,
  sos2tf,
  cont2discrete,
} from '../signal/systems/system-response.js';

// Distribution objects (factory functions returning Distribution objects)
export * from './dist-objects.js';

// Statistical hypothesis tests
export * from './hypothesis.js';
export { jackknife } from '../statistics/inference/nonparametric-tests.js';

/** Preserve matrix operands when an expression calls the asynchronous chi-square test. */
const expressionChiSquareTest = /* @__PURE__ */ mathTyped('chiSquareTest', {
  any: chiSquareTestAsync,
  'any, any': chiSquareTestAsync,
  'any, any, any': chiSquareTestAsync,
}) as typeof chiSquareTestAsync;
export { expressionChiSquareTest as chiSquareTest };

// Matrix operations (characteristic polynomial, RREF, Cholesky, etc.)
export * from './matrix-ops.js';

// Relational functions (deepEqual, unequal, compareNatural, compareText,
//                       compareUnits, equalScalar, equalText)
export * from './relational.js';
export { typedRelational } from './relational.js';

// String formatting functions (bin, hex, oct, format, print)
export * from './string.js';
export { typedString } from './string.js';

// Probability & combinatorics functions
export * from './probability.js';
export { typedProbability } from './probability.js';

// Expressions use the same exact integer operations as the native functions entry.
export {
  factorial,
  stirlingS2,
  bellNumbers,
  catalan,
  composition,
  invmod,
  isPrime,
} from './exact/counting.js';

// Unit dimensional-analysis functions (to, toBest)
export * from './unit.js';
export { typedUnit } from './unit.js';
export {
  covarianceExpression as cov,
  correlationMatrixExpression as corrcoef,
} from './expression-adapters/covariance-expressions.js';

export { lfilter } from '../signal/filters/filter-design.js';
export { lfilterZi, filtfilt, decimate } from '../composite/signal-filter-extra.js';
export { fftn } from '../composite/fft-helpers.js';
export { bsplineFit, bsplineEval } from '../numeric/elementwise-and-fitting/bspline.js';
export { dlyap, care, dare } from '../numeric/matrix-numerics/control-equations.js';
export { orth } from '../composite/linalg-svd-extra.js';
export { svd } from '@danielsimonjr/mathts-matrix';
export { svds } from '../numeric/matrix-numerics/svds.js';
export { incompleteLU, incompleteCholesky } from '../numeric/matrix-numerics/krylov.js';
export { cosm, sinm } from '../numeric/matrix-numerics/complex-matrix-functions.js';
export {
  normalSampleExpression as mvnSample,
  dirichletSampleExpression as dirichletSample,
  wishartSampleExpression as wishartSample,
  glmExpression as glm,
} from './expression-adapters/multivariate-expressions.js';
export {
  gmeanExpression as gmean,
  hmeanExpression as hmean,
  semExpression as sem,
  variationExpression as variation,
  trimmedMeanExpression as trimmedMean,
  momentExpression as moment,
  skewnessExpression as skewness,
  kurtosisExpression as kurtosis,
  ptpExpression as ptp,
  describeExpression as describe,
  histogramExpression as histogram,
  fTestExpression as fTest,
  jarqueBeraExpression as jarqueBera,
  kruskalWallisExpression as kruskalWallis,
  wilcoxonExpression as wilcoxon,
} from './expression-adapters/descriptive-expressions.js';
export {
  circulant,
  companion,
  toeplitz,
  vander,
  generalizedEig,
  qz,
  logdet,
} from '../composite/linalg-extra.js';
export { ldl } from '../numeric/matrix-numerics/structured-solvers.js';
export {
  floydWarshall,
  harmonicCentrality,
  closenessCentrality,
} from '../graph/traversal-centrality.js';
export {
  katzCentrality,
  graphColoring,
  louvainCommunities,
  maxClique,
} from '../graph/community-coloring.js';
export { spectralClustering, kmeans } from '../composite/clustering-extra.js';
export { dbscan } from '../ml/dbscan-knn.js';
export { voronoi } from '../geometry/hulls-tessellation/voronoi.js';
export {
  spearman,
  kendallTau,
  linregress,
  pearsonr,
  spearmanr,
  kendalltau,
  kendallTauTest,
} from '../composite/descriptive-stats.js';
export { linearRegression } from '../statistics/regression/linear-regression.js';
export { halfspaceIntersection } from '../geometry/intersections/halfspace-intersection.js';
export { convexHull } from '../geometry/hulls-tessellation/hull.js';
export { delaunay } from '../geometry/hulls-tessellation/delaunay.js';
export { alphaShape } from '../geometry/hulls-tessellation/alpha-shape.js';
export { sphericalVoronoi } from '../geometry/hulls-tessellation/spherical-voronoi.js';
export { boundingBox, procrustes } from '../geometry/hulls-tessellation/point-sets.js';
export { fisherExact } from '../statistics/inference/hypothesis-tests.js';
export { chi2Contingency } from '../statistics/inference/contingency-and-multiple-testing.js';
export { cochranQ, mcnemar } from '../statistics/inference/noncentral-circular-categorical.js';
export { acf, detrend, ewma, movingAverage } from '../statistics/regression/timeseries-basics.js';
export { interpn } from '../numeric/elementwise-and-fitting/interpn.js';
export { zscore } from '../composite/descriptive-stats.js';
export { rankdata } from '../statistics/reductions/moments.js';
export {
  gaussianProcessRegression,
  gpRegression,
} from '../statistics/regression/gaussian-process.js';
export { ols } from '../ml/ols.js';
export { logisticRegression } from '../ml/logistic-regression.js';
export { mutualInformation } from '../statistics/association/distances.js';
export { ridge, lasso, elasticNet } from '../ml/regularized-regression.js';
