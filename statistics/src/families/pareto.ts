import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _sampleNDispatch, _contSample } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { buildDistribution } from './family-core/distribution-builder.js';
import { log1mexp } from './family-core/tail-math.js';

/**
 * Pareto Type I distribution (shape `b` > 0, scale `xm` > 0, support `[xm, ∞)`) —
 * `scipy.stats.pareto(b, scale=xm)`.
 *
 * Note: NumPy's `Generator.pareto(a)` samples the shifted Pareto Type II (Lomax) form on
 * `[0, ∞)` (`X_numpy = X_type1 / xm - 1`). Use `defaultRng(seed).pareto(a)` for the NumPy form.
 *
 * @example paretoDist(3, 2).cdf(4) // 0.875
 */
export function paretoDist(b: number, xm: number): Distribution {
  _noIgnoredOptions('paretoDist', arguments, 2);
  b = _numberArg('paretoDist', 'b', b);
  xm = _numberArg('paretoDist', 'xm', xm);
  if (b <= 0 || xm <= 0)
    throw prefixedDomainError('paretoDist', 'shape b and scale xm must be positive');
  const logB = Math.log(b);
  const logXm = Math.log(xm);
  const invB = 1 / b;

  const quantile = (p: f64): f64 => {
    if (Number.isNaN(p)) return NaN;
    if (p <= 0) return xm;
    if (p >= 1) return Infinity;
    return xm * Math.exp(-Math.log1p(-p) * invB);
  };

  return buildDistribution({
    kind: 'continuous',
    loc: 0,
    scale: xm,
    support: [xm, Infinity],
    pdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x < xm) return 0;
      if (x === Infinity) return 0;
      return Math.exp(logB + b * logXm - (b + 1) * Math.log(x));
    },
    logpdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x < xm) return -Infinity;
      if (x === Infinity) return -Infinity;
      return logB + b * logXm - (b + 1) * Math.log(x);
    },
    cdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= xm) return 0;
      if (x === Infinity) return 1;
      return -Math.expm1(b * (logXm - Math.log(x)));
    },
    logcdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= xm) return -Infinity;
      if (x === Infinity) return 0;
      return log1mexp(b * (Math.log(x) - logXm));
    },
    sf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= xm) return 1;
      if (x === Infinity) return 0;
      return Math.pow(xm / x, b);
    },
    logsf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= xm) return 0;
      if (x === Infinity) return -Infinity;
      return b * (logXm - Math.log(x));
    },
    quantile,
    isf: (q: f64) => {
      if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
      if (q === 0) return Infinity;
      if (q === 1) return xm;
      return xm * Math.pow(q, -invB);
    },
    ilogcdf: (logp: f64) => {
      if (Number.isNaN(logp) || logp > 0) return NaN;
      if (logp === 0) return Infinity;
      if (logp === -Infinity) return xm;
      return xm * Math.exp(-log1mexp(-logp) * invB);
    },
    ilogccdf: (logq: f64) => {
      if (Number.isNaN(logq) || logq > 0) return NaN;
      if (logq === 0) return xm;
      if (logq === -Infinity) return Infinity;
      return xm * Math.exp(-logq * invB);
    },
    hazard: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return x < xm ? 0 : b / x;
    },
    mean: b > 1 ? (b * xm) / (b - 1) : Infinity,
    variance: b > 2 ? (xm * xm * b) / ((b - 1) * (b - 1) * (b - 2)) : Infinity,
    skewness: b > 3 ? ((2 * (1 + b)) / (b - 3)) * Math.sqrt((b - 2) / b) : NaN,
    kurtosis: b > 4 ? (6 * (b * b * b + b * b - 6 * b - 2)) / (b * (b - 3) * (b - 4)) : NaN,
    mode: xm,
    median: () => xm * Math.pow(2, invB),
    entropy: () => logXm - logB + 1 + invB,
    rawMoment: (n: number) => (n < b ? (b * Math.pow(xm, n)) / (b - n) : Infinity),
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      if (t === 0) return 1;
      return t > 0 ? Infinity : NaN;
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
