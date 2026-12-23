import { Complex } from '@danielsimonjr/mathts-core';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { tailedFamily } from './family-shell.js';
import { openUniform } from '../parametric-families/family-helper.js';

/**
 * Laplace (double exponential) distribution with density `exp(-|x - mu| / b) / (2 b)`.
 *
 * SciPy: `scipy.stats.laplace(mu, b)`. Wolfram: `LaplaceDistribution[mu, b]`.
 *
 * @param mu - Location (mean), default 0
 * @param b - Scale (positive), default 1
 * @returns Distribution object
 *
 * @example
 * laplaceDist(1, 2).variance // 8
 */
export function laplaceDist(mu: f64 = 0, b: f64 = 1): Distribution {
  _noIgnoredOptions('laplaceDist', arguments, 2);
  mu = _numberArg('laplaceDist', 'mu', mu);
  b = _numberArg('laplaceDist', 'b', b);
  if (!Number.isFinite(mu)) throw prefixedDomainError('laplaceDist', 'mu must be finite');
  if (!(b > 0) || b === Infinity) {
    throw prefixedDomainError('laplaceDist', 'b must be a finite positive number');
  }
  const logTail = (z: f64): f64 => (z >= 0 ? -Math.LN2 - z : Math.log1p(-0.5 * Math.exp(z)));
  const lower = (p: f64): f64 => (p <= 0.5 ? Math.log(2 * p) : -Math.log(2 * (1 - p)));
  return tailedFamily({
    support: [-Infinity, Infinity],
    logpdf: (z) => -Math.LN2 - Math.abs(z),
    logcdf: (z) => logTail(-z),
    logsf: logTail,
    quantile: lower,
    isf: (q) => -lower(q),
    mean: 0,
    variance: 2,
    skewness: 0,
    kurtosis: 3,
    mode: 0,
    entropy: () => 1 + Math.LN2,
    rawMoment: (n) => {
      if (n % 2 === 1) return 0;
      let f = 1;
      for (let i = 2; i <= n; i++) f *= i;
      return f;
    },
    characteristicFunction: (t) => new Complex(1 / (1 + t * t), 0),
    mgf: (t) => (Math.abs(t) < 1 ? 1 / (1 - t * t) : Number.isNaN(t) ? NaN : Infinity),
    draw: (rng) => lower(openUniform(rng)),
  }).withLocScale(mu, b);
}
