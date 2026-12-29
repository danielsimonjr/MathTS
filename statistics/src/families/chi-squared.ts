import { Complex } from '@danielsimonjr/mathts-core';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import {
  _lgamma,
  digammaScalar,
  gammaincScalar,
  gammaincpScalar,
} from '@danielsimonjr/mathts-core/special';
import { gammaSampleRng } from '../probability-laws/gamma-sample.js';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _gammaRandom } from './random.js';
import { gammaIsfStdCore, gammaQuantileStdCore } from './family-core/scalar-quantiles.js';
import { buildDistribution } from './family-core/distribution-builder.js';
import { SADDLE_POINT_FROM, logPoissonMass } from './shape-families/saddle-point.js';
import { logGammaincScalar, logGammaincpScalar } from './family-core/tail-math.js';

// ======================================================================// chiSquaredDist
// ======================================================================
/**
 * Create a Chi-squared distribution object.
 *
 * SciPy: `scipy.stats.chi2(k)`.
 *
 * @param k - Degrees of freedom (positive)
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
  const lgHalfK = _lgamma(halfK);
  const drawBatch = (count: number, rng: () => number): Float64Array => {
    const out = new Float64Array(count);
    for (let j = 0; j < count; j++) {
      out[j] = gammaSampleRng(halfK, rng) * 2;
    }
    return out;
  };

  /** Log density at a finite `x > 0`; the saddle-point form does not cancel for a large shape. */
  const interiorLogPdf = (x: f64): f64 =>
    halfK >= SADDLE_POINT_FROM
      ? Math.log(halfK / x) + logPoissonMass(x / 2, halfK)
      : (halfK - 1) * Math.log(x) - x / 2 - halfK * Math.LN2 - lgHalfK;

  return buildDistribution({
    kind: 'continuous',
    loc: 0,
    scale: 1,
    support: [0, Infinity],
    pdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x < 0) return 0;
      if (x === 0) return halfK < 1 ? Infinity : halfK === 1 ? 0.5 : 0;
      return Math.exp(interiorLogPdf(x));
    },
    logpdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x < 0) return -Infinity;
      if (x === 0) return halfK < 1 ? Infinity : halfK === 1 ? -Math.LN2 : -Infinity;
      return interiorLogPdf(x);
    },
    cdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return 0;
      return gammaincScalar(halfK, x / 2);
    },
    logcdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return -Infinity;
      return logGammaincScalar(halfK, x / 2);
    },
    sf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return 1;
      return gammaincpScalar(halfK, x / 2);
    },
    logsf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return 0;
      return logGammaincpScalar(halfK, x / 2);
    },
    quantile: (p: f64) => {
      if (Number.isNaN(k)) return NaN;
      if (!Number.isFinite(halfK) || halfK <= 0) {
        throw new Error('gammaDist: shape must be finite and strictly positive');
      }
      return 2 * gammaQuantileStdCore(p, halfK, lgHalfK);
    },
    isf: (q: f64) => {
      if (Number.isNaN(k)) return NaN;
      if (!Number.isFinite(halfK) || halfK <= 0) {
        throw new Error('gammaDist: shape must be finite and strictly positive');
      }
      return 2 * gammaIsfStdCore(q, halfK, lgHalfK);
    },
    mean: k,
    variance: 2 * k,
    skewness: Math.sqrt(8 / k),
    kurtosis: 12 / k,
    mode: Math.max(k - 2, 0),
    entropy: () => halfK + Math.LN2 + lgHalfK + (1 - halfK) * digammaScalar(halfK),
    rawMoment: (n: number) => Math.exp(n * Math.LN2 + _lgamma(halfK + n) - lgHalfK),
    characteristicFunction: (t: f64) => {
      if (Number.isNaN(t)) return new Complex(NaN, NaN);
      const twoT = 2 * t;
      const mag = Math.pow(1 + twoT * twoT, -0.5 * halfK);
      const angle = halfK * Math.atan(twoT);
      return new Complex(mag * Math.cos(angle), mag * Math.sin(angle));
    },
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      return t < 0.5 ? Math.pow(1 - 2 * t, -halfK) : Infinity;
    },
    cgf: (t: f64) => (t < 0.5 ? -halfK * Math.log1p(-2 * t) : Number.isNaN(t) ? NaN : Infinity),
    cumulant: (n: number) => {
      if (!Number.isInteger(n) || n < 1) {
        throw new RangeError(`cumulant: order must be a positive integer (got ${n})`);
      }
      return k * Math.exp((n - 1) * Math.LN2 + _lgamma(n));
    },
    sample: () => _gammaRandom(halfK) * 2,
    drawBatch,
    sampleN: (n: number, opts?: SampleNOptions) => _sampleNDispatch(null, [], n, opts, drawBatch),
  });
}
