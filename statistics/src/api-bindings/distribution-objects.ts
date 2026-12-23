/**
 * Distribution Objects
 *
 * Each factory function returns an object with .pdf(x), .cdf(x),
 * .quantile(p), .mean, .variance, .sample() and .sampleN(n, opts?) methods.
 *
 * Supported distributions:
 * - normalDist, betaDist, binomialDist, chiSquaredDist
 * - exponentialDist, fDist, gammaDist, logNormalDist
 * - poissonDist, tDist, uniformDist, weibullDist
 *
 * Worker dispatch (Slice 5.12):
 * - `.sampleN(n, opts?)` routes to workers via `sampleChunk` kernel when
 *   `n >= DIST_WORKER_THRESHOLD` (100 000).
 * - Supports five distributions with worker paths: normalDist, gammaDist,
 *   betaDist, tDist, exponentialDist.
 * - Below threshold (or for distributions without a worker kernel), falls back
 *   to a synchronous JS loop.
 * - Seed splitting: chunk k uses seed `(baseSeed ^ (k * 0x9E3779B9)) >>> 0`
 *   (SplitMix64-style Fibonacci hashing — gives uncorrelated chunk streams
 *   even when baseSeed is 0 or small).
 *
 * @packageDocumentation
 */

// Preserve dependency evaluation order before loading the split modules.
import '@danielsimonjr/mathts-core/internal';
import '@danielsimonjr/mathts-core/factory-substrate';
import '@danielsimonjr/mathts-geometry/internal';
import '@danielsimonjr/mathts-core';
import '@danielsimonjr/mathts-parallel';
import '@danielsimonjr/mathts-core/special';
import '../probability-laws/error-beta-gamma.js';
import '../probability-laws/gamma-sample.js';
export {
  DIST_WORKER_THRESHOLD,
  type SampleNOptions,
  type DistributionKind,
  type MomentKind,
  type MomentOptions,
  type ExpectOptions,
  type DistributionStats,
  type Distribution,
  type MultivariateDistribution,
} from '../families/types.js';
export { withLocScale } from '../families/family-core/distribution-builder.js';
export {
  momentConvert,
  type MomentRepresentation,
  type MomentConvertOptions,
} from '../families/family-core/moments-engine.js';
export { normalDist } from '../families/normal.js';
export { betaDist } from '../families/beta.js';
export { binomialDist } from '../families/binomial.js';
export { chiSquaredDist } from '../families/chi-squared.js';
export { exponentialDist } from '../families/exponential.js';
export { fDist } from '../families/fisher-f.js';
export { type GammaDistOptions, type GammaDistNamedOptions, gammaDist } from '../families/gamma.js';
export { logNormalDist } from '../families/log-normal.js';
export { poissonDist } from '../families/poisson.js';
export { tDist } from '../families/student-t.js';
export { uniformDist } from '../families/uniform.js';
export { weibullDist } from '../families/weibull.js';
export { hypergeometricDist, negativeBinomialDist } from '../families/counting.js';
export { gumbelDist } from '../families/gumbel.js';
export { paretoDist } from '../families/pareto.js';
export { rayleighDist } from '../families/rayleigh.js';
export { triangularDist } from '../families/triangular.js';
export { discreteUniformDist } from '../families/discrete-uniform.js';
export { invGaussDist } from '../families/inverse-gaussian.js';
export { multivariateNormal } from '../families/multivariate-normal.js';
export { rvContinuous, type RvContinuousSpec } from '../families/derived/rv-continuous.js';
export { rvDiscrete, type RvDiscreteSpec } from '../families/derived/rv-discrete.js';
export {
  rvHistogram,
  type HistogramInput,
  type RvHistogramOptions,
} from '../families/derived/rv-histogram.js';
export {
  mixtureDist,
  transformedDist,
  truncatedDist,
  censoredDist,
  type TransformedDistSpec,
} from '../families/derived/composites.js';
export {
  smoothKernelDistribution,
  type KernelName,
  type SmoothKernelOptions,
  type SmoothKernelDistribution,
} from '../families/derived/smooth-kernel.js';
export { CensoredData, type CensoredDataInit } from '../survival-analysis/censored-data.js';
export {
  survivalModelFit,
  type SurvivalModelFitOptions,
  type SurvivalModel,
} from '../survival-analysis/kaplan-meier.js';
export {
  coxModelFit,
  type CoxModelFitOptions,
  type CoxModelFitResult,
} from '../survival-analysis/cox-model.js';
export {
  Covariance,
  type EigendecompositionInput,
} from '../spatial-statistics/covariance-class.js';
export {
  covarianceFunction,
  type CovarianceKernelName,
  type CovarianceFunctionParams,
  type CovarianceKernel,
} from '../spatial-statistics/covariance-function.js';
export {
  pointDensity,
  ripleyK,
  spatialRandomnessTest,
  type SpatialBounds,
  type PointDensityOptions,
  type RipleyKOptions,
  type RipleyKResult,
  type SpatialRandomnessTestOptions,
  type SpatialRandomnessTestResult,
} from '../spatial-statistics/point-processes.js';
export {
  isDistribution,
  pdf,
  pmf,
  logpdf,
  logpmf,
  cdf,
  logcdf,
  inverseCDF,
  sf,
  ccdf,
  survivalFunction,
  logsf,
  logccdf,
  isf,
  iccdf,
  inverseSurvivalFunction,
  ilogcdf,
  ilogccdf,
  hazardFunction,
  likelihood,
  logLikelihood,
  nnlf,
  characteristicFunction,
  momentGeneratingFunction,
  cumulantGeneratingFunction,
  centralMomentGeneratingFunction,
  factorialMomentGeneratingFunction,
  cumulant,
  rarerProbability,
} from '../distribution-api/dispatch.js';
export {
  distributed,
  conditioned,
  expectation,
  nExpectation,
  probability,
  nProbability,
  type DistributedSpec,
  type ProbabilityEvent,
  type ConditionedSpec,
  type NumericProbOptions,
} from '../distribution-api/expectation-probability.js';
export {
  distributionParameterAssumptions,
  distributionParameterQ,
  fitLocScale,
  type DistributionFamilyName,
  type ParameterAssumption,
  type DistributionAssumptions,
  type FitLocScaleResult,
} from '../distribution-api/parameter-assumptions.js';
export {
  BootstrapMethod,
  PermutationMethod,
  MonteCarloMethod,
  monteCarloTest,
  locationEquivalenceTest,
  type BootstrapIntervalType,
  type BootstrapMethodConfig,
  type PermutationType,
  type PermutationMethodConfig,
  type MonteCarloMethodConfig,
  type MonteCarloTestResult,
  type MonteCarloTestOptions,
  type LocationEquivalenceMethod,
  type LocationEquivalenceOptions,
  type LocationEquivalenceResult,
} from '../distribution-api/resampling-methods.js';
export {
  randomStateDraw,
  getRandomGeneratorState,
  setRandomGeneratorState,
  blockRandom,
  type RandomGeneratorState,
  type BlockRandomOptions,
} from '../distribution-api/random-state.js';
export {
  birnbaumImportance,
  ClassifierFunction,
  trainClassifier,
  type ReliabilitySystem,
  type ClassifierMethod,
  type TrainClassifierOptions,
} from '../distribution-api/reliability-classifier.js';
