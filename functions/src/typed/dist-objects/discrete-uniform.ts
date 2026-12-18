import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';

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
  const cdf = (x: f64): f64 => {
    if (x < lo) return 0;
    if (x >= hi) return 1;
    return (Math.floor(x) - lo + 1) / k;
  };
  return _withSampleCount({
    pdf: (x: f64) => (Number.isInteger(x) && x >= lo && x <= hi ? 1 / k : 0),
    cdf,
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      if (p <= 0) return lo;
      if (p >= 1) return hi;
      return Math.min(hi, lo + Math.ceil(p * k) - 1);
    },
    mean: (lo + hi) / 2,
    variance: (k * k - 1) / 12,
    sample: () => lo + Math.floor(Math.random() * k),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = lo + Math.floor(rng() * k);
        return out;
      }),
  });
}
