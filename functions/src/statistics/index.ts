import './acceleration.js';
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
} from './distributions/cdf-quantile.js';

export { moment, skewness, kurtosis, rankdata } from './reductions/moments.js';

export { cov, corrcoef } from './association/covariance.js';
export {
  fTest,
  jarqueBera,
  kruskalWallis,
  wilcoxon,
  fisherExact,
  studentizedRangeCDF,
  studentizedRangeQuantile,
  tukeyHSD,
} from './inference/hypothesis-tests.js';
export type {
  FTestResult,
  JarqueBeraResult,
  KruskalResult,
  WilcoxonResult,
  FisherExactResult,
  TukeyComparison,
} from './inference/hypothesis-tests.js';

export { movingAverage, ewma, detrend, acf } from './regression/timeseries-basics.js';

export { pacf, ljungBox, durbinWatson, adfuller } from './regression/timeseries-diagnostics.js';
export type { LjungBoxResult, AdfullerResult } from './regression/timeseries-diagnostics.js';

export { linearRegression } from './regression/linear-regression.js';
export type { LinregressResult } from './regression/linear-regression.js';

export { chi2Contingency, multipleTest } from './inference/contingency-and-multiple-testing.js';
export type {
  Chi2ContingencyOptions,
  Chi2ContingencyResult,
  MultipleTestMethod,
} from './inference/contingency-and-multiple-testing.js';

export { fitDistribution } from './distributions/fit-distribution.js';
export type { DistributionName, FitDistributionResult } from './distributions/fit-distribution.js';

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
} from './inference/noncentral-circular-categorical.js';
export type {
  CircularOptions,
  McNemarOptions,
  McNemarResult,
  CochranQResult,
} from './inference/noncentral-circular-categorical.js';

export {
  wilsonInterval,
  newcombePairedInterval,
  cohensKappa,
} from './inference/proportion-intervals.js';

export { mvnPdf, mvnSample } from './distributions/mvn.js';
export type { MvnVector, MvnCov, MvnSampleOptions } from './distributions/mvn.js';

export { tTestPower } from './inference/power-analysis.js';
export type { TTestPowerAlternative, TTestPowerOptions } from './inference/power-analysis.js';

export { gaussianProcessRegression, gpRegression, fitrgp } from './regression/gaussian-process.js';
export type {
  GPKernel,
  GPBasisFunction,
  GPOptions,
  GPPrediction,
  GPModel,
} from './regression/gaussian-process.js';

export {
  pca,
  cmdscale,
  mdscale,
  pcacov,
  pcares,
  ppca,
  rotatefactors,
  factoran,
  nnmf,
  plsregress,
} from './regression/multivariate-decomposition.js';
export type {
  PcaOptions,
  PcaResult,
  CmdScaleResult,
  MdScaleCriterion,
  MdScaleOptions,
  MdScaleResult,
  PcaCovResult,
  PcaResResult,
  PpcaOptions,
  PpcaResult,
  RotateFactorsMethod,
  RotateFactorsOptions,
  RotateFactorsResult,
  FactoranOptions,
  FactoranStats,
  FactoranResult,
  NnmfOptions,
  NnmfResult,
  PlsRegressOptions,
  PlsRegressStats,
  PlsRegressResult,
} from './regression/multivariate-decomposition.js';

export {
  dirichletSample,
  dirichletPdf,
  wishartSample,
} from './distributions/multivariate-sampling.js';
export type { SampleSeedOptions } from './distributions/multivariate-sampling.js';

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
} from './distributions/qmc.js';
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
} from './distributions/qmc.js';

export {
  weightedMean,
  weightedVariance,
  weightedMedian,
  weightedQuantile,
} from './reductions/weighted-stats.js';

export {
  pmean,
  gstd,
  gzscore,
  theilSen,
  siegelSlopes,
  partialCorrelation,
} from './regression/robust-stats.js';

export {
  cohensD,
  hedgesG,
  glassDelta,
  etaSquared,
  rankBiserial,
} from './inference/effect-sizes.js';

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
} from './distributions/specialized-families.js';

export {
  signTest,
  runsTest,
  moodMedianTest,
  powerDivergence,
  gTest,
  jackknife,
} from './inference/nonparametric-tests.js';

export {
  wassersteinDistance,
  energyDistance,
  mutualInformation,
  ecdf,
} from './association/distances.js';

export {
  gmean,
  hmean,
  iqr,
  sem,
  zscore,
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
} from './descriptive-stats.js';

export type {
  LinRegressResult,
  CorrelationTestResult,
  KendallTauTestResult,
  DescribeResult,
  HistogramResult,
} from './descriptive-stats.js';

export {
  wolframQuantile,
  quantile,
  prctile,
  Quartiles,
  InterquartileRange,
  percentileofscore,
  median_abs_deviation,
  trimmean,
} from './reductions/quantile-extra.js';
export type {
  WolframQuantileParams,
  QuantileOptions,
  PrctileOptions,
  QuartilesOptions,
  PercentileOfScoreKind,
  PercentileOfScoreOptions,
  MedianAbsDeviationOptions,
  TrimmeanFlag,
  TrimmeanOptions,
} from './reductions/quantile-extra.js';

export { boxcox, boxcox_llf, boxcox_normmax, boxcox_normplot } from './reductions/boxcox.js';
export type {
  BoxCoxNormmaxMethod,
  BoxCoxNormmaxOptions,
  BoxCoxOptions,
  BoxCoxResult,
  BoxCoxNormplotOptions,
  BoxCoxNormplotResult,
} from './reductions/boxcox.js';

export {
  binned_statistic,
  binned_statistic_2d,
  binned_statistic_dd,
  hist,
} from './reductions/binned-statistic.js';
export type {
  BinnedStatisticKind,
  BinnedStatisticResult,
  BinnedStatisticOptions,
  BinnedStatistic2DResult,
  BinnedStatistic2DOptions,
  BinnedStatisticDDResult,
  BinnedStatisticDDOptions,
  HistResult,
} from './reductions/binned-statistic.js';

export {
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
} from './reductions/descriptive-extra.js';
export type {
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
} from './reductions/descriptive-extra.js';

export {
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
} from './association/correlation-extra.js';
export type {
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
} from './association/correlation-extra.js';

export {
  fit,
  statsAbs,
  rvAbs,
  AlternativeHypothesis,
  ConfidenceLevel,
  ConfidenceTransform,
  BarlowProschanImportance,
} from './distributions/fit-generic.js';
export type {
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
} from './distributions/fit-generic.js';

export {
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
} from './regression/spatial-and-clustering.js';
export type {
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
} from './regression/spatial-and-clustering.js';

export {
  EventSeries,
  TimeSeries,
  TimeSeriesForecast,
  FindFormula,
  Interpolation,
  EditDistance,
  SequenceCount,
  Association,
} from './regression/timeseries-and-wolfram.js';
export type {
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
} from './regression/timeseries-and-wolfram.js';

export {
  TakeLargestBy,
  TakeSmallest,
  TakeSmallestBy,
  tiecorrect,
  TimeObject,
  tmax,
  tmean,
  tmin,
  trim1,
  trimboth,
  TrimmedVariance,
  truncate,
  tsem,
  tstd,
  tvar,
  VarianceEstimatorFunction,
  VariogramFunction,
  VSmooth,
  wasserstein_distance_nd,
  WatershedComponents,
  Weights,
  WilksW,
  WinsorizedMean,
  WinsorizedVariance,
  yeojohnson,
  yeojohnson_llf,
  yeojohnson_normmax,
  yeojohnson_normplot,
  zmap,
} from './descriptive-parity-1685.js';

export type {
  DescriptiveVector,
  NanPolicy,
  TrimLimits,
  TrimInclusive,
  TrimmedLimitOptions,
  LimitExtremumOptions,
  TrimTail,
  TailProportion,
  RobustVarianceOptions,
  ZMapOptions,
  YeoJohnsonOptions,
  YeoJohnsonResult,
  YeoJohnsonNormplotResult,
  YeoJohnsonBracket,
  PointCloudInput,
  WeightVectorInput,
  TruncatedDistribution,
  TimeObjectInput,
  TimeObjectOptions,
  TimeObjectValue,
  VarianceEstimatorName,
  VarianceEstimatorCallback,
  VarianceEstimatorOptions,
  VarianceEstimatorSpec,
  VariogramModelFamily,
  VariogramParameters,
  VariogramFunctionModel,
  VSmoothOptions,
  WatershedMethod,
  WatershedMarkers,
  WatershedOptions,
  WeightsSpec,
  WilksInput,
} from './descriptive-parity-1685.js';

export {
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
} from './reductions/descriptive-p2-moments.js';
export type {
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
} from './reductions/descriptive-p2-moments.js';

export {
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
} from './association/descriptive-p2-association.js';
export type {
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
} from './association/descriptive-p2-association.js';

export {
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
} from './distributions/descriptive-p2-distributions.js';
export type {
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
} from './distributions/descriptive-p2-distributions.js';

export {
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
} from './regression/descriptive-p2-smoothing.js';
export type {
  SmoothNumericSeq,
  SpatialPointCloud,
  DesignBasisTerm,
  DesignMatrixBasisOptions,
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
} from './regression/descriptive-p2-smoothing.js';

export {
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
} from './regression/descriptive-p2-wolfram-utils.js';
export type {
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
} from './regression/descriptive-p2-wolfram-utils.js';

export {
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
} from './regression/descriptive-p2-descriptors.js';
export type {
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
} from './regression/descriptive-p2-descriptors.js';
