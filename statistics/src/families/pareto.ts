import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch, _contSample } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';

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
  const quantile = (p: f64): f64 => (p <= 0 ? xm : p >= 1 ? Infinity : xm / Math.pow(1 - p, 1 / b));
  return _withSampleCount({
    pdf: (x: f64) => (x < xm ? 0 : (b * Math.pow(xm, b)) / Math.pow(x, b + 1)),
    cdf: (x: f64) => (x < xm ? 0 : 1 - Math.pow(xm / x, b)),
    quantile,
    mean: b > 1 ? (b * xm) / (b - 1) : Infinity,
    variance: b > 2 ? (xm * xm * b) / ((b - 1) * (b - 1) * (b - 2)) : Infinity,
    sample: () => _contSample(quantile, Math.random),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = _contSample(quantile, rng);
        return out;
      }),
  });
}
