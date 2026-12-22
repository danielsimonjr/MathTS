import { isFraction, _onlyKeys } from '@danielsimonjr/mathts-core/internal';
import { factoryIsBigNumber as isBigNumber } from '@danielsimonjr/mathts-core/factory-substrate';
import { _lgamma, gammaincScalar, gammaincpScalar } from '@danielsimonjr/mathts-core/special';
import { invertContinuousQuantile } from './scalars.js';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _withSampleCount, _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _gammaRandom, _gammaRandomRng } from './random.js';

// =============================================================================
// gammaDist
// =============================================================================

/** Explicit gamma rate or SciPy-style scale (scale = 1/rate). */
export type GammaDistOptions = { rate: f64; scale?: never } | { scale: f64; rate?: never };

/** Named shape + scale (SciPy-style) construction. */
export interface GammaDistNamedOptions {
  shape: f64;
  scale: f64;
}

function _gammaPositiveFinite(name: string, value: f64): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`gammaDist: ${name} must be finite and strictly positive`);
  }
}

/**
 * Create a Gamma distribution object.
 *
 * The positional second argument is the **rate** (R / exponential convention).
 * SciPy uses **scale** where `scale = 1/rate`. For SciPy parity pass
 * `{ scale }` as the second argument, or `{ shape, scale }` alone.
 * Passing `rate` and `scale` together throws. Shape, rate, and scale must be
 * finite and strictly positive (`NaN`, `±Infinity`, and non-positive values throw).
 *
 * SciPy: `scipy.stats.gamma(shape, scale=1/rate)` for `gammaDist(shape, rate)`, and `scipy.stats.gamma(shape, scale=scale)` for `gammaDist(shape, { scale })`.
 *
 * @param shapeOrOptions - Shape (positive), or `{ shape, scale }` for SciPy-style construction
 * @param rateOrOptions - Positive positional rate (default 1), `{ rate }` or `{ scale }`
 * @returns Distribution object
 *
 * @example
 * // Rate parameterization (default)
 * const d = gammaDist(2, 2);
 * d.pdf(1); // 0.541… (same as SciPy scale=0.5, rate=2)
 *
 * @example
 * // SciPy scale=2
 * gammaDist(2, { scale: 2 }).pdf(1); // 0.15163266492815836
 * gammaDist(2, { scale: 2 }).mean; // 4
 */
export function gammaDist(shape: f64, rateOrOptions?: f64 | GammaDistOptions): Distribution;
export function gammaDist(options: GammaDistNamedOptions): Distribution;
export function gammaDist(
  shapeOrOptions: f64 | GammaDistNamedOptions,
  rateOrOptions: f64 | GammaDistOptions = 1
): Distribution {
  let shape: f64;
  let rate: f64;
  _noIgnoredOptions('gammaDist', arguments, 2);
  if (typeof shapeOrOptions === 'object' && shapeOrOptions !== null && 'shape' in shapeOrOptions) {
    // An explicit `undefined` second argument is not a second argument (a forwarding wrapper).
    if (arguments[1] !== undefined || 'rate' in shapeOrOptions) {
      throw new Error('gammaDist: pass rate or scale, not both');
    }
    _onlyKeys('gammaDist', shapeOrOptions, ['shape', 'scale']);
    shape = _numberArg('gammaDist', 'shape', shapeOrOptions.shape);
    const scale = _numberArg('gammaDist', 'scale', shapeOrOptions.scale);
    _gammaPositiveFinite('shape', shape);
    _gammaPositiveFinite('scale', scale);
    rate = 1 / scale;
  } else {
    shape = shapeOrOptions as f64;
    shape = _numberArg('gammaDist', 'shape', shape);
    _gammaPositiveFinite('shape', shape);
    // A BigNumber or a Fraction is an object too, but it is a rate, not an options object
    // (#1360): `evaluate('gammaDist(2, 2)')` in a BigNumber scope passes one.
    if (
      typeof rateOrOptions === 'object' &&
      rateOrOptions !== null &&
      !isBigNumber(rateOrOptions) &&
      !isFraction(rateOrOptions)
    ) {
      if ('rate' in rateOrOptions && 'scale' in rateOrOptions) {
        throw new Error('gammaDist: pass rate or scale, not both');
      }
      _onlyKeys('gammaDist', rateOrOptions, ['rate', 'scale']);
      if ('rate' in rateOrOptions) {
        rate = _numberArg('gammaDist', 'rate', rateOrOptions.rate);
        _gammaPositiveFinite('rate', rate);
      } else {
        if (!('scale' in rateOrOptions)) {
          throw new Error('gammaDist: expected a positive rate, { rate } or { scale }');
        }
        const scale = _numberArg('gammaDist', 'scale', rateOrOptions.scale);
        _gammaPositiveFinite('scale', scale);
        rate = 1 / scale;
      }
    } else {
      rate = rateOrOptions as f64;
      rate = _numberArg('gammaDist', 'rate', rate);
      _gammaPositiveFinite('rate', rate);
    }
  }
  const scale = 1 / rate;
  let logNormalizer: number | undefined;
  const drawBatch = (count: number, rng: () => number): Float64Array => {
    const out = new Float64Array(count);
    for (let i = 0; i < count; i++) {
      out[i] = _gammaRandomRng(shape, rng) * scale;
    }
    return out;
  };
  return _withSampleCount(
    {
      pdf: (x: f64) => {
        if (x < 0) return 0;
        if (x === 0) {
          if (shape < 1) return Infinity;
          if (shape === 1) return rate;
          return 0;
        }
        logNormalizer ??= shape * Math.log(rate) - _lgamma(shape);
        return Math.exp((shape - 1) * Math.log(x) - x * rate + logNormalizer);
      },
      cdf: (x: f64) => {
        if (x <= 0) return 0;
        return gammaincScalar(shape, x * rate);
      },
      quantile: (p: f64) => {
        if (p !== p) return NaN;
        if (p <= 0) return 0;
        if (p >= 1) return Infinity;
        // Bracketed inversion with a relative stopping rule and tail-accurate comparisons (#1592).
        const guess = Math.max(shape * scale, Number.MIN_VALUE);
        return invertContinuousQuantile(
          p,
          {
            cdf: (x) => (x <= 0 ? 0 : gammaincScalar(shape, x * rate)),
            sf: (x) => (x <= 0 ? 1 : gammaincpScalar(shape, x * rate)),
          },
          'positive',
          { lo: 0, hi: guess }
        );
      },
      mean: shape * scale,
      variance: shape * scale * scale,
      sample: () => _gammaRandom(shape) * scale,
      sampleN: (n: number, opts?: SampleNOptions) =>
        _sampleNDispatch('gamma', [shape, scale], n, opts, drawBatch),
    },
    drawBatch
  );
}
