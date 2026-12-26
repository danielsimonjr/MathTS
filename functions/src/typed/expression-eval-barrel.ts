/**
 * Typed surface for `support/evaluate.ts` and the `@danielsimonjr/mathts-functions/evaluate`
 * subpath — selected exports from `typed/index.ts` but without the WebGPU opt-in graph
 * (`@danielsimonjr/mathts-gpu`, `fast-paths/gpu.js`, fused GPU dispatch).
 *
 * Select leaf modules for domains whose full barrels retain extra initialization
 * in the focused evaluator bundle (#2671).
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
// Elementwise ufuncs (#1676): callable in expressions like the other arithmetic functions.
export {
  copysign,
  signbit,
  ldexp,
  frexp,
  modf,
  nextafter,
  spacing,
  fmod,
  rem,
  divmod,
  idivide,
  quotient,
  rint,
  around,
  trunc,
  roundTo,
  floorTo,
  ceilTo,
  truncTo,
  integerPart,
  fractionalPart,
  mixedFractionParts,
  exp2,
  logaddexp,
  logaddexp2,
  reciprocal,
  reallog,
  realsqrt,
  realpow,
  ln0,
  fabs,
  realAbs,
  realSign,
  floatPower,
  hypotElementwise,
  i0,
  absArg,
  angle,
  realIfClose,
  bitget,
  bitset,
  bitwiseCount,
  heaviside,
  boole,
  unitize,
  rescale,
  cantorStaircase,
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
  sind,
  cosd,
  tand,
  cotd,
  secd,
  cscd,
  sinpi,
  cospi,
  asin,
  acos,
  atan,
  atan2,
  atan2xy,
  acsc,
  asec,
  acot,
  asind,
  acosd,
  atand,
  acotd,
  asecd,
  acscd,
  atan2d,
  asinh,
  acosh,
  atanh,
  toRadians,
  toDegrees,
  hypot,
  cart2pol,
  pol2cart,
  cart2sph,
  sph2cart,
  gudermannian,
  inverseGudermannian,
  haversineFn,
  inverseHaversine,
  dmsList,
  fromDMS,
  sincUnnormalized,
  typedTrigonometry,
} from '@danielsimonjr/mathts-trigonometry';

// Statistics functions (parallel-first)
export * from './statistics.js';
export { multipleTest } from '@danielsimonjr/mathts-statistics/internal/analysis';
export { fitDistribution } from '@danielsimonjr/mathts-statistics/internal/analysis';
export { gaussianKDE } from '../ml/index.js';
export { tukeyHSD } from '@danielsimonjr/mathts-statistics/internal/analysis';
export * from './expression-adapters/robust-distance-expressions.js';
export { iqr } from '@danielsimonjr/mathts-statistics/internal/analysis';
export {
  pacf,
  ljungBox,
  durbinWatson,
  adfuller,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
export { circmean, circstd, circvar } from '@danielsimonjr/mathts-statistics/internal/analysis';
export { typedStatistics } from './statistics.js';
export {
  weightedMean,
  weightedVariance,
  weightedMedian,
  weightedQuantile,
} from '@danielsimonjr/mathts-statistics';
export {
  gTest,
  moodMedianTest,
  powerDivergence,
  runsTest,
  signTest,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
export {
  cohensD,
  hedgesG,
  glassDelta,
  rankBiserial,
  etaSquared,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

// Signal processing functions (parallel-first)
export * from './signal.js';
export { firls, remez, savgol, wiener, deconvolve } from '../signal/filters/fir-smoothing.js';
export { zpk2sos, sosfilt, bilinear } from '../signal/filters/iir-design.js';
export { chirpZExpression as chirpZTransform } from './expression-adapters/chirp-z-expression.js';
export { cwt, idwt, wavedec, waverec } from '../signal/wavelets/wavelet-transforms.js';
// The inverse of cwt (#1622).
export { icwt } from '../signal/wavelets/inverse-cwt.js';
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
export { mvnPdf } from '@danielsimonjr/mathts-statistics/internal/analysis';
export { dirichletPdf } from '@danielsimonjr/mathts-statistics/internal/analysis';
export { pFq } from '../special/integrals-and-elliptic/hypergeometric.js';
export { typedDistributions } from './distributions.js';
export { workerKernel } from './fast-paths/worker-kernels.js';

// Geometry functions (pure math)
export * from './geometry.js';
export { knnClassify, knnRegress } from '../ml/index.js';
export { slerp } from '@danielsimonjr/mathts-geometry';
export {
  rayTriangleIntersect,
  rayPlaneIntersect,
  segmentSegmentClosest,
} from '@danielsimonjr/mathts-geometry';
export { kdTreeKNN, kdTreeRadius } from '@danielsimonjr/mathts-geometry';
export {
  orient2D,
  orient3D,
  inCircle,
  barycentricCoordinates,
  pointInTriangle,
  polygonIsConvex,
} from '@danielsimonjr/mathts-geometry';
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
} from '@danielsimonjr/mathts-geometry';

export { fftshift, ifftshift, rfft, irfft } from '../signal/fft-helpers.js';

// Algebra functions (polynomial, expression manipulation)
export * from './algebra.js';
export { typedAlgebra } from './algebra.js';

export {
  logsumexp,
  softmax,
  log_softmax,
  logSoftmax,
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
export { astar, maxFlow, minCut, hungarian } from '../graph/index.js';
export { bellmanFord } from '../graph/index.js';
export { isIsomorphic } from '../graph/index.js';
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
export { jackknife } from '@danielsimonjr/mathts-statistics/internal/analysis';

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
export { lfilterZi, filtfilt, decimate } from '../signal/signal-filter-extra.js';
export { fftn } from '../signal/fft-helpers.js';
export { bsplineFit, bsplineEval } from '../numeric/elementwise-and-fitting/bspline.js';
export { dlyap, care, dare } from '../numeric/matrix-numerics/control-equations.js';
export { orth } from '../numeric/linalg-svd-extra.js';
export { diagonal, svd } from '@danielsimonjr/mathts-matrix';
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
} from '../numeric/linalg-extra.js';
export { ldl } from '../numeric/matrix-numerics/structured-solvers.js';
export { floydWarshall, harmonicCentrality, closenessCentrality } from '../graph/index.js';
export { katzCentrality, graphColoring, louvainCommunities, maxClique } from '../graph/index.js';
export { spectralClustering, kmeans } from '../ml/index.js';
export { dbscan } from '../ml/index.js';
export { voronoi } from '@danielsimonjr/mathts-geometry';
export {
  spearman,
  kendallTau,
  linregress,
  pearsonr,
  spearmanr,
  kendalltau,
  kendallTauTest,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
export { linearRegression } from '@danielsimonjr/mathts-statistics/internal/analysis';
export { halfspaceIntersection } from '@danielsimonjr/mathts-geometry';
export { convexHull } from '@danielsimonjr/mathts-geometry';
export { delaunay } from '@danielsimonjr/mathts-geometry';
export { alphaShape } from '@danielsimonjr/mathts-geometry';
export { sphericalVoronoi } from '@danielsimonjr/mathts-geometry';
export { boundingBox, procrustes } from '@danielsimonjr/mathts-geometry';
export { fisherExact } from '@danielsimonjr/mathts-statistics/internal/analysis';
export { chi2Contingency } from '@danielsimonjr/mathts-statistics/internal/analysis';
export { cochranQ, mcnemar } from '@danielsimonjr/mathts-statistics/internal/analysis';
export { acf, detrend, ewma, movingAverage } from '@danielsimonjr/mathts-statistics';
export { interpn } from '../numeric/elementwise-and-fitting/interpn.js';
export { zscore } from '@danielsimonjr/mathts-statistics/internal/analysis';
export { rankdata } from '@danielsimonjr/mathts-statistics';
export {
  gaussianProcessRegression,
  gpRegression,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
export { ols } from '../ml/index.js';
export { logisticRegression } from '../ml/index.js';
export { mutualInformation } from '@danielsimonjr/mathts-statistics/internal/analysis';
export { ridge, lasso, elasticNet } from '../ml/index.js';
// The names that the symbolic transforms and sums write in their results (#1622).
export {
  dirac,
  diracDelta,
  diracComb,
  heavisideTheta,
  heavisideLambda,
  heavisidePi,
  unitStep,
  unitBox,
  unitTriangle,
  ramp,
  rectangularPulse,
  triangularPulse,
} from '../special/generalized-functions/steps-and-impulses.js';
export { kroneckerDelta } from '../special/wave-and-other/kronecker-delta.js';
export { polygamma } from '../special/gamma-zeta/polygamma-orthopoly.js';
export { polylog } from '../special/wave-and-other/polylog-struve-kelvin-barnes.js';
export { dawson } from '../special/integrals-and-elliptic/erfinv-erfcx-dawson.js';
export { expIntegralE1 } from '../special/integrals-and-elliptic/exp-integrals.js';
export { eulerGamma } from '@danielsimonjr/mathts-arithmetic';
