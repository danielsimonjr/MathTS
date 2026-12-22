/* eslint-disable no-loss-of-precision -- special-function math constants (Airy, Euler, Catalan)
   are written at full precision and round to the nearest IEEE-754 double. */
/**
 * Everyday special-function scalar kernels, constants, and discrete symbols.
 *
 * Covers:
 * - Constants: `eulergamma`, `catalanConstant`, `CATALAN`
 * - Generalized binomial, beta/gamma log & inverses: `binomScalar`, `betalnScalar`,
 *   `betainccScalar`, `betaincinvScalar`, `InverseBetaRegularized`, `gammaincinvScalar`,
 *   `InverseGammaRegularized`
 * - Probability & scalar helpers: `logNdtrScalar`, `logitScalar`, `xlogyScalar`,
 *   `xlog1pyScalar`, `spenceScalar`, `ssinintScalar`
 * - Airy derivatives: `airyAiPrimeScalar`, `airyBiPrimeScalar`
 * - Chebyshev second kind: `chebyshevUScalar`
 * - Step / delta / Levi-Civita symbols: `heavisideScalar`, `kroneckerDelta`, `leviCivita`
 *
 * @packageDocumentation
 */

import {
  _lgamma,
  betaincScalar,
  erfcScalar,
  gammaincScalar,
  gammaincpScalar,
} from '@danielsimonjr/mathts-core/special';
import {
  betaQuantile,
  erfcx,
  gammaQuantile,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
import { MAX_CHEBYSHEV_ORDER } from '../../shared/limits.js';

const HALF_LN_2PI = 0.5 * Math.log(2 * Math.PI);
const PI_SQ_OVER_6 = (Math.PI * Math.PI) / 6;
const PI_SQ_OVER_12 = (Math.PI * Math.PI) / 12;

// =============================================================================
// Mathematical Constants
// =============================================================================

/**
 * Euler–Mascheroni constant `gamma = lim_{n -> inf} (H_n - ln n) ≈ 0.5772156649015329`.
 *
 * Exact IEEE-754 double nearest `0.577215664901532860606512090082402431042...` (MATLAB `eulergamma`).
 */
export const eulergamma = 0.5772156649015329;

/**
 * Catalan's constant `G = sum_{k=0}^inf (-1)^k / (2k + 1)^2 ≈ 0.915965594177219`.
 *
 * Exact IEEE-754 double nearest `0.915965594177219015054603514932384110774...` (MATLAB `catalan` constant;
 * exported as `catalanConstant` / `CATALAN` so the combinatorics function `catalan(n)` stays intact).
 */
export const catalanConstant = 0.915965594177219;

/**
 * Alias for {@link catalanConstant} (`G ≈ 0.915965594177219`).
 */
export const CATALAN = catalanConstant;

// =============================================================================
// Real-Valued Generalized Binomial Coefficient
// =============================================================================

/** Sign of `Gamma(v)` for finite real `v` that is not a non-positive integer pole. */
function gammaSign(v: number): number {
  if (v > 0) return 1;
  return Math.ceil(-v) % 2 === 0 ? 1 : -1;
}

/** Exact integer binomial coefficient for small `0 <= k <= n` via BigInt to preserve all 53 bits. */
function exactIntegerBinom(n: number, k: number): number {
  const kk = Math.min(k, n - k);
  if (kk === 0) return 1;
  if (kk === 1) return n;
  if (n <= 66) {
    let num = 1n;
    let den = 1n;
    const bn = BigInt(n);
    for (let i = 1; i <= kk; i++) {
      num *= bn - BigInt(i - 1);
      den *= BigInt(i);
    }
    return Number(num / den);
  }
  return Math.round(Math.exp(_lgamma(n + 1) - _lgamma(k + 1) - _lgamma(n - k + 1)));
}

/**
 * Real-valued generalized binomial coefficient `binom(n, k) = Gamma(n + 1) / (Gamma(k + 1) * Gamma(n - k + 1))`.
 *
 * Matches `scipy.special.binom` for all `n >= 0` and non-integer `n < 0`, returns exact IEEE-754 integers
 * for small integer `0 <= k <= n` (including `binom(60, 30) = 118264581564861420`), and uses the standard
 * analytic continuation `(-1)^k * binom(-n + k - 1, k)` for negative integer `n` and integer `k`.
 *
 * @param n - Upper real parameter
 * @param k - Lower real parameter
 * @returns Generalized binomial coefficient `C(n, k)`
 */
export function binomScalar(n: number, k: number): number {
  if (Number.isNaN(n) || Number.isNaN(k)) return NaN;
  if (!Number.isFinite(n) || !Number.isFinite(k)) {
    if (n === Infinity && Number.isFinite(k)) {
      if (Number.isInteger(k) && k < 0) return 0;
      if (k === 0) return 1;
      return k > 0 ? Infinity : NaN;
    }
    if (k === 0 && Number.isFinite(n)) return 1;
    return NaN;
  }

  const nIsInt = Number.isInteger(n);
  const kIsInt = Number.isInteger(k);
  const diff = n - k;
  const diffIsInt = Number.isInteger(diff);

  // Integer n >= 0 and integer k
  if (nIsInt && n >= 0 && kIsInt) {
    if (k < 0 || k > n) return 0;
    return exactIntegerBinom(n, k);
  }

  // Negative integer n: analytic limit (matches mpmath.binomial & falling factorial)
  if (nIsInt && n < 0) {
    if (kIsInt) {
      if (k >= 0) {
        const sign = k % 2 === 0 ? 1 : -1;
        return sign * exactIntegerBinom(-n + k - 1, k);
      }
      if (diff >= 0) {
        const sign = diff % 2 === 0 ? 1 : -1;
        return sign * exactIntegerBinom(-k - 1, diff);
      }
      // n < k < 0: both denominator gammas have poles while numerator has one pole -> 0
      return 0;
    }
    return NaN;
  }

  // Non-negative-integer n (or non-integer n): poles in denominator give 0
  if (kIsInt && k < 0) return 0;
  if (diffIsInt && diff < 0) return 0;

  // Small non-negative integer k: exact falling product avoids any lgamma rounding
  if (kIsInt && k >= 0 && k <= 64) {
    let prod = 1;
    for (let i = 0; i < k; i++) {
      prod = (prod * (n - i)) / (i + 1);
    }
    return prod;
  }

  // Small non-negative integer n - k: symmetric falling product
  if (diffIsInt && diff >= 0 && diff <= 64) {
    let prod = 1;
    for (let i = 0; i < diff; i++) {
      prod = (prod * (n - i)) / (i + 1);
    }
    return prod;
  }

  // General real n, k via lgamma + reflection sign
  const sign = gammaSign(n + 1) * gammaSign(k + 1) * gammaSign(diff + 1);
  const logAbs = _lgamma(n + 1) - _lgamma(k + 1) - _lgamma(diff + 1);
  return sign * Math.exp(logAbs);
}

// =============================================================================
// Beta Log, Complementary Incomplete Beta, and Beta/Gamma Inverses
// =============================================================================

/** Stirling correction `Delta(x) = lgamma(x) - (x - 0.5)*ln(x) + x - 0.5*ln(2*pi)` for `x >= 10`. */
function stirlingCorrection(x: number): number {
  const inv = 1 / x;
  const inv2 = inv * inv;
  return (
    inv *
    (1 / 12 -
      inv2 *
        (1 / 360 -
          inv2 *
            (1 / 1260 -
              inv2 * (1 / 1680 - inv2 * (1 / 1188 - inv2 * (691 / 360360 - inv2 / 156))))))
  );
}

/**
 * Natural logarithm of the Beta function `ln |B(a, b)|` (SciPy / MATLAB `betaln`).
 *
 * Uses the Stirling correction decomposition (DiDonato & Morris, ACM TOMS 708) when
 * `min(a, b) >= 10` to eliminate catastrophic cancellation for large parameters.
 *
 * @param a - First positive parameter
 * @param b - Second positive parameter
 * @returns `ln B(a, b)`
 */
export function betalnScalar(a: number, b: number): number {
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
  if (a <= 0 || b <= 0) {
    if (a === 0 || b === 0 || (a < 0 && Number.isInteger(a)) || (b < 0 && Number.isInteger(b))) {
      return Infinity;
    }
    return NaN;
  }
  if (a === Infinity || b === Infinity) return -Infinity;

  const p = Math.min(a, b);
  const q = Math.max(a, b);
  if (p >= 10) {
    const sum = p + q;
    const u = p / sum;
    // (p - 0.5)*ln(p/(p+q)) + (q - 0.5)*ln(q/(p+q)) - 0.5*ln(p+q) + 0.5*ln(2*pi) + Delta(p) + Delta(q) - Delta(p+q)
    return (
      HALF_LN_2PI +
      (p - 0.5) * Math.log(u) +
      (q - 0.5) * Math.log1p(-u) -
      0.5 * Math.log(sum) +
      stirlingCorrection(p) +
      stirlingCorrection(q) -
      stirlingCorrection(sum)
    );
  }
  return _lgamma(a) + _lgamma(b) - _lgamma(a + b);
}

/**
 * Complementary regularized incomplete beta function `1 - I_x(a, b) = I_{1 - x}(b, a)`.
 *
 * Evaluates `I_{1 - x}(b, a)` directly so accuracy is preserved when `x` is close to `1`
 * (matching `scipy.special.betaincc`).
 *
 * @param a - First positive shape parameter
 * @param b - Second positive shape parameter
 * @param x - Evaluation point in `[0, 1]`
 * @returns `1 - I_x(a, b)`
 */
export function betainccScalar(a: number, b: number, x: number): number {
  if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(x)) return NaN;
  if (a < 0 || b < 0 || x < 0 || x > 1) return NaN;
  if (a === 0 && b === 0) return NaN;
  if (a === 0) return x === 0 ? 1 : 0;
  if (b === 0) return x === 1 ? 0 : 1;
  if (x === 0) return 1;
  if (x === 1) return 0;
  return betaincScalar(b, a, 1 - x);
}

/**
 * Inverse of the regularized incomplete beta function `betainc(a, b, x) = y`.
 *
 * Solves `I_x(a, b) = y` for `x` in `[0, 1]` using closed forms when `a = 1` or `b = 1`,
 * symmetry `1 - betaincinv(b, a, 1 - y)` for `y > 0.5`, and safeguarded Halley/Newton
 * refinement seeded by `betaQuantile` for full double precision.
 *
 * @param a - First positive shape parameter
 * @param b - Second positive shape parameter
 * @param y - Probability in `[0, 1]`
 * @returns `x` such that `betainc(a, b, x) = y`
 */
export function betaincinvScalar(a: number, b: number, y: number): number {
  if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(y)) return NaN;
  if (!(a > 0) || !(b > 0) || y < 0 || y > 1) return NaN;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
  if (y === 0) return 0;
  if (y === 1) return 1;
  if (a === 1) return -Math.expm1(Math.log1p(-y) / b);
  if (b === 1) return Math.pow(y, 1 / a);

  if (y > 0.5) {
    return 1 - betaincinvScalar(b, a, 1 - y);
  }

  let lo = 0;
  let hi = 1;
  let x = betaQuantile(y, a, b);
  if (!Number.isFinite(x) || x <= 0 || x >= 1) {
    x = Math.min(0.5, Math.max(1e-12, Math.exp((Math.log(y * a) + betalnScalar(a, b)) / a)));
  }

  const lnBeta = betalnScalar(a, b);
  for (let iter = 0; iter < 50; iter++) {
    const fx = betaincScalar(a, b, x) - y;
    if (fx === 0) return x;
    if (fx < 0) lo = x;
    else hi = x;

    const logPdf = (a - 1) * Math.log(x) + (b - 1) * Math.log1p(-x) - lnBeta;
    let next = 0.5 * (lo + hi);
    if (logPdf > -700 && logPdf < 700) {
      const pdf = Math.exp(logPdf);
      // Halley step using pdf'/pdf = (a-1)/x - (b-1)/(1-x)
      const hRatio = (a - 1) / x - (b - 1) / (1 - x);
      const newton = fx / pdf;
      const denom = 1 - 0.5 * newton * hRatio;
      const step = Math.abs(denom) > 0.2 ? newton / denom : newton;
      const candidate = x - step;
      if (candidate > lo && candidate < hi) {
        next = candidate;
      }
    }
    const delta = Math.abs(next - x);
    x = next;
    if (delta <= 1e-15 * Math.max(x, 1e-300) || hi - lo <= 1e-15 * Math.max(x, 1e-300)) {
      break;
    }
  }
  return x;
}

/**
 * Mathematica `InverseBetaRegularized(s, a, b)` (or 4-arg `InverseBetaRegularized(s, z0, a, b)`).
 *
 * - 3-arg form: returns `z` such that `BetaRegularized(z, a, b) = I_z(a, b) = s`.
 * - 4-arg form: returns `z` such that `I_z(a, b) - I_{z0}(a, b) = s`.
 *
 * @param s - Target regularized beta probability
 * @param aOrZ0 - Shape parameter `a` (3-arg form) or lower limit `z0` (4-arg form)
 * @param bOrA - Shape parameter `b` (3-arg form) or shape parameter `a` (4-arg form)
 * @param bOpt - Shape parameter `b` (4-arg form)
 * @returns Inverse regularized beta value `z`
 * @throws TypeError if arguments are not numbers
 */
export function InverseBetaRegularized(s: number, a: number, b: number): number;
export function InverseBetaRegularized(s: number, z0: number, a: number, b: number): number;
export function InverseBetaRegularized(
  s: number,
  aOrZ0: number,
  bOrA: number,
  bOpt?: number
): number {
  if (typeof s !== 'number' || typeof aOrZ0 !== 'number' || typeof bOrA !== 'number') {
    throw new TypeError('InverseBetaRegularized: expected numeric arguments');
  }
  if (bOpt === undefined) {
    return betaincinvScalar(aOrZ0, bOrA, s);
  }
  if (typeof bOpt !== 'number') {
    throw new TypeError('InverseBetaRegularized: expected numeric arguments');
  }
  const z0 = aOrZ0;
  const a = bOrA;
  const b = bOpt;
  if (Number.isNaN(s) || Number.isNaN(z0) || Number.isNaN(a) || Number.isNaN(b)) return NaN;
  const base = betaincScalar(a, b, z0);
  return betaincinvScalar(a, b, base + s);
}

/**
 * Inverse of the regularized incomplete gamma function.
 *
 * - `tail = 'lower'` (default, matching `scipy.special.gammaincinv(a, y)` and MathTS `gammainc(a, x)`):
 *   solves `P(a, x) = y`.
 * - `tail = 'upper'` (matching `scipy.special.gammainccinv(a, y)` and Mathematica `InverseGammaRegularized`):
 *   solves `Q(a, x) = y` directly via `gammaincpScalar(a, x)` for deep-tail accuracy.
 *
 * @param a - Positive shape parameter
 * @param y - Probability in `[0, 1]`
 * @param tail - `'lower'` (default) or `'upper'`
 * @returns `x >= 0` solving the incomplete gamma equation
 */
export function gammaincinvScalar(a: number, y: number, tail: 'lower' | 'upper' = 'lower'): number {
  if (Number.isNaN(a) || Number.isNaN(y)) return NaN;
  if (!(a > 0) || !Number.isFinite(a) || y < 0 || y > 1) return NaN;
  if (tail === 'lower') {
    if (y === 0) return 0;
    if (y === 1) return Infinity;
    if (a === 1) return -Math.log1p(-y);
  } else {
    if (y === 0) return Infinity;
    if (y === 1) return 0;
    if (a === 1) return -Math.log(y);
  }

  const isUpper = tail === 'upper';
  const lga = _lgamma(a);

  // Initial guess
  let x: number;
  if (!isUpper) {
    x = gammaQuantile(y, a, 1);
  } else if (y > 1e-12) {
    x = gammaQuantile(1 - y, a, 1);
  } else {
    // Deep upper tail: Q(a, x) ~ x^(a-1) * exp(-x) / Gamma(a) => x ~ -ln(y) - lgamma(a) + (a-1)*ln(x)
    const c = -Math.log(y) - lga;
    x = Math.max(a + 1, c);
    for (let i = 0; i < 6; i++) {
      x = Math.max(1e-6, c + (a - 1) * Math.log(x));
    }
  }
  if (!Number.isFinite(x) || x <= 0) {
    x = Math.max(1e-12, a);
  }

  // Establish bracket [lo, hi] around the root
  const evalDiff = (v: number): number =>
    isUpper ? y - gammaincpScalar(a, v) : gammaincScalar(a, v) - y;

  let lo = 0;
  let hi = Infinity;
  let fx = evalDiff(x);
  if (fx < 0) {
    lo = x;
    let probe = Math.max(x * 2, a + 1);
    while (evalDiff(probe) < 0 && probe < 1e300) {
      lo = probe;
      probe *= 2;
    }
    hi = probe;
  } else if (fx > 0) {
    hi = x;
    let probe = x * 0.5;
    while (evalDiff(probe) > 0 && probe > 1e-300) {
      hi = probe;
      probe *= 0.5;
    }
    lo = probe;
  } else {
    return x;
  }

  // Safeguarded Halley/Newton refinement (d/dx evalDiff = +pdf > 0 for both lower and upper!)
  for (let iter = 0; iter < 60; iter++) {
    fx = evalDiff(x);
    if (fx === 0) return x;
    if (fx < 0) lo = x;
    else hi = x;

    const logPdf = (a - 1) * Math.log(x) - x - lga;
    let next = Number.isFinite(hi) ? 0.5 * (lo + hi) : x * 2;
    if (logPdf > -700 && logPdf < 700) {
      const pdf = Math.exp(logPdf);
      const hRatio = (a - 1) / x - 1; // pdf'/pdf
      const newton = fx / pdf;
      const denom = 1 - 0.5 * newton * hRatio;
      const step = Math.abs(denom) > 0.2 ? newton / denom : newton;
      const candidate = x - step;
      if (candidate > lo && candidate < hi) {
        next = candidate;
      }
    }
    const delta = Math.abs(next - x);
    x = next;
    if (delta <= 1e-15 * Math.max(x, 1e-300) || hi - lo <= 1e-15 * Math.max(x, 1e-300)) {
      break;
    }
  }
  return x;
}

/**
 * Mathematica `InverseGammaRegularized(a, s)` (or 3-arg `InverseGammaRegularized(a, z0, s)`).
 *
 * Follows Wolfram conventions:
 * - 2-arg form: returns `z` such that `GammaRegularized(a, z) = Q(a, z) = s`.
 * - 3-arg form: returns `z` such that `GammaRegularized(a, z0, z) = Q(a, z0) - Q(a, z) = s`.
 *
 * @param a - Positive shape parameter
 * @param sOrZ0 - Upper probability `s` (2-arg form) or lower limit `z0` (3-arg form)
 * @param sOpt - Target regularized gamma difference `s` (3-arg form)
 * @returns Inverse regularized gamma value `z`
 * @throws TypeError if arguments are not numbers
 */
export function InverseGammaRegularized(a: number, s: number): number;
export function InverseGammaRegularized(a: number, z0: number, s: number): number;
export function InverseGammaRegularized(a: number, sOrZ0: number, sOpt?: number): number {
  if (typeof a !== 'number' || typeof sOrZ0 !== 'number') {
    throw new TypeError('InverseGammaRegularized: expected numeric arguments');
  }
  if (sOpt === undefined) {
    return gammaincinvScalar(a, sOrZ0, 'upper');
  }
  if (typeof sOpt !== 'number') {
    throw new TypeError('InverseGammaRegularized: expected numeric arguments');
  }
  const z0 = sOrZ0;
  const s = sOpt;
  if (Number.isNaN(a) || Number.isNaN(z0) || Number.isNaN(s)) return NaN;
  if (z0 === 0) {
    // Q(a, 0) - Q(a, z) = 1 - Q(a, z) = P(a, z) = s
    return gammaincinvScalar(a, s, 'lower');
  }
  const q0 = gammaincpScalar(a, z0);
  return gammaincinvScalar(a, q0 - s, 'upper');
}

// =============================================================================
// log_ndtr, logit, xlogy, xlog1py, spence, ssinint
// =============================================================================

/**
 * Logarithm of the standard normal CDF `ln Phi(x)` (`scipy.special.log_ndtr`).
 *
 * Accurate across the entire real line including deep tails (`log_ndtr(-40) ≈ -804.6084420137538`
 * and `log_ndtr(5) ≈ -2.866516129637629e-7` without underflow or cancellation).
 *
 * @param x - Real argument
 * @returns `ln Phi(x)`
 */
export function logNdtrScalar(x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x === Infinity) return 0;
  if (x === -Infinity) return -Infinity;

  if (x > 1) {
    // Phi(x) = 1 - 0.5 * erfc(x / sqrt(2))
    const tail = 0.5 * erfcScalar(x * Math.SQRT1_2);
    return tail === 0 ? 0 : Math.log1p(-tail);
  }
  if (x >= -1) {
    return Math.log(0.5 * erfcScalar(-x * Math.SQRT1_2));
  }
  if (x >= -20) {
    // erfcx(t) = exp(t^2) * erfc(t), so ln(0.5 * erfc(t)) = ln(0.5 * erfcx(t)) - t^2
    return Math.log(0.5 * erfcx(-x * Math.SQRT1_2)) - 0.5 * x * x;
  }
  // Deep left tail asymptotic series (DLMF §7.12.1):
  // Phi(x) ~ (exp(-x^2/2) / (sqrt(2*pi) * |x|)) * (1 - 1/x^2 + 3/x^4 - 15/x^6 + ...)
  const invX2 = 1 / (x * x);
  let series = 0;
  let term = 1;
  let prevMag = Infinity;
  for (let k = 1; k <= 30; k++) {
    term *= -(2 * k - 1) * invX2;
    const mag = Math.abs(term);
    if (mag > prevMag) break;
    series += term;
    prevMag = mag;
    if (mag < 1e-16) break;
  }
  return -0.5 * x * x - HALF_LN_2PI - Math.log(-x) + Math.log1p(series);
}

/**
 * Log-odds (logit) function `logit(p) = ln(p / (1 - p))` (`scipy.special.logit`).
 *
 * Uses `log1p` near `p = 0`, `p = 0.5`, and `p = 1` to preserve full precision across `[0, 1]`.
 *
 * @param p - Probability in `[0, 1]`
 * @returns `ln(p / (1 - p))`
 */
export function logitScalar(p: number): number {
  if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
  if (p === 0) return -Infinity;
  if (p === 1) return Infinity;
  if (p === 0.5) return 0;
  if (p < 0.3) {
    return Math.log(p) - Math.log1p(-p);
  }
  if (p <= 0.7) {
    const q = 1 - p;
    return Math.log1p((2 * p - 1) / q);
  }
  const q = 1 - p;
  return Math.log1p(-q) - Math.log(q);
}

/**
 * Compute `x * ln(y)`, returning `0` when `x === 0` (even for `y <= 0` or `y = Infinity`),
 * while still propagating `NaN` (`scipy.special.xlogy`).
 *
 * @param x - Multiplier
 * @param y - Logarithm argument
 * @returns `x * ln(y)` with `0 * ln(y) = 0` for non-NaN `y`
 */
export function xlogyScalar(x: number, y: number): number {
  if (Number.isNaN(x) || Number.isNaN(y)) return NaN;
  if (x === 0) return 0;
  return x * Math.log(y);
}

/**
 * Compute `x * ln(1 + y)`, returning `0` when `x === 0`, while still propagating `NaN`
 * (`scipy.special.xlog1py`).
 *
 * @param x - Multiplier
 * @param y - Argument to `log1p`
 * @returns `x * ln(1 + y)` with `0 * ln(1 + y) = 0` for non-NaN `y`
 */
export function xlog1pyScalar(x: number, y: number): number {
  if (Number.isNaN(x) || Number.isNaN(y)) return NaN;
  if (x === 0) return 0;
  return x * Math.log1p(y);
}

/** Convergent dilogarithm series `Li_2(u) = sum_{k=1}^inf u^k / k^2` for `|u| <= 0.5`. */
function dilogUnitHalf(u: number): number {
  if (u === 0) return 0;
  let sum = 0;
  let uk = 1;
  for (let k = 1; k <= 100; k++) {
    uk *= u;
    const term = uk / (k * k);
    sum += term;
    if (Math.abs(term) <= 1e-16 * Math.abs(sum)) break;
  }
  return sum;
}

/**
 * Spence's function (SciPy dilogarithm convention): `spence(z) = Li_2(1 - z) = int_1^z (ln t / (1 - t)) dt`.
 *
 * Uses Euler reflection, Landen's identity, and the inversion relation `spence(z) + spence(1/z) = -0.5 * ln(z)^2`
 * (DLMF §25.12.2–§25.12.4) so the underlying series is always evaluated with `|u| <= 0.5`.
 *
 * @param z - Non-negative real argument
 * @returns `Li_2(1 - z)` (returns `NaN` for `z < 0`, `z = Infinity`, or `NaN`)
 */
export function spenceScalar(z: number): number {
  if (Number.isNaN(z) || z < 0 || !Number.isFinite(z)) return NaN;
  if (z === 0) return PI_SQ_OVER_6;
  if (z === 1) return 0;
  if (z === 2) return -PI_SQ_OVER_12;

  // For z > 2, use exact inversion: spence(z) = -spence(1/z) - 0.5 * ln(z)^2
  if (z > 2) {
    const lnZ = Math.log(z);
    return -spenceScalar(1 / z) - 0.5 * lnZ * lnZ;
  }
  // 0 < z < 0.5: Euler reflection Li_2(1 - z) = pi^2/6 - ln(z)*ln(1 - z) - Li_2(z)
  if (z < 0.5) {
    return PI_SQ_OVER_6 - Math.log(z) * Math.log1p(-z) - dilogUnitHalf(z);
  }
  // 0.5 <= z <= 1.5: |1 - z| <= 0.5 direct series
  if (z <= 1.5) {
    return dilogUnitHalf(1 - z);
  }
  // 1.5 < z < 2: Landen identity Li_2(1 - z) = -Li_2((z - 1) / z) - 0.5 * ln(z)^2
  const lnZ = Math.log(z);
  return -dilogUnitHalf((z - 1) / z) - 0.5 * lnZ * lnZ;
}

/** 32-point Gauss-Legendre rule on `[-1, 1]` cached once for `ssinintScalar` contour tail. */
let cachedGL32: { nodes: number[]; weights: number[] } | null = null;
function getGL32(): { nodes: number[]; weights: number[] } {
  if (cachedGL32 !== null) return cachedGL32;
  const n = 32;
  const nodes = new Array<number>(n).fill(0);
  const weights = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let z = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5));
    let deriv = 0;
    for (let it = 0; it < 100; it++) {
      let p1 = 1;
      let p2 = 0;
      for (let j = 1; j <= n; j++) {
        const p3 = p2;
        p2 = p1;
        p1 = ((2 * j - 1) * z * p2 - (j - 1) * p3) / j;
      }
      deriv = (n * (z * p1 - p2)) / (z * z - 1);
      const prev = z;
      z = prev - p1 / deriv;
      if (Math.abs(z - prev) < 1e-16) break;
    }
    nodes[n - 1 - i] = z;
    weights[n - 1 - i] = 2 / ((1 - z * z) * deriv * deriv);
  }
  cachedGL32 = { nodes, weights };
  return cachedGL32;
}

/** Compute `pi/2 - Si(x)` directly via contour integral `t = x + i u` for `x > 8` (no cancellation). */
function sinIntegralTailDiff(x: number): number {
  const { nodes, weights } = getGL32();
  const length = 45;
  const panels = 12;
  let imag = 0;
  const cosX = Math.cos(x);
  const sinX = Math.sin(x);
  for (let panel = 0; panel < panels; panel++) {
    const a = length * (panel / panels) ** 2;
    const b = length * ((panel + 1) / panels) ** 2;
    const mid = (a + b) / 2;
    const half = (b - a) / 2;
    for (let k = 0; k < nodes.length; k++) {
      const u = mid + half * nodes[k];
      const w = weights[k] * half;
      const mag = (Math.exp(-u) * w) / (x * x + u * u);
      imag += mag * (cosX * x + sinX * u);
    }
  }
  return imag;
}

/**
 * Shifted sine integral `ssinint(x) = Si(x) - pi/2` (MATLAB `ssinint`, DLMF §6.2.9).
 *
 * Uses the decaying contour tail `t = x + i u` directly for `|x| > 8` so large positive `x`
 * (including `x >= 30`, `x = 1000`) avoids catastrophic cancellation against `pi/2`.
 *
 * @param x - Real argument
 * @returns `Si(x) - pi/2`
 */
export function ssinintScalar(x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x === 0) return -Math.PI / 2;
  if (x === Infinity) return 0;
  if (x === -Infinity) return -Math.PI;

  const ax = Math.abs(x);
  if (ax > 8) {
    const diff = sinIntegralTailDiff(ax); // pi/2 - Si(ax)
    return x > 0 ? -diff : -Math.PI + diff;
  }

  // Power series for Si(ax) on [0, 8]
  let sum = 0;
  let term = ax;
  for (let n = 0; n < 100; n++) {
    sum += term / (2 * n + 1);
    term *= (-ax * ax) / ((2 * n + 2) * (2 * n + 3));
    if (Math.abs(term / (2 * n + 3)) < 1e-16) break;
  }
  const si = x < 0 ? -sum : sum;
  return si - Math.PI / 2;
}

// =============================================================================
// Airy Derivatives DAi(x) = Ai'(x) and DBi(x) = Bi'(x)
// =============================================================================

type DD = [number, number];

function ddTwoSum(a: number, b: number): DD {
  const s = a + b;
  const bb = s - a;
  return [s, a - (s - bb) + (b - bb)];
}

function ddQuickTwoSum(a: number, b: number): DD {
  const s = a + b;
  return [s, b - (s - a)];
}

function ddTwoProd(a: number, b: number): DD {
  const p = a * b;
  const split = 134217729;
  const ca = split * a;
  const ah = ca - (ca - a);
  const al = a - ah;
  const cb = split * b;
  const bh = cb - (cb - b);
  const bl = b - bh;
  return [p, ah * bh - p + ah * bl + al * bh + al * bl];
}

function ddAdd(a: DD, b: DD): DD {
  const [s, e] = ddTwoSum(a[0], b[0]);
  const [t, f] = ddTwoSum(a[1], b[1]);
  const [u, g] = ddQuickTwoSum(s, e + t);
  return ddQuickTwoSum(u, g + f);
}

function ddMul(a: DD, b: DD): DD {
  const [p, e] = ddTwoProd(a[0], b[0]);
  return ddQuickTwoSum(p, e + a[0] * b[1] + a[1] * b[0]);
}

function ddDivDouble(a: DD, b: number): DD {
  const q1 = a[0] / b;
  const [p, e] = ddTwoProd(q1, b);
  const [r, f] = ddTwoSum(a[0], -p);
  const q2 = (r + (f + (a[1] - e))) / b;
  return ddQuickTwoSum(q1, q2);
}

/** Precomputed Airy derivative asymptotic coefficients `v_k = (6k + 1) / (1 - 6k) * u_k` (DLMF §9.7.2). */
const AIRY_V_COEFFS: readonly number[] = (() => {
  const v: number[] = [1];
  let u = 1;
  for (let k = 1; k <= 24; k++) {
    u = (u * ((6 * k - 5) * (6 * k - 3) * (6 * k - 1))) / ((2 * k - 1) * 216 * k);
    v.push((u * (6 * k + 1)) / (1 - 6 * k));
  }
  return v;
})();

/** Double-double power series for `Ai'(x)` (`kind === 0`) and `Bi'(x)` (`kind === 1`), `|x| <= 10`. */
function airyPrimeSeriesDD(x: number, kind: 0 | 1): number {
  const x2 = ddTwoProd(x, x);
  const x3 = ddMul(x2, [x, 0]);
  // f'(x) = sum_{k>=1} b_k x^{3k-1}, b_1 = 1/2, b_k / b_{k-1} = 1 / ((3k - 3)(3k - 1))
  let fp: DD = ddDivDouble(x2, 2);
  let termFp: DD = fp;
  // g'(x) = sum_{k>=0} e_k x^{3k}, e_0 = 1, e_k / e_{k-1} = 1 / ((3k - 2)(3k))
  let gp: DD = [1, 0];
  let termGp: DD = [1, 0];

  for (let k = 1; k <= 300; k++) {
    if (k >= 2) {
      termFp = ddDivDouble(ddMul(termFp, x3), (3 * k - 3) * (3 * k - 1));
      fp = ddAdd(fp, termFp);
    }
    termGp = ddDivDouble(ddMul(termGp, x3), (3 * k - 2) * (3 * k));
    gp = ddAdd(gp, termGp);
    if (
      Math.abs(termFp[0]) < Math.abs(fp[0]) * 1e-33 &&
      Math.abs(termGp[0]) < Math.abs(gp[0]) * 1e-33
    ) {
      break;
    }
  }

  // Ai(0) and -Ai'(0) split to double-double precision (DLMF §9.2.3–9.2.4)
  const ai0: DD = [0.3550280538878172, 2.05233632436212e-17];
  const negAiPrime0: DD = [0.2588194037928068, -2.522243111610832e-17];
  const first = ddMul(ai0, fp);
  const second = ddMul(negAiPrime0, gp);
  if (kind === 0) {
    // Ai'(x) = Ai(0)*f'(x) - (-Ai'(0))*g'(x)
    const r = ddAdd(first, [-second[0], -second[1]]);
    return r[0] + r[1];
  }
  // Bi'(x) = sqrt(3) * (Ai(0)*f'(x) + (-Ai'(0))*g'(x))
  const sqrt3: DD = [1.7320508075688772, 1.0035084221806903e-16];
  const r = ddMul(sqrt3, ddAdd(first, second));
  return r[0] + r[1];
}

/** Shared scalar evaluator for `Ai'(x)` (`kind === 0`) and `Bi'(x)` (`kind === 1`). */
function airyPrimeScalar(x: number, kind: 0 | 1): number {
  if (Number.isNaN(x)) return NaN;
  if (x === Infinity) return kind === 0 ? 0 : Infinity;
  if (x === -Infinity) return NaN;
  if (Math.abs(x) <= 10) return airyPrimeSeriesDD(x, kind);

  const sqrtPi = Math.sqrt(Math.PI);
  if (x > 0) {
    const xp = Math.pow(x, 0.25);
    const zeta = (2 / 3) * x * Math.sqrt(x);
    let sum = 0;
    let zk = 1;
    let sign = 1;
    let prevMag = Infinity;
    for (let k = 0; k < AIRY_V_COEFFS.length; k++) {
      const term = AIRY_V_COEFFS[k] / zk;
      const mag = Math.abs(term);
      if (mag > prevMag) break;
      prevMag = mag;
      sum += (kind === 0 ? sign : 1) * term;
      zk *= zeta;
      sign = -sign;
    }
    return kind === 0
      ? (-xp * Math.exp(-zeta) * sum) / (2 * sqrtPi)
      : (xp * Math.exp(zeta) * sum) / sqrtPi;
  }

  // x < -10: oscillatory asymptotic expansion (DLMF §9.7.10 & §9.7.12)
  const ax = -x;
  const axp = Math.pow(ax, 0.25);
  const zeta = (2 / 3) * ax * Math.sqrt(ax);
  const theta = zeta - Math.PI / 4;
  let p = 0;
  let q = 0;
  let pPrev = Infinity;
  let qPrev = Infinity;
  const half = Math.floor(AIRY_V_COEFFS.length / 2);
  for (let k = 0; k < half; k++) {
    const sign = k % 2 === 0 ? 1 : -1;
    const pt = (sign * AIRY_V_COEFFS[2 * k]) / Math.pow(zeta, 2 * k);
    if (Math.abs(pt) > pPrev) break;
    pPrev = Math.abs(pt);
    p += pt;
  }
  for (let k = 0; k < half; k++) {
    const sign = k % 2 === 0 ? 1 : -1;
    const qt = (sign * AIRY_V_COEFFS[2 * k + 1]) / Math.pow(zeta, 2 * k + 1);
    if (Math.abs(qt) > qPrev) break;
    qPrev = Math.abs(qt);
    q += qt;
  }
  const num =
    kind === 0
      ? Math.sin(theta) * p - Math.cos(theta) * q
      : Math.cos(theta) * p + Math.sin(theta) * q;
  return (axp / sqrtPi) * num;
}

/**
 * Derivative of the Airy function of the first kind `Ai'(x)` (Mathcad `DAi`, DLMF Ch. 9).
 *
 * @param x - Real argument
 * @returns `Ai'(x)`
 */
export function airyAiPrimeScalar(x: number): number {
  return airyPrimeScalar(x, 0);
}

/**
 * Derivative of the Airy function of the second kind `Bi'(x)` (Mathcad `DBi`, DLMF Ch. 9).
 *
 * @param x - Real argument
 * @returns `Bi'(x)`
 */
export function airyBiPrimeScalar(x: number): number {
  return airyPrimeScalar(x, 1);
}

// =============================================================================
// Chebyshev Polynomial of the Second Kind U_n(x)
// =============================================================================

/**
 * Chebyshev polynomial of the second kind `U_n(x)` (DLMF §18.5).
 *
 * Supports non-negative integers via the 3-term recurrence `U_k(x) = 2x U_{k-1}(x) - U_{k-2}(x)`
 * (with overflow protection), negative integers via `U_{-1}(x) = 0`, `U_{-n}(x) = -U_{n-2}(x)`,
 * and non-integer real orders via `sin((n + 1) * acos(x)) / sqrt(1 - x^2)` (and hyperbolic continuation
 * for `x > 1`).
 *
 * @param n - Degree / order (real)
 * @param x - Real argument
 * @returns `U_n(x)`
 * @throws RangeError if integer `|n|` exceeds `MAX_CHEBYSHEV_ORDER`
 */
export function chebyshevUScalar(n: number, x: number): number {
  if (!Number.isFinite(n) || Number.isNaN(x)) return NaN;

  if (!Number.isInteger(n)) {
    if (x === 1) return n + 1;
    if (x > -1 && x < 1) {
      return Math.sin((n + 1) * Math.acos(x)) / Math.sqrt(1 - x * x);
    }
    if (x > 1) {
      return Math.sinh((n + 1) * Math.acosh(x)) / Math.sqrt(x * x - 1);
    }
    return NaN;
  }

  if (n === -1) return 0;
  if (n < -1) {
    return -chebyshevUScalar(-n - 2, x);
  }
  if (n === 0) return 1;
  if (n === 1) return x === 0 ? 0 : 2 * x;
  if (n > MAX_CHEBYSHEV_ORDER) {
    throw new RangeError(
      `chebyshevU: n = ${n} exceeds the supported maximum of ${MAX_CHEBYSHEV_ORDER}`
    );
  }
  if (!Number.isFinite(x)) {
    if (x === Infinity) return Infinity;
    return n % 2 === 1 ? -Infinity : Infinity;
  }

  let prev = 1;
  let curr = 2 * x;
  for (let k = 2; k <= n; k++) {
    let next = 2 * x * curr - prev;
    if (!Number.isFinite(next)) {
      next = 2 * (x * curr - 0.5 * prev);
      if (Number.isNaN(next)) return NaN;
      if (!Number.isFinite(next)) {
        return x < 0 && n % 2 === 1 ? -Infinity : Infinity;
      }
    }
    prev = curr;
    curr = next;
  }
  return curr === 0 ? 0 : curr;
}

// =============================================================================
// Heaviside Step, Kronecker Delta, Levi-Civita Symbol
// =============================================================================

/**
 * Heaviside step function `H(x)` with configurable value at `x = 0` (Mathcad `Φ`, MATLAB/NumPy `heaviside`).
 *
 * Returns `0` for `x < 0`, `1` for `x > 0`, `h0` (default `0.5`) for `x === 0`, and `NaN` if `x` is `NaN`.
 *
 * @param x - Real input value
 * @param h0 - Value at `x === 0` (default `0.5`; pass `1` for Mathcad `Φ(0) = 1`)
 * @returns Step value
 */
export function heavisideScalar(x: number, h0: number = 0.5): number {
  if (Number.isNaN(x) || Number.isNaN(h0)) return NaN;
  if (x < 0) return 0;
  if (x > 0) return 1;
  return h0;
}

/**
 * Kronecker delta `delta_{i, j, ...}` (Mathcad `δ`, MATLAB/Mathematica `KroneckerDelta`).
 *
 * - 1 argument `kroneckerDelta(i)`: returns `1` if `i === 0`, `0` otherwise.
 * - 2+ arguments `kroneckerDelta(i, j, ...)`: returns `1` if all arguments are equal, `0` otherwise.
 * - Propagates `NaN` if any argument is `NaN`.
 *
 * @param args - One or more numeric (`number` or `bigint`) indices
 * @returns `1`, `0`, or `NaN`
 * @throws TypeError if called with no arguments or a non-numeric argument
 */
export function kroneckerDelta(...args: Array<number | bigint>): number {
  if (args.length === 0) {
    throw new TypeError('kroneckerDelta: expected at least one numeric argument');
  }
  for (let i = 0; i < args.length; i++) {
    const v = args[i];
    if (typeof v !== 'number' && typeof v !== 'bigint') {
      throw new TypeError(`kroneckerDelta: expected number or bigint at argument ${i}`);
    }
    if (typeof v === 'number' && Number.isNaN(v)) return NaN;
  }
  if (args.length === 1) {
    const v = args[0];
    return v === 0 || v === 0n ? 1 : 0;
  }
  const first = args[0];
  for (let i = 1; i < args.length; i++) {
    const cur = args[i];
    if (typeof first === 'bigint' && typeof cur === 'bigint') {
      if (first !== cur) return 0;
    } else if (Number(first) !== Number(cur)) {
      return 0;
    }
  }
  return 1;
}

/**
 * Levi-Civita totally antisymmetric permutation symbol `epsilon_{i_1, ..., i_n}` (Mathcad `ε`).
 *
 * Accepts either variadic integer arguments `leviCivita(i, j, k)` or a single array of integers
 * `leviCivita([i, j, k])`. Returns `+1` for an even permutation, `-1` for an odd permutation,
 * and `0` if any two indices are equal.
 *
 * @param first - First index or an array of integer indices
 * @param rest - Remaining integer indices when called variadically
 * @returns `-1`, `0`, or `1`
 * @throws TypeError if arguments are not integers or input is empty
 */
export function leviCivita(first: number | readonly number[], ...rest: number[]): number {
  let indices: readonly number[];
  if (Array.isArray(first)) {
    if (rest.length > 0) {
      throw new TypeError('leviCivita: pass either an array of indices or variadic integers');
    }
    indices = first;
  } else if (typeof first === 'number') {
    indices = [first, ...rest];
  } else {
    throw new TypeError('leviCivita: expected integer indices or an array of integers');
  }

  if (indices.length === 0) {
    throw new TypeError('leviCivita: expected at least one index');
  }

  for (let i = 0; i < indices.length; i++) {
    const v = indices[i];
    if (typeof v !== 'number' || !Number.isInteger(v)) {
      throw new TypeError(`leviCivita: expected integer index at position ${i}`);
    }
  }

  let sign = 1;
  for (let i = 0; i < indices.length; i++) {
    for (let j = i + 1; j < indices.length; j++) {
      if (indices[i] === indices[j]) return 0;
      if (indices[i] > indices[j]) sign = -sign;
    }
  }
  return sign;
}
