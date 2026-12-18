import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch, _contSample } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';

/**
 * Rayleigh distribution (scale `sigma` > 0) — `scipy.stats.rayleigh(scale=sigma)`.
 * @example rayleighDist(2).mean // 2.5066282746
 */
export function rayleighDist(sigma: number): Distribution {
  _noIgnoredOptions('rayleighDist', arguments, 1);
  sigma = _numberArg('rayleighDist', 'sigma', sigma);
  if (sigma <= 0) throw prefixedDomainError('rayleighDist', 'sigma must be positive');
  const s2 = sigma * sigma;
  const quantile = (p: f64): f64 =>
    p <= 0 ? 0 : p >= 1 ? Infinity : sigma * Math.sqrt(-2 * Math.log(1 - p));
  return _withSampleCount({
    pdf: (x: f64) => (x < 0 ? 0 : (x / s2) * Math.exp(-(x * x) / (2 * s2))),
    cdf: (x: f64) => (x < 0 ? 0 : 1 - Math.exp(-(x * x) / (2 * s2))),
    quantile,
    mean: sigma * Math.sqrt(Math.PI / 2),
    variance: ((4 - Math.PI) / 2) * s2,
    sample: () => _contSample(quantile, Math.random),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = _contSample(quantile, rng);
        return out;
      }),
  });
}
