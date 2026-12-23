/**
 * Statistical Hypothesis Tests
 *
 * Provides common statistical tests returning test statistics and p-values:
 * - studentTTest: one-sample and two-sample t-test
 * - chiSquareTest: chi-square goodness of fit
 * - anova: one-way ANOVA
 * - kolmogorovSmirnovTest: Kolmogorov-Smirnov test
 * - mannWhitneyTest: Mann-Whitney U test
 * - shapiroWilkTest: Shapiro-Wilk normality test
 * - principalComponentAnalysis: PCA dimensionality reduction
 *
 * Worker-dispatch policy (Slice 3.10):
 * - chiSquareTest (1D): element-wise reduction via applyKernel2 + sum above threshold.
 * - kolmogorovSmirnovTest: sort on main thread; post-sort CDF-compare loop via
 *   applyKernel (serialised normal-CDF) above threshold when no custom CDF is given.
 * - mannWhitneyTest: sort on main thread; rank-sum via parallel dot above threshold.
 * - shapiroWilkTest: sort on main thread; W-numerator dot-product via parallel dot
 *   above threshold.
 *
 * Bootstrap fan-out (Slice 5.11):
 * - All four two-sample / goodness-of-fit tests accept `{ bootstrap: N }`.
 * - When set, N permuted resamples are drawn from the combined data pool and the
 *   statistic is recomputed for each.  The N resamples run in a plain loop: each one is
 *   synchronous, so a promise per resample gave no concurrency and held about 350 bytes
 *   (1e6 resamples of `kolmogorovSmirnovTest` took 3 s and 350 MB, and 5e6 took over 250 s).
 * - `bootstrapSeed` enables fully deterministic resampling via Mulberry32 PRNG.
 *
 * @packageDocumentation
 */
// Evaluate these dependencies before the first typed registration.
import '../distribution-functions/cdf-quantile.js';
import '../statistical-inference/contingency-and-multiple-testing.js';

export {
  type TTestResult,
  type ChiSquareResult,
  type AnovaResult,
  type KSTestResult,
  type MannWhitneyResult,
  type ShapiroWilkResult,
  type PCAResult,
  type BootstrapOptions,
  type KSBootstrapResult,
  type MWBootstrapResult,
  type SWBootstrapResult,
  type ChiSquareBootstrapResult,
  type TestAlternative,
} from '../tests-of-significance/shared.js';
export {
  type StudentTTestOptions,
  type TTestFromStatsOptions,
  studentTTest,
  ttestIndFromStats,
} from '../tests-of-significance/student.js';
export { chiSquareTest } from '../tests-of-significance/chi-square.js';
export { type ModelAnovaResult, anova } from '../tests-of-significance/anova.js';
export { kolmogorovSmirnovTest } from '../tests-of-significance/kolmogorov-smirnov.js';
export {
  type MannWhitneyMethod,
  type MannWhitneyOptions,
  mannWhitneyTest,
} from '../tests-of-significance/mann-whitney.js';
export { shapiroWilkTest } from '../tests-of-significance/shapiro-wilk.js';
export {
  principalComponentAnalysis,
  pca,
  type PcaOptions,
  type PcaResult,
} from '../tests-of-significance/pca.js';
export { type KS2Options, kolmogorovSmirnov2Test } from '../tests-of-significance/two-sample-ks.js';
export {
  type VarianceTestResult,
  leveneTest,
  brownForsytheTest,
  bartlettTest,
} from '../tests-of-significance/variance-homogeneity.js';
export {
  studentTTestPaired,
  type PairedZTestOptions,
  pairedZTest,
  type ProportionZResult,
  proportionZTest,
  type BinomialTestOptions,
  binomialTest,
} from '../tests-of-significance/paired-and-proportions.js';
export {
  type NormalityTestResult,
  type AndersonDarlingDist,
  type AndersonDarlingOptions,
  type AndersonDarlingResult,
  andersonDarlingTest,
  type ShapeTestOptions,
  skewtest,
  kurtosistest,
  dagostinoTest,
} from '../tests-of-significance/normality.js';
export { friedmanTest } from '../tests-of-significance/friedman.js';
export {
  type Anova2Effect,
  type Anova2Result,
  anova2,
} from '../tests-of-significance/two-way-anova.js';
export { multipleComparison } from '../tests-of-significance/multiple-comparison.js';
export {
  type ConfidenceInterval,
  meanCI,
  type ProportionCIMethod,
  proportionCI,
  type BootstrapCIMethod,
  type BootstrapCIOptions,
  bootstrapCI,
  type PermutationType,
  type PermutationOptions,
  permutationTest,
} from '../tests-of-significance/confidence-and-resampling.js';
export {
  mahalanobis,
  type HotellingResult,
  hotellingT2,
} from '../tests-of-significance/multivariate.js';
