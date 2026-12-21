import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { _lgamma, betaincClosedScalar } from '@danielsimonjr/mathts-core/special';
import { invertContinuousQuantile } from './scalars.js';
import { normalSampleRng } from '../probability-laws/gamma-sample.js';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _gammaRandom, _normalRandom, _gammaRandomRng } from './random.js';

// ======================================================================// tDist (Student's t)
// ======================================================================
/**
 * Create a Student's t-distribution object.
 *
 * SciPy: `scipy.stats.t(nu)`.
 *
 * @param nu - Degrees of freedom (positive)
 * @returns Distribution object
 *
 * @example
 * const d = tDist(10);
 * d.mean // 0
 */
export function tDist(nu: f64): Distribution {
  _noIgnoredOptions('tDist', arguments, 1);
  nu = _numberArg('tDist', 'nu', nu);
  if (nu <= 0) throw prefixedDomainError('tDist', 'nu must be positive');
  const coeff = Math.exp(_lgamma((nu + 1) / 2) - _lgamma(nu / 2)) / Math.sqrt(nu * Math.PI);
  return _withSampleCount({
    pdf: (x: f64) => {
      return coeff * Math.pow(1 + (x * x) / nu, -(nu + 1) / 2);
    },
    cdf: (x: f64) => {
      const t = nu / (nu + x * x);
      const ib = betaincClosedScalar(t, nu / 2, 0.5);
      return x >= 0 ? 1 - 0.5 * ib : 0.5 * ib;
    },
    quantile: (p: f64) => {
      // A NaN parameter gives NaN, as the cdf does (#1592).
      if (Number.isNaN(nu)) return NaN;
      if (p !== p) return NaN;
      if (p <= 0) return -Infinity;
      if (p >= 1) return Infinity;
      if (p === 0.5) return 0;
      // Bracketed inversion; the old bisection bracket was fixed at [-1000, 1000] (#1592).
      // Tail probability on the side of x away from the median: 1/2 I_{nu/(nu+x^2)}(nu/2, 1/2).
      const tail = (x: f64): f64 => 0.5 * betaincClosedScalar(nu / (nu + x * x), nu / 2, 0.5);
      return invertContinuousQuantile(
        p,
        {
          cdf: (x) => (x >= 0 ? 1 - tail(x) : tail(x)),
          sf: (x) => (x >= 0 ? tail(x) : 1 - tail(x)),
        },
        'real',
        { lo: -1, hi: 1 }
      );
    },
    mean: nu > 1 ? 0 : NaN,
    variance: nu > 2 ? nu / (nu - 2) : nu > 1 ? Infinity : NaN,
    sample: () => {
      const z = _normalRandom();
      const chi = _gammaRandom(nu / 2) * 2;
      return z / Math.sqrt(chi / nu);
    },
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch('studentT', [nu], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          const z = normalSampleRng(rng);
          const chi = _gammaRandomRng(nu / 2, rng) * 2;
          out[i] = z / Math.sqrt(chi / nu);
        }
        return out;
      }),
  });
}
