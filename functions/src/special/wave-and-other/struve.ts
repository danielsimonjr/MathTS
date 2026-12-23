/**
 * Struve functions `H_v(z)` and `L_v(z)` for real order and `z >= 0`.
 *
 * - The ascending series (DLMF 11.2.1, 11.2.2) for `L_v`, whose terms all have one sign, and for
 *   `H_v` while its alternating terms do not cancel.
 * - `H_v(z) = Y_v(z) + K_v(z)` for a large `z`, with the asymptotic series of `K_v` (DLMF 11.6.1).
 * - Between the two the ascending series of `H_v` in extended precision.
 *
 * @packageDocumentation
 */

import { besselYScalar, lgammaScalar, rgammaScalar } from '@danielsimonjr/mathts-core/special';
import { preciseSeries } from '../extended-precision/hypergeometric-series.js';

/** 64-bit float (default for decimals) */
type f64 = number;

const MAX_TERMS = 5000;
const SMALL = 2 ** -332;
/** The sum may be this much smaller than its largest term. */
const MAX_CANCELLATION = 32;

/** `(z/2)^p / Gamma(g)`, by logarithms when a factor leaves the range of the doubles. */
function powerOverGamma(z: f64, p: f64, g: f64): f64 {
  if (g <= 100) return Math.pow(z / 2, p) * rgammaScalar(g);
  return Math.exp(p * Math.log(z / 2) - lgammaScalar(g));
}

/** The first term `(z/2)^(v+1) / (Gamma(3/2) Gamma(v + 3/2))` of the ascending series. */
function firstTerm(v: f64, z: f64): f64 {
  return (2 * powerOverGamma(z, v + 1, v + 1.5)) / Math.sqrt(Math.PI);
}

/**
 * The ascending series of `H_v` (`sign = -1`) or `L_v` (`sign = 1`), or `undefined` when it does
 * not reach full precision in doubles.
 */
function ascending(v: f64, z: f64, sign: -1 | 1): f64 | undefined {
  // Gamma(v + 3/2 + k) has a pole in the first terms when v + 3/2 is a non-positive integer.
  const skip = Number.isInteger(v + 1.5) && v + 1.5 <= 0 ? -0.5 - v : 0;
  const q = (z * z) / 4;
  // The terms are 2^332 times too small, so that a sum that overflows belongs to a value that does.
  let term = SMALL;
  const first = skip > 0 ? 1 : firstTerm(v, z);
  if (skip > 0) {
    // The first term that remains has k = skip and Gamma(1) in its denominator.
    term =
      SMALL * Math.pow(sign, skip) * Math.pow(z / 2, v + 1 + 2 * skip) * rgammaScalar(1.5 + skip);
  }
  let sum = term;
  let largest = Math.abs(term);
  for (let k = skip; k < skip + MAX_TERMS; k++) {
    term *= (sign * q) / ((k + 1.5) * (k + v + 1.5));
    sum += term;
    const size = Math.abs(term);
    if (size > largest) largest = size;
    if (size <= 1e-17 * Math.abs(sum) && (k + 1.5) * Math.abs(k + v + 1.5) > 2 * q) {
      if (largest > MAX_CANCELLATION * Math.abs(sum)) return undefined;
      return Math.abs(sum) < 1 ? first * (sum / SMALL) : (first * sum) / SMALL;
    }
    if (!Number.isFinite(sum)) return first * sum;
  }
  return undefined;
}

/** `H_v(z) - Y_v(z)` by its asymptotic series, or `undefined` when `z` is too small for it. */
function differenceFromY(v: f64, z: f64): f64 | undefined {
  const inverse = 4 / (z * z);
  let term = 1;
  let sum = 1;
  for (let k = 0; k < 500; k++) {
    const next = term * (k + 0.5) * (v - 0.5 - k) * inverse;
    if (next === 0) break;
    if (Math.abs(next) >= Math.abs(term) && k > v) return undefined;
    term = next;
    sum += term;
    if (Math.abs(term) <= 1e-17 * Math.abs(sum)) break;
  }
  return (powerOverGamma(z, v - 1, v + 0.5) * sum) / Math.sqrt(Math.PI);
}

function checkArguments(name: string, v: f64, z: f64): void {
  if (typeof v !== 'number' || typeof z !== 'number') {
    throw new TypeError(`${name}: expected two numeric arguments (v, z)`);
  }
  if (z < 0) throw new Error(`${name}: z must be >= 0`);
}

/** The value at `z = 0`, from the first term of the series that is not zero. */
function atZero(v: f64): f64 {
  if (v > -1) return 0;
  if (v === -1) return 2 / Math.PI;
  if (Number.isInteger(v + 1.5)) return 0;
  return rgammaScalar(v + 1.5) > 0 ? Infinity : -Infinity;
}

/**
 * Struve function `H_v(z)` for real `v` and `z >= 0`.
 *
 * @param v - Order
 * @param z - Argument, `z >= 0`
 * @returns `H_v(z)`
 * @throws Error for a negative `z`
 *
 * @example
 * struveH(0, 1) // 0.5686566270482879
 */
export function struveH(v: f64, z: f64): f64 {
  checkArguments('struveH', v, z);
  if (Number.isNaN(v) || Number.isNaN(z) || !Number.isFinite(v)) return NaN;
  if (z === 0) return atZero(v);
  if (z === Infinity) return v < 1 ? 0 : v === 1 ? 2 / Math.PI : Infinity;
  if (Number.isInteger(v + 1.5) && v + 1.5 <= 0) {
    // H_{-n-1/2} = (-1)^n J_{n+1/2} (DLMF 11.4.3) is Y_{-n-1/2}.
    return besselYScalar(v, z);
  }
  if (z > 20) {
    const difference = differenceFromY(v, z);
    if (difference !== undefined) return besselYScalar(v, z) + difference;
  }
  const direct = z > 60 && z * z > 40 * (Math.abs(v) + 1) ? undefined : ascending(v, z, -1);
  if (direct !== undefined) return direct;
  const real = (re: f64): { re: f64; im: f64 } => ({ re, im: 0 });
  const factor = preciseSeries([real(1)], [real(1.5), real(v + 1.5)], real((-z * z) / 4));
  return firstTerm(v, z) * factor.re;
}

/**
 * Modified Struve function `L_v(z)` for real `v` and `z >= 0`.
 *
 * @param v - Order
 * @param z - Argument, `z >= 0`
 * @returns `L_v(z)`
 * @throws Error for a negative `z`
 *
 * @example
 * struveL(0, 1) // 0.7102431859378909
 */
export function struveL(v: f64, z: f64): f64 {
  checkArguments('struveL', v, z);
  if (Number.isNaN(v) || Number.isNaN(z) || !Number.isFinite(v)) return NaN;
  if (z === 0) return atZero(v);
  if (z === Infinity) return Infinity;
  const direct = ascending(v, z, 1);
  if (direct !== undefined) return direct;
  const real = (re: f64): { re: f64; im: f64 } => ({ re, im: 0 });
  const factor = preciseSeries([real(1)], [real(1.5), real(v + 1.5)], real((z * z) / 4));
  return firstTerm(v, z) * factor.re;
}
