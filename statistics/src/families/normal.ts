import { Complex } from '@danielsimonjr/mathts-core';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { SQRT_2PI, _normalCdfStd } from './scalars.js';
import { _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { buildDistribution } from './family-core/distribution-builder.js';
import {
  normalIlogccdfStd,
  normalIlogcdfStd,
  normalIsfStd,
  normalLogCdfStd,
  normalLogSfStd,
  normalQuantileStdAccurate,
  normalSfStd,
} from './family-core/tail-math.js';

const HALF_LOG_2PI = 0.5 * Math.log(2 * Math.PI);
const HALF_LOG_2PI_E = 0.5 * (1 + Math.log(2 * Math.PI));

/** Double factorial (2k - 1)!! for non-negative integer k. */
function oddDoubleFactorial(k: number): f64 {
  let prod = 1;
  for (let i = 1; i <= k; i++) prod *= 2 * i - 1;
  return prod;
}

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
  const logSigma = Math.log(sigma);
  const invSigma = 1 / sigma;
  const variance = sigma * sigma;
  const drawBatch = (count: number, rng: () => number): Float64Array => {
    const out = new Float64Array(count);
    for (let i = 0; i < count; i++) {
      // Keep the historical left-associative `mu + sigma * sqrt * cos`.
      const u1 = rng();
      const u2 = rng();
      out[i] =
        mu +
        sigma * Math.sqrt(-2 * Math.log(u1 < 1e-300 ? 1e-300 : u1)) * Math.cos(2 * Math.PI * u2);
    }
    return out;
  };

  return buildDistribution({
    kind: 'continuous',
    loc: mu,
    scale: sigma,
    support: [-Infinity, Infinity],
    pdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      const z = (x - mu) * invSigma;
      return Math.exp(-0.5 * z * z) / (sigma * SQRT_2PI);
    },
    logpdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      const z = (x - mu) * invSigma;
      return -0.5 * z * z - logSigma - HALF_LOG_2PI;
    },
    cdf: (x: f64) => (Number.isNaN(x) ? NaN : _normalCdfStd((x - mu) * invSigma)),
    logcdf: (x: f64) => (Number.isNaN(x) ? NaN : normalLogCdfStd((x - mu) * invSigma)),
    sf: (x: f64) => (Number.isNaN(x) ? NaN : normalSfStd((x - mu) * invSigma)),
    logsf: (x: f64) => (Number.isNaN(x) ? NaN : normalLogSfStd((x - mu) * invSigma)),
    quantile: (p: f64) => {
      if (Number.isNaN(p)) return NaN;
      if (p <= 0) return -Infinity;
      if (p >= 1) return Infinity;
      return mu + sigma * normalQuantileStdAccurate(p);
    },
    isf: (q: f64) => {
      if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
      if (q === 0) return Infinity;
      if (q === 1) return -Infinity;
      return mu + sigma * normalIsfStd(q);
    },
    ilogcdf: (logp: f64) => {
      const z = normalIlogcdfStd(logp);
      return Number.isNaN(z) ? NaN : mu + sigma * z;
    },
    ilogccdf: (logq: f64) => {
      const z = normalIlogccdfStd(logq);
      return Number.isNaN(z) ? NaN : mu + sigma * z;
    },
    mean: mu,
    variance,
    skewness: 0,
    kurtosis: 0,
    mode: mu,
    median: () => mu,
    entropy: () => HALF_LOG_2PI_E + logSigma,
    centralMoment: (n: number) => {
      if ((n & 1) === 1) return 0;
      return Math.pow(sigma, n) * oddDoubleFactorial(n >> 1);
    },
    characteristicFunction: (t: f64) => {
      if (Number.isNaN(t)) return new Complex(NaN, NaN);
      const env = Math.exp(-0.5 * variance * t * t);
      return new Complex(env * Math.cos(mu * t), env * Math.sin(mu * t));
    },
    mgf: (t: f64) => (Number.isNaN(t) ? NaN : Math.exp(mu * t + 0.5 * variance * t * t)),
    cgf: (t: f64) => mu * t + 0.5 * variance * t * t,
    cmgf: (t: f64) => (Number.isNaN(t) ? NaN : Math.exp(0.5 * variance * t * t)),
    cumulant: (n: number) => {
      if (!Number.isInteger(n) || n < 1) {
        throw new RangeError(`cumulant: order must be a positive integer (got ${n})`);
      }
      if (n === 1) return mu;
      if (n === 2) return variance;
      return 0;
    },
    sample: () => {
      // Box-Muller transform
      const u1 = Math.random();
      const u2 = Math.random();
      return mu + sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    },
    drawBatch,
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch('normal', [mu, sigma], n, opts, drawBatch),
  });
}
