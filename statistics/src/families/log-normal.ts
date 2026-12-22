import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { normalSampleRng } from '../probability-laws/gamma-sample.js';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { SQRT_2PI, _normalCdfStd } from './scalars.js';
import { _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _normalRandom } from './random.js';
import { buildDistribution } from './family-core/distribution-builder.js';
import { quadGK } from './family-core/quadrature.js';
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
  const s2 = sigma * sigma;
  const es2 = Math.exp(s2);
  const logSigma = Math.log(sigma);
  const invSigma = 1 / sigma;

  return buildDistribution({
    kind: 'continuous',
    loc: 0,
    scale: Math.exp(mu),
    support: [0, Infinity],
    pdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return 0;
      const z = (Math.log(x) - mu) * invSigma;
      return Math.exp(-0.5 * z * z) / (x * sigma * SQRT_2PI);
    },
    logpdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return -Infinity;
      const lnx = Math.log(x);
      const z = (lnx - mu) * invSigma;
      return -lnx - logSigma - HALF_LOG_2PI - 0.5 * z * z;
    },
    cdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return 0;
      return _normalCdfStd((Math.log(x) - mu) * invSigma);
    },
    logcdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return -Infinity;
      return normalLogCdfStd((Math.log(x) - mu) * invSigma);
    },
    sf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return 1;
      return normalSfStd((Math.log(x) - mu) * invSigma);
    },
    logsf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return 0;
      return normalLogSfStd((Math.log(x) - mu) * invSigma);
    },
    quantile: (p: f64) => {
      if (Number.isNaN(p)) return NaN;
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      return Math.exp(mu + sigma * normalQuantileStdAccurate(p));
    },
    isf: (q: f64) => {
      if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
      if (q === 0) return Infinity;
      if (q === 1) return 0;
      return Math.exp(mu + sigma * normalIsfStd(q));
    },
    ilogcdf: (logp: f64) => {
      if (Number.isNaN(logp) || logp > 0) return NaN;
      if (logp === 0) return Infinity;
      if (logp === -Infinity) return 0;
      return Math.exp(mu + sigma * normalIlogcdfStd(logp));
    },
    ilogccdf: (logq: f64) => {
      if (Number.isNaN(logq) || logq > 0) return NaN;
      if (logq === 0) return 0;
      if (logq === -Infinity) return Infinity;
      return Math.exp(mu + sigma * normalIlogccdfStd(logq));
    },
    mean: Math.exp(mu + 0.5 * s2),
    variance: Math.expm1(s2) * Math.exp(2 * mu + s2),
    skewness: (es2 + 2) * Math.sqrt(Math.expm1(s2)),
    kurtosis: es2 * es2 * (es2 * es2 + 2 * es2 + 3) - 6,
    mode: Math.exp(mu - s2),
    median: () => Math.exp(mu),
    entropy: () => mu + 0.5 + logSigma + HALF_LOG_2PI,
    rawMoment: (n: number) => Math.exp(n * mu + 0.5 * n * n * s2),
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      if (t === 0) return 1;
      if (t > 0) return Infinity;
      return quadGK(
        (z) => Math.exp(t * Math.exp(mu + sigma * z) - 0.5 * z * z) / SQRT_2PI,
        -Infinity,
        Infinity
      );
    },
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
