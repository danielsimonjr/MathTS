/**
 * Typed surface for `factories/evaluate.ts` and the `@danielsimonjr/mathts-functions/evaluate`
 * subpath — same symbols as `typed/index.ts` but without the WebGPU opt-in graph
 * (`@danielsimonjr/mathts-gpu`, `gpu.js`, fused GPU dispatch).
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
export { num, den } from './fraction-parts.js';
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
export { multipleTest } from '../native/stats/inference-extra.js';
export { fitDistribution } from '../native/stats/fit-distribution.js';
export { gaussianKDE } from '../native/ml/kde.js';
export { tukeyHSD } from '../native/stats/hypothesis-extra.js';
export * from './robust-distance-expressions.js';
export { iqr } from '../composite/descriptive-stats.js';
export { pacf, ljungBox, durbinWatson, adfuller } from '../native/stats/timeseries.js';
export { circmean, circstd, circvar } from '../native/stats/inference-extra2.js';
export { typedStatistics } from './statistics.js';
export {
  weightedMean,
  weightedVariance,
  weightedMedian,
  weightedQuantile,
} from '../native/stats/weighted-stats.js';
export {
  gTest,
  moodMedianTest,
  powerDivergence,
  runsTest,
  signTest,
} from '../native/stats/nonparametric-extra.js';
export {
  cohensD,
  hedgesG,
  glassDelta,
  rankBiserial,
  etaSquared,
} from '../native/stats/effect-sizes.js';

// Signal processing functions (parallel-first)
export * from './signal.js';
export { firls, remez, savgol, wiener, deconvolve } from '../native/signal/fir-smoothing.js';
export { zpk2sos, sosfilt, bilinear } from '../native/signal/iir-design.js';
export { chirpZExpression as chirpZTransform } from './chirp-z-expression.js';
export { cwt, idwt, wavedec, waverec } from '../native/signal/wavelets.js';
export {
  findPeaks,
  peakWidths,
  csd,
  coherence,
  stft,
  istft,
} from '../native/signal/spectral-peaks.js';
export { typedSignal } from './signal.js';

export { chirp, squareWave, sawtooth, gaussPulse, sweepPoly } from '../native/signal/waveforms.js';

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
export * from './fused.js';
export { typedSpecial } from './special.js';

// Probability distribution functions
export * from './distributions.js';
export { mvnPdf } from '../native/stats/mvn.js';
export { dirichletPdf } from '../native/stats/multivariate-sampling.js';
export { pFq } from '../native/special/hypergeometric.js';
export { typedDistributions } from './distributions.js';
export { workerKernel } from './worker-kernels.js';

// Geometry functions (pure math)
export * from './geometry.js';
export { knnClassify, knnRegress } from '../native/ml/dbscan-knn.js';
export { slerp } from '../native/geometry-extra.js';
export {
  rayTriangleIntersect,
  rayPlaneIntersect,
  segmentSegmentClosest,
} from '../native/geometry/intersect3d.js';
export { kdTreeKNN, kdTreeRadius } from '../native/geometry/geometry-extra.js';
export {
  orient2D,
  orient3D,
  inCircle,
  barycentricCoordinates,
  pointInTriangle,
  polygonIsConvex,
} from '../native/geometry/predicates.js';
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
} from '../native/geometry/quaternion.js';

export { fftshift, ifftshift, rfft, irfft } from '../composite/fft-helpers.js';

// Algebra functions (polynomial, expression manipulation)
export * from './algebra.js';
export { typedAlgebra } from './algebra.js';

export { logsumexp, softmax, cumprod, cummax, cummin, cumtrapz } from './sample-reductions.js';

export { clamp, sigmoid } from '../native/numeric/numeric-extra.js';
export { gradient } from './sample-gradient.js';
export { funm } from '../native/numeric/matrix-functions.js';

// Numerical integration functions (plain exports - callback arguments)
export * from './integration.js';

export { monteCarloIntegrate } from '../native/numeric/monte-carlo.js';

// Interpolation functions (plain exports - return functions)
export * from './interpolation.js';

// Numerical methods (root finding, optimization, ODE, curve fitting, etc.)
export * from './numeric.js';
export { fsolve, root } from '../native/numeric/fsolve.js';
export { thomasSolve, toeplitzSolve, solveBanded } from '../native/numeric/structured-solvers.js';
export { gradientAtExpression as gradientAt } from '../native/scalar/grad-forward.js';
export { hessian, numericJacobian } from './numeric-derivatives.js';
export { bfgs } from '../native/numeric/bfgs.js';
export {
  gradientDescent,
  levenbergMarquardt,
  nelderMead,
} from '../native/numeric/optimization-extra.js';
export { differentialEvolution, simulatedAnnealing } from '../native/numeric/global-optimizers.js';
export { minimizeConstrained } from '../native/numeric/constrained.js';
export { eigsh } from '../native/numeric/eigsh.js';
export { nnls, lsqBounded } from '../native/numeric/nnls.js';
export { cg, minres, gmres, bicgstab } from '../native/numeric/krylov.js';

export { finiteDifferenceCoefficients } from '../native/numeric/finite-differences.js';
export { frobeniusNumber } from '../native/numbertheory/diophantine.js';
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
} from './polynomial-root-expressions.js';

// Extended combinatorics functions (mathTyped dispatch)
export * from './combinatorics.js';

// Graph theory functions (pure exports)
export * from './graph.js';
export { astar, maxFlow, minCut, hungarian } from '../native/graph/optimization.js';
export { bellmanFord } from '../native/graph/traversal-centrality.js';
export { isIsomorphic } from '../native/graph/community-coloring.js';
export { tril, triu } from '../matrix/triangular-part.js';

// Filter responses and transfer-function / state-space conversions.
export {
  impulseResponse,
  stepResponse,
  tf2ss,
  tf2zpk,
  ss2tf,
  sos2tf,
  cont2discrete,
} from '../native/signal/system-response.js';

// Distribution objects (factory functions returning Distribution objects)
export * from './dist-objects.js';

// Statistical hypothesis tests
export * from './hypothesis.js';
export { jackknife } from '../native/stats/nonparametric-extra.js';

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
} from './exact-counting.js';

// Unit dimensional-analysis functions (to, toBest)
export * from './unit.js';
export { typedUnit } from './unit.js';
export {
  covarianceExpression as cov,
  correlationMatrixExpression as corrcoef,
} from './covariance-expressions.js';

export { lfilter } from '../native/signal/filter-design.js';
export { lfilterZi, filtfilt, decimate } from '../composite/signal-filter-extra.js';
export { fftn } from '../composite/fft-helpers.js';
export { bsplineFit, bsplineEval } from '../native/numeric/bspline.js';
export { dlyap, care, dare } from '../native/numeric/control-equations.js';
export { orth } from '../composite/linalg-svd-extra.js';
export { svd } from '@danielsimonjr/mathts-matrix';
export { svds } from '../native/numeric/svds.js';
export { incompleteLU, incompleteCholesky } from '../native/numeric/krylov.js';
export { cosm, sinm } from '../native/numeric/matrix-functions.js';
export {
  normalSampleExpression as mvnSample,
  dirichletSampleExpression as dirichletSample,
  wishartSampleExpression as wishartSample,
  glmExpression as glm,
} from './multivariate-expressions.js';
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
} from './descriptive-expressions.js';
export {
  circulant,
  companion,
  toeplitz,
  vander,
  generalizedEig,
  qz,
  logdet,
} from '../composite/linalg-extra.js';
export { ldl } from '../native/numeric/structured-solvers.js';
export {
  floydWarshall,
  harmonicCentrality,
  closenessCentrality,
} from '../native/graph/traversal-centrality.js';
export {
  katzCentrality,
  graphColoring,
  louvainCommunities,
  maxClique,
} from '../native/graph/community-coloring.js';
export { spectralClustering, kmeans } from '../composite/clustering-extra.js';
export { dbscan } from '../native/ml/dbscan-knn.js';
export { voronoi } from '../native/geometry/voronoi.js';
export {
  spearman,
  kendallTau,
  linregress,
  pearsonr,
  spearmanr,
  kendalltau,
  kendallTauTest,
} from '../composite/descriptive-stats.js';
export { linearRegression } from '../native/stats/regression-extra.js';
export { halfspaceIntersection } from '../native/geometry/halfspace-intersection.js';
export { convexHull } from '../native/geometry/hull.js';
export { delaunay } from '../native/geometry/delaunay.js';
export { alphaShape } from '../native/geometry/alpha-shape.js';
export { sphericalVoronoi } from '../native/geometry/spherical-voronoi.js';
export { boundingBox, procrustes } from '../native/geometry/geometry-extra.js';
export { fisherExact } from '../native/stats/hypothesis-extra.js';
export { chi2Contingency } from '../native/stats/inference-extra.js';
export { cochranQ, mcnemar } from '../native/stats/inference-extra2.js';
export { acf, detrend, ewma, movingAverage } from '../native/stats/timeseries-extra.js';
export { interpn } from '../native/numeric/interpn.js';
export { zscore } from '../composite/descriptive-stats.js';
export { rankdata } from '../native/stats/moments.js';
export { gaussianProcessRegression, gpRegression } from '../native/stats/gaussian-process.js';
export { ols } from '../native/ml/ols.js';
export { logisticRegression } from '../native/ml/logistic-regression.js';
export { mutualInformation } from '../native/stats/distances.js';
export { ridge, lasso, elasticNet } from '../native/ml/regularized-regression.js';
