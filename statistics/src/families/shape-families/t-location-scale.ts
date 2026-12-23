import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { tDist } from '../student-t.js';

/**
 * Student t distribution with a location and a scale: `mu + sigma * T` with `T ~ t(nu)`.
 *
 * MATLAB: `makedist('tLocationScale', mu, sigma, nu)` (same parameter order).
 * SciPy: `scipy.stats.t(nu, mu, sigma)`. The variance is `sigma^2 nu / (nu - 2)` for `nu > 2`.
 *
 * @param mu - Location
 * @param sigma - Scale (positive)
 * @param nu - Degrees of freedom (positive)
 * @returns Distribution object
 *
 * @example
 * tLocationScaleDist(1, 2, 5).mean // 1
 */
export function tLocationScaleDist(mu: f64, sigma: f64, nu: f64): Distribution {
  _noIgnoredOptions('tLocationScaleDist', arguments, 3);
  mu = _numberArg('tLocationScaleDist', 'mu', mu);
  sigma = _numberArg('tLocationScaleDist', 'sigma', sigma);
  nu = _numberArg('tLocationScaleDist', 'nu', nu);
  if (!Number.isFinite(mu)) throw prefixedDomainError('tLocationScaleDist', 'mu must be finite');
  if (!(sigma > 0) || sigma === Infinity) {
    throw prefixedDomainError('tLocationScaleDist', 'sigma must be a finite positive number');
  }
  if (!(nu > 0)) throw prefixedDomainError('tLocationScaleDist', 'nu must be positive');
  return tDist(nu).withLocScale(mu, sigma);
}
