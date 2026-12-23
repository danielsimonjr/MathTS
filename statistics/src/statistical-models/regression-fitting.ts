/**
 * Regression model fitting, regularization, and core MATLAB model objects
 * (Groups F & M):
 * `LinearModel`, `GeneralizedLinearModel`, `fitglm`, `fitmnr`,
 * `MultinomialRegression`, `mvregress`, `mvregresslike`, `robustfit`,
 * `stepwisefit`, `stepwiselm`, `stepwiseglm`, `fitlmcens`,
 * `CensoredLinearModel`, and `fitrqlinear`.
 *
 * @packageDocumentation
 */
import { erfcScalar } from '@danielsimonjr/mathts-core/special';
import { type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { fSF, studentTTwoSidedP } from '../distribution-functions/cdf-quantile.js';
import { type GlmFamily, type GlmLink, type GlmOptions, type GlmResult, glm } from './glm.js';
import {
  smBfgs,
  smDot,
  smInvertMatrix,
  smLogNormalCdf,
  smLogNormalSf,
  smLstsq,
  smMatMul,
  smMatVec,
  smMean,
  smNormalCdf,
  smNormalPdf,
  smQrThin,
  smRequireFiniteScalar,
  smRequireMatrix,
  smRequireVector,
  smSolveLinear,
  smTranspose,
} from './model-linalg.js';
import { type OlsOptions, ols } from './ols.js';
import {
  type CoefTestResult,
  type DesignModelSpec,
  type DevianceTestResult,
  coefCI,
  coefTest,
  devianceTest,
  x2fx,
} from './regression-inference.js';
import { LinearModelClass } from './linear-model.js';

/** ANOVA table row returned by model `.anova()` methods. */
export interface ModelAnovaRow {
  /** Source of variation (`'Model'`, `'Residual'`, `'Total'`). */
  source: string;
  /** Degrees of freedom. */
  df: number;
  /** Sum of squares (or deviance for GLM). */
  ss: number;
  /** Mean square (`ss / df`). */
  ms: number;
  /** F-statistic (for `'Model'` row). */
  fStat?: number;
  /** p-value (for `'Model'` row). */
  pValue?: number;
}

/** Options for {@link LinearModel}. */
export interface LinearModelOptions extends OlsOptions {
  /** Optional predictor names. */
  varNames?: readonly string[];
}

/** Step log entry recorded by {@link stepwiselm} and {@link stepwiseglm}. */
export interface StepwiseStepRecord {
  /** Action taken (`'add'` or `'remove'`). */
  action: 'add' | 'remove';
  /** Column index of the added/removed term. */
  termIndex: number;
  /** Name of the added/removed term. */
  termName: string;
  /** Criterion value after this step. */
  criterionValue: number;
  /** Partial F / likelihood-ratio p-value for this step. */
  pValue: number;
}

/** Fitted ordinary least-squares model object ({@link LinearModel}). */
export interface LinearModelObject {
  /** Discriminator tag. */
  kind: 'LinearModel';
  /** Fitted coefficients (intercept first if `intercept` is true). */
  coefficients: number[];
  /** Standard errors of coefficients. */
  stderr: number[];
  /** Coefficient t-statistics. */
  tValues: number[];
  /** Two-sided coefficient p-values. */
  pValues: number[];
  /** Coefficient covariance matrix `cov(beta)`. */
  covb: number[][];
  /** Coefficient of determination `R^2`. */
  r2: number;
  /** Adjusted `R^2`. */
  adjR2: number;
  /** Overall model F-statistic. */
  fStat: number;
  /** Overall model F-test p-value. */
  fPValue: number;
  /** Residual sum of squares. */
  sse: number;
  /** Total sum of squares. */
  sst: number;
  /** Mean squared error `sse / dfResidual`. */
  mse: number;
  /** Root mean squared error `sqrt(mse)`. */
  rmse: number;
  /** Residual degrees of freedom `n - p`. */
  dfResidual: number;
  /** Model degrees of freedom. */
  dfModel: number;
  /** Number of observations `n`. */
  numObservations: number;
  /** Normal log-likelihood at the MLE. */
  logLikelihood: number;
  /** Akaike Information Criterion. */
  aic: number;
  /** Bayesian Information Criterion. */
  bic: number;
  /** Fitted training values `X * beta`. */
  fittedValues: number[];
  /** Training residuals `y - fittedValues`. */
  residuals: number[];
  /** Whether an intercept column was prepended. */
  intercept: boolean;
  /** Term names corresponding to `coefficients`. */
  varNames: string[];
  /** Selected predictor indices (populated by {@link stepwiselm}). */
  selectedTerms?: number[];
  /** Stepwise selection history (populated by {@link stepwiselm}). */
  steps?: StepwiseStepRecord[];
  /** Predict responses for new rows. */
  predict: (Xnew: NativeMatrixInput<number[][]>) => number[];
  /** Compute `100*(1 - alpha)%` confidence intervals for coefficients. */
  coefCI: (alpha?: number) => [number, number][];
  /** Linear hypothesis F-test `H0: H * beta = c`. */
  coefTest: (H?: NativeMatrixInput<number[][]>, c?: ScientificVector) => CoefTestResult;
  /** Overall regression ANOVA table. */
  anova: () => ModelAnovaRow[];
}

/** Options for {@link fitglm} and {@link GeneralizedLinearModel}. */
export interface FitGlmOptions {
  /** Distribution family (default `'normal'`). */
  distribution?: GlmFamily;
  /** Alias for `distribution`. */
  family?: GlmFamily;
  /** Link function. */
  link?: GlmLink;
  /** Prepend intercept column (default `true`). */
  intercept?: boolean;
  /** Positive observation weights. */
  weights?: readonly number[];
  /** Known linear predictor offset. */
  offset?: readonly number[];
  /** Binomial trial counts. */
  trials?: readonly number[];
  /** Estimate dispersion parameter. */
  estimateDispersion?: boolean;
  /** Convergence tolerance. */
  tol?: number;
  /** Maximum IRLS iterations. */
  maxIter?: number;
  /** Optional predictor names. */
  varNames?: readonly string[];
}

/** Fitted generalized linear model object ({@link GeneralizedLinearModel} / {@link fitglm}). */
export interface GeneralizedLinearModelObject extends GlmResult {
  /** Discriminator tag. */
  kind: 'GeneralizedLinearModel';
  /** Number of observations `n`. */
  numObservations: number;
  /** Model degrees of freedom. */
  dfModel: number;
  /** Term names corresponding to `coefficients`. */
  varNames: string[];
  /** Selected term indices (populated by {@link stepwiseglm}). */
  selectedTerms?: number[];
  /** Stepwise selection history (populated by {@link stepwiseglm}). */
  steps?: StepwiseStepRecord[];
  /** Compute `100*(1 - alpha)%` confidence intervals for coefficients. */
  coefCI: (alpha?: number) => [number, number][];
  /** Linear hypothesis Wald/F test `H0: H * beta = c`. */
  coefTest: (H?: NativeMatrixInput<number[][]>, c?: ScientificVector) => CoefTestResult;
  /** Deviance likelihood-ratio test against null or nested model. */
  devianceTest: (nullModel?: GeneralizedLinearModelObject) => DevianceTestResult;
  /** Deviance ANOVA summary table. */
  anova: () => ModelAnovaRow[];
}

/** Options for multinomial regression ({@link fitmnr} / {@link MultinomialRegression}). */
export interface FitMnrOptions {
  /** Model type: `'nominal'` (softmax reference-class logit, default) or `'ordinal'` (proportional-odds cumulative logit). */
  modelType?: 'nominal' | 'ordinal';
  /** Include intercept(s) (default `true`). */
  intercept?: boolean;
  /** Small L2 ridge regularization on slopes for numerical stability on separable data (default `0`). */
  ridge?: number;
  /** Convergence tolerance (default `1e-9`). */
  tol?: number;
  /** Maximum BFGS iterations (default `300`). */
  maxIter?: number;
}

/** Fitted multinomial logistic regression model ({@link fitmnr} / {@link MultinomialRegression}). */
export interface MultinomialRegressionObject {
  /** Discriminator tag. */
  kind: 'MultinomialRegression';
  /** Sorted distinct class labels (`classes[K - 1]` is the reference class for `'nominal'`). */
  classes: (number | string)[];
  /** Model type (`'nominal'` or `'ordinal'`). */
  modelType: 'nominal' | 'ordinal';
  /**
   * Fitted coefficients:
   * - `'nominal'`: `(p_eff) x (K - 1)` matrix (column `k` is log-odds of class `k` vs reference class `K - 1`).
   * - `'ordinal'`: `(K - 1 + p) x 1` column matrix (thresholds `alpha_1..alpha_{K-1}` followed by slopes `beta_1..beta_p`).
   */
  coefficients: number[][];
  /** Flattened parameter standard errors. */
  stderr: number[];
  /** Flattened Wald z-statistics. */
  tValues: number[];
  /** Flattened two-sided p-values. */
  pValues: number[];
  /** Asymptotic covariance matrix of flattened parameters. */
  covb: number[][];
  /** Residual deviance `-2 * logLikelihood`. */
  deviance: number;
  /** Maximized multinomial log-likelihood. */
  logLikelihood: number;
  /** Akaike Information Criterion. */
  aic: number;
  /** Bayesian Information Criterion. */
  bic: number;
  /** Optimizer iterations executed. */
  iterations: number;
  /** Predict class probabilities (`m x K`, rows sum to `1`). */
  predictProba: (Xnew: NativeMatrixInput<number[][]>) => number[][];
  /** Predict most likely class labels (length `m`). */
  predict: (Xnew: NativeMatrixInput<number[][]>) => (number | string)[];
}

/** Options for multivariate linear regression ({@link mvregress}). */
export interface MvRegressOptions {
  /** Estimation algorithm: `'cwls'` (MLE / iterative FGLS, default), `'ols'` (unbiased `1/(n-p)` covariance), or `'ecm'`. */
  algorithm?: 'cwls' | 'ols' | 'ecm';
  /** Maximum iterations for iterative FGLS / panel designs (default `100`). */
  maxIter?: number;
  /** Convergence tolerance on relative beta change (default `1e-8`). */
  tol?: number;
}

/** Result of multivariate linear regression ({@link mvregress}). */
export interface MvRegressResult {
  /** Estimated coefficient matrix (`p x d` for shared design) or vector (`p` for panel design). */
  beta: number[][] | number[];
  /** Estimated error covariance matrix `Sigma` (`d x d`). */
  sigma: number[][];
  /** Residual matrix `Y - Yhat` (`n x d`). */
  residuals: number[][];
  /** Asymptotic covariance matrix of `vec(beta)` (`(p*d) x (p*d)` or `p x p`). */
  covb: number[][];
  /** Maximized multivariate normal log-likelihood. */
  logLikelihood: number;
  /** Iterations performed. */
  iterations: number;
}

/** Result of {@link mvregresslike}. */
export interface MvRegressLikeResult {
  /** Negative log-likelihood `-ell(beta, sigma)`. */
  nlogl: number;
  /** Fisher-information covariance matrix of `beta`. */
  covb: number[][];
}

/** Supported IRLS weight functions for {@link robustfit}. */
export type RobustWeightFunction =
  'bisquare' | 'andrews' | 'cauchy' | 'fair' | 'huber' | 'logistic' | 'ols' | 'talwar' | 'welsch';

/** Options for {@link robustfit} when passed as an options object. */
export interface RobustFitOptions {
  /** Weight function name (default `'bisquare'`). */
  wfun?: RobustWeightFunction;
  /** Tuning constant (defaults to MATLAB's 95%-efficiency constant for `wfun`). */
  tune?: number;
  /** Include constant intercept (`'on'` default, or `'off'`). */
  const?: 'on' | 'off';
  /** Maximum IRLS iterations (default `50`). */
  maxIter?: number;
  /** Relative convergence tolerance (default `1e-8`). */
  tol?: number;
}

/** Detailed statistics returned by {@link robustfit}. */
export interface RobustFitStats {
  /** Ordinary least-squares residual scale. */
  ols_s: number;
  /** MAD-based robust scale estimate. */
  mad_s: number;
  /** Final robust variance scale estimate. */
  robust_s: number;
  /** Final scale used for covariance (`max(robust_s, weighted blend)`). */
  s: number;
  /** Final IRLS weights (length `n`). */
  w: number[];
  /** Leverage values `h_ii` (length `n`). */
  h: number[];
  /** Residuals `y - X * b` (length `n`). */
  resid: number[];
  /** Residual degrees of freedom `n - p`. */
  dfe: number;
  /** Robust coefficient covariance matrix (`p x p`). */
  covb: number[][];
  /** Coefficient standard errors (length `p`). */
  se: number[];
  /** Coefficient t-statistics (length `p`). */
  t: number[];
  /** Two-sided p-values (length `p`). */
  p: number[];
  /** Number of IRLS iterations performed. */
  iterations: number;
}

/** Result of {@link robustfit}. */
export interface RobustFitResult {
  /** Fitted robust coefficient vector (intercept first when `const !== 'off'`). */
  b: number[];
  /** Detailed robust regression diagnostics. */
  stats: RobustFitStats;
}

/** Options for {@link stepwisefit}. */
export interface StepwiseFitOptions {
  /** Initial boolean inclusion mask (length `p`, default all `false`). */
  inmodel?: readonly boolean[];
  /** Maximum p-value to add a predictor (default `0.05`). */
  penter?: number;
  /** Minimum p-value to remove a predictor (default `0.10`). */
  premove?: number;
  /** Boolean mask of predictors fixed in their initial state. */
  keep?: readonly boolean[];
  /** Maximum stepwise iterations (default `100`). */
  maxIter?: number;
}

/** History entry of {@link stepwisefit}. */
export interface StepwiseFitHistory {
  /** Coefficient estimates at each step (`steps x p`). */
  B: number[][];
  /** RMSE at each step. */
  rmse: number[];
  /** Residual degrees of freedom at each step. */
  df0: number[];
  /** Boolean inclusion masks at each step (`steps x p`). */
  in: boolean[][];
}

/** Result of MATLAB-compatible {@link stepwisefit}. */
export interface StepwiseFitResult {
  /** Coefficient estimates for all `p` predictors (in-model from joint fit, out-of-model from single addition). */
  b: number[];
  /** Standard errors for all `p` predictors. */
  se: number[];
  /** Partial t/F p-values for adding/removing each predictor. */
  pval: number[];
  /** Final boolean inclusion mask (length `p`). */
  inmodel: boolean[];
  /** Final model summary statistics. */
  stats: {
    intercept: number;
    rmse: number;
    df0: number;
    dfe: number;
    fStat: number;
    pValue: number;
    sse: number;
    sst: number;
    r2: number;
  };
  /** Index of next recommended predictor to toggle (0-based, or `-1` if converged). */
  nextstep: number;
  /** Step-by-step trace. */
  history: StepwiseFitHistory;
}

/** Options for {@link stepwiselm}. */
export interface StepwiseLmOptions {
  /** Upper candidate model specification for `x2fx` (default `'linear'`). */
  upper?: DesignModelSpec;
  /** Starting model: `'constant'` (default) or `'linear'`. */
  start?: 'constant' | 'linear';
  /** Selection criterion: `'sse'` (F-test p-value, default), `'aic'`, `'bic'`, `'rsquared'`, or `'adjrsquared'`. */
  criterion?: 'sse' | 'aic' | 'bic' | 'rsquared' | 'adjrsquared';
  /** Maximum p-value to enter (for `'sse'`, default `0.05`). */
  penter?: number;
  /** Minimum p-value to remove (for `'sse'`, default `0.10`). */
  premove?: number;
  /** Maximum steps (default `100`). */
  nsteps?: number;
}

/** Options for {@link stepwiseglm}. */
export interface StepwiseGlmOptions {
  /** Distribution family (default `'normal'`). */
  distribution?: GlmFamily;
  /** Alias for `distribution`. */
  family?: GlmFamily;
  /** Link function. */
  link?: GlmLink;
  /** Selection criterion: `'deviance'` (default), `'aic'`, or `'bic'`. */
  criterion?: 'deviance' | 'aic' | 'bic';
  /** Starting model: `'constant'` (default) or `'linear'`. */
  start?: 'constant' | 'linear';
  /** Maximum p-value to enter (for `'deviance'`, default `0.05`). */
  penter?: number;
  /** Minimum p-value to remove (for `'deviance'`, default `0.10`). */
  premove?: number;
  /** Maximum steps (default `100`). */
  nsteps?: number;
}

/** Censoring indicator for {@link fitlmcens} / {@link CensoredLinearModel}. */
export type CensorFlag = 0 | 1 | -1 | boolean;

/** Options for censored linear regression ({@link fitlmcens} / {@link CensoredLinearModel}). */
export interface FitLmCensOptions {
  /** Prepend intercept column (default `true`). */
  intercept?: boolean;
  /** Maximum BFGS iterations (default `300`). */
  maxIter?: number;
  /** Gradient tolerance (default `1e-9`). */
  tol?: number;
}

/** Fitted censored normal linear regression model ({@link fitlmcens} / {@link CensoredLinearModel}). */
export interface CensoredLinearModelObject {
  /** Discriminator tag. */
  kind: 'CensoredLinearModel';
  /** Fitted regression coefficients (intercept first if `intercept` is true). */
  coefficients: number[];
  /** Fitted residual standard deviation `sigma`. */
  sigma: number;
  /** Standard errors of `coefficients`. */
  stderr: number[];
  /** Wald z-statistics for `coefficients`. */
  tValues: number[];
  /** Two-sided p-values for `coefficients`. */
  pValues: number[];
  /** Asymptotic covariance matrix of `coefficients`. */
  covb: number[][];
  /** Maximized censored normal log-likelihood. */
  logLikelihood: number;
  /** Akaike Information Criterion. */
  aic: number;
  /** Bayesian Information Criterion. */
  bic: number;
  /** Residual degrees of freedom `n - p`. */
  dfResidual: number;
  /** Latent mean predictions `X * beta`. */
  fittedValues: number[];
  /** Latent residuals `y - X * beta`. */
  residuals: number[];
  /** Count of censored observations. */
  numCensored: number;
  /** Whether an intercept was prepended. */
  intercept: boolean;
  /** Predict latent response `Xnew * beta`. */
  predict: (Xnew: NativeMatrixInput<number[][]>) => number[];
  /** Compute `100*(1 - alpha)%` confidence intervals for coefficients. */
  coefCI: (alpha?: number) => [number, number][];
}

/** Options for quantile linear regression ({@link fitrqlinear}). */
export interface FitRqLinearOptions {
  /** Target quantile `tau` in `(0, 1)` (default `0.5`, median regression). */
  quantile?: number;
  /** Alias for `quantile`. */
  tau?: number;
  /** Prepend intercept column (default `true`). */
  intercept?: boolean;
  /** Optional regularization penalty `lambda >= 0` (default `0`). */
  lambda?: number;
  /** Penalty type when `lambda > 0`: `'lasso'` (default) or `'ridge'`. */
  regularization?: 'lasso' | 'ridge';
  /** Convergence tolerance (default `1e-10`). */
  tol?: number;
  /** Maximum iterations (default `200`). */
  maxIter?: number;
}

/** Fitted quantile linear regression model ({@link fitrqlinear}). */
export interface RqLinearResult {
  /** Fitted predictor coefficients (excluding intercept when `intercept` is true; full vector otherwise). */
  coefficients: number[];
  /** Fitted intercept (`0` when `intercept: false`). */
  intercept: number;
  /** Full coefficient vector (`[intercept, ...coefficients]` if `intercept: true`). */
  beta: number[];
  /** Target quantile `tau`. */
  quantile: number;
  /** Fitted training quantile predictions. */
  fittedValues: number[];
  /** Training residuals `y - fittedValues`. */
  residuals: number[];
  /** Mean pinball (check) loss `(1 / n) * sum rho_tau(r_i)`. */
  loss: number;
  /** Number of solver iterations. */
  iterations: number;
  /** Predict conditional quantile at new rows. */
  predict: (Xnew: NativeMatrixInput<number[][]>) => number[];
}

// =============================================================================
// 1. LinearModel
// =============================================================================

function buildLinearModel(
  XInput: NativeMatrixInput<number[][]>,
  yInput: ScientificVector,
  options: LinearModelOptions = {}
): LinearModelObject {
  const X = smRequireMatrix('LinearModel', XInput);
  const y = smRequireVector('LinearModel', yInput);
  const n = X.length;
  const pRaw = X[0].length;
  if (y.length !== n) {
    throw new RangeError(`LinearModel: y length (${y.length}) must match X rows (${n})`);
  }
  const useIntercept = options.intercept !== false;
  const res = ols(X, y, { intercept: useIntercept });

  const design: number[][] = useIntercept ? X.map((row) => [1, ...row]) : X.map((row) => [...row]);
  const p = design[0].length;
  const dfResidual = n - p;
  const dfModel = useIntercept ? Math.max(1, p - 1) : p;
  const fittedValues = smMatVec(design, res.coefficients);
  const sse = smDot(res.residuals, res.residuals);
  const yBar = smMean(y);
  let sst = 0;
  for (let i = 0; i < n; i++) sst += (y[i] - yBar) ** 2;
  const mse = sse / dfResidual;
  const rmse = Math.sqrt(mse);

  const XtX = smMatMul(smTranspose(design), design);
  const invXtX = smInvertMatrix(XtX, 'LinearModel');
  const covb = invXtX.map((row) => row.map((v) => v * mse));

  const fPValue =
    Number.isFinite(res.fStat) && res.fStat >= 0
      ? fSF(res.fStat, dfModel, dfResidual)
      : res.fStat === Infinity
        ? 0
        : NaN;

  const sigma2Mle = Math.max(sse / n, 1e-300);
  const logLikelihood = -0.5 * (n * Math.log(2 * Math.PI * sigma2Mle) + n);
  const kParams = p + 1;
  const aic = -2 * logLikelihood + 2 * kParams;
  const bic = -2 * logLikelihood + kParams * Math.log(n);

  const varNames =
    options.varNames && options.varNames.length === p
      ? [...options.varNames]
      : useIntercept
        ? ['(Intercept)', ...Array.from({ length: pRaw }, (_, j) => `x${j + 1}`)]
        : Array.from({ length: pRaw }, (_, j) => `x${j + 1}`);

  const model: LinearModelObject = {
    kind: 'LinearModel',
    coefficients: res.coefficients,
    stderr: res.stderr,
    tValues: res.tValues,
    pValues: res.pValues,
    covb,
    r2: res.r2,
    adjR2: res.adjR2,
    fStat: res.fStat,
    fPValue,
    sse,
    sst,
    mse,
    rmse,
    dfResidual,
    dfModel,
    numObservations: n,
    logLikelihood,
    aic,
    bic,
    fittedValues,
    residuals: res.residuals,
    intercept: useIntercept,
    varNames,
    predict(XnewInput) {
      const Xnew = smRequireMatrix('LinearModel.predict', XnewInput);
      const Dnew = useIntercept ? Xnew.map((row) => [1, ...row]) : Xnew.map((row) => [...row]);
      if (Dnew[0].length !== p) {
        throw new RangeError(
          `LinearModel.predict: expected ${pRaw} predictors, got ${Xnew[0].length}`
        );
      }
      return smMatVec(Dnew, res.coefficients);
    },
    coefCI: (alpha = 0.05) => coefCI(model, alpha),
    coefTest: (H, c) => coefTest(model, H, c),
    anova: () => {
      const ssr = Math.max(0, sst - sse);
      const msModel = ssr / dfModel;
      return [
        { source: 'Model', df: dfModel, ss: ssr, ms: msModel, fStat: res.fStat, pValue: fPValue },
        { source: 'Residual', df: dfResidual, ss: sse, ms: mse },
        { source: 'Total', df: n - 1, ss: sst, ms: sst / Math.max(1, n - 1) },
      ];
    },
  };
  return model;
}

/**
 * Ordinary least-squares regression model constructor (`LinearModel(X, y, opts?)` or
 * `LinearModel.fit(X, y, opts?)`).
 *
 * Returns a plain object with inference fields (`coefficients`, `stderr`, `tValues`,
 * `pValues`, `covb`, `r2`, `adjR2`, `fStat`, `aic`, `bic`) and post-estimation methods
 * (`predict`, `coefCI`, `coefTest`, `anova`).
 *
 * @param XInput - Predictor matrix (`n x p`)
 * @param yInput - Response vector (`n`)
 * @param options - Optional {@link LinearModelOptions}
 * @returns {@link LinearModelObject}
 *
 * @example
 * const mdl = LinearModel.fit([[1], [2], [3], [4]], [3, 5, 7, 9]);
 * mdl.predict([[5]]) // [11]
 */
function LinearModelCallable(
  XInput: NativeMatrixInput<number[][]>,
  yInput: ScientificVector,
  options?: LinearModelOptions
): LinearModelObject {
  return buildLinearModel(XInput, yInput, options);
}
Object.defineProperty(LinearModelCallable, 'prototype', {
  value: LinearModelClass.prototype,
  writable: false,
});

export const LinearModel: ((
  XInput: NativeMatrixInput<number[][]>,
  yInput: ScientificVector,
  options?: LinearModelOptions
) => LinearModelObject) & {
  fit: (
    XInput: NativeMatrixInput<number[][]>,
    yInput: ScientificVector,
    options?: LinearModelOptions
  ) => LinearModelObject;
} = Object.assign(LinearModelCallable, { fit: buildLinearModel });

/** Fitted linear model instance returned by {@link fitlm} or {@link LinearModel}. */
export type LinearModel = LinearModelClass | LinearModelObject;

// =============================================================================
// 2. fitglm & GeneralizedLinearModel
// =============================================================================

/**
 * Fit a generalized linear model and return a {@link GeneralizedLinearModelObject},
 * matching MATLAB `fitglm(X, y, ...)`.
 *
 * @param XInput - Predictor matrix (`n x p`)
 * @param yInput - Response vector (`n`)
 * @param options - Optional {@link FitGlmOptions} (default `distribution: 'normal'`)
 * @returns {@link GeneralizedLinearModelObject}
 *
 * @example
 * const mdl = fitglm([[1], [2], [3], [4], [5], [6]], [0, 0, 1, 0, 1, 1], { distribution: 'binomial' });
 * mdl.devianceTest()
 */
export function fitglm(
  XInput: NativeMatrixInput<number[][]>,
  yInput: ScientificVector,
  options: FitGlmOptions = {}
): GeneralizedLinearModelObject {
  const family: GlmFamily = options.distribution ?? options.family ?? 'normal';
  const glmOpts: GlmOptions = {
    family,
    link: options.link,
    intercept: options.intercept,
    weights: options.weights,
    offset: options.offset,
    trials: options.trials,
    estimateDispersion: options.estimateDispersion,
    tol: options.tol,
    maxIter: options.maxIter,
  };
  const fit = glm(XInput, yInput, glmOpts);
  const n = fit.fittedValues.length;
  const p = fit.coefficients.length;
  const dfModel = fit.intercept ? Math.max(1, p - 1) : p;
  const varNames =
    options.varNames && options.varNames.length === p
      ? [...options.varNames]
      : fit.intercept
        ? ['(Intercept)', ...Array.from({ length: p - 1 }, (_, j) => `x${j + 1}`)]
        : Array.from({ length: p }, (_, j) => `x${j + 1}`);

  const model: GeneralizedLinearModelObject = {
    ...fit,
    kind: 'GeneralizedLinearModel',
    numObservations: n,
    dfModel,
    varNames,
    coefCI: (alpha = 0.05) => coefCI(model, alpha),
    coefTest: (H, c) => coefTest(model, H, c),
    devianceTest: (nullModel) => devianceTest(model, nullModel),
    anova: () => {
      const dt = devianceTest(model);
      return [
        {
          source: 'Model',
          df: dt.df,
          ss: dt.devianceDiff,
          ms: dt.devianceDiff / Math.max(1, dt.df),
          fStat: dt.statistic,
          pValue: dt.pValue,
        },
        {
          source: 'Residual',
          df: model.dfResidual,
          ss: model.deviance,
          ms: model.deviance / Math.max(1, model.dfResidual),
        },
        {
          source: 'Total',
          df: n - 1,
          ss: model.nullDeviance,
          ms: model.nullDeviance / Math.max(1, n - 1),
        },
      ];
    },
  };
  return model;
}

/**
 * Generalized linear model constructor (`GeneralizedLinearModel(X, y, opts?)` or
 * `GeneralizedLinearModel.fit(X, y, opts?)`), delegating to {@link fitglm}.
 */
export const GeneralizedLinearModel: typeof fitglm & { fit: typeof fitglm } = Object.assign(
  (
    XInput: NativeMatrixInput<number[][]>,
    yInput: ScientificVector,
    options?: FitGlmOptions
  ): GeneralizedLinearModelObject => fitglm(XInput, yInput, options),
  { fit: fitglm }
);

// =============================================================================
// 3. fitmnr & MultinomialRegression (Nominal softmax + Ordinal cumulative logit)
// =============================================================================

function softmaxRow(logits: readonly number[]): number[] {
  let maxVal = 0; // reference class has logit 0
  for (let k = 0; k < logits.length; k++) {
    if (logits[k] > maxVal) maxVal = logits[k];
  }
  const exps = logits.map((v) => Math.exp(v - maxVal));
  const refExp = Math.exp(-maxVal);
  let sum = refExp;
  for (let k = 0; k < exps.length; k++) sum += exps[k];
  return [...exps.map((e) => e / sum), refExp / sum];
}

function logisticSigmoid(z: number): number {
  if (z >= 0) return 1 / (1 + Math.exp(-z));
  const e = Math.exp(z);
  return e / (1 + e);
}

function numericHessian(f: (x: number[]) => number, x: readonly number[]): number[][] {
  const m = x.length;
  const H: number[][] = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const h = x.map((v) => Math.max(1, Math.abs(v)) * 1e-5);
  const f0 = f([...x]);
  const pt = [...x];

  for (let i = 0; i < m; i++) {
    pt[i] = x[i] + h[i];
    const fp = f(pt);
    pt[i] = x[i] - h[i];
    const fm = f(pt);
    pt[i] = x[i];
    H[i][i] = (fp - 2 * f0 + fm) / (h[i] * h[i]);

    for (let j = i + 1; j < m; j++) {
      pt[i] = x[i] + h[i];
      pt[j] = x[j] + h[j];
      const fpp = f(pt);
      pt[j] = x[j] - h[j];
      const fpm = f(pt);
      pt[i] = x[i] - h[i];
      const fmm = f(pt);
      pt[j] = x[j] + h[j];
      const fmp = f(pt);
      pt[i] = x[i];
      pt[j] = x[j];
      const val = (fpp - fpm - fmp + fmm) / (4 * h[i] * h[j]);
      H[i][j] = val;
      H[j][i] = val;
    }
  }
  return H;
}

/**
 * Fit a multinomial logistic regression model (`fitmnr`), supporting both `'nominal'`
 * (reference-class softmax logit, default) and `'ordinal'` (proportional-odds
 * cumulative logit) responses.
 *
 * @param XInput - Predictor matrix (`n x p`)
 * @param yInput - Class labels (`n`, numbers or strings, with at least 2 distinct classes)
 * @param options - Optional {@link FitMnrOptions}
 * @returns {@link MultinomialRegressionObject}
 *
 * @example
 * const m = fitmnr([[-2], [-1], [0], [0.2], [2], [3]], [0, 0, 1, 1, 2, 2]);
 * m.predict([[-2], [0], [3]]) // [0, 1, 2]
 */
export function fitmnr(
  XInput: NativeMatrixInput<number[][]>,
  yInput: readonly (number | string)[],
  options: FitMnrOptions = {}
): MultinomialRegressionObject {
  const X = smRequireMatrix('fitmnr', XInput);
  if (!Array.isArray(yInput) || yInput.length === 0) {
    throw new TypeError('fitmnr: y must be a non-empty array of class labels');
  }
  const n = X.length;
  const pRaw = X[0].length;
  if (yInput.length !== n) {
    throw new RangeError(`fitmnr: y length (${yInput.length}) must match X rows (${n})`);
  }
  for (let i = 0; i < n; i++) {
    const v = yInput[i];
    if (typeof v === 'number' && !Number.isFinite(v)) {
      throw new RangeError(`fitmnr: y contains non-finite label at index ${i}`);
    }
  }

  const allNumeric = yInput.every((v) => typeof v === 'number');
  const classes: (number | string)[] = [...new Set(yInput)].sort((a, b) =>
    allNumeric ? Number(a) - Number(b) : String(a).localeCompare(String(b))
  );
  const K = classes.length;
  if (K < 2) {
    throw new RangeError('fitmnr: response must contain at least 2 distinct classes');
  }
  const classToIdx = new Map<number | string, number>();
  classes.forEach((c, idx) => classToIdx.set(c, idx));
  const yIdx = yInput.map((c) => classToIdx.get(c) ?? 0);

  const modelType = options.modelType ?? 'nominal';
  if (modelType !== 'nominal' && modelType !== 'ordinal') {
    throw new TypeError(`fitmnr: modelType must be 'nominal' or 'ordinal'`);
  }
  const useIntercept = options.intercept !== false;
  const ridgePen = options.ridge ?? 0;
  if (!Number.isFinite(ridgePen) || ridgePen < 0) {
    throw new RangeError('fitmnr: ridge must be non-negative');
  }
  const tol = options.tol ?? 1e-9;
  const maxIter = options.maxIter ?? 300;

  if (modelType === 'nominal') {
    const D = useIntercept ? X.map((row) => [1, ...row]) : X.map((row) => [...row]);
    const p = D[0].length;
    const km1 = K - 1;
    const nParams = p * km1;

    const negLogLik = (theta: number[]): number => {
      let nll = 0;
      for (let i = 0; i < n; i++) {
        const logits = new Array<number>(km1);
        for (let k = 0; k < km1; k++) {
          let s = 0;
          const off = k * p;
          for (let j = 0; j < p; j++) s += D[i][j] * theta[off + j];
          logits[k] = s;
        }
        const probs = softmaxRow(logits);
        nll -= Math.log(Math.max(probs[yIdx[i]], 1e-300));
      }
      if (ridgePen > 0) {
        const startJ = useIntercept ? 1 : 0;
        for (let k = 0; k < km1; k++) {
          for (let j = startJ; j < p; j++) {
            const v = theta[k * p + j];
            nll += 0.5 * ridgePen * v * v;
          }
        }
      }
      return nll;
    };

    const grad = (theta: number[]): number[] => {
      const g = new Array<number>(nParams).fill(0);
      for (let i = 0; i < n; i++) {
        const logits = new Array<number>(km1);
        for (let k = 0; k < km1; k++) {
          let s = 0;
          const off = k * p;
          for (let j = 0; j < p; j++) s += D[i][j] * theta[off + j];
          logits[k] = s;
        }
        const probs = softmaxRow(logits);
        const yi = yIdx[i];
        for (let k = 0; k < km1; k++) {
          const diff = probs[k] - (yi === k ? 1 : 0);
          const off = k * p;
          for (let j = 0; j < p; j++) g[off + j] += diff * D[i][j];
        }
      }
      if (ridgePen > 0) {
        const startJ = useIntercept ? 1 : 0;
        for (let k = 0; k < km1; k++) {
          for (let j = startJ; j < p; j++) g[k * p + j] += ridgePen * theta[k * p + j];
        }
      }
      return g;
    };

    const opt = smBfgs(negLogLik, new Array<number>(nParams).fill(0), {
      grad,
      tol,
      maxIter,
    });
    const theta = opt.x;
    const coefficients: number[][] = Array.from({ length: p }, (_, j) =>
      Array.from({ length: km1 }, (_, k) => theta[k * p + j])
    );

    // Exact Fisher information matrix
    const info: number[][] = Array.from({ length: nParams }, () =>
      new Array<number>(nParams).fill(0)
    );
    let logLik = 0;
    for (let i = 0; i < n; i++) {
      const logits = new Array<number>(km1);
      for (let k = 0; k < km1; k++) {
        let s = 0;
        const off = k * p;
        for (let j = 0; j < p; j++) s += D[i][j] * theta[off + j];
        logits[k] = s;
      }
      const probs = softmaxRow(logits);
      logLik += Math.log(Math.max(probs[yIdx[i]], 1e-300));
      for (let k1 = 0; k1 < km1; k1++) {
        for (let k2 = k1; k2 < km1; k2++) {
          const w = probs[k1] * ((k1 === k2 ? 1 : 0) - probs[k2]);
          const o1 = k1 * p;
          const o2 = k2 * p;
          for (let j1 = 0; j1 < p; j1++) {
            for (let j2 = 0; j2 < p; j2++) {
              const inc = w * D[i][j1] * D[i][j2];
              info[o1 + j1][o2 + j2] += inc;
              if (k1 !== k2) info[o2 + j2][o1 + j1] += inc;
            }
          }
        }
      }
    }
    for (let a = 0; a < nParams; a++) info[a][a] += Math.max(ridgePen, 1e-10);
    const covb = smInvertMatrix(info, 'fitmnr');
    const stderr = covb.map((row, j) => Math.sqrt(Math.max(0, row[j])));
    const tValues = theta.map((v, j) => (stderr[j] > 0 ? v / stderr[j] : NaN));
    const pValues = tValues.map((z) =>
      Number.isFinite(z) ? erfcScalar(Math.abs(z) / Math.SQRT2) : NaN
    );

    const predictProba = (XnewInput: NativeMatrixInput<number[][]>): number[][] => {
      const Xnew = smRequireMatrix('MultinomialRegression.predictProba', XnewInput);
      const Dnew = useIntercept ? Xnew.map((row) => [1, ...row]) : Xnew.map((row) => [...row]);
      if (Dnew[0].length !== p) {
        throw new RangeError(
          `MultinomialRegression.predictProba: expected ${pRaw} predictors, got ${Xnew[0].length}`
        );
      }
      return Dnew.map((row) => {
        const logits = Array.from({ length: km1 }, (_, k) => {
          let s = 0;
          for (let j = 0; j < p; j++) s += row[j] * coefficients[j][k];
          return s;
        });
        return softmaxRow(logits);
      });
    };

    const predict = (XnewInput: NativeMatrixInput<number[][]>): (number | string)[] =>
      predictProba(XnewInput).map((probs) => {
        let best = 0;
        for (let k = 1; k < K; k++) {
          if (probs[k] > probs[best]) best = k;
        }
        return classes[best];
      });

    return {
      kind: 'MultinomialRegression',
      classes,
      modelType: 'nominal',
      coefficients,
      stderr,
      tValues,
      pValues,
      covb,
      deviance: -2 * logLik,
      logLikelihood: logLik,
      aic: -2 * logLik + 2 * nParams,
      bic: -2 * logLik + nParams * Math.log(n),
      iterations: opt.iterations,
      predictProba,
      predict,
    };
  }

  // Ordinal proportional-odds cumulative logit:
  // P(Y <= k | x) = sigmoid(alpha_k + x^T beta), alpha_0 < alpha_1 < ... < alpha_{K-2}
  // Parameterized unconstrained via alpha_0 = u_0, alpha_k = alpha_{k-1} + exp(u_k)
  const km1 = K - 1;
  const nParams = km1 + pRaw;
  const unpackOrdinal = (u: readonly number[]): { alphas: number[]; beta: number[] } => {
    const alphas = new Array<number>(km1);
    alphas[0] = u[0];
    for (let k = 1; k < km1; k++) alphas[k] = alphas[k - 1] + Math.exp(Math.min(u[k], 20));
    const beta = u.slice(km1);
    return { alphas, beta };
  };

  const ordinalProbs = (
    xRow: readonly number[],
    alphas: readonly number[],
    beta: readonly number[]
  ): number[] => {
    const xb = smDot(xRow, beta);
    const cdf = alphas.map((a) => logisticSigmoid(a + xb));
    const probs = new Array<number>(K);
    probs[0] = cdf[0];
    for (let k = 1; k < km1; k++) probs[k] = cdf[k] - cdf[k - 1];
    probs[km1] = 1 - cdf[km1 - 1];
    return probs;
  };

  const negLogLikOrd = (u: number[]): number => {
    const { alphas, beta } = unpackOrdinal(u);
    let nll = 0;
    for (let i = 0; i < n; i++) {
      const probs = ordinalProbs(X[i], alphas, beta);
      const pr = probs[yIdx[i]];
      if (!(pr > 1e-15)) return 1e30;
      nll -= Math.log(pr);
    }
    if (ridgePen > 0) {
      for (let j = 0; j < pRaw; j++) nll += 0.5 * ridgePen * beta[j] * beta[j];
    }
    return nll;
  };

  const initU = new Array<number>(nParams).fill(0);
  // Empirical cumulative log-odds initialization
  const counts = new Array<number>(K).fill(0);
  for (const idx of yIdx) counts[idx]++;
  let cum = 0;
  let prevAlpha = 0;
  for (let k = 0; k < km1; k++) {
    cum += counts[k];
    const pCum = Math.min(1 - 1e-4, Math.max(1e-4, cum / n));
    const ak = Math.log(pCum / (1 - pCum));
    if (k === 0) {
      initU[0] = ak;
    } else {
      initU[k] = Math.log(Math.max(ak - prevAlpha, 1e-3));
    }
    prevAlpha = ak;
  }

  const opt = smBfgs(negLogLikOrd, initU, { tol, maxIter });
  const { alphas, beta } = unpackOrdinal(opt.x);
  const flatParams = [...alphas, ...beta];
  const coefficients = flatParams.map((v) => [v]);

  let logLik = 0;
  for (let i = 0; i < n; i++) {
    const probs = ordinalProbs(X[i], alphas, beta);
    logLik += Math.log(Math.max(probs[yIdx[i]], 1e-300));
  }

  // Numerical Hessian in (alphas, beta) space for asymptotic covariance
  const nllDirect = (th: number[]): number => {
    const al = th.slice(0, km1);
    const be = th.slice(km1);
    let acc = 0;
    for (let i = 0; i < n; i++) {
      const probs = ordinalProbs(X[i], al, be);
      acc -= Math.log(Math.max(probs[yIdx[i]], 1e-300));
    }
    return acc;
  };
  const H = numericHessian(nllDirect, flatParams);
  for (let i = 0; i < nParams; i++) H[i][i] += Math.max(ridgePen, 1e-8);
  const covb = smInvertMatrix(H, 'fitmnr');
  const stderr = covb.map((row, j) => Math.sqrt(Math.max(0, row[j])));
  const tValues = flatParams.map((v, j) => (stderr[j] > 0 ? v / stderr[j] : NaN));
  const pValues = tValues.map((z) =>
    Number.isFinite(z) ? erfcScalar(Math.abs(z) / Math.SQRT2) : NaN
  );

  const predictProba = (XnewInput: NativeMatrixInput<number[][]>): number[][] => {
    const Xnew = smRequireMatrix('MultinomialRegression.predictProba', XnewInput);
    if (Xnew[0].length !== pRaw) {
      throw new RangeError(
        `MultinomialRegression.predictProba: expected ${pRaw} predictors, got ${Xnew[0].length}`
      );
    }
    return Xnew.map((row) => ordinalProbs(row, alphas, beta));
  };

  const predict = (XnewInput: NativeMatrixInput<number[][]>): (number | string)[] =>
    predictProba(XnewInput).map((probs) => {
      let best = 0;
      for (let k = 1; k < K; k++) {
        if (probs[k] > probs[best]) best = k;
      }
      return classes[best];
    });

  return {
    kind: 'MultinomialRegression',
    classes,
    modelType: 'ordinal',
    coefficients,
    stderr,
    tValues,
    pValues,
    covb,
    deviance: -2 * logLik,
    logLikelihood: logLik,
    aic: -2 * logLik + 2 * nParams,
    bic: -2 * logLik + nParams * Math.log(n),
    iterations: opt.iterations,
    predictProba,
    predict,
  };
}

/**
 * Multinomial regression model constructor (`MultinomialRegression(X, y, opts?)` or
 * `MultinomialRegression.fit(X, y, opts?)`), delegating to {@link fitmnr}.
 */
export const MultinomialRegression: typeof fitmnr & { fit: typeof fitmnr } = Object.assign(
  (
    XInput: NativeMatrixInput<number[][]>,
    yInput: readonly (number | string)[],
    options?: FitMnrOptions
  ): MultinomialRegressionObject => fitmnr(XInput, yInput, options),
  { fit: fitmnr }
);

// =============================================================================
// 4. mvregress & mvregresslike
// =============================================================================

function isPanelDesign(X: unknown): X is readonly (readonly (readonly number[])[])[] {
  return (
    Array.isArray(X) &&
    X.length > 0 &&
    Array.isArray(X[0]) &&
    X[0].length > 0 &&
    Array.isArray(X[0][0])
  );
}

/**
 * Evaluate negative log-likelihood and Fisher covariance for a multivariate linear
 * regression model, matching MATLAB `[nlogl, covb] = mvregresslike(X, Y, beta, sigma)`.
 *
 * @param XInput - Shared design matrix (`n x p`) or panel array of `n` matrices (`d x p`)
 * @param YInput - Multivariate response matrix (`n x d`)
 * @param betaInput - Coefficient matrix (`p x d` for shared design) or vector (`p` for panel design)
 * @param sigmaInput - Error covariance matrix `Sigma` (`d x d`, SPD)
 * @returns {@link MvRegressLikeResult} (`{ nlogl, covb }`)
 */
export function mvregresslike(
  XInput: NativeMatrixInput<number[][]> | readonly (readonly (readonly number[])[])[],
  YInput: NativeMatrixInput<number[][]>,
  betaInput: readonly (readonly number[])[] | readonly number[],
  sigmaInput: NativeMatrixInput<number[][]>
): MvRegressLikeResult {
  const Y = smRequireMatrix('mvregresslike', YInput);
  const n = Y.length;
  const d = Y[0].length;
  const sigma = smRequireMatrix('mvregresslike', sigmaInput);
  if (sigma.length !== d || sigma[0].length !== d) {
    throw new RangeError(`mvregresslike: sigma must be ${d} x ${d}`);
  }

  const sigmaInv = smInvertMatrix(sigma, 'mvregresslike');
  // Log determinant via Cholesky of symmetric sigma
  let logDet = 0;
  try {
    // Direct Cholesky for logdet
    const L = Array.from({ length: d }, () => new Array<number>(d).fill(0));
    for (let i = 0; i < d; i++) {
      for (let j = 0; j <= i; j++) {
        let s = sigma[i][j];
        for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
        if (i === j) {
          if (!(s > 0)) throw new RangeError('mvregresslike: sigma must be positive definite');
          L[i][i] = Math.sqrt(s);
        } else {
          L[i][j] = s / L[j][j];
        }
      }
      logDet += 2 * Math.log(L[i][i]);
    }
  } catch (err) {
    throw new RangeError(
      err instanceof Error ? err.message : 'mvregresslike: sigma must be positive definite'
    );
  }

  if (isPanelDesign(XInput)) {
    const panels = XInput.map((m) => smRequireMatrix('mvregresslike', m));
    if (panels.length !== n) {
      throw new RangeError(
        `mvregresslike: panel count (${panels.length}) must match Y rows (${n})`
      );
    }
    const beta = smRequireVector('mvregresslike', betaInput);
    const p = beta.length;
    let quad = 0;
    const info: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
    for (let i = 0; i < n; i++) {
      const Xi = panels[i];
      if (Xi.length !== d || Xi[0].length !== p) {
        throw new RangeError(`mvregresslike: panel ${i} must be ${d} x ${p}`);
      }
      const pred = smMatVec(Xi, beta);
      const r = Y[i].map((v, c) => v - pred[c]);
      quad += smDot(r, smMatVec(sigmaInv, r));
      const XitSinvXi = smMatMul(smMatMul(smTranspose(Xi), sigmaInv), Xi);
      for (let a = 0; a < p; a++) {
        for (let b = 0; b < p; b++) info[a][b] += XitSinvXi[a][b];
      }
    }
    const nlogl = 0.5 * (n * d * Math.log(2 * Math.PI) + n * logDet + quad);
    const covb = smInvertMatrix(info, 'mvregresslike');
    return { nlogl, covb };
  }

  const X = smRequireMatrix('mvregresslike', XInput);
  if (X.length !== n) {
    throw new RangeError(`mvregresslike: X rows (${X.length}) must match Y rows (${n})`);
  }
  const p = X[0].length;
  const B = smRequireMatrix('mvregresslike', betaInput);
  if (B.length !== p || B[0].length !== d) {
    throw new RangeError(`mvregresslike: beta must be ${p} x ${d}`);
  }
  const Yhat = smMatMul(X, B);
  let quad = 0;
  for (let i = 0; i < n; i++) {
    const r = Y[i].map((v, c) => v - Yhat[i][c]);
    quad += smDot(r, smMatVec(sigmaInv, r));
  }
  const nlogl = 0.5 * (n * d * Math.log(2 * Math.PI) + n * logDet + quad);

  // Kronecker product Sigma (x) (X^T X)^{-1}
  const invXtX = smInvertMatrix(smMatMul(smTranspose(X), X), 'mvregresslike');
  const pd = p * d;
  const covb: number[][] = Array.from({ length: pd }, (_, row) => {
    const c1 = Math.floor(row / p);
    const j1 = row % p;
    return Array.from({ length: pd }, (_, col) => {
      const c2 = Math.floor(col / p);
      const j2 = col % p;
      return sigma[c1][c2] * invXtX[j1][j2];
    });
  });

  return { nlogl, covb };
}

/**
 * Multivariate linear regression (`Y = X * B + E`, `E_i ~ N(0, Sigma)`), matching
 * MATLAB `[beta, Sigma, E, CovB, logL] = mvregress(X, Y, ...)`.
 *
 * Supports both a shared design matrix `X` (`n x p`) and panel design arrays
 * (`n` matrices of shape `d x p`, solved via iterative FGLS / CWLS).
 *
 * @param XInput - Shared design matrix (`n x p`) or panel array of `n` matrices (`d x p`)
 * @param YInput - Multivariate response matrix (`n x d`)
 * @param options - Optional {@link MvRegressOptions}
 * @returns {@link MvRegressResult}
 *
 * @example
 * const res = mvregress([[1, 1], [1, 2], [1, 3], [1, 4]], [[2, 5], [4, 7], [6, 9], [8, 11]]);
 * res.beta // [[0, 3], [2, 2]]
 */
export function mvregress(
  XInput: NativeMatrixInput<number[][]> | readonly (readonly (readonly number[])[])[],
  YInput: NativeMatrixInput<number[][]>,
  options: MvRegressOptions = {}
): MvRegressResult {
  const Y = smRequireMatrix('mvregress', YInput);
  const n = Y.length;
  const d = Y[0].length;
  const alg = options.algorithm ?? 'cwls';
  if (alg !== 'cwls' && alg !== 'ols' && alg !== 'ecm') {
    throw new TypeError(`mvregress: unknown algorithm ${JSON.stringify(alg)}`);
  }

  if (isPanelDesign(XInput)) {
    const panels = XInput.map((m) => smRequireMatrix('mvregress', m));
    if (panels.length !== n) {
      throw new RangeError(`mvregress: panel count (${panels.length}) must match Y rows (${n})`);
    }
    const p = panels[0][0].length;
    for (let i = 0; i < n; i++) {
      if (panels[i].length !== d || panels[i][0].length !== p) {
        throw new RangeError(`mvregress: panel ${i} must be ${d} x ${p}`);
      }
    }

    let sigma: number[][] = Array.from({ length: d }, (_, a) =>
      Array.from({ length: d }, (_, b) => (a === b ? 1 : 0))
    );
    let beta = new Array<number>(p).fill(0);
    const maxIter = options.maxIter ?? 100;
    const tol = options.tol ?? 1e-8;
    let iterations = 0;

    for (let iter = 0; iter < maxIter; iter++) {
      iterations = iter + 1;
      const sigmaInv = smInvertMatrix(sigma, 'mvregress');
      const A: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
      const rhs = new Array<number>(p).fill(0);
      for (let i = 0; i < n; i++) {
        const XiT = smTranspose(panels[i]);
        const XiTSinv = smMatMul(XiT, sigmaInv);
        const Ai = smMatMul(XiTSinv, panels[i]);
        const ri = smMatVec(XiTSinv, Y[i]);
        for (let a = 0; a < p; a++) {
          rhs[a] += ri[a];
          for (let b = 0; b < p; b++) A[a][b] += Ai[a][b];
        }
      }
      const nextBeta = smSolveLinear(A, rhs, 'mvregress');
      const denom = alg === 'ols' ? Math.max(1, n - p) : n;
      const nextSigma: number[][] = Array.from({ length: d }, () => new Array<number>(d).fill(0));
      for (let i = 0; i < n; i++) {
        const pred = smMatVec(panels[i], nextBeta);
        const r = Y[i].map((v, c) => v - pred[c]);
        for (let a = 0; a < d; a++) {
          for (let b = 0; b < d; b++) nextSigma[a][b] += r[a] * r[b];
        }
      }
      for (let a = 0; a < d; a++) {
        for (let b = 0; b < d; b++) nextSigma[a][b] /= denom;
        nextSigma[a][a] = Math.max(nextSigma[a][a], 1e-12);
      }

      let maxDiff = 0;
      for (let j = 0; j < p; j++) {
        maxDiff = Math.max(
          maxDiff,
          Math.abs(nextBeta[j] - beta[j]) / Math.max(1, Math.abs(beta[j]))
        );
      }
      beta = nextBeta;
      sigma = nextSigma;
      if (alg === 'ols' || maxDiff < tol) break;
    }

    const residuals = panels.map((Xi, i) => {
      const pred = smMatVec(Xi, beta);
      return Y[i].map((v, c) => v - pred[c]);
    });
    const like = mvregresslike(panels, Y, beta, sigma);
    return {
      beta,
      sigma,
      residuals,
      covb: like.covb,
      logLikelihood: -like.nlogl,
      iterations,
    };
  }

  // Shared design matrix X (n x p)
  const X = smRequireMatrix('mvregress', XInput);
  if (X.length !== n) {
    throw new RangeError(`mvregress: X rows (${X.length}) must match Y rows (${n})`);
  }
  const p = X[0].length;
  if (n <= p) {
    throw new RangeError(`mvregress: need more observations (${n}) than predictors (${p})`);
  }
  const Xt = smTranspose(X);
  const XtXinv = smInvertMatrix(smMatMul(Xt, X), 'mvregress');
  const beta = smMatMul(XtXinv, smMatMul(Xt, Y));
  const Yhat = smMatMul(X, beta);
  const residuals = Y.map((row, i) => row.map((v, c) => v - Yhat[i][c]));

  const denom = alg === 'ols' ? n - p : n;
  const EtE = smMatMul(smTranspose(residuals), residuals);
  const sigma = EtE.map((row, a) =>
    row.map((v, b) => (a === b ? Math.max(v / denom, 1e-12) : v / denom))
  );

  const like = mvregresslike(X, Y, beta, sigma);
  return {
    beta,
    sigma,
    residuals,
    covb: like.covb,
    logLikelihood: -like.nlogl,
    iterations: 1,
  };
}

// =============================================================================
// 5. robustfit (MATLAB IRLS with all 9 weight functions)
// =============================================================================

const ROBUST_DEFAULT_TUNE: Record<RobustWeightFunction, number> = {
  andrews: 1.339,
  bisquare: 4.685,
  cauchy: 2.385,
  fair: 1.4,
  huber: 1.345,
  logistic: 1.205,
  ols: 1.0,
  talwar: 2.795,
  welsch: 2.985,
};

function evalRobustWeight(wfun: RobustWeightFunction, r: number): number {
  const a = Math.abs(r);
  switch (wfun) {
    case 'bisquare':
      return a < 1 ? (1 - r * r) ** 2 : 0;
    case 'andrews':
      if (a === 0) return 1;
      return a < Math.PI ? Math.sin(r) / r : 0;
    case 'cauchy':
      return 1 / (1 + r * r);
    case 'fair':
      return 1 / (1 + a);
    case 'huber':
      return 1 / Math.max(1, a);
    case 'logistic':
      return a < 1e-8 ? 1 : Math.tanh(r) / r;
    case 'ols':
      return 1;
    case 'talwar':
      return a < 1 ? 1 : 0;
    case 'welsch':
      return Math.exp(-r * r);
  }
}

function medianSorted(sorted: readonly number[]): number {
  const n = sorted.length;
  if (n === 0) return 0;
  const mid = Math.floor(n / 2);
  return n % 2 === 1 ? sorted[mid] : 0.5 * (sorted[mid - 1] + sorted[mid]);
}

function solveWeightedLs(D: number[][], y: number[], w: number[], fn: string): number[] {
  const n = D.length;
  const p = D[0].length;
  const XtWX: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  const XtWy = new Array<number>(p).fill(0);
  for (let i = 0; i < n; i++) {
    const wi = w[i];
    if (wi === 0) continue;
    const row = D[i];
    for (let a = 0; a < p; a++) {
      const wa = wi * row[a];
      for (let b = 0; b < p; b++) XtWX[a][b] += wa * row[b];
      XtWy[a] += wa * y[i];
    }
  }
  for (let a = 0; a < p; a++) XtWX[a][a] += 1e-12;
  return smSolveLinear(XtWX, XtWy, fn);
}

/**
 * Robust linear regression via Iteratively Reweighted Least Squares (IRLS),
 * matching MATLAB `[b, stats] = robustfit(X, y, wfun, tune, const)`.
 *
 * Supports `'bisquare'` (default), `'andrews'`, `'cauchy'`, `'fair'`, `'huber'`,
 * `'logistic'`, `'ols'`, `'talwar'`, and `'welsch'` weight functions with
 * leverage adjustment and MAD scale estimation.
 *
 * @param XInput - Predictor matrix (`n x k`)
 * @param yInput - Response vector (`n`)
 * @param wfunOrOpts - Weight function name (default `'bisquare'`) or {@link RobustFitOptions}
 * @param tuneArg - Optional tuning constant override
 * @param constArg - Optional `'on'` (default) or `'off'`
 * @returns {@link RobustFitResult} (`{ b, stats }`)
 *
 * @example
 * const res = robustfit([[1], [2], [3], [4], [5]], [2, 4, 6, 8, 50]);
 * res.b // resists the outlier at x=5
 */
export function robustfit(
  XInput: NativeMatrixInput<number[][]>,
  yInput: ScientificVector,
  wfunOrOpts?: RobustWeightFunction | RobustFitOptions,
  tuneArg?: number,
  constArg?: 'on' | 'off'
): RobustFitResult {
  const X = smRequireMatrix('robustfit', XInput);
  const y = smRequireVector('robustfit', yInput);
  const n = X.length;
  if (y.length !== n) {
    throw new RangeError(`robustfit: y length (${y.length}) must match X rows (${n})`);
  }

  let wfun: RobustWeightFunction = 'bisquare';
  let tune: number | undefined = tuneArg;
  let constOpt: 'on' | 'off' = constArg ?? 'on';
  let maxIter = 50;
  let tol = 1e-8;

  if (typeof wfunOrOpts === 'string') {
    wfun = wfunOrOpts;
  } else if (typeof wfunOrOpts === 'object' && wfunOrOpts !== null) {
    wfun = wfunOrOpts.wfun ?? 'bisquare';
    tune = wfunOrOpts.tune;
    constOpt = wfunOrOpts.const ?? 'on';
    maxIter = wfunOrOpts.maxIter ?? 50;
    tol = wfunOrOpts.tol ?? 1e-8;
  } else if (wfunOrOpts !== undefined) {
    throw new TypeError('robustfit: wfun must be a valid weight function name or options object');
  }

  if (!(wfun in ROBUST_DEFAULT_TUNE)) {
    throw new TypeError(`robustfit: unknown weight function ${JSON.stringify(wfun)}`);
  }
  const tuneVal = tune ?? ROBUST_DEFAULT_TUNE[wfun];
  if (!Number.isFinite(tuneVal) || !(tuneVal > 0)) {
    throw new RangeError('robustfit: tune must be positive and finite');
  }

  const D: number[][] = constOpt === 'off' ? X.map((row) => [...row]) : X.map((row) => [1, ...row]);
  const p = D[0].length;
  if (n <= p) {
    throw new RangeError(`robustfit: need more observations (${n}) than parameters (${p})`);
  }
  const dfe = n - p;

  // Leverage from thin QR of D
  const { Q } = smQrThin(D);
  const h = Q.map((row) => Math.min(0.9999, Math.max(0, smDot(row, row))));
  const adjFactor = h.map((hi) => 1 / Math.sqrt(Math.max(1 - hi, 1e-12)));

  // Initial OLS fit
  let b = smLstsq(D, y);
  const olsResid = y.map((yi, i) => yi - smDot(D[i], b));
  const ols_s = Math.sqrt(smDot(olsResid, olsResid) / dfe);
  const tinyS = Math.max(1e-6 * ols_s, 1e-12);

  let w = new Array<number>(n).fill(1);
  let resid = olsResid;
  let mad_s = ols_s;
  let iterations = 0;

  if (wfun !== 'ols') {
    for (let iter = 0; iter < maxIter; iter++) {
      iterations = iter + 1;
      const bPrev = b;
      const adjR = resid.map((ri, i) => ri * adjFactor[i]);
      const absSorted = adjR.map((v) => Math.abs(v)).sort((u, v) => u - v);
      // MATLAB MAD scale uses the largest n - p + 1 adjusted residuals
      const tail = absSorted.slice(Math.max(0, p - 1));
      mad_s = medianSorted(tail) / 0.6744897501960817;
      const scale = Math.max(mad_s, tinyS);

      w = adjR.map((ri) => evalRobustWeight(wfun, ri / (scale * tuneVal)));
      b = solveWeightedLs(D, y, w, 'robustfit');
      resid = y.map((yi, i) => yi - smDot(D[i], b));

      let maxRel = 0;
      for (let j = 0; j < p; j++) {
        maxRel = Math.max(
          maxRel,
          Math.abs(b[j] - bPrev[j]) / Math.max(1, Math.abs(b[j]), Math.abs(bPrev[j]))
        );
      }
      if (maxRel < tol) break;
    }
  }

  // Final robust variance scale (Huber / MATLAB statrobustsigma)
  const adjR = resid.map((ri, i) => ri * adjFactor[i]);
  const scale = Math.max(mad_s, tinyS);
  const u = adjR.map((ri) => ri / (scale * tuneVal));
  const eps = 1e-6;
  let sumPsi2 = 0;
  let sumPsiPrime = 0;
  for (let i = 0; i < n; i++) {
    const psiI = u[i] * evalRobustWeight(wfun, u[i]);
    const psiPlus = (u[i] + eps) * evalRobustWeight(wfun, u[i] + eps);
    const psiMinus = (u[i] - eps) * evalRobustWeight(wfun, u[i] - eps);
    sumPsi2 += psiI * psiI;
    sumPsiPrime += (psiPlus - psiMinus) / (2 * eps);
  }
  const mPsiPrime = sumPsiPrime / n;
  const K = 1 + (p / n) * ((1 - mPsiPrime) / Math.max(mPsiPrime, 1e-6));
  const robust_s =
    wfun === 'ols'
      ? ols_s
      : K * Math.sqrt(sumPsi2 / Math.max(1, dfe)) * ((scale * tuneVal) / Math.max(mPsiPrime, 1e-6));
  const s =
    wfun === 'ols'
      ? ols_s
      : Math.max(
          robust_s,
          Math.sqrt((ols_s * ols_s * dfe + p * p * robust_s * robust_s) / (dfe + p * p))
        );

  const XtX = smMatMul(smTranspose(D), D);
  const invXtX = smInvertMatrix(XtX, 'robustfit');
  const covb = invXtX.map((row) => row.map((v) => v * s * s));
  const se = covb.map((row, j) => Math.sqrt(Math.max(0, row[j])));
  const t = b.map((bj, j) => (se[j] > 0 ? bj / se[j] : NaN));
  const pVals = t.map((tj) => (Number.isFinite(tj) ? studentTTwoSidedP(tj, dfe) : NaN));

  return {
    b,
    stats: {
      ols_s,
      mad_s,
      robust_s,
      s,
      w,
      h,
      resid,
      dfe,
      covb,
      se,
      t,
      p: pVals,
      iterations,
    },
  };
}

// =============================================================================
// 6. stepwisefit, stepwiselm, stepwiseglm
// =============================================================================

function fitSubsetOls(
  X: number[][],
  y: number[],
  indices: readonly number[]
): {
  intercept: number;
  beta: number[];
  se: number[];
  pVals: number[];
  sse: number;
  dfe: number;
  rmse: number;
} {
  const n = X.length;
  const k = indices.length;
  if (k === 0) {
    const yBar = smMean(y);
    let sse = 0;
    for (let i = 0; i < n; i++) sse += (y[i] - yBar) ** 2;
    const dfe = n - 1;
    return { intercept: yBar, beta: [], se: [], pVals: [], sse, dfe, rmse: Math.sqrt(sse / dfe) };
  }
  const subX = X.map((row) => indices.map((j) => row[j]));
  const res = ols(subX, y, { intercept: true });
  const sse = smDot(res.residuals, res.residuals);
  const dfe = n - k - 1;
  return {
    intercept: res.coefficients[0],
    beta: res.coefficients.slice(1),
    se: res.stderr.slice(1),
    pVals: res.pValues.slice(1),
    sse,
    dfe,
    rmse: Math.sqrt(sse / dfe),
  };
}

/**
 * Stepwise linear regression via forward/backward partial F-tests, matching
 * MATLAB `[b, se, pval, inmodel, stats, nextstep, history] = stepwisefit(X, y, ...)`.
 *
 * @param XInput - Predictor matrix (`n x p`)
 * @param yInput - Response vector (`n`)
 * @param options - Optional {@link StepwiseFitOptions}
 * @returns {@link StepwiseFitResult}
 *
 * @example
 * const res = stepwisefit([[1, 0], [2, 1], [3, 0], [4, 2], [5, 1]], [2, 4, 6, 8, 10]);
 * res.inmodel // [true, false]
 */
export function stepwisefit(
  XInput: NativeMatrixInput<number[][]>,
  yInput: ScientificVector,
  options: StepwiseFitOptions = {}
): StepwiseFitResult {
  const X = smRequireMatrix('stepwisefit', XInput);
  const y = smRequireVector('stepwisefit', yInput);
  const n = X.length;
  const p = X[0].length;
  if (y.length !== n) {
    throw new RangeError(`stepwisefit: y length (${y.length}) must match X rows (${n})`);
  }
  if (n < 3) throw new RangeError('stepwisefit: need at least 3 observations');

  const penter = options.penter ?? 0.05;
  const premove = options.premove ?? 0.1;
  if (!(penter > 0 && penter < 1 && premove > 0 && premove < 1 && penter <= premove)) {
    throw new RangeError('stepwisefit: require 0 < penter <= premove < 1');
  }
  const maxIter = options.maxIter ?? 100;
  const inmodel = options.inmodel ? [...options.inmodel] : new Array<boolean>(p).fill(false);
  if (inmodel.length !== p) {
    throw new RangeError(`stepwisefit: inmodel length must equal ${p}`);
  }
  const keep = options.keep ? [...options.keep] : new Array<boolean>(p).fill(false);
  if (keep.length !== p) {
    throw new RangeError(`stepwisefit: keep length must equal ${p}`);
  }

  const yBar = smMean(y);
  let sst = 0;
  for (let i = 0; i < n; i++) sst += (y[i] - yBar) ** 2;

  const history: StepwiseFitHistory = { B: [], rmse: [], df0: [], in: [] };

  const evaluateState = () => {
    const active: number[] = [];
    for (let j = 0; j < p; j++) {
      if (inmodel[j]) active.push(j);
    }
    const base = fitSubsetOls(X, y, active);
    const bAll = new Array<number>(p).fill(0);
    const seAll = new Array<number>(p).fill(0);
    const pvalAll = new Array<number>(p).fill(1);

    for (let idx = 0; idx < active.length; idx++) {
      const col = active[idx];
      bAll[col] = base.beta[idx];
      seAll[col] = base.se[idx];
      pvalAll[col] = base.pVals[idx];
    }

    // Evaluate each out-of-model predictor by single-step addition
    if (active.length + 2 < n) {
      for (let j = 0; j < p; j++) {
        if (inmodel[j]) continue;
        try {
          const added = fitSubsetOls(X, y, [...active, j]);
          const lastIdx = active.length;
          bAll[j] = added.beta[lastIdx];
          seAll[j] = added.se[lastIdx];
          pvalAll[j] = added.pVals[lastIdx];
        } catch {
          bAll[j] = 0;
          seAll[j] = NaN;
          pvalAll[j] = 1;
        }
      }
    }

    return { active, base, bAll, seAll, pvalAll };
  };

  let state = evaluateState();
  history.B.push([...state.bAll]);
  history.rmse.push(state.base.rmse);
  history.df0.push(state.active.length);
  history.in.push([...inmodel]);

  let nextstep = -1;
  for (let iter = 0; iter < maxIter; iter++) {
    // 1. Try entering best out-of-model predictor with p < penter
    let bestAdd = -1;
    let bestAddP = penter;
    for (let j = 0; j < p; j++) {
      if (!inmodel[j] && !keep[j] && state.pvalAll[j] < bestAddP) {
        bestAddP = state.pvalAll[j];
        bestAdd = j;
      }
    }
    if (bestAdd !== -1 && state.active.length + 2 < n) {
      inmodel[bestAdd] = true;
      state = evaluateState();
      history.B.push([...state.bAll]);
      history.rmse.push(state.base.rmse);
      history.df0.push(state.active.length);
      history.in.push([...inmodel]);
      continue;
    }

    // 2. Try removing worst in-model predictor with p > premove
    let bestRem = -1;
    let bestRemP = premove;
    for (let j = 0; j < p; j++) {
      if (inmodel[j] && !keep[j] && state.pvalAll[j] > bestRemP) {
        bestRemP = state.pvalAll[j];
        bestRem = j;
      }
    }
    if (bestRem !== -1) {
      inmodel[bestRem] = false;
      state = evaluateState();
      history.B.push([...state.bAll]);
      history.rmse.push(state.base.rmse);
      history.df0.push(state.active.length);
      history.in.push([...inmodel]);
      continue;
    }

    nextstep = -1;
    break;
  }

  const df0 = state.active.length;
  const dfe = state.base.dfe;
  const sse = state.base.sse;
  const r2 = sst > 0 ? 1 - sse / sst : 1;
  const fStat = df0 > 0 && sse > 0 ? (sst - sse) / df0 / (sse / dfe) : NaN;
  const pValue = Number.isFinite(fStat) ? fSF(fStat, df0, dfe) : NaN;

  return {
    b: state.bAll,
    se: state.seAll,
    pval: state.pvalAll,
    inmodel,
    stats: {
      intercept: state.base.intercept,
      rmse: state.base.rmse,
      df0,
      dfe,
      fStat,
      pValue,
      sse,
      sst,
      r2,
    },
    nextstep,
    history,
  };
}

/**
 * Stepwise linear regression returning a {@link LinearModelObject}, matching
 * MATLAB `stepwiselm(X, y, ...)`.
 *
 * @param XInput - Predictor matrix (`n x p`)
 * @param yInput - Response vector (`n`)
 * @param options - Optional {@link StepwiseLmOptions}
 * @returns {@link LinearModelObject} with `selectedTerms` and `steps`
 *
 * @example
 * const mdl = stepwiselm([[1, 9], [2, 3], [3, 7], [4, 2], [5, 8], [6, 1]], [2, 4, 6, 8, 10, 12]);
 * mdl.selectedTerms // [0]
 */
export function stepwiselm(
  XInput: NativeMatrixInput<number[][]>,
  yInput: ScientificVector,
  options: StepwiseLmOptions = {}
): LinearModelObject {
  const Xraw = smRequireMatrix('stepwiselm', XInput);
  const y = smRequireVector('stepwiselm', yInput);
  const n = Xraw.length;
  if (y.length !== n) {
    throw new RangeError(`stepwiselm: y length (${y.length}) must match X rows (${n})`);
  }

  const upperSpec = options.upper ?? 'linear';
  const fullDesign = x2fx(Xraw, upperSpec);
  // Drop intercept column 0; candidate predictors are columns 1..m-1
  const candX = fullDesign.map((row) => row.slice(1));
  const m = candX[0].length;
  const criterion = options.criterion ?? 'sse';
  const penter = options.penter ?? 0.05;
  const premove = options.premove ?? 0.1;
  const nsteps = options.nsteps ?? 100;

  const active = new Array<boolean>(m).fill(options.start === 'linear');
  const steps: StepwiseStepRecord[] = [];

  const scoreModel = (mask: readonly boolean[]): { score: number; sse: number; dfe: number } => {
    const idx: number[] = [];
    for (let j = 0; j < m; j++) {
      if (mask[j]) idx.push(j);
    }
    const fit = fitSubsetOls(candX, y, idx);
    const kParams = idx.length + 2; // intercept + slopes + sigma2
    const s2 = Math.max(fit.sse / n, 1e-300);
    const ll = -0.5 * (n * Math.log(2 * Math.PI * s2) + n);
    if (criterion === 'aic') return { score: -2 * ll + 2 * kParams, sse: fit.sse, dfe: fit.dfe };
    if (criterion === 'bic')
      return { score: -2 * ll + kParams * Math.log(n), sse: fit.sse, dfe: fit.dfe };
    const yBar = smMean(y);
    let sst = 0;
    for (let i = 0; i < n; i++) sst += (y[i] - yBar) ** 2;
    const r2 = sst > 0 ? 1 - fit.sse / sst : 1;
    const adjR2 = 1 - ((1 - r2) * (n - 1)) / Math.max(1, fit.dfe);
    if (criterion === 'rsquared') return { score: -r2, sse: fit.sse, dfe: fit.dfe };
    if (criterion === 'adjrsquared') return { score: -adjR2, sse: fit.sse, dfe: fit.dfe };
    return { score: fit.sse, sse: fit.sse, dfe: fit.dfe };
  };

  let cur = scoreModel(active);
  for (let step = 0; step < nsteps; step++) {
    const activeCount = active.filter(Boolean).length;
    let bestAction: StepwiseStepRecord | null = null;

    if (criterion === 'sse') {
      // Forward F-test add
      let bestP = penter;
      let bestJ = -1;
      let bestSse = cur.sse;
      if (activeCount + 2 < n) {
        for (let j = 0; j < m; j++) {
          if (active[j]) continue;
          const next = [...active];
          next[j] = true;
          try {
            const sc = scoreModel(next);
            const f = (cur.sse - sc.sse) / 1 / Math.max(sc.sse / sc.dfe, 1e-30);
            const pv = f >= 0 ? fSF(f, 1, sc.dfe) : 1;
            if (pv < bestP) {
              bestP = pv;
              bestJ = j;
              bestSse = sc.sse;
            }
          } catch {
            // Skip collinear candidate
          }
        }
      }
      if (bestJ !== -1) {
        active[bestJ] = true;
        cur = scoreModel(active);
        bestAction = {
          action: 'add',
          termIndex: bestJ,
          termName: `x${bestJ + 1}`,
          criterionValue: bestSse,
          pValue: bestP,
        };
      } else {
        // Backward F-test remove
        let worstP = premove;
        let worstJ = -1;
        for (let j = 0; j < m; j++) {
          if (!active[j]) continue;
          const next = [...active];
          next[j] = false;
          const sc = scoreModel(next);
          const f = (sc.sse - cur.sse) / 1 / Math.max(cur.sse / cur.dfe, 1e-30);
          const pv = f >= 0 ? fSF(f, 1, cur.dfe) : 1;
          if (pv > worstP) {
            worstP = pv;
            worstJ = j;
          }
        }
        if (worstJ !== -1) {
          active[worstJ] = false;
          cur = scoreModel(active);
          bestAction = {
            action: 'remove',
            termIndex: worstJ,
            termName: `x${worstJ + 1}`,
            criterionValue: cur.sse,
            pValue: worstP,
          };
        }
      }
    } else {
      // Information / R² criterion greedy add/remove
      let bestDelta = -1e-9;
      let bestType: 'add' | 'remove' | null = null;
      let bestJ = -1;
      let bestScore = cur.score;
      for (let j = 0; j < m; j++) {
        if (!active[j] && activeCount + 2 >= n) continue;
        const next = [...active];
        next[j] = !active[j];
        try {
          const sc = scoreModel(next);
          const delta = sc.score - cur.score;
          if (delta < bestDelta) {
            bestDelta = delta;
            bestType = active[j] ? 'remove' : 'add';
            bestJ = j;
            bestScore = sc.score;
          }
        } catch {
          // Skip singular subset
        }
      }
      if (bestType !== null && bestJ !== -1) {
        active[bestJ] = bestType === 'add';
        cur = scoreModel(active);
        bestAction = {
          action: bestType,
          termIndex: bestJ,
          termName: `x${bestJ + 1}`,
          criterionValue: bestScore,
          pValue: NaN,
        };
      }
    }

    if (!bestAction) break;
    steps.push(bestAction);
  }

  const selectedTerms: number[] = [];
  for (let j = 0; j < m; j++) {
    if (active[j]) selectedTerms.push(j);
  }

  let mdl: LinearModelObject;
  if (selectedTerms.length === 0) {
    const ones = Array.from({ length: n }, () => [1]);
    mdl = buildLinearModel(ones, y, { intercept: false, varNames: ['(Intercept)'] });
    mdl.predict = (XnewInput) => {
      const Xnew = smRequireMatrix('LinearModel.predict', XnewInput);
      return new Array<number>(Xnew.length).fill(mdl.coefficients[0]);
    };
  } else {
    const subX = candX.map((row) => selectedTerms.map((j) => row[j]));
    const names = ['(Intercept)', ...selectedTerms.map((j) => `x${j + 1}`)];
    mdl = buildLinearModel(subX, y, { intercept: true, varNames: names });
    const origPredict = mdl.predict;
    mdl.predict = (XnewInput) => {
      const Xnew = smRequireMatrix('LinearModel.predict', XnewInput);
      const Dfull = x2fx(Xnew, upperSpec);
      const subNew = Dfull.map((row) => selectedTerms.map((j) => row[j + 1]));
      return origPredict(subNew);
    };
  }
  mdl.selectedTerms = selectedTerms;
  mdl.steps = steps;
  return mdl;
}

/**
 * Stepwise generalized linear regression returning a {@link GeneralizedLinearModelObject},
 * matching MATLAB `stepwiseglm(X, y, ...)`.
 *
 * @param XInput - Predictor matrix (`n x p`)
 * @param yInput - Response vector (`n`)
 * @param options - Optional {@link StepwiseGlmOptions}
 * @returns {@link GeneralizedLinearModelObject} with `selectedTerms` and `steps`
 */
export function stepwiseglm(
  XInput: NativeMatrixInput<number[][]>,
  yInput: ScientificVector,
  options: StepwiseGlmOptions = {}
): GeneralizedLinearModelObject {
  const X = smRequireMatrix('stepwiseglm', XInput);
  const y = smRequireVector('stepwiseglm', yInput);
  const n = X.length;
  const p = X[0].length;
  if (y.length !== n) {
    throw new RangeError(`stepwiseglm: y length (${y.length}) must match X rows (${n})`);
  }

  const distribution = options.distribution ?? options.family ?? 'normal';
  const criterion = options.criterion ?? 'deviance';
  const penter = options.penter ?? 0.05;
  const premove = options.premove ?? 0.1;
  const nsteps = options.nsteps ?? 100;

  const active = new Array<boolean>(p).fill(options.start === 'linear');
  const steps: StepwiseStepRecord[] = [];

  const fitMask = (mask: readonly boolean[]): GeneralizedLinearModelObject => {
    const idx: number[] = [];
    for (let j = 0; j < p; j++) {
      if (mask[j]) idx.push(j);
    }
    if (idx.length === 0) {
      const ones = Array.from({ length: n }, () => [1]);
      return fitglm(ones, y, {
        distribution,
        link: options.link,
        intercept: false,
        varNames: ['(Intercept)'],
      });
    }
    const subX = X.map((row) => idx.map((j) => row[j]));
    return fitglm(subX, y, {
      distribution,
      link: options.link,
      intercept: true,
      varNames: ['(Intercept)', ...idx.map((j) => `x${j + 1}`)],
    });
  };

  let curMdl = fitMask(active);
  const critOf = (m: GeneralizedLinearModelObject): number =>
    criterion === 'aic' ? m.aic : criterion === 'bic' ? m.bic : m.deviance;

  for (let step = 0; step < nsteps; step++) {
    const activeCount = active.filter(Boolean).length;
    let action: StepwiseStepRecord | null = null;

    if (criterion === 'deviance') {
      let bestP = penter;
      let bestJ = -1;
      let bestMdl: GeneralizedLinearModelObject | null = null;
      if (activeCount + 2 < n) {
        for (let j = 0; j < p; j++) {
          if (active[j]) continue;
          const next = [...active];
          next[j] = true;
          try {
            const cand = fitMask(next);
            const dt = devianceTest(cand, curMdl);
            if (dt.pValue < bestP) {
              bestP = dt.pValue;
              bestJ = j;
              bestMdl = cand;
            }
          } catch {
            // Skip unstable candidate
          }
        }
      }
      if (bestJ !== -1 && bestMdl) {
        active[bestJ] = true;
        curMdl = bestMdl;
        action = {
          action: 'add',
          termIndex: bestJ,
          termName: `x${bestJ + 1}`,
          criterionValue: curMdl.deviance,
          pValue: bestP,
        };
      } else {
        let worstP = premove;
        let worstJ = -1;
        let worstMdl: GeneralizedLinearModelObject | null = null;
        for (let j = 0; j < p; j++) {
          if (!active[j]) continue;
          const next = [...active];
          next[j] = false;
          try {
            const cand = fitMask(next);
            const dt = devianceTest(curMdl, cand);
            if (dt.pValue > worstP) {
              worstP = dt.pValue;
              worstJ = j;
              worstMdl = cand;
            }
          } catch {
            // Skip
          }
        }
        if (worstJ !== -1 && worstMdl) {
          active[worstJ] = false;
          curMdl = worstMdl;
          action = {
            action: 'remove',
            termIndex: worstJ,
            termName: `x${worstJ + 1}`,
            criterionValue: curMdl.deviance,
            pValue: worstP,
          };
        }
      }
    } else {
      const curScore = critOf(curMdl);
      let bestDelta = -1e-9;
      let bestType: 'add' | 'remove' | null = null;
      let bestJ = -1;
      let bestMdl: GeneralizedLinearModelObject | null = null;
      for (let j = 0; j < p; j++) {
        if (!active[j] && activeCount + 2 >= n) continue;
        const next = [...active];
        next[j] = !active[j];
        try {
          const cand = fitMask(next);
          const delta = critOf(cand) - curScore;
          if (delta < bestDelta) {
            bestDelta = delta;
            bestType = active[j] ? 'remove' : 'add';
            bestJ = j;
            bestMdl = cand;
          }
        } catch {
          // Skip
        }
      }
      if (bestType !== null && bestJ !== -1 && bestMdl) {
        active[bestJ] = bestType === 'add';
        curMdl = bestMdl;
        action = {
          action: bestType,
          termIndex: bestJ,
          termName: `x${bestJ + 1}`,
          criterionValue: critOf(curMdl),
          pValue: NaN,
        };
      }
    }

    if (!action) break;
    steps.push(action);
  }

  const selectedTerms: number[] = [];
  for (let j = 0; j < p; j++) {
    if (active[j]) selectedTerms.push(j);
  }
  const basePredict = curMdl.predict;
  curMdl.predict = (XnewInput, off) => {
    const Xnew = smRequireMatrix('GeneralizedLinearModel.predict', XnewInput);
    if (selectedTerms.length === 0) {
      const ones = Array.from({ length: Xnew.length }, () => [1]);
      return basePredict(ones, off);
    }
    const subNew = Xnew.map((row) => selectedTerms.map((j) => row[j]));
    return basePredict(subNew, off);
  };
  curMdl.selectedTerms = selectedTerms;
  curMdl.steps = steps;
  return curMdl;
}

// =============================================================================
// 7. fitlmcens & CensoredLinearModel (Tobit / Right & Left Censored Normal MLE)
// =============================================================================

/**
 * Fit a censored normal linear regression model (`fitlmcens`), supporting uncensored (`0` / `false`),
 * right-censored (`1` / `true`), and left-censored (`-1`) observations via exact MLE.
 *
 * @param XInput - Predictor matrix (`n x k`)
 * @param yInput - Observed or censoring-threshold response vector (`n`)
 * @param censoredInput - Censoring flags (`0`/`false` observed, `1`/`true` right-censored, `-1` left-censored)
 * @param options - Optional {@link FitLmCensOptions}
 * @returns {@link CensoredLinearModelObject}
 *
 * @example
 * const mdl = fitlmcens([[1], [2], [3], [4], [5]], [2, 4, 6, 7, 7], [0, 0, 0, 1, 1]);
 * mdl.coefficients
 */
export function fitlmcens(
  XInput: NativeMatrixInput<number[][]>,
  yInput: ScientificVector,
  censoredInput?: readonly CensorFlag[],
  options: FitLmCensOptions = {}
): CensoredLinearModelObject {
  const X = smRequireMatrix('fitlmcens', XInput);
  const y = smRequireVector('fitlmcens', yInput);
  const n = X.length;
  const pRaw = X[0].length;
  if (y.length !== n) {
    throw new RangeError(`fitlmcens: y length (${y.length}) must match X rows (${n})`);
  }

  let flags: number[];
  if (censoredInput === undefined) {
    flags = new Array<number>(n).fill(0);
  } else {
    if (!Array.isArray(censoredInput) || censoredInput.length !== n) {
      throw new RangeError(`fitlmcens: censored array length must match X rows (${n})`);
    }
    flags = censoredInput.map((v, i) => {
      if (v === false || v === 0) return 0;
      if (v === true || v === 1) return 1;
      if (v === -1) return -1;
      throw new TypeError(
        `fitlmcens: censored[${i}] must be 0, 1, -1, or boolean (got ${JSON.stringify(v)})`
      );
    });
  }

  const useIntercept = options.intercept !== false;
  const D: number[][] = useIntercept ? X.map((row) => [1, ...row]) : X.map((row) => [...row]);
  const p = D[0].length;
  if (n <= p) {
    throw new RangeError(`fitlmcens: need more observations (${n}) than parameters (${p})`);
  }

  const numCensored = flags.filter((f) => f !== 0).length;
  const numUncensored = n - numCensored;
  if (numUncensored < 1) {
    throw new RangeError('fitlmcens: need at least one uncensored observation');
  }

  // Initialize from OLS on all data (or uncensored subset if sufficient)
  let initBeta: number[];
  if (numUncensored > p) {
    const uX: number[][] = [];
    const uY: number[] = [];
    for (let i = 0; i < n; i++) {
      if (flags[i] === 0) {
        uX.push(D[i]);
        uY.push(y[i]);
      }
    }
    initBeta = smLstsq(uX, uY);
  } else {
    initBeta = smLstsq(D, y);
  }
  const initRes = y.map((yi, i) => yi - smDot(D[i], initBeta));
  const initSigma = Math.max(Math.sqrt(smDot(initRes, initRes) / Math.max(1, n - p)), 1e-2);

  const negLogLik = (theta: number[]): number => {
    const beta = theta.slice(0, p);
    const logSig = theta[p];
    const sig = Math.exp(logSig);
    let nll = 0;
    for (let i = 0; i < n; i++) {
      const z = (y[i] - smDot(D[i], beta)) / sig;
      if (flags[i] === 0) {
        nll += 0.5 * Math.log(2 * Math.PI) + logSig + 0.5 * z * z;
      } else if (flags[i] === 1) {
        // Right-censored: P(Y >= y_i) = 1 - Phi(z)
        nll -= smLogNormalSf(z);
      } else {
        // Left-censored: P(Y <= y_i) = Phi(z)
        nll -= smLogNormalCdf(z);
      }
    }
    return nll;
  };

  // Exact analytical gradient of negative log-likelihood w.r.t. [beta, log(sigma)]
  const grad = (theta: number[]): number[] => {
    const beta = theta.slice(0, p);
    const sig = Math.exp(theta[p]);
    const g = new Array<number>(p + 1).fill(0);
    for (let i = 0; i < n; i++) {
      const z = (y[i] - smDot(D[i], beta)) / sig;
      let dNllDz: number;
      if (flags[i] === 0) {
        dNllDz = z;
        g[p] += 1;
      } else if (flags[i] === 1) {
        // d/dz [-log(1 - Phi(z))] = phi(z) / (1 - Phi(z)) (inverse Mills ratio)
        const sf = Math.max(1 - smNormalCdf(z), Number.MIN_VALUE);
        const imr = z < 6 ? smNormalPdf(z) / sf : z + 1 / z - 2 / (z * z * z);
        dNllDz = imr;
      } else {
        // d/dz [-log(Phi(z))] = -phi(z) / Phi(z)
        const cdf = Math.max(smNormalCdf(z), Number.MIN_VALUE);
        const imr = z > -6 ? smNormalPdf(z) / cdf : -z - 1 / z + 2 / (z * z * z);
        dNllDz = -imr;
      }
      // dz/dbeta_j = -D[i][j] / sig, dz/d(logSig) = -z
      for (let j = 0; j < p; j++) g[j] += dNllDz * (-D[i][j] / sig);
      g[p] += dNllDz * -z;
    }
    return g;
  };

  const bounds: [number, number][] = [
    ...Array.from({ length: p }, (): [number, number] => [-1e6, 1e6]),
    [-12, 12],
  ];
  const opt = smBfgs(negLogLik, [...initBeta, Math.log(initSigma)], {
    grad,
    bounds,
    tol: options.tol ?? 1e-9,
    maxIter: options.maxIter ?? 300,
  });

  const beta = opt.x.slice(0, p);
  const sigma = Math.exp(opt.x[p]);
  const logLikelihood = -opt.fval;
  const H = numericHessian(negLogLik, opt.x);
  for (let i = 0; i <= p; i++) H[i][i] += 1e-10;
  const invH = smInvertMatrix(H, 'fitlmcens');
  const covb: number[][] = Array.from({ length: p }, (_, a) =>
    Array.from({ length: p }, (_, b) => invH[a][b])
  );
  const stderr = covb.map((row, j) => Math.sqrt(Math.max(0, row[j])));
  const tValues = beta.map((v, j) => (stderr[j] > 0 ? v / stderr[j] : NaN));
  const pValues = tValues.map((z) =>
    Number.isFinite(z) ? erfcScalar(Math.abs(z) / Math.SQRT2) : NaN
  );

  const fittedValues = smMatVec(D, beta);
  const residuals = y.map((yi, i) => yi - fittedValues[i]);
  const dfResidual = n - p;
  const kParams = p + 1;
  const aic = -2 * logLikelihood + 2 * kParams;
  const bic = -2 * logLikelihood + kParams * Math.log(n);

  const model: CensoredLinearModelObject = {
    kind: 'CensoredLinearModel',
    coefficients: beta,
    sigma,
    stderr,
    tValues,
    pValues,
    covb,
    logLikelihood,
    aic,
    bic,
    dfResidual,
    fittedValues,
    residuals,
    numCensored,
    intercept: useIntercept,
    predict(XnewInput) {
      const Xnew = smRequireMatrix('CensoredLinearModel.predict', XnewInput);
      const Dnew = useIntercept ? Xnew.map((row) => [1, ...row]) : Xnew.map((row) => [...row]);
      if (Dnew[0].length !== p) {
        throw new RangeError(
          `CensoredLinearModel.predict: expected ${pRaw} predictors, got ${Xnew[0].length}`
        );
      }
      return smMatVec(Dnew, beta);
    },
    coefCI: (alpha = 0.05) =>
      coefCI(
        { coefficients: beta, stderr, dfResidual: Infinity, dispersionEstimated: false },
        alpha
      ),
  };
  return model;
}

/**
 * Censored linear regression model constructor (`CensoredLinearModel(X, y, censored?, opts?)`
 * or `CensoredLinearModel.fit(...)`), delegating to {@link fitlmcens}.
 */
export const CensoredLinearModel: typeof fitlmcens & { fit: typeof fitlmcens } = Object.assign(
  (
    XInput: NativeMatrixInput<number[][]>,
    yInput: ScientificVector,
    censoredInput?: readonly CensorFlag[],
    options?: FitLmCensOptions
  ): CensoredLinearModelObject => fitlmcens(XInput, yInput, censoredInput, options),
  { fit: fitlmcens }
);

// =============================================================================
// 8. fitrqlinear (Quantile Linear Regression — Frisch-Newton Interior-Point LP)
// =============================================================================

function pinballLoss(residuals: readonly number[], tau: number): number {
  let s = 0;
  for (let i = 0; i < residuals.length; i++) {
    const r = residuals[i];
    s += r >= 0 ? tau * r : (tau - 1) * r;
  }
  return s / residuals.length;
}

/**
 * Portnoy–Koenker (1997) Frisch–Newton primal-dual Mehrotra predictor-corrector
 * interior-point solver for exact unregularized quantile regression:
 *   min_beta sum_i rho_tau(y_i - D_i beta).
 */
function solveQuantileFrischNewton(
  D: number[][],
  y: number[],
  tau: number,
  tol: number,
  maxIter: number
): { beta: number[]; iterations: number } {
  const n = D.length;
  const p = D[0].length;
  const Dt = smTranspose(D);

  // Dual LP: max y^T x  s.t.  D^T x = (1 - tau) * D^T 1,  x + s = 1,  x, s >= 0
  // Initial interior point
  const x = new Array<number>(n).fill(1 - tau);
  const s = new Array<number>(n).fill(tau);
  let beta = smLstsq(D, y);
  const r0 = y.map((yi, i) => yi - smDot(D[i], beta));
  const w = r0.map((ri) => Math.max(ri, 0.1));
  const z = r0.map((ri) => Math.max(-ri, 0.1));

  // Right-hand side b = (1 - tau) * D^T 1
  const b = Dt.map((col) => (1 - tau) * col.reduce((a, v) => a + v, 0));

  let iterations = 0;
  for (let iter = 0; iter < maxIter; iter++) {
    iterations = iter + 1;
    const gap = (smDot(x, z) + smDot(s, w)) / (2 * n);

    // Residuals of KKT system:
    // r_p = b - D^T x
    // r_d = y - D beta + z - w
    const Dtx = smMatVec(Dt, x);
    const rp = b.map((bj, j) => bj - Dtx[j]);
    const Dbeta = smMatVec(D, beta);
    const rd = y.map((yi, i) => yi - Dbeta[i] + z[i] - w[i]);
    let maxRes = gap;
    for (let j = 0; j < p; j++) maxRes = Math.max(maxRes, Math.abs(rp[j]));
    for (let i = 0; i < n; i++) maxRes = Math.max(maxRes, Math.abs(rd[i]));
    if (maxRes < tol) break;

    // Diagonal weight q_i = 1 / (z_i / x_i + w_i / s_i)
    const q = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      q[i] = 1 / (z[i] / x[i] + w[i] / s[i]);
    }

    // Normal equations matrix M = D^T Q D (p x p)
    const M: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
    for (let i = 0; i < n; i++) {
      const qi = q[i];
      const row = D[i];
      for (let a = 0; a < p; a++) {
        const qa = qi * row[a];
        for (let c = a; c < p; c++) {
          M[a][c] += qa * row[c];
        }
      }
    }
    for (let a = 0; a < p; a++) {
      for (let c = 0; c < a; c++) M[a][c] = M[c][a];
      M[a][a] += 1e-13;
    }

    // Affine scaling (predictor) step
    // (D^T Q D) dBeta = D^T Q (rd + w - z) - rp
    const rhsAff = new Array<number>(p);
    for (let j = 0; j < p; j++) rhsAff[j] = -rp[j];
    for (let i = 0; i < n; i++) {
      const term = q[i] * (rd[i] + w[i] - z[i]);
      for (let j = 0; j < p; j++) rhsAff[j] += D[i][j] * term;
    }

    let dBetaAff: number[];
    try {
      dBetaAff = smSolveLinear(M, rhsAff, 'fitrqlinear');
    } catch {
      break;
    }

    const DdBetaAff = smMatVec(D, dBetaAff);
    const dxAff = new Array<number>(n);
    const dsAff = new Array<number>(n);
    const dzAff = new Array<number>(n);
    const dwAff = new Array<number>(n);

    for (let i = 0; i < n; i++) {
      dxAff[i] = q[i] * (rd[i] - DdBetaAff[i] + w[i] - z[i]);
      dsAff[i] = -dxAff[i];
      dzAff[i] = -(z[i] * (1 + dxAff[i] / x[i]));
      dwAff[i] = -(w[i] * (1 + dsAff[i] / s[i]));
    }

    // Affine step lengths
    let ap = 1;
    let ad = 1;
    for (let i = 0; i < n; i++) {
      if (dxAff[i] < 0) ap = Math.min(ap, -x[i] / dxAff[i]);
      if (dsAff[i] < 0) ap = Math.min(ap, -s[i] / dsAff[i]);
      if (dzAff[i] < 0) ad = Math.min(ad, -z[i] / dzAff[i]);
      if (dwAff[i] < 0) ad = Math.min(ad, -w[i] / dwAff[i]);
    }

    let gapAff = 0;
    for (let i = 0; i < n; i++) {
      gapAff +=
        (x[i] + ap * dxAff[i]) * (z[i] + ad * dzAff[i]) +
        (s[i] + ap * dsAff[i]) * (w[i] + ad * dwAff[i]);
    }
    gapAff /= 2 * n;
    const mu = Math.pow(Math.max(0, gapAff / Math.max(gap, 1e-30)), 3) * gap;

    // Corrector step
    // (D^T Q D) dBeta = D^T Q (rd + w - z + rxz - rsw) - rp
    const rhsCor = new Array<number>(p);
    for (let j = 0; j < p; j++) rhsCor[j] = -rp[j];
    for (let i = 0; i < n; i++) {
      const rxz = (mu - dxAff[i] * dzAff[i]) / x[i];
      const rsw = (mu - dsAff[i] * dwAff[i]) / s[i];
      const term = q[i] * (rd[i] + w[i] - z[i] + rxz - rsw);
      for (let j = 0; j < p; j++) rhsCor[j] += D[i][j] * term;
    }

    let dBeta: number[];
    try {
      dBeta = smSolveLinear(M, rhsCor, 'fitrqlinear');
    } catch {
      break;
    }

    const DdBeta = smMatVec(D, dBeta);
    const dx = new Array<number>(n);
    const ds = new Array<number>(n);
    const dz = new Array<number>(n);
    const dw = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      const rxz = (mu - dxAff[i] * dzAff[i]) / x[i];
      const rsw = (mu - dsAff[i] * dwAff[i]) / s[i];
      dx[i] = q[i] * (rd[i] - DdBeta[i] + w[i] - z[i] + rxz - rsw);
      ds[i] = -dx[i];
      dz[i] = rxz - z[i] - (z[i] * dx[i]) / x[i];
      dw[i] = rsw - w[i] - (w[i] * ds[i]) / s[i];
    }

    let stepP = 1;
    let stepD = 1;
    for (let i = 0; i < n; i++) {
      if (dx[i] < 0) stepP = Math.min(stepP, (-0.9995 * x[i]) / dx[i]);
      if (ds[i] < 0) stepP = Math.min(stepP, (-0.9995 * s[i]) / ds[i]);
      if (dz[i] < 0) stepD = Math.min(stepD, (-0.9995 * z[i]) / dz[i]);
      if (dw[i] < 0) stepD = Math.min(stepD, (-0.9995 * w[i]) / dw[i]);
    }

    for (let i = 0; i < n; i++) {
      x[i] = Math.max(1e-14, x[i] + stepP * dx[i]);
      s[i] = Math.max(1e-14, s[i] + stepP * ds[i]);
      z[i] = Math.max(1e-14, z[i] + stepD * dz[i]);
      w[i] = Math.max(1e-14, w[i] + stepD * dw[i]);
    }
    beta = beta.map((bj, j) => bj + stepD * dBeta[j]);
  }

  return { beta, iterations };
}

/**
 * Quantile linear regression (`fitrqlinear`), minimizing the pinball (check) loss
 * `(1/n) * sum_i rho_tau(y_i - x_i^T beta)` with optional L1/L2 regularization.
 *
 * Uses the exact Portnoy–Koenker Frisch–Newton interior-point LP solver when
 * `lambda === 0` (matching LP solutions to ~1e-10) and smoothed BFGS when `lambda > 0`.
 *
 * @param XInput - Predictor matrix (`n x p`)
 * @param yInput - Response vector (`n`)
 * @param options - Optional {@link FitRqLinearOptions} (`quantile` default `0.5`)
 * @returns {@link RqLinearResult}
 *
 * @example
 * const res = fitrqlinear([[1], [2], [3], [4], [5]], [2, 4, 6, 8, 100], { quantile: 0.5 });
 * res.coefficients // ~[2], immune to the outlier
 */
export function fitrqlinear(
  XInput: NativeMatrixInput<number[][]>,
  yInput: ScientificVector,
  options: FitRqLinearOptions = {}
): RqLinearResult {
  const X = smRequireMatrix('fitrqlinear', XInput);
  const y = smRequireVector('fitrqlinear', yInput);
  const n = X.length;
  const pRaw = X[0].length;
  if (y.length !== n) {
    throw new RangeError(`fitrqlinear: y length (${y.length}) must match X rows (${n})`);
  }

  const tau = smRequireFiniteScalar(
    'fitrqlinear',
    'quantile',
    options.quantile ?? options.tau ?? 0.5
  );
  if (!(tau > 0 && tau < 1)) {
    throw new RangeError('fitrqlinear: quantile must lie strictly in (0, 1)');
  }
  const lambda = smRequireFiniteScalar('fitrqlinear', 'lambda', options.lambda ?? 0);
  if (lambda < 0) {
    throw new RangeError('fitrqlinear: lambda must be non-negative');
  }
  const useIntercept = options.intercept !== false;
  const regType = options.regularization ?? 'lasso';
  const tol = options.tol ?? 1e-10;
  const maxIter = options.maxIter ?? 200;

  const D: number[][] = useIntercept ? X.map((row) => [1, ...row]) : X.map((row) => [...row]);
  const p = D[0].length;

  let beta: number[];
  let iterations: number;

  if (lambda === 0) {
    const solved = solveQuantileFrischNewton(D, y, tau, tol, maxIter);
    beta = solved.beta;
    iterations = solved.iterations;
  } else {
    // Smoothed pinball loss + L1/L2 penalty via BFGS with continuation eps -> 1e-6
    let curBeta = smLstsq(D, y);
    iterations = 0;
    const startPen = useIntercept ? 1 : 0;
    for (const eps of [1e-2, 1e-4, 1e-6]) {
      const smoothObj = (b: number[]): number => {
        let loss = 0;
        for (let i = 0; i < n; i++) {
          const r = y[i] - smDot(D[i], b);
          // Smooth Huber-check approximation
          const sCheck = 0.5 * (Math.sqrt(r * r + eps * eps) + (2 * tau - 1) * r);
          loss += sCheck;
        }
        loss /= n;
        for (let j = startPen; j < p; j++) {
          loss +=
            regType === 'ridge'
              ? 0.5 * lambda * b[j] * b[j]
              : lambda * Math.sqrt(b[j] * b[j] + eps * eps);
        }
        return loss;
      };
      const opt = smBfgs(smoothObj, curBeta, { tol: 1e-7, maxIter });
      curBeta = opt.x;
      iterations += opt.iterations;
    }
    beta = curBeta;
  }

  const intercept = useIntercept ? beta[0] : 0;
  const coefficients = useIntercept ? beta.slice(1) : beta.slice();
  const fittedValues = smMatVec(D, beta);
  const residuals = y.map((yi, i) => yi - fittedValues[i]);
  const loss = pinballLoss(residuals, tau);

  return {
    coefficients,
    intercept,
    beta,
    quantile: tau,
    fittedValues,
    residuals,
    loss,
    iterations,
    predict(XnewInput) {
      const Xnew = smRequireMatrix('fitrqlinear.predict', XnewInput);
      const Dnew = useIntercept ? Xnew.map((row) => [1, ...row]) : Xnew.map((row) => [...row]);
      if (Dnew[0].length !== p) {
        throw new RangeError(
          `fitrqlinear.predict: expected ${pRaw} predictors, got ${Xnew[0].length}`
        );
      }
      return smMatVec(Dnew, beta);
    },
  };
}
