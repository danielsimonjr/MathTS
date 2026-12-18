import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch, _contSample } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';

/**
 * Triangular distribution on `[a, b]` with mode `c` — matches
 * `scipy.stats.triang((c-a)/(b-a), loc=a, scale=b-a)`.
 * @example triangularDist(0, 4, 6).mean // 3.3333333333
 */
export function triangularDist(a: number, c: number, b: number): Distribution {
  _noIgnoredOptions('triangularDist', arguments, 3);
  a = _numberArg('triangularDist', 'a', a);
  c = _numberArg('triangularDist', 'c', c);
  b = _numberArg('triangularDist', 'b', b);
  if (!(a <= c && c <= b && a < b))
    throw new Error('triangularDist: require a <= mode <= b, a < b');
  const quantile = (p: f64): f64 => {
    if (p !== p) return NaN;
    if (p <= 0) return a;
    if (p >= 1) return b;
    const fc = (c - a) / (b - a);
    return p < fc
      ? a + Math.sqrt(p * (b - a) * (c - a))
      : b - Math.sqrt((1 - p) * (b - a) * (b - c));
  };
  return _withSampleCount({
    pdf: (x: f64) => {
      if (x < a || x > b) return 0;
      if (x < c) return (2 * (x - a)) / ((b - a) * (c - a));
      if (x > c) return (2 * (b - x)) / ((b - a) * (b - c));
      return 2 / (b - a);
    },
    cdf: (x: f64) => {
      if (x <= a) return 0;
      if (x >= b) return 1;
      return x < c
        ? ((x - a) * (x - a)) / ((b - a) * (c - a))
        : 1 - ((b - x) * (b - x)) / ((b - a) * (b - c));
    },
    quantile,
    mean: (a + c + b) / 3,
    variance: (a * a + c * c + b * b - a * c - a * b - c * b) / 18,
    sample: () => _contSample(quantile, Math.random),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = _contSample(quantile, rng);
        return out;
      }),
  });
}
