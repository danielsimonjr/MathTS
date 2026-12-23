import { type Complex } from '@danielsimonjr/mathts-core';
import { type Distribution, type MultivariateDistribution, type f64 } from '../families/types.js';
import { type NumericArg, type NumericResult } from '../named-distributions/broadcasting.js';
import { cdfByName, pdfByName } from '../named-distributions/by-name.js';
import { isDistribution } from '../named-distributions/is-distribution.js';
import { type SurvivalModel } from '../survival-analysis/kaplan-meier.js';

export { isDistribution };

/** Type guard for {@link MultivariateDistribution}. */
function isMultivariateDistribution(v: unknown): v is MultivariateDistribution {
  return (
    v !== null &&
    typeof v === 'object' &&
    typeof (v as MultivariateDistribution).pdf === 'function' &&
    Array.isArray((v as MultivariateDistribution).mean) &&
    Array.isArray((v as MultivariateDistribution).cov)
  );
}

/** Type guard for {@link SurvivalModel}. */
function isSurvivalModel(v: unknown): v is SurvivalModel {
  return (
    v !== null &&
    typeof v === 'object' &&
    typeof (v as SurvivalModel).survivalFunction === 'function' &&
    typeof (v as SurvivalModel).hazardFunction === 'function'
  );
}

function assertDist(name: string, dist: unknown): asserts dist is Distribution {
  if (!isDistribution(dist)) {
    throw new TypeError(`${name}: first argument must be a Distribution object`);
  }
}

function mapScalarOrArray(
  name: string,
  fn: (v: f64) => f64,
  x: f64 | readonly f64[] | Float64Array
): f64 | f64[] {
  if (typeof x === 'number') return fn(x);
  if (Array.isArray(x) || ArrayBuffer.isView(x)) {
    const out = new Array<f64>(x.length);
    for (let i = 0; i < x.length; i++) {
      const v = x[i];
      if (typeof v !== 'number') {
        throw new TypeError(`${name}: x[${i}] must be a number`);
      }
      out[i] = fn(v);
    }
    return out;
  }
  throw new TypeError(`${name}: x must be a number or numeric array`);
}

/**
 * Evaluate the probability density (or mass) function of `dist` at `x` (Wolfram `PDF`).
 *
 * `pdf(name, x, ...params)` is the MATLAB form: a distribution name and its MATLAB parameters, with
 * broadcasting (see `distributionByName`).
 *
 * @example
 * ```ts
 * pdf(normalDist(0, 1), 0); // 0.3989422804014327
 * pdf('Normal', [0, 1], 0, 1); // [0.3989422804014327, 0.24197072451914337]
 * ```
 */
export function pdf(dist: Distribution, x: f64): f64;
export function pdf(dist: Distribution, x: readonly f64[] | Float64Array): f64[];
export function pdf(dist: MultivariateDistribution, x: number[]): f64;
export function pdf(name: string, x: NumericArg, ...params: NumericArg[]): NumericResult;
export function pdf(
  dist: Distribution | MultivariateDistribution | string,
  x: NumericArg,
  ...params: NumericArg[]
): NumericResult {
  if (typeof dist === 'string') return pdfByName(dist, x, params);
  if (isMultivariateDistribution(dist)) {
    if (!Array.isArray(x)) {
      throw new TypeError('pdf: multivariate distribution requires a numeric coordinate array');
    }
    return dist.pdf(x as number[]);
  }
  assertDist('pdf', dist);
  return mapScalarOrArray('pdf', dist.pdf, x as f64 | readonly f64[] | Float64Array);
}

/** Evaluate the probability mass function of `dist` at `k`. */
export function pmf(dist: Distribution, k: f64): f64;
export function pmf(dist: Distribution, k: readonly f64[] | Float64Array): f64[];
export function pmf(dist: Distribution, k: f64 | readonly f64[] | Float64Array): f64 | f64[] {
  assertDist('pmf', dist);
  return mapScalarOrArray('pmf', dist.pmf, k);
}

/** Evaluate the log probability density (or mass) function of `dist` at `x`. */
export function logpdf(dist: Distribution, x: f64): f64;
export function logpdf(dist: Distribution, x: readonly f64[] | Float64Array): f64[];
export function logpdf(dist: MultivariateDistribution, x: number[]): f64;
export function logpdf(
  dist: Distribution | MultivariateDistribution,
  x: f64 | readonly f64[] | Float64Array
): f64 | f64[] {
  if (isMultivariateDistribution(dist)) {
    if (!Array.isArray(x)) {
      throw new TypeError('logpdf: multivariate distribution requires a numeric coordinate array');
    }
    return dist.logpdf(x as number[]);
  }
  assertDist('logpdf', dist);
  return mapScalarOrArray('logpdf', dist.logpdf, x);
}

/** Evaluate the log probability mass function of `dist` at `k`. */
export function logpmf(dist: Distribution, k: f64): f64;
export function logpmf(dist: Distribution, k: readonly f64[] | Float64Array): f64[];
export function logpmf(dist: Distribution, k: f64 | readonly f64[] | Float64Array): f64 | f64[] {
  assertDist('logpmf', dist);
  return mapScalarOrArray('logpmf', dist.logpmf, k);
}

/**
 * Evaluate the cumulative distribution function `P(X <= x)` of `dist` (Wolfram `CDF`).
 *
 * `cdf(name, x, ...params)` is the MATLAB form: a distribution name and its MATLAB parameters, with
 * broadcasting; a last argument `'upper'` gives `P(X > x)` with full accuracy in the tail.
 *
 * @example
 * ```ts
 * cdf(normalDist(0, 1), 0); // 0.5
 * cdf('Gamma', 2, 1, 2); // 0.6321205588285577
 * cdf('Normal', 10, 0, 1, 'upper'); // 7.61985302416047e-24
 * ```
 */
export function cdf(dist: Distribution, x: f64): f64;
export function cdf(dist: Distribution, x: readonly f64[] | Float64Array): f64[];
export function cdf(
  name: string,
  x: NumericArg,
  ...params: (NumericArg | 'upper')[]
): NumericResult;
export function cdf(
  dist: Distribution | string,
  x: NumericArg,
  ...params: (NumericArg | 'upper')[]
): NumericResult {
  if (typeof dist === 'string') return cdfByName(dist, x, params);
  assertDist('cdf', dist);
  return mapScalarOrArray('cdf', dist.cdf, x as f64 | readonly f64[] | Float64Array);
}

/** Evaluate the log cumulative distribution function `ln P(X <= x)` of `dist`. */
export function logcdf(dist: Distribution, x: f64): f64;
export function logcdf(dist: Distribution, x: readonly f64[] | Float64Array): f64[];
export function logcdf(dist: Distribution, x: f64 | readonly f64[] | Float64Array): f64 | f64[] {
  assertDist('logcdf', dist);
  return mapScalarOrArray('logcdf', dist.logcdf, x);
}

/** Evaluate the inverse CDF (quantile) of `dist` at probability `p` (Wolfram `InverseCDF`). */
export function inverseCDF(dist: Distribution, p: f64): f64;
export function inverseCDF(dist: Distribution, p: readonly f64[] | Float64Array): f64[];
export function inverseCDF(
  dist: Distribution,
  p: f64 | readonly f64[] | Float64Array
): f64 | f64[] {
  assertDist('inverseCDF', dist);
  return mapScalarOrArray('inverseCDF', dist.quantile, p);
}

/** Evaluate the survival function `P(X > x)` of `dist` (tail-accurate). */
export function sf(dist: Distribution, x: f64): f64;
export function sf(dist: Distribution, x: readonly f64[] | Float64Array): f64[];
export function sf(dist: Distribution, x: f64 | readonly f64[] | Float64Array): f64 | f64[] {
  assertDist('sf', dist);
  return mapScalarOrArray('sf', dist.sf, x);
}

/** Evaluate the complementary CDF `P(X > x)` of `dist` (SciPy `UnivariateDistribution.ccdf`). */
export function ccdf(dist: Distribution, x: f64): f64;
export function ccdf(dist: Distribution, x: readonly f64[] | Float64Array): f64[];
export function ccdf(dist: Distribution, x: f64 | readonly f64[] | Float64Array): f64 | f64[] {
  assertDist('ccdf', dist);
  return mapScalarOrArray('ccdf', dist.ccdf, x);
}

/**
 * Evaluate the survival function `P(X > x)` of a {@link Distribution} or fitted {@link SurvivalModel}
 * (Wolfram `SurvivalFunction`).
 */
export function survivalFunction(distOrModel: Distribution | SurvivalModel, x: f64): f64;
export function survivalFunction(
  distOrModel: Distribution | SurvivalModel,
  x: readonly f64[] | Float64Array
): f64[];
export function survivalFunction(
  distOrModel: Distribution | SurvivalModel,
  x: f64 | readonly f64[] | Float64Array
): f64 | f64[] {
  if (isSurvivalModel(distOrModel)) {
    return mapScalarOrArray('survivalFunction', distOrModel.survivalFunction, x);
  }
  assertDist('survivalFunction', distOrModel);
  return mapScalarOrArray('survivalFunction', distOrModel.sf, x);
}

/** Evaluate the log survival function `ln P(X > x)` of `dist`. */
export function logsf(dist: Distribution, x: f64): f64;
export function logsf(dist: Distribution, x: readonly f64[] | Float64Array): f64[];
export function logsf(dist: Distribution, x: f64 | readonly f64[] | Float64Array): f64 | f64[] {
  assertDist('logsf', dist);
  return mapScalarOrArray('logsf', dist.logsf, x);
}

/** Evaluate the log complementary CDF `ln P(X > x)` of `dist`. */
export function logccdf(dist: Distribution, x: f64): f64;
export function logccdf(dist: Distribution, x: readonly f64[] | Float64Array): f64[];
export function logccdf(dist: Distribution, x: f64 | readonly f64[] | Float64Array): f64 | f64[] {
  assertDist('logccdf', dist);
  return mapScalarOrArray('logccdf', dist.logccdf, x);
}

/** Evaluate the inverse survival function `S^{-1}(q)` of `dist`. */
export function isf(dist: Distribution, q: f64): f64;
export function isf(dist: Distribution, q: readonly f64[] | Float64Array): f64[];
export function isf(dist: Distribution, q: f64 | readonly f64[] | Float64Array): f64 | f64[] {
  assertDist('isf', dist);
  return mapScalarOrArray('isf', dist.isf, q);
}

/** Evaluate the inverse complementary CDF `S^{-1}(q)` of `dist`. */
export function iccdf(dist: Distribution, q: f64): f64;
export function iccdf(dist: Distribution, q: readonly f64[] | Float64Array): f64[];
export function iccdf(dist: Distribution, q: f64 | readonly f64[] | Float64Array): f64 | f64[] {
  assertDist('iccdf', dist);
  return mapScalarOrArray('iccdf', dist.iccdf, q);
}

/** Evaluate the inverse survival function `S^{-1}(q)` of `dist` (Wolfram `InverseSurvivalFunction`). */
export function inverseSurvivalFunction(dist: Distribution, q: f64): f64;
export function inverseSurvivalFunction(
  dist: Distribution,
  q: readonly f64[] | Float64Array
): f64[];
export function inverseSurvivalFunction(
  dist: Distribution,
  q: f64 | readonly f64[] | Float64Array
): f64 | f64[] {
  assertDist('inverseSurvivalFunction', dist);
  return mapScalarOrArray('inverseSurvivalFunction', dist.isf, q);
}

/** Evaluate the inverse log-CDF of `dist` at `logp <= 0`. */
export function ilogcdf(dist: Distribution, logp: f64): f64;
export function ilogcdf(dist: Distribution, logp: readonly f64[] | Float64Array): f64[];
export function ilogcdf(
  dist: Distribution,
  logp: f64 | readonly f64[] | Float64Array
): f64 | f64[] {
  assertDist('ilogcdf', dist);
  return mapScalarOrArray('ilogcdf', dist.ilogcdf, logp);
}

/** Evaluate the inverse log-CCDF / log-SF of `dist` at `logq <= 0`. */
export function ilogccdf(dist: Distribution, logq: f64): f64;
export function ilogccdf(dist: Distribution, logq: readonly f64[] | Float64Array): f64[];
export function ilogccdf(
  dist: Distribution,
  logq: f64 | readonly f64[] | Float64Array
): f64 | f64[] {
  assertDist('ilogccdf', dist);
  return mapScalarOrArray('ilogccdf', dist.ilogccdf, logq);
}

/**
 * Evaluate the hazard function `h(x) = f(x) / S(x)` of a {@link Distribution} or fitted
 * {@link SurvivalModel} (Wolfram `HazardFunction`).
 */
export function hazardFunction(distOrModel: Distribution | SurvivalModel, x: f64): f64;
export function hazardFunction(
  distOrModel: Distribution | SurvivalModel,
  x: readonly f64[] | Float64Array
): f64[];
export function hazardFunction(
  distOrModel: Distribution | SurvivalModel,
  x: f64 | readonly f64[] | Float64Array
): f64 | f64[] {
  if (isSurvivalModel(distOrModel)) {
    return mapScalarOrArray('hazardFunction', distOrModel.hazardFunction, x);
  }
  assertDist('hazardFunction', distOrModel);
  return mapScalarOrArray('hazardFunction', distOrModel.hazard, x);
}

/** Compute the likelihood `prod_i f(x_i)` of `data` under `dist` (Wolfram `Likelihood`). */
export function likelihood(dist: Distribution, data: ArrayLike<f64>): f64 {
  assertDist('likelihood', dist);
  return dist.likelihood(data);
}

/** Compute the log-likelihood `sum_i ln f(x_i)` of `data` under `dist` (Wolfram `LogLikelihood`). */
export function logLikelihood(dist: Distribution, data: ArrayLike<f64>): f64 {
  assertDist('logLikelihood', dist);
  return dist.logLikelihood(data);
}

/** Compute the negative log-likelihood `-sum_i ln f(x_i)` of `data` under `dist` (SciPy `nnlf`). */
export function nnlf(dist: Distribution, data: ArrayLike<f64>): f64 {
  assertDist('nnlf', dist);
  return dist.nnlf(data);
}

/** Evaluate the characteristic function `E[exp(i * t * X)]` of `dist` (Wolfram `CharacteristicFunction`). */
export function characteristicFunction(dist: Distribution, t: f64): Complex {
  assertDist('characteristicFunction', dist);
  if (typeof t !== 'number') throw new TypeError('characteristicFunction: t must be a number');
  return dist.characteristicFunction(t);
}

/** Evaluate the moment generating function `E[exp(t * X)]` of `dist` (Wolfram `MomentGeneratingFunction`). */
export function momentGeneratingFunction(dist: Distribution, t: f64): f64 {
  assertDist('momentGeneratingFunction', dist);
  if (typeof t !== 'number') throw new TypeError('momentGeneratingFunction: t must be a number');
  return dist.mgf(t);
}

/**
 * Evaluate the cumulant generating function `log E[exp(t * X)]` of `dist` (Wolfram
 * `CumulantGeneratingFunction`).
 *
 * The value is `Infinity` where the expectation diverges. A family with a closed form keeps a
 * finite value where the moment generating function itself is beyond the range of a double.
 *
 * @param dist - the distribution
 * @param t - the argument
 * @returns the value; its derivatives at 0 are the cumulants
 *
 * @example
 * cumulantGeneratingFunction(normalDist(1, 2), 3) // 21
 */
export function cumulantGeneratingFunction(dist: Distribution, t: f64): f64 {
  assertDist('cumulantGeneratingFunction', dist);
  if (typeof t !== 'number') throw new TypeError('cumulantGeneratingFunction: t must be a number');
  return dist.cgf(t);
}

/** Evaluate the central moment generating function `E[exp(t * (X - mu))]` of `dist` (Wolfram `CentralMomentGeneratingFunction`). */
export function centralMomentGeneratingFunction(dist: Distribution, t: f64): f64 {
  assertDist('centralMomentGeneratingFunction', dist);
  if (typeof t !== 'number') {
    throw new TypeError('centralMomentGeneratingFunction: t must be a number');
  }
  return dist.cmgf(t);
}

/** Evaluate the factorial moment generating function `E[t^X]` of `dist` (Wolfram `FactorialMomentGeneratingFunction`). */
export function factorialMomentGeneratingFunction(dist: Distribution, t: f64): f64 {
  assertDist('factorialMomentGeneratingFunction', dist);
  if (typeof t !== 'number') {
    throw new TypeError('factorialMomentGeneratingFunction: t must be a number');
  }
  return dist.fmgf(t);
}

/** Evaluate the `order`-th cumulant `kappa_n` of `dist` (Wolfram `Cumulant`). */
export function cumulant(dist: Distribution, order: number): f64 {
  assertDist('cumulant', dist);
  return dist.cumulant(order);
}

/**
 * Compute the rarer probability `P(f(X) <= f(x))` under `dist` (Wolfram `RarerProbability`).
 *
 * For discrete distributions, sums `pmf(k)` over all `k` with `pmf(k) <= pmf(x)`.
 * For continuous unimodal distributions, finds the density-level crossing point(s) around the mode
 * and integrates the lower and upper tails `cdf(xL) + sf(xR)`.
 */
export function rarerProbability(dist: Distribution, x: f64): f64 {
  assertDist('rarerProbability', dist);
  if (typeof x !== 'number') throw new TypeError('rarerProbability: x must be a number');
  if (Number.isNaN(x)) return NaN;

  const target = dist.pdf(x);
  if (Number.isNaN(target)) return NaN;
  if (target <= 0) return 0;

  const [a, b] = dist.support();

  if (dist.kind === 'discrete') {
    const tol = target * 1e-12;
    return dist.expect((k) => (dist.pdf(k) <= target + tol ? 1 : 0));
  }

  const mode = dist.mode;
  if (!Number.isFinite(mode) || x === mode) {
    // Check if monotone decreasing from finite lower bound a (e.g., exponential, pareto, gamma(shape<=1))
    if (Number.isFinite(a) && mode === a) {
      return x <= a ? 1 : dist.sf(x);
    }
    return 1;
  }

  const modePdf = dist.pdf(mode);
  if (target >= modePdf * (1 - 1e-14)) return 1;

  // Monotone decreasing from left boundary (mode === a): only right tail is rarer.
  if (Number.isFinite(a) && mode <= a + 1e-15) {
    return dist.sf(x);
  }
  // Monotone increasing to right boundary (mode === b): only left tail is rarer.
  if (Number.isFinite(b) && mode >= b - 1e-15) {
    return dist.cdf(x);
  }

  // Unimodal interior mode: x is on one side of mode; find the matching density crossing on the opposite side.
  const logTarget = dist.logpdf(x);
  const scale = Number.isFinite(dist.std) && dist.std > 0 ? dist.std : 1;

  if (x > mode) {
    // Upper tail is dist.sf(x). Search left side [a, mode] for xL where logpdf(xL) === logTarget.
    let hi = mode;
    let lo = Number.isFinite(a) ? a : mode - scale;
    if (!Number.isFinite(a)) {
      let step = scale;
      for (let i = 0; i < 200 && dist.logpdf(lo) > logTarget; i++) {
        hi = lo;
        step *= 2;
        lo = mode - step;
      }
    }
    if (dist.logpdf(lo) >= logTarget) {
      return dist.sf(x);
    }
    for (let i = 0; i < 120; i++) {
      const mid = 0.5 * (lo + hi);
      if (!(mid > lo && mid < hi)) break;
      if (dist.logpdf(mid) < logTarget) lo = mid;
      else hi = mid;
    }
    return Math.min(1, dist.cdf(0.5 * (lo + hi)) + dist.sf(x));
  } else {
    // Lower tail is dist.cdf(x). Search right side [mode, b] for xR where logpdf(xR) === logTarget.
    let lo = mode;
    let hi = Number.isFinite(b) ? b : mode + scale;
    if (!Number.isFinite(b)) {
      let step = scale;
      for (let i = 0; i < 200 && dist.logpdf(hi) > logTarget; i++) {
        lo = hi;
        step *= 2;
        hi = mode + step;
      }
    }
    if (dist.logpdf(hi) >= logTarget) {
      return dist.cdf(x);
    }
    for (let i = 0; i < 120; i++) {
      const mid = 0.5 * (lo + hi);
      if (!(mid > lo && mid < hi)) break;
      if (dist.logpdf(mid) > logTarget) lo = mid;
      else hi = mid;
    }
    return Math.min(1, dist.cdf(x) + dist.sf(0.5 * (lo + hi)));
  }
}
