/**
 * Confluent hypergeometric function of the second kind (`HypergeometricU` / `kummerU`)
 * and Whittaker functions (`whittakerM`, `whittakerW`) (DLMF Ch. 13).
 *
 * - `HypergeometricU(a, b, z)` / `kummerU(a, b, z)` uses exact terminating polynomials when
 *   `a` or `a - b + 1` is a non-positive integer, peak-centered double-exponential quadrature
 *   of the Laplace integral for `a > 0`, and stable downward recurrence in `a` (DLMF §13.3.7)
 *   for non-integer `a < 0`.
 * - `whittakerM(kappa, mu, z)` evaluates `exp(-z/2) * z^(mu + 1/2) * 1F1(mu - kappa + 1/2; 2*mu + 1; z)`
 *   with Kummer's transformation when helpful to avoid cancellation.
 * - `whittakerW(kappa, mu, z)` evaluates `exp(-z/2) * z^(mu + 1/2) * U(mu - kappa + 1/2, 2*mu + 1, z)`.
 *
 * @packageDocumentation
 */

import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { binomScalar } from '../gamma-zeta/everyday-scalars.js';

/** Sign of `Gamma(v)` for real `v` away from non-positive integer poles. */
function gammaSignReal(v: number): number {
  if (v > 0) return 1;
  return Math.ceil(-v) % 2 === 0 ? 1 : -1;
}

/**
 * Exact terminating polynomial `U(-n, b, z)` for non-negative integer `n` (DLMF §13.2.7):
 * `U(-n, b, z) = sum_{k=0}^n (-1)^{n - k} * C(n, k) * (b + k)_{n - k} * z^k`.
 * Works for all real `b` (including non-positive integers) and all real `z`.
 */
function hyperUPolynomial(n: number, b: number, z: number): number {
  let sum = 0;
  let zPow = 1;
  for (let k = 0; k <= n; k++) {
    let poch = 1;
    for (let j = k; j < n; j++) {
      poch *= b + j;
    }
    const sign = (n - k) % 2 === 0 ? 1 : -1;
    sum += sign * binomScalar(n, k) * poch * zPow;
    zPow *= z;
  }
  return sum;
}

/**
 * Peak-centered double-exponential quadrature of the Laplace integral for `U(a, b, z)`
 * when `a > 0` and `z > 0` (DLMF §13.4.4):
 * `U(a, b, z) = (z^{-a} / Gamma(a)) * int_0^inf exp(-u) * u^{a-1} * (1 + u/z)^{b-a-1} du`.
 */
function hyperUDoubleExp(a: number, b: number, z: number): number {
  const logPref = -a * Math.log(z) - _lgamma(a);
  const uCenter = Math.max(1, a);
  const logCenter = Math.log(uCenter);
  const h = 0.05;
  let total = 0;
  for (let k = -150; k <= 150; k++) {
    const s = k * h;
    const arg = 0.5 * Math.PI * Math.sinh(s);
    const logU = logCenter + arg;
    if (logU > 700 || logU < -700) continue;
    const u = Math.exp(logU);
    if (u > 720) continue;
    const ch = Math.cosh(s);
    const logJacobian = Math.log(0.5 * Math.PI * ch);
    const logIntegrand = logPref - u + a * logU + (b - a - 1) * Math.log1p(u / z) + logJacobian;
    if (logIntegrand > -745) {
      total += Math.exp(logIntegrand);
    }
  }
  return h * total;
}

/** Large-`z` asymptotic expansion `U(a, b, z) ~ z^{-a} sum (-1)^k (a)_k (a-b+1)_k / (k! z^k)` (DLMF §13.7.3). */
function hyperUAsymptotic(a: number, b: number, z: number): number {
  let sum = 1;
  let term = 1;
  let prevMag = Infinity;
  for (let k = 0; k < 40; k++) {
    const next = (term * (-(a + k) * (a - b + 1 + k))) / ((k + 1) * z);
    const mag = Math.abs(next);
    if (mag > prevMag) break;
    term = next;
    sum += term;
    prevMag = mag;
    if (mag <= Math.abs(sum) * 1e-16) break;
  }
  return Math.pow(z, -a) * sum;
}

/**
 * Tricomi's confluent hypergeometric function `U(a, b, z)` (Mathematica `HypergeometricU`,
 * MATLAB `kummerU`, SciPy `hyperu`, DLMF Ch. 13).
 *
 * @param a - First parameter (real)
 * @param b - Second parameter (real)
 * @param z - Real argument (`z > 0`, or any real `z` when `a` is a non-positive integer)
 * @returns `U(a, b, z)`
 * @throws TypeError if any argument is not a number
 *
 * @example
 * HypergeometricU(1.5, 2, 3)  // 0.16076910556067651
 * HypergeometricU(-2, 3, 1.5) // 2.25
 */
export function HypergeometricU(a: number, b: number, z: number): number {
  if (typeof a !== 'number' || typeof b !== 'number' || typeof z !== 'number') {
    throw new TypeError('HypergeometricU: expected three numeric arguments (a, b, z)');
  }
  if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(z)) return NaN;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;

  // Exact terminating polynomial when a is a non-positive integer
  if (Number.isInteger(a) && a <= 0) {
    if (a === 0) return 1;
    if (!Number.isFinite(z)) {
      return z === Infinity ? Infinity : -a % 2 === 0 ? Infinity : -Infinity;
    }
    return hyperUPolynomial(-a, b, z);
  }

  if (z < 0) return NaN;
  if (z === 0) {
    if (b >= 1) return Infinity;
    const den = a - b + 1;
    if (Number.isInteger(den) && den <= 0) return 0;
    const sign = gammaSignReal(1 - b) * gammaSignReal(den);
    return sign * Math.exp(_lgamma(1 - b) - _lgamma(den));
  }
  if (z === Infinity) {
    return a > 0 ? 0 : Infinity;
  }

  // Exact terminating polynomial via Kummer transformation U(a, b, z) = z^(1-b) U(a-b+1, 2-b, z)
  const aKummer = a - b + 1;
  if (Number.isInteger(aKummer) && aKummer <= 0) {
    return Math.pow(z, 1 - b) * hyperUPolynomial(-aKummer, 2 - b, z);
  }

  // Asymptotic expansion for very large z
  if (z > 100 && z > 10 * (Math.abs(a) + Math.abs(b) + 1)) {
    return hyperUAsymptotic(a, b, z);
  }

  if (a > 0) {
    return hyperUDoubleExp(a, b, z);
  }

  // Non-integer a < 0: compute U(a+m, b, z) and U(a+m+1, b, z) with a+m in (0, 1],
  // then step down via the stable dominant direction (DLMF §13.3.7):
  //   U(alpha - 1, b, z) = (2*alpha - b + z) * U(alpha, b, z) - alpha*(alpha - b + 1) * U(alpha + 1, b, z)
  const m = Math.ceil(-a);
  const aPos = a + m; // in (0, 1]
  let uNext = hyperUDoubleExp(aPos + 1, b, z);
  let uCurr = hyperUDoubleExp(aPos, b, z);
  for (let step = 0; step < m; step++) {
    const alpha = aPos - step;
    const uPrev = (2 * alpha - b + z) * uCurr - alpha * (alpha - b + 1) * uNext;
    uNext = uCurr;
    uCurr = uPrev;
  }
  return uCurr;
}

/**
 * Alias for {@link HypergeometricU} (MATLAB `kummerU`).
 */
export const kummerU = HypergeometricU;

// =============================================================================
// Whittaker Functions M_{kappa, mu}(z) and W_{kappa, mu}(z)
// =============================================================================

/** Confluent hypergeometric `1F1(a; b; z)` with up to 1500 terms for Whittaker M. */
function confluent1F1(a: number, b: number, z: number): number {
  if (Number.isInteger(b) && b <= 0) {
    // Only well-defined if a is a non-positive integer with a >= b
    if (!(Number.isInteger(a) && a <= 0 && a >= b)) return NaN;
  }
  let sum = 1;
  let term = 1;
  for (let n = 0; n < 1500; n++) {
    const num = a + n;
    if (num === 0) break;
    const den = (b + n) * (n + 1);
    term *= (num * z) / den;
    sum += term;
    if (Math.abs(term) <= 1e-16 * Math.abs(sum)) break;
  }
  return sum;
}

/**
 * Whittaker function of the first kind `M_{kappa, mu}(z)` (MATLAB `whittakerM`, DLMF §13.14.2):
 *
 *   M_{kappa, mu}(z) = exp(-z / 2) * z^{mu + 1/2} * 1F1(mu - kappa + 1/2; 2*mu + 1; z)
 *
 * @param kappa - First parameter (real)
 * @param mu - Second parameter (`2*mu` must not be a negative integer)
 * @param z - Real argument (`z >= 0`, or real `z < 0` when `mu + 1/2` is an integer)
 * @returns `M_{kappa, mu}(z)`
 * @throws TypeError if any argument is not a number
 *
 * @example
 * whittakerM(1.5, 0.5, 2) // 0.28627428948363116
 */
export function whittakerM(kappa: number, mu: number, z: number): number {
  if (typeof kappa !== 'number' || typeof mu !== 'number' || typeof z !== 'number') {
    throw new TypeError('whittakerM: expected three numeric arguments (kappa, mu, z)');
  }
  if (Number.isNaN(kappa) || Number.isNaN(mu) || Number.isNaN(z)) return NaN;
  const b = 2 * mu + 1;
  if (Number.isInteger(b) && b <= 0) return NaN;
  const expPow = mu + 0.5;
  if (z === 0) {
    if (expPow > 0) return 0;
    if (expPow === 0) return 1;
    return Infinity;
  }
  if (z < 0 && !Number.isInteger(expPow)) return NaN;
  if (!Number.isFinite(z)) return NaN;

  const a = mu - kappa + 0.5;
  // Choose Kummer transformation when z < 0 or when a < 0 and b - a > 0 to reduce cancellation:
  // exp(-z/2) * 1F1(a; b; z) = exp(z/2) * 1F1(b - a; b; -z)
  const zPow = Math.pow(z, expPow);
  if (z < 0 || (a < 0 && b - a > 0 && !(Number.isInteger(a) && a <= 0))) {
    return Math.exp(0.5 * z) * zPow * confluent1F1(b - a, b, -z);
  }
  return Math.exp(-0.5 * z) * zPow * confluent1F1(a, b, z);
}

/**
 * Whittaker function of the second kind `W_{kappa, mu}(z)` (MATLAB `whittakerW`, DLMF §13.14.3):
 *
 *   W_{kappa, mu}(z) = exp(-z / 2) * z^{mu + 1/2} * U(mu - kappa + 1/2, 2*mu + 1, z)
 *
 * Satisfies `W_{kappa, -mu}(z) = W_{kappa, mu}(z)`.
 *
 * @param kappa - First parameter (real)
 * @param mu - Second parameter (real)
 * @param z - Positive real argument (`z > 0`)
 * @returns `W_{kappa, mu}(z)`
 * @throws TypeError if any argument is not a number
 *
 * @example
 * whittakerW(1.5, 0.5, 2) // 0.6281534855462686
 */
export function whittakerW(kappa: number, mu: number, z: number): number {
  if (typeof kappa !== 'number' || typeof mu !== 'number' || typeof z !== 'number') {
    throw new TypeError('whittakerW: expected three numeric arguments (kappa, mu, z)');
  }
  if (Number.isNaN(kappa) || Number.isNaN(mu) || Number.isNaN(z)) return NaN;
  if (z < 0) return NaN;
  if (z === Infinity) return 0;
  const absMu = Math.abs(mu);
  const expPow = absMu + 0.5;
  if (z === 0) {
    return expPow > 0 ? 0 : Infinity;
  }
  const uVal = HypergeometricU(absMu - kappa + 0.5, 2 * absMu + 1, z);
  return Math.exp(-0.5 * z) * Math.pow(z, expPow) * uVal;
}
