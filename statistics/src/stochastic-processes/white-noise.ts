/**
 * Discrete-time white noise process (#1692), Wolfram `WhiteNoiseProcess`.
 */

import { normalDist } from '../families/normal.js';
import {
  assertDistLike,
  assertPositiveFinite,
  requireStochasticFinite,
  type DistLike,
} from './helpers.js';
import type { BaseLinearProcess } from './linear-process.js';

/** Frozen specification of a discrete-time white noise process. */
export interface WhiteNoiseProcessSpec extends BaseLinearProcess<'WhiteNoiseProcess'> {
  /** Standard deviation of one value. */
  readonly sigma: number;
  /** Distribution of one value. */
  readonly distribution: DistLike;
  /** `true` when the values are normal. */
  readonly gaussian: boolean;
}

/**
 * Wolfram `WhiteNoiseProcess`: a sequence of independent, identically distributed values with
 * mean 0.
 *
 * - `WhiteNoiseProcess()`: standard normal values
 * - `WhiteNoiseProcess(sigma)`: normal values with the standard deviation `sigma`
 * - `WhiteNoiseProcess(dist)`: values of a distribution with mean 0 and a finite variance
 *
 * The process is stationary and invertible. Its autocovariance is `sigma^2` at lag 0 and 0 at
 * every other lag, and its spectral density is the constant `sigma^2 / (2 pi)`.
 *
 * @param spec - Standard deviation or distribution object
 * @returns A frozen process for `RandomFunction`, `FindProcessParameters` and the other process functions
 * @throws RangeError when `sigma` is not positive, or the distribution has another mean than 0
 *   or the variance 0
 *
 * @example
 * WhiteNoiseProcess(2).variance(); // 4
 * RandomFunction(WhiteNoiseProcess(), 10, { seed: 1 }).values.length; // 11
 */
export function WhiteNoiseProcess(spec: number | DistLike = 1): WhiteNoiseProcessSpec {
  const fn = 'WhiteNoiseProcess';
  const gaussian = typeof spec === 'number';
  let sigma: number;
  let v: number;
  let distribution: DistLike;
  if (typeof spec === 'number') {
    sigma = assertPositiveFinite(spec, 'sigma', fn);
    v = sigma * sigma;
    distribution = normalDist(0, sigma);
  } else {
    distribution = assertDistLike(spec, 'dist', fn);
    v = assertPositiveFinite(distribution.variance, 'the variance of dist', fn);
    sigma = Math.sqrt(v);
    // A mean such as a - a of a shifted law can have a rounding error.
    if (Math.abs(distribution.mean) > 1e-12 * sigma) {
      throw new RangeError(`${fn}: dist must have the mean 0 (got ${distribution.mean})`);
    }
  }

  const autocovariance = (lag: number): number => {
    const h = requireStochasticFinite(lag, 'lag', `${fn}.autocovariance`);
    if (!Number.isInteger(h)) {
      throw new RangeError(`${fn}.autocovariance: lag must be an integer`);
    }
    return h === 0 ? v : 0;
  };

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'WhiteNoiseProcess',
    timeType: 'discrete',
    c: 0,
    v,
    sigma,
    distribution,
    gaussian,
    isStationary: true,
    isInvertible: true,
    mean: () => 0,
    variance: () => v,
    covariance: (s: number, t: number) => autocovariance(t - s),
    autocovariance,
    spectralDensity: (omega: number) => {
      requireStochasticFinite(omega, 'omega', `${fn}.spectralDensity`);
      return v / (2 * Math.PI);
    },
  });
}
