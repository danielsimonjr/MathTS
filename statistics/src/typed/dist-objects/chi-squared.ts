import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { _lgamma, gammaincScalar } from '../../wasm/special/scalars.js';
import { normalSampleRng } from '../../probability/gamma-sample.js';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _normalRandom } from './random.js';

// ======================================================================// chiSquaredDist
// ======================================================================
/**
 * Create a Chi-squared distribution object.
 *
 * SciPy: `scipy.stats.chi2(k)`.
 *
 * @param k - Degrees of freedom (positive integer)
 * @returns Distribution object
 *
 * @example
 * const d = chiSquaredDist(3);
 * d.mean // 3
 */
export function chiSquaredDist(k: number): Distribution {
  _noIgnoredOptions('chiSquaredDist', arguments, 1);
  k = _numberArg('chiSquaredDist', 'k', k);
  if (k <= 0) throw prefixedDomainError('chiSquaredDist', 'k must be positive');
  const halfK = k / 2;
  return _withSampleCount({
    pdf: (x: f64) => {
      if (x < 0) return 0;
      if (x === 0) return halfK < 1 ? Infinity : halfK === 1 ? 0.5 : 0;
      return Math.exp((halfK - 1) * Math.log(x) - x / 2 - halfK * Math.LN2 - _lgamma(halfK));
    },
    cdf: (x: f64) => {
      if (x <= 0) return 0;
      return gammaincScalar(halfK, x / 2);
    },
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      // Newton's method
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      let x = k; // initial guess
      for (let i = 0; i < 100; i++) {
        const fx = gammaincScalar(halfK, x / 2) - p;
        const dx = Math.exp((halfK - 1) * Math.log(x) - x / 2 - halfK * Math.LN2 - _lgamma(halfK));
        if (dx === 0) break;
        x = Math.max(1e-15, x - fx / dx);
        if (Math.abs(fx) < 1e-12) break;
      }
      return x;
    },
    mean: k,
    variance: 2 * k,
    sample: () => {
      let sum = 0;
      for (let i = 0; i < k; i++) {
        const z = _normalRandom();
        sum += z * z;
      }
      return sum;
    },
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) {
          let sum = 0;
          for (let i = 0; i < k; i++) {
            const z = normalSampleRng(rng);
            sum += z * z;
          }
          out[j] = sum;
        }
        return out;
      }),
  });
}
