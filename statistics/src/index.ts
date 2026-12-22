/**
 * @danielsimonjr/mathts-statistics
 *
 * Standalone **statistics & probability** library for MathTS — descriptive
 * statistics, probability distributions, hypothesis tests, and combinatorics,
 * as a focused package. Native reductions and descriptive measures share kernels
 * with the functions package. This package owns inference and distributions.
 *
 * @packageDocumentation
 */

// ---------------------------------------------------------------------------
// Descriptive statistics — central tendency, dispersion, shape, association
// ---------------------------------------------------------------------------
export {
  rankdata,
  spearman,
  kendallTau,
  gmean,
  hmean,
  moment,
  skewness,
  kurtosis,
  iqr,
  sem,
  zscore,
  movingAverage,
  ewma,
  detrend,
  acf,
  ptp,
  variation,
  trimmedMean,
  describe,
  histogram,
  type DescribeResult,
  type HistogramResult,
} from '@danielsimonjr/mathts-statistics/kernels';
export {
  // reductions
  mean,
  median,
  mode,
  variance,
  std,
  quantileSeq,
  mad,
  corr,
  cumsum,
  sum,
  prod,
  min,
  max,
  cov,
  corrcoef,
  nanmean,
  nanmedian,
  nanvariance,
  nanstd,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

// ---------------------------------------------------------------------------
// Parallel-first statistics (worker-pool accelerated reductions & selection)
// ---------------------------------------------------------------------------
export {
  parallelStatSum,
  parallelStatMean,
  parallelStatVariance,
  parallelStatStd,
  parallelStatMin,
  parallelStatMax,
  parallelStatMinMax,
  parallelStatMedian,
  parallelStatMode,
  parallelStatProd,
  parallelStatNorm,
  parallelStatDistance,
  parallelStatCorr,
  parallelStatMAD,
  parallelStatMeanAD,
  parallelStatCumsum,
  parallelStatQuantile,
  parallelStatPercentile,
  parallelStatHistogram,
  quickSelect,
  medianSelect,
  minSelect,
  maxSelect,
  typedStatistics,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

// ---------------------------------------------------------------------------
// Probability distributions — objects (.pdf/.cdf/.quantile/.mean/.variance/.sample),
// PDF/PMF/CDF/quantile free functions, and the distribution divergences
// ---------------------------------------------------------------------------
export {
  // distribution objects
  normalDist,
  betaDist,
  binomialDist,
  chiSquaredDist,
  exponentialDist,
  fDist,
  gammaDist,
  logNormalDist,
  poissonDist,
  tDist,
  uniformDist,
  weibullDist,
  hypergeometricDist,
  negativeBinomialDist,
  DIST_WORKER_THRESHOLD,
  // typed PDF/PMF/CDF + divergences
  normalPDF,
  normalCDF,
  exponentialPDF,
  exponentialCDF,
  poissonPMF,
  binomialPMF,
  geometricPMF,
  bernoulliPMF,
  betaPDF,
  gammaPDF,
  studentTPDF,
  noncentralChi2PDF,
  entropy,
  jsDivergence,
  typedDistributions,
  // free CDF / quantile functions
  normalQuantile,
  studentTCDF,
  studentTQuantile,
  chiSquaredCDF,
  chiSquaredQuantile,
  fCDF,
  fQuantile,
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
} from '@danielsimonjr/mathts-statistics/internal/analysis';

export type {
  Distribution,
  SampleNOptions,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

// ---------------------------------------------------------------------------
// Hypothesis tests — parametric, non-parametric, variance-homogeneity, GoF
// ---------------------------------------------------------------------------
export {
  studentTTest,
  studentTTestPaired,
  chiSquareTest,
  anova,
  kolmogorovSmirnovTest,
  kolmogorovSmirnov2Test,
  mannWhitneyTest,
  shapiroWilkTest,
  leveneTest,
  bartlettTest,
  proportionZTest,
  binomialTest,
  principalComponentAnalysis,
  fTest,
  jarqueBera,
  kruskalWallis,
  wilcoxon,
  fisherExact,
  studentizedRangeCDF,
  studentizedRangeQuantile,
  tukeyHSD,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

// ---------------------------------------------------------------------------
// Probability & combinatorics — counting, RNG, special functions
// ---------------------------------------------------------------------------
export {
  combinations,
  combinationsWithRep,
  permutations,
  multinomial,
  factorial,
  doubleFactorial,
  risingFactorial,
  fallingFactorial,
  subfactorial,
  bernoulli,
  gamma,
  lgamma,
  kldivergence,
  random,
  randomInt,
  pickRandom,
  seedProbabilityRng,
  typedProbability,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

// ---------------------------------------------------------------------------
// Regression, time-series descriptives, log-domain & special functions
// ---------------------------------------------------------------------------
export {
  // regression / fitting
  linearRegression,
  polyFit,
  // cumulative reductions & integration
  cummax,
  cummin,
  cumprod,
  cumtrapz,
  trapzF64,
  // numerically-stable log-domain
  logsumexp,
  softmax,
  // clustering
  kmeans,
  spectralClustering,
  // special functions used across distributions
  beta,
  digamma,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

// ---------------------------------------------------------------------------
// Regression & inference, correlation tests, descriptive conveniences (waves B/C/D)
// ---------------------------------------------------------------------------
export {
  linregress,
  pearsonr,
  spearmanr,
  kendalltau,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
export type {
  LinRegressResult,
  CorrelationTestResult,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

// ---------------------------------------------------------------------------
// Normality & repeated-measures tests + multiple-comparison correction (wave E)
// ---------------------------------------------------------------------------
export {
  andersonDarlingTest,
  dagostinoTest,
  friedmanTest,
  anova2,
  multipleComparison,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
export type {
  NormalityTestResult,
  Anova2Effect,
  Anova2Result,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

// ---------------------------------------------------------------------------
// Additional common distributions (wave F)
// ---------------------------------------------------------------------------
export {
  paretoDist,
  rayleighDist,
  triangularDist,
  discreteUniformDist,
  gumbelDist,
  invGaussDist,
  multivariateNormal,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
export type { MultivariateDistribution } from '@danielsimonjr/mathts-statistics/internal/analysis';

// ---------------------------------------------------------------------------
// Confidence intervals, resampling, and multivariate statistics (waves G/H)
// ---------------------------------------------------------------------------
export {
  meanCI,
  proportionCI,
  bootstrapCI,
  permutationTest,
  mahalanobis,
  hotellingT2,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
export type {
  ConfidenceInterval,
  BootstrapCIOptions,
  PermutationOptions,
  HotellingResult,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

// ---------------------------------------------------------------------------
// Quasi-Monte Carlo sampling & discrepancy measures (#1690 / STAT-9)
// ---------------------------------------------------------------------------
export {
  QMCEngine,
  Halton,
  Sobol,
  LatinHypercube,
  PoissonDisk,
  MultivariateNormalQMC,
  MultinomialQMC,
  discrepancy,
  updateDiscrepancy,
  geometricDiscrepancy,
  scale,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
export type {
  QMCSeed,
  QMCOptimization,
  QMCEngineOptions,
  QMCIntegersOptions,
  HaltonOptions,
  SobolOptions,
  LatinHypercubeOptions,
  PoissonDiskHypersphere,
  PoissonDiskOptions,
  MultivariateNormalQMCOptions,
  MultivariateNormalQMCConfig,
  MultinomialQMCOptions,
  MultinomialQMCConfig,
  DiscrepancyMethod,
  DiscrepancyOptions,
  GeometricDiscrepancyMethod,
  GeometricDiscrepancyMetric,
  GeometricDiscrepancyOptions,
  ScaleOptions,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

// ---------------------------------------------------------------------------
// Descriptive statistics completion (#1683 / STAT-4-p1)
// ---------------------------------------------------------------------------
export {
  // Existing analysis symbols now surfaced on root @danielsimonjr/mathts-statistics
  ecdf,
  fitDistribution,
  partialCorrelation,
  // Quantiles, percentiles, quartiles, MAD & trimmed mean
  wolframQuantile,
  quantile,
  prctile,
  Quartiles,
  InterquartileRange,
  percentileofscore,
  median_abs_deviation,
  trimmean,
  // Box-Cox power transformation family
  boxcox,
  boxcox_llf,
  boxcox_normmax,
  boxcox_normplot,
  // Binned statistics & Mathcad hist
  binned_statistic,
  binned_statistic_2d,
  binned_statistic_dd,
  hist,
  // Descriptive extras, robust estimators, Bayesian MVS, boxplots
  bounds,
  MinMax,
  maxWithIndex,
  minWithIndex,
  maxk,
  mink,
  rms,
  RootMeanSquare,
  rmse,
  mape,
  Counts,
  tabulate,
  crosstab,
  grpstats,
  Cumulant,
  BiweightLocation,
  BiweightMidvariance,
  bayes_mvs,
  AugmentedSymmetricPolynomial,
  boxplot,
  boxplotgraph,
  // Correlation, covariance matrices, cross-correlation & linear division
  corrcov,
  cholcov,
  nearcorr,
  robustcov,
  partialcorr,
  partialcorri,
  xcorr,
  xcov,
  AbsoluteCorrelation,
  BlomqvistBeta,
  mldivide,
  mrdivide,
  // Generic bounded MLE, folded distribution transform, inference descriptors, reliability
  fit,
  statsAbs,
  rvAbs,
  AlternativeHypothesis,
  ConfidenceLevel,
  ConfidenceTransform,
  BarlowProschanImportance,
  // Spatial statistics, clustering, anomaly detection, components, KDE
  CentralFeature,
  SpatialMedian,
  MeanPointDensity,
  EmptySpaceF,
  BesagL,
  BinnedVariogramList,
  Dendrogram,
  ClusterDissimilarityFunction,
  ClusteringMeasurements,
  AnomalyDetection,
  ComponentMeasurements,
  kde,
  // Time series, formula search, unified Interpolation, sequence/edit utilities, Association
  EventSeries,
  TimeSeries,
  TimeSeriesForecast,
  FindFormula,
  Interpolation,
  EditDistance,
  SequenceCount,
  Association,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

export type {
  // ECDF & fitting
  ECDFConfidenceInterval,
  EmpiricalDistributionFunction,
  ECDFResult,
  DistributionName,
  FitDistributionResult,
  // Reduction / correlation options
  ModeOptions,
  ModeInfoResult,
  MadOptions,
  CorrType,
  CorrRows,
  CorrTail,
  CorrOptions,
  CorrWithPValuesResult,
  CovLayoutOptions,
  NumpyQuantileMethod,
  RankDataMethod,
  // Quantile / percentile / quartile / MAD / trimmean types
  WolframQuantileParams,
  QuantileOptions,
  PrctileOptions,
  QuartilesOptions,
  PercentileOfScoreKind,
  PercentileOfScoreOptions,
  MedianAbsDeviationOptions,
  TrimmeanFlag,
  TrimmeanOptions,
  // Box-Cox types
  BoxCoxNormmaxMethod,
  BoxCoxNormmaxOptions,
  BoxCoxOptions,
  BoxCoxResult,
  BoxCoxNormplotOptions,
  BoxCoxNormplotResult,
  // Binned statistic & hist types
  BinnedStatisticKind,
  BinnedStatisticResult,
  BinnedStatisticOptions,
  BinnedStatistic2DResult,
  BinnedStatistic2DOptions,
  BinnedStatisticDDResult,
  BinnedStatisticDDOptions,
  HistResult,
  // Descriptive extra types
  NanFlagDimOptions,
  BoundsResult,
  ExtremumWithIndexResult,
  TopKOptions,
  TopKResult,
  ErrorMetricOptions,
  TabulateRow,
  TabulateOptions,
  CrosstabResult,
  GrpStatsSpec,
  GrpStatsResult,
  CumulantOptions,
  BiweightLocationOptions,
  BayesMvsComponent,
  BayesMvsResult,
  BoxplotOptions,
  BoxplotSummary,
  BoxplotGraphOptions,
  BoxplotGraphResult,
  // Correlation / covariance / xcorr types
  CorrCovResult,
  CholCovResult,
  NearCorrOptions,
  RobustCovMethod,
  RobustCovOptions,
  RobustCovResult,
  PartialCorrType,
  PartialCorrTail,
  PartialCorrRows,
  PartialCorrOptions,
  PartialCorrResult,
  XCorrScale,
  XCorrOptions,
  XCorrResult,
  // Generic fit & reliability types
  FitFamilyName,
  CustomFitSpec,
  FitBounds,
  FitOptions,
  FitResult,
  AlternativeHypothesisInput,
  AlternativeHypothesisSpec,
  ConfidenceLevelSpec,
  ConfidenceTransformName,
  CustomConfidenceTransform,
  ConfidenceTransformSpec,
  ReliabilitySystemSpec,
  // Spatial, clustering, anomaly, component, KDE types
  DistanceMetricName,
  CentralFeatureOptions,
  SpatialMedianOptions,
  SpatialRegionSpec,
  EmptySpaceFOptions,
  PointStatisticEstimator,
  BesagLOptions,
  BinnedVariogramOptions,
  BinnedVariogramResult,
  LinkageMethod,
  DendrogramOptions,
  DendrogramNode,
  DendrogramResult,
  ClusteringMeasurementsOptions,
  ClusteringMeasurementsResult,
  AnomalyDetectionMethod,
  AnomalyDetectionOptions,
  AnomalyDetectionResult,
  ComponentProperty,
  ComponentMeasurementsOptions,
  ComponentMeasurementEntry,
  KdeKernelName,
  KdeSupport,
  KdeOptions,
  KdeResult,
  // Time series, formula, interpolation, sequence, Association types
  EventSeriesObject,
  TimeSeriesResamplingMethod,
  TimeSeriesOptions,
  TimeSeriesObject,
  ForecastMethod,
  TimeSeriesForecastOptions,
  TimeSeriesForecastResult,
  FindFormulaOptions,
  FormulaCandidate,
  InterpolationMethod,
  InterpolationOptions,
  InterpolatingFunction,
  EditDistanceOptions,
  SequenceCountOptions,
  AssociationObject,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
