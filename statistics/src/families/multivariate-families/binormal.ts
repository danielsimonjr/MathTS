import { type Distribution, type MultivariateDistribution, type f64 } from '../types.js';
import { _noIgnoredOptions } from '../arguments.js';
import { normalDist } from '../normal.js';
import { multivariateNormal } from '../multivariate-normal.js';
import { finiteArg, openIntervalArg, positiveArg } from '../extended-families/law-helpers.js';
import { bivariateNormalUpper } from './normal-orthant.js';
import { vectorSampler } from './vector-sampler.js';

/** A bivariate normal distribution. */
export interface BinormalDistribution extends MultivariateDistribution {
  /** Correlation coefficient. */
  readonly rho: f64;
  /** Standard deviations of the two coordinates. */
  readonly std: readonly [f64, f64];
  /** Variances of the two coordinates. */
  readonly variance: readonly [f64, f64];
  /** Skewness of the two coordinates (0). */
  readonly skewness: readonly [0, 0];
  /** Excess kurtosis of the two coordinates (0). */
  readonly kurtosis: readonly [0, 0];
  /** `P(X <= x[0], Y <= x[1])`. */
  cdf: (x: ArrayLike<number>) => f64;
  /** `P(X > x[0], Y > x[1])`. */
  sf: (x: ArrayLike<number>) => f64;
  /** Law of coordinate 0 or 1. */
  marginal: (index: 0 | 1) => Distribution;
  /** Law of coordinate `index` when the other coordinate has the value `given`. */
  conditional: (index: 0 | 1, given: number) => Distribution;
  /** Synchronous sampling. */
  sampleWith: NonNullable<MultivariateDistribution['sampleWith']>;
}

/** Read an array of two finite numbers. */
function pairArg(fn: string, name: string, value: unknown): [f64, f64] {
  if ((!Array.isArray(value) && !ArrayBuffer.isView(value)) || !('length' in value)) {
    throw new TypeError(`${fn}: ${name} must be an array of 2 numbers`);
  }
  if (value.length !== 2) throw new RangeError(`${fn}: ${name} must have 2 entries`);
  const [a, b] = Array.from(value as ArrayLike<unknown>);
  return [finiteArg(fn, `${name}[0]`, a), finiteArg(fn, `${name}[1]`, b)];
}

/**
 * Create a bivariate normal distribution: density, distribution function, marginal and conditional
 * laws, moments and sampling. (`multivariateNormal` takes a mean vector and a covariance matrix of
 * any size.)
 *
 * Wolfram: `BinormalDistribution[{mu1, mu2}, {sigma1, sigma2}, rho]`.
 *
 * @param mu - The two means
 * @param sigma - The two standard deviations > 0
 * @param rho - Correlation in `(-1, 1)`
 * @returns A {@link BinormalDistribution}
 *
 * @example
 * ```ts
 * binormalDist([0, 0], [1, 1], 0.5).cdf([0, 0]); // 0.3333333333333333
 * ```
 */
export function binormalDist(
  mu: ArrayLike<number>,
  sigma: ArrayLike<number>,
  rho: number
): BinormalDistribution {
  const fn = 'binormalDist';
  _noIgnoredOptions(fn, arguments, 3);
  const means = pairArg(fn, 'mu', mu);
  const stds = pairArg(fn, 'sigma', sigma);
  stds.forEach((s, i) => positiveArg(fn, `sigma[${i}]`, s));
  const r = openIntervalArg(fn, 'rho', rho, -1, 1);
  const cov = [
    [stds[0] ** 2, r * stds[0] * stds[1]],
    [r * stds[0] * stds[1], stds[1] ** 2],
  ];
  const joint = multivariateNormal(means, cov);
  const upper = (x: ArrayLike<number>, sign: 1 | -1): f64 => {
    const [a, b] = Array.from(x);
    if (x.length !== 2) throw new RangeError(`${fn}: a point has 2 coordinates`);
    if (typeof a !== 'number' || typeof b !== 'number') {
      throw new TypeError(`${fn}: a point holds numbers`);
    }
    if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
    const h = (sign * (a - means[0])) / stds[0];
    const k = (sign * (b - means[1])) / stds[1];
    if (h === Infinity || k === Infinity) return 0;
    if (h === -Infinity) return normalDist(0, 1).sf(k);
    if (k === -Infinity) return normalDist(0, 1).sf(h);
    return bivariateNormalUpper(h, k, r);
  };
  const marginalAt = (index: 0 | 1): 0 | 1 => {
    if (index !== 0 && index !== 1) throw new RangeError(`${fn}: index must be 0 or 1`);
    return index;
  };
  return {
    mean: means,
    cov,
    rho: r,
    std: stds,
    variance: [cov[0][0], cov[1][1]],
    skewness: [0, 0],
    kurtosis: [0, 0],
    pdf: joint.pdf,
    logpdf: joint.logpdf,
    entropy: () =>
      1 + Math.log(2 * Math.PI) + Math.log(stds[0]) + Math.log(stds[1]) + 0.5 * Math.log1p(-r * r),
    cdf: (x) => upper(x, -1),
    sf: (x) => upper(x, 1),
    marginal: (index) => normalDist(means[marginalAt(index)], stds[index]),
    conditional: (index, given) => {
      const i = marginalAt(index);
      const j = i === 0 ? 1 : 0;
      const z = (finiteArg(fn, 'given', given) - means[j]) / stds[j];
      return normalDist(means[i] + r * stds[i] * z, stds[i] * Math.sqrt((1 - r) * (1 + r)));
    },
    sampleWith: vectorSampler((uniform) => joint.sampleWith?.(uniform) ?? []),
  };
}
