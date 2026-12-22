/**
 * Mathematica-compatible model specifications, nonlinear/nonparametric fitters,
 * time-series ARIMA, spatial variograms, predictive models, and LTI state-space
 * system models (Group M):
 *
 * - Spec constructors: `PolynomialModel`, `ExponentialModel`, `LogModel`,
 *   `PowerModel`, `PeriodicModel`, `FormulaModel`, `VariogramModel`
 * - Fitting & reporting: `ModelFit`, `FittedModel`, `ModelFitReport`,
 *   `ProbitModelFit`, `KernelModelFit`, `LocalModelFit`, `TimeSeriesModelFit`,
 *   `EstimatedVariogramModel`
 * - Predictive & system models: `DecisionTreeModel`, `NearestModel`,
 *   `PerceptronModel`, `SystemModel`
 *
 * @packageDocumentation
 */
import { eig } from '@danielsimonjr/mathts-matrix';
import { type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { fSF, normalQuantile, studentTTwoSidedP } from '../distribution-functions/cdf-quantile.js';
import {
  smBfgs,
  smDot,
  smInvertMatrix,
  smLstsq,
  smMatMul,
  smMatVec,
  smMean,
  smNorm2,
  smRequireFiniteScalar,
  smRequireMatrix,
  smRequirePositiveInt,
  smRequireVector,
  smSolveLinear,
  smStd,
  smTranspose,
} from './model-linalg.js';
import {
  type FitGlmOptions,
  type GeneralizedLinearModelObject,
  type LinearModelObject,
  type ModelAnovaRow,
  fitglm,
} from './regression-fitting.js';
import { coefCI } from './regression-inference.js';

// =============================================================================
// Model Specification Types (ExponentialModel, LogModel, PowerModel, ...)
// =============================================================================

/** Linear basis model specification. */
export interface LinearBasisModelSpec {
  /** Discriminator tag. */
  kind: 'PolynomialModel' | 'LogModel' | 'PeriodicModel' | 'FormulaModel';
  /** Human-readable model family name. */
  modelType: string;
  /** Linearity tag. */
  linear: true;
  /** Basis functions `phi_k(x)` evaluated at scalar `x`. */
  basis: ((x: number) => number)[];
  /** Parameter names corresponding to `basis`. */
  paramNames: string[];
  /** Optional input domain validator (e.g. `x > 0` for `LogModel`). */
  validateX?: (xs: readonly number[]) => void;
  /** Evaluate model at `x` with given parameters. */
  evaluate: (x: number, params: readonly number[]) => number;
  /** Fit this model specification directly to data. */
  fit: (data: ModelFitDataInput, opts?: ModelFitOptions) => FittedModelObject;
}

/** Nonlinear parametric model specification. */
export interface NonlinearModelSpec {
  /** Discriminator tag. */
  kind: 'ExponentialModel' | 'LogModel' | 'PowerModel' | 'PeriodicModel' | 'FormulaModel';
  /** Human-readable model family name. */
  modelType: string;
  /** Linearity tag. */
  linear: false;
  /** Parameter names. */
  paramNames: string[];
  /** Produce starting parameter values from `(xs, ys)`. */
  initialParams: (xs: readonly number[], ys: readonly number[]) => number[];
  /** Evaluate model at `x` with given parameters. */
  evaluate: (x: number, params: readonly number[]) => number;
  /** Optional input domain validator. */
  validateX?: (xs: readonly number[]) => void;
  /** Fit this model specification directly to data. */
  fit: (data: ModelFitDataInput, opts?: ModelFitOptions) => FittedModelObject;
}

/** Union of all parametric model specifications accepted by {@link ModelFit}. */
export type ParametricModelSpec = LinearBasisModelSpec | NonlinearModelSpec;

/** Data input accepted by {@link ModelFit}: `[[x, y], ...]` pairs or `{ x, y }`. */
export type ModelFitDataInput =
  readonly (readonly number[])[] | { x: ScientificVector; y: ScientificVector };

/** Options for {@link ModelFit}. */
export interface ModelFitOptions {
  /** Explicit starting parameter values for nonlinear models. */
  initialParams?: readonly number[];
  /** Convergence tolerance (default `1e-10`). */
  tol?: number;
  /** Maximum nonlinear iterations (default `200`). */
  maxIter?: number;
}

/** Fitted model object returned by {@link ModelFit} and {@link FittedModel}. */
export interface FittedModelObject {
  /** Discriminator tag. */
  kind: 'FittedModel';
  /** Model type label (e.g. `'PolynomialModel(2)'`, `'ExponentialModel'`). */
  modelType: string;
  /** Fitted parameter estimates (alias: `coefficients`). */
  parameters: number[];
  /** Alias for `parameters`. */
  coefficients: number[];
  /** Parameter names. */
  paramNames: string[];
  /** Standard errors of fitted parameters. */
  stderr: number[];
  /** t-statistics for fitted parameters. */
  tValues: number[];
  /** Two-sided p-values for fitted parameters. */
  pValues: number[];
  /** Parameter covariance matrix. */
  covb: number[][];
  /** Coefficient of determination `R^2`. */
  r2: number;
  /** Adjusted `R^2`. */
  adjR2: number;
  /** Residual sum of squares. */
  rss: number;
  /** Total sum of squares. */
  sst: number;
  /** Mean squared error `rss / dfResidual`. */
  mse: number;
  /** Root mean squared error `sqrt(mse)`. */
  rmse: number;
  /** Residual degrees of freedom `n - k`. */
  dfResidual: number;
  /** Number of observations `n`. */
  numObservations: number;
  /** Normal log-likelihood at MLE. */
  logLikelihood: number;
  /** Akaike Information Criterion. */
  aic: number;
  /** Bayesian Information Criterion. */
  bic: number;
  /** Fitted training values. */
  fittedValues: number[];
  /** Training residuals `y - fittedValues`. */
  residuals: number[];
  /** Predict at a scalar `x` or vector of `x` values. */
  predict: {
    (x: number): number;
    (x: ScientificVector): number[];
  };
  /** Compute `100*(1 - alpha)%` confidence intervals for parameters. */
  coefCI: (alpha?: number) => [number, number][];
  /** Generate a structured {@link ModelFitReportObject}. */
  report: (alpha?: number) => ModelFitReportObject;
}

/** Single parameter row inside {@link ModelFitReportObject}. */
export interface ModelReportParamRow {
  /** Parameter name. */
  name: string;
  /** Point estimate. */
  estimate: number;
  /** Standard error. */
  stderr: number;
  /** t- or z-statistic. */
  tStat: number;
  /** Two-sided p-value. */
  pValue: number;
  /** Confidence interval lower bound. */
  ciLower: number;
  /** Confidence interval upper bound. */
  ciUpper: number;
}

/** Structured diagnostic report returned by {@link ModelFitReport}. */
export interface ModelFitReportObject {
  /** Discriminator tag. */
  kind: 'ModelFitReport';
  /** Model type label. */
  modelType: string;
  /** Confidence level (`1 - alpha`). */
  confidenceLevel: number;
  /** Per-parameter estimate/SE/t/p/CI table. */
  parameterTable: ModelReportParamRow[];
  /** ANOVA / deviance table. */
  anovaTable: ModelAnovaRow[];
  /** Summary goodness-of-fit metrics. */
  goodnessOfFit: {
    r2?: number;
    adjR2?: number;
    rmse?: number;
    deviance?: number;
    logLikelihood: number;
    aic: number;
    bic: number;
    numObservations: number;
    dfResidual: number;
  };
  /** Five-number residual summary. */
  residualSummary: {
    min: number;
    q1: number;
    median: number;
    q3: number;
    max: number;
  };
  /** Human-readable text summary. */
  summary: string;
}

/** Probit regression model returned by {@link ProbitModelFit}. */
export interface ProbitModelFitObject extends GeneralizedLinearModelObject {
  /** Predict class probabilities `P(y = 1 | x)`. */
  predictProba: (Xnew: NativeMatrixInput<number[][]>) => number[];
  /** Predict binary labels (`0` or `1` at threshold `0.5`). */
  predictClass: (Xnew: NativeMatrixInput<number[][]>) => number[];
  /** Generate a {@link ModelFitReportObject}. */
  report: (alpha?: number) => ModelFitReportObject;
}

/** Supported smoothing kernels for {@link KernelModelFit}. */
export type SmoothingKernel =
  'gaussian' | 'epanechnikov' | 'tricube' | 'triangular' | 'uniform' | 'quartic';

/** Options for {@link KernelModelFit}. */
export interface KernelModelFitOptions {
  /** Kernel shape (default `'gaussian'`). */
  kernel?: SmoothingKernel;
  /** Positive bandwidth `h` (if omitted, selected via Silverman's rule or LOO-CV). */
  bandwidth?: number | 'silverman' | 'cv';
  /** Local polynomial order: `0` (Nadaraya–Watson, default) or `1` (local linear). */
  order?: 0 | 1;
}

/** Result of {@link KernelModelFit}. */
export interface KernelModelFitObject {
  /** Discriminator tag. */
  kind: 'KernelModelFit';
  /** Kernel function name. */
  kernel: SmoothingKernel;
  /** Selected bandwidth `h`. */
  bandwidth: number;
  /** Local order (`0` or `1`). */
  order: 0 | 1;
  /** Training fitted values. */
  fittedValues: number[];
  /** Training residuals `y - fittedValues`. */
  residuals: number[];
  /** Training `R^2`. */
  r2: number;
  /** Training MSE. */
  mse: number;
  /** Predict at new rows (`m x d`) or 1D vector (`m`). */
  predict: (Xnew: NativeMatrixInput<number[][]> | ScientificVector) => number[];
}

/** Options for {@link LocalModelFit} (LOESS / local polynomial regression). */
export interface LocalModelFitOptions {
  /** Fraction of observations in each local neighborhood in `(0, 1]` (default `0.75`). */
  span?: number;
  /** Local polynomial degree: `0`, `1` (default), or `2`. */
  degree?: 0 | 1 | 2;
  /** Number of bisquare robustness reweighting iterations (default `0`). */
  robustIters?: number;
}

/** Result of {@link LocalModelFit}. */
export interface LocalModelFitObject {
  /** Discriminator tag. */
  kind: 'LocalModelFit';
  /** Smoothing span used. */
  span: number;
  /** Local polynomial degree. */
  degree: 0 | 1 | 2;
  /** Fitted training values. */
  fittedValues: number[];
  /** Training residuals. */
  residuals: number[];
  /** Training `R^2`. */
  r2: number;
  /** Training MSE. */
  mse: number;
  /** Predict at new points (`m x d` or 1D vector). */
  predict: (Xnew: NativeMatrixInput<number[][]> | ScientificVector) => number[];
}

/** Options for {@link TimeSeriesModelFit} (AR / MA / ARMA / ARIMA). */
export interface TimeSeriesModelFitOptions {
  /** ARIMA order `[p, d, q]` (if omitted, automatically selected by `criterion`). */
  order?: [number, number, number];
  /** Family shorthand (`'AR'`, `'MA'`, `'ARMA'`, `'ARIMA'`). */
  family?: 'AR' | 'MA' | 'ARMA' | 'ARIMA';
  /** Information criterion for automatic order selection (`'aic'` default, or `'bic'`). */
  criterion?: 'aic' | 'bic';
  /** Maximum AR order during auto-selection (default `3`). */
  maxP?: number;
  /** Maximum MA order during auto-selection (default `2`). */
  maxQ?: number;
  /** Include constant mean / intercept term (default `true` when `d === 0`). */
  includeConstant?: boolean;
  /** Maximum BFGS iterations for MA/ARMA estimation (default `200`). */
  maxIter?: number;
}

/** Multi-step forecast result of {@link TimeSeriesModelFitObject}. */
export interface TimeSeriesModelForecastResult {
  /** Point forecasts (length `steps`). */
  mean: number[];
  /** Forecast error variances (length `steps`). */
  variance: number[];
  /** Lower `100*(1 - alpha)%` prediction bounds. */
  lower: number[];
  /** Upper `100*(1 - alpha)%` prediction bounds. */
  upper: number[];
}

/** Fitted ARIMA time-series model returned by {@link TimeSeriesModelFit}. */
export interface TimeSeriesModelFitObject {
  /** Discriminator tag. */
  kind: 'TimeSeriesModelFit';
  /** Fitted ARIMA order `[p, d, q]`. */
  order: [number, number, number];
  /** Autoregressive coefficients `phi_1..phi_p`. */
  ar: number[];
  /** Moving-average coefficients `theta_1..theta_q`. */
  ma: number[];
  /** Constant / mean term on the differenced series. */
  intercept: number;
  /** Estimated innovation variance `sigma^2`. */
  sigma2: number;
  /** Conditional Gaussian log-likelihood. */
  logLikelihood: number;
  /** Akaike Information Criterion. */
  aic: number;
  /** Bayesian Information Criterion. */
  bic: number;
  /** In-sample residuals on the differenced series. */
  residuals: number[];
  /** In-sample one-step-ahead fitted values on the original scale. */
  fittedValues: number[];
  /** Produce `steps`-step-ahead forecasts with `100*(1 - alpha)%` intervals. */
  forecast: (steps: number, alpha?: number) => TimeSeriesModelForecastResult;
  /** Shorthand returning point forecasts for `steps` steps ahead. */
  predict: (steps: number) => number[];
}

/** CART tree node inside {@link DecisionTreeModelObject}. */
export interface DecisionTreeNode {
  /** Whether this node is a terminal leaf. */
  isLeaf: boolean;
  /** Predicted numeric value or class label at this node. */
  value: number | string;
  /** Split feature index (internal nodes). */
  feature?: number;
  /** Split threshold `x[feature] <= threshold` (internal nodes). */
  threshold?: number;
  /** Left child (`<= threshold`). */
  left?: DecisionTreeNode;
  /** Right child (`> threshold`). */
  right?: DecisionTreeNode;
  /** Number of training samples reaching this node. */
  samples: number;
  /** Node impurity (MSE, Gini, or entropy). */
  impurity: number;
}

/** Options for {@link DecisionTreeModel}. */
export interface DecisionTreeOptions {
  /** `'regression'` or `'classification'` (auto-detected if omitted). */
  task?: 'regression' | 'classification';
  /** Maximum tree depth (default `10`). */
  maxDepth?: number;
  /** Minimum samples required to attempt a split (default `2`). */
  minSamplesSplit?: number;
  /** Minimum samples required in each child leaf (default `1`). */
  minSamplesLeaf?: number;
  /** Split impurity criterion (`'mse'` for regression; `'gini'` default or `'entropy'` for classification). */
  criterion?: 'mse' | 'gini' | 'entropy';
}

/** Fitted CART model returned by {@link DecisionTreeModel}. */
export interface DecisionTreeModelObject {
  /** Discriminator tag. */
  kind: 'DecisionTreeModel';
  /** Task mode (`'regression'` or `'classification'`). */
  task: 'regression' | 'classification';
  /** Root node of the fitted tree. */
  root: DecisionTreeNode;
  /** Actual depth of the fitted tree. */
  depth: number;
  /** Number of terminal leaf nodes. */
  numLeaves: number;
  /** Normalized impurity-reduction feature importances (sum to `1` if any split occurred). */
  featureImportances: number[];
  /** Predict target values or class labels for new rows. */
  predict: (Xnew: NativeMatrixInput<number[][]>) => (number | string)[];
  /** Evaluate R² (regression) or classification accuracy on test data. */
  score: (Xtest: NativeMatrixInput<number[][]>, ytest: readonly (number | string)[]) => number;
}

/** Distance metric for {@link NearestModel}. */
export type NearestMetric = 'euclidean' | 'manhattan' | 'chebyshev' | 'minkowski' | 'cosine';

/** Options for {@link NearestModel}. */
export interface NearestModelOptions {
  /** Number of nearest neighbors `k >= 1` (default `5`). */
  k?: number;
  /** `'regression'` or `'classification'` (auto-detected if omitted). */
  task?: 'regression' | 'classification';
  /** Distance metric (default `'euclidean'`). */
  metric?: NearestMetric;
  /** Minkowski exponent `p >= 1` when `metric === 'minkowski'` (default `2`). */
  p?: number;
  /** Neighbor weighting: `'uniform'` (default) or `'distance'` (inverse distance). */
  weights?: 'uniform' | 'distance';
}

/** Fitted k-NN model returned by {@link NearestModel}. */
export interface NearestModelObject {
  /** Discriminator tag. */
  kind: 'NearestModel';
  /** Number of neighbors `k`. */
  k: number;
  /** Task mode. */
  task: 'regression' | 'classification';
  /** Distance metric used. */
  metric: NearestMetric;
  /** Weighting scheme used. */
  weights: 'uniform' | 'distance';
  /** Predict target values or class labels for new rows. */
  predict: (Xnew: NativeMatrixInput<number[][]>) => (number | string)[];
  /** Return indices and distances of the `k` nearest training neighbors for each query row. */
  kneighbors: (
    Xnew: NativeMatrixInput<number[][]>,
    nNeighbors?: number
  ) => { indices: number[][]; distances: number[][] };
}

/** Options for {@link PerceptronModel}. */
export interface PerceptronOptions {
  /** Step size / learning rate (default `1`). */
  learningRate?: number;
  /** Maximum epochs over training data (default `1000`). */
  maxIter?: number;
  /** Fit intercept bias term (default `true`). */
  fitIntercept?: boolean;
  /** Use averaged perceptron weights for improved generalization (default `false`). */
  averaged?: boolean;
}

/** Fitted Rosenblatt perceptron model returned by {@link PerceptronModel}. */
export interface PerceptronModelObject {
  /** Discriminator tag. */
  kind: 'PerceptronModel';
  /** Weight matrix (`nModels x p`; 1 row for binary, `K` rows for one-vs-rest multiclass). */
  weights: number[][];
  /** Bias vector (length `nModels`). */
  bias: number[];
  /** Sorted distinct class labels. */
  classes: (number | string)[];
  /** Total epochs executed. */
  iterations: number;
  /** Whether training achieved zero mistakes before `maxIter`. */
  converged: boolean;
  /** Raw signed decision scores (`m x nModels`). */
  decisionFunction: (Xnew: NativeMatrixInput<number[][]>) => number[][];
  /** Predict class labels for new rows. */
  predict: (Xnew: NativeMatrixInput<number[][]>) => (number | string)[];
  /** Classification accuracy on `(Xtest, ytest)`. */
  score: (Xtest: NativeMatrixInput<number[][]>, ytest: readonly (number | string)[]) => number;
}

/** Theoretical variogram model families for {@link VariogramModel} and {@link EstimatedVariogramModel}. */
export type VariogramType =
  'spherical' | 'exponential' | 'gaussian' | 'linear' | 'power' | 'matern' | 'nugget';

/** Parameters for {@link VariogramModel}. */
export interface VariogramParams {
  /** Nugget effect `c0 >= 0` (discontinuity at `h -> 0+`, default `0`). */
  nugget?: number;
  /** Partial sill `c1 >= 0` (variance contribution, default `1`). */
  sill?: number;
  /** Range / scale parameter `a > 0` (default `1`). */
  range?: number;
  /** Exponent `alpha` in `(0, 2)` for `'power'` variogram (default `1`). */
  power?: number;
  /** Smoothness `nu` for `'matern'` variogram (`0.5`, `1.5`, or `2.5`; default `1.5`). */
  nu?: number;
}

/** Theoretical geostatistical variogram model returned by {@link VariogramModel}. */
export interface VariogramModelObject {
  /** Discriminator tag. */
  kind: 'VariogramModel';
  /** Variogram family name. */
  type: VariogramType;
  /** Nugget `c0`. */
  nugget: number;
  /** Partial sill `c1`. */
  sill: number;
  /** Range `a`. */
  range: number;
  /** Power exponent (for `'power'`). */
  power?: number;
  /** Smoothness (for `'matern'`). */
  nu?: number;
  /** Evaluate semivariance `gamma(h)` at lag distance(s) `h >= 0`. */
  evaluate: {
    (h: number): number;
    (h: ScientificVector): number[];
  };
  /** Evaluate spatial covariance `C(h) = (nugget + sill) - gamma(h)` for bounded models. */
  covariance: {
    (h: number): number;
    (h: ScientificVector): number[];
  };
}

/** Options for {@link EstimatedVariogramModel}. */
export interface EstimatedVariogramOptions {
  /** Theoretical variogram family to fit (default `'spherical'`). */
  type?: VariogramType;
  /** Number of distance lag bins (default `12`). */
  numLags?: number;
  /** Maximum lag distance (defaults to half the maximum pairwise distance). */
  maxLag?: number;
  /** Empirical estimator: `'matheron'` (classic, default) or `'cressie'` (robust). */
  estimator?: 'matheron' | 'cressie';
}

/** Fitted geostatistical variogram returned by {@link EstimatedVariogramModel}. */
export interface EstimatedVariogramModelObject {
  /** Discriminator tag. */
  kind: 'EstimatedVariogramModel';
  /** Fitted theoretical {@link VariogramModelObject}. */
  model: VariogramModelObject;
  /** Fitted variogram family. */
  type: VariogramType;
  /** Fitted nugget `c0`. */
  nugget: number;
  /** Fitted partial sill `c1`. */
  sill: number;
  /** Fitted range `a`. */
  range: number;
  /** Empirical bin mean lag distances. */
  lags: number[];
  /** Empirical semivariance per lag bin. */
  semivariance: number[];
  /** Number of point pairs in each lag bin. */
  pairCounts: number[];
  /** Weighted residual sum of squares of the variogram fit. */
  rss: number;
  /** Evaluate fitted semivariance `gamma(h)`. */
  evaluate: VariogramModelObject['evaluate'];
  /** Evaluate fitted covariance `C(h)`. */
  covariance: VariogramModelObject['covariance'];
}

/** State-space specification for {@link SystemModel}. */
export interface SystemModelSpec {
  /** State transition matrix `A` (`n x n`). */
  A: readonly (readonly number[])[];
  /** Input matrix `B` (`n x m`). */
  B: readonly (readonly number[])[];
  /** Output matrix `C` (`p x n`). */
  C: readonly (readonly number[])[];
  /** Feedthrough matrix `D` (`p x m`, optional, defaults to zeros). */
  D?: readonly (readonly number[])[];
  /** Sample time `Ts` (`> 0` for discrete-time, `0` or omitted for continuous-time). */
  sampleTime?: number;
}

/** Options for ARX identification via `SystemModel.fit`. */
export interface SystemModelFitOptions {
  /** Autoregressive output lag order `na >= 1` (default `1`). */
  na?: number;
  /** Exogenous input lag order `nb >= 1` (default `1`). */
  nb?: number;
  /** Sample time `Ts` (default `1`). */
  sampleTime?: number;
}

/** Linear time-invariant state-space system model returned by {@link SystemModel}. */
export interface SystemModelObject {
  /** Discriminator tag. */
  kind: 'SystemModel';
  /** State matrix `A` (`n x n`). */
  A: number[][];
  /** Input matrix `B` (`n x m`). */
  B: number[][];
  /** Output matrix `C` (`p x n`). */
  C: number[][];
  /** Feedthrough matrix `D` (`p x m`). */
  D: number[][];
  /** True for discrete-time systems (`sampleTime > 0`). */
  discrete: boolean;
  /** Sample period (`0` for continuous-time). */
  sampleTime: number;
  /** Simulate state and output trajectories for input sequence `u`. */
  simulate: (
    u: readonly number[] | readonly (readonly number[])[],
    x0?: readonly number[],
    dt?: number
  ) => { y: number[][]; x: number[][] };
  /** Unit step response over `steps` samples (for SISO or per-input). */
  stepResponse: (steps: number, dt?: number) => number[][];
  /** Unit impulse response over `steps` samples. */
  impulseResponse: (steps: number, dt?: number) => number[][];
  /** System poles (eigenvalues of `A`). */
  poles: () => { re: number; im: number }[];
  /** Whether all poles are strictly stable (`Re(p) < 0` continuous, `|p| < 1` discrete). */
  isStable: () => boolean;
  /** Steady-state DC gain matrix (`-C A^{-1} B + D` continuous, `C (I - A)^{-1} B + D` discrete). */
  dcGain: () => number[][];
}

// =============================================================================
// Internal helpers for ModelFit & nonlinear Gauss-Newton / LM
// =============================================================================

function unpackModelFitData(data: ModelFitDataInput, fn: string): { xs: number[]; ys: number[] } {
  if (typeof data !== 'object' || data === null) {
    throw new TypeError(`${fn}: data must be [[x, y], ...] pairs or { x, y }`);
  }
  if ('x' in data && 'y' in data) {
    const xs = smRequireVector(fn, data.x);
    const ys = smRequireVector(fn, data.y);
    if (xs.length !== ys.length) {
      throw new RangeError(`${fn}: x length (${xs.length}) must match y length (${ys.length})`);
    }
    return { xs, ys };
  }
  const mat = smRequireMatrix(fn, data);
  if (mat[0].length !== 2) {
    throw new RangeError(`${fn}: pair array must have 2 columns [x, y]`);
  }
  return {
    xs: mat.map((r) => r[0]),
    ys: mat.map((r) => r[1]),
  };
}

function buildFittedModelObject(
  modelType: string,
  params: number[],
  paramNames: string[],
  xs: number[],
  ys: number[],
  evaluate: (x: number, p: readonly number[]) => number,
  covb: number[][]
): FittedModelObject {
  const n = xs.length;
  const k = params.length;
  const fittedValues = xs.map((x) => evaluate(x, params));
  const residuals = ys.map((y, i) => y - fittedValues[i]);
  const rss = smDot(residuals, residuals);
  const yBar = smMean(ys);
  let sst = 0;
  for (let i = 0; i < n; i++) sst += (ys[i] - yBar) ** 2;

  const dfResidual = Math.max(1, n - k);
  const mse = rss / dfResidual;
  const rmse = Math.sqrt(mse);
  const r2 = sst > 0 ? 1 - rss / sst : 1;
  const adjR2 = n > k ? 1 - ((1 - r2) * (n - 1)) / dfResidual : r2;

  const stderr = covb.map((row, j) => Math.sqrt(Math.max(0, row[j])));
  const tValues = params.map((b, j) => (stderr[j] > 0 ? b / stderr[j] : NaN));
  const pValues = tValues.map((t) => (Number.isFinite(t) ? studentTTwoSidedP(t, dfResidual) : NaN));

  const s2Mle = Math.max(rss / n, 1e-300);
  const logLikelihood = -0.5 * (n * Math.log(2 * Math.PI * s2Mle) + n);
  const kAll = k + 1;
  const aic = -2 * logLikelihood + 2 * kAll;
  const bic = -2 * logLikelihood + kAll * Math.log(n);

  function predict(x: number): number;
  function predict(x: ScientificVector): number[];
  function predict(x: number | ScientificVector): number | number[] {
    if (typeof x === 'number') {
      smRequireFiniteScalar('FittedModel.predict', 'x', x);
      return evaluate(x, params);
    }
    const vec = smRequireVector('FittedModel.predict', x);
    return vec.map((v) => evaluate(v, params));
  }

  const obj: FittedModelObject = {
    kind: 'FittedModel',
    modelType,
    parameters: [...params],
    coefficients: [...params],
    paramNames: [...paramNames],
    stderr,
    tValues,
    pValues,
    covb,
    r2,
    adjR2,
    rss,
    sst,
    mse,
    rmse,
    dfResidual,
    numObservations: n,
    logLikelihood,
    aic,
    bic,
    fittedValues,
    residuals,
    predict,
    coefCI: (alpha = 0.05) => coefCI(obj, alpha),
    report: (alpha = 0.05) => ModelFitReport(obj, alpha),
  };
  return obj;
}

/** Damped Levenberg-Marquardt nonlinear least squares with central-difference Jacobian. */
function fitNonlinearLM(
  xs: number[],
  ys: number[],
  evaluate: (x: number, p: readonly number[]) => number,
  initParams: number[],
  tol: number,
  maxIter: number
): { params: number[]; jacobian: number[][] } {
  const n = xs.length;
  const k = initParams.length;
  let params = [...initParams];

  const evalRes = (p: readonly number[]): number[] => xs.map((x, i) => ys[i] - evaluate(x, p));
  const evalJac = (p: readonly number[]): number[][] => {
    const J: number[][] = Array.from({ length: n }, () => new Array<number>(k));
    const probe = [...p];
    for (let j = 0; j < k; j++) {
      const h = Math.max(1, Math.abs(p[j])) * 1e-6;
      probe[j] = p[j] + h;
      const fp = xs.map((x) => evaluate(x, probe));
      probe[j] = p[j] - h;
      const fm = xs.map((x) => evaluate(x, probe));
      probe[j] = p[j];
      for (let i = 0; i < n; i++) J[i][j] = (fp[i] - fm[i]) / (2 * h);
    }
    return J;
  };

  let res = evalRes(params);
  let cost = smDot(res, res);
  let damp = 1e-3;

  for (let iter = 0; iter < maxIter; iter++) {
    const J = evalJac(params);
    const Jt = smTranspose(J);
    const JtJ = smMatMul(Jt, J);
    const Jtr = smMatVec(Jt, res);

    // Check gradient norm
    let maxGrad = 0;
    for (let j = 0; j < k; j++) maxGrad = Math.max(maxGrad, Math.abs(Jtr[j]));
    if (maxGrad < tol) break;

    let accepted = false;
    for (let attempt = 0; attempt < 20; attempt++) {
      const A = JtJ.map((row, a) => row.map((v, b) => (a === b ? v + damp * Math.max(v, 1) : v)));
      let delta: number[];
      try {
        delta = smSolveLinear(A, Jtr, 'ModelFit');
      } catch {
        damp *= 10;
        continue;
      }
      const cand = params.map((v, j) => v + delta[j]);
      if (cand.some((v) => !Number.isFinite(v))) {
        damp *= 10;
        continue;
      }
      const candRes = evalRes(cand);
      const candCost = smDot(candRes, candRes);
      if (Number.isFinite(candCost) && candCost < cost) {
        const relStep = smNorm2(delta) / Math.max(1, smNorm2(params));
        params = cand;
        res = candRes;
        cost = candCost;
        damp = Math.max(damp * 0.3, 1e-12);
        accepted = true;
        if (relStep < tol) return { params, jacobian: evalJac(params) };
        break;
      }
      damp *= 5;
    }
    if (!accepted) break;
  }

  return { params, jacobian: evalJac(params) };
}

// =============================================================================
// 1. Model Spec Constructors (Polynomial, Exponential, Log, Power, Periodic, Formula)
// =============================================================================

/**
 * Polynomial model specification `y = c_0 + c_1 x + ... + c_d x^d` for {@link ModelFit}.
 *
 * @param degree - Non-negative integer polynomial degree (default `2`)
 * @returns {@link LinearBasisModelSpec}
 *
 * @example
 * ModelFit([[0, 1], [1, 3], [2, 7], [3, 13]], PolynomialModel(2)).parameters // [1, 1, 1]
 */
export function PolynomialModel(degree = 2): LinearBasisModelSpec {
  if (typeof degree !== 'number' || !Number.isInteger(degree) || degree < 0) {
    throw new RangeError('PolynomialModel: degree must be a non-negative integer');
  }
  const basis: ((x: number) => number)[] = Array.from(
    { length: degree + 1 },
    (_, k) => (x: number) => (k === 0 ? 1 : Math.pow(x, k))
  );
  const paramNames = Array.from({ length: degree + 1 }, (_, k) => `c${k}`);
  const spec: LinearBasisModelSpec = {
    kind: 'PolynomialModel',
    modelType: `PolynomialModel(${degree})`,
    linear: true,
    basis,
    paramNames,
    evaluate: (x, p) => {
      let acc = 0;
      for (let k = p.length - 1; k >= 0; k--) acc = acc * x + p[k];
      return acc;
    },
    fit: (data, opts) => ModelFit(data, spec, opts),
  };
  return spec;
}

/**
 * Exponential model specification `y = a * exp(b * x)` (or `a * exp(b * x) + c` when
 * `offset: true`) for {@link ModelFit}.
 *
 * @param options - `{ offset?: boolean }` (default `false`)
 * @returns {@link NonlinearModelSpec}
 */
export function ExponentialModel(options: { offset?: boolean } = {}): NonlinearModelSpec {
  const withOffset = options.offset === true;
  const spec: NonlinearModelSpec = {
    kind: 'ExponentialModel',
    modelType: withOffset ? 'ExponentialModel(offset)' : 'ExponentialModel',
    linear: false,
    paramNames: withOffset ? ['a', 'b', 'c'] : ['a', 'b'],
    initialParams: (xs, ys) => {
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      const c0 = withOffset ? minY - 0.1 * Math.max(maxY - minY, 1) : 0;
      const shifted = ys.map((y) => y - c0);
      const posIdx = shifted.map((v, i) => (v > 0 ? i : -1)).filter((i) => i >= 0);
      if (posIdx.length >= 2) {
        const D = posIdx.map((i) => [1, xs[i]]);
        const logY = posIdx.map((i) => Math.log(shifted[i]));
        const sol = smLstsq(D, logY);
        const a0 = Math.exp(Math.max(-20, Math.min(20, sol[0])));
        const b0 = Math.max(-20, Math.min(20, sol[1]));
        return withOffset ? [a0, b0, c0] : [a0, b0];
      }
      return withOffset ? [1, 0.1, c0] : [1, 0.1];
    },
    evaluate: (x, p) => {
      const expTerm = Math.exp(Math.max(-500, Math.min(500, p[1] * x)));
      return withOffset ? p[0] * expTerm + p[2] : p[0] * expTerm;
    },
    fit: (data, opts) => ModelFit(data, spec, opts),
  };
  return spec;
}

/**
 * Logarithmic model specification `y = a + b * ln(x)` (or `a + b * ln(x + c)` when
 * `shifted: true`) for {@link ModelFit}.
 *
 * @param options - `{ shifted?: boolean }` (default `false`)
 * @returns {@link LinearBasisModelSpec} or {@link NonlinearModelSpec}
 */
export function LogModel(
  options: { shifted?: boolean } = {}
): LinearBasisModelSpec | NonlinearModelSpec {
  if (options.shifted === true) {
    const nlSpec: NonlinearModelSpec = {
      kind: 'LogModel',
      modelType: 'LogModel(shifted)',
      linear: false,
      paramNames: ['a', 'b', 'c'],
      initialParams: (xs, ys) => {
        const minX = Math.min(...xs);
        const c0 = minX <= 0 ? 1 - minX : 0.1;
        const D = xs.map((x) => [1, Math.log(Math.max(x + c0, 1e-6))]);
        const sol = smLstsq(D, ys);
        return [sol[0], sol[1], c0];
      },
      evaluate: (x, p) => p[0] + p[1] * Math.log(Math.max(x + p[2], 1e-12)),
      fit: (data, opts) => ModelFit(data, nlSpec, opts),
    };
    return nlSpec;
  }
  const spec: LinearBasisModelSpec = {
    kind: 'LogModel',
    modelType: 'LogModel',
    linear: true,
    basis: [() => 1, (x) => Math.log(x)],
    paramNames: ['a', 'b'],
    validateX: (xs) => {
      if (xs.some((x) => !(x > 0))) {
        throw new RangeError('LogModel: x values must be strictly positive');
      }
    },
    evaluate: (x, p) => p[0] + p[1] * Math.log(x),
    fit: (data, opts) => ModelFit(data, spec, opts),
  };
  return spec;
}

/**
 * Power-law model specification `y = a * x^b` (or `a * x^b + c` when `offset: true`)
 * for {@link ModelFit}.
 *
 * @param options - `{ offset?: boolean }` (default `false`)
 * @returns {@link NonlinearModelSpec}
 */
export function PowerModel(options: { offset?: boolean } = {}): NonlinearModelSpec {
  const withOffset = options.offset === true;
  const spec: NonlinearModelSpec = {
    kind: 'PowerModel',
    modelType: withOffset ? 'PowerModel(offset)' : 'PowerModel',
    linear: false,
    paramNames: withOffset ? ['a', 'b', 'c'] : ['a', 'b'],
    validateX: (xs) => {
      if (xs.some((x) => !(x > 0))) {
        throw new RangeError('PowerModel: x values must be strictly positive');
      }
    },
    initialParams: (xs, ys) => {
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      const c0 = withOffset ? minY - 0.1 * Math.max(maxY - minY, 1) : 0;
      const posIdx = ys.map((y, i) => (y - c0 > 0 ? i : -1)).filter((i) => i >= 0);
      if (posIdx.length >= 2) {
        const D = posIdx.map((i) => [1, Math.log(xs[i])]);
        const logY = posIdx.map((i) => Math.log(ys[i] - c0));
        const sol = smLstsq(D, logY);
        return withOffset ? [Math.exp(sol[0]), sol[1], c0] : [Math.exp(sol[0]), sol[1]];
      }
      return withOffset ? [1, 1, c0] : [1, 1];
    },
    evaluate: (x, p) => {
      const term = p[0] * Math.pow(x, p[1]);
      return withOffset ? term + p[2] : term;
    },
    fit: (data, opts) => ModelFit(data, spec, opts),
  };
  return spec;
}

/**
 * Periodic Fourier harmonic model specification
 * `y = a0 + sum_{k=1}^H (a_k cos(k * omega * x) + b_k sin(k * omega * x))`
 * for {@link ModelFit}.
 *
 * @param options - `{ harmonics?: number, period?: number, omega?: number }` (default `harmonics = 1`, `period = 2*pi`)
 * @returns {@link LinearBasisModelSpec}
 */
export function PeriodicModel(
  options: { harmonics?: number; period?: number; omega?: number } = {}
): LinearBasisModelSpec {
  const harmonics = options.harmonics ?? 1;
  smRequirePositiveInt('PeriodicModel', 'harmonics', harmonics);
  let omega: number;
  if (options.omega !== undefined) {
    omega = smRequireFiniteScalar('PeriodicModel', 'omega', options.omega);
    if (!(omega > 0)) throw new RangeError('PeriodicModel: omega must be positive');
  } else {
    const period = smRequireFiniteScalar('PeriodicModel', 'period', options.period ?? 2 * Math.PI);
    if (!(period > 0)) throw new RangeError('PeriodicModel: period must be positive');
    omega = (2 * Math.PI) / period;
  }

  const basis: ((x: number) => number)[] = [() => 1];
  const paramNames: string[] = ['a0'];
  for (let k = 1; k <= harmonics; k++) {
    const kw = k * omega;
    basis.push((x: number) => Math.cos(kw * x));
    basis.push((x: number) => Math.sin(kw * x));
    paramNames.push(`a${k}`, `b${k}`);
  }

  const spec: LinearBasisModelSpec = {
    kind: 'PeriodicModel',
    modelType: `PeriodicModel(harmonics=${harmonics})`,
    linear: true,
    basis,
    paramNames,
    evaluate: (x, p) => {
      let acc = 0;
      for (let j = 0; j < basis.length; j++) acc += p[j] * basis[j](x);
      return acc;
    },
    fit: (data, opts) => ModelFit(data, spec, opts),
  };
  return spec;
}

/** Input configuration for {@link FormulaModel}. */
export type FormulaModelInput =
  | {
      /** Linear basis functions `phi_k(x)`. */
      basis: readonly ((x: number) => number)[];
      /** Optional parameter names. */
      paramNames?: readonly string[];
      /** Optional label. */
      name?: string;
    }
  | {
      /** Nonlinear parametric function `f(x, params)`. */
      evaluate: (x: number, params: readonly number[]) => number;
      /** Initial parameter guess. */
      initialParams: readonly number[];
      /** Optional parameter names. */
      paramNames?: readonly string[];
      /** Optional label. */
      name?: string;
    };

/**
 * Custom linear-basis or nonlinear parametric model specification for {@link ModelFit}.
 *
 * @param config - Basis array or `{ evaluate, initialParams }` specification
 * @returns {@link ParametricModelSpec}
 */
export function FormulaModel(config: FormulaModelInput): ParametricModelSpec {
  if (typeof config !== 'object' || config === null) {
    throw new TypeError('FormulaModel: expected a basis or { evaluate, initialParams } object');
  }
  if ('basis' in config) {
    if (!Array.isArray(config.basis) || config.basis.length === 0) {
      throw new RangeError('FormulaModel: basis must be a non-empty array of functions');
    }
    const basis = [...config.basis];
    const paramNames =
      config.paramNames && config.paramNames.length === basis.length
        ? [...config.paramNames]
        : basis.map((_, j) => `p${j}`);
    const spec: LinearBasisModelSpec = {
      kind: 'FormulaModel',
      modelType: config.name ?? 'FormulaModel(linear)',
      linear: true,
      basis,
      paramNames,
      evaluate: (x, p) => {
        let acc = 0;
        for (let j = 0; j < basis.length; j++) acc += p[j] * basis[j](x);
        return acc;
      },
      fit: (data, opts) => ModelFit(data, spec, opts),
    };
    return spec;
  }
  if (typeof config.evaluate !== 'function' || !Array.isArray(config.initialParams)) {
    throw new TypeError(
      'FormulaModel: nonlinear spec requires evaluate function and initialParams'
    );
  }
  const init = smRequireVector('FormulaModel', config.initialParams);
  const paramNames =
    config.paramNames && config.paramNames.length === init.length
      ? [...config.paramNames]
      : init.map((_, j) => `p${j}`);
  const evalFn = config.evaluate;
  const spec: NonlinearModelSpec = {
    kind: 'FormulaModel',
    modelType: config.name ?? 'FormulaModel(nonlinear)',
    linear: false,
    paramNames,
    initialParams: () => [...init],
    evaluate: evalFn,
    fit: (data, opts) => ModelFit(data, spec, opts),
  };
  return spec;
}

// =============================================================================
// 2. ModelFit, FittedModel, ModelFitReport
// =============================================================================

/** String model shorthand accepted by {@link ModelFit}. */
export type ModelFitShorthand =
  'linear' | 'polynomial' | 'quadratic' | 'cubic' | 'exponential' | 'log' | 'power' | 'periodic';

function resolveModelSpec(spec: ParametricModelSpec | ModelFitShorthand): ParametricModelSpec {
  if (typeof spec === 'string') {
    switch (spec) {
      case 'linear':
        return PolynomialModel(1);
      case 'polynomial':
      case 'quadratic':
        return PolynomialModel(2);
      case 'cubic':
        return PolynomialModel(3);
      case 'exponential':
        return ExponentialModel();
      case 'log':
        return LogModel();
      case 'power':
        return PowerModel();
      case 'periodic':
        return PeriodicModel();
      default:
        throw new TypeError(`ModelFit: unknown model shorthand ${JSON.stringify(spec)}`);
    }
  }
  if (typeof spec !== 'object' || spec === null || typeof spec.evaluate !== 'function') {
    throw new TypeError('ModelFit: expected a ParametricModelSpec or model shorthand string');
  }
  return spec;
}

/**
 * Unified parametric model fitter (`ModelFit`), accepting `[[x, y], ...]` pairs or `{ x, y }`
 * and any model spec (`PolynomialModel`, `ExponentialModel`, `LogModel`, `PowerModel`,
 * `PeriodicModel`, `FormulaModel`, or string shorthand).
 *
 * Fits linear-in-parameters specs via exact QR/OLS and nonlinear specs via damped
 * Levenberg–Marquardt, returning a {@link FittedModelObject} with standard errors,
 * t/p-values, R², AIC/BIC, `.predict()`, `.coefCI()`, and `.report()`.
 *
 * @param data - `[[x, y], ...]` pairs or `{ x, y }`
 * @param spec - Model specification (default `'linear'`)
 * @param options - Optional {@link ModelFitOptions}
 * @returns {@link FittedModelObject}
 *
 * @example
 * const fit = ModelFit([[1, 2.718], [2, 7.389], [3, 20.086]], ExponentialModel());
 * fit.parameters // ~[1, 1]
 */
export function ModelFit(
  data: ModelFitDataInput,
  spec: ParametricModelSpec | ModelFitShorthand = 'linear',
  options: ModelFitOptions = {}
): FittedModelObject {
  const { xs, ys } = unpackModelFitData(data, 'ModelFit');
  const resolved = resolveModelSpec(spec);
  if (resolved.validateX) resolved.validateX(xs);

  const n = xs.length;
  const k = resolved.paramNames.length;
  if (n < k) {
    throw new RangeError(`ModelFit: need at least ${k} observations for ${resolved.modelType}`);
  }

  if (resolved.linear) {
    const D: number[][] = xs.map((x) => resolved.basis.map((fn) => fn(x)));
    const params = smLstsq(D, ys);
    const resid = ys.map((y, i) => y - smDot(D[i], params));
    const rss = smDot(resid, resid);
    const mse = rss / Math.max(1, n - k);
    const DtD = smMatMul(smTranspose(D), D);
    for (let j = 0; j < k; j++) DtD[j][j] += 1e-15;
    const covb = smInvertMatrix(DtD, 'ModelFit').map((row) => row.map((v) => v * mse));
    return buildFittedModelObject(
      resolved.modelType,
      params,
      resolved.paramNames,
      xs,
      ys,
      resolved.evaluate,
      covb
    );
  }

  const init = options.initialParams
    ? smRequireVector('ModelFit', options.initialParams)
    : resolved.initialParams(xs, ys);
  if (init.length !== k) {
    throw new RangeError(`ModelFit: initialParams length (${init.length}) must equal ${k}`);
  }
  const tol = options.tol ?? 1e-10;
  const maxIter = options.maxIter ?? 200;
  const { params, jacobian } = fitNonlinearLM(xs, ys, resolved.evaluate, init, tol, maxIter);

  const resid = ys.map((y, i) => y - resolved.evaluate(xs[i], params));
  const rss = smDot(resid, resid);
  const mse = rss / Math.max(1, n - k);
  const JtJ = smMatMul(smTranspose(jacobian), jacobian);
  for (let j = 0; j < k; j++) JtJ[j][j] += 1e-12;
  const covb = smInvertMatrix(JtJ, 'ModelFit').map((row) => row.map((v) => v * mse));

  return buildFittedModelObject(
    resolved.modelType,
    params,
    resolved.paramNames,
    xs,
    ys,
    resolved.evaluate,
    covb
  );
}

/**
 * Construct or fit a {@link FittedModelObject} directly (`FittedModel(data, spec, opts?)` or
 * wrapping an existing {@link FittedModelObject}).
 *
 * @param dataOrModel - Data pairs / `{ x, y }`, or an existing {@link FittedModelObject}
 * @param spec - Model specification (when fitting data)
 * @param options - Optional {@link ModelFitOptions}
 * @returns {@link FittedModelObject}
 */
export function FittedModel(
  dataOrModel: ModelFitDataInput | FittedModelObject,
  spec?: ParametricModelSpec | ModelFitShorthand,
  options?: ModelFitOptions
): FittedModelObject {
  if (
    typeof dataOrModel === 'object' &&
    dataOrModel !== null &&
    !Array.isArray(dataOrModel) &&
    'kind' in dataOrModel &&
    dataOrModel.kind === 'FittedModel'
  ) {
    return dataOrModel;
  }
  return ModelFit(dataOrModel as ModelFitDataInput, spec ?? 'linear', options);
}

/** Any regression model supported by {@link ModelFitReport}. */
export type ReportableModel = FittedModelObject | LinearModelObject | GeneralizedLinearModelObject;

function quantileSorted(sorted: readonly number[], q: number): number {
  const n = sorted.length;
  if (n === 0) return NaN;
  const pos = q * (n - 1);
  const lo = Math.floor(pos);
  const hi = Math.min(n - 1, lo + 1);
  return sorted[lo] + (pos - lo) * (sorted[hi] - sorted[lo]);
}

/**
 * Generate a structured diagnostic summary report (`ModelFitReport`) from any fitted
 * regression model (`FittedModel`, `LinearModel`, `GeneralizedLinearModel`, `ProbitModelFit`).
 *
 * @param model - Fitted regression model
 * @param alpha - Significance level for parameter confidence intervals (default `0.05`)
 * @returns {@link ModelFitReportObject}
 */
export function ModelFitReport(model: ReportableModel, alpha = 0.05): ModelFitReportObject {
  if (typeof model !== 'object' || model === null || !('kind' in model)) {
    throw new TypeError(
      'ModelFitReport: expected a FittedModel, LinearModel, or GeneralizedLinearModel'
    );
  }
  const aVal = smRequireFiniteScalar('ModelFitReport', 'alpha', alpha);
  if (!(aVal > 0 && aVal < 1)) {
    throw new RangeError('ModelFitReport: alpha must lie strictly in (0, 1)');
  }

  const cis = coefCI(model, aVal);
  const names = model.kind === 'FittedModel' ? model.paramNames : model.varNames;
  const modelType =
    model.kind === 'FittedModel'
      ? model.modelType
      : model.kind === 'LinearModel'
        ? 'LinearModel'
        : `GeneralizedLinearModel(${model.family}, ${model.link})`;

  const parameterTable: ModelReportParamRow[] = model.coefficients.map((est, j) => ({
    name: names[j] ?? `b${j}`,
    estimate: est,
    stderr: model.stderr[j],
    tStat: model.tValues[j],
    pValue: model.pValues[j],
    ciLower: cis[j][0],
    ciUpper: cis[j][1],
  }));

  let anovaTable: ModelAnovaRow[];
  if (model.kind === 'FittedModel') {
    const dfModel = Math.max(1, model.parameters.length - 1);
    const ssr = Math.max(0, model.sst - model.rss);
    const msModel = ssr / dfModel;
    const fStat = model.mse > 0 ? msModel / model.mse : ssr > 0 ? Infinity : NaN;
    const fP = Number.isFinite(fStat) ? fSF(fStat, dfModel, model.dfResidual) : NaN;
    anovaTable = [
      { source: 'Model', df: dfModel, ss: ssr, ms: msModel, fStat, pValue: fP },
      { source: 'Residual', df: model.dfResidual, ss: model.rss, ms: model.mse },
      {
        source: 'Total',
        df: model.numObservations - 1,
        ss: model.sst,
        ms: model.sst / Math.max(1, model.numObservations - 1),
      },
    ];
  } else {
    anovaTable = model.anova();
  }

  const sortedRes = [...model.residuals].sort((a, b) => a - b);
  const residualSummary = {
    min: sortedRes[0] ?? NaN,
    q1: quantileSorted(sortedRes, 0.25),
    median: quantileSorted(sortedRes, 0.5),
    q3: quantileSorted(sortedRes, 0.75),
    max: sortedRes[sortedRes.length - 1] ?? NaN,
  };

  const goodnessOfFit = {
    ...(model.kind === 'FittedModel' || model.kind === 'LinearModel'
      ? { r2: model.r2, adjR2: model.adjR2, rmse: model.rmse }
      : { deviance: model.deviance }),
    logLikelihood: model.logLikelihood,
    aic: model.aic,
    bic: model.bic,
    numObservations: model.numObservations,
    dfResidual: model.dfResidual,
  };

  const header = `${modelType} (n=${model.numObservations}, df=${model.dfResidual}, AIC=${model.aic.toFixed(4)}, BIC=${model.bic.toFixed(4)})`;
  const rows = parameterTable.map(
    (r) =>
      `  ${r.name}: est=${r.estimate.toFixed(6)}, se=${r.stderr.toFixed(6)}, t=${r.tStat.toFixed(4)}, p=${r.pValue.toExponential(3)}`
  );
  const summary = [header, ...rows].join('\n');

  return {
    kind: 'ModelFitReport',
    modelType,
    confidenceLevel: 1 - aVal,
    parameterTable,
    anovaTable,
    goodnessOfFit,
    residualSummary,
    summary,
  };
}

// =============================================================================
// 3. ProbitModelFit
// =============================================================================

/**
 * Fit a binomial probit regression model `P(y = 1 | x) = Phi(X * beta)`,
 * matching Mathematica `ProbitModelFit`.
 *
 * @param XInput - Predictor matrix (`n x p`)
 * @param yInput - Binary (`0`/`1`) or proportion response vector (`n`)
 * @param options - Optional GLM options (`intercept`, `weights`, `offset`, `trials`, `tol`, `maxIter`)
 * @returns {@link ProbitModelFitObject}
 *
 * @example
 * const m = ProbitModelFit([[-2], [-1], [0], [1], [2]], [0, 0, 0, 1, 1]);
 * m.predictProba([[2]]) // close to 1
 */
export function ProbitModelFit(
  XInput: NativeMatrixInput<number[][]>,
  yInput: ScientificVector,
  options: Omit<FitGlmOptions, 'distribution' | 'family' | 'link'> = {}
): ProbitModelFitObject {
  const mdl = fitglm(XInput, yInput, {
    ...options,
    distribution: 'binomial',
    link: 'probit',
  });
  const probitObj: ProbitModelFitObject = {
    ...mdl,
    predictProba: (Xnew) => mdl.predict(Xnew),
    predictClass: (Xnew) => mdl.predict(Xnew).map((p) => (p >= 0.5 ? 1 : 0)),
    report: (alpha = 0.05) => ModelFitReport(mdl, alpha),
  };
  return probitObj;
}

// =============================================================================
// 4. KernelModelFit (Nadaraya-Watson & Local Linear Kernel Regression)
// =============================================================================

function evalSmoothingKernel(kernel: SmoothingKernel, u: number): number {
  const a = Math.abs(u);
  switch (kernel) {
    case 'gaussian':
      return Math.exp(-0.5 * u * u) / Math.sqrt(2 * Math.PI);
    case 'epanechnikov':
      return a < 1 ? 0.75 * (1 - u * u) : 0;
    case 'tricube':
      return a < 1 ? (70 / 81) * Math.pow(1 - a * a * a, 3) : 0;
    case 'triangular':
      return a < 1 ? 1 - a : 0;
    case 'uniform':
      return a <= 1 ? 0.5 : 0;
    case 'quartic':
      return a < 1 ? (15 / 16) * (1 - u * u) ** 2 : 0;
    default:
      throw new TypeError(`KernelModelFit: unknown kernel ${JSON.stringify(kernel)}`);
  }
}

function normalizePredictors(
  XInput: NativeMatrixInput<number[][]> | ScientificVector,
  fn: string
): number[][] {
  if (Array.isArray(XInput) && XInput.length > 0 && typeof XInput[0] === 'number') {
    const v = smRequireVector(fn, XInput);
    return v.map((val) => [val]);
  }
  return smRequireMatrix(fn, XInput);
}

function kernelPredictPoint(
  X: number[][],
  y: number[],
  query: readonly number[],
  h: number,
  kernel: SmoothingKernel,
  order: 0 | 1,
  excludeIdx = -1
): number {
  const n = X.length;
  const d = X[0].length;
  const w = new Array<number>(n);
  let wSum = 0;
  for (let i = 0; i < n; i++) {
    if (i === excludeIdx) {
      w[i] = 0;
      continue;
    }
    let dist2 = 0;
    for (let j = 0; j < d; j++) {
      const diff = (X[i][j] - query[j]) / h;
      dist2 += diff * diff;
    }
    const wi = evalSmoothingKernel(kernel, Math.sqrt(dist2));
    w[i] = wi;
    wSum += wi;
  }

  if (wSum <= 1e-15) {
    // Fallback to nearest neighbor
    let bestI = 0;
    let bestD = Infinity;
    for (let i = 0; i < n; i++) {
      if (i === excludeIdx) continue;
      let dist2 = 0;
      for (let j = 0; j < d; j++) dist2 += (X[i][j] - query[j]) ** 2;
      if (dist2 < bestD) {
        bestD = dist2;
        bestI = i;
      }
    }
    return y[bestI];
  }

  if (order === 0) {
    let wy = 0;
    for (let i = 0; i < n; i++) wy += w[i] * y[i];
    return wy / wSum;
  }

  // Local linear regression centered at query: min sum w_i (y_i - b0 - (x_i - q)^T b1)^2
  const p = d + 1;
  const A: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  const rhs = new Array<number>(p).fill(0);
  for (let i = 0; i < n; i++) {
    const wi = w[i];
    if (wi === 0) continue;
    const row = [1, ...X[i].map((v, j) => v - query[j])];
    for (let a = 0; a < p; a++) {
      const wa = wi * row[a];
      for (let b = 0; b < p; b++) A[a][b] += wa * row[b];
      rhs[a] += wa * y[i];
    }
  }
  for (let a = 0; a < p; a++) A[a][a] += 1e-10;
  try {
    return smSolveLinear(A, rhs, 'KernelModelFit')[0];
  } catch {
    let wy = 0;
    for (let i = 0; i < n; i++) wy += w[i] * y[i];
    return wy / wSum;
  }
}

/**
 * Nonparametric kernel regression (`KernelModelFit`), supporting Nadaraya–Watson (`order: 0`)
 * and local linear (`order: 1`) estimators with selectable smoothing kernels and automatic
 * Silverman or leave-one-out CV bandwidth selection.
 *
 * @param XInput - Predictor matrix (`n x d`) or 1D vector (`n`)
 * @param yInput - Response vector (`n`)
 * @param options - Optional {@link KernelModelFitOptions}
 * @returns {@link KernelModelFitObject}
 */
export function KernelModelFit(
  XInput: NativeMatrixInput<number[][]> | ScientificVector,
  yInput: ScientificVector,
  options: KernelModelFitOptions = {}
): KernelModelFitObject {
  const X = normalizePredictors(XInput, 'KernelModelFit');
  const y = smRequireVector('KernelModelFit', yInput);
  const n = X.length;
  const d = X[0].length;
  if (y.length !== n) {
    throw new RangeError(`KernelModelFit: y length (${y.length}) must match X rows (${n})`);
  }
  if (n < 2) throw new RangeError('KernelModelFit: need at least 2 observations');

  const kernel = options.kernel ?? 'gaussian';
  // Validate kernel name early
  evalSmoothingKernel(kernel, 0);
  const order = options.order ?? 0;
  if (order !== 0 && order !== 1) {
    throw new RangeError('KernelModelFit: order must be 0 or 1');
  }

  // Silverman rule-of-thumb baseline bandwidth
  let avgStd = 0;
  for (let j = 0; j < d; j++)
    avgStd += smStd(
      X.map((r) => r[j]),
      1
    );
  avgStd = Math.max(avgStd / d, 1e-3);
  const silvermanH = 1.06 * avgStd * Math.pow(n, -1 / (d + 4));

  let h: number;
  if (typeof options.bandwidth === 'number') {
    h = smRequireFiniteScalar('KernelModelFit', 'bandwidth', options.bandwidth);
    if (!(h > 0)) throw new RangeError('KernelModelFit: bandwidth must be positive');
  } else if (options.bandwidth === 'cv') {
    // Grid search over log-spaced bandwidth multipliers by LOO-CV MSE
    let bestH = silvermanH;
    let bestErr = Infinity;
    for (let g = -6; g <= 6; g++) {
      const candH = silvermanH * Math.pow(1.4, g);
      let err = 0;
      for (let i = 0; i < n; i++) {
        const pred = kernelPredictPoint(X, y, X[i], candH, kernel, order, i);
        err += (y[i] - pred) ** 2;
      }
      if (err < bestErr) {
        bestErr = err;
        bestH = candH;
      }
    }
    h = bestH;
  } else {
    h = silvermanH;
  }

  const predict = (XnewInput: NativeMatrixInput<number[][]> | ScientificVector): number[] => {
    const Xnew = normalizePredictors(XnewInput, 'KernelModelFit.predict');
    if (Xnew[0].length !== d) {
      throw new RangeError(
        `KernelModelFit.predict: expected ${d} predictors, got ${Xnew[0].length}`
      );
    }
    return Xnew.map((row) => kernelPredictPoint(X, y, row, h, kernel, order));
  };

  const fittedValues = predict(X);
  const residuals = y.map((yi, i) => yi - fittedValues[i]);
  const rss = smDot(residuals, residuals);
  const yBar = smMean(y);
  let sst = 0;
  for (let i = 0; i < n; i++) sst += (y[i] - yBar) ** 2;

  return {
    kind: 'KernelModelFit',
    kernel,
    bandwidth: h,
    order,
    fittedValues,
    residuals,
    r2: sst > 0 ? 1 - rss / sst : 1,
    mse: rss / n,
    predict,
  };
}

// =============================================================================
// 5. LocalModelFit (LOESS / Local Polynomial Regression)
// =============================================================================

function localPolyRow(diff: readonly number[], degree: 0 | 1 | 2): number[] {
  if (degree === 0) return [1];
  if (degree === 1) return [1, ...diff];
  const out = [1, ...diff];
  for (let j = 0; j < diff.length; j++) out.push(diff[j] * diff[j]);
  for (let i = 0; i < diff.length; i++) {
    for (let j = i + 1; j < diff.length; j++) out.push(diff[i] * diff[j]);
  }
  return out;
}

/**
 * Locally weighted polynomial regression (`LocalModelFit` / LOESS, Cleveland 1979)
 * with tricube neighborhood weights and optional bisquare robustness iterations.
 *
 * @param XInput - Predictor matrix (`n x d`) or 1D vector (`n`)
 * @param yInput - Response vector (`n`)
 * @param options - Optional {@link LocalModelFitOptions} (`span` default `0.75`, `degree` default `1`)
 * @returns {@link LocalModelFitObject}
 */
export function LocalModelFit(
  XInput: NativeMatrixInput<number[][]> | ScientificVector,
  yInput: ScientificVector,
  options: LocalModelFitOptions = {}
): LocalModelFitObject {
  const X = normalizePredictors(XInput, 'LocalModelFit');
  const y = smRequireVector('LocalModelFit', yInput);
  const n = X.length;
  const d = X[0].length;
  if (y.length !== n) {
    throw new RangeError(`LocalModelFit: y length (${y.length}) must match X rows (${n})`);
  }
  const span = smRequireFiniteScalar('LocalModelFit', 'span', options.span ?? 0.75);
  if (!(span > 0 && span <= 1)) {
    throw new RangeError('LocalModelFit: span must lie in (0, 1]');
  }
  const degree = options.degree ?? 1;
  if (degree !== 0 && degree !== 1 && degree !== 2) {
    throw new RangeError('LocalModelFit: degree must be 0, 1, or 2');
  }
  const robustIters = options.robustIters ?? 0;
  const p = localPolyRow(new Array<number>(d).fill(0), degree).length;
  const k = Math.min(n, Math.max(p + 1, Math.ceil(span * n)));

  const fitAtPoint = (query: readonly number[], robustW: readonly number[]): number => {
    const dists = X.map((row, i) => {
      let s = 0;
      for (let j = 0; j < d; j++) s += (row[j] - query[j]) ** 2;
      return { i, dist: Math.sqrt(s) };
    }).sort((a, b) => a.dist - b.dist);

    const maxDist = Math.max(dists[k - 1].dist, 1e-12);
    const A: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
    const rhs = new Array<number>(p).fill(0);
    let wSum = 0;
    let wySum = 0;

    for (let idx = 0; idx < k; idx++) {
      const { i, dist } = dists[idx];
      const u = dist / (maxDist * 1.0001);
      const tricube = u < 1 ? Math.pow(1 - u * u * u, 3) : 0;
      const wi = tricube * robustW[i];
      if (wi <= 0) continue;
      wSum += wi;
      wySum += wi * y[i];
      const diff = X[i].map((v, j) => v - query[j]);
      const row = localPolyRow(diff, degree);
      for (let a = 0; a < p; a++) {
        const wa = wi * row[a];
        for (let b = 0; b < p; b++) A[a][b] += wa * row[b];
        rhs[a] += wa * y[i];
      }
    }

    if (wSum <= 1e-15) return y[dists[0].i];
    for (let a = 0; a < p; a++) A[a][a] += 1e-10;
    try {
      return smSolveLinear(A, rhs, 'LocalModelFit')[0];
    } catch {
      return wySum / wSum;
    }
  };

  let robustW = new Array<number>(n).fill(1);
  let fittedValues = X.map((row) => fitAtPoint(row, robustW));

  for (let rIter = 0; rIter < robustIters; rIter++) {
    const absRes = y.map((yi, i) => Math.abs(yi - fittedValues[i]));
    const sorted = [...absRes].sort((a, b) => a - b);
    const med = quantileSorted(sorted, 0.5);
    const scale = Math.max(6 * med, 1e-12);
    robustW = absRes.map((r) => {
      const u = r / scale;
      return u < 1 ? (1 - u * u) ** 2 : 0;
    });
    fittedValues = X.map((row) => fitAtPoint(row, robustW));
  }

  const residuals = y.map((yi, i) => yi - fittedValues[i]);
  const rss = smDot(residuals, residuals);
  const yBar = smMean(y);
  let sst = 0;
  for (let i = 0; i < n; i++) sst += (y[i] - yBar) ** 2;

  const predict = (XnewInput: NativeMatrixInput<number[][]> | ScientificVector): number[] => {
    const Xnew = normalizePredictors(XnewInput, 'LocalModelFit.predict');
    if (Xnew[0].length !== d) {
      throw new RangeError(
        `LocalModelFit.predict: expected ${d} predictors, got ${Xnew[0].length}`
      );
    }
    return Xnew.map((row) => fitAtPoint(row, robustW));
  };

  return {
    kind: 'LocalModelFit',
    span,
    degree,
    fittedValues,
    residuals,
    r2: sst > 0 ? 1 - rss / sst : 1,
    mse: rss / n,
    predict,
  };
}

// =============================================================================
// 6. TimeSeriesModelFit (AR / MA / ARMA / ARIMA)
// =============================================================================

function differenceSeries(series: readonly number[], d: number): number[] {
  let cur = [...series];
  for (let step = 0; step < d; step++) {
    const next = new Array<number>(cur.length - 1);
    for (let i = 0; i < next.length; i++) next[i] = cur[i + 1] - cur[i];
    cur = next;
  }
  return cur;
}

function fitArmaConditional(
  z: readonly number[],
  p: number,
  q: number,
  includeConst: boolean,
  maxIter: number
): {
  ar: number[];
  ma: number[];
  intercept: number;
  sigma2: number;
  residuals: number[];
  logLikelihood: number;
  aic: number;
  bic: number;
} {
  const n = z.length;
  const start = Math.max(p, 0);
  const nEff = n - start;
  if (nEff <= p + q + (includeConst ? 1 : 0)) {
    throw new RangeError('TimeSeriesModelFit: series is too short for requested ARIMA order');
  }

  // Pure AR(p) or constant: exact conditional OLS (closed form!)
  if (q === 0) {
    const D: number[][] = [];
    const target: number[] = [];
    for (let t = start; t < n; t++) {
      const row: number[] = [];
      if (includeConst) row.push(1);
      for (let i = 1; i <= p; i++) row.push(z[t - i]);
      D.push(row);
      target.push(z[t]);
    }
    const sol = D[0].length > 0 ? smLstsq(D, target) : [];
    const intercept = includeConst ? sol[0] : 0;
    const ar = includeConst ? sol.slice(1) : sol;
    const residuals = new Array<number>(n).fill(0);
    let rss = 0;
    for (let t = start; t < n; t++) {
      let pred = intercept;
      for (let i = 1; i <= p; i++) pred += ar[i - 1] * z[t - i];
      const e = z[t] - pred;
      residuals[t] = e;
      rss += e * e;
    }
    const sigma2 = Math.max(rss / nEff, 1e-15);
    const logLikelihood = -0.5 * (nEff * Math.log(2 * Math.PI * sigma2) + nEff);
    const kParams = p + (includeConst ? 1 : 0) + 1;
    return {
      ar,
      ma: [],
      intercept,
      sigma2,
      residuals,
      logLikelihood,
      aic: -2 * logLikelihood + 2 * kParams,
      bic: -2 * logLikelihood + kParams * Math.log(nEff),
    };
  }

  // General ARMA(p, q): minimize conditional sum of squares via BFGS
  const evalCss = (theta: readonly number[]): { rss: number; residuals: number[] } => {
    let idx = 0;
    const c = includeConst ? theta[idx++] : 0;
    const ar = theta.slice(idx, idx + p);
    idx += p;
    const ma = theta.slice(idx, idx + q);

    const e = new Array<number>(n).fill(0);
    let rss = 0;
    for (let t = start; t < n; t++) {
      let pred = c;
      for (let i = 1; i <= p; i++) pred += ar[i - 1] * z[t - i];
      for (let j = 1; j <= q; j++) {
        if (t - j >= 0) pred += ma[j - 1] * e[t - j];
      }
      const et = z[t] - pred;
      if (!Number.isFinite(et) || Math.abs(et) > 1e12) {
        return { rss: 1e30, residuals: e };
      }
      e[t] = et;
      rss += et * et;
    }
    return { rss, residuals: e };
  };

  // Initialize from pure AR(p) + zeros for MA
  const init: number[] = [];
  if (includeConst) init.push(smMean(z));
  if (p > 0) {
    const arInit = fitArmaConditional(z, p, 0, includeConst, maxIter);
    if (includeConst) init[0] = arInit.intercept;
    init.push(...arInit.ar);
  }
  for (let j = 0; j < q; j++) init.push(0);

  const bounds: [number, number][] = [];
  if (includeConst) bounds.push([-1e6, 1e6]);
  for (let i = 0; i < p; i++) bounds.push([-0.99, 0.99]);
  for (let j = 0; j < q; j++) bounds.push([-0.99, 0.99]);

  const opt = smBfgs((th) => evalCss(th).rss, init, { bounds, tol: 1e-9, maxIter });
  const final = evalCss(opt.x);
  let idx = 0;
  const intercept = includeConst ? opt.x[idx++] : 0;
  const ar = opt.x.slice(idx, idx + p);
  idx += p;
  const ma = opt.x.slice(idx, idx + q);
  const sigma2 = Math.max(final.rss / nEff, 1e-15);
  const logLikelihood = -0.5 * (nEff * Math.log(2 * Math.PI * sigma2) + nEff);
  const kParams = p + q + (includeConst ? 1 : 0) + 1;

  return {
    ar,
    ma,
    intercept,
    sigma2,
    residuals: final.residuals,
    logLikelihood,
    aic: -2 * logLikelihood + 2 * kParams,
    bic: -2 * logLikelihood + kParams * Math.log(nEff),
  };
}

/**
 * Fit an AR / MA / ARMA / ARIMA time-series model (`TimeSeriesModelFit`) with optional
 * automatic AIC/BIC order selection and multi-step forecasting with prediction intervals.
 *
 * @param seriesInput - Univariate time series vector
 * @param options - Optional {@link TimeSeriesModelFitOptions}
 * @returns {@link TimeSeriesModelFitObject}
 *
 * @example
 * const ts = TimeSeriesModelFit([1, 2.1, 3.0, 4.1, 5.0, 6.2, 7.1], { order: [1, 1, 0] });
 * ts.forecast(3).mean
 */
export function TimeSeriesModelFit(
  seriesInput: ScientificVector,
  options: TimeSeriesModelFitOptions = {}
): TimeSeriesModelFitObject {
  const series = smRequireVector('TimeSeriesModelFit', seriesInput);
  if (series.length < 4) {
    throw new RangeError('TimeSeriesModelFit: series must have at least 4 observations');
  }
  const maxIter = options.maxIter ?? 200;
  const criterion = options.criterion ?? 'aic';

  let order: [number, number, number];
  let fit: ReturnType<typeof fitArmaConditional>;

  if (options.order !== undefined) {
    const [p, d, q] = options.order;
    if (
      !Number.isInteger(p) ||
      !Number.isInteger(d) ||
      !Number.isInteger(q) ||
      p < 0 ||
      d < 0 ||
      q < 0
    ) {
      throw new RangeError('TimeSeriesModelFit: order [p, d, q] must be non-negative integers');
    }
    order = [p, d, q];
    const diffed = differenceSeries(series, d);
    const includeConst = options.includeConstant ?? d === 0;
    fit = fitArmaConditional(diffed, p, q, includeConst, maxIter);
  } else {
    const fam = options.family ?? 'ARMA';
    const d = fam === 'ARIMA' ? 1 : 0;
    const maxP = fam === 'MA' ? 0 : (options.maxP ?? 3);
    const maxQ = fam === 'AR' ? 0 : (options.maxQ ?? 2);
    const diffed = differenceSeries(series, d);
    const includeConst = options.includeConstant ?? d === 0;

    let bestOrder: [number, number, number] = [1, d, 0];
    let bestFit: ReturnType<typeof fitArmaConditional> | null = null;
    let bestScore = Infinity;

    for (let p = 0; p <= maxP; p++) {
      for (let q = 0; q <= maxQ; q++) {
        if (p === 0 && q === 0 && !includeConst) continue;
        try {
          const cand = fitArmaConditional(diffed, p, q, includeConst, maxIter);
          const sc = criterion === 'bic' ? cand.bic : cand.aic;
          if (sc < bestScore) {
            bestScore = sc;
            bestOrder = [p, d, q];
            bestFit = cand;
          }
        } catch {
          // Order too large for series length
        }
      }
    }
    if (!bestFit) {
      throw new RangeError('TimeSeriesModelFit: unable to fit any candidate ARIMA order');
    }
    order = bestOrder;
    fit = bestFit;
  }

  const [p, d, q] = order;
  const diffed = differenceSeries(series, d);

  // One-step-ahead fitted values on original scale
  const fittedValues = [...series];
  for (let i = 0; i < diffed.length; i++) {
    const tOrig = i + d;
    fittedValues[tOrig] = series[tOrig] - fit.residuals[i];
  }

  // Store difference levels at the end of the series for undifferencing forecasts
  const diffTails: number[][] = [series];
  for (let k = 1; k <= d; k++) {
    diffTails.push(differenceSeries(diffTails[k - 1], 1));
  }

  // Compute psi weights of the MA(infinity) representation of ARMA(p, q) for forecast variances
  const computePsi = (steps: number): number[] => {
    const psi = new Array<number>(steps).fill(0);
    psi[0] = 1;
    // Combine AR polynomial with (1 - B)^d to get integrated AR weights on original scale
    // Start with (1 - phi_1 B - ... - phi_p B^p) * (1 - B)^d
    let poly = [1, ...fit.ar.map((v) => -v)];
    for (let k = 0; k < d; k++) {
      const next = new Array<number>(poly.length + 1).fill(0);
      for (let i = 0; i < poly.length; i++) {
        next[i] += poly[i];
        next[i + 1] -= poly[i];
      }
      poly = next;
    }
    // Integrated AR coefficients phi*_i = -poly[i] for i >= 1
    for (let h = 1; h < steps; h++) {
      let acc = h <= q ? fit.ma[h - 1] : 0;
      for (let i = 1; i < poly.length && i <= h; i++) {
        acc += -poly[i] * psi[h - i];
      }
      psi[h] = acc;
    }
    return psi;
  };

  const forecast = (steps: number, alpha = 0.05): TimeSeriesModelForecastResult => {
    const hMax = smRequirePositiveInt('TimeSeriesModelFit.forecast', 'steps', steps);
    const aVal = smRequireFiniteScalar('TimeSeriesModelFit.forecast', 'alpha', alpha);
    if (!(aVal > 0 && aVal < 1)) {
      throw new RangeError('TimeSeriesModelFit.forecast: alpha must lie strictly in (0, 1)');
    }

    // Forecast on differenced series z
    const zExt = [...diffed];
    const eExt = [...fit.residuals];
    const zFc = new Array<number>(hMax);
    for (let h = 0; h < hMax; h++) {
      let pred = fit.intercept;
      const t = zExt.length;
      for (let i = 1; i <= p; i++) pred += fit.ar[i - 1] * zExt[t - i];
      for (let j = 1; j <= q; j++) {
        if (t - j >= 0 && t - j < eExt.length) pred += fit.ma[j - 1] * eExt[t - j];
      }
      zFc[h] = pred;
      zExt.push(pred);
      eExt.push(0);
    }

    // Undifference d times back to original scale
    let meanFc = zFc;
    for (let k = d - 1; k >= 0; k--) {
      const tail = diffTails[k];
      let prev = tail[tail.length - 1];
      const integrated = new Array<number>(hMax);
      for (let h = 0; h < hMax; h++) {
        prev += meanFc[h];
        integrated[h] = prev;
      }
      meanFc = integrated;
    }

    const psi = computePsi(hMax);
    const variance = new Array<number>(hMax);
    let cumPsi2 = 0;
    for (let h = 0; h < hMax; h++) {
      cumPsi2 += psi[h] * psi[h];
      variance[h] = fit.sigma2 * cumPsi2;
    }
    const zCrit = normalQuantile(1 - aVal / 2);
    const lower = meanFc.map((m, h) => m - zCrit * Math.sqrt(variance[h]));
    const upper = meanFc.map((m, h) => m + zCrit * Math.sqrt(variance[h]));
    return { mean: meanFc, variance, lower, upper };
  };

  return {
    kind: 'TimeSeriesModelFit',
    order,
    ar: fit.ar,
    ma: fit.ma,
    intercept: fit.intercept,
    sigma2: fit.sigma2,
    logLikelihood: fit.logLikelihood,
    aic: fit.aic,
    bic: fit.bic,
    residuals: fit.residuals,
    fittedValues,
    forecast,
    predict: (steps) => forecast(steps).mean,
  };
}

// =============================================================================
// 7. DecisionTreeModel (CART Regression & Classification)
// =============================================================================

function leafSummary(
  y: readonly (number | string)[],
  indices: readonly number[],
  task: 'regression' | 'classification',
  criterion: 'mse' | 'gini' | 'entropy'
): { value: number | string; impurity: number } {
  const n = indices.length;
  if (task === 'regression') {
    let sum = 0;
    for (const i of indices) sum += Number(y[i]);
    const mean = sum / n;
    let ss = 0;
    for (const i of indices) ss += (Number(y[i]) - mean) ** 2;
    return { value: mean, impurity: ss / n };
  }
  const counts = new Map<number | string, number>();
  for (const i of indices) {
    const lbl = y[i];
    counts.set(lbl, (counts.get(lbl) ?? 0) + 1);
  }
  let bestLbl: number | string = y[indices[0]];
  let bestCnt = -1;
  let impurity = 0;
  if (criterion === 'entropy') {
    for (const [lbl, c] of counts) {
      if (c > bestCnt) {
        bestCnt = c;
        bestLbl = lbl;
      }
      const p = c / n;
      if (p > 0) impurity -= p * Math.log2(p);
    }
  } else {
    let sumP2 = 0;
    for (const [lbl, c] of counts) {
      if (c > bestCnt) {
        bestCnt = c;
        bestLbl = lbl;
      }
      const p = c / n;
      sumP2 += p * p;
    }
    impurity = 1 - sumP2;
  }
  return { value: bestLbl, impurity };
}

function fitDecisionTree(
  XInput: NativeMatrixInput<number[][]>,
  yInput: readonly (number | string)[],
  options: DecisionTreeOptions = {}
): DecisionTreeModelObject {
  const X = smRequireMatrix('DecisionTreeModel', XInput);
  if (!Array.isArray(yInput) || yInput.length === 0) {
    throw new TypeError('DecisionTreeModel: y must be a non-empty array');
  }
  const n = X.length;
  const p = X[0].length;
  if (yInput.length !== n) {
    throw new RangeError(`DecisionTreeModel: y length (${yInput.length}) must match X rows (${n})`);
  }
  for (let i = 0; i < n; i++) {
    if (typeof yInput[i] === 'number' && !Number.isFinite(yInput[i])) {
      throw new RangeError(`DecisionTreeModel: y contains non-finite value at index ${i}`);
    }
  }

  const allNumbers = yInput.every((v) => typeof v === 'number');
  const task: 'regression' | 'classification' =
    options.task ?? (allNumbers ? 'regression' : 'classification');
  if (task === 'regression' && !allNumbers) {
    throw new TypeError('DecisionTreeModel: regression task requires numeric y');
  }
  const maxDepth = options.maxDepth ?? 10;
  const minSamplesSplit = options.minSamplesSplit ?? 2;
  const minSamplesLeaf = options.minSamplesLeaf ?? 1;
  const criterion = options.criterion ?? (task === 'regression' ? 'mse' : 'gini');

  const rawImportances = new Array<number>(p).fill(0);
  let maxReachedDepth = 0;
  let numLeaves = 0;

  const buildNode = (indices: number[], depth: number): DecisionTreeNode => {
    maxReachedDepth = Math.max(maxReachedDepth, depth);
    const summary = leafSummary(yInput, indices, task, criterion);
    const nNode = indices.length;

    if (depth >= maxDepth || nNode < minSamplesSplit || summary.impurity <= 1e-12) {
      numLeaves++;
      return { isLeaf: true, value: summary.value, samples: nNode, impurity: summary.impurity };
    }

    let bestGain = 1e-12;
    let bestFeature = -1;
    let bestThreshold = 0;
    let bestLeft: number[] = [];
    let bestRight: number[] = [];

    for (let f = 0; f < p; f++) {
      const sorted = [...indices].sort((a, b) => X[a][f] - X[b][f]);
      for (let split = minSamplesLeaf; split <= nNode - minSamplesLeaf; split++) {
        const vL = X[sorted[split - 1]][f];
        const vR = X[sorted[split]][f];
        if (vL === vR) continue;
        const leftIdx = sorted.slice(0, split);
        const rightIdx = sorted.slice(split);
        const lSum = leafSummary(yInput, leftIdx, task, criterion);
        const rSum = leafSummary(yInput, rightIdx, task, criterion);
        const weightedImp =
          (leftIdx.length / nNode) * lSum.impurity + (rightIdx.length / nNode) * rSum.impurity;
        const gain = summary.impurity - weightedImp;
        if (gain > bestGain) {
          bestGain = gain;
          bestFeature = f;
          bestThreshold = 0.5 * (vL + vR);
          bestLeft = leftIdx;
          bestRight = rightIdx;
        }
      }
    }

    if (bestFeature === -1) {
      numLeaves++;
      return { isLeaf: true, value: summary.value, samples: nNode, impurity: summary.impurity };
    }

    rawImportances[bestFeature] += (nNode / n) * bestGain;
    return {
      isLeaf: false,
      value: summary.value,
      feature: bestFeature,
      threshold: bestThreshold,
      left: buildNode(bestLeft, depth + 1),
      right: buildNode(bestRight, depth + 1),
      samples: nNode,
      impurity: summary.impurity,
    };
  };

  const root = buildNode(
    Array.from({ length: n }, (_, i) => i),
    0
  );
  const impSum = rawImportances.reduce((a, b) => a + b, 0);
  const featureImportances = impSum > 0 ? rawImportances.map((v) => v / impSum) : rawImportances;

  const evalTree = (row: readonly number[]): number | string => {
    let node = root;
    while (
      !node.isLeaf &&
      node.feature !== undefined &&
      node.threshold !== undefined &&
      node.left !== undefined &&
      node.right !== undefined
    ) {
      node = row[node.feature] <= node.threshold ? node.left : node.right;
    }
    return node.value;
  };

  const predict = (XnewInput: NativeMatrixInput<number[][]>): (number | string)[] => {
    const Xnew = smRequireMatrix('DecisionTreeModel.predict', XnewInput);
    if (Xnew[0].length !== p) {
      throw new RangeError(
        `DecisionTreeModel.predict: expected ${p} features, got ${Xnew[0].length}`
      );
    }
    return Xnew.map(evalTree);
  };

  const score = (
    Xtest: NativeMatrixInput<number[][]>,
    ytest: readonly (number | string)[]
  ): number => {
    const preds = predict(Xtest);
    if (preds.length !== ytest.length) {
      throw new RangeError('DecisionTreeModel.score: test X and y lengths must match');
    }
    if (task === 'classification') {
      let correct = 0;
      for (let i = 0; i < preds.length; i++) {
        if (preds[i] === ytest[i]) correct++;
      }
      return correct / preds.length;
    }
    const yNums = ytest.map((v) => Number(v));
    const yBar = smMean(yNums);
    let rss = 0;
    let sst = 0;
    for (let i = 0; i < yNums.length; i++) {
      rss += (yNums[i] - Number(preds[i])) ** 2;
      sst += (yNums[i] - yBar) ** 2;
    }
    return sst > 0 ? 1 - rss / sst : 1;
  };

  return {
    kind: 'DecisionTreeModel',
    task,
    root,
    depth: maxReachedDepth,
    numLeaves,
    featureImportances,
    predict,
    score,
  };
}

/**
 * CART regression / classification decision tree constructor (`DecisionTreeModel(X, y, opts?)`
 * or `DecisionTreeModel.fit(X, y, opts?)`).
 */
export const DecisionTreeModel: typeof fitDecisionTree & { fit: typeof fitDecisionTree } =
  Object.assign(
    (
      XInput: NativeMatrixInput<number[][]>,
      yInput: readonly (number | string)[],
      options?: DecisionTreeOptions
    ): DecisionTreeModelObject => fitDecisionTree(XInput, yInput, options),
    { fit: fitDecisionTree }
  );

// =============================================================================
// 8. NearestModel (k-Nearest Neighbors Regression & Classification)
// =============================================================================

function computeMetricDist(
  a: readonly number[],
  b: readonly number[],
  metric: NearestMetric,
  pExp: number
): number {
  const d = a.length;
  if (metric === 'euclidean') {
    let s = 0;
    for (let j = 0; j < d; j++) s += (a[j] - b[j]) ** 2;
    return Math.sqrt(s);
  }
  if (metric === 'manhattan') {
    let s = 0;
    for (let j = 0; j < d; j++) s += Math.abs(a[j] - b[j]);
    return s;
  }
  if (metric === 'chebyshev') {
    let m = 0;
    for (let j = 0; j < d; j++) m = Math.max(m, Math.abs(a[j] - b[j]));
    return m;
  }
  if (metric === 'minkowski') {
    let s = 0;
    for (let j = 0; j < d; j++) s += Math.pow(Math.abs(a[j] - b[j]), pExp);
    return Math.pow(s, 1 / pExp);
  }
  if (metric === 'cosine') {
    const na = smNorm2(a);
    const nb = smNorm2(b);
    if (na === 0 || nb === 0) return 1;
    return 1 - smDot(a, b) / (na * nb);
  }
  throw new TypeError(`NearestModel: unknown metric ${JSON.stringify(metric)}`);
}

function fitNearestModel(
  XInput: NativeMatrixInput<number[][]>,
  yInput: readonly (number | string)[],
  options: NearestModelOptions = {}
): NearestModelObject {
  const X = smRequireMatrix('NearestModel', XInput);
  if (!Array.isArray(yInput) || yInput.length === 0) {
    throw new TypeError('NearestModel: y must be a non-empty array');
  }
  const n = X.length;
  const d = X[0].length;
  if (yInput.length !== n) {
    throw new RangeError(`NearestModel: y length (${yInput.length}) must match X rows (${n})`);
  }
  for (let i = 0; i < n; i++) {
    if (typeof yInput[i] === 'number' && !Number.isFinite(yInput[i])) {
      throw new RangeError(`NearestModel: y contains non-finite value at index ${i}`);
    }
  }

  const k = options.k ?? Math.min(5, n);
  smRequirePositiveInt('NearestModel', 'k', k);
  if (k > n) throw new RangeError(`NearestModel: k (${k}) cannot exceed sample size (${n})`);

  const allNumbers = yInput.every((v) => typeof v === 'number');
  const task: 'regression' | 'classification' =
    options.task ?? (allNumbers ? 'regression' : 'classification');
  const metric = options.metric ?? 'euclidean';
  const pExp = options.p ?? 2;
  const weights = options.weights ?? 'uniform';
  // Validate metric early
  computeMetricDist(X[0], X[0], metric, pExp);

  const kneighbors = (
    XnewInput: NativeMatrixInput<number[][]>,
    nNeighbors = k
  ): { indices: number[][]; distances: number[][] } => {
    const Xnew = smRequireMatrix('NearestModel.kneighbors', XnewInput);
    if (Xnew[0].length !== d) {
      throw new RangeError(
        `NearestModel.kneighbors: expected ${d} features, got ${Xnew[0].length}`
      );
    }
    const kUse = Math.min(
      n,
      smRequirePositiveInt('NearestModel.kneighbors', 'nNeighbors', nNeighbors)
    );
    const indices: number[][] = [];
    const distances: number[][] = [];
    for (const q of Xnew) {
      const pairs = X.map((row, i) => ({ i, dist: computeMetricDist(q, row, metric, pExp) }))
        .sort((a, b) => a.dist - b.dist)
        .slice(0, kUse);
      indices.push(pairs.map((pr) => pr.i));
      distances.push(pairs.map((pr) => pr.dist));
    }
    return { indices, distances };
  };

  const predict = (XnewInput: NativeMatrixInput<number[][]>): (number | string)[] => {
    const { indices, distances } = kneighbors(XnewInput, k);
    return indices.map((nbrs, rowIdx) => {
      const dists = distances[rowIdx];
      const w =
        weights === 'distance'
          ? dists.map((dist) => (dist <= 1e-12 ? 1e12 : 1 / dist))
          : new Array<number>(nbrs.length).fill(1);
      if (task === 'regression') {
        let num = 0;
        let den = 0;
        for (let j = 0; j < nbrs.length; j++) {
          num += w[j] * Number(yInput[nbrs[j]]);
          den += w[j];
        }
        return num / den;
      }
      const scores = new Map<number | string, number>();
      for (let j = 0; j < nbrs.length; j++) {
        const lbl = yInput[nbrs[j]];
        scores.set(lbl, (scores.get(lbl) ?? 0) + w[j]);
      }
      let bestLbl = yInput[nbrs[0]];
      let bestScore = -1;
      for (const [lbl, sc] of scores) {
        if (sc > bestScore) {
          bestScore = sc;
          bestLbl = lbl;
        }
      }
      return bestLbl;
    });
  };

  return {
    kind: 'NearestModel',
    k,
    task,
    metric,
    weights,
    predict,
    kneighbors,
  };
}

/**
 * k-Nearest Neighbors regression/classification constructor (`NearestModel(X, y, opts?)`
 * or `NearestModel.fit(X, y, opts?)`).
 */
export const NearestModel: typeof fitNearestModel & { fit: typeof fitNearestModel } = Object.assign(
  (
    XInput: NativeMatrixInput<number[][]>,
    yInput: readonly (number | string)[],
    options?: NearestModelOptions
  ): NearestModelObject => fitNearestModel(XInput, yInput, options),
  { fit: fitNearestModel }
);

// =============================================================================
// 9. PerceptronModel (Rosenblatt Binary & One-vs-Rest Multiclass)
// =============================================================================

function trainBinaryPerceptron(
  X: number[][],
  ySign: number[],
  lr: number,
  maxIter: number,
  fitIntercept: boolean,
  averaged: boolean
): { w: number[]; b: number; iterations: number; converged: boolean } {
  const n = X.length;
  const p = X[0].length;
  const w = new Array<number>(p).fill(0);
  let b = 0;
  const wAcc = new Array<number>(p).fill(0);
  let bAcc = 0;
  let count = 1;
  let iterations = 0;
  let converged = false;

  for (let epoch = 0; epoch < maxIter; epoch++) {
    iterations = epoch + 1;
    let mistakes = 0;
    for (let i = 0; i < n; i++) {
      const margin = ySign[i] * (smDot(w, X[i]) + b);
      if (margin <= 0) {
        mistakes++;
        const step = lr * ySign[i];
        for (let j = 0; j < p; j++) {
          w[j] += step * X[i][j];
          if (averaged) wAcc[j] += step * count * X[i][j];
        }
        if (fitIntercept) {
          b += step;
          if (averaged) bAcc += step * count;
        }
      }
      count++;
    }
    if (mistakes === 0) {
      converged = true;
      break;
    }
  }

  if (averaged) {
    return {
      w: w.map((v, j) => v - wAcc[j] / count),
      b: b - bAcc / count,
      iterations,
      converged,
    };
  }
  return { w, b, iterations, converged };
}

function fitPerceptronModel(
  XInput: NativeMatrixInput<number[][]>,
  yInput: readonly (number | string)[],
  options: PerceptronOptions = {}
): PerceptronModelObject {
  const X = smRequireMatrix('PerceptronModel', XInput);
  if (!Array.isArray(yInput) || yInput.length === 0) {
    throw new TypeError('PerceptronModel: y must be a non-empty array of class labels');
  }
  const n = X.length;
  const p = X[0].length;
  if (yInput.length !== n) {
    throw new RangeError(`PerceptronModel: y length (${yInput.length}) must match X rows (${n})`);
  }
  const allNumeric = yInput.every((v) => typeof v === 'number');
  const classes: (number | string)[] = [...new Set(yInput)].sort((a, b) =>
    allNumeric ? Number(a) - Number(b) : String(a).localeCompare(String(b))
  );
  if (classes.length < 2) {
    throw new RangeError('PerceptronModel: need at least 2 distinct classes');
  }

  const lr = smRequireFiniteScalar('PerceptronModel', 'learningRate', options.learningRate ?? 1);
  if (!(lr > 0)) throw new RangeError('PerceptronModel: learningRate must be positive');
  const maxIter = options.maxIter ?? 1000;
  const fitIntercept = options.fitIntercept !== false;
  const averaged = options.averaged === true;

  const weights: number[][] = [];
  const bias: number[] = [];
  let maxIters = 0;
  let allConverged = true;

  if (classes.length === 2) {
    const posClass = classes[1];
    const ySign = yInput.map((v) => (v === posClass ? 1 : -1));
    const res = trainBinaryPerceptron(X, ySign, lr, maxIter, fitIntercept, averaged);
    weights.push(res.w);
    bias.push(res.b);
    maxIters = res.iterations;
    allConverged = res.converged;
  } else {
    for (const cls of classes) {
      const ySign = yInput.map((v) => (v === cls ? 1 : -1));
      const res = trainBinaryPerceptron(X, ySign, lr, maxIter, fitIntercept, averaged);
      weights.push(res.w);
      bias.push(res.b);
      maxIters = Math.max(maxIters, res.iterations);
      if (!res.converged) allConverged = false;
    }
  }

  const decisionFunction = (XnewInput: NativeMatrixInput<number[][]>): number[][] => {
    const Xnew = smRequireMatrix('PerceptronModel.decisionFunction', XnewInput);
    if (Xnew[0].length !== p) {
      throw new RangeError(
        `PerceptronModel.decisionFunction: expected ${p} features, got ${Xnew[0].length}`
      );
    }
    return Xnew.map((row) => weights.map((w, k) => smDot(w, row) + bias[k]));
  };

  const predict = (XnewInput: NativeMatrixInput<number[][]>): (number | string)[] => {
    const scores = decisionFunction(XnewInput);
    if (classes.length === 2) {
      return scores.map((s) => (s[0] >= 0 ? classes[1] : classes[0]));
    }
    return scores.map((s) => {
      let best = 0;
      for (let k = 1; k < s.length; k++) {
        if (s[k] > s[best]) best = k;
      }
      return classes[best];
    });
  };

  const score = (
    Xtest: NativeMatrixInput<number[][]>,
    ytest: readonly (number | string)[]
  ): number => {
    const preds = predict(Xtest);
    if (preds.length !== ytest.length) {
      throw new RangeError('PerceptronModel.score: test X and y lengths must match');
    }
    let ok = 0;
    for (let i = 0; i < preds.length; i++) {
      if (preds[i] === ytest[i]) ok++;
    }
    return ok / preds.length;
  };

  return {
    kind: 'PerceptronModel',
    weights,
    bias,
    classes,
    iterations: maxIters,
    converged: allConverged,
    decisionFunction,
    predict,
    score,
  };
}

/**
 * Rosenblatt linear perceptron classifier constructor (`PerceptronModel(X, y, opts?)`
 * or `PerceptronModel.fit(X, y, opts?)`).
 */
export const PerceptronModel: typeof fitPerceptronModel & { fit: typeof fitPerceptronModel } =
  Object.assign(
    (
      XInput: NativeMatrixInput<number[][]>,
      yInput: readonly (number | string)[],
      options?: PerceptronOptions
    ): PerceptronModelObject => fitPerceptronModel(XInput, yInput, options),
    { fit: fitPerceptronModel }
  );

// =============================================================================
// 10. VariogramModel & EstimatedVariogramModel
// =============================================================================

function evalVariogramScalar(
  type: VariogramType,
  h: number,
  nugget: number,
  sill: number,
  range: number,
  power: number,
  nu: number
): number {
  if (h < 0) throw new RangeError('VariogramModel: lag distance h must be non-negative');
  if (h === 0) return 0;
  const r = h / range;
  switch (type) {
    case 'spherical':
      return r >= 1 ? nugget + sill : nugget + sill * (1.5 * r - 0.5 * r * r * r);
    case 'exponential':
      return nugget + sill * (1 - Math.exp(-r));
    case 'gaussian':
      return nugget + sill * (1 - Math.exp(-r * r));
    case 'linear':
      return nugget + sill * h;
    case 'power':
      return nugget + sill * Math.pow(h, power);
    case 'matern': {
      if (nu === 0.5) return nugget + sill * (1 - Math.exp(-r));
      if (nu === 2.5) {
        const u = Math.sqrt(5) * r;
        return nugget + sill * (1 - (1 + u + (u * u) / 3) * Math.exp(-u));
      }
      const u = Math.sqrt(3) * r;
      return nugget + sill * (1 - (1 + u) * Math.exp(-u));
    }
    case 'nugget':
      return nugget;
  }
}

/**
 * Construct a theoretical geostatistical semivariogram model (`VariogramModel`),
 * supporting `'spherical'`, `'exponential'`, `'gaussian'`, `'linear'`, `'power'`,
 * `'matern'`, and `'nugget'` families.
 *
 * @param type - Variogram family name (default `'spherical'`)
 * @param params - `{ nugget?, sill?, range?, power?, nu? }`
 * @returns {@link VariogramModelObject}
 *
 * @example
 * const vm = VariogramModel('spherical', { nugget: 0.1, sill: 0.9, range: 10 });
 * vm.evaluate(5) // 0.1 + 0.9 * (1.5*0.5 - 0.5*0.125) = 0.71875
 */
export function VariogramModel(
  type: VariogramType = 'spherical',
  params: VariogramParams = {}
): VariogramModelObject {
  const validTypes: readonly VariogramType[] = [
    'spherical',
    'exponential',
    'gaussian',
    'linear',
    'power',
    'matern',
    'nugget',
  ];
  if (!validTypes.includes(type)) {
    throw new TypeError(`VariogramModel: unknown variogram type ${JSON.stringify(type)}`);
  }
  const nugget = smRequireFiniteScalar('VariogramModel', 'nugget', params.nugget ?? 0);
  const sill = smRequireFiniteScalar('VariogramModel', 'sill', params.sill ?? 1);
  const range = smRequireFiniteScalar('VariogramModel', 'range', params.range ?? 1);
  const power = smRequireFiniteScalar('VariogramModel', 'power', params.power ?? 1);
  const nu = smRequireFiniteScalar('VariogramModel', 'nu', params.nu ?? 1.5);
  if (nugget < 0) throw new RangeError('VariogramModel: nugget must be non-negative');
  if (sill < 0) throw new RangeError('VariogramModel: sill must be non-negative');
  if (!(range > 0)) throw new RangeError('VariogramModel: range must be positive');
  if (type === 'power' && !(power > 0 && power < 2)) {
    throw new RangeError('VariogramModel: power exponent must lie in (0, 2)');
  }

  const totalSill = nugget + sill;

  function evaluate(h: number): number;
  function evaluate(h: ScientificVector): number[];
  function evaluate(h: number | ScientificVector): number | number[] {
    if (typeof h === 'number') {
      smRequireFiniteScalar('VariogramModel.evaluate', 'h', h);
      return evalVariogramScalar(type, h, nugget, sill, range, power, nu);
    }
    const vec = smRequireVector('VariogramModel.evaluate', h);
    return vec.map((v) => evalVariogramScalar(type, v, nugget, sill, range, power, nu));
  }

  function covariance(h: number): number;
  function covariance(h: ScientificVector): number[];
  function covariance(h: number | ScientificVector): number | number[] {
    const covAt = (d: number): number => {
      if (type === 'linear' || type === 'power') return NaN;
      return d === 0
        ? totalSill
        : Math.max(0, totalSill - evalVariogramScalar(type, d, nugget, sill, range, power, nu));
    };
    if (typeof h === 'number') {
      smRequireFiniteScalar('VariogramModel.covariance', 'h', h);
      return covAt(h);
    }
    const vec = smRequireVector('VariogramModel.covariance', h);
    return vec.map(covAt);
  }

  return {
    kind: 'VariogramModel',
    type,
    nugget,
    sill,
    range,
    ...(type === 'power' ? { power } : {}),
    ...(type === 'matern' ? { nu } : {}),
    evaluate,
    covariance,
  };
}

/**
 * Estimate an empirical semivariogram from spatial observations and fit a theoretical
 * {@link VariogramModel} via Cressie weighted least squares (`EstimatedVariogramModel`).
 *
 * @param coordsInput - Spatial coordinates (`n x d`, or 1D vector `n`)
 * @param valuesInput - Observed scalar field values (`n`)
 * @param options - Optional {@link EstimatedVariogramOptions}
 * @returns {@link EstimatedVariogramModelObject}
 */
export function EstimatedVariogramModel(
  coordsInput: NativeMatrixInput<number[][]> | ScientificVector,
  valuesInput: ScientificVector,
  options: EstimatedVariogramOptions = {}
): EstimatedVariogramModelObject {
  const coords = normalizePredictors(coordsInput, 'EstimatedVariogramModel');
  const values = smRequireVector('EstimatedVariogramModel', valuesInput);
  const n = coords.length;
  const d = coords[0].length;
  if (values.length !== n) {
    throw new RangeError(
      `EstimatedVariogramModel: values length (${values.length}) must match coords rows (${n})`
    );
  }
  if (n < 3) {
    throw new RangeError('EstimatedVariogramModel: need at least 3 spatial observations');
  }

  const type = options.type ?? 'spherical';
  const numLags = options.numLags ?? Math.min(12, Math.max(4, Math.floor(n / 2)));
  smRequirePositiveInt('EstimatedVariogramModel', 'numLags', numLags);
  const estimator = options.estimator ?? 'matheron';

  // Compute all pairwise distances and squared/sqrt differences
  const pairD: number[] = [];
  const pairDiff: number[] = [];
  let maxDist = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let s = 0;
      for (let c = 0; c < d; c++) s += (coords[i][c] - coords[j][c]) ** 2;
      const dist = Math.sqrt(s);
      if (dist > 0) {
        pairD.push(dist);
        pairDiff.push(Math.abs(values[i] - values[j]));
        if (dist > maxDist) maxDist = dist;
      }
    }
  }
  if (pairD.length === 0) {
    throw new RangeError('EstimatedVariogramModel: all coordinates are identical');
  }

  const maxLag = options.maxLag ?? 0.6 * maxDist;
  const binWidth = maxLag / numLags;
  const binLagSum = new Array<number>(numLags).fill(0);
  const binSqSum = new Array<number>(numLags).fill(0);
  const binSqrtSum = new Array<number>(numLags).fill(0);
  const binCnt = new Array<number>(numLags).fill(0);

  for (let idx = 0; idx < pairD.length; idx++) {
    const dist = pairD[idx];
    if (dist > maxLag) continue;
    const bin = Math.min(numLags - 1, Math.floor(dist / binWidth));
    binLagSum[bin] += dist;
    binSqSum[bin] += pairDiff[idx] * pairDiff[idx];
    binSqrtSum[bin] += Math.sqrt(pairDiff[idx]);
    binCnt[bin]++;
  }

  const lags: number[] = [];
  const semivariance: number[] = [];
  const pairCounts: number[] = [];
  for (let b = 0; b < numLags; b++) {
    if (binCnt[b] === 0) continue;
    lags.push(binLagSum[b] / binCnt[b]);
    pairCounts.push(binCnt[b]);
    if (estimator === 'cressie') {
      const m = binSqrtSum[b] / binCnt[b];
      semivariance.push((0.5 * Math.pow(m, 4)) / (0.457 + 0.494 / binCnt[b]));
    } else {
      semivariance.push(binSqSum[b] / (2 * binCnt[b]));
    }
  }

  const empVar = smStd(values, 1) ** 2;
  const initNugget = Math.max(0.05 * empVar, 1e-6);
  const initSill = Math.max(0.95 * empVar, 1e-6);
  const initRange = Math.max(0.5 * maxLag, 1e-4);

  const wlsObj = (u: number[]): number => {
    const nug = Math.exp(u[0]);
    const sil = Math.exp(u[1]);
    const rng = Math.exp(u[2]);
    let rss = 0;
    for (let k = 0; k < lags.length; k++) {
      const pred = evalVariogramScalar(type, lags[k], nug, sil, rng, 1, 1.5);
      const w = pairCounts[k] / Math.max(pred * pred, 1e-8);
      const diff = semivariance[k] - pred;
      rss += w * diff * diff;
    }
    return rss;
  };

  const opt = smBfgs(wlsObj, [Math.log(initNugget), Math.log(initSill), Math.log(initRange)], {
    bounds: [
      [-16, 12],
      [-16, 12],
      [-10, 12],
    ],
    tol: 1e-8,
    maxIter: 200,
  });

  const fittedNugget = Math.exp(opt.x[0]);
  const fittedSill = Math.exp(opt.x[1]);
  const fittedRange = Math.exp(opt.x[2]);
  const model = VariogramModel(type, {
    nugget: fittedNugget,
    sill: fittedSill,
    range: fittedRange,
  });

  return {
    kind: 'EstimatedVariogramModel',
    model,
    type,
    nugget: fittedNugget,
    sill: fittedSill,
    range: fittedRange,
    lags,
    semivariance,
    pairCounts,
    rss: opt.fval,
    evaluate: model.evaluate,
    covariance: model.covariance,
  };
}

// =============================================================================
// 11. SystemModel (LTI State-Space Continuous & Discrete + ARX Identification)
// =============================================================================

function buildSystemModel(spec: SystemModelSpec): SystemModelObject {
  if (typeof spec !== 'object' || spec === null) {
    throw new TypeError('SystemModel: expected { A, B, C, D?, sampleTime? }');
  }
  const A = smRequireMatrix('SystemModel', spec.A);
  const B = smRequireMatrix('SystemModel', spec.B);
  const C = smRequireMatrix('SystemModel', spec.C);
  const n = A.length;
  if (A[0].length !== n) {
    throw new RangeError(`SystemModel: A must be square (got ${n} x ${A[0].length})`);
  }
  if (B.length !== n) {
    throw new RangeError(`SystemModel: B rows (${B.length}) must match state dimension (${n})`);
  }
  if (C[0].length !== n) {
    throw new RangeError(
      `SystemModel: C columns (${C[0].length}) must match state dimension (${n})`
    );
  }
  const m = B[0].length;
  const p = C.length;

  let D: number[][];
  if (spec.D !== undefined) {
    D = smRequireMatrix('SystemModel', spec.D);
    if (D.length !== p || D[0].length !== m) {
      throw new RangeError(`SystemModel: D must be ${p} x ${m}`);
    }
  } else {
    D = Array.from({ length: p }, () => new Array<number>(m).fill(0));
  }

  const sampleTime = smRequireFiniteScalar('SystemModel', 'sampleTime', spec.sampleTime ?? 0);
  if (sampleTime < 0) throw new RangeError('SystemModel: sampleTime must be non-negative');
  const discrete = sampleTime > 0;

  const simulate = (
    uInput: readonly number[] | readonly (readonly number[])[],
    x0Input?: readonly number[],
    dtArg?: number
  ): { y: number[][]; x: number[][] } => {
    let U: number[][];
    if (Array.isArray(uInput) && uInput.length > 0 && typeof uInput[0] === 'number') {
      const vec = smRequireVector('SystemModel.simulate', uInput);
      U = vec.map((v) => [v]);
    } else {
      U = smRequireMatrix('SystemModel.simulate', uInput);
    }
    if (U[0].length !== m) {
      throw new RangeError(
        `SystemModel.simulate: input columns (${U[0].length}) must match B columns (${m})`
      );
    }
    let x = x0Input
      ? smRequireVector('SystemModel.simulate', x0Input)
      : new Array<number>(n).fill(0);
    if (x.length !== n) {
      throw new RangeError(
        `SystemModel.simulate: x0 length (${x.length}) must match state dimension (${n})`
      );
    }
    const dt = discrete
      ? sampleTime
      : smRequireFiniteScalar('SystemModel.simulate', 'dt', dtArg ?? 0.01);
    if (!(dt > 0)) throw new RangeError('SystemModel.simulate: dt must be positive');

    const steps = U.length;
    const xHist: number[][] = new Array(steps);
    const yHist: number[][] = new Array(steps);

    const deriv = (state: readonly number[], inp: readonly number[]): number[] => {
      const Ax = smMatVec(A, state);
      const Bu = smMatVec(B, inp);
      return Ax.map((v, i) => v + Bu[i]);
    };

    for (let t = 0; t < steps; t++) {
      const ut = U[t];
      xHist[t] = [...x];
      const Cx = smMatVec(C, x);
      const Du = smMatVec(D, ut);
      yHist[t] = Cx.map((v, i) => v + Du[i]);

      if (discrete) {
        x = deriv(x, ut);
      } else {
        // Classic 4th-order Runge-Kutta step (ZOH input over [t, t+dt])
        const k1 = deriv(x, ut);
        const k2 = deriv(
          x.map((v, i) => v + 0.5 * dt * k1[i]),
          ut
        );
        const k3 = deriv(
          x.map((v, i) => v + 0.5 * dt * k2[i]),
          ut
        );
        const k4 = deriv(
          x.map((v, i) => v + dt * k3[i]),
          ut
        );
        x = x.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
      }
    }
    return { y: yHist, x: xHist };
  };

  const stepResponse = (steps: number, dt?: number): number[][] => {
    const N = smRequirePositiveInt('SystemModel.stepResponse', 'steps', steps);
    const U = Array.from({ length: N }, () => new Array<number>(m).fill(1));
    return simulate(U, undefined, dt).y;
  };

  const impulseResponse = (steps: number, dt?: number): number[][] => {
    const N = smRequirePositiveInt('SystemModel.impulseResponse', 'steps', steps);
    if (discrete) {
      const U = Array.from({ length: N }, (_, t) => new Array<number>(m).fill(t === 0 ? 1 : 0));
      return simulate(U).y;
    }
    // Continuous-time impulse: x(0+) = B * 1, u(t) = 0 for t > 0
    const x0 = B.map((row) => row.reduce((a, v) => a + v, 0));
    const U = Array.from({ length: N }, () => new Array<number>(m).fill(0));
    return simulate(U, x0, dt).y;
  };

  const poles = (): { re: number; im: number }[] => {
    const eigRes = eig(
      A.map((r) => [...r]),
      { computeVectors: false }
    );
    return eigRes.values.map((v) => ({ re: v.re, im: v.im }));
  };

  const isStable = (): boolean => {
    const ps = poles();
    if (discrete) {
      return ps.every((z) => Math.hypot(z.re, z.im) < 1 - 1e-12);
    }
    return ps.every((z) => z.re < -1e-12);
  };

  const dcGain = (): number[][] => {
    if (discrete) {
      const IminusA = A.map((row, i) => row.map((v, j) => (i === j ? 1 - v : -v)));
      const inv = smInvertMatrix(IminusA, 'SystemModel.dcGain');
      const gain = smMatMul(smMatMul(C, inv), B);
      return gain.map((row, i) => row.map((v, j) => v + D[i][j]));
    }
    const negA = A.map((row) => row.map((v) => -v));
    const inv = smInvertMatrix(negA, 'SystemModel.dcGain');
    const gain = smMatMul(smMatMul(C, inv), B);
    return gain.map((row, i) => row.map((v, j) => v + D[i][j]));
  };

  return {
    kind: 'SystemModel',
    A,
    B,
    C,
    D,
    discrete,
    sampleTime,
    simulate,
    stepResponse,
    impulseResponse,
    poles,
    isStable,
    dcGain,
  };
}

/**
 * Identify a discrete-time SISO state-space {@link SystemModelObject} from input-output
 * data `(u, y)` via ARX least squares (`y[t] = sum a_i y[t-i] + sum b_j u[t-j]`).
 */
function fitSystemModelArx(
  uInput: ScientificVector,
  yInput: ScientificVector,
  options: SystemModelFitOptions = {}
): SystemModelObject {
  const u = smRequireVector('SystemModel.fit', uInput);
  const y = smRequireVector('SystemModel.fit', yInput);
  const n = y.length;
  if (u.length !== n) {
    throw new RangeError(`SystemModel.fit: u length (${u.length}) must match y length (${n})`);
  }
  const na = smRequirePositiveInt('SystemModel.fit', 'na', options.na ?? 1);
  const nb = smRequirePositiveInt('SystemModel.fit', 'nb', options.nb ?? 1);
  const order = Math.max(na, nb);
  const sampleTime = smRequireFiniteScalar(
    'SystemModel.fit',
    'sampleTime',
    options.sampleTime ?? 1
  );
  if (!(sampleTime > 0)) throw new RangeError('SystemModel.fit: sampleTime must be positive');
  if (n <= order + na + nb) {
    throw new RangeError('SystemModel.fit: input/output series too short for requested order');
  }

  const rows: number[][] = [];
  const rhs: number[] = [];
  for (let t = order; t < n; t++) {
    const row: number[] = [];
    for (let i = 1; i <= na; i++) row.push(y[t - i]);
    for (let j = 1; j <= nb; j++) row.push(u[t - j]);
    rows.push(row);
    rhs.push(y[t]);
  }
  const theta = smLstsq(rows, rhs);
  const a = new Array<number>(order).fill(0);
  const b = new Array<number>(order).fill(0);
  for (let i = 0; i < na; i++) a[i] = theta[i];
  for (let j = 0; j < nb; j++) b[j] = theta[na + j];

  // Observable canonical realization of y[t] = sum_{i=1}^order a[i-1]*y[t-i] + b[i-1]*u[t-i]
  const A: number[][] = Array.from({ length: order }, () => new Array<number>(order).fill(0));
  const B: number[][] = Array.from({ length: order }, (_, i) => [b[i]]);
  const C: number[][] = [Array.from({ length: order }, (_, i) => (i === 0 ? 1 : 0))];
  for (let i = 0; i < order; i++) {
    A[i][0] = a[i];
    if (i < order - 1) A[i][i + 1] = 1;
  }
  return buildSystemModel({ A, B, C, D: [[0]], sampleTime });
}

/**
 * Linear time-invariant state-space system model constructor (`SystemModel({ A, B, C, D?, sampleTime? })`
 * or ARX system identification via `SystemModel.fit(u, y, opts?)`).
 */
export const SystemModel: typeof buildSystemModel & { fit: typeof fitSystemModelArx } =
  Object.assign((spec: SystemModelSpec): SystemModelObject => buildSystemModel(spec), {
    fit: fitSystemModelArx,
  });
