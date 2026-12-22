import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _sampleNDispatch, _contSample } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { buildDistribution } from './family-core/distribution-builder.js';
import { zetaInteger } from './family-core/moments-engine.js';
import { log1mexp } from './family-core/tail-math.js';

// ======================================================================// Wave F — common distributions: Pareto, Rayleigh, triangular, discrete-uniform,
// Gumbel, inverse-Gaussian (Wald), and multivariate normal (stats gap-closure)
// ======================================================================
const EULER_GAMMA = 0.5772156649015329;
const ZETA_3 = 1.2020569031595942;
const GUMBEL_SKEW = (12 * Math.sqrt(6) * ZETA_3) / (Math.PI * Math.PI * Math.PI);
const LOG_LN2 = Math.log(Math.LN2);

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
  const logBeta = Math.log(beta);

  const quantile = (p: f64): f64 => {
    if (Number.isNaN(p)) return NaN;
    if (p <= 0) return -Infinity;
    if (p >= 1) return Infinity;
    return mu - beta * Math.log(-Math.log(p));
  };

  return buildDistribution({
    kind: 'continuous',
    loc: mu,
    scale: beta,
    support: [-Infinity, Infinity],
    pdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      const z = (x - mu) / beta;
      return (1 / beta) * Math.exp(-(z + Math.exp(-z)));
    },
    logpdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      const z = (x - mu) / beta;
      return -logBeta - z - Math.exp(-z);
    },
    cdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return Math.exp(-Math.exp(-(x - mu) / beta));
    },
    logcdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return -Math.exp(-(x - mu) / beta);
    },
    sf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      const ez = Math.exp(-(x - mu) / beta);
      return -Math.expm1(-ez);
    },
    logsf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      const z = (x - mu) / beta;
      if (z === Infinity) return -Infinity;
      if (z === -Infinity) return 0;
      if (z > 40) return -z;
      return log1mexp(Math.exp(-z));
    },
    quantile,
    isf: (q: f64) => {
      if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
      if (q === 0) return Infinity;
      if (q === 1) return -Infinity;
      return mu - beta * Math.log(-Math.log1p(-q));
    },
    ilogcdf: (logp: f64) => {
      if (Number.isNaN(logp) || logp > 0) return NaN;
      if (logp === 0) return Infinity;
      if (logp === -Infinity) return -Infinity;
      return mu - beta * Math.log(-logp);
    },
    ilogccdf: (logq: f64) => {
      if (Number.isNaN(logq) || logq > 0) return NaN;
      if (logq === 0) return -Infinity;
      if (logq === -Infinity) return Infinity;
      if (logq < -40) return mu - beta * logq;
      return mu - beta * Math.log(-log1mexp(-logq));
    },
    mean: mu + beta * EULER_GAMMA,
    variance: ((Math.PI * Math.PI) / 6) * beta * beta,
    skewness: GUMBEL_SKEW,
    kurtosis: 2.4,
    mode: mu,
    median: () => mu - beta * LOG_LN2,
    entropy: () => logBeta + EULER_GAMMA + 1,
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      const bt = beta * t;
      if (bt >= 1) return Infinity;
      return Math.exp(mu * t + _lgamma(1 - bt));
    },
    cumulant: (n: number) => {
      if (!Number.isInteger(n) || n < 1) {
        throw new RangeError(`cumulant: order must be a positive integer (got ${n})`);
      }
      if (n === 1) return mu + beta * EULER_GAMMA;
      return Math.exp(_lgamma(n) + n * logBeta) * zetaInteger(n);
    },
    sample: () => _contSample(quantile, Math.random),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = _contSample(quantile, rng);
        return out;
      }),
  });
}
