import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch, _contSample } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _normalCdfStd } from './scalars.js';

/**
 * Inverse-Gaussian (Wald) distribution — mean `mu` > 0, shape `lambda` > 0.
 * SciPy: `scipy.stats.invgauss(mu/lambda, scale=lambda)`. The SciPy mean is `mu_scipy * scale`;
 * here `mu` is the actual mean directly.
 * @example invGaussDist(1, 1).pdf(1) // 0.3989422804
 */
export function invGaussDist(mu: number, lambda: number): Distribution {
  _noIgnoredOptions('invGaussDist', arguments, 2);
  mu = _numberArg('invGaussDist', 'mu', mu);
  lambda = _numberArg('invGaussDist', 'lambda', lambda);
  if (mu <= 0 || lambda <= 0)
    throw prefixedDomainError('invGaussDist', 'mu and lambda must be positive');
  const quantile = (p: f64): f64 => {
    if (p !== p) return NaN;
    // No closed form — bisection on the (monotone) CDF.
    if (p <= 0) return 0;
    if (p >= 1) return Infinity;
    let lo = 1e-9;
    let hi = mu * 100;
    for (let it = 0; it < 200; it++) {
      const mid = (lo + hi) / 2;
      if (cdf(mid) < p) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };
  const cdf = (x: f64): f64 => {
    if (x <= 0) return 0;
    const a = Math.sqrt(lambda / x) * (x / mu - 1);
    const b = -Math.sqrt(lambda / x) * (x / mu + 1);
    return _normalCdfStd(a) + Math.exp((2 * lambda) / mu) * _normalCdfStd(b);
  };
  return _withSampleCount({
    pdf: (x: f64) => {
      if (x <= 0) return 0;
      return (
        Math.sqrt(lambda / (2 * Math.PI * x * x * x)) *
        Math.exp((-lambda * (x - mu) * (x - mu)) / (2 * mu * mu * x))
      );
    },
    cdf,
    quantile,
    mean: mu,
    variance: (mu * mu * mu) / lambda,
    sample: () => _contSample(quantile, Math.random),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = _contSample(quantile, rng);
        return out;
      }),
  });
}
