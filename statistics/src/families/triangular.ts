import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _sampleNDispatch, _contSample } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { buildDistribution } from './family-core/distribution-builder.js';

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
  const range = b - a;
  const leftSpan = c - a;
  const rightSpan = b - c;
  const fc = leftSpan / range;
  const qC = rightSpan / range;
  const qPoly = a * a + c * c + b * b - a * c - a * b - c * b;
  const skewness =
    (Math.SQRT2 * (a + b - 2 * c) * (2 * a - b - c) * (a - 2 * b + c)) / (5 * Math.pow(qPoly, 1.5));

  const pdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x < a || x > b) return 0;
    if (x < c) return (2 * (x - a)) / (range * leftSpan);
    if (x > c) return (2 * (b - x)) / (range * rightSpan);
    return 2 / range;
  };
  const cdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x <= a) return 0;
    if (x >= b) return 1;
    return x < c
      ? ((x - a) * (x - a)) / (range * leftSpan)
      : 1 - ((b - x) * (b - x)) / (range * rightSpan);
  };
  const sfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x <= a) return 1;
    if (x >= b) return 0;
    return x < c
      ? 1 - ((x - a) * (x - a)) / (range * leftSpan)
      : ((b - x) * (b - x)) / (range * rightSpan);
  };
  const quantile = (p: f64): f64 => {
    if (Number.isNaN(p)) return NaN;
    if (p <= 0) return a;
    if (p >= 1) return b;
    return p < fc
      ? a + Math.sqrt(p * range * leftSpan)
      : b - Math.sqrt((1 - p) * range * rightSpan);
  };
  const isfFn = (q: f64): f64 => {
    if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
    if (q === 0) return b;
    if (q === 1) return a;
    return q <= qC
      ? b - Math.sqrt(q * range * rightSpan)
      : a + Math.sqrt((1 - q) * range * leftSpan);
  };

  return buildDistribution({
    kind: 'continuous',
    loc: a,
    scale: range,
    support: [a, b],
    pdf: pdfFn,
    logpdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      const d = pdfFn(x);
      return d <= 0 ? -Infinity : Math.log(d);
    },
    cdf: cdfFn,
    logcdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= a) return -Infinity;
      if (x >= b) return 0;
      return x < c
        ? 2 * Math.log(x - a) - Math.log(range * leftSpan)
        : Math.log1p(-((b - x) * (b - x)) / (range * rightSpan));
    },
    sf: sfFn,
    logsf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= a) return 0;
      if (x >= b) return -Infinity;
      return x >= c
        ? 2 * Math.log(b - x) - Math.log(range * rightSpan)
        : Math.log1p(-((x - a) * (x - a)) / (range * leftSpan));
    },
    quantile,
    isf: isfFn,
    ilogcdf: (logp: f64) => {
      if (Number.isNaN(logp) || logp > 0) return NaN;
      if (logp === 0) return b;
      if (logp === -Infinity) return a;
      const logFc = fc > 0 ? Math.log(fc) : -Infinity;
      if (logp <= logFc) {
        return a + Math.exp(0.5 * (logp + Math.log(range * leftSpan)));
      }
      return b - Math.sqrt(-Math.expm1(logp) * range * rightSpan);
    },
    ilogccdf: (logq: f64) => {
      if (Number.isNaN(logq) || logq > 0) return NaN;
      if (logq === 0) return a;
      if (logq === -Infinity) return b;
      const logQc = qC > 0 ? Math.log(qC) : -Infinity;
      if (logq <= logQc) {
        return b - Math.exp(0.5 * (logq + Math.log(range * rightSpan)));
      }
      return a + Math.sqrt(-Math.expm1(logq) * range * leftSpan);
    },
    mean: (a + c + b) / 3,
    variance: qPoly / 18,
    skewness,
    kurtosis: -0.6,
    mode: c,
    median: () =>
      c >= 0.5 * (a + b)
        ? a + Math.sqrt(0.5 * range * leftSpan)
        : b - Math.sqrt(0.5 * range * rightSpan),
    entropy: () => 0.5 + Math.log(0.5 * range),
    sample: () => _contSample(quantile, Math.random),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = _contSample(quantile, rng);
        return out;
      }),
  });
}
