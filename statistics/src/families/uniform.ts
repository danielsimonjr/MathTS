import { Complex } from '@danielsimonjr/mathts-core';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { buildDistribution } from './family-core/distribution-builder.js';
import { bernoulliEven } from './family-core/moments-engine.js';

// ======================================================================// uniformDist
// ======================================================================
/**
 * Create a Uniform distribution object.
 *
 * SciPy: `scipy.stats.uniform(loc=a, scale=b-a)`.
 *
 * @param a - Lower bound (default 0)
 * @param b - Upper bound (default 1, must be > a)
 * @returns Distribution object
 *
 * @example
 * const d = uniformDist(0, 10);
 * d.mean // 5
 */
export function uniformDist(a: f64 = 0, b: f64 = 1): Distribution {
  _noIgnoredOptions('uniformDist', arguments, 2);
  a = _numberArg('uniformDist', 'a', a);
  b = _numberArg('uniformDist', 'b', b);
  if (b <= a) throw new Error('uniformDist: b must be greater than a');
  const range = b - a;
  const logRange = Math.log(range);
  const mid = 0.5 * (a + b);

  return buildDistribution({
    kind: 'continuous',
    loc: a,
    scale: range,
    support: [a, b],
    pdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return x >= a && x <= b ? 1 / range : 0;
    },
    logpdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return x >= a && x <= b ? -logRange : -Infinity;
    },
    cdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= a) return 0;
      if (x >= b) return 1;
      return (x - a) / range;
    },
    logcdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= a) return -Infinity;
      if (x >= b) return 0;
      return Math.log(x - a) - logRange;
    },
    sf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= a) return 1;
      if (x >= b) return 0;
      return (b - x) / range;
    },
    logsf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= a) return 0;
      if (x >= b) return -Infinity;
      return Math.log(b - x) - logRange;
    },
    quantile: (p: f64) => {
      if (Number.isNaN(p)) return NaN;
      if (p <= 0) return a;
      if (p >= 1) return b;
      return a + p * range;
    },
    isf: (q: f64) => {
      if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
      if (q === 0) return b;
      if (q === 1) return a;
      return b - q * range;
    },
    ilogcdf: (logp: f64) => {
      if (Number.isNaN(logp) || logp > 0) return NaN;
      if (logp === 0) return b;
      if (logp === -Infinity) return a;
      return a + range * Math.exp(logp);
    },
    ilogccdf: (logq: f64) => {
      if (Number.isNaN(logq) || logq > 0) return NaN;
      if (logq === 0) return a;
      if (logq === -Infinity) return b;
      return b - range * Math.exp(logq);
    },
    mean: mid,
    variance: (range * range) / 12,
    skewness: 0,
    kurtosis: -1.2,
    mode: mid,
    median: () => mid,
    entropy: () => logRange,
    centralMoment: (n: number) => {
      if ((n & 1) === 1) return 0;
      return Math.pow(0.5 * range, n) / (n + 1);
    },
    characteristicFunction: (t: f64) => {
      if (Number.isNaN(t)) return new Complex(NaN, NaN);
      const u = 0.5 * t * range;
      const sinc = Math.abs(u) < 1e-8 ? 1 - (u * u) / 6 + (u * u * u * u) / 120 : Math.sin(u) / u;
      return new Complex(sinc * Math.cos(t * mid), sinc * Math.sin(t * mid));
    },
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      const u = 0.5 * t * range;
      const sinhc = Math.abs(u) < 1e-8 ? 1 + (u * u) / 6 + (u * u * u * u) / 120 : Math.sinh(u) / u;
      return Math.exp(t * mid) * sinhc;
    },
    cmgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      const u = 0.5 * t * range;
      return Math.abs(u) < 1e-8 ? 1 + (u * u) / 6 + (u * u * u * u) / 120 : Math.sinh(u) / u;
    },
    cgf: (t: f64) => {
      const u = 0.5 * Math.abs(t) * range;
      if (u < 1e-8) return t * mid + (u * u) / 6;
      return t * mid + u + Math.log(-Math.expm1(-2 * u) / (2 * u));
    },
    cumulant: (n: number) => {
      if (!Number.isInteger(n) || n < 1) {
        throw new RangeError(`cumulant: order must be a positive integer (got ${n})`);
      }
      if (n === 1) return mid;
      if ((n & 1) === 1) return 0;
      return (bernoulliEven(n) / n) * Math.pow(range, n);
    },
    sample: () => a + Math.random() * range,
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          out[i] = a + rng() * range;
        }
        return out;
      }),
  });
}
