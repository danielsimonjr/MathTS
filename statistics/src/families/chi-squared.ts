import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { _lgamma, gammaincScalar } from '@danielsimonjr/mathts-core/special';
import { gammaSampleRng } from '../probability-laws/gamma-sample.js';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _gammaRandom } from './random.js';
import { gammaDist } from './gamma.js';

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
  const drawBatch = (count: number, rng: () => number): Float64Array => {
    const out = new Float64Array(count);
    for (let j = 0; j < count; j++) {
      out[j] = gammaSampleRng(halfK, rng) * 2;
    }
    return out;
  };
  return _withSampleCount(
    {
      pdf: (x: f64) => {
        if (x < 0) return 0;
        if (x === 0) return halfK < 1 ? Infinity : halfK === 1 ? 0.5 : 0;
        return Math.exp((halfK - 1) * Math.log(x) - x / 2 - halfK * Math.LN2 - _lgamma(halfK));
      },
      cdf: (x: f64) => {
        if (x <= 0) return 0;
        return gammaincScalar(halfK, x / 2);
      },
      // chi-square(k) is Gamma(shape k/2, scale 2). The old Newton iteration from x = k
      // diverged in the lower tail, and summing ceil(k) squared normals is only chi-square
      // for integer k (#1592).
      quantile: (p: f64) => (Number.isNaN(k) ? NaN : gammaDist(halfK, { scale: 2 }).quantile(p)),
      mean: k,
      variance: 2 * k,
      sample: () => _gammaRandom(halfK) * 2,
      sampleN: (n: number, opts?: SampleNOptions) => _sampleNDispatch(null, [], n, opts, drawBatch),
    },
    drawBatch
  );
}
