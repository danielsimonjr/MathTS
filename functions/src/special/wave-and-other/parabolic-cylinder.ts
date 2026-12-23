/**
 * Parabolic cylinder function `D_nu(x)` (Whittaker's form) and its derivative, for real order and
 * argument (DLMF Ch. 12).
 *
 * - `nu < -1`: the integral of a positive function (DLMF 12.5.1).
 * - `nu >= -1` and `x > 0`, or `nu = 0, 1, 2, ...`: the recurrence in `nu` upwards, in which
 *   `D_nu` is the dominant solution.
 * - other `nu >= -1` with `x <= 0`: the even and odd parts, which do not cancel there, or for a large
 *   `|x|` the asymptotic expansion.
 *
 * @packageDocumentation
 */

import { rgammaScalar } from '../../wasm/special/scalars.js';
import { lgammaScalar, sinPiScalar } from '@danielsimonjr/mathts-core/special';
import { hyp1f1 } from '../integrals-and-elliptic/hypergeometric.js';

/** 64-bit float (default for decimals) */
type f64 = number;

/** Largest order of the recurrence; above it the functions return NaN. */
const MAX_ORDER = 10_000_000;

/** A value `mantissa * e^exponent`, for a value or a factor outside the range of the doubles. */
interface Scaled {
  mantissa: f64;
  exponent: f64;
}

function toNumber(v: Scaled): f64 {
  if (v.mantissa === 0) return 0;
  // In two steps, because e^exponent alone may overflow or underflow.
  const half = Math.exp(v.exponent / 2);
  return v.mantissa * half * half;
}

/**
 * `D_nu(x)` for `nu < -1`: `e^(-x^2/4) / Gamma(p) * integral of e^(p y - t^2/2 - x t)`, `p = -nu`,
 * `t = e^y`, by the trapezoidal rule from the peak of the integrand.
 */
function byIntegral(nu: f64, x: f64): Scaled {
  const p = -nu;
  // Root of t^2 + x t = p
  const root = Math.sqrt(x * x + 4 * p);
  const peak = x > 0 ? (2 * p) / (root + x) : (root - x) / 2;
  const curvature = 2 * peak * peak + x * peak;
  const h = Math.min(0.08, 0.4 / Math.sqrt(curvature));
  let total = 1;
  for (const side of [1, -1]) {
    for (let k = 1; ; k++) {
      const y = side * k * h;
      const change = peak * Math.expm1(y);
      const value = Math.exp(p * y - change * (peak + change / 2 + x));
      total += value;
      if (value < 1e-18 * total) break;
    }
  }
  const exponent = p * Math.log(peak) - lgammaScalar(p) - peak * (peak / 2 + x) - (x * x) / 4;
  return { mantissa: h * total, exponent };
}

/** `D_(nu + steps)(x)` from `D_nu(x)` and `D_(nu - 1)(x)`, which share the exponent. */
function stepUp(nu: f64, steps: number, x: f64, at: f64, below: f64, exponent: f64): Scaled {
  let previous = below;
  let current = at;
  let scale = exponent;
  for (let k = 0; k < steps; k++) {
    const next = x * current - (nu + k) * previous;
    previous = current;
    current = next;
    if (Math.abs(current) > 1e200) {
      previous *= 1e-200;
      current *= 1e-200;
      scale += 200 * Math.LN10;
    }
  }
  return { mantissa: current, exponent: scale };
}

/** `1 / Gamma(v)` */
function reciprocalGamma(v: f64): Scaled {
  if (v > -150) return { mantissa: rgammaScalar(v), exponent: 0 };
  // Gamma(v) Gamma(1 - v) = pi / sin(pi v)
  return { mantissa: sinPiScalar(v) / Math.PI, exponent: lgammaScalar(1 - v) };
}

/** `D_nu(x)` for `x <= 0` and any `nu` that is not 0, 1, 2, ... */
function atNegative(nu: f64, x: f64): Scaled {
  const z = (x * x) / 2;
  if (z > 650 && nu < z / 2) {
    // DLMF 12.9.3; its second part is smaller than the first one by about e^(-z).
    let sum = 1;
    let term = 1;
    for (let k = 1; k <= 500; k++) {
      term *= ((nu + 2 * k - 1) * (nu + 2 * k)) / (4 * k * z);
      sum += term;
      if (term <= 1e-17 * sum) break;
    }
    const gamma = reciprocalGamma(-nu);
    return {
      mantissa: Math.sqrt(2 * Math.PI) * gamma.mantissa * sum,
      exponent: gamma.exponent + z / 2 - (nu + 1) * Math.log(-x),
    };
  }
  // Even and odd part (DLMF 12.2.6, 12.7.12 and 12.7.13)
  const even = reciprocalGamma((1 - nu) / 2);
  const odd = reciprocalGamma(-nu / 2);
  const a = Math.sqrt(Math.PI) * even.mantissa * hyp1f1(-nu / 2, 0.5, z);
  const b = Math.sqrt(2 * Math.PI) * x * odd.mantissa * hyp1f1((1 - nu) / 2, 1.5, z);
  return {
    mantissa: a - b * Math.exp(odd.exponent - even.exponent),
    exponent: even.exponent - z / 2 + (nu / 2) * Math.LN2,
  };
}

function scaledD(nu: f64, x: f64): Scaled {
  if (nu > MAX_ORDER) return { mantissa: NaN, exponent: 0 };
  if (Number.isInteger(nu) && nu >= 0) {
    return stepUp(0, nu, x, 1, 0, (-x * x) / 4);
  }
  if (nu < -1) return byIntegral(nu, x);
  if (x <= 0) return atNegative(nu, x);
  const steps = Math.floor(nu) + 2;
  const start = nu - steps;
  const at = byIntegral(start, x);
  const below = byIntegral(start - 1, x);
  const ratio = below.mantissa * Math.exp(below.exponent - at.exponent);
  return stepUp(start, steps, x, at.mantissa, ratio, at.exponent);
}

/** The value at `x = -Infinity`; the derivative there has the opposite sign. */
function atMinusInfinity(nu: f64): f64 {
  if (Number.isInteger(nu) && nu >= 0) return 0;
  // The sign of 1 / Gamma(-nu)
  return nu < 0 || Math.floor(nu) % 2 !== 0 ? Infinity : -Infinity;
}

/**
 * Parabolic cylinder function `D_nu(x)` (Whittaker's form) for all real `nu` and `x`.
 *
 * NaN for an order above 10^7.
 *
 * @param nu - Order
 * @param x - Argument
 * @returns `D_nu(x)`
 *
 * @example
 * parabolicCylinderD(0, 2) // 0.36787944117144233
 */
export function parabolicCylinderD(nu: f64, x: f64): f64 {
  if (Number.isNaN(nu) || Number.isNaN(x) || !Number.isFinite(nu)) return NaN;
  if (x === Infinity) return 0;
  if (x === -Infinity) return atMinusInfinity(nu);
  return toNumber(scaledD(nu, x));
}

/**
 * Derivative `D'_nu(x) = d/dx D_nu(x)` of the parabolic cylinder function (DLMF §12.8.2):
 * `nu*D_{nu-1}(x) - 0.5*x*D_nu(x)` for `x >= 0`, and `0.5*x*D_nu(x) - D_{nu+1}(x)` for `x < 0`,
 * where the two terms of the other form cancel.
 *
 * @param nu - Order
 * @param x - Argument
 * @returns `D'_nu(x)`
 */
export function parabolicCylinderDPrime(nu: f64, x: f64): f64 {
  if (Number.isNaN(nu) || Number.isNaN(x) || !Number.isFinite(nu)) return NaN;
  if (x === Infinity) return 0;
  if (x === -Infinity) return 0 - atMinusInfinity(nu);
  if (Number.isInteger(nu) && nu >= 0) {
    const size = polynomialOrderDerivative(nu, Math.abs(x));
    return x < 0 && nu % 2 === 0 ? -size : size;
  }
  const d = scaledD(nu, x);
  const other = x >= 0 ? scaledD(nu - 1, x) : scaledD(nu + 1, x);
  const shifted = other.mantissa * Math.exp(other.exponent - d.exponent);
  const mantissa = x >= 0 ? nu * shifted - 0.5 * x * d.mantissa : 0.5 * x * d.mantissa - shifted;
  return toNumber({ mantissa, exponent: d.exponent });
}

/** `D'_n(x)` for `n = 0, 1, 2, ...` and `x >= 0`. */
function polynomialOrderDerivative(n: number, x: f64): f64 {
  const d = scaledD(n, x);
  if (n === 0) return toNumber({ mantissa: -0.5 * x * d.mantissa, exponent: d.exponent });
  const below = scaledD(n - 1, x);
  const shifted = below.mantissa * Math.exp(below.exponent - d.exponent);
  return toNumber({ mantissa: n * shifted - 0.5 * x * d.mantissa, exponent: d.exponent });
}

/**
 * Parabolic cylinder function and its derivative `[D_nu(x), D'_nu(x)]`,
 * matching `scipy.special.pbdv(v, x)`.
 */
export function pbdv(nu: f64, x: f64): [f64, f64] {
  return [parabolicCylinderD(nu, x), parabolicCylinderDPrime(nu, x)];
}
