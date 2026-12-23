/**
 * Confluent hypergeometric function of the second kind (`HypergeometricU` / `kummerU`)
 * and Whittaker functions (`whittakerM`, `whittakerW`) (DLMF Ch. 13).
 *
 * - `HypergeometricU(a, b, z)` / `kummerU(a, b, z)` uses exact terminating polynomials when
 *   `a` or `a - b + 1` is a non-positive integer, quadrature of the Laplace integral from its
 *   peak for `a >= 1`, and stable recurrences in `a` and `b` (DLMF §13.3) for a smaller `a`.
 * - `whittakerM(kappa, mu, z)` evaluates `exp(-z/2) * z^(mu + 1/2) * 1F1(mu - kappa + 1/2; 2*mu + 1; z)`
 *   with Kummer's transformation for a large `z`.
 * - `whittakerW(kappa, mu, z)` evaluates `exp(-z/2) * z^(mu + 1/2) * U(mu - kappa + 1/2, 2*mu + 1, z)`.
 *
 * @packageDocumentation
 */

import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { hyp1f1 } from './hypergeometric.js';

/** Sign of `Gamma(v)` for real `v` away from non-positive integer poles. */
function gammaSignReal(v: number): number {
  if (v > 0) return 1;
  return Math.ceil(-v) % 2 === 0 ? 1 : -1;
}

/**
 * `U(alpha - m, b, z)` from `U(alpha, b, z)` and `U(alpha + 1, b, z)` by the downward recurrence
 * (DLMF §13.3.7), which is stable for `z > 0`.
 */
function stepDown(
  alpha: number,
  m: number,
  b: number,
  z: number,
  at: number,
  above: number
): number {
  let next = above;
  let current = at;
  for (let step = 0; step < m; step++) {
    const c = alpha - step;
    const previous = (2 * c - b + z) * current - c * (c - b + 1) * next;
    next = current;
    current = previous;
  }
  return current;
}

/**
 * Terminating polynomial `U(-n, b, z)` for non-negative integer `n` (DLMF §13.2.7), all real `b`
 * and `z`. Its alternating sum loses digits as `n` grows; the recurrence does not.
 */
function hyperUPolynomial(n: number, b: number, z: number): number {
  return stepDown(0, n, b, z, 1, 0);
}

/**
 * `U(a, b, z)` for `a >= 1` and `z > 0` from the Laplace integral (DLMF §13.4.4) in `y = ln u`:
 * `z^(-a) / Gamma(a) * integral of exp(-e^y + a y) (1 + e^y / z)^(b - a - 1)`. The integrand has
 * one peak and is analytic for `|Im(y)| < pi / 2`, so the trapezoidal rule converges geometrically
 * with a step below the width of the peak.
 */
function hyperUIntegral(a: number, b: number, z: number): number {
  const c = b - a - 1;
  const half = (b - 1 - z) / 2;
  const root = Math.sqrt(half * half + a * z);
  const peak = half > 0 ? half + root : (a * z) / (root - half);
  const share = peak / (peak + z);
  const curvature = Math.max(peak - c * share * (1 - share), 0.1);
  const h = Math.min(0.12, 0.5 / Math.sqrt(curvature));
  const base = c * Math.log1p(peak / z);
  const center = Math.log(peak);
  const relative = (y: number): number => {
    return Math.exp(
      -peak * Math.expm1(y) + a * y + c * Math.log1p((peak * Math.expm1(y)) / (peak + z))
    );
  };
  let total = 1;
  for (const side of [1, -1]) {
    for (let k = 1; ; k++) {
      const value = relative(side * k * h);
      total += value;
      if (value < 1e-18 * total) break;
    }
  }
  return h * total * Math.exp(a * (center - Math.log(z)) - peak + base - _lgamma(a));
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
  if (Number.isInteger(a) && a <= 0 && (a === 0 || !(b < 0 && a - b + 1 <= 0 && z > 0))) {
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

  if (a >= 1) {
    return hyperUIntegral(a, b, z);
  }
  if (b < 0) return Math.pow(z, 1 - b) * HypergeometricU(aKummer, 2 - b, z);
  if (b <= 2) return hyperUSmallB(a, b, z);
  // A second solution grows faster than U in the recurrence in `a` when `b` is large, so step up
  // in `b` instead (DLMF §13.3.9), where U is the dominant solution.
  const steps = Math.ceil(b) - 2;
  const b0 = b - steps;
  let previous = hyperUSmallB(a, b0 - 1, z);
  let current = hyperUSmallB(a, b0, z);
  for (let step = 0; step < steps; step++) {
    const c = b0 + step;
    const next = ((c - 1 + z) * current - (c - a - 1) * previous) / z;
    previous = current;
    current = next;
  }
  return current;
}

/** `U(a, b, z)` for `a < 1` and `0 <= b <= 2`, from the integral at `1 <= a + m < 2`. */
function hyperUSmallB(a: number, b: number, z: number): number {
  const m = Math.ceil(1 - a);
  const start = hyperUIntegral(a + m, b, z);
  return stepDown(a + m, m, b, z, start, hyperUIntegral(a + m + 1, b, z));
}

/**
 * Alias for {@link HypergeometricU} (MATLAB `kummerU`).
 */
export const kummerU = HypergeometricU;

// =============================================================================
// Whittaker Functions M_{kappa, mu}(z) and W_{kappa, mu}(z)
// =============================================================================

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
  const zPow = Math.pow(z, expPow);
  // Kummer's transformation keeps 1F1 finite where it exceeds the doubles and the result does not.
  if (z > 100) return Math.exp(0.5 * z) * hyp1f1(b - a, b, -z) * zPow;
  return Math.exp(-0.5 * z) * zPow * hyp1f1(a, b, z);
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
