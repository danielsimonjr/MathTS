/**
 * Probability distribution families, parts 4 and 5 of 5 (#1680, #1681): univariate, joint, matrix,
 * graph and derived laws, a learned distribution, and three MATLAB tests.
 */
export {
  asymmetricLaplaceDist,
  hyperbolicSecantDist,
  johnsonDist,
  jonesFaddySkewTDist,
  moyalDist,
  powerLogNormalDist,
  powerNormalDist,
  tsallisQGaussianDist,
} from '../families/closed-form-families/bell-shaped-laws.js';
export {
  kumaraswamyDist,
  pertDist,
  powerFunctionDist,
  symmetricBetaDist,
  trapezoidalDist,
  uniformSumDist,
  wignerSemicircleDist,
  wrappedCauchyDist,
} from '../families/closed-form-families/bounded-laws.js';
export {
  kappa3Dist,
  leftSkewedLevyDist,
  levyDist,
  logGammaDist,
  logLaplaceDist,
  logOfGammaDist,
  lomaxDist,
  mielkeDist,
  skewCauchyDist,
} from '../families/closed-form-families/heavy-tailed-laws.js';
export {
  inverseChiSquaredDist,
  lindleyDist,
  maxwellDist,
  minStableDist,
  reciprocalInverseGaussianDist,
  reflectedWeibullDist,
  shiftedExponentialDist,
  shiftedGammaDist,
  shiftedGompertzDist,
  shiftedWeibullDist,
  tsallisQExponentialDist,
} from '../families/closed-form-families/lifetime-laws.js';
export {
  truncatedExponentialDist,
  truncatedParetoDist,
  truncatedWeibullDist,
} from '../families/closed-form-families/truncated-laws.js';
export {
  kolmogorovDist,
  ksOneSidedDist,
  ksTwoSidedDist,
} from '../families/numeric-families/kolmogorov-laws.js';
export {
  kappa4Dist,
  tukeyLambdaDist,
  wakebyDist,
} from '../families/numeric-families/lambda-kappa-laws.js';
export {
  kDist,
  normalInverseGaussianDist,
  suzukiDist,
  varianceGammaDist,
} from '../families/numeric-families/normal-mixture-laws.js';
export { pearsonCoefficientDist } from '../families/numeric-families/pearson-coefficients.js';
export {
  landauDist,
  marchenkoPasturDist,
  meixnerDist,
  noncentralBetaDist,
  pearson3Dist,
  relativisticBreitWignerDist,
  voigtDist,
} from '../families/numeric-families/special-function-laws.js';
export { studentizedRangeDist } from '../families/numeric-families/studentized-range.js';
export { tracyWidomDist } from '../families/numeric-families/tracy-widom.js';
export {
  negativeHypergeometricDist,
  pascalDist,
  planckDist,
  poissonBinomialDist,
  poissonConsulDist,
  polyaAeppliDist,
  skellamDist,
  walleniusHypergeometricDist,
} from '../families/counting-families/compound-counts.js';
export {
  logSeriesDist,
  waringYuleDist,
  yuleSimonDist,
  zipfDist,
  zipfianDist,
} from '../families/counting-families/power-law-counts.js';
export {
  pointCountDist,
  type PointCountDistribution,
  type PointCountOptions,
} from '../families/counting-families/point-count.js';
export { type JointDistribution } from '../families/joint-families/joint-distribution.js';
export {
  logMultinormalDist,
  marginalDist,
  normalInverseGammaDist,
  productDist,
  uniformDirectionDist,
  vonMisesFisherDist,
  type NormalInverseGammaDistribution,
  type ProductFactor,
  type SphereDistribution,
  type VonMisesFisherDistribution,
} from '../families/joint-families/composed-vectors.js';
export {
  multivariateHypergeometricDist,
  multivariatePoissonDist,
  negativeMultinomialDist,
} from '../families/joint-families/count-vectors.js';
export {
  type MatrixSampler,
  type MatrixVariateDistribution,
} from '../families/matrix-families/matrix-support.js';
export {
  inverseWishartDist,
  matrixNormalDist,
  matrixTDist,
  wishartDist,
} from '../families/matrix-families/gaussian-matrices.js';
export {
  matrixPropertyDist,
  orthogonalGroupDist,
  randomCorrelationDist,
  randomTableDist,
  specialOrthogonalGroupDist,
  unitaryGroupDist,
  type CorrelationDistribution,
  type MatrixGroupDistribution,
  type MatrixPropertyDistribution,
  type MatrixPropertyOptions,
  type RandomTableDistribution,
} from '../families/matrix-families/random-matrices.js';
export {
  priceGraphDist,
  spatialGraphDist,
  uniformGraphDist,
  wattsStrogatzGraphDist,
  type RandomGraphLaw,
  type SpatialGraphDistribution,
  type UniformGraphDistribution,
  type UniformGraphOptions,
  type VertexPair,
} from '../families/graph-families/random-graph-laws.js';
export { orderDist, splicedDist } from '../families/composed-families/order-and-splice.js';
export {
  parameterMixtureDist,
  type ParameterMixtureOptions,
} from '../families/composed-families/parameter-mixture.js';
export { quantityDist, type QuantityDistribution } from '../families/composed-families/quantity.js';
export { standbyDist, type StandbyOptions } from '../families/composed-families/standby.js';
export {
  survivalDist,
  type SurvivalDistOptions,
  type SurvivalDistribution,
} from '../families/composed-families/survival-law.js';
export {
  probabilityDist,
  type JointDensitySpec,
  type UnivariateDensitySpec,
} from '../families/composed-families/user-density.js';
export {
  learnDistribution,
  type LearnDistributionMethod,
  type LearnDistributionOptions,
  type LearnedDistribution,
} from '../learned-distributions/learn-distribution.js';
export {
  mmdtest,
  type MmdtestOptions,
  type MmdtestResult,
} from '../matlab-two-sample/discrepancy-test.js';
export {
  knntest,
  type KnntestDistance,
  type KnntestOptions,
  type KnntestResult,
} from '../matlab-two-sample/neighbor-test.js';
export {
  rjtest,
  type RjtestOptions,
  type RjtestResult,
} from '../matlab-two-sample/ryan-joiner-test.js';
export {
  pearsinv,
  pgeom,
  qgeom,
  rcauchy,
  rgeom,
  rlogis,
} from '../named-distributions/pearson-and-mathcad.js';
