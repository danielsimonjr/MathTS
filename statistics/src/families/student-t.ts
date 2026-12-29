import { Complex } from '@danielsimonjr/mathts-core';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import {
  _lgamma,
  besselKReal,
  betaincClosedScalar,
  digammaScalar,
} from '@danielsimonjr/mathts-core/special';
import { studentTPositiveTailQuantile } from './family-core/scalar-quantiles.js';
import { normalSampleRng } from '../probability-laws/gamma-sample.js';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _sampleNDispatch } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _gammaRandom, _normalRandom, _gammaRandomRng } from './random.js';
import { buildDistribution } from './family-core/distribution-builder.js';
import { logBetaincScalar } from './family-core/tail-math.js';
import { SADDLE_POINT_FROM, logStudentTNorm } from './shape-families/saddle-point.js';

const HALF_LOG_PI = 0.5 * Math.log(Math.PI);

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
  const halfNu = nu / 2;
  const halfNuPlus1 = (nu + 1) / 2;
  const lgHalfNu = _lgamma(halfNu);
  const lgHalfNuPlus1 = _lgamma(halfNuPlus1);
  const largeNu = nu >= SADDLE_POINT_FROM && nu < Infinity;
  const logCoeff = largeNu
    ? logStudentTNorm(nu)
    : lgHalfNuPlus1 - lgHalfNu - 0.5 * Math.log(nu * Math.PI);
  const coeff = Math.exp(logCoeff);

  const tail = (x: f64): f64 =>
    0.5 * betaincClosedScalar(nu / (nu + x * x), halfNu, 0.5, (x * x) / (nu + x * x));
  const cdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x === Infinity) return 1;
    if (x === -Infinity) return 0;
    const t = tail(x);
    return x >= 0 ? 1 - t : t;
  };
  const sfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x === Infinity) return 0;
    if (x === -Infinity) return 1;
    const t = tail(x);
    return x >= 0 ? t : 1 - t;
  };
  const logTail = (x: f64): f64 =>
    logBetaincScalar(nu / (nu + x * x), halfNu, 0.5, (x * x) / (nu + x * x)) - Math.LN2;
  const quantileFn = (p: f64): f64 => {
    if (Number.isNaN(nu) || Number.isNaN(p)) return NaN;
    if (p <= 0) return -Infinity;
    if (p >= 1) return Infinity;
    if (p === 0.5) return 0;
    const q = p > 0.5 ? 1 - p : p;
    const t = studentTPositiveTailQuantile(q, nu, logCoeff, largeNu);
    return p > 0.5 ? t : -t;
  };

  const mean = nu > 1 ? 0 : NaN;
  const variance = nu > 2 ? nu / (nu - 2) : nu > 1 ? Infinity : NaN;

  return buildDistribution({
    kind: 'continuous',
    loc: 0,
    scale: 1,
    support: [-Infinity, Infinity],
    pdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      // The rounding of 1 + x^2 / nu grows with the power.
      if (largeNu) return Math.exp(logCoeff - halfNuPlus1 * Math.log1p((x * x) / nu));
      return coeff * Math.pow(1 + (x * x) / nu, -halfNuPlus1);
    },
    logpdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      return logCoeff - halfNuPlus1 * Math.log1p((x * x) / nu);
    },
    cdf: cdfFn,
    logcdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x === Infinity) return 0;
      if (x === -Infinity) return -Infinity;
      return x >= 0 ? Math.log1p(-tail(x)) : logTail(x);
    },
    sf: sfFn,
    logsf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x === Infinity) return -Infinity;
      if (x === -Infinity) return 0;
      return x >= 0 ? logTail(x) : Math.log1p(-tail(x));
    },
    quantile: quantileFn,
    isf: (q: f64) => {
      if (Number.isNaN(nu) || Number.isNaN(q) || q < 0 || q > 1) return NaN;
      if (q === 0) return Infinity;
      if (q === 1) return -Infinity;
      if (q === 0.5) return 0;
      return -quantileFn(q);
    },
    mean,
    variance,
    skewness: nu > 3 ? 0 : NaN,
    kurtosis: nu > 4 ? 6 / (nu - 4) : nu > 2 ? Infinity : NaN,
    mode: 0,
    median: () => 0,
    entropy: () => {
      const lnBetaHalf = lgHalfNu + HALF_LOG_PI - lgHalfNuPlus1;
      return (
        halfNuPlus1 * (digammaScalar(halfNuPlus1) - digammaScalar(halfNu)) +
        0.5 * Math.log(nu) +
        lnBetaHalf
      );
    },
    rawMoment: (n: number) => {
      if (n === 1) return mean;
      if (n === 2) return variance;
      if (n >= nu) return (n & 1) === 0 ? Infinity : NaN;
      if ((n & 1) === 1) return 0;
      const k = n >> 1;
      return Math.exp(
        k * Math.log(nu) + _lgamma(k + 0.5) + _lgamma(halfNu - k) - HALF_LOG_PI - lgHalfNu
      );
    },
    characteristicFunction: (t: f64) => {
      if (Number.isNaN(t)) return new Complex(NaN, NaN);
      if (t === 0) return new Complex(1, 0);
      const z = Math.sqrt(nu) * Math.abs(t);
      // phi(t) = (z/2)^(nu/2) * 2 / Gamma(nu/2) * K_{nu/2}(z)
      const logScale = halfNu * Math.log(0.5 * z) + Math.LN2 - lgHalfNu;
      if (logScale > -650 && logScale < 650) {
        return new Complex(besselKReal(halfNu, z, Math.exp(logScale)), 0);
      }
      // Large-nu Gaussian approximation limit: t_nu -> N(0, nu/(nu-2))
      return new Complex(Math.exp(-0.5 * (nu / (nu - 2)) * t * t), 0);
    },
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      return t === 0 ? 1 : NaN;
    },
    sample: () => {
      const z = _normalRandom();
      const chi = _gammaRandom(halfNu) * 2;
      return z / Math.sqrt(chi / nu);
    },
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch('studentT', [nu], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          const z = normalSampleRng(rng);
          const chi = _gammaRandomRng(halfNu, rng) * 2;
          out[i] = z / Math.sqrt(chi / nu);
        }
        return out;
      }),
  });
}
