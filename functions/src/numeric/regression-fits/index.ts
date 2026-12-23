/** Regression fits: MATLAB fit objects, nonlinear regression, Mathcad fits, mixed effects. */
export {
  fitnlm,
  nlinfit,
  NonLinearModel,
  nlparci,
  nlpredci,
  profileLikelihood,
} from './nonlinear-regression.js';
export type {
  AnyRegressionModel,
  FitnlmOptions,
  NlinfitOptions,
  NlinfitResult,
  NlparciOptions,
  NlpredciOptions,
  NlpredciResult,
  NonLinearAnovaRow,
  NonLinearCoefficient,
  NonLinearPredictOptions,
  ProfileLikelihoodOptions,
  ProfileLikelihoodResult,
  RegressionModel,
} from './nonlinear-regression.js';
export type { PredictorInput } from './fit-kernel.js';

export {
  cfit,
  confint,
  CurveFitObject,
  fitCurve,
  fitSurface,
  fittype,
  FitType,
  predint,
  sfit,
  SurfaceFitObject,
} from './fit-objects.js';
export type {
  FitFunction,
  FitObjectOptions,
  FitStatistics,
  FittypeOptions,
  GoodnessOfFit,
  PredintOptions,
} from './fit-objects.js';

export {
  confidence,
  Fit,
  genfit,
  LeastSquaresFit,
  lgsfit,
  linfit,
  lnfit,
  medfit,
  multidfit,
  pwrfit,
  sinfit,
} from './named-curve-fits.js';
export type {
  GeneralFitResult,
  GeneralModel,
  GenfitOptions,
  LeastSquaresFitOptions,
  LinearBasis,
  LinearCombinationFit,
  UnitVectorInput,
} from './named-curve-fits.js';

export { polycoeff, polyfitc, polyfitstat } from './polynomial-regression.js';
export type {
  PolynomialAnovaRow,
  PolynomialFitStatistics,
  PolynomialRegressionFunction,
  PolynomialRunDiagnostics,
  PolynomialTerms,
  PolynomialTermStatistics,
} from './polynomial-regression.js';

export { rationalfit, rationalfitnp } from './rational-regression.js';
export type { CoefficientRow, RationalFitOptions } from './rational-regression.js';

export { loadings, Nipals, Nipals2, PCAeigenvals, PCAvariance, scores } from './nipals.js';
export type { NipalsOptions, NipalsResult } from './nipals.js';

export {
  excludedata,
  filterNaN,
  Grubbs,
  GrubbsClassic,
  localmax,
  localmin,
  markNaN,
  matchNaN,
  prepareCurveData,
  prepareSurfaceData,
  ThreeSigma,
  trim,
} from './data-screening.js';
export type { DataIndex, ExcludeRule, ScreeningData } from './data-screening.js';

export { LoessModel } from './local-regression.js';
export type { LoessOptions } from './local-regression.js';

export { nlmefit, nlmefitsa } from './mixed-effects.js';
export type {
  MixedEffectsModel,
  MixedEffectsOptions,
  MixedEffectsResult,
  MixedEffectsStatistics,
  NlmefitOptions,
  NlmefitsaOptions,
  ParameterTransform,
} from './mixed-effects.js';
