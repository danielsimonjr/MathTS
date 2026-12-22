import { Complex } from '@danielsimonjr/mathts-core';
import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { buildDistribution } from './family-core/distribution-builder.js';
import { log1mexp } from './family-core/tail-math.js';

// ======================================================================// exponentialDist
// ======================================================================
/**
 * Create an Exponential distribution object.
 *
 * SciPy: `scipy.stats.expon(scale=1/lambda)`. The argument is the RATE (`mean = 1/lambda`), so `scale = 1/rate`.
 *
 * @param lambda - Rate parameter (positive)
 * @returns Distribution object
 *
 * @example
 * const d = exponentialDist(2);
 * d.mean // 0.5
 */
export function exponentialDist(lambda: f64 = 1): Distribution {
  _noIgnoredOptions('exponentialDist', arguments, 1);
  lambda = _numberArg('exponentialDist', 'lambda', lambda);
  if (lambda <= 0) throw prefixedDomainError('exponentialDist', 'lambda must be positive');
  const logLambda = Math.log(lambda);
  const scale = 1 / lambda;

  return buildDistribution({
    kind: 'continuous',
    loc: 0,
    scale,
    support: [0, Infinity],
    pdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return x < 0 ? 0 : lambda * Math.exp(-lambda * x);
    },
    logpdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return x < 0 ? -Infinity : logLambda - lambda * x;
    },
    cdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return x <= 0 ? 0 : -Math.expm1(-lambda * x);
    },
    logcdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return x <= 0 ? -Infinity : log1mexp(lambda * x);
    },
    sf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return x <= 0 ? 1 : Math.exp(-lambda * x);
    },
    logsf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return x <= 0 ? 0 : -lambda * x;
    },
    quantile: (p: f64) => {
      if (Number.isNaN(p)) return NaN;
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      return -Math.log1p(-p) / lambda;
    },
    isf: (q: f64) => {
      if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
      if (q === 0) return Infinity;
      if (q === 1) return 0;
      return -Math.log(q) / lambda;
    },
    ilogcdf: (logp: f64) => {
      if (Number.isNaN(logp) || logp > 0) return NaN;
      if (logp === 0) return Infinity;
      if (logp === -Infinity) return 0;
      return -log1mexp(-logp) / lambda;
    },
    ilogccdf: (logq: f64) => {
      if (Number.isNaN(logq) || logq > 0) return NaN;
      if (logq === 0) return 0;
      if (logq === -Infinity) return Infinity;
      return -logq / lambda;
    },
    hazard: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return x < 0 ? 0 : lambda;
    },
    mean: scale,
    variance: scale * scale,
    skewness: 2,
    kurtosis: 6,
    mode: 0,
    median: () => Math.LN2 / lambda,
    entropy: () => 1 - logLambda,
    rawMoment: (n: number) => Math.exp(_lgamma(n + 1) - n * logLambda),
    characteristicFunction: (t: f64) => {
      if (Number.isNaN(t)) return new Complex(NaN, NaN);
      const denom = lambda * lambda + t * t;
      return new Complex((lambda * lambda) / denom, (lambda * t) / denom);
    },
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      return t < lambda ? lambda / (lambda - t) : Infinity;
    },
    cumulant: (n: number) => {
      if (!Number.isInteger(n) || n < 1) {
        throw new RangeError(`cumulant: order must be a positive integer (got ${n})`);
      }
      return Math.exp(_lgamma(n) - n * logLambda);
    },
    sample: () => -Math.log(Math.random()) / lambda,
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch('exponential', [lambda], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          const u = rng();
          out[i] = -Math.log(u < 1e-300 ? 1e-300 : u) / lambda;
        }
        return out;
      }),
  });
}
