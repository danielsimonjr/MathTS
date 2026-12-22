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
// Hypothesis tests, ANOVA/MANOVA, repeated measures, contingency & resampling (#1686 / STAT-5)
// ---------------------------------------------------------------------------
export {
  // Extended test companions & shape/location/variance tests
  ttestIndFromStats,
  skewtest,
  kurtosistest,
  pairedZTest,
  brownForsytheTest,
  signedRankTest,
  // Contingency tables & categorical ratios
  contingencyMargins,
  expectedFreq,
  crosstab,
  contingencyAssociation,
  oddsRatio,
  relativeRisk,
  // Exact 2x2 & count/quantile tests
  barnardExact,
  boschlooExact,
  poissonMeansTest,
  quantileTest,
  // Nonparametric location & scale tests
  alexandergovern,
  ansari,
  brunnermunzel,
  bwsTest,
  conoverTest,
  fligner,
  moodScaleTest,
  pageTrendTest,
  ranksums,
  siegelTukeyTest,
  // EDF & goodness-of-fit tests
  andersonKsamp,
  cramerVonMises,
  cramerVonMises2Samp,
  eppsSingleton2Samp,
  kuiperTest,
  watsonUSquareTest,
  // Resampling, meta-analysis, survival & diagnostics
  combinePvalues,
  dunnett,
  monteCarloTest,
  goodnessOfFit,
  statisticalPower,
  logRankTest,
  varianceEquivalenceTest,
  verifyTestAssumptions,
  // Correlation & association tests
  blomqvistBetaTest,
  chatterjeexi,
  somersd,
  goodmanKruskalGammaTest,
  hoeffdingDTest,
  multiscaleGraphcorr,
  pearsonCorrelationTest,
  pointbiserialr,
  spearmanrho,
  spearmanRankTest,
  weightedtau,
  // ANOVA models & variance components
  dummyvar,
  groupmeans,
  anovan,
  coeftest,
  margmean,
  varianceComponent,
  // MANOVA, canonical correlation & multivariate normality
  manova1,
  manova,
  pillaiTraceTest,
  wilksWTest,
  canoncorr,
  canonvars,
  mardiaSkewnessTest,
  mardiaKurtosisTest,
  mardiaCombinedTest,
  baringhausHenzeTest,
  // Repeated measures & sphericity
  RepeatedMeasuresModel,
  fitrm,
  mauchly,
  sphericityEpsilon,
  ranova,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

export type {
  // Extended option & result types on existing tests
  TestAlternative,
  MannWhitneyMethod,
  MannWhitneyOptions,
  StudentTTestOptions,
  TTestFromStatsOptions,
  AndersonDarlingDist,
  AndersonDarlingOptions,
  AndersonDarlingResult,
  ShapeTestOptions,
  PairedZTestOptions,
  BinomialTestOptions,
  ModelAnovaResult,
  ProportionCIMethod,
  BootstrapCIMethod,
  PermutationType,
  WilcoxonZeroMethod,
  WilcoxonMethod,
  WilcoxonOptions,
  FisherExactOptions,
  // Contingency
  CrosstabValue,
  CrosstabOptions,
  CrosstabResult,
  ContingencyAssociationMethod,
  ContingencyAssociationOptions,
  OddsRatioOptions,
  RatioConfidenceInterval,
  OddsRatioResult,
  RelativeRiskResult,
  // Exact & count
  BarnardExactOptions,
  Exact2x2Result,
  BoschlooExactOptions,
  PoissonMeansTestOptions,
  QuantileTestOptions,
  QuantileTestResult,
  // Nonparametric location & scale
  StatPValueResult,
  AnsariOptions,
  BrunnerMunzelOptions,
  BwsTestOptions,
  ConoverTestResult,
  FlignerOptions,
  MoodScaleTestOptions,
  PageTrendTestOptions,
  PageTrendTestResult,
  RanksumsOptions,
  SiegelTukeyOptions,
  // EDF & GoF
  CdfSpec,
  AndersonKsampOptions,
  AndersonKsampResult,
  CramerVonMises2SampOptions,
  EppsSingletonOptions,
  // Resampling, meta, survival & diagnostics
  CombinePvaluesOptions,
  DunnettOptions,
  DunnettResult,
  MonteCarloTestOptions,
  MonteCarloTestResult,
  GoodnessOfFitDistName,
  GoodnessOfFitCustomDist,
  GoodnessOfFitStatistic,
  GoodnessOfFitOptions,
  GoodnessOfFitResult,
  StatisticalPowerOptions,
  StatisticalPowerResult,
  SurvivalGroup,
  LogRankWeight,
  LogRankOptions,
  LogRankResult,
  VarianceEquivalenceMethod,
  VarianceEquivalenceOptions,
  VarianceEquivalenceResult,
  AssumptionTargetTest,
  AssumptionCheck,
  VerifyAssumptionsOptions,
  VerifyAssumptionsResult,
  // Association tests
  AssociationTestResult,
  BlomqvistBetaOptions,
  ChatterjeeXiOptions,
  OrdinalAssociationOptions,
  SomersDResult,
  GoodmanKruskalGammaResult,
  MultiscaleGraphcorrOptions,
  MultiscaleGraphcorrResult,
  PearsonCorrelationTestOptions,
  PearsonCorrelationTestResult,
  SpearmanRhoOptions,
  WeightedTauOptions,
  // ANOVA models
  FactorLabel,
  GroupMeanEntry,
  AnovaTableRow,
  AnovanOptions,
  AnovanResult,
  CoefTestModelInput,
  CoefTestResult,
  MarginalMeanEntry,
  MargmeanOptions,
  VarianceComponentOptions,
  VarianceComponentResult,
  // MANOVA & canonical correlation
  MultivariateStatDetail,
  ManovaStatsBundle,
  Manova1Options,
  Manova1Result,
  ManovaOptions,
  ManovaEffectResult,
  ManovaResult,
  CanonCorrStats,
  CanonCorrResult,
  CanonVarsResult,
  MardiaTestOptions,
  MardiaSkewnessResult,
  MardiaKurtosisResult,
  MardiaCombinedResult,
  BaringhausHenzeOptions,
  // Repeated measures
  MauchlyResult,
  SphericityEpsilonResult,
  RanovaRow,
  RanovaResult,
  FitrmOptions,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

// ---------------------------------------------------------------------------
// Missing data, outliers, moving-window statistics & grouping (#1694 / STAT-12)
// ---------------------------------------------------------------------------
export {
  histcounts,
  histcounts2,
  rms,
  movfun,
  movsum,
  movmean,
  movmedian,
  movmin,
  movmax,
  movprod,
  movvar,
  movstd,
  movmad,
  smoothdata,
  smoothdata2,
  trenddecomp,
  ismissing,
  anymissing,
  standardizeMissing,
  rmmissing,
  fillmissing,
  fillmissing2,
  isbetween,
  allbetween,
  isoutlier,
  filloutliers,
  rmoutliers,
  ischange,
  islocalmax,
  islocalmin,
  islocalmax2,
  islocalmin2,
  normalize,
  rescale,
  discretize,
  findgroups,
  splitapply,
  groupcounts,
  groupsummary,
  grouptransform,
  groupfilter,
  accumarray,
  summary,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
export type {
  HistBinMethod,
  HistNormalization,
  HistCountsOptions,
  HistCountsResult,
  HistCounts2Options,
  HistCounts2Result,
  DetrendOptions,
  ZScoreOptions,
  MovWindowSpec,
  MovEndpoints,
  MovNanFlag,
  MovWindowOptions,
  MovStdOptions,
  SmoothDataMethod,
  SmoothDataOptions,
  SmoothData2Options,
  TrendDecompMethod,
  TrendDecompOptions,
  TrendDecompResult,
  FillMissingMethod,
  FillMissing2Method,
  RemoveMissingOptions,
  FillMissingOptions,
  FillMissing2Options,
  IntervalType,
  OutlierMethod,
  FillOutliersMethod,
  OutlierOptions,
  RemoveOutliersOptions,
  ChangeMethod,
  IsChangeOptions,
  FlatSelection,
  LocalExtremaOptions,
  LocalExtrema2Options,
  NormalizeMethod,
  NormalizeMethodArg,
  NormalizeOptions,
  RescaleOptions,
  DiscretizeOptions,
  GroupCountsOptions,
  GroupCountsResult,
  GroupSummaryMethod,
  GroupSummaryOptions,
  GroupSummaryResult,
  GroupTransformMethod,
  VariableSummary,
  TableSummary,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
