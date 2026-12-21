import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { normalSampleRng } from '../probability-laws/gamma-sample.js';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { SQRT_2PI, _normalCdfStd, _normalQuantileStd } from './scalars.js';
import { _withSampleCount, _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _normalRandom } from './random.js';

// ======================================================================// logNormalDist
// ======================================================================
/**
 * Create a Log-Normal distribution object.
 *
 * SciPy: `scipy.stats.lognorm(s=sigma, scale=exp(mu))`.
 *
 * @param mu - Mean of the log (default 0)
 * @param sigma - Standard deviation of the log (default 1, positive)
 * @returns Distribution object
 *
 * @example
 * const d = logNormalDist(0, 1);
 * d.mean // e^0.5
 */
export function logNormalDist(mu: f64 = 0, sigma: f64 = 1): Distribution {
  _noIgnoredOptions('logNormalDist', arguments, 2);
  mu = _numberArg('logNormalDist', 'mu', mu);
  sigma = _numberArg('logNormalDist', 'sigma', sigma);
  if (sigma <= 0) throw prefixedDomainError('logNormalDist', 'sigma must be positive');
  return _withSampleCount({
    pdf: (x: f64) => {
      if (x <= 0) return 0;
      const lnx = Math.log(x);
      return Math.exp(-0.5 * ((lnx - mu) / sigma) ** 2) / (x * sigma * SQRT_2PI);
    },
    cdf: (x: f64) => {
      if (x <= 0) return 0;
      return _normalCdfStd((Math.log(x) - mu) / sigma);
    },
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      return Math.exp(mu + sigma * _normalQuantileStd(p));
    },
    mean: Math.exp(mu + (sigma * sigma) / 2),
    variance: (Math.exp(sigma * sigma) - 1) * Math.exp(2 * mu + sigma * sigma),
    sample: () => Math.exp(mu + sigma * _normalRandom()),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          out[i] = Math.exp(mu + sigma * normalSampleRng(rng));
        }
        return out;
      }),
  });
}
