import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { betaincClosedScalar } from '@danielsimonjr/mathts-core/special';
import { invertContinuousQuantile } from './scalars.js';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _gamma } from './scalars.js';
import { _gammaRandom, _gammaRandomRng } from './random.js';

// ======================================================================// betaDist
// ======================================================================
/**
 * Create a Beta distribution object.
 *
 * SciPy: `scipy.stats.beta(alpha, beta)`.
 *
 * @param alpha - Shape parameter alpha > 0
 * @param beta_ - Shape parameter beta > 0
 * @returns Distribution object
 *
 * @example
 * const d = betaDist(2, 5);
 * d.mean // 2/7
 */
export function betaDist(alpha: f64, beta_: f64): Distribution {
  _noIgnoredOptions('betaDist', arguments, 2);
  alpha = _numberArg('betaDist', 'alpha', alpha);
  beta_ = _numberArg('betaDist', 'beta_', beta_);
  if (alpha <= 0 || beta_ <= 0)
    throw prefixedDomainError('betaDist', 'alpha and beta must be positive');
  const B = (_gamma(alpha) * _gamma(beta_)) / _gamma(alpha + beta_);
  const drawBatch = (count: number, rng: () => number): Float64Array => {
    const out = new Float64Array(count);
    for (let i = 0; i < count; i++) {
      const ga = _gammaRandomRng(alpha, rng);
      const gb = _gammaRandomRng(beta_, rng);
      out[i] = ga / (ga + gb);
    }
    return out;
  };
  return _withSampleCount(
    {
      pdf: (x: f64) => {
        if (x < 0 || x > 1) return 0;
        if (x === 0 && alpha < 1) return Infinity;
        if (x === 1 && beta_ < 1) return Infinity;
        return (Math.pow(x, alpha - 1) * Math.pow(1 - x, beta_ - 1)) / B;
      },
      cdf: (x: f64) => {
        if (x <= 0) return 0;
        if (x >= 1) return 1;
        return betaincClosedScalar(x, alpha, beta_);
      },
      quantile: (p: f64) => {
        // A NaN parameter gives NaN, as the cdf does (#1592).
        if (Number.isNaN(alpha) || Number.isNaN(beta_)) return NaN;
        if (p !== p) return NaN;
        if (p <= 0) return 0;
        if (p >= 1) return 1;
        // Bracketed inversion on [0, 1] with a relative stopping rule (#1592). The tails use the
        // continued fraction on the side where the argument is small, so a quantile near 0 or 1
        // keeps its significant digits (the old Newton clamp stopped at 1e-15).
        return invertContinuousQuantile(
          p,
          {
            cdf: (x) => betaincClosedScalar(x, alpha, beta_),
            sf: (x) => betaincClosedScalar(1 - x, beta_, alpha),
          },
          'unit',
          { lo: 0, hi: 1 }
        );
      },
      mean: alpha / (alpha + beta_),
      variance: (alpha * beta_) / ((alpha + beta_) ** 2 * (alpha + beta_ + 1)),
      sample: () => {
        // Joehnk's method for small params, rejection for larger
        const ga = _gammaRandom(alpha);
        const gb = _gammaRandom(beta_);
        return ga / (ga + gb);
      },
      sampleN: (n: number, opts?: SampleNOptions) =>
        _sampleNDispatch('beta', [alpha, beta_], n, opts, drawBatch),
    },
    drawBatch
  );
}
