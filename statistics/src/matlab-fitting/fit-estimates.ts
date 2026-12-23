/**
 * The MATLAB fit functions (`normfit`, `gamfit`, `gevfit`, ...): maximum likelihood estimates with
 * confidence limits, in the MATLAB parameters. They are thin forms of `fitdist`, which gives the
 * whole distribution object, other kinds of limits and more families. `fitDistribution` has the
 * parameter names of the MathTS distribution objects.
 *
 * Each returns `[parmhat, parmci]` with `parmci = [lower limits, upper limits]`. The second
 * argument is the significance level `alpha` (default 0.05: 95 % limits), or an options object.
 *
 * @packageDocumentation
 */
import { normalIsfStd } from '../families/family-core/tail-math.js';
import { assertOptions } from '../families/parametric-families/data-families.js';
import { FAMILY_LIKELIHOODS } from '../likelihood-estimation/family-likelihoods.js';
import { fitDataMean } from '../likelihood-estimation/start-values.js';
import { solveLikelihood } from '../likelihood-estimation/newton-likelihood.js';
import {
  clopperPearson,
  fitdist,
  readSample,
  type FitdistOptions,
  type FittedDistribution,
} from '../named-distributions/fitdist.js';
import { betaScoreCovariance } from './negative-log-likelihoods.js';

/** Options of the fit functions. */
export interface FitEstimateOptions extends Pick<FitdistOptions, 'censoring' | 'frequency'> {
  /** Significance level: the confidence is `1 - alpha` (default 0.05). */
  alpha?: number;
}

/** Options of a fit function that takes no censored data. */
export type CompleteFitOptions = Omit<FitEstimateOptions, 'censoring'>;

/** Estimates of several parameters with their lower and upper limits. */
export type FitEstimate = [parmhat: number[], parmci: [number[], number[]]];

/** Estimate of one parameter with its lower and upper limit. */
export type ScalarFitEstimate = [parmhat: number, parmci: [number, number]];

/** Read `alpha` or an options object. */
function readArguments<T extends FitEstimateOptions>(
  fn: string,
  given: number | T | undefined,
  keys: readonly (keyof FitEstimateOptions)[]
): { alpha: number; options: Omit<T, 'alpha'> } {
  const all = (typeof given === 'object' ? given : { alpha: given }) as T;
  assertOptions(fn, all, keys);
  const { alpha = 0.05, ...options } = all;
  if (typeof alpha !== 'number') throw new TypeError(`${fn}: alpha must be a number`);
  if (!(alpha > 0 && alpha < 1)) throw new RangeError(`${fn}: alpha must be in (0, 1)`);
  return { alpha, options };
}

/** Run `fitdist`, with the name of the caller in the error text. */
function fitFamily(
  fn: string,
  family: string,
  data: ArrayLike<number>,
  options: FitdistOptions
): FittedDistribution {
  try {
    return fitdist(data, family, options);
  } catch (error) {
    if (error instanceof Error) error.message = error.message.replace(/^fitdist:/, `${fn}:`);
    throw error;
  }
}

const WITH_CENSORING = ['alpha', 'censoring', 'frequency'] as const;
const COMPLETE_ONLY = ['alpha', 'frequency'] as const;

/** Estimates and default limits of a family. */
function estimate(
  fn: string,
  family: string,
  data: ArrayLike<number>,
  given: number | FitEstimateOptions | undefined
): FitEstimate {
  const { alpha, options } = readArguments(fn, given, WITH_CENSORING);
  const fit = fitFamily(fn, family, data, options);
  return [fit.parameterValues, fit.paramci({ alpha })];
}

const first = ([value, [lower, upper]]: FitEstimate): ScalarFitEstimate => [
  value[0],
  [lower[0], upper[0]],
];

/** Limits that say nothing, for a shape at which the usual asymptotic law does not hold. */
const unknownLimits = (count: number): [number[], number[]] => [
  new Array<number>(count).fill(NaN),
  new Array<number>(count).fill(NaN),
];

/**
 * Mean and standard deviation of normal data (MATLAB `normfit`): `[[mu, sigma], parmci]`.
 *
 * `sigma` of complete data is the square root of the unbiased variance; with censoring it is the
 * maximum likelihood estimate. The limits of complete data are exact (Student t and chi-square).
 * Equal observations give `sigma = 0`; one observation gives infinite limits.
 *
 * @param data - Finite observations
 * @param options - `alpha`, or `{ alpha, censoring, frequency }`
 *
 * @example
 * ```ts
 * normfit([2, 4, 4, 4, 5, 5, 7, 9])[0]; // [5, 2.138089935299395]
 * ```
 */
export function normfit(
  data: ArrayLike<number>,
  options?: number | FitEstimateOptions
): FitEstimate {
  return normalEstimate('normfit', 'Normal', data, options, (x) => x);
}

/**
 * Parameters of lognormal data (MATLAB `lognfit`): the `normfit` of the logarithms.
 *
 * @param data - Positive observations
 * @param options - `alpha`, or `{ alpha, censoring, frequency }`
 *
 * @example
 * ```ts
 * lognfit([1, Math.E, Math.E ** 2])[0]; // [1, 1]
 * ```
 */
export function lognfit(
  data: ArrayLike<number>,
  options?: number | FitEstimateOptions
): FitEstimate {
  return normalEstimate('lognfit', 'Lognormal', data, options, Math.log);
}

function normalEstimate(
  fn: string,
  family: 'Normal' | 'Lognormal',
  data: ArrayLike<number>,
  given: number | FitEstimateOptions | undefined,
  scale: (x: number) => number
): FitEstimate {
  const { options } = readArguments(fn, given, WITH_CENSORING);
  const sample = readSample(fn, data, options);
  if (sample.events > 0 && (family === 'Normal' || sample.x.every((x) => x > 0))) {
    const exact = sample.x.filter((_, i) => !sample.censored[i]);
    const top = exact[0];
    // All exact observations are equal and no censored one is above them: sigma goes to 0.
    if (exact.every((x) => x === top) && sample.x.every((x) => x <= top)) {
      const mu = scale(top);
      return [
        [mu, 0],
        sample.events > 1
          ? [
              [mu, 0],
              [mu, 0],
            ]
          : [
              [-Infinity, 0],
              [Infinity, Infinity],
            ],
      ];
    }
  }
  return estimate(fn, family, data, given);
}

/**
 * Mean of exponential data (MATLAB `expfit`, a name that is an exponential curve fit in MathTS):
 * `[mu, [lower, upper]]`, with exact chi-square limits.
 *
 * With censoring, `mu` is the total time divided by the number of exact observations.
 *
 * @param data - Observations that are not negative
 * @param options - `alpha`, or `{ alpha, censoring, frequency }`
 *
 * @example
 * ```ts
 * exponentialFit([1, 2, 3, 2])[0]; // 2
 * ```
 */
export function exponentialFit(
  data: ArrayLike<number>,
  options?: number | FitEstimateOptions
): ScalarFitEstimate {
  return first(estimate('exponentialFit', 'Exponential', data, options));
}

/**
 * Shape `a` and *scale* `b` of gamma data (MATLAB `gamfit`): `[[a, b], parmci]`. The limits are
 * normal limits of the logarithms. For a distribution object, use `gammaDist(a, { scale: b })`.
 *
 * @param data - Positive observations that are not all equal
 * @param options - `alpha`, or `{ alpha, censoring, frequency }`
 *
 * @example
 * ```ts
 * gamfit([1, 2, 3, 4, 5.5, 2.2])[0]; // [3.8191..., 0.7724...]
 * ```
 */
export function gamfit(
  data: ArrayLike<number>,
  options?: number | FitEstimateOptions
): FitEstimate {
  return estimate('gamfit', 'Gamma', data, options);
}

/**
 * Location `mu` and scale `sigma` of extreme value data (MATLAB `evfit`): `[[mu, sigma], parmci]`.
 * This is the law of *minima*, `F(x) = 1 - exp(-exp((x - mu) / sigma))`; for maxima, change the sign
 * of the data and of `mu`.
 *
 * @param data - Finite observations that are not all equal
 * @param options - `alpha`, or `{ alpha, censoring, frequency }`
 *
 * @example
 * ```ts
 * evfit([1, 2, 3, 4, 5])[0]; // [3.7033..., 1.2666...]
 * ```
 */
export function evfit(data: ArrayLike<number>, options?: number | FitEstimateOptions): FitEstimate {
  return estimate('evfit', 'ExtremeValue', data, options);
}

/**
 * Scale `a` and shape `b` of Weibull data (MATLAB `wblfit`): `[[a, b], parmci]`.
 *
 * @param data - Positive observations that are not all equal
 * @param options - `alpha`, or `{ alpha, censoring, frequency }`
 *
 * @example
 * ```ts
 * wblfit([1, 2, 3, 4, 5])[0]; // [3.3942..., 2.2938...]
 * ```
 */
export function wblfit(
  data: ArrayLike<number>,
  options?: number | FitEstimateOptions
): FitEstimate {
  return estimate('wblfit', 'Weibull', data, options);
}

/**
 * Scale of Rayleigh data (MATLAB `raylfit`): `[b, [lower, upper]]`, with exact chi-square limits.
 *
 * @param data - Positive observations
 * @param options - `alpha`, or `{ alpha, censoring, frequency }`
 *
 * @example
 * ```ts
 * raylfit([1, 1, 2, 4])[0]; // 1.6583123951777
 * ```
 */
export function raylfit(
  data: ArrayLike<number>,
  options?: number | FitEstimateOptions
): ScalarFitEstimate {
  return first(estimate('raylfit', 'Rayleigh', data, options));
}

/**
 * Shape `k`, scale `sigma` and location `mu` of generalized extreme value data (MATLAB `gevfit`):
 * `[[k, sigma, mu], parmci]`. SciPy has the shape `c = -k`.
 *
 * The limits are NaN for `k <= -1/2`, where the estimates have no normal asymptotic law.
 *
 * @param data - Finite observations that are not all equal
 * @param options - `alpha`, or `{ alpha, censoring, frequency }`
 *
 * @example
 * ```ts
 * gevfit([1, 2, 3, 4, 5, 9])[0].length; // 3
 * ```
 */
export function gevfit(
  data: ArrayLike<number>,
  options?: number | FitEstimateOptions
): FitEstimate {
  const [parmhat, parmci] = estimate('gevfit', 'GeneralizedExtremeValue', data, options);
  return [parmhat, parmhat[0] <= -0.5 ? unknownLimits(3) : parmci];
}

/**
 * Tail index `k` and scale `sigma` of generalized Pareto data with the threshold 0 (MATLAB
 * `gpfit`): `[[k, sigma], parmci]`. Subtract another threshold from the data first, or use
 * `fitdist(data, 'GeneralizedPareto', { theta })`.
 *
 * The limits are NaN for `k <= -1/2`, where the estimates have no normal asymptotic law. Data
 * whose likelihood grows without limit (`k` near -1 and below) give a `RangeError`.
 *
 * @param data - Observations that are not negative
 * @param options - `alpha`, or `{ alpha, censoring, frequency }`
 *
 * @example
 * ```ts
 * gpfit([0.5, 1, 1.5, 3, 8])[0].length; // 2
 * ```
 */
export function gpfit(data: ArrayLike<number>, options?: number | FitEstimateOptions): FitEstimate {
  if (Array.from(data ?? []).some((x) => x < 0)) {
    throw new RangeError('gpfit: the data must not be negative');
  }
  const [parmhat, [lower, upper]] = estimate('gpfit', 'GeneralizedPareto', data, options);
  const limits: [number[], number[]] = [lower.slice(0, 2), upper.slice(0, 2)];
  return [parmhat.slice(0, 2), parmhat[0] <= -0.5 ? unknownLimits(2) : limits];
}

/**
 * Parameters `r` and `p` of negative binomial counts of failures (MATLAB `nbinfit`):
 * `[[r, p], parmci]`, with normal limits cut to the parameter space.
 *
 * When the variance of the data (divisor `n`) is not above the mean, the likelihood grows with `r`
 * to that of a Poisson law, and the result is `[Infinity, 1]`: use `poissfit`.
 *
 * @param data - Counts
 * @param options - `alpha`, or `{ alpha, frequency }`
 *
 * @example
 * ```ts
 * nbinfit([0, 1, 1, 2, 4, 7, 12])[0].length; // 2
 * ```
 */
export function nbinfit(
  data: ArrayLike<number>,
  options?: number | CompleteFitOptions
): FitEstimate {
  const fn = 'nbinfit';
  const { alpha, options: rest } = readArguments(fn, options, COMPLETE_ONLY);
  const sample = readSample(fn, data, rest);
  if (sample.x.every((x) => Number.isInteger(x) && x >= 0)) {
    const mean = fitDataMean(sample);
    if (fitDataMean(sample, (x) => (x - mean) ** 2) <= mean) {
      return [
        [Infinity, 1],
        [
          [Infinity, 1],
          [Infinity, 1],
        ],
      ];
    }
  }
  const fit = fitFamily(fn, 'NegativeBinomial', data, rest);
  const [lower, upper] = fit.paramci({ alpha });
  return [
    fit.parameterValues,
    [lower.map((v) => Math.max(0, v)), [upper[0], Math.min(1, upper[1])]],
  ];
}

/**
 * Mean of Poisson counts (MATLAB `poissfit`): `[lambda, [lower, upper]]`.
 *
 * As in MATLAB the limits are exact when the sum of the counts is below 100, and normal limits
 * otherwise. `fitdist(data, 'Poisson').paramci()` always gives the exact ones.
 *
 * @param data - Counts
 * @param options - `alpha`, or `{ alpha, frequency }`
 *
 * @example
 * ```ts
 * poissfit([1, 2, 3, 4])[0]; // 2.5
 * ```
 */
export function poissfit(
  data: ArrayLike<number>,
  options?: number | CompleteFitOptions
): ScalarFitEstimate {
  const fn = 'poissfit';
  const { alpha, options: rest } = readArguments(fn, options, COMPLETE_ONLY);
  const sample = readSample(fn, data, rest);
  const total = sample.x.reduce((acc, v, i) => acc + sample.freq[i] * v, 0);
  if (sample.x.every((x) => x === 0)) return [0, [0, -Math.log(alpha / 2) / sample.n]];
  const fit = fitFamily(fn, 'Poisson', data, rest);
  if (total < 100) return first([fit.parameterValues, fit.paramci({ alpha })]);
  const half = normalIsfStd(alpha / 2) * Math.sqrt(total);
  return [total / sample.n, [(total - half) / sample.n, (total + half) / sample.n]];
}

/**
 * End points of uniform data (MATLAB `unifit`): `[[a, b], parmci]`. The estimates are the smallest
 * and the largest observation; `a` is the upper limit of the lower end point, and `b` the lower
 * limit of the upper one.
 *
 * @param data - Finite observations
 * @param options - `alpha`, or `{ alpha, frequency }`
 *
 * @example
 * ```ts
 * unifit([1, 2, 5], 0.125); // [[1, 5], [[-3, 5], [1, 9]]]
 * ```
 */
export function unifit(
  data: ArrayLike<number>,
  options?: number | CompleteFitOptions
): FitEstimate {
  const fn = 'unifit';
  const { alpha, options: rest } = readArguments(fn, options, COMPLETE_ONLY);
  const { x, n } = readSample(fn, data, rest);
  const a = x.reduce((p, q) => Math.min(p, q));
  const b = x.reduce((p, q) => Math.max(p, q));
  const width = (b - a) / alpha ** (1 / n);
  return [
    [a, b],
    [
      [b - width, b],
      [a, a + width],
    ],
  ];
}

/**
 * Parameters of beta data (MATLAB `betafit`): `[[a, b], parmci]`, with normal limits of the
 * logarithms from the covariance of `betalike`.
 *
 * The observations 0 and 1 are possible: as in MATLAB they count as observations below
 * `sqrt(realmin)` and above `1 - eps / 2`.
 *
 * @param data - Observations in [0, 1], not all equal
 * @param options - `alpha`, or `{ alpha, frequency }`
 *
 * @example
 * ```ts
 * betafit([0.2, 0.4, 0.5, 0.7])[0].length; // 2
 * ```
 */
export function betafit(
  data: ArrayLike<number>,
  options?: number | CompleteFitOptions
): FitEstimate {
  const fn = 'betafit';
  const { alpha, options: rest } = readArguments(fn, options, COMPLETE_ONLY);
  const sample = readSample(fn, data, rest);
  const bad = sample.x.find((v) => !(v >= 0 && v <= 1));
  if (bad !== undefined) throw new RangeError(`${fn}: the data must be in [0, 1], got ${bad}`);
  if (sample.x.every((v) => v === sample.x[0])) {
    throw new RangeError(`${fn}: the observations must not all be equal`);
  }
  const mean = fitDataMean(sample);
  const variance = fitDataMean(sample, (x) => (x - mean) ** 2);
  const common = Math.max((mean * (1 - mean)) / variance - 1, 0.1);
  const parmhat = solveLikelihood(
    (p) => FAMILY_LIKELIHOODS.Beta(sample, p),
    [mean * common, (1 - mean) * common],
    ['log', 'log']
  );
  if (!parmhat) throw new RangeError(`${fn}: the likelihood has no maximum for these data`);
  const covariance = betaScoreCovariance(sample, parmhat);
  const z = normalIsfStd(alpha / 2);
  const factors = parmhat.map((v, i) => Math.exp((z * Math.sqrt(covariance[i][i])) / v));
  return [parmhat, [parmhat.map((v, i) => v / factors[i]), parmhat.map((v, i) => v * factors[i])]];
}

/**
 * Success probability of binomial counts (MATLAB `binofit`): `[phat, pci]`, with the exact
 * Clopper-Pearson limits.
 *
 * Each count is a separate experiment: arrays give `phat` as an array, and `pci` as one row
 * `[lower, upper]` for each count. `fitdist(data, 'Binomial', { ntrials })` pools the counts.
 *
 * @param x - Number of successes, or an array of them
 * @param n - Number of trials, or one for each count
 * @param options - `alpha`, or `{ alpha }`
 *
 * @example
 * ```ts
 * binofit(3, 10); // [0.3, [0.0667..., 0.6524...]]
 * ```
 */
export function binofit(
  x: number,
  n: number,
  options?: number | Pick<FitEstimateOptions, 'alpha'>
): ScalarFitEstimate;
export function binofit(
  x: ArrayLike<number>,
  n: number | ArrayLike<number>,
  options?: number | Pick<FitEstimateOptions, 'alpha'>
): [phat: number[], pci: [number, number][]];
export function binofit(
  x: number | ArrayLike<number>,
  n: number | ArrayLike<number>,
  options?: number | Pick<FitEstimateOptions, 'alpha'>
): ScalarFitEstimate | [number[], [number, number][]] {
  const fn = 'binofit';
  const { alpha } = readArguments(fn, options, ['alpha']);
  const one = (hits: unknown, trials: unknown): ScalarFitEstimate => {
    if (typeof hits !== 'number' || typeof trials !== 'number') {
      throw new TypeError(`${fn}: x and n must be numbers or arrays of numbers`);
    }
    if (!Number.isInteger(hits) || !Number.isInteger(trials) || hits < 0 || hits > trials) {
      throw new RangeError(`${fn}: x and n must be integers with 0 <= x <= n`);
    }
    if (trials === 0) throw new RangeError(`${fn}: n must be positive`);
    return [hits / trials, clopperPearson(hits, trials, alpha)];
  };
  if (typeof x === 'number') return one(x, n);
  if (typeof x !== 'object' || x === null || typeof x.length !== 'number') {
    throw new TypeError(`${fn}: x must be a number or an array of numbers`);
  }
  const counts = Array.from(x);
  if (counts.length === 0) throw new RangeError(`${fn}: x must not be empty`);
  const trials = typeof n === 'number' ? counts.map(() => n) : Array.from(n);
  if (trials.length !== counts.length) {
    throw new RangeError(`${fn}: n must be a number or have the length of x`);
  }
  const rows = counts.map((v, i) => one(v, trials[i]));
  return [rows.map((r) => r[0]), rows.map((r) => r[1])];
}
