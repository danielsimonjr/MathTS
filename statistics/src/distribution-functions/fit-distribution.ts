/**
 * Maximum-likelihood distribution fitting (Phase 4 Task 1).
 *
 * `fitDistribution(name, data)` fits a distribution of a named family to a
 * sample by maximum likelihood and reports the fitted parameters plus the
 * achieved log-likelihood.
 *
 * - `normal`      — closed form: mu = mean, sigma = population std (ddof=0).
 * - `exponential` — closed form: lambda = 1 / mean.
 * - `lognormal`   — fit a normal to ln(data) (requires all data > 0).
 * - `poisson`     — closed form: lambda = mean.
 * - `gamma`       — no closed form for the shape parameter. Given shape k,
 *   the MLE scale is theta = xbar / k; substituting back yields the
 *   1-D shape equation `ln(k) - psi(k) = ln(xbar) - mean(ln x)`
 *   (psi = digamma), solved here with the secant method starting from the
 *   Choi & Wette (1969) initial guess.
 *
 * @packageDocumentation
 */
import { mathTyped } from '@danielsimonjr/mathts-core';
import { matrixVector } from '@danielsimonjr/mathts-geometry/internal';
import { mean as _mean, std as _std } from '@danielsimonjr/mathts-arithmetic/internal';
import { type VectorMatrix, vectorCoordinates } from '@danielsimonjr/mathts-matrix/internal';

import { digamma as _digamma, lgamma as _lgamma } from '../probability-laws/error-beta-gamma.js';
import { _onlyKeys, secantNumeric } from '@danielsimonjr/mathts-core/internal';
import { CensoredData } from '../survival-analysis/censored-data.js';
import {
  fitBernoulli,
  fitBeta,
  fitBinomial,
  fitCauchy,
  fitCensoredDistribution,
  fitChi2,
  fitExtremeValue,
  fitGeneralizedExtremeValue,
  fitGeneralizedPareto,
  fitGeometric,
  fitGumbel,
  fitInvGauss,
  fitLaplace,
  fitLogistic,
  fitNegBinomial,
  fitPareto,
  fitRayleigh,
  fitStudentT,
  fitTriangular,
  fitUniform,
  fitWeibull,
} from './fit-extended.js';

/** Supported distribution families for {@link fitDistribution}. */
export type DistributionName =
  | 'normal'
  | 'exponential'
  | 'lognormal'
  | 'poisson'
  | 'gamma'
  | 'uniform'
  | 'beta'
  | 'weibull'
  | 'pareto'
  | 'rayleigh'
  | 'gumbel'
  | 'invgauss'
  | 'chi2'
  | 't'
  | 'cauchy'
  | 'laplace'
  | 'logistic'
  | 'geometric'
  | 'bernoulli'
  | 'binomial'
  | 'nbinom'
  | 'triangular'
  | 'gev'
  | 'gpd'
  | 'extremeValue';

/** Result of {@link fitDistribution}: fitted parameters + achieved log-likelihood. */
export interface FitDistributionResult {
  /** Fitted parameters, named per distribution (see {@link fitDistribution}). */
  params: Record<string, number>;
  /** Log-likelihood of `data` under the fitted parameters. */
  logLikelihood: number;
}

/** Options for {@link fitDistribution}. */
export interface FitDistributionOptions {
  /**
   * `true` divides the sum of squares by `n - 1` for `normal` and `lognormal`, as MATLAB `normfit`
   * and Mathcad do. The default `false` gives the maximum-likelihood estimate (divisor `n`).
   */
  unbiased?: boolean;
  /**
   * Parameters of `gamma`: `'shape-scale'` (the default, `{ shape, scale }`, as SciPy and MATLAB)
   * or `'shape-rate'` (`{ shape, rate }` with `rate = 1 / scale`, as `gammaDist(shape, rate)`).
   */
  parameterization?: 'shape-scale' | 'shape-rate';
}

const LOG_2PI = Math.log(2 * Math.PI);

function meanOf(data: readonly number[]): number {
  return _mean(data as number[]) as number;
}

/** Population standard deviation (ddof = 0), i.e. mathjs 'uncorrected' normalization. */
function popStd(data: readonly number[]): number {
  return _std(data as number[], 'uncorrected') as number;
}

function normalLogPdf(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return -0.5 * z * z - Math.log(sigma) - 0.5 * LOG_2PI;
}

/** Standard deviation with the divisor `n` (maximum likelihood) or `n - 1` (unbiased variance). */
function fittedStd(data: readonly number[], unbiased: boolean): number {
  if (!unbiased) return popStd(data);
  if (data.length < 2) {
    throw new RangeError('fitDistribution: unbiased requires at least two observations');
  }
  return _std(data as number[], 'unbiased') as number;
}

function fitNormal(data: readonly number[], unbiased: boolean): FitDistributionResult {
  const mu = meanOf(data);
  const sigma = fittedStd(data, unbiased);
  let logLikelihood = 0;
  for (const x of data) logLikelihood += normalLogPdf(x, mu, sigma);
  return { params: { mean: mu, std: sigma }, logLikelihood };
}

function fitExponential(data: readonly number[]): FitDistributionResult {
  const lambda = 1 / meanOf(data);
  let logLikelihood = 0;
  for (const x of data) logLikelihood += Math.log(lambda) - lambda * x;
  return { params: { lambda }, logLikelihood };
}

function fitLognormal(data: readonly number[], unbiased: boolean): FitDistributionResult {
  for (const x of data) {
    if (!(x > 0)) {
      throw new Error('fitDistribution: lognormal requires all data > 0');
    }
  }
  const logData = data.map((x) => Math.log(x));
  const mu = meanOf(logData);
  const sigma = fittedStd(logData, unbiased);
  let logLikelihood = 0;
  for (const x of data) {
    // pdf(x; mu, sigma) = normalPdf(ln x; mu, sigma) / x
    logLikelihood += normalLogPdf(Math.log(x), mu, sigma) - Math.log(x);
  }
  return { params: { mu, sigma }, logLikelihood };
}

function logFactorial(k: number): number {
  return _lgamma(k + 1) as number;
}

function fitPoisson(data: readonly number[]): FitDistributionResult {
  const lambda = meanOf(data);
  let logLikelihood = 0;
  for (const k of data) logLikelihood += -lambda + k * Math.log(lambda) - logFactorial(k);
  return { params: { lambda }, logLikelihood };
}

function gammaLogPdf(x: number, shape: number, scale: number): number {
  return (
    (shape - 1) * Math.log(x) - x / scale - (_lgamma(shape) as number) - shape * Math.log(scale)
  );
}

function fitGamma(data: readonly number[]): FitDistributionResult {
  for (const x of data) {
    if (!(x > 0)) {
      throw new Error('fitDistribution: gamma requires all data > 0');
    }
  }
  const xbar = meanOf(data);
  const meanLog = meanOf(data.map((x) => Math.log(x)));
  // s = ln(xbar) - mean(ln x); Jensen's inequality guarantees s >= 0 for non-degenerate data.
  const s = Math.log(xbar) - meanLog;
  if (!(s > 0)) {
    throw new Error('fitDistribution: gamma requires data with positive spread (s <= 0)');
  }

  // Choi & Wette (1969) initial guess for the shape parameter.
  const k0 = (3 - s + Math.sqrt((s - 3) * (s - 3) + 24 * s)) / (12 * s);

  // Shape equation: ln(k) - psi(k) - s = 0 (monotone decreasing in k for k > 0).
  const f = (k: number): number => Math.log(k) - (_digamma(k) as number) - s;
  const shape = secantNumeric(f, k0, k0 * 1.1, { tol: 1e-12, maxIter: 200 });
  const scale = xbar / shape;

  let logLikelihood = 0;
  for (const x of data) logLikelihood += gammaLogPdf(x, shape, scale);
  return { params: { shape, scale, rate: 1 / scale }, logLikelihood };
}

/**
 * Fit a distribution to `data` (or {@link CensoredData}) by maximum likelihood.
 *
 * The gamma parameters are `shape`, `scale` and `rate = 1 / scale`. `gammaDist(shape, rate)` takes
 * the rate, so use `gammaDist(shape, { scale })` or `gammaDist(shape, rate)`.
 *
 * `'gev'` has the parameters `k`, `sigma` and `mu`, and `'gpd'` (generalized Pareto with the
 * threshold 0) `k` and `sigma`; SciPy has the shape `c = -k` for `genextreme` and `c = k` for
 * `genpareto`. `'extremeValue'` is the law of minima with `mu` and `sigma`; `'gumbel'` is the law
 * of maxima. These three take right-censored data, but no left- or interval-censored data.
 * `gevfit`, `gpfit` and `evfit` give the same estimates with confidence limits.
 *
 * @param name - Distribution family name
 * @param data - Sample data array, vector matrix, or {@link CensoredData}
 * @param options - `unbiased` (normal and lognormal: divisor `n - 1`) and `parameterization`
 *   (gamma: shape and scale, or shape and rate). An option that does not apply to the family throws.
 * @returns Fitted parameters and the log-likelihood achieved under them
 *
 * @example
 * fitDistribution('normal', [2, 4, 4, 4, 5, 5, 7, 9]);
 * // { params: { mean: 5, std: 2 }, logLikelihood: ... }
 *
 * fitDistribution('exponential', [1, 2, 3, 2]);
 * // { params: { lambda: 0.5 }, logLikelihood: ... }
 *
 * fitDistribution('normal', [2, 4, 4, 4, 5, 5, 7, 9], { unbiased: true });
 * // { params: { mean: 5, std: 2.138089935299395 }, logLikelihood: ... }
 *
 * fitDistribution('gamma', [1, 2, 3, 4], { parameterization: 'shape-rate' });
 * // { params: { shape: 4.0..., rate: 1.6... }, logLikelihood: ... }
 */
export const fitDistribution = /* @__PURE__ */ mathTyped('fitDistribution', {
  'string, any': fitWithOptions,
  'string, any, any': fitWithOptions,
}) as typeof fitWithOptions;

/** Check the options against the family, fit, and convert the parameters when asked. */
function fitWithOptions(
  name: DistributionName,
  input: readonly number[] | VectorMatrix | CensoredData,
  options: FitDistributionOptions = {}
): FitDistributionResult {
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('fitDistribution: options must be an object');
  }
  _onlyKeys('fitDistribution', options, ['unbiased', 'parameterization']);
  const { unbiased, parameterization } = options;
  if (unbiased !== undefined) {
    if (typeof unbiased !== 'boolean') {
      throw new TypeError('fitDistribution: unbiased must be a boolean');
    }
    if (unbiased && name !== 'normal' && name !== 'lognormal') {
      throw new TypeError(`fitDistribution: unbiased does not apply to '${name}'`);
    }
    if (unbiased && input instanceof CensoredData) {
      throw new TypeError('fitDistribution: unbiased does not apply to CensoredData');
    }
  }
  if (parameterization !== undefined) {
    if (parameterization !== 'shape-scale' && parameterization !== 'shape-rate') {
      throw new RangeError(
        "fitDistribution: parameterization must be 'shape-scale' or 'shape-rate'"
      );
    }
    if (name !== 'gamma') {
      throw new TypeError(`fitDistribution: parameterization does not apply to '${name}'`);
    }
  }
  const fit = fitDistributionValue(name, input, unbiased === true);
  if (parameterization !== 'shape-rate') return fit;
  const { shape, scale } = fit.params;
  return { params: { shape, rate: 1 / scale }, logLikelihood: fit.logLikelihood };
}

function fitDistributionValue(
  name: DistributionName,
  input: readonly number[] | VectorMatrix | CensoredData,
  unbiased: boolean
): FitDistributionResult {
  if (input instanceof CensoredData) {
    return fitCensoredDistribution(name, input);
  }
  const data = matrixVector(input) ? vectorCoordinates('fitDistribution', input) : input;
  if (data.length === 0) {
    throw new Error('fitDistribution: data must be non-empty');
  }
  switch (name) {
    case 'normal':
      return fitNormal(data, unbiased);
    case 'exponential':
      return fitExponential(data);
    case 'lognormal':
      return fitLognormal(data, unbiased);
    case 'poisson':
      return fitPoisson(data);
    case 'gamma':
      return fitGamma(data);
    case 'uniform':
      return fitUniform(data);
    case 'beta':
      return fitBeta(data);
    case 'weibull':
      return fitWeibull(data);
    case 'pareto':
      return fitPareto(data);
    case 'rayleigh':
      return fitRayleigh(data);
    case 'gumbel':
      return fitGumbel(data);
    case 'invgauss':
      return fitInvGauss(data);
    case 'chi2':
      return fitChi2(data);
    case 't':
      return fitStudentT(data);
    case 'cauchy':
      return fitCauchy(data);
    case 'laplace':
      return fitLaplace(data);
    case 'logistic':
      return fitLogistic(data);
    case 'geometric':
      return fitGeometric(data);
    case 'bernoulli':
      return fitBernoulli(data);
    case 'binomial':
      return fitBinomial(data);
    case 'nbinom':
      return fitNegBinomial(data);
    case 'triangular':
      return fitTriangular(data);
    case 'gev':
      return fitGeneralizedExtremeValue(data);
    case 'gpd':
      return fitGeneralizedPareto(data);
    case 'extremeValue':
      return fitExtremeValue(data);
    default: {
      const _exhaustive: never = name;
      throw new Error(`fitDistribution: unknown distribution '${_exhaustive as string}'`);
    }
  }
}
