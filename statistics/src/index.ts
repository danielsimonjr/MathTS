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
// Design of Experiments, Quality Control, Survival Analysis & LinearModel (#1693 / STAT-11)
// ---------------------------------------------------------------------------
export {
  // LinearModel & linear hypothesis testing
  LinearModel,
  fitlm,
  linhyptest,
  // Factorial, fractional factorial, Plackett-Burman, foldover & blocking
  fullfact,
  fullFactorialDOE,
  ff2n,
  fracfact,
  fractfact,
  fracfactgen,
  fractionalFactorialDOE,
  fractionalFactorialTypes,
  fractalias,
  fractresol,
  fractruns,
  plackettburman,
  quickscreen,
  foldover,
  doeBlock,
  // Response surface & mixture designs
  bbdesign,
  boxbehnken,
  ccdesign,
  boxwilson,
  responseSurfaceDOE,
  mixtureDOE,
  // Optimal experimental designs
  candgen,
  candexch,
  rowexch,
  cordexch,
  daugment,
  dcovary,
  optimalDOE,
  // DOE manipulation, effects, CI & residuals
  addReplicates,
  addruns,
  randomize,
  randomizeRunOrder,
  doelabel,
  effects,
  effectsgraph,
  coefci,
  Residual,
  // Latin Hypercube & Monte Carlo sampling
  lhsdesign,
  lhsnorm,
  Normal,
  LogNormal,
  Uniform,
  Weibull,
  montecarlo,
  // Quality control & Taguchi orthogonal arrays
  capability,
  controlrules,
  gagerr,
  taguchi,
  taguchiDOE,
  taguchiTypes,
  mtaguchi,
  // Survival & reliability analysis
  survival,
  CoxModel,
  coxphfit,
  fitcox,
  hazardratio,
  AcceleratedLifeModel,
  fitacclife,
  accelfactor,
  meanfailtime,
  distfcn,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

export type {
  LinHypTestResult,
  FormulaTerm,
  ParsedWilkinsonFormula,
  LinearModelCoefficientRow,
  LinearModelAnovaRow,
  LinearModelAnovaTable,
  LinearModelResiduals,
  LinearModelDiagnostics,
  LinearModelPredictionInterval,
  LinearModelPredictOptions,
  TabularData,
  FitLmOptions,
  DoeSeed,
  DoeModelSpec,
  FullFactOptions,
  FullFactorialDOEOptions,
  FullFactorialDOEResult,
  Ff2nOptions,
  FractionalFactorialTypeInfo,
  FractionalFactorialTypesFilter,
  AliasEntry,
  FractAliasResult,
  FractAliasOptions,
  FractFactOptions,
  FractionalFactorialDOEOptions,
  FractionalFactorialDOEResult,
  QuickScreenOptions,
  FoldoverOptions,
  DoeBlockOptions,
  DoeBlockResult,
  BbDesignOptions,
  BoxBehnkenOptions,
  CcdType,
  CcDesignOptions,
  BoxWilsonOptions,
  ResponseSurfaceMethod,
  ResponseSurfaceDOEOptions,
  ResponseSurfaceDOEResult,
  MixtureDOEType,
  MixtureDOEOptions,
  MixtureDOEResult,
  CandGenOptions,
  CandGenResult,
  CandExchOptions,
  CandExchResult,
  RowExchOptions,
  RowExchResult,
  CordExchOptions,
  CordExchResult,
  DAugmentResult,
  DCovaryResult,
  OptimalDOECriterion,
  OptimalDOEOptions,
  OptimalDOEResult,
  AddReplicatesOptions,
  AddRunsOptions,
  RandomizeDesignOptions,
  RandomizeRunOrderResult,
  DoeLabelOptions,
  DoeLabelResult,
  EffectsOptions,
  EffectsResult,
  MainEffectSeries,
  InteractionSeries,
  ParetoEffectEntry,
  HalfNormalEffectPoint,
  EffectsGraphResult,
  CoefCiModelLike,
  ResidualType,
  LhsCriterion,
  LhsDesignOptions,
  LhsNormOptions,
  MonteCarloDistSpec,
  MonteCarloSimOptions,
  MonteCarloSimResult,
  CapabilityOptions,
  CapabilityResult,
  ControlRuleName,
  ControlRuleSpec,
  ControlRulesResult,
  GageRROptions,
  GageRRAnovaRow,
  GageRRVarianceComponents,
  GageRRResult,
  TaguchiArrayName,
  TaguchiTypeInfo,
  TaguchiTypesFilter,
  TaguchiOptions,
  TaguchiSNGoal,
  TaguchiResponseRow,
  TaguchiSNAnalysis,
  TaguchiDOEOptions,
  TaguchiDOEResult,
  MTaguchiResult,
  SurvivalConfType,
  SurvivalOptions,
  SurvivalResult,
  CoxTieMethod,
  CoxFitOptions,
  CoxBaselineHazard,
  HazardRatioResult,
  HazardRatioOptions,
  CoxPhFitStats,
  CoxPhFitResult,
  AccelLifeDistribution,
  AccelStressModel,
  DistFcnType,
  FitAccLifeOptions,
  StressInput,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
