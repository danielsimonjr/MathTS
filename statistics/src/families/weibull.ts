import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _gamma } from './scalars.js';
import { buildDistribution } from './family-core/distribution-builder.js';
import { log1mexp } from './family-core/tail-math.js';

const EULER_GAMMA = 0.5772156649015329;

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

  const logK = Math.log(k);
  const logLambda = Math.log(lambda);
  const invK = 1 / k;
  const g1 = _gamma(1 + invK);
  const g2 = _gamma(1 + 2 * invK);
  const g3 = _gamma(1 + 3 * invK);
  const g4 = _gamma(1 + 4 * invK);
  const varStd = g2 - g1 * g1;
  const stdStd = Math.sqrt(varStd);
  const skewness = (g3 - 3 * g1 * g2 + 2 * g1 * g1 * g1) / (stdStd * stdStd * stdStd);
  const kurtosis = (g4 - 4 * g1 * g3 + 6 * g1 * g1 * g2 - 3 * g1 ** 4) / (varStd * varStd) - 3;

  return buildDistribution({
    kind: 'continuous',
    loc: 0,
    scale: lambda,
    support: [0, Infinity],
    pdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x < 0 || x === Infinity) return 0;
      if (x === 0) return k === 1 ? 1 / lambda : k < 1 ? Infinity : 0;
      const z = x / lambda;
      return (k / lambda) * Math.pow(z, k - 1) * Math.exp(-Math.pow(z, k));
    },
    logpdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x < 0 || x === Infinity) return -Infinity;
      if (x === 0) return k === 1 ? -logLambda : k < 1 ? Infinity : -Infinity;
      const z = x / lambda;
      return logK - logLambda + (k - 1) * Math.log(z) - Math.pow(z, k);
    },
    cdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return 0;
      return -Math.expm1(-Math.pow(x / lambda, k));
    },
    logcdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return -Infinity;
      return log1mexp(Math.pow(x / lambda, k));
    },
    sf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return 1;
      return Math.exp(-Math.pow(x / lambda, k));
    },
    logsf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return 0;
      return -Math.pow(x / lambda, k);
    },
    quantile: (p: f64) => {
      if (Number.isNaN(p)) return NaN;
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      return lambda * Math.pow(-Math.log1p(-p), invK);
    },
    isf: (q: f64) => {
      if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
      if (q === 0) return Infinity;
      if (q === 1) return 0;
      return lambda * Math.pow(-Math.log(q), invK);
    },
    ilogcdf: (logp: f64) => {
      if (Number.isNaN(logp) || logp > 0) return NaN;
      if (logp === 0) return Infinity;
      if (logp === -Infinity) return 0;
      return lambda * Math.pow(-log1mexp(-logp), invK);
    },
    ilogccdf: (logq: f64) => {
      if (Number.isNaN(logq) || logq > 0) return NaN;
      if (logq === 0) return 0;
      if (logq === -Infinity) return Infinity;
      return lambda * Math.pow(-logq, invK);
    },
    hazard: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x < 0) return 0;
      if (x === 0) return k === 1 ? 1 / lambda : k < 1 ? Infinity : 0;
      return (k / lambda) * Math.pow(x / lambda, k - 1);
    },
    mean: lambda * g1,
    variance: lambda * lambda * varStd,
    skewness,
    kurtosis,
    mode: k > 1 ? lambda * Math.pow((k - 1) / k, invK) : 0,
    median: () => lambda * Math.pow(Math.LN2, invK),
    entropy: () => EULER_GAMMA * (1 - invK) + logLambda - logK + 1,
    rawMoment: (n: number) => Math.pow(lambda, n) * _gamma(1 + n * invK),
    sample: () => lambda * Math.pow(-Math.log(Math.random()), invK),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          const u = rng();
          out[i] = lambda * Math.pow(-Math.log(u < 1e-300 ? 1e-300 : u), invK);
        }
        return out;
      }),
  });
}
