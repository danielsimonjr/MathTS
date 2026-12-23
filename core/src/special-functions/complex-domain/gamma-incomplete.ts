/* eslint-disable no-loss-of-precision -- special-function constants are written at full precision. */
/**
 * Extended incomplete gamma kernels:
 * - Scaled lower/upper incomplete gamma matching MATLAB `gammainc(x, a, 'scaledlower'|'scaledupper')`
 * - Unregularized upper incomplete gamma `Gamma(a, x)` (`gammaUpper` / MATLAB `igamma`),
 *   including negative real orders `a <= 0` via the recurrence
 *   `Gamma(a, x) = (Gamma(a + 1, x) - x^a * exp(-x)) / a` and `Gamma(0, x) = E_1(x)`.
 *
 * @packageDocumentation
 */

import { _lgamma } from '../log-gamma-dd.js';
import { gammaincScalar, gammaincpScalar } from '../gamma-beta.js';
import { gammaTailFactor, logDeficit, stirlingError } from '../large-parameter-tails.js';

/** 64-bit float */
type f64 = number;

/** The scaled lower or `upper` function for `a >= 100` and finite `x > 0`. */
function scaledTailLargeShape(a: f64, x: f64, upper: boolean): f64 {
  // Gamma(a + 1) exp(x) / x^a = scale * exp(growth)
  const scale = Math.sqrt(2 * Math.PI * a) * Math.exp(stirlingError(a));
  const growth = a * logDeficit((x - a) / a, x / a);
  const factor = gammaTailFactor(a, x);
  if (upper === x >= a) return scale * factor;
  return scale * (Math.exp(growth) - factor);
}

/** Exponential integral `E_1(x) = Gamma(0, x)` for `x > 0`. */
function expIntegralE1Pos(x: f64): f64 {
  if (x <= 0) return x === 0 ? Infinity : NaN;
  if (x === Infinity) return 0;
  if (x <= 1) {
    // Series: E_1(x) = -gamma - ln(x) - sum_{k=1}^inf (-x)^k / (k * k!)
    const euler = 0.57721566490153286061;
    let sum = 0;
    let term = 1;
    for (let k = 1; k <= 60; k++) {
      term *= -x / k;
      const add = term / k;
      sum += add;
      if (Math.abs(add) <= 1e-16 * Math.abs(sum)) break;
    }
    return -euler - Math.log(x) - sum;
  }
  // Lentz continued fraction for E_1(x), x > 1:
  // E_1(x) = exp(-x) / (x + 1/(1 + 1/(x + 2/(1 + 2/(x + ...)))))
  const TINY = 1e-30;
  let b = x + 1;
  let c = 1 / TINY;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i <= 200; i++) {
    const an = -i * i;
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < TINY) d = TINY;
    c = b + an / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return h * Math.exp(-x);
}

/**
 * Scaled lower incomplete gamma function (MATLAB `'scaledlower'`):
 *
 *   `S_lower(a, x) = (Gamma(a + 1) * exp(x) / x^a) * P(a, x) = sum_{n=0}^inf x^n / (a + 1)_n`
 *
 * Avoids underflow/overflow of `x^a * exp(-x) / Gamma(a + 1)` when `x` or `a` is large.
 *
 * @param a - Shape parameter (`a >= 0`)
 * @param x - Non-negative real argument (`x >= 0`)
 * @returns Scaled lower incomplete gamma value
 */
export function gammaincScaledLowerScalar(a: f64, x: f64): f64 {
  if (Number.isNaN(a) || Number.isNaN(x) || a < 0 || x < 0) return NaN;
  if (!Number.isFinite(a)) return x === 0 ? 1 : Number.isFinite(x) ? 1 : NaN;
  if (a === 0) return x === 0 ? 1 : Infinity;
  if (x === 0) return 1;
  if (x === Infinity) return Infinity;
  if (a >= 100) return scaledTailLargeShape(a, x, false);
  if (x < a + 1) {
    let sum = 1;
    let term = 1;
    for (let n = 1; n <= 400; n++) {
      term *= x / (a + n);
      sum += term;
      if (Math.abs(term) <= 1e-16 * Math.abs(sum)) break;
    }
    return sum;
  }
  const p = gammaincScalar(a, x);
  return Math.exp(Math.log(p) + _lgamma(a + 1) + x - a * Math.log(x));
}

/**
 * Scaled upper incomplete gamma function (MATLAB `'scaledupper'`):
 *
 *   `S_upper(a, x) = (Gamma(a + 1) * exp(x) / x^a) * Q(a, x)`
 *
 * Evaluated directly from the upper continued fraction for `x >= a + 1` so large
 * `x` never suffers underflow in `exp(-x)`.
 *
 * @param a - Shape parameter (`a >= 0`)
 * @param x - Non-negative real argument (`x >= 0`)
 * @returns Scaled upper incomplete gamma value
 */
export function gammaincScaledUpperScalar(a: f64, x: f64): f64 {
  if (Number.isNaN(a) || Number.isNaN(x) || a < 0 || x < 0) return NaN;
  if (!Number.isFinite(a)) return x === Infinity ? 0 : Number.isFinite(x) ? Infinity : NaN;
  if (x === 0) return a === 0 ? 0 : Infinity;
  if (x === Infinity) return 0;
  if (a === 0) return 0;
  if (a >= 100) return scaledTailLargeShape(a, x, true);
  if (x >= a + 1) {
    // Upper Lentz CF computes Q(a, x) / (exp(-x) * x^a / Gamma(a)) = f directly!
    // Multiply by a = Gamma(a + 1) / Gamma(a) to get (Gamma(a + 1) * exp(x) / x^a) * Q(a, x).
    const TINY = 1e-30;
    const b0 = x + 1 - a;
    let c = 1 / TINY;
    let d = 1 / b0;
    let f = d;
    for (let n = 1; n < 300; n++) {
      const an = n * (a - n);
      const bn = x + 2 * n + 1 - a;
      d = bn + an * d;
      if (Math.abs(d) < TINY) d = TINY;
      c = bn + an / c;
      if (Math.abs(c) < TINY) c = TINY;
      d = 1 / d;
      const delta = d * c;
      f *= delta;
      if (Math.abs(delta - 1) < 1e-15) break;
    }
    return a * f;
  }
  const q = gammaincpScalar(a, x);
  return Math.exp(Math.log(q) + _lgamma(a + 1) + x - a * Math.log(x));
}

/**
 * Unregularized upper incomplete gamma function `Gamma(a, x) = int_x^inf t^(a - 1) e^(-t) dt`
 * (Mathcad `Gamma(a, x)` / MATLAB `igamma(a, x)`).
 *
 * Supports all real `a` (including `a <= 0` for `x > 0` via the exact recurrence
 * `Gamma(a, x) = (Gamma(a + 1, x) - x^a * exp(-x)) / a` and `Gamma(0, x) = E_1(x)`).
 *
 * @param a - Order parameter (any finite real number)
 * @param x - Non-negative lower integration limit (`x > 0` for `a <= 0`)
 * @returns `Gamma(a, x)`
 */
export function gammaUpperScalar(a: f64, x: f64): f64 {
  if (Number.isNaN(a) || Number.isNaN(x)) return NaN;
  if (x < 0) return NaN;
  if (!Number.isFinite(a)) {
    if (x === Infinity) return a === Infinity ? NaN : 0;
    return a === Infinity ? Infinity : x > 1 ? 0 : x === 1 ? 0 : Infinity;
  }
  if (x === Infinity) return 0;
  if (x === 0) {
    if (a <= 0) return Infinity;
    return Math.exp(_lgamma(a));
  }
  if (a === 0) return expIntegralE1Pos(x);
  if (a > 0) {
    if (a >= 100 && x >= a) {
      const scaled = scaledTailLargeShape(a, x, true);
      return Math.exp(Math.log(scaled / a) - x + a * Math.log(x));
    }
    if (x >= a + 1) {
      // Compute via scaled upper CF directly so Gamma(a) * Q(a, x) stays finite even if Gamma(a) > 1e308!
      const TINY = 1e-30;
      const b0 = x + 1 - a;
      let c = 1 / TINY;
      let d = 1 / b0;
      let f = d;
      for (let n = 1; n < 300; n++) {
        const an = n * (a - n);
        const bn = x + 2 * n + 1 - a;
        d = bn + an * d;
        if (Math.abs(d) < TINY) d = TINY;
        c = bn + an / c;
        if (Math.abs(c) < TINY) c = TINY;
        d = 1 / d;
        const delta = d * c;
        f *= delta;
        if (Math.abs(delta - 1) < 1e-15) break;
      }
      return Math.exp(Math.log(f) - x + a * Math.log(x));
    }
    const q = gammaincpScalar(a, x);
    if (q === 0) return 0;
    return Math.exp(Math.log(q) + _lgamma(a));
  }
  // a < 0 and x > 0: shift up to a0 in [0, 1) and step down via
  // Gamma(u, x) = (Gamma(u + 1, x) - x^u * exp(-x)) / u.
  // For very large negative a where x^a overflows or k > 1000, use asymptotic CF directly.
  if (a < -1000) {
    const TINY = 1e-30;
    const b0 = x + 1 - a;
    let c = 1 / TINY;
    let d = 1 / b0;
    let f = d;
    for (let n = 1; n < 300; n++) {
      const an = n * (a - n);
      const bn = x + 2 * n + 1 - a;
      d = bn + an * d;
      if (Math.abs(d) < TINY) d = TINY;
      c = bn + an / c;
      if (Math.abs(c) < TINY) c = TINY;
      d = 1 / d;
      const delta = d * c;
      f *= delta;
      if (Math.abs(delta - 1) < 1e-15) break;
    }
    return Math.exp(Math.log(f) - x + a * Math.log(x));
  }
  const k = Math.ceil(-a);
  const a0 = a + k;
  let val = a0 === 0 ? expIntegralE1Pos(x) : gammaUpperScalar(a0, x);
  const logX = Math.log(x);
  for (let i = k - 1; i >= 0; i--) {
    const u = a + i;
    val = (val - Math.exp(u * logX - x)) / u;
  }
  return val;
}
