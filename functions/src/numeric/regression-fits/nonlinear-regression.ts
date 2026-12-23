/**
 * Nonlinear regression with inference: `nlinfit`, `nlparci`, `nlpredci`,
 * `NonLinearModel`, `fitnlm` and `profileLikelihood` (MATLAB names).
 */

import {
  chiSquaredQuantile,
  coefTest,
  fSF,
  studentTTwoSidedP,
  type CoefTestResult,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
import {
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from '../splines-and-interpolation/helpers.js';
import {
  assertEnoughData,
  requireProbability,
  centralJacobian,
  finiteVector,
  factorGram,
  minimizeResiduals,
  numberFrom,
  quadraticForm,
  readPredictors,
  scheffeFactor,
  solveDesign,
  sumSquares,
  tFactor,
  type PredictorInput,
} from './fit-kernel.js';
import { compileModelExpression } from './model-expression.js';

/**
 * Regression model for one observation: `(beta, x) => y`.
 *
 * `x` is a number when the predictors are a vector, and a row of numbers when
 * they are a matrix.
 */
export type RegressionModel<X extends number | number[] = number | number[]> = (
  beta: number[],
  x: X
) => number;

/** Either form of {@link RegressionModel}. */
export type AnyRegressionModel = RegressionModel<number> | RegressionModel<number[]>;

/** Options for {@link nlinfit}. */
export interface NlinfitOptions {
  /** Observation weights, or a function of the predicted values that returns them. */
  weights?: SplineVectorInput | ((yhat: number[]) => readonly number[]);
  /** Largest number of iterations (default `400`). */
  maxIter?: number;
  /** Relative step at which the iteration stops (default `1e-11`). */
  tol?: number;
}

/** Result of {@link nlinfit}. */
export interface NlinfitResult {
  /** Estimated coefficients. */
  beta: number[];
  /** Residuals `y - f(beta, x)`, `NaN` for observations that were left out. */
  R: number[];
  /** Jacobian of the model, one row per observation. */
  J: number[][];
  /** Estimated covariance matrix of the coefficients. */
  CovB: number[][];
  /** Mean squared error (weighted). */
  MSE: number;
  /** Degrees of freedom of the error. */
  dfe: number;
  /** The iteration converged. */
  converged: boolean;
}

interface Problem {
  rows: (number | number[])[];
  y: number[];
  use: number[];
  model: (beta: number[], x: number | number[]) => number;
}

function readProblem(
  fnName: string,
  x: PredictorInput,
  y: SplineVectorInput,
  model: AnyRegressionModel
): Problem {
  if (typeof model !== 'function') throw new TypeError(`${fnName}: the model must be a function`);
  const { rows } = readPredictors(fnName, x);
  const ys = toNumericArray(fnName, y, 'y');
  if (rows.length !== ys.length) {
    throw new RangeError(`${fnName}: x has ${rows.length} observations, y has ${ys.length}`);
  }
  const usable = (v: number | number[]): boolean =>
    typeof v === 'number' ? !Number.isNaN(v) : !v.some(Number.isNaN);
  const use = ys.map((_, i) => i).filter((i) => !Number.isNaN(ys[i]) && usable(rows[i]));
  // The union of the two callable forms takes the row type that belongs to the input.
  const call = model as (beta: number[], v: number | number[]) => unknown;
  return { rows, y: ys, use, model: (beta, v) => numberFrom(fnName, call(beta, v)) };
}

/**
 * Nonlinear least-squares regression (MATLAB `nlinfit`).
 *
 * Observations with a `NaN` in `x` or `y` are left out. The covariance is
 * `MSE · (JᵀWJ)⁻¹`.
 *
 * @param x - Predictors: a vector, or one row per observation
 * @param y - Responses
 * @param model - Model for one observation, `(beta, x) => y`
 * @param beta0 - Initial coefficients
 * @param options - `weights`, `maxIter`, `tol`
 * @returns Coefficients, residuals, Jacobian, covariance and mean squared error
 *
 * @example
 * const fit = nlinfit([0, 1, 2, 3], [2, 1.2, 0.8, 0.4], (b, x) => b[0] * Math.exp(b[1] * x), [1, -1]);
 * nlparci(fit.beta, fit.R, { jacobian: fit.J });
 */
export function nlinfit(
  x: SplineVectorInput,
  y: SplineVectorInput,
  model: RegressionModel<number>,
  beta0: SplineVectorInput,
  options?: NlinfitOptions
): NlinfitResult;
export function nlinfit(
  x: readonly (readonly number[])[],
  y: SplineVectorInput,
  model: RegressionModel<number[]>,
  beta0: SplineVectorInput,
  options?: NlinfitOptions
): NlinfitResult;
export function nlinfit(
  x: PredictorInput,
  y: SplineVectorInput,
  model: AnyRegressionModel,
  beta0: SplineVectorInput,
  options: NlinfitOptions = {}
): NlinfitResult {
  const fnName = 'nlinfit';
  const problem = readProblem(fnName, x, y, model);
  const start = finiteVector(fnName, beta0, 'beta0');
  const { rows, use } = problem;
  const ys = problem.y;
  assertEnoughData(fnName, use.length, start.length);
  const predict = (b: number[]): number[] => use.map((i) => problem.model(b, rows[i]));

  const readWeights = (input: unknown): number[] => {
    const w = finiteVector(fnName, input, 'weights');
    if (w.length !== ys.length || w.some((v) => v < 0)) {
      throw new RangeError(`${fnName}: weights must hold ${ys.length} non-negative numbers`);
    }
    return use.map((i) => Math.sqrt(w[i]));
  };
  const given = options.weights;
  let root =
    given === undefined || typeof given === 'function' ? use.map(() => 1) : readWeights(given);
  const minimise = (from: readonly number[]): ReturnType<typeof minimizeResiduals> =>
    minimizeResiduals(fnName, (b) => predict(b).map((v, q) => root[q] * (v - ys[use[q]])), from, {
      maxIter: options.maxIter,
      tol: options.tol,
    });
  let fit = minimise(start);
  if (typeof given === 'function') {
    // Iterative generalized least squares: weights from the last prediction.
    for (let pass = 0; pass < 200; pass++) {
      const full = new Array<number>(ys.length).fill(0);
      const yhat = predict(fit.params);
      const w = finiteVector(fnName, given(yhat), 'weights');
      if (w.length !== use.length) {
        throw new RangeError(`${fnName}: the weight function must return ${use.length} numbers`);
      }
      use.forEach((i, q) => {
        full[i] = w[q];
      });
      root = readWeights(full);
      const previous = fit.params;
      fit = minimise(previous);
      if (fit.params.every((v, k) => Math.abs(v - previous[k]) <= 1e-10 * (1e-10 + Math.abs(v)))) {
        break;
      }
    }
  }
  const p = start.length;
  const dfe = use.length - p;
  const MSE = sumSquares(fit.residuals) / dfe;
  const { factor } = solveDesign(fit.jacobian, fit.residuals);
  const jac = centralJacobian(predict, fit.params);
  const yhat = predict(fit.params);
  const R = ys.map(() => NaN);
  const J = ys.map(() => new Array<number>(p).fill(NaN));
  use.forEach((i, q) => {
    R[i] = ys[i] - yhat[q];
    J[i] = jac[q];
  });
  return {
    beta: fit.params,
    R,
    J,
    CovB: factorGram(factor, dfe > 0 ? MSE : NaN),
    MSE: dfe > 0 ? MSE : NaN,
    dfe,
    converged: fit.converged,
  };
}

/** Options for {@link nlparci}: one of `covar` and `jacobian` is required. */
export interface NlparciOptions {
  /** Covariance matrix of the coefficients. */
  covar?: readonly (readonly number[])[];
  /** Jacobian of the model. */
  jacobian?: readonly (readonly number[])[];
  /** Significance level (default `0.05`, that is 95 % intervals). */
  alpha?: number;
}

/** Covariance, degrees of freedom and error variance from a residual vector. */
function errorModel(
  fnName: string,
  p: number,
  resid: SplineVectorInput,
  options: { covar?: readonly (readonly number[])[]; jacobian?: readonly (readonly number[])[] }
): { covariance: number[][]; dof: number; mse: number } {
  const r = toNumericArray(fnName, resid, 'resid');
  const use = r.map((_, i) => i).filter((i) => !Number.isNaN(r[i]));
  const dof = use.length - p;
  if (dof <= 0) throw new RangeError(`${fnName}: need more residuals than coefficients`);
  const mse = sumSquares(use.map((i) => r[i])) / dof;
  if ((options.covar === undefined) === (options.jacobian === undefined)) {
    throw new TypeError(`${fnName}: give either covar or jacobian`);
  }
  if (options.covar !== undefined) {
    const covariance = toNumericMatrix(fnName, options.covar, 'covar');
    if (covariance.length !== p || covariance.some((row) => row.length !== p)) {
      throw new RangeError(`${fnName}: covar must be a ${p} x ${p} matrix`);
    }
    return { covariance, dof, mse };
  }
  const j = toNumericMatrix(fnName, options.jacobian ?? [], 'jacobian');
  if (j.length !== r.length || j.some((row) => row.length !== p)) {
    throw new RangeError(`${fnName}: jacobian must be a ${r.length} x ${p} matrix`);
  }
  const { factor } = solveDesign(
    use.map((i) => j[i]),
    use.map(() => 0)
  );
  return { covariance: factorGram(factor, mse), dof, mse };
}

/**
 * Confidence intervals of nonlinear regression coefficients (MATLAB `nlparci`).
 *
 * @param beta - Estimated coefficients
 * @param resid - Residuals; `NaN` entries do not count
 * @param options - `covar` or `jacobian`, and `alpha`
 * @returns `[lower, upper]` per coefficient
 *
 * @example
 * nlparci(fit.beta, fit.R, { covar: fit.CovB });
 */
export function nlparci(
  beta: SplineVectorInput,
  resid: SplineVectorInput,
  options: NlparciOptions
): [number, number][] {
  const fnName = 'nlparci';
  const b = finiteVector(fnName, beta, 'beta');
  const alpha = requireProbability(fnName, 'alpha', options?.alpha ?? 0.05);
  const { covariance, dof } = errorModel(fnName, b.length, resid, options ?? {});
  const t = tFactor(1 - alpha, dof);
  return b.map((v, k) => {
    const half = t * Math.sqrt(covariance[k][k]);
    return [v - half, v + half];
  });
}

/** Options for {@link nlpredci}. */
export interface NlpredciOptions extends NlparciOptions {
  /** `'curve'` for the mean response (default), `'observation'` for a new observation. */
  predOpt?: 'curve' | 'observation';
  /** Simultaneous (Scheffé) instead of pointwise bounds (default `false`). */
  simOpt?: boolean;
  /** Error variance (default: from the residuals). */
  mse?: number;
}

/** Result of {@link nlpredci}. */
export interface NlpredciResult {
  /** Predicted responses. */
  ypred: number[];
  /** Half-widths of the intervals. */
  delta: number[];
}

/**
 * Simultaneous bounds for new observations need one more dimension, except when
 * the constant function is in the span of the Jacobian.
 *
 * @internal
 */
export function boundFactor(
  level: number,
  dof: number,
  p: number,
  simultaneous: boolean,
  observation: boolean,
  hasConstant: boolean
): number {
  if (!simultaneous) return tFactor(level, dof);
  return scheffeFactor(level, observation && !hasConstant ? p + 1 : p, dof);
}

/** The constant vector is in the column space of the design. @internal */
export function spansConstant(design: readonly (readonly number[])[]): boolean {
  if (design.length === 0) return false;
  const { beta } = solveDesign(
    design,
    design.map(() => 1)
  );
  return design.every((row) => {
    const value = row.reduce((acc, v, j) => acc + v * beta[j], 0);
    return Math.abs(value - 1) <= 1e-8;
  });
}

/**
 * Predictions of a nonlinear regression with confidence intervals (MATLAB `nlpredci`).
 *
 * The interval of point `i` is `ypred[i] ± delta[i]`.
 *
 * @param model - Model for one observation, `(beta, x) => y`
 * @param x - New predictors
 * @param beta - Estimated coefficients
 * @param resid - Residuals of the fit
 * @param options - `covar` or `jacobian`, `alpha`, `predOpt`, `simOpt`, `mse`
 * @returns Predictions and half-widths
 *
 * @example
 * nlpredci(model, [1.5], fit.beta, fit.R, { covar: fit.CovB, predOpt: 'observation' });
 */
export function nlpredci(
  model: AnyRegressionModel,
  x: PredictorInput,
  beta: SplineVectorInput,
  resid: SplineVectorInput,
  options: NlpredciOptions
): NlpredciResult {
  const fnName = 'nlpredci';
  if (typeof model !== 'function') throw new TypeError(`${fnName}: the model must be a function`);
  const b = finiteVector(fnName, beta, 'beta');
  const alpha = requireProbability(fnName, 'alpha', options?.alpha ?? 0.05);
  const predOpt = options.predOpt ?? 'curve';
  if (predOpt !== 'curve' && predOpt !== 'observation') {
    throw new RangeError(`${fnName}: predOpt must be 'curve' or 'observation'`);
  }
  const { covariance, dof, mse } = errorModel(fnName, b.length, resid, options);
  const variance = options.mse ?? mse;
  if (!(variance >= 0)) throw new RangeError(`${fnName}: mse must not be negative`);
  const { rows } = readPredictors(fnName, x);
  const call = model as (beta: number[], v: number | number[]) => unknown;
  const predict = (q: number[]): number[] => rows.map((v) => numberFrom(fnName, call(q, v)));
  const j = centralJacobian(predict, b);
  const observation = predOpt === 'observation';
  const simultaneous = options.simOpt ?? false;
  const constant =
    simultaneous && observation && options.jacobian !== undefined
      ? spansConstant(options.jacobian.filter((row) => !row.some(Number.isNaN)))
      : false;
  const factor = boundFactor(1 - alpha, dof, b.length, simultaneous, observation, constant);
  return {
    ypred: predict([...b]),
    delta: j.map(
      (row) => factor * Math.sqrt(quadraticForm(covariance, row) + (observation ? variance : 0))
    ),
  };
}

/** Options for {@link fitnlm} and {@link NonLinearModel}. */
export interface FitnlmOptions extends Omit<NlinfitOptions, 'weights'> {
  /** Observation weights. */
  weights?: SplineVectorInput;
  /** Names of the coefficients (default `b1`, `b2`, ... or the names in the formula). */
  coefficientNames?: readonly string[];
  /** Zero-based indices of observations to leave out. */
  exclude?: readonly number[];
}

/** One row of {@link NonLinearModel.coefficients}. */
export interface NonLinearCoefficient {
  /** Name of the coefficient. */
  name: string;
  /** Estimate. */
  estimate: number;
  /** Standard error. */
  se: number;
  /** t statistic for the hypothesis that the coefficient is zero. */
  tStat: number;
  /** Two-sided p-value. */
  pValue: number;
}

/** One row of {@link NonLinearModel.anova}. */
export interface NonLinearAnovaRow {
  /** Source of the variation: `'Total'`, `'Model'` or `'Residual'`. */
  source: 'Total' | 'Model' | 'Residual';
  /** Sum of squares. */
  sumSq: number;
  /** Degrees of freedom. */
  df: number;
  /** Mean square. */
  meanSq: number;
  /** F statistic (model row). */
  f?: number;
  /** p-value of the F statistic (model row). */
  pValue?: number;
}

/** Options for {@link NonLinearModel.predict}. */
export interface NonLinearPredictOptions {
  /** Significance level (default `0.05`). */
  alpha?: number;
  /** `'curve'` (default) or `'observation'`. */
  prediction?: 'curve' | 'observation';
  /** Simultaneous instead of pointwise bounds (default `false`). */
  simultaneous?: boolean;
}

/**
 * Fitted nonlinear regression model with standard errors, intervals and
 * analysis of variance (MATLAB `NonLinearModel`).
 *
 * The model is compared with the constant model when the constant function is
 * in the span of the Jacobian (`hasConstant`), otherwise with the zero model.
 *
 * @example
 * const mdl = new NonLinearModel([0, 1, 2, 3, 4], [5, 3.1, 1.9, 1.1, 0.7], 'b1*exp(-b2*x)', [4, 1]);
 * mdl.coefficients[1].se;
 * mdl.coefCI();
 */
export class NonLinearModel {
  /** Estimates with standard errors, t statistics and p-values. */
  public readonly coefficients: readonly NonLinearCoefficient[];
  /** Covariance matrix of the coefficients. */
  public readonly coefficientCovariance: readonly number[][];
  /** Number of observations in use. */
  public readonly numObservations: number;
  /** Degrees of freedom of the error. */
  public readonly dfe: number;
  /** Weighted sum of squared errors. */
  public readonly sse: number;
  /** Total sum of squares, about the weighted mean when `hasConstant`. */
  public readonly sst: number;
  /** `sst - sse`. */
  public readonly ssr: number;
  /** Mean squared error. */
  public readonly mse: number;
  /** Root mean squared error. */
  public readonly rmse: number;
  /** Coefficient of determination, ordinary and adjusted. */
  public readonly rSquared: { ordinary: number; adjusted: number };
  /** Maximized log-likelihood for normal errors. */
  public readonly logLikelihood: number;
  /** Information criteria. */
  public readonly modelCriterion: { AIC: number; AICc: number; BIC: number; CAIC: number };
  /** Fitted values of all observations. */
  public readonly fitted: readonly number[];
  /** Residuals: raw, Pearson, standardized and studentized; `NaN` for omitted observations. */
  public readonly residuals: {
    raw: readonly number[];
    pearson: readonly number[];
    standardized: readonly number[];
    studentized: readonly number[];
  };
  /** Leverage and Cook's distance per observation; `NaN` for omitted observations. */
  public readonly diagnostics: {
    leverage: readonly number[];
    cooksDistance: readonly number[];
  };
  /** The constant function is in the span of the Jacobian. */
  public readonly hasConstant: boolean;
  /** Overall F test. */
  public readonly fTest: { fStat: number; pValue: number; dfModel: number };
  /** The iteration converged. */
  public readonly converged: boolean;

  private readonly problem: Problem;
  private readonly root: number[];

  /**
   * Fit the model to the data.
   *
   * @param x - Predictors: a vector, or one row per observation
   * @param y - Responses
   * @param model - `(beta, x) => y`, or a formula such as `'b1 * exp(-b2 * x)'`. In a formula
   *   the predictors are `x` (vector) or `x1`, `x2`, ... (matrix); all other names are
   *   coefficients in natural order
   * @param beta0 - Initial coefficients
   * @param options - `weights`, `exclude`, `coefficientNames`, `maxIter`, `tol`
   */
  public constructor(
    x: PredictorInput,
    y: SplineVectorInput,
    model: AnyRegressionModel | string,
    beta0: SplineVectorInput,
    options: FitnlmOptions = {}
  ) {
    const fnName = 'fitnlm';
    let names = options.coefficientNames;
    let call: AnyRegressionModel;
    if (typeof model === 'string') {
      const { width } = readPredictors(fnName, x);
      const predictors = Array.from({ length: width }, (_, j) => `x${j + 1}`);
      const formula = compileModelExpression(
        fnName,
        model.replace(/^\s*[A-Za-z_]\w*\s*~/, ''),
        width === 1 ? ['x', 'x1'] : predictors,
        names
      );
      names = formula.coefficients;
      const matrix = Array.isArray(readPredictors(fnName, x).rows[0]);
      call = matrix
        ? (b: number[], v: number[]): number => formula.evaluate(b, width === 1 ? [v[0], v[0]] : v)
        : (b: number[], v: number): number => formula.evaluate(b, [v, v]);
    } else {
      call = model;
    }
    const start = finiteVector(fnName, beta0, 'beta0');
    const p = start.length;
    if (names !== undefined && names.length !== p) {
      throw new RangeError(`${fnName}: ${names.length} coefficient names for ${p} values in beta0`);
    }
    const problem = readProblem(fnName, x, y, call);
    const n = problem.y.length;
    const w =
      options.weights === undefined
        ? new Array<number>(n).fill(1)
        : finiteVector(fnName, options.weights, 'weights');
    if (w.length !== n || w.some((v) => v < 0)) {
      throw new RangeError(`${fnName}: weights must hold ${n} non-negative numbers`);
    }
    const drop = new Set(options.exclude ?? []);
    for (const i of drop) {
      if (!Number.isInteger(i) || i < 0 || i >= n) {
        throw new RangeError(`${fnName}: exclude must hold indices from 0 to ${n - 1}`);
      }
    }
    problem.use = problem.use.filter((i) => !drop.has(i) && w[i] > 0);
    const { use, rows, y: ys } = problem;
    const m = use.length;
    assertEnoughData(fnName, m, p, 1);
    const root = use.map((i) => Math.sqrt(w[i]));
    this.problem = problem;
    this.root = root;
    const fit = minimizeResiduals(fnName, (b) => this.weightedResiduals(b), start, {
      maxIter: options.maxIter,
      tol: options.tol,
    });
    const beta = fit.params;
    const { factor } = solveDesign(fit.jacobian, fit.residuals);
    this.converged = fit.converged;
    this.numObservations = m;
    this.dfe = m - p;
    this.sse = sumSquares(fit.residuals);
    this.mse = this.sse / this.dfe;
    this.rmse = Math.sqrt(this.mse);
    this.coefficientCovariance = factorGram(factor, this.mse);
    this.coefficients = beta.map((estimate, k) => {
      const se = Math.sqrt(this.coefficientCovariance[k][k]);
      const tStat = estimate / se;
      return {
        name: names?.[k] ?? `b${k + 1}`,
        estimate,
        se,
        tStat,
        pValue: studentTTwoSidedP(tStat, this.dfe),
      };
    });
    const plain = fit.jacobian.map((row, q) => row.map((v) => v / root[q]));
    this.hasConstant = spansConstant(plain);
    const total = use.reduce((acc, i) => acc + w[i], 0);
    const mean = this.hasConstant ? use.reduce((acc, i) => acc + w[i] * ys[i], 0) / total : 0;
    this.sst = use.reduce((acc, i) => acc + w[i] * (ys[i] - mean) ** 2, 0);
    this.ssr = this.sst - this.sse;
    const dfModel = p - (this.hasConstant ? 1 : 0);
    const dfTotal = m - (this.hasConstant ? 1 : 0);
    const ordinary = 1 - this.sse / this.sst;
    this.rSquared = { ordinary, adjusted: 1 - (this.mse * dfTotal) / this.sst };
    const fStat = this.ssr / dfModel / this.mse;
    this.fTest = { fStat, pValue: dfModel > 0 ? fSF(fStat, dfModel, this.dfe) : NaN, dfModel };
    const logW = use.reduce((acc, i) => acc + Math.log(w[i]), 0);
    this.logLikelihood = 0.5 * (logW - m * (Math.log((2 * Math.PI * this.sse) / m) + 1));
    const deviance = -2 * this.logLikelihood;
    this.modelCriterion = {
      AIC: deviance + 2 * p,
      AICc: deviance + 2 * p + (2 * p * (p + 1)) / (m - p - 1),
      BIC: deviance + p * Math.log(m),
      CAIC: deviance + p * (Math.log(m) + 1),
    };
    this.fitted = rows.map((v) => problem.model([...beta], v));
    const blank = (): number[] => new Array<number>(n).fill(NaN);
    const raw = blank();
    const pearson = blank();
    const standardized = blank();
    const studentized = blank();
    const leverage = blank();
    const cooksDistance = blank();
    use.forEach((i, q) => {
      const h = quadraticForm(factorGram(factor), fit.jacobian[q]);
      raw[i] = ys[i] - this.fitted[i];
      const e = root[q] * raw[i];
      pearson[i] = e / this.rmse;
      standardized[i] = pearson[i] / Math.sqrt(1 - h);
      const without = (this.sse - (e * e) / (1 - h)) / (this.dfe - 1);
      studentized[i] = e / Math.sqrt(without * (1 - h));
      leverage[i] = h;
      cooksDistance[i] = (standardized[i] ** 2 * h) / (p * (1 - h));
    });
    this.residuals = { raw, pearson, standardized, studentized };
    this.diagnostics = { leverage, cooksDistance };
  }

  private weightedResiduals(beta: number[]): number[] {
    const { use, rows, y, model } = this.problem;
    return use.map((i, q) => this.root[q] * (model(beta, rows[i]) - y[i]));
  }

  /** Estimates as a vector. */
  public get beta(): number[] {
    return this.coefficients.map((c) => c.estimate);
  }

  /** Analysis of variance: total, model and residual rows. */
  public anova(): NonLinearAnovaRow[] {
    const { fStat, pValue, dfModel } = this.fTest;
    const row = (
      source: NonLinearAnovaRow['source'],
      sumSq: number,
      df: number
    ): NonLinearAnovaRow => ({
      source,
      sumSq,
      df,
      meanSq: sumSq / df,
    });
    return [
      row('Total', this.sst, dfModel + this.dfe),
      { ...row('Model', this.ssr, dfModel), f: fStat, pValue },
      row('Residual', this.sse, this.dfe),
    ];
  }

  /**
   * Confidence intervals of the coefficients.
   *
   * @param alpha - Significance level (default `0.05`)
   * @returns `[lower, upper]` per coefficient
   */
  public coefCI(alpha = 0.05): [number, number][] {
    const t = tFactor(1 - requireProbability('NonLinearModel.coefCI', 'alpha', alpha), this.dfe);
    return this.coefficients.map(({ estimate, se }) => [estimate - t * se, estimate + t * se]);
  }

  /**
   * Linear hypothesis test `H beta = c`.
   *
   * @param H - Contrast matrix (default: the identity, that is all coefficients are zero)
   * @param c - Right-hand side (default zeros)
   */
  public coefTest(H?: readonly (readonly number[])[], c?: readonly number[]): CoefTestResult {
    const p = this.coefficients.length;
    const contrast =
      H ?? Array.from({ length: p }, (_, i) => Array.from({ length: p }, (__, j) => +(i === j)));
    return coefTest(
      {
        coefficients: this.beta,
        covb: this.coefficientCovariance,
        dfResidual: this.dfe,
        intercept: false,
      },
      contrast.map((row) => [...row]),
      c === undefined ? contrast.map(() => 0) : [...c]
    );
  }

  /**
   * Predictions with confidence intervals.
   *
   * @param x - New predictors
   * @param options - `alpha`, `prediction`, `simultaneous`
   * @returns Predictions and `[lower, upper]` per point
   */
  public predict(
    x: PredictorInput,
    options: NonLinearPredictOptions = {}
  ): { ypred: number[]; yci: [number, number][] } {
    const fnName = 'NonLinearModel.predict';
    const alpha = requireProbability(fnName, 'alpha', options.alpha ?? 0.05);
    const observation = options.prediction === 'observation';
    if (!observation && options.prediction !== undefined && options.prediction !== 'curve') {
      throw new RangeError(`${fnName}: prediction must be 'curve' or 'observation'`);
    }
    const { rows } = readPredictors(fnName, x);
    const beta = this.beta;
    const at = (b: number[]): number[] => rows.map((v) => this.problem.model(b, v));
    const factor = boundFactor(
      1 - alpha,
      this.dfe,
      beta.length,
      options.simultaneous ?? false,
      observation,
      this.hasConstant
    );
    const ypred = at([...beta]);
    const yci = centralJacobian(at, beta).map((row, i): [number, number] => {
      const s = quadraticForm(this.coefficientCovariance, row) + (observation ? this.mse : 0);
      const half = factor * Math.sqrt(s);
      return [ypred[i] - half, ypred[i] + half];
    });
    return { ypred, yci };
  }

  /**
   * Values of the model.
   *
   * @param x - Predictors
   */
  public feval(x: PredictorInput): number[] {
    const beta = this.beta;
    return readPredictors('NonLinearModel.feval', x).rows.map((v) => this.problem.model(beta, v));
  }

  /** Largest log-likelihood with one coefficient held fixed. @internal */
  public constrainedLogLikelihood(
    index: number,
    value: number,
    start: readonly number[]
  ): { logLikelihood: number; rest: number[] } {
    const insert = (rest: readonly number[]): number[] => [
      ...rest.slice(0, index),
      value,
      ...rest.slice(index),
    ];
    const fit = minimizeResiduals(
      'profileLikelihood',
      (rest) => this.weightedResiduals(insert(rest)),
      start
    );
    const m = this.numObservations;
    const change = (m / 2) * Math.log(sumSquares(fit.residuals) / this.sse);
    return { logLikelihood: this.logLikelihood - change, rest: fit.params };
  }
}

/**
 * Fit a nonlinear regression model (MATLAB `fitnlm`).
 *
 * @param x - Predictors: a vector, or one row per observation
 * @param y - Responses
 * @param model - `(beta, x) => y`, or a formula, see {@link NonLinearModel}
 * @param beta0 - Initial coefficients
 * @param options - `weights`, `exclude`, `coefficientNames`, `maxIter`, `tol`
 * @returns The fitted model
 *
 * @example
 * const mdl = fitnlm([1, 2, 3, 4, 5], [2.9, 4.2, 4.8, 5.4, 5.6], 'b1*x/(b2+x)', [7, 1]);
 * mdl.rSquared.adjusted;
 * mdl.predict([6], { prediction: 'observation' });
 */
export function fitnlm(
  x: SplineVectorInput,
  y: SplineVectorInput,
  model: RegressionModel<number> | string,
  beta0: SplineVectorInput,
  options?: FitnlmOptions
): NonLinearModel;
export function fitnlm(
  x: readonly (readonly number[])[],
  y: SplineVectorInput,
  model: RegressionModel<number[]> | string,
  beta0: SplineVectorInput,
  options?: FitnlmOptions
): NonLinearModel;
export function fitnlm(
  x: PredictorInput,
  y: SplineVectorInput,
  model: AnyRegressionModel | string,
  beta0: SplineVectorInput,
  options: FitnlmOptions = {}
): NonLinearModel {
  return new NonLinearModel(x, y, model, beta0, options);
}

/** Options for {@link profileLikelihood}. */
export interface ProfileLikelihoodOptions {
  /** Significance level of the interval (default `0.05`). */
  alpha?: number;
  /** Coefficient values of the profile (default: 21 values that cover the interval). */
  coefficientValues?: SplineVectorInput;
  /** Spacing of the default values: `'linear'` (default) or `'log'` for a positive coefficient. */
  scale?: 'linear' | 'log';
}

/** Result of {@link profileLikelihood}. */
export interface ProfileLikelihoodResult {
  /** Profile log-likelihood values. */
  LV: number[];
  /** Coefficient values. */
  PV: number[];
  /** Likelihood-ratio confidence interval; an open side is infinite. */
  CI: [number, number];
}

/**
 * Profile likelihood of a coefficient of a nonlinear regression model
 * (MATLAB `profileLikelihood`).
 *
 * For each value of the coefficient the other coefficients and the error
 * variance are estimated again. The interval holds the values whose
 * log-likelihood is at most `χ²₁(1-α) / 2` below the maximum.
 *
 * @param mdl - Result of {@link fitnlm}
 * @param coef - Name or zero-based index of the coefficient
 * @param options - `alpha`, `coefficientValues`, `scale`
 * @returns Profile values and confidence interval
 *
 * @example
 * const { CI } = profileLikelihood(mdl, 'b1');
 */
export function profileLikelihood(
  mdl: NonLinearModel,
  coef: string | number,
  options: ProfileLikelihoodOptions = {}
): ProfileLikelihoodResult {
  const fnName = 'profileLikelihood';
  if (!(mdl instanceof NonLinearModel)) {
    throw new TypeError(`${fnName}: mdl must be a NonLinearModel`);
  }
  const alpha = requireProbability(fnName, 'alpha', options.alpha ?? 0.05);
  const index =
    typeof coef === 'string' ? mdl.coefficients.findIndex((c) => c.name === coef) : coef;
  if (!Number.isInteger(index) || index < 0 || index >= mdl.coefficients.length) {
    throw new RangeError(`${fnName}: unknown coefficient ${String(coef)}`);
  }
  const scale = options.scale ?? 'linear';
  if (scale !== 'linear' && scale !== 'log') {
    throw new RangeError(`${fnName}: scale must be 'linear' or 'log'`);
  }
  const { estimate, se } = mdl.coefficients[index];
  if (scale === 'log' && !(estimate > 0)) {
    throw new RangeError(`${fnName}: scale 'log' needs a positive coefficient`);
  }
  const best = mdl.beta.filter((_, k) => k !== index);
  const drop = chiSquaredQuantile(1 - alpha, 1) / 2;
  const target = mdl.logLikelihood - drop;

  const edge = (sign: 1 | -1): number => {
    // March outward with warm starts until the profile is below the target, then bisect.
    let inside = estimate;
    let rest = best;
    let step = sign * se * Math.sqrt(2 * drop);
    for (let k = 0; k < 60; k++) {
      const value = inside + step;
      let next: { logLikelihood: number; rest: number[] } | null;
      try {
        next = mdl.constrainedLogLikelihood(index, value, rest);
      } catch {
        next = null; // the model is not finite there: outside of the interval
      }
      if (next !== null && next.logLikelihood >= target) {
        inside = value;
        rest = next.rest;
        step *= 1.5;
        continue;
      }
      let a = inside;
      let b = value;
      for (let it = 0; it < 200 && Math.abs(b - a) > 1e-13 * Math.max(Math.abs(a), se); it++) {
        const mid = (a + b) / 2;
        let ll = -Infinity;
        try {
          const probe = mdl.constrainedLogLikelihood(index, mid, rest);
          ll = probe.logLikelihood;
          if (ll >= target) rest = probe.rest;
        } catch {
          ll = -Infinity;
        }
        if (ll >= target) a = mid;
        else b = mid;
      }
      return (a + b) / 2;
    }
    return sign * Infinity;
  };
  const CI: [number, number] = [edge(-1), edge(1)];

  let PV: number[];
  if (options.coefficientValues !== undefined) {
    PV = finiteVector(fnName, options.coefficientValues, 'coefficientValues');
  } else {
    const margin = 1.2;
    const width = se * Math.sqrt(2 * drop);
    const lo = Number.isFinite(CI[0])
      ? estimate - margin * (estimate - CI[0])
      : estimate - 4 * width;
    const hi = Number.isFinite(CI[1])
      ? estimate + margin * (CI[1] - estimate)
      : estimate + 4 * width;
    PV = Array.from({ length: 21 }, (_, k) => {
      if (scale === 'linear') return lo + ((hi - lo) * k) / 20;
      const from = Math.log(lo > 0 ? lo : estimate * 1e-2);
      return Math.exp(from + ((Math.log(hi) - from) * k) / 20);
    });
  }
  // Walk away from the estimate on both sides so that every fit has a close start.
  const LV = new Array<number>(PV.length).fill(NaN);
  const order = PV.map((_, k) => k).sort(
    (a, b) => Math.abs(PV[a] - estimate) - Math.abs(PV[b] - estimate)
  );
  const starts = { below: best, above: best };
  for (const k of order) {
    const side = PV[k] < estimate ? 'below' : 'above';
    const fit = mdl.constrainedLogLikelihood(index, PV[k], starts[side]);
    LV[k] = fit.logLikelihood;
    starts[side] = fit.rest;
  }
  return { LV, PV, CI };
}
