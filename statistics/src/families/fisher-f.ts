import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { _lgamma, betaincClosedScalar } from '@danielsimonjr/mathts-core/special';
import { invertContinuousQuantile } from './scalars.js';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _gammaRandom, _gammaRandomRng } from './random.js';

// ======================================================================// fDist
// ======================================================================
/**
 * Create an F-distribution object.
 *
 * SciPy: `scipy.stats.f(d1, d2)`.
 *
 * @param d1 - Numerator degrees of freedom (positive)
 * @param d2 - Denominator degrees of freedom (positive)
 * @returns Distribution object
 *
 * @example
 * const d = fDist(5, 10);
 * d.mean // 10 / (10 - 2) = 1.25
 */
export function fDist(d1: f64, d2: f64): Distribution {
  _noIgnoredOptions('fDist', arguments, 2);
  d1 = _numberArg('fDist', 'd1', d1);
  d2 = _numberArg('fDist', 'd2', d2);
  if (d1 <= 0 || d2 <= 0) throw prefixedDomainError('fDist', 'd1 and d2 must be positive');
  return _withSampleCount({
    pdf: (x: f64) => {
      if (x < 0) return 0;
      if (x === 0) {
        if (d1 < 2) return Infinity;
        if (d1 === 2) return 1;
        return 0;
      }
      const num = Math.pow(d1 * x, d1) * Math.pow(d2, d2);
      const den = Math.pow(d1 * x + d2, d1 + d2);
      return (
        Math.sqrt(num / den) /
        (x * Math.exp(_lgamma(d1 / 2) + _lgamma(d2 / 2) - _lgamma((d1 + d2) / 2)))
      );
    },
    cdf: (x: f64) => {
      if (x <= 0) return 0;
      return betaincClosedScalar((d1 * x) / (d1 * x + d2), d1 / 2, d2 / 2);
    },
    quantile: (p: f64) => {
      // A NaN parameter gives NaN, as the cdf does (#1592).
      if (Number.isNaN(d1) || Number.isNaN(d2)) return NaN;
      if (p !== p) return NaN;
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      // Bracketed inversion; the old bisection had hi fixed at 1000 (#1592).
      // Survival: P(F > x) = I_{d2/(d1 x + d2)}(d2/2, d1/2).
      return invertContinuousQuantile(
        p,
        {
          cdf: (x) => (x <= 0 ? 0 : betaincClosedScalar((d1 * x) / (d1 * x + d2), d1 / 2, d2 / 2)),
          sf: (x) => (x <= 0 ? 1 : betaincClosedScalar(d2 / (d1 * x + d2), d2 / 2, d1 / 2)),
        },
        'positive',
        { lo: 0, hi: 1 }
      );
    },
    mean: d2 > 2 ? d2 / (d2 - 2) : NaN,
    variance: d2 > 4 ? (2 * d2 * d2 * (d1 + d2 - 2)) / (d1 * (d2 - 2) ** 2 * (d2 - 4)) : NaN,
    sample: () => {
      const x1 = _gammaRandom(d1 / 2) * 2;
      const x2 = _gammaRandom(d2 / 2) * 2;
      return x1 / d1 / (x2 / d2);
    },
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          const x1 = _gammaRandomRng(d1 / 2, rng) * 2;
          const x2 = _gammaRandomRng(d2 / 2, rng) * 2;
          out[i] = x1 / d1 / (x2 / d2);
        }
        return out;
      }),
  });
}
