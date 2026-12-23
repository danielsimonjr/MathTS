import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { tailedFamily, momentsFromLogDensity } from './family-shell.js';

/**
 * Log-uniform (reciprocal) distribution on `[lower, upper]`: density `1 / (x ln(upper / lower))`.
 *
 * SciPy: `scipy.stats.loguniform(lower, upper)`. MATLAB: `LoguniformDistribution`.
 *
 * @param lower - Lower bound (positive)
 * @param upper - Upper bound (`upper > lower`)
 * @returns Distribution object
 *
 * @example
 * logUniformDist(1, 100).median() // 10
 */
export function logUniformDist(lower: f64, upper: f64): Distribution {
  _noIgnoredOptions('logUniformDist', arguments, 2);
  lower = _numberArg('logUniformDist', 'lower', lower);
  upper = _numberArg('logUniformDist', 'upper', upper);
  if (!(lower > 0) || !(upper > lower) || upper === Infinity) {
    throw prefixedDomainError('logUniformDist', 'requires 0 < lower < upper < Infinity');
  }
  const width = Math.log(upper / lower);
  const logWidth = Math.log(width);
  // Upper end of X / lower.
  const r = upper / lower;
  const raw = (n: number): f64 => Math.expm1(n * width) / (n * width);
  const logpdf = (z: f64): f64 => -Math.log(z) - logWidth;
  const mean = raw(1);
  // The raw moments cancel in the central ones when the interval is narrow; quadrature does not.
  const m = momentsFromLogDensity(logpdf, 1, r, mean);
  return tailedFamily({
    support: [1, r],
    logpdf,
    logpdfAtEnd: logpdf,
    logcdf: (z) => Math.log(Math.log(z) / width),
    logsf: (z) => Math.log(Math.log(r / z) / width),
    quantile: (p) => Math.exp(p * width),
    isf: (q) => r * Math.exp(-q * width),
    mean,
    variance: m.variance,
    skewness: m.skewness,
    kurtosis: m.kurtosis,
    mode: 1,
    entropy: () => 0.5 * width + logWidth,
    rawMoment: raw,
    draw: (rng) => Math.exp(rng() * width),
  }).withLocScale(0, lower);
}
