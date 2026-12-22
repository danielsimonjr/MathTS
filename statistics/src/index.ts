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
  parallelKendallTau,
  parallelTheilSen,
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
// Regression models & dimensionality reduction (#1688 / STAT-7)
// ---------------------------------------------------------------------------
export {
  // Core OLS / GLM / GP / Regularized regression
  ols,
  glm,
  glmfit,
  ridge,
  lasso,
  elasticNet,
  lassoglm,
  gaussianProcessRegression,
  gpRegression,
  fitrgp,
  // Group D — Multivariate & Dimensionality Reduction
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
  // Group R — Regression Design & Post-Estimation Inference
  regress,
  x2fx,
  designMatrix,
  coefCI,
  coefTest,
  devianceTest,
  testDeviance,
  glmval,
  invpred,
  polyconf,
  regstats,
  // Group F — Regression Fitting & Selection
  fitglm,
  fitmnr,
  mvregress,
  mvregresslike,
  robustfit,
  stepwisefit,
  stepwiselm,
  stepwiseglm,
  fitlmcens,
  fitrqlinear,
  // Group X — Mixed-Effects Models
  fitlmematrix,
  fitlme,
  fitglme,
  fixedEffects,
  randomEffects,
  covarianceParameters,
  // Group M — Model Objects & Mathematica Model Specifications
  LinearModel,
  GeneralizedLinearModel,
  LinearMixedModel,
  GeneralizedLinearMixedModel,
  MultinomialRegression,
  CensoredLinearModel,
  PolynomialModel,
  ExponentialModel,
  LogModel,
  PowerModel,
  PeriodicModel,
  FormulaModel,
  ModelFit,
  FittedModel,
  ModelFitReport,
  ProbitModelFit,
  KernelModelFit,
  LocalModelFit,
  TimeSeriesModelFit,
  DecisionTreeModel,
  NearestModel,
  PerceptronModel,
  VariogramModel,
  EstimatedVariogramModel,
  SystemModel,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
export type {
  OlsOptions,
  OlsResult,
  GlmFamily,
  CanonicalGlmFamily,
  GlmLink,
  GlmLinkFns,
  GlmOptions,
  GlmResult,
  GlmFitOptions,
  GlmFitStats,
  GlmFitResult,
  RidgeOptions,
  CoordinateDescentOptions,
  LassoPathOptions,
  LassoFitInfo,
  LassoPathResult,
  LassoGlmOptions,
  LassoGlmFitInfo,
  LassoGlmResult,
  RegularizedRegressionResult,
  GPKernel,
  GPBasisFunction,
  GPOptions,
  GPPrediction,
  GPModel,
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
  DesignModelSpec,
  DesignMatrixOptions,
  DesignMatrixResult,
  RegressResult,
  CoefCIModelInput,
  CoefTestModelInput,
  CoefTestResult,
  DevianceTestModelInput,
  DevianceTestResult,
  CustomGlmLink,
  GlmValStats,
  GlmValOptions,
  GlmValResult,
  InvPredOptions,
  InvPredResult,
  PolyConfStructure,
  PolyConfOptions,
  PolyConfResult,
  RegStatsResult,
  TabularData,
  FitLmeOptions,
  FitGlmeOptions,
  FixedEffectStatRow,
  FixedEffectsResult,
  RandomEffectStatRow,
  RandomEffectsResult,
  CovarianceParametersResult,
  LinearMixedModelObject,
  GeneralizedLinearMixedModelObject,
  MixedModelLike,
  ModelAnovaRow,
  LinearModelOptions,
  StepwiseStepRecord,
  LinearModelObject,
  FitGlmOptions,
  GeneralizedLinearModelObject,
  FitMnrOptions,
  MultinomialRegressionObject,
  MvRegressOptions,
  MvRegressResult,
  MvRegressLikeResult,
  RobustWeightFunction,
  RobustFitOptions,
  RobustFitStats,
  RobustFitResult,
  StepwiseFitOptions,
  StepwiseFitHistory,
  StepwiseFitResult,
  StepwiseLmOptions,
  StepwiseGlmOptions,
  CensorFlag,
  FitLmCensOptions,
  CensoredLinearModelObject,
  FitRqLinearOptions,
  RqLinearResult,
  LinearBasisModelSpec,
  NonlinearModelSpec,
  ParametricModelSpec,
  ModelFitDataInput,
  ModelFitOptions,
  FittedModelObject,
  ModelReportParamRow,
  ModelFitReportObject,
  ProbitModelFitObject,
  SmoothingKernel,
  KernelModelFitOptions,
  KernelModelFitObject,
  LocalModelFitOptions,
  LocalModelFitObject,
  TimeSeriesModelFitOptions,
  TimeSeriesForecastResult,
  TimeSeriesModelFitObject,
  DecisionTreeNode,
  DecisionTreeOptions,
  DecisionTreeModelObject,
  NearestMetric,
  NearestModelOptions,
  NearestModelObject,
  PerceptronOptions,
  PerceptronModelObject,
  VariogramType,
  VariogramParams,
  VariogramModelObject,
  EstimatedVariogramOptions,
  EstimatedVariogramModelObject,
  SystemModelSpec,
  SystemModelFitOptions,
  SystemModelObject,
  FormulaModelInput,
  ModelFitShorthand,
  ReportableModel,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
