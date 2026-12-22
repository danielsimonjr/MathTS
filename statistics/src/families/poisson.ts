import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { gammaincScalar } from '@danielsimonjr/mathts-core/special';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _logFactorial } from './scalars.js';

// ======================================================================// poissonDist
// ======================================================================
/**
 * Create a Poisson distribution object.
 *
 * SciPy: `scipy.stats.poisson(lambda)`.
 *
 * @param lambda - Rate parameter (positive)
 * @returns Distribution object
 *
 * @example
 * const d = poissonDist(5);
 * d.mean // 5
 */
export function poissonDist(lambda: f64): Distribution {
  _noIgnoredOptions('poissonDist', arguments, 1);
  lambda = _numberArg('poissonDist', 'lambda', lambda);
  if (lambda <= 0) throw prefixedDomainError('poissonDist', 'lambda must be positive');
  const drawBatch = (count: number, rng: () => number): Float64Array => {
    const out = new Float64Array(count);
    const L = Math.exp(-lambda);
    for (let j = 0; j < count; j++) {
      let kk = 0;
      let pp = 1;
      do {
        kk++;
        pp *= rng();
      } while (pp > L);
      out[j] = kk - 1;
    }
    return out;
  };
  return _withSampleCount(
    {
      pdf: (k: f64) => {
        if (!Number.isInteger(k) || k < 0) return 0;
        return Math.exp(k * Math.log(lambda) - lambda - _logFactorial(k));
      },
      cdf: (k: f64) => {
        if (k < 0) return 0;
        const kInt = Math.floor(k);
        // P(X <= k) = Q(k+1, lambda) = 1 - P(k+1, lambda)
        return 1 - gammaincScalar(kInt + 1, lambda);
      },
      quantile: (p: f64) => {
        if (p !== p) return NaN;
        if (p <= 0) return 0;
        if (p >= 1) return Infinity;
        let cumul = 0;
        for (let k = 0; k < 1000; k++) {
          cumul += Math.exp(k * Math.log(lambda) - lambda - _logFactorial(k));
          if (cumul >= p) return k;
        }
        return Infinity;
      },
      mean: lambda,
      variance: lambda,
      sample: () => {
        // Knuth's algorithm
        const L = Math.exp(-lambda);
        let k = 0;
        let p = 1;
        do {
          k++;
          p *= Math.random();
        } while (p > L);
        return k - 1;
      },
      sampleN: (n: number, opts?: SampleNOptions) => _sampleNDispatch(null, [], n, opts, drawBatch),
    },
    drawBatch
  );
}
