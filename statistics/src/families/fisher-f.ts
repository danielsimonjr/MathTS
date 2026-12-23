import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { _lgamma, betaincClosedScalar, digammaScalar } from '@danielsimonjr/mathts-core/special';
import { invertContinuousQuantile } from './scalars.js';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _gammaRandom, _gammaRandomRng } from './random.js';
import { buildDistribution } from './family-core/distribution-builder.js';
import { SADDLE_POINT_FROM, logBetaKernel } from './shape-families/saddle-point.js';
import { invertContinuousSf, logBetaincScalar } from './family-core/tail-math.js';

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
  const h1 = d1 / 2;
  const h2 = d2 / 2;
  const h12 = (d1 + d2) / 2;
  const lg1 = _lgamma(h1);
  const lg2 = _lgamma(h2);
  const lg12 = _lgamma(h12);
  const lnB = lg1 + lg2 - lg12;
  const logConst = h1 * Math.log(d1) + h2 * Math.log(d2) - lnB;

  // A ratio that rounds to 1 has lost x, so a tail whose ratio is above 1/2 comes from the
  // complement of the other tail, as long as that keeps its digits.
  const cdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x <= 0) return 0;
    if (x === Infinity) return 1;
    if (d1 * x > d2) {
      const upper = betaincClosedScalar(d2 / (d1 * x + d2), h2, h1);
      if (upper < 0.9) return 1 - upper;
    }
    return betaincClosedScalar((d1 * x) / (d1 * x + d2), h1, h2);
  };
  const sfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x <= 0) return 1;
    if (x === Infinity) return 0;
    if (d1 * x < d2) {
      const lower = betaincClosedScalar((d1 * x) / (d1 * x + d2), h1, h2);
      if (lower < 0.9) return 1 - lower;
    }
    return betaincClosedScalar(d2 / (d1 * x + d2), h2, h1);
  };
  const tails = { cdf: cdfFn, sf: sfFn };

  const mean = d2 > 2 ? d2 / (d2 - 2) : NaN;
  const variance = d2 > 4 ? (2 * d2 * d2 * (d1 + d2 - 2)) / (d1 * (d2 - 2) ** 2 * (d2 - 4)) : NaN;
  const skewness =
    d2 > 6
      ? ((2 * d1 + d2 - 2) * Math.sqrt(8 * (d2 - 4))) / ((d2 - 6) * Math.sqrt(d1 * (d1 + d2 - 2)))
      : NaN;
  const kurtosis =
    d2 > 8
      ? (12 * (d1 * (5 * d2 - 22) * (d1 + d2 - 2) + (d2 - 4) * (d2 - 2) ** 2)) /
        (d1 * (d2 - 6) * (d2 - 8) * (d1 + d2 - 2))
      : NaN;

  const logpdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x < 0) return -Infinity;
    if (x === 0) {
      if (d1 < 2) return Infinity;
      if (d1 === 2) return 0;
      return -Infinity;
    }
    if (x === Infinity) return -Infinity;
    const r = (d1 * x) / d2;
    if (h12 >= SADDLE_POINT_FROM && r > 0 && r < Infinity) {
      // Saddle-point form: no cancellation for large degrees of freedom.
      return logBetaKernel(r / (1 + r), 1 / (1 + r), h1, h12 - h1) - Math.log(x);
    }
    return logConst + (h1 - 1) * Math.log(x) - h12 * Math.log(d1 * x + d2);
  };

  return buildDistribution({
    kind: 'continuous',
    loc: 0,
    scale: 1,
    support: [0, Infinity],
    pdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x < 0) return 0;
      if (x === 0) {
        if (d1 < 2) return Infinity;
        if (d1 === 2) return 1;
        return 0;
      }
      if (x === Infinity) return 0;
      return Math.exp(logpdfFn(x));
    },
    logpdf: logpdfFn,
    cdf: cdfFn,
    logcdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return -Infinity;
      if (x === Infinity) return 0;
      return logBetaincScalar((d1 * x) / (d1 * x + d2), h1, h2);
    },
    sf: sfFn,
    logsf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x <= 0) return 0;
      if (x === Infinity) return -Infinity;
      return logBetaincScalar(d2 / (d1 * x + d2), h2, h1);
    },
    quantile: (p: f64) => {
      if (Number.isNaN(d1) || Number.isNaN(d2) || Number.isNaN(p)) return NaN;
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      return invertContinuousQuantile(p, tails, 'positive', { lo: 0, hi: 1 });
    },
    isf: (q: f64) => {
      if (Number.isNaN(d1) || Number.isNaN(d2) || Number.isNaN(q) || q < 0 || q > 1) return NaN;
      if (q === 0) return Infinity;
      if (q === 1) return 0;
      return invertContinuousSf(q, tails, 'positive', { lo: 0, hi: 1 });
    },
    mean,
    variance,
    skewness,
    kurtosis,
    mode: d1 > 2 ? ((d1 - 2) / d1) * (d2 / (d2 + 2)) : 0,
    entropy: () =>
      Math.log(d2 / d1) +
      lnB +
      (1 - h1) * digammaScalar(h1) -
      (1 + h2) * digammaScalar(h2) +
      h12 * digammaScalar(h12),
    rawMoment: (n: number) => {
      if (2 * n >= d2) return Infinity;
      return Math.exp(n * Math.log(d2 / d1) + _lgamma(h1 + n) + _lgamma(h2 - n) - lg1 - lg2);
    },
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      if (t === 0) return 1;
      return t > 0 ? Infinity : NaN;
    },
    sample: () => {
      const x1 = _gammaRandom(h1) * 2;
      const x2 = _gammaRandom(h2) * 2;
      return x1 / d1 / (x2 / d2);
    },
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          const x1 = _gammaRandomRng(h1, rng) * 2;
          const x2 = _gammaRandomRng(h2, rng) * 2;
          out[i] = x1 / d1 / (x2 / d2);
        }
        return out;
      }),
  });
}
