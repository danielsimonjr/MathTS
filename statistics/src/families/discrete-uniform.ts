import { Complex } from '@danielsimonjr/mathts-core';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { buildDistribution } from './family-core/distribution-builder.js';

/**
 * Discrete uniform distribution on the integers `lo..hi` (inclusive) — matches
 * `scipy.stats.randint(lo, hi+1)`.
 * @example discreteUniformDist(1, 6).pmf(3) // 0.1666666667
 */
export function discreteUniformDist(lo: number, hi: number): Distribution {
  _noIgnoredOptions('discreteUniformDist', arguments, 2);
  lo = _numberArg('discreteUniformDist', 'lo', lo);
  hi = _numberArg('discreteUniformDist', 'hi', hi);
  if (!Number.isInteger(lo) || !Number.isInteger(hi) || hi < lo) {
    throw new Error('discreteUniformDist: require integer lo <= hi');
  }
  const k = hi - lo + 1;
  const logK = Math.log(k);

  const cdf = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x < lo) return 0;
    if (x >= hi) return 1;
    return (Math.floor(x) - lo + 1) / k;
  };
  const sf = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x < lo) return 1;
    if (x >= hi) return 0;
    return (hi - Math.floor(x)) / k;
  };

  return buildDistribution({
    kind: 'discrete',
    loc: 0,
    scale: 1,
    support: [lo, hi],
    pdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return Number.isInteger(x) && x >= lo && x <= hi ? 1 / k : 0;
    },
    logpdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return Number.isInteger(x) && x >= lo && x <= hi ? -logK : -Infinity;
    },
    cdf,
    logcdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x < lo) return -Infinity;
      if (x >= hi) return 0;
      return Math.log(Math.floor(x) - lo + 1) - logK;
    },
    sf,
    logsf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x < lo) return 0;
      if (x >= hi) return -Infinity;
      return Math.log(hi - Math.floor(x)) - logK;
    },
    quantile: (p: f64) => {
      if (Number.isNaN(p)) return NaN;
      if (p <= 0) return lo;
      if (p >= 1) return hi;
      return Math.min(hi, lo + Math.ceil(p * k) - 1);
    },
    isf: (q: f64) => {
      if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
      if (q === 0) return hi;
      if (q === 1) return lo;
      return Math.max(lo, hi - Math.floor(q * k));
    },
    mean: (lo + hi) / 2,
    variance: (k * k - 1) / 12,
    skewness: k > 1 ? 0 : NaN,
    kurtosis: k > 1 ? (-6 * (k * k + 1)) / (5 * (k * k - 1)) : NaN,
    mode: lo,
    entropy: () => logK,
    characteristicFunction: (t: f64) => {
      if (Number.isNaN(t)) return new Complex(NaN, NaN);
      const halfT = 0.5 * t;
      const sinHalf = Math.sin(halfT);
      if (Math.abs(sinHalf) < 1e-12) {
        // t is a multiple of 2*pi -> exp(i*t*j) = 1 for every integer j
        return new Complex(1, 0);
      }
      const mag = Math.sin(0.5 * k * t) / (k * sinHalf);
      const phase = 0.5 * (lo + hi) * t;
      return new Complex(mag * Math.cos(phase), mag * Math.sin(phase));
    },
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      if (Math.abs(t) < 1e-12) return 1;
      return (Math.exp(t * lo) * Math.expm1(t * k)) / (k * Math.expm1(t));
    },
    fmgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      if (t === 1) return 1;
      return (Math.pow(t, lo) * (Math.pow(t, k) - 1)) / (k * (t - 1));
    },
    sample: () => lo + Math.floor(Math.random() * k),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = lo + Math.floor(rng() * k);
        return out;
      }),
  });
}
