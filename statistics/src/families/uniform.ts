import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';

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
  return _withSampleCount({
    pdf: (x: f64) => (x >= a && x <= b ? 1 / range : 0),
    cdf: (x: f64) => {
      if (x < a) return 0;
      if (x > b) return 1;
      return (x - a) / range;
    },
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      if (p <= 0) return a;
      if (p >= 1) return b;
      return a + p * range;
    },
    mean: (a + b) / 2,
    variance: (range * range) / 12,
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
