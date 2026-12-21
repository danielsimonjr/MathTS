import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _gamma } from './scalars.js';

// ======================================================================// weibullDist
// ======================================================================
/**
 * Create a Weibull distribution object.
 *
 * SciPy: `scipy.stats.weibull_min(k, scale=lambda)`.
 *
 * @param k - Shape parameter (positive)
 * @param lambda - Scale parameter (positive, default 1)
 * @returns Distribution object
 *
 * @example
 * const d = weibullDist(2, 1);
 * d.mean // sqrt(pi) / 2
 */
export function weibullDist(k: f64, lambda: f64 = 1): Distribution {
  _noIgnoredOptions('weibullDist', arguments, 2);
  k = _numberArg('weibullDist', 'k', k);
  lambda = _numberArg('weibullDist', 'lambda', lambda);
  if (k <= 0 || lambda <= 0)
    throw prefixedDomainError('weibullDist', 'k and lambda must be positive');
  return _withSampleCount({
    pdf: (x: f64) => {
      if (x < 0) return 0;
      if (x === 0) return k === 1 ? 1 / lambda : k < 1 ? Infinity : 0;
      return (k / lambda) * Math.pow(x / lambda, k - 1) * Math.exp(-Math.pow(x / lambda, k));
    },
    cdf: (x: f64) => {
      if (x < 0) return 0;
      return 1 - Math.exp(-Math.pow(x / lambda, k));
    },
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      return lambda * Math.pow(-Math.log(1 - p), 1 / k);
    },
    mean: lambda * _gamma(1 + 1 / k),
    variance: lambda * lambda * (_gamma(1 + 2 / k) - _gamma(1 + 1 / k) ** 2),
    sample: () => lambda * Math.pow(-Math.log(Math.random()), 1 / k),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          const u = rng();
          out[i] = lambda * Math.pow(-Math.log(u < 1e-300 ? 1e-300 : u), 1 / k);
        }
        return out;
      }),
  });
}
