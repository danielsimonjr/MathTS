import { Complex } from '@danielsimonjr/mathts-core';
import { isFraction, _onlyKeys } from '@danielsimonjr/mathts-core/internal';
import { factoryIsBigNumber as isBigNumber } from '@danielsimonjr/mathts-core/factory-substrate';
import {
  _lgamma,
  digammaScalar,
  gammaincScalar,
  gammaincpScalar,
} from '@danielsimonjr/mathts-core/special';
import { invertContinuousQuantile } from './scalars.js';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _gammaRandom, _gammaRandomRng } from './random.js';
import { buildDistribution } from './family-core/distribution-builder.js';
import { SADDLE_POINT_FROM, logPoissonMass } from './shape-families/saddle-point.js';
import {
  invertContinuousSf,
  logGammaincScalar,
  logGammaincpScalar,
} from './family-core/tail-math.js';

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
  const logScale = Math.log(scale);
  const logRate = Math.log(rate);
  const lgShape = _lgamma(shape);
  const logNormalizer = shape * logRate - lgShape;
  const drawBatch = (count: number, rng: () => number): Float64Array => {
    const out = new Float64Array(count);
    for (let i = 0; i < count; i++) {
      out[i] = _gammaRandomRng(shape, rng) * scale;
    }
    return out;
  };

  const cdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x <= 0) return 0;
    if (x === Infinity) return 1;
    return gammaincScalar(shape, x * rate);
  };
  const sfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x <= 0) return 1;
    if (x === Infinity) return 0;
    return gammaincpScalar(shape, x * rate);
  };
  const tails = { cdf: cdfFn, sf: sfFn };
  /** Log density at a finite `x > 0`; the saddle-point form does not cancel for a large shape. */
  const interiorLogPdf = (x: f64): f64 =>
    shape >= SADDLE_POINT_FROM
      ? Math.log(shape / x) + logPoissonMass(x * rate, shape)
      : (shape - 1) * Math.log(x) - x * rate + logNormalizer;

  return buildDistribution({
    kind: 'continuous',
    loc: 0,
    scale,
    support: [0, Infinity],
    pdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x < 0 || x === Infinity) return 0;
      if (x === 0) {
        if (shape < 1) return Infinity;
        if (shape === 1) return rate;
        return 0;
      }
      return Math.exp(interiorLogPdf(x));
    },
    logpdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x < 0 || x === Infinity) return -Infinity;
      if (x === 0) {
        if (shape < 1) return Infinity;
        if (shape === 1) return logRate;
        return -Infinity;
      }
      return interiorLogPdf(x);
    },
    cdf: cdfFn,
    logcdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return -Infinity;
      if (x === Infinity) return 0;
      return logGammaincScalar(shape, x * rate);
    },
    sf: sfFn,
    logsf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return 0;
      if (x === Infinity) return -Infinity;
      return logGammaincpScalar(shape, x * rate);
    },
    quantile: (p: f64) => {
      if (Number.isNaN(p)) return NaN;
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      const guess = Math.max(shape * scale, Number.MIN_VALUE);
      return invertContinuousQuantile(p, tails, 'positive', { lo: 0, hi: guess });
    },
    isf: (q: f64) => {
      if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
      if (q === 0) return Infinity;
      if (q === 1) return 0;
      const guess = Math.max(shape * scale, Number.MIN_VALUE);
      return invertContinuousSf(q, tails, 'positive', { lo: 0, hi: guess });
    },
    mean: shape * scale,
    variance: shape * scale * scale,
    skewness: 2 / Math.sqrt(shape),
    kurtosis: 6 / shape,
    mode: shape >= 1 ? (shape - 1) * scale : 0,
    entropy: () => shape + logScale + lgShape + (1 - shape) * digammaScalar(shape),
    rawMoment: (n: number) => Math.exp(n * logScale + _lgamma(shape + n) - lgShape),
    characteristicFunction: (t: f64) => {
      if (Number.isNaN(t)) return new Complex(NaN, NaN);
      // (1 - i * scale * t)^(-shape) = (1 + (scale*t)^2)^(-shape/2) * exp(i * shape * atan(scale * t))
      const st = scale * t;
      const mag = Math.pow(1 + st * st, -0.5 * shape);
      const angle = shape * Math.atan(st);
      return new Complex(mag * Math.cos(angle), mag * Math.sin(angle));
    },
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      return t < rate ? Math.pow(1 - scale * t, -shape) : Infinity;
    },
    cumulant: (n: number) => {
      if (!Number.isInteger(n) || n < 1) {
        throw new RangeError(`cumulant: order must be a positive integer (got ${n})`);
      }
      return shape * Math.exp(_lgamma(n) + n * logScale);
    },
    sample: () => _gammaRandom(shape) * scale,
    drawBatch,
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch('gamma', [shape, scale], n, opts, drawBatch),
  });
}
