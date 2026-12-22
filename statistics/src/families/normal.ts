import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { SQRT_2PI, _normalCdfStd, _normalQuantileStd } from './scalars.js';
import { _withSampleCount, _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';

// ======================================================================// normalDist
// ======================================================================
/**
 * Create a normal (Gaussian) distribution object.
 *
 * SciPy: `scipy.stats.norm(loc=mu, scale=sigma)`.
 *
 * @param mu - Mean (default 0)
 * @param sigma - Standard deviation (default 1, must be positive)
 * @returns Distribution object
 *
 * @example
 * const d = normalDist(0, 1);
 * d.pdf(0)       // ~0.3989
 * d.cdf(0)       // 0.5
 * d.quantile(0.975) // ~1.96
 */
export function normalDist(mu: f64 = 0, sigma: f64 = 1): Distribution {
  _noIgnoredOptions('normalDist', arguments, 2);
  mu = _numberArg('normalDist', 'mu', mu);
  sigma = _numberArg('normalDist', 'sigma', sigma);
  if (sigma <= 0) throw prefixedDomainError('normalDist', 'sigma must be positive');
  const drawBatch = (count: number, rng: () => number): Float64Array => {
    const out = new Float64Array(count);
    for (let i = 0; i < count; i++) {
      // Keep the historical left-associative `mu + sigma * sqrt * cos`.
      // `mu + sigma * normalSampleRng(rng)` is `sigma * (sqrt * cos)` and
      // differs by 1 ULP for many (mu, sigma); chi-square / log-normal / t
      // already bound `z` first and stay identical through the helper.
      const u1 = rng();
      const u2 = rng();
      out[i] =
        mu +
        sigma * Math.sqrt(-2 * Math.log(u1 < 1e-300 ? 1e-300 : u1)) * Math.cos(2 * Math.PI * u2);
    }
    return out;
  };
  return _withSampleCount(
    {
      pdf: (x: f64) => Math.exp(-0.5 * ((x - mu) / sigma) ** 2) / (sigma * SQRT_2PI),
      cdf: (x: f64) => _normalCdfStd((x - mu) / sigma),
      quantile: (p: f64) => mu + sigma * _normalQuantileStd(p),
      mean: mu,
      variance: sigma * sigma,
      sample: () => {
        // Box-Muller transform
        const u1 = Math.random();
        const u2 = Math.random();
        return mu + sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      },
      sampleN: (n: number, opts?: SampleNOptions) =>
        _sampleNDispatch('normal', [mu, sigma], n, opts, drawBatch),
    },
    drawBatch
  );
}
