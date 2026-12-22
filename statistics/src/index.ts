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
// Descriptive statistics completion part 2 (#1684 / STAT-4-p2)
// ---------------------------------------------------------------------------
export {
  // moments, robust dispersion, order & frequency helpers
  ContraharmonicMean,
  cumfreq,
  expectile,
  FactorialMoment,
  kstat,
  kstatvar,
  lmoment,
  MomentEvaluate,
  obrientransform,
  PowerSymmetricPolynomial,
  QnDispersion,
  QuartileDeviation,
  QuartileSkewness,
  relfreq,
  scoreatpercentile,
  sigmaclip,
  SnDispersion,
  // association, rank tests, contingency & probability plots
  contingtbl,
  GoodmanKruskalGamma,
  HoeffdingD,
  kendltau,
  kendltau2,
  kendtau,
  kendtau2,
  pareto,
  PillaiTrace,
  ppcc_max,
  ppcc_plot,
  probplot,
  qqplot,
  // distributions, transforms, survival, sensitivity & reliability importance
  CriticalityFailureImportance,
  CriticalitySuccessImportance,
  differential_entropy,
  directional_stats,
  estimated_cdf,
  statsExp,
  rvExp,
  FussellVeselyImportance,
  ImprovementImportance,
  statsLog,
  rvLog,
  logrank,
  make_distribution,
  mvsdist,
  order_statistic,
  RiskAchievementImportance,
  RiskReductionImportance,
  sobol_indices,
  StructuralImportance,
  // smoothing, design matrices, prediction & spatial point-process statistics
  DesignMatrix,
  HistogramPointDensity,
  ksmooth,
  MeanShift,
  NearestNeighborG,
  PairCorrelationG,
  predict,
  SmoothPointDensity,
  SpatialEstimate,
  SpatialEstimatorFunction,
  SpatialJ,
  supsmooth,
  // Wolfram collection, coordinate, graph, segmentation & sequence utilities
  CoordinateBoundingBox,
  CoordinateBounds,
  CountDistinct,
  CountDistinctBy,
  FindKClique,
  GrowCutComponents,
  LongestCommonSubsequence,
  MaximalBy,
  MinimalBy,
  OrderingBy,
  RegularExpression,
  SemanticImport,
  SequenceCases,
  SequencePosition,
  ServiceExecute,
  SmithWatermanSimilarity,
  SortBy,
  TakeLargest,
  // Wolfram statistical model option descriptors
  CriterionFunction,
  DispersionEstimatorFunction,
  DistanceFunction,
  FitDegree,
  LinearOffsetFunction,
  LinkFunction,
  Listable,
  NominalVariables,
  PerformanceGoal,
  SignificanceLevel,
  SpatialNoiseLevel,
  SpatialTrendFunction,
  StrataVariables,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

export type {
  // descriptive-p2-moments types
  NumericSeq,
  P2WolframQuantileParams,
  ContraharmonicMeanOptions,
  ExpectileOptions,
  LMomentOptions,
  MomentDescriptor,
  MomentContext,
  RobustDispersionOptions,
  QuartileMetricOptions,
  FreqHistogramOptions,
  CumfreqResult,
  RelfreqResult,
  ScoreAtPercentileMethod,
  ScoreAtPercentileOptions,
  SigmaClipResult,
  // descriptive-p2-association types
  AssocNumericSeq,
  AssocNumericMatrix,
  ContingTblResult,
  KendallVariant,
  KendallVariantOptions,
  KendallTau2Result,
  ParetoResult,
  PillaiManovaInput,
  PillaiManovaResult,
  ProbPlotDistSpec,
  ProbPlotOptions,
  ProbPlotResult,
  PpccPlotOptions,
  PpccPlotResult,
  PpccMaxOptions,
  QqPlotResult,
  // descriptive-p2-distributions types
  DistNumericSeq,
  DifferentialEntropyMethod,
  DifferentialEntropyOptions,
  DirectionalStatsOptions,
  DirectionalStatsResult,
  CensoredSample,
  EstimatedCdfCI,
  EstimatedCdfResult,
  ExtendedDistribution,
  LogRankOptions,
  LogRankResult,
  BuiltinDistFamily,
  CustomDistributionSpec,
  MakeDistParams,
  MvsPosteriorDist,
  MvsDistResult,
  SobolIndicesOptions,
  SobolIndicesResult,
  CoherentSystemSpec,
  RiskImportanceOptions,
  // descriptive-p2-smoothing types
  SmoothNumericSeq,
  SpatialPointCloud,
  DesignBasisTerm,
  DesignMatrixOptions,
  KSmoothOptions,
  SupSmoothOptions,
  MeanShiftOptions,
  MeanShiftResult,
  HistogramPointDensityResult,
  SmoothPointDensityResult,
  PairCorrelationGOptions,
  SpatialJOptions,
  VariogramModelName,
  SpatialEstimateOptions,
  SpatialEstimatorObject,
  // descriptive-p2-wolfram-utils types
  GraphInput,
  FindKCliqueOptions,
  GrowCutOptions,
  OrderingByOptions,
  TakeLargestOptions,
  RegularExpressionObject,
  SemanticColumnType,
  SemanticImportOptions,
  SemanticImportResult,
  SequenceMatchOptions,
  ServiceHandler,
  SmithWatermanOptions,
  SmithWatermanAlignment,
  // descriptive-p2-descriptors types
  CriterionName,
  CriterionInput,
  CriterionFunctionSpec,
  DispersionEstimatorName,
  DispersionEstimatorSpec,
  DistanceFunctionName,
  DistanceFunctionSpec,
  FitDegreeSpec,
  LinearOffsetSpec,
  LinkFunctionName,
  LinkFunctionSpec,
  NestedList,
  NominalEncodingResult,
  NominalVariablesSpec,
  PerformanceGoalName,
  PerformanceGoalSpec,
  SignificanceLevelSpec,
  SpatialNoiseLevelSpec,
  SpatialTrendName,
  SpatialTrendSpec,
  StratifyResult,
  StrataVariablesSpec,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
