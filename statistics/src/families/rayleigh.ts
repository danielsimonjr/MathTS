import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _sampleNDispatch, _contSample } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _gamma, _normalCdfStd } from './scalars.js';
import { buildDistribution } from './family-core/distribution-builder.js';
import { log1mexp } from './family-core/tail-math.js';

const EULER_GAMMA = 0.5772156649015329;
const SQRT_HALF_PI = Math.sqrt(Math.PI / 2);
const RAYLEIGH_SKEW = (2 * Math.sqrt(Math.PI) * (Math.PI - 3)) / Math.pow(4 - Math.PI, 1.5);
const RAYLEIGH_KURT =
  -(6 * Math.PI * Math.PI - 24 * Math.PI + 16) / ((4 - Math.PI) * (4 - Math.PI));

/**
 * Rayleigh distribution (scale `sigma` > 0) — `scipy.stats.rayleigh(scale=sigma)`.
 * @example rayleighDist(2).mean // 2.5066282746
 */
export function rayleighDist(sigma: number): Distribution {
  _noIgnoredOptions('rayleighDist', arguments, 1);
  sigma = _numberArg('rayleighDist', 'sigma', sigma);
  if (sigma <= 0) throw prefixedDomainError('rayleighDist', 'sigma must be positive');
  const s2 = sigma * sigma;
  const logSigma = Math.log(sigma);

  const quantile = (p: f64): f64 => {
    if (Number.isNaN(p)) return NaN;
    if (p <= 0) return 0;
    if (p >= 1) return Infinity;
    return sigma * Math.sqrt(-2 * Math.log1p(-p));
  };

  return buildDistribution({
    kind: 'continuous',
    loc: 0,
    scale: sigma,
    support: [0, Infinity],
    pdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return x < 0 ? 0 : (x / s2) * Math.exp(-(x * x) / (2 * s2));
    },
    logpdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return -Infinity;
      return Math.log(x) - 2 * logSigma - (x * x) / (2 * s2);
    },
    cdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return x <= 0 ? 0 : -Math.expm1(-(x * x) / (2 * s2));
    },
    logcdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return x <= 0 ? -Infinity : log1mexp((x * x) / (2 * s2));
    },
    sf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return x <= 0 ? 1 : Math.exp(-(x * x) / (2 * s2));
    },
    logsf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return x <= 0 ? 0 : -(x * x) / (2 * s2);
    },
    quantile,
    isf: (q: f64) => {
      if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
      if (q === 0) return Infinity;
      if (q === 1) return 0;
      return sigma * Math.sqrt(-2 * Math.log(q));
    },
    ilogcdf: (logp: f64) => {
      if (Number.isNaN(logp) || logp > 0) return NaN;
      if (logp === 0) return Infinity;
      if (logp === -Infinity) return 0;
      return sigma * Math.sqrt(-2 * log1mexp(-logp));
    },
    ilogccdf: (logq: f64) => {
      if (Number.isNaN(logq) || logq > 0) return NaN;
      if (logq === 0) return 0;
      if (logq === -Infinity) return Infinity;
      return sigma * Math.sqrt(-2 * logq);
    },
    hazard: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return x < 0 ? 0 : x / s2;
    },
    mean: sigma * SQRT_HALF_PI,
    variance: ((4 - Math.PI) / 2) * s2,
    skewness: RAYLEIGH_SKEW,
    kurtosis: RAYLEIGH_KURT,
    mode: sigma,
    median: () => sigma * Math.sqrt(2 * Math.LN2),
    entropy: () => 1 + logSigma - 0.5 * Math.LN2 + 0.5 * EULER_GAMMA,
    rawMoment: (n: number) => Math.pow(sigma * Math.SQRT2, n) * _gamma(1 + n / 2),
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      const st = sigma * t;
      // 1 + sigma*t * exp(sigma^2*t^2 / 2) * sqrt(2*pi) * Phi(sigma*t)
      return 1 + st * Math.exp(0.5 * st * st) * Math.sqrt(2 * Math.PI) * _normalCdfStd(st);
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
