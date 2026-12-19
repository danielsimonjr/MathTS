import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';

// ======================================================================// exponentialDist
// ======================================================================
/**
 * Create an Exponential distribution object.
 *
 * SciPy: `scipy.stats.expon(scale=1/lambda)`. The argument is the RATE (`mean = 1/lambda`), so `scale = 1/rate`.
 *
 * @param lambda - Rate parameter (positive)
 * @returns Distribution object
 *
 * @example
 * const d = exponentialDist(2);
 * d.mean // 0.5
 */
export function exponentialDist(lambda: f64 = 1): Distribution {
  _noIgnoredOptions('exponentialDist', arguments, 1);
  lambda = _numberArg('exponentialDist', 'lambda', lambda);
  if (lambda <= 0) throw prefixedDomainError('exponentialDist', 'lambda must be positive');
  return _withSampleCount({
    pdf: (x: f64) => (x < 0 ? 0 : lambda * Math.exp(-lambda * x)),
    cdf: (x: f64) => (x < 0 ? 0 : 1 - Math.exp(-lambda * x)),
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      return -Math.log(1 - p) / lambda;
    },
    mean: 1 / lambda,
    variance: 1 / (lambda * lambda),
    sample: () => -Math.log(Math.random()) / lambda,
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch('exponential', [lambda], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          const u = rng();
          out[i] = -Math.log(u < 1e-300 ? 1e-300 : u) / lambda;
        }
        return out;
      }),
  });
}
