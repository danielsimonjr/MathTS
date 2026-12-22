import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { betaincClosedScalar } from '@danielsimonjr/mathts-core/special';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _logFactorial } from './scalars.js';

// ======================================================================// binomialDist
// ======================================================================
/**
 * Create a Binomial distribution object.
 *
 * SciPy: `scipy.stats.binom(n, p)`.
 *
 * @param n - Number of trials (positive integer)
 * @param p - Success probability (0 <= p <= 1)
 * @returns Distribution object
 *
 * @example
 * const d = binomialDist(10, 0.5);
 * d.mean // 5
 */
export function binomialDist(n: number, p: f64): Distribution {
  _noIgnoredOptions('binomialDist', arguments, 2);
  n = _numberArg('binomialDist', 'n', n);
  p = _numberArg('binomialDist', 'p', p);
  if (!Number.isInteger(n) || n < 0)
    throw new Error('binomialDist: n must be a non-negative integer');
  if (p < 0 || p > 1) throw prefixedDomainError('binomialDist', 'p must be in [0, 1]');
  const q = 1 - p;
  const drawBatch = (sz: number, rng: () => number): Float64Array => {
    const out = new Float64Array(sz);
    for (let j = 0; j < sz; j++) {
      let successes = 0;
      for (let i = 0; i < n; i++) {
        if (rng() < p) successes++;
      }
      out[j] = successes;
    }
    return out;
  };
  return _withSampleCount(
    {
      pdf: (k: f64) => {
        if (!Number.isInteger(k) || k < 0 || k > n) return 0;
        // Special cases: avoid 0 * log(0) = NaN
        if (p === 0) return k === 0 ? 1 : 0;
        if (p === 1) return k === n ? 1 : 0;
        const logC = _logFactorial(n) - _logFactorial(k) - _logFactorial(n - k);
        return Math.exp(logC + k * Math.log(p) + (n - k) * Math.log(q));
      },
      cdf: (k: f64) => {
        if (k < 0) return 0;
        if (k >= n) return 1;
        const kInt = Math.floor(k);
        // Use regularized incomplete beta: CDF = I_{1-p}(n-k, k+1)
        return betaincClosedScalar(q, n - kInt, kInt + 1);
      },
      quantile: (prob: f64) => {
        if (prob !== prob) return NaN;
        if (prob <= 0) return 0;
        if (prob >= 1) return n;
        let cumul = 0;
        for (let k = 0; k <= n; k++) {
          const logC = _logFactorial(n) - _logFactorial(k) - _logFactorial(n - k);
          cumul += Math.exp(logC + k * Math.log(p) + (n - k) * Math.log(q));
          if (cumul >= prob) return k;
        }
        return n;
      },
      mean: n * p,
      variance: n * p * q,
      sample: () => {
        let successes = 0;
        for (let i = 0; i < n; i++) {
          if (Math.random() < p) successes++;
        }
        return successes;
      },
      sampleN: (count: number, opts?: SampleNOptions) =>
        _sampleNDispatch(null, [], count, opts, drawBatch),
    },
    drawBatch
  );
}
