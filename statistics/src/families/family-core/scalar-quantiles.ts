/**
 * Internal lightweight scalar CDF / PDF / quantile / ISF kernels for the continuous
 * parametric families (Normal, Student-t, Chi-squared, Fisher-F, Beta, Gamma).
 *
 * Used by standalone functions in `cdf-quantile.ts` and `densities.ts` to avoid
 * allocating a full `Distribution` object on every scalar call, and by the family
 * constructors themselves so distribution objects share the same fast analytical
 * initial guesses and safeguarded Newton-Raphson inversion.
 *
 * Internal — NOT re-exported from the public package surface.
 */
import { isFraction, _onlyKeys } from '@danielsimonjr/mathts-core/internal';
import {
  factoryIsBigNumber as isBigNumber,
  prefixedDomainError,
} from '@danielsimonjr/mathts-core/factory-substrate';
import {
  _lgamma,
  betaincClosedScalar,
  gammaincScalar,
  gammaincpScalar,
} from '@danielsimonjr/mathts-core/special';
import { _numberArg } from '../arguments.js';
import { invertMonotoneTail } from '../scalars.js';
import { normalQuantileStdAccurate } from './tail-math.js';
import {
  SADDLE_POINT_FROM,
  logBetaKernel,
  logPoissonMass,
  logStudentTNorm,
} from '../shape-families/saddle-point.js';
import { type f64 } from '../types.js';

const MIN_NORMAL = 2.2250738585072014e-308;

// =============================================================================
// Normal
// =============================================================================

/** Return the normal quantile at probability `p` for mean `mu` and standard deviation `sigma`. */
export function normalQuantileScalar(p: f64, mu: f64 = 0, sigma: f64 = 1): f64 {
  mu = _numberArg('normalDist', 'mu', mu);
  sigma = _numberArg('normalDist', 'sigma', sigma);
  if (sigma <= 0) throw prefixedDomainError('normalDist', 'sigma must be positive');
  if (Number.isNaN(p)) return NaN;
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  return mu + sigma * normalQuantileStdAccurate(p);
}

// =============================================================================
// Student-t
// =============================================================================

/** Evaluate the lower-tail probability of Student’s t distribution with `nu` degrees of freedom. */
export function studentTCdfScalar(x: f64, nu: f64): f64 {
  nu = _numberArg('tDist', 'nu', nu);
  if (nu <= 0) throw prefixedDomainError('tDist', 'nu must be positive');
  if (Number.isNaN(x) || Number.isNaN(nu)) return NaN;
  if (x === Infinity) return 1;
  if (x === -Infinity) return 0;
  const x2 = x * x;
  const d = nu + x2;
  const t = 0.5 * betaincClosedScalar(nu / d, nu * 0.5, 0.5, x2 / d);
  return x >= 0 ? 1 - t : t;
}

/**
 * Positive upper-tail Student-t quantile: `t > 0` with `sf(t) = q` for `q in (0, 0.5)`.
 * Precomputed `logCoeff` and `largeNu` avoid repeating `_lgamma` when called from `tDist`.
 */
export function studentTPositiveTailQuantile(
  q: f64,
  nu: f64,
  logCoeff: f64,
  largeNu: boolean
): f64 {
  // Exact closed forms for nu = 1 (Cauchy) and nu = 2.
  if (nu === 1) {
    return q < 0.25 ? 1 / Math.tan(Math.PI * q) : Math.tan(Math.PI * (0.5 - q));
  }
  if (nu === 2) {
    return (1 - 2 * q) / Math.sqrt(2 * q * (1 - q));
  }
  const halfNu = nu * 0.5;
  const halfNuPlus1 = (nu + 1) * 0.5;
  const coeff = largeNu ? 0 : Math.exp(logCoeff);

  const sfPos = (t: f64): f64 => {
    const t2 = t * t;
    const d = nu + t2;
    return 0.5 * betaincClosedScalar(nu / d, halfNu, 0.5, t2 / d);
  };
  const pdfPos = (t: f64): f64 => {
    const ratio = (t * t) / nu;
    if (largeNu) return Math.exp(logCoeff - halfNuPlus1 * Math.log1p(ratio));
    return coeff * Math.pow(1 + ratio, -halfNuPlus1);
  };

  // Analytical initial guess: Cornish-Fisher expansion in the interior/moderate tail,
  // asymptotic power-law in extreme tails or very small degrees of freedom.
  let guess: f64;
  const z = -normalQuantileStdAccurate(q);
  if (nu >= 2 && Number.isFinite(z) && z * z < 4 * nu) {
    const z2 = z * z;
    const invNu = 1 / nu;
    const g1 = z * (z2 + 1) * 0.25;
    const g2 = (z * (z2 * (5 * z2 + 16) + 3)) / 96;
    const g3 = (z * (z2 * (z2 * (3 * z2 + 19) + 17) - 15)) / 384;
    guess = z + invNu * (g1 + invNu * (g2 + invNu * g3));
  } else {
    // Upper tail ~ exp(logCoeff) * nu^(nu/2) / nu * t^(-nu) =>
    // log(t) ~ (logCoeff + (halfNu - 1)*log(nu) - log(q)) / nu
    const logT = (logCoeff + (halfNu - 1) * Math.log(nu) - Math.log(q)) / nu;
    if (logT > -300 && logT < 300) {
      guess = Math.exp(logT);
    } else if (Number.isFinite(z) && z > 0) {
      guess = z;
    } else {
      guess = 1;
    }
  }
  if (!(guess > 0 && Number.isFinite(guess))) guess = 1;

  return invertMonotoneTail(q, sfPos, true, pdfPos, 'positive', {
    lo: 0,
    hi: Math.max(1, guess * 2),
    guess,
  });
}

/** Return the Student’s t quantile for probability `p` and `nu` degrees of freedom. */
export function studentTQuantileScalar(p: f64, nu: f64): f64 {
  if (Number.isNaN(p) || Number.isNaN(nu)) return NaN;
  nu = _numberArg('tDist', 'nu', nu);
  if (nu <= 0) throw prefixedDomainError('tDist', 'nu must be positive');
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  if (p === 0.5) return 0;
  if (nu === 1) {
    if (p < 0.25) return -1 / Math.tan(Math.PI * p);
    if (p > 0.75) return 1 / Math.tan(Math.PI * (1 - p));
    return Math.tan(Math.PI * (p - 0.5));
  }
  if (nu === 2) {
    const q = p < 0.5 ? p : 1 - p;
    const mag = (1 - 2 * q) / Math.sqrt(2 * q * (1 - q));
    return p < 0.5 ? -mag : mag;
  }
  const largeNu = nu >= SADDLE_POINT_FROM && nu < Infinity;
  const logCoeff = largeNu
    ? logStudentTNorm(nu)
    : _lgamma((nu + 1) * 0.5) - _lgamma(nu * 0.5) - 0.5 * Math.log(nu * Math.PI);
  const q = p > 0.5 ? 1 - p : p;
  const t = studentTPositiveTailQuantile(q, nu, logCoeff, largeNu);
  return p > 0.5 ? t : -t;
}

// =============================================================================
// Gamma & Chi-squared
// =============================================================================

/** Specify a gamma rate directly or choose exactly one of rate and scale, which are reciprocals. */
export type GammaRateInput = f64 | { rate: f64; scale?: never } | { scale: f64; rate?: never };

function _gammaPositiveFinite(name: string, value: f64): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`gammaDist: ${name} must be finite and strictly positive`);
  }
}

/** Validate and resolve `(shape, rateOrOptions)` identically to `gammaDist`. */
export function resolveGammaParams(
  shapeIn: f64,
  rateOrOptions: GammaRateInput = 1
): { shape: f64; rate: f64 } {
  const shape = _numberArg('gammaDist', 'shape', shapeIn);
  _gammaPositiveFinite('shape', shape);
  let rate: f64;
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
    rate = _numberArg('gammaDist', 'rate', rateOrOptions);
    _gammaPositiveFinite('rate', rate);
  }
  return { shape, rate };
}

/** Standardized Gamma(shape, rate=1) PDF for `x > 0` given `lgShape = lgamma(shape)`. */
function gammaStdPdf(x: f64, shape: f64, lgShape: f64): f64 {
  if (x <= 0 || !Number.isFinite(x)) return 0;
  if (shape >= SADDLE_POINT_FROM) {
    return Math.exp(Math.log(shape / x) + logPoissonMass(x, shape));
  }
  return Math.exp((shape - 1) * Math.log(x) - x - lgShape);
}

/** Analytical initial guess for standardized Gamma(shape, rate=1) tail inversion. */
function gammaStdGuess(target: f64, isUpper: boolean, shape: f64, lgShape: f64): f64 {
  if (!isUpper) {
    // Lower tail P(shape, x) = target <= 0.5
    if (target < 1e-6 || shape < 0.5) {
      const logX = (Math.log(target) + Math.log(shape) + lgShape) / shape;
      if (logX > -700 && logX < 700) {
        const x = Math.exp(logX);
        if (x > 0 && Number.isFinite(x)) return x;
      }
    }
    if (shape >= 0.5) {
      const z = normalQuantileStdAccurate(target);
      const d = 1 / (9 * shape);
      const w = 1 - d + z * Math.sqrt(d);
      if (w > 0) return shape * w * w * w;
    }
    return Math.max(shape * 0.5, MIN_NORMAL);
  }
  // Upper tail Q(shape, x) = target <= 0.5
  if (target < 1e-10 && shape < 5) {
    const t = -Math.log(target) - lgShape;
    if (t > 1) return t + (shape - 1) * Math.log(t);
  }
  if (shape >= 0.5) {
    const z = -normalQuantileStdAccurate(target);
    const d = 1 / (9 * shape);
    const w = 1 - d + z * Math.sqrt(d);
    if (w > 0) return shape * w * w * w;
  }
  return Math.max(-Math.log(target), shape);
}

/**
 * Standardized Gamma(shape, rate=1) quantile for `p in (0, 1)`.
 * Accepts precomputed `lgShape` so `gammaDist` / `chiSquaredDist` avoid repeating `_lgamma`.
 */
export function gammaQuantileStdCore(p: f64, shape: f64, lgShape: f64): f64 {
  if (Number.isNaN(p)) return NaN;
  if (p <= 0) return 0;
  if (p >= 1) return Infinity;
  if (shape === 1) {
    return p <= 0.5 ? -Math.log1p(-p) : -Math.log(1 - p);
  }
  const upper = p > 0.5;
  const q = upper ? 1 - p : p;
  const guess = gammaStdGuess(q, upper, shape, lgShape);
  const evalTail = upper
    ? (x: f64) => gammaincpScalar(shape, x)
    : (x: f64) => gammaincScalar(shape, x);
  const pdf = (x: f64) => gammaStdPdf(x, shape, lgShape);
  return invertMonotoneTail(q, evalTail, upper, pdf, 'positive', {
    lo: 0,
    hi: Math.max(shape, guess * 2, Number.MIN_VALUE),
    guess,
  });
}

/** Standardized Gamma(shape, rate=1) ISF for `q in (0, 1)`. */
export function gammaIsfStdCore(q: f64, shape: f64, lgShape: f64): f64 {
  if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
  if (q === 0) return Infinity;
  if (q === 1) return 0;
  if (shape === 1) return -Math.log(q);
  if (q > 0.5) return gammaQuantileStdCore(1 - q, shape, lgShape);
  const guess = gammaStdGuess(q, true, shape, lgShape);
  return invertMonotoneTail(
    q,
    (x: f64) => gammaincpScalar(shape, x),
    true,
    (x: f64) => gammaStdPdf(x, shape, lgShape),
    'positive',
    { lo: 0, hi: Math.max(shape, guess * 2, Number.MIN_VALUE), guess }
  );
}

/** Evaluate the gamma density at `x` using the specified shape and rate or scale. */
export function gammaPdfScalar(x: f64, shapeIn: f64, rateOrOptions: GammaRateInput = 1): f64 {
  if (
    !Number.isFinite(shapeIn) ||
    (typeof rateOrOptions === 'number' && !Number.isFinite(rateOrOptions))
  ) {
    return NaN;
  }
  const { shape, rate } = resolveGammaParams(shapeIn, rateOrOptions);
  if (Number.isNaN(x)) return NaN;
  if (x < 0 || x === Infinity) return 0;
  if (x === 0) {
    if (shape < 1) return Infinity;
    if (shape === 1) return rate;
    return 0;
  }
  if (shape >= SADDLE_POINT_FROM) {
    return Math.exp(Math.log(shape / x) + logPoissonMass(x * rate, shape));
  }
  return Math.exp((shape - 1) * Math.log(x) - x * rate + shape * Math.log(rate) - _lgamma(shape));
}

/** Evaluate the lower-tail gamma probability at `x` using a rate or scale. */
export function gammaCdfScalar(x: f64, shapeIn: f64, rateOrOptions: GammaRateInput = 1): f64 {
  if (
    !Number.isFinite(shapeIn) ||
    (typeof rateOrOptions === 'number' && !Number.isFinite(rateOrOptions)) ||
    Number.isNaN(x)
  ) {
    return NaN;
  }
  const { shape, rate } = resolveGammaParams(shapeIn, rateOrOptions);
  if (x <= 0) return 0;
  if (x === Infinity) return 1;
  return gammaincScalar(shape, x * rate);
}

/** Return the gamma quantile at probability `p` for the supplied shape and rate or scale. */
export function gammaQuantileScalar(p: f64, shapeIn: f64, rateOrOptions: GammaRateInput = 1): f64 {
  if (
    Number.isNaN(p) ||
    Number.isNaN(shapeIn) ||
    (typeof rateOrOptions === 'number' && Number.isNaN(rateOrOptions))
  ) {
    return NaN;
  }
  const { shape, rate } = resolveGammaParams(shapeIn, rateOrOptions);
  if (p <= 0) return 0;
  if (p >= 1) return Infinity;
  const y = gammaQuantileStdCore(p, shape, _lgamma(shape));
  return rate === 1 ? y : y / rate;
}

/** Evaluate the chi-squared lower-tail probability at `x`. */
export function chiSquaredCdfScalar(x: f64, df: f64): f64 {
  df = _numberArg('chiSquaredDist', 'k', df);
  if (df <= 0) throw prefixedDomainError('chiSquaredDist', 'k must be positive');
  if (Number.isNaN(x) || Number.isNaN(df)) return NaN;
  if (x <= 0) return 0;
  return gammaincScalar(df * 0.5, x * 0.5);
}

/** Return the chi-squared quantile at probability `p`. */
export function chiSquaredQuantileScalar(p: f64, df: f64): f64 {
  df = _numberArg('chiSquaredDist', 'k', df);
  if (df <= 0) throw prefixedDomainError('chiSquaredDist', 'k must be positive');
  if (Number.isNaN(df) || Number.isNaN(p)) return NaN;
  const halfK = df * 0.5;
  _gammaPositiveFinite('shape', halfK);
  if (p <= 0) return 0;
  if (p >= 1) return Infinity;
  return 2 * gammaQuantileStdCore(p, halfK, _lgamma(halfK));
}

// =============================================================================
// Beta
// =============================================================================

/** Analytical initial guess for Beta(alpha, beta_) tail inversion (AS 109 + tail power-laws). */
export function betaTailGuess(
  target: f64,
  isUpper: boolean,
  alpha: f64,
  beta_: f64,
  lnB: f64
): f64 {
  if (!isUpper) {
    if (target < 1e-5 || (alpha < 1 && target < 0.1)) {
      const logX = (Math.log(target) + Math.log(alpha) + lnB) / alpha;
      if (logX > -700 && logX < 0) {
        const x = Math.exp(logX);
        if (x > 0 && x < 1) return x;
      }
    }
  } else {
    if (target < 1e-5 || (beta_ < 1 && target < 0.1)) {
      const log1mX = (Math.log(target) + Math.log(beta_) + lnB) / beta_;
      if (log1mX > -700 && log1mX < 0) {
        const omx = Math.exp(log1mX);
        const x = 1 - omx;
        if (x > 0 && x < 1) return x;
      }
    }
  }

  if (alpha > 1 && beta_ > 1) {
    const z = isUpper ? -normalQuantileStdAccurate(target) : normalQuantileStdAccurate(target);
    if (Number.isFinite(z)) {
      const r = (z * z - 3) / 6;
      const s = 1 / (2 * alpha - 1);
      const t = 1 / (2 * beta_ - 1);
      const h = 2 / (s + t);
      const hr = h + r;
      if (hr > 0) {
        const w = (z * Math.sqrt(hr)) / h - (t - s) * (r + 5 / 6 - 2 / (3 * h));
        const x = alpha / (alpha + beta_ * Math.exp(2 * w));
        if (x > 0 && x < 1) return x;
      }
    }
  }
  const m = alpha / (alpha + beta_);
  return m > 0 && m < 1 ? m : 0.5;
}

/** Beta(alpha, beta_) interior PDF on `(0, 1)` given `lnB = lgamma(a)+lgamma(b)-lgamma(a+b)`. */
function betaInteriorPdf(x: f64, alpha: f64, beta_: f64, lnB: f64): f64 {
  if (x <= 0 || x >= 1) return 0;
  if (alpha + beta_ >= SADDLE_POINT_FROM) {
    return Math.exp(logBetaKernel(x, 1 - x, alpha, beta_) - Math.log(x) - Math.log1p(-x));
  }
  return Math.exp((alpha - 1) * Math.log(x) + (beta_ - 1) * Math.log1p(-x) - lnB);
}

/** Beta quantile for `p in (0, 1)` with precomputed `lnB`. */
export function betaQuantileCore(p: f64, alpha: f64, beta_: f64, lnB: f64): f64 {
  if (Number.isNaN(alpha) || Number.isNaN(beta_) || Number.isNaN(p)) return NaN;
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  if (alpha === 1 && beta_ === 1) return p;
  if (beta_ === 1) return Math.pow(p, 1 / alpha);
  if (alpha === 1)
    return p <= 0.5 ? -Math.expm1(Math.log1p(-p) / beta_) : 1 - Math.pow(1 - p, 1 / beta_);

  const upper = p > 0.5;
  const q = upper ? 1 - p : p;
  const guess = betaTailGuess(q, upper, alpha, beta_, lnB);
  const evalTail = upper
    ? (x: f64) => betaincClosedScalar(1 - x, beta_, alpha, x)
    : (x: f64) => betaincClosedScalar(x, alpha, beta_);
  const pdf = (x: f64) => betaInteriorPdf(x, alpha, beta_, lnB);
  return invertMonotoneTail(q, evalTail, upper, pdf, 'unit', { lo: 0, hi: 1, guess });
}

/** Beta ISF for `q in (0, 1)` with precomputed `lnB`. */
export function betaIsfCore(q: f64, alpha: f64, beta_: f64, lnB: f64): f64 {
  if (Number.isNaN(alpha) || Number.isNaN(beta_) || Number.isNaN(q) || q < 0 || q > 1) return NaN;
  if (q === 0) return 1;
  if (q === 1) return 0;
  if (alpha === 1 && beta_ === 1) return 1 - q;
  if (alpha === 1) return 1 - Math.pow(q, 1 / beta_);
  if (beta_ === 1) return q <= 0.5 ? Math.exp(Math.log1p(-q) / alpha) : Math.pow(1 - q, 1 / alpha);
  if (q > 0.5) return betaQuantileCore(1 - q, alpha, beta_, lnB);

  const guess = betaTailGuess(q, true, alpha, beta_, lnB);
  return invertMonotoneTail(
    q,
    (x: f64) => betaincClosedScalar(1 - x, beta_, alpha, x),
    true,
    (x: f64) => betaInteriorPdf(x, alpha, beta_, lnB),
    'unit',
    { lo: 0, hi: 1, guess }
  );
}

/** Evaluate the beta lower-tail probability at `x` for the two shape parameters. */
export function betaCdfScalar(x: f64, alpha: f64, beta_: f64): f64 {
  alpha = _numberArg('betaDist', 'alpha', alpha);
  beta_ = _numberArg('betaDist', 'beta_', beta_);
  if (alpha <= 0 || beta_ <= 0) {
    throw prefixedDomainError('betaDist', 'alpha and beta must be positive');
  }
  if (Number.isNaN(x) || Number.isNaN(alpha) || Number.isNaN(beta_)) return NaN;
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return betaincClosedScalar(x, alpha, beta_);
}

/** Return the beta quantile at probability `p` for the two shape parameters. */
export function betaQuantileScalar(p: f64, alpha: f64, beta_: f64): f64 {
  alpha = _numberArg('betaDist', 'alpha', alpha);
  beta_ = _numberArg('betaDist', 'beta_', beta_);
  if (alpha <= 0 || beta_ <= 0) {
    throw prefixedDomainError('betaDist', 'alpha and beta must be positive');
  }
  if (Number.isNaN(alpha) || Number.isNaN(beta_) || Number.isNaN(p)) return NaN;
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  if (alpha === 1 && beta_ === 1) return p;
  if (beta_ === 1) return Math.pow(p, 1 / alpha);
  if (alpha === 1)
    return p <= 0.5 ? -Math.expm1(Math.log1p(-p) / beta_) : 1 - Math.pow(1 - p, 1 / beta_);
  const lnB = _lgamma(alpha) + _lgamma(beta_) - _lgamma(alpha + beta_);
  return betaQuantileCore(p, alpha, beta_, lnB);
}

// =============================================================================
// Fisher-F
// =============================================================================

/** Evaluate the F distribution CDF with numerator and denominator degrees of freedom `d1` and `d2`. */
export function fCdfScalar(x: f64, d1: f64, d2: f64): f64 {
  d1 = _numberArg('fDist', 'd1', d1);
  d2 = _numberArg('fDist', 'd2', d2);
  if (d1 <= 0 || d2 <= 0) throw prefixedDomainError('fDist', 'd1 and d2 must be positive');
  if (Number.isNaN(x) || Number.isNaN(d1) || Number.isNaN(d2)) return NaN;
  if (x <= 0) return 0;
  if (x === Infinity) return 1;
  const s = d1 * x + d2;
  return betaincClosedScalar((d1 * x) / s, d1 * 0.5, d2 * 0.5, d2 / s);
}

/** Analytical initial guess for Fisher-F(d1, d2) mapped from Beta(d1/2, d2/2) without cancellation. */
function fTailGuess(target: f64, isUpper: boolean, d1: f64, d2: f64, lnB: f64): f64 {
  const h1 = d1 * 0.5;
  const h2 = d2 * 0.5;
  if (isUpper && (target < 1e-5 || (h2 < 1 && target < 0.1))) {
    // Upper tail v = d2/(d1*x + d2) satisfies I_v(h2, h1) = target =>
    // log(v) ~ (log(target) + log(h2) + lnB) / h2 => x ~ (d2/d1) * (1 - v) / v
    const logV = (Math.log(target) + Math.log(h2) + lnB) / h2;
    if (logV > -700 && logV < 0) {
      const v = Math.exp(logV);
      if (v > 0 && v < 1) return (d2 * (1 - v)) / (d1 * v);
    }
  }
  const u = betaTailGuess(target, isUpper, h1, h2, lnB);
  if (u > 0 && u < 1) return (d2 * u) / (d1 * (1 - u));
  return 1;
}

/** Fisher-F interior PDF on `(0, Infinity)` given `logConst`. */
function fInteriorPdf(x: f64, d1: f64, d2: f64, h1: f64, h12: f64, logConst: f64): f64 {
  if (x <= 0 || !Number.isFinite(x)) return 0;
  const r = (d1 * x) / d2;
  if (h12 >= SADDLE_POINT_FROM && r > 0 && r < Infinity) {
    return Math.exp(logBetaKernel(r / (1 + r), 1 / (1 + r), h1, h12 - h1) - Math.log(x));
  }
  return Math.exp(logConst + (h1 - 1) * Math.log(x) - h12 * Math.log(d1 * x + d2));
}

/** Fisher-F quantile for `p in (0, 1)` with precomputed `lnB` and `logConst`. */
export function fQuantileCore(p: f64, d1: f64, d2: f64, lnB: f64, logConst: f64): f64 {
  if (Number.isNaN(d1) || Number.isNaN(d2) || Number.isNaN(p)) return NaN;
  if (p <= 0) return 0;
  if (p >= 1) return Infinity;
  const h1 = d1 * 0.5;
  const h2 = d2 * 0.5;
  const h12 = (d1 + d2) * 0.5;
  const upper = p > 0.5;
  const q = upper ? 1 - p : p;
  const guess = fTailGuess(q, upper, d1, d2, lnB);
  const evalTail = upper
    ? (x: f64) => {
        const s = d1 * x + d2;
        return betaincClosedScalar(d2 / s, h2, h1, (d1 * x) / s);
      }
    : (x: f64) => {
        const s = d1 * x + d2;
        return betaincClosedScalar((d1 * x) / s, h1, h2, d2 / s);
      };
  const pdf = (x: f64) => fInteriorPdf(x, d1, d2, h1, h12, logConst);
  return invertMonotoneTail(q, evalTail, upper, pdf, 'positive', {
    lo: 0,
    hi: Math.max(1, guess * 2),
    guess,
  });
}

/** Fisher-F ISF for `q in (0, 1)` with precomputed `lnB` and `logConst`. */
export function fIsfCore(q: f64, d1: f64, d2: f64, lnB: f64, logConst: f64): f64 {
  if (Number.isNaN(d1) || Number.isNaN(d2) || Number.isNaN(q) || q < 0 || q > 1) return NaN;
  if (q === 0) return Infinity;
  if (q === 1) return 0;
  if (q > 0.5) return fQuantileCore(1 - q, d1, d2, lnB, logConst);
  const h1 = d1 * 0.5;
  const h2 = d2 * 0.5;
  const h12 = (d1 + d2) * 0.5;
  const guess = fTailGuess(q, true, d1, d2, lnB);
  return invertMonotoneTail(
    q,
    (x: f64) => {
      const s = d1 * x + d2;
      return betaincClosedScalar(d2 / s, h2, h1, (d1 * x) / s);
    },
    true,
    (x: f64) => fInteriorPdf(x, d1, d2, h1, h12, logConst),
    'positive',
    { lo: 0, hi: Math.max(1, guess * 2), guess }
  );
}

/** Return the F quantile at probability `p` for degrees of freedom `d1` and `d2`. */
export function fQuantileScalar(p: f64, d1: f64, d2: f64): f64 {
  if (Number.isNaN(p) || Number.isNaN(d1) || Number.isNaN(d2)) return NaN;
  d1 = _numberArg('fDist', 'd1', d1);
  d2 = _numberArg('fDist', 'd2', d2);
  if (d1 <= 0 || d2 <= 0) throw prefixedDomainError('fDist', 'd1 and d2 must be positive');
  if (p <= 0) return 0;
  if (p >= 1) return Infinity;
  const h1 = d1 * 0.5;
  const h2 = d2 * 0.5;
  const h12 = (d1 + d2) * 0.5;
  const lnB = _lgamma(h1) + _lgamma(h2) - _lgamma(h12);
  const logConst = h1 * Math.log(d1) + h2 * Math.log(d2) - lnB;
  return fQuantileCore(p, d1, d2, lnB, logConst);
}
