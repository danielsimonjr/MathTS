import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch, _contSample } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';

// ======================================================================// Wave F — common distributions: Pareto, Rayleigh, triangular, discrete-uniform,
// Gumbel, inverse-Gaussian (Wald), and multivariate normal (stats gap-closure)
// ======================================================================
const EULER_GAMMA = 0.5772156649015329;

/**
 * Gumbel (right / maximum) distribution (location `mu`, scale `beta` > 0) —
 * `scipy.stats.gumbel_r(loc=mu, scale=beta)`.
 * @example gumbelDist(1, 2).cdf(3) // 0.6922006276
 */
export function gumbelDist(mu: number, beta: number): Distribution {
  _noIgnoredOptions('gumbelDist', arguments, 2);
  mu = _numberArg('gumbelDist', 'mu', mu);
  beta = _numberArg('gumbelDist', 'beta', beta);
  if (beta <= 0) throw prefixedDomainError('gumbelDist', 'scale beta must be positive');
  const quantile = (p: f64): f64 =>
    p <= 0 ? -Infinity : p >= 1 ? Infinity : mu - beta * Math.log(-Math.log(p));
  return _withSampleCount({
    pdf: (x: f64) => {
      const z = (x - mu) / beta;
      return (1 / beta) * Math.exp(-(z + Math.exp(-z)));
    },
    cdf: (x: f64) => Math.exp(-Math.exp(-(x - mu) / beta)),
    quantile,
    mean: mu + beta * EULER_GAMMA,
    variance: ((Math.PI * Math.PI) / 6) * beta * beta,
    sample: () => _contSample(quantile, Math.random),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = _contSample(quantile, rng);
        return out;
      }),
  });
}
