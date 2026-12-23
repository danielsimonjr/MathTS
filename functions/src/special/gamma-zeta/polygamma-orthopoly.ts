/**
 * Polygamma functions and classical orthogonal polynomials.
 *
 * `polygamma(n, x)` is the n-th derivative of the digamma function,
 * ψ^(n)(x) = d^n/dx^n ψ(x). It is computed by shifting the argument up via
 * the standard recurrence
 *
 *   ψ^(n)(x) = ψ^(n)(x + m) + (-1)^(n+1) n! * sum_{k=0}^{m-1} 1/(x+k)^(n+1)
 *
 * until x + m is large enough (>= SHIFT_THRESHOLD) for the asymptotic
 * (Bernoulli) expansion (DLMF 5.15.8) to converge to machine precision:
 *
 *   psi^(n)(X) ~ (-1)^(n-1) * [ (n-1)!/X^n + n!/(2 X^(n+1))
 *                 + sum_j B_{2j} * (2j+n-1)! / ((2j)! * X^(2j+n)) ]
 *
 * Since (-1)^(n+1) = (-1)^(n-1), both pieces share the same overall sign.
 *
 * `jacobiP` and `gegenbauerC` are evaluated with their standard stable
 * three-term recurrences (DLMF 18.9.2 and 18.9.1 respectively), matching the
 * pattern already used for `chebyshevT` / `hermiteH` / `laguerreL` /
 * `legendreP`.
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { lgammaScalar } from '@danielsimonjr/mathts-core/special';
import { digamma } from '../../typed/special.js';
import { complexPolygamma } from './complex-polygamma.js';
import { assertLoopOrder, MAX_GEGENBAUER_ORDER, MAX_JACOBI_ORDER } from '../../shared/limits.js';
import { gegenbauerCSymbolic, jacobiPSymbolic } from '../../shared/orthopoly-symbolic.js';

/** Largest argument shift that `polygamma` runs (a shift of 2.5e9 took 24.2 s). */
const MAX_POLYGAMMA_SHIFT = 2_000_000_000;

/** Argument threshold above which the Bernoulli asymptotic series is accurate. */
const SHIFT_THRESHOLD = 12;

/** Bernoulli numbers B_2, B_4, ..., B_24 (even-index only; odd ones vanish). */
const BERNOULLI_EVEN = [
  1 / 6,
  -1 / 30,
  1 / 42,
  -1 / 30,
  5 / 66,
  -691 / 2730,
  7 / 6,
  -3617 / 510,
  43867 / 798,
  -174611 / 330,
  854513 / 138,
  -236364091 / 2730,
];

/** Up to this order `n!/x^(n+1)` is a product; above it, the exponential of a logarithm. */
const MAX_PRODUCT_TERMS = 2000;

/** Factorial of a small nonnegative integer (exact for n <= ~20, double-precision beyond). */
function factorial(n: number): number {
  // 171! exceeds the largest double, so every larger factorial is Infinity.
  if (n > 170) return Infinity;
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

/** `weight * m! / x^(m + 1)` without an overflow or underflow of its parts. */
function factorialOverPower(m: number, x: number, weight = 1): number {
  const numerator = factorial(m);
  const denominator = Math.pow(x, m + 1);
  if (numerator !== Infinity && Number.isFinite(denominator) && Math.abs(denominator) > 1e-290) {
    const quotient = numerator / denominator;
    if (Number.isFinite(quotient)) return weight * quotient;
  }
  if (m > MAX_PRODUCT_TERMS) {
    const size = lgammaScalar(m + 1) - (m + 1) * Math.log(Math.abs(x)) + Math.log(Math.abs(weight));
    return Math.sign(weight) * (x < 0 && m % 2 === 0 ? -1 : 1) * Math.exp(size);
  }
  let result = weight / x;
  for (let i = 1; i <= m; i++) result *= i / x;
  return result;
}

/**
 * The sum of `n! / (x + k)^(n + 1)` over `k = 0, ..., terms - 1`, for a negative `x` where single
 * terms overflow: in units of the largest term, because terms of opposite signs can cancel.
 */
function scaledRecurrenceSum(n: number, x: number, terms: number): number {
  let smallest = Infinity;
  for (let k = 0; k < terms; k++) smallest = Math.min(smallest, Math.abs(x + k));
  let sum = 0;
  for (let k = 0; k < terms; k++) sum += Math.pow(smallest / (x + k), n + 1);
  return sum === 0 ? 0 : factorialOverPower(n, smallest, sum);
}

/**
 * Polygamma function ψ^(n)(x): the n-th derivative of the digamma function.
 *
 * `polygamma(0, x)` delegates to `digamma(x)`. For `n >= 1`, x is shifted up
 * via the standard recurrence until it is large enough for the Bernoulli
 * asymptotic expansion to converge.
 *
 * @param n - Derivative order (nonnegative integer)
 * @param x - Argument, a number or a Complex (must not be a nonpositive integer, where ψ^(n) has poles)
 * @returns ψ^(n)(x), a Complex for a Complex argument
 *
 * @example
 * polygamma(1, 2) // ~0.6449340668 (trigamma(2))
 * polygamma(2, 1) // ~-2.4041138063
 */
export function polygamma(n: number, x: number): number;
export function polygamma(n: number, x: Complex): Complex;
export function polygamma(n: number, x: number | Complex): number | Complex {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error('polygamma: n must be a nonnegative integer');
  }
  if (typeof x !== 'number' && x instanceof Complex) return complexPolygamma(n, x);
  if (n === 0) {
    return digamma(x) as number;
  }
  // -Infinity is not an integer, so the shift loop below never reaches the threshold.
  if ((x <= 0 && Number.isInteger(x)) || x === -Infinity) {
    return NaN;
  }

  // (-1)^(n+1): +1 for odd n, -1 for even n. Also equals (-1)^(n-1).
  const sign = n % 2 === 1 ? 1 : -1;

  // Reflection: the derivatives of cot(pi x) of an even order are 0 at half-integers.
  if (x < 0 && n % 2 === 0 && Number.isInteger(2 * x)) return polygamma(n, 1 - x);

  assertLoopOrder('polygamma', '-x', -x, MAX_POLYGAMMA_SHIFT);
  let recurrenceSum = 0;
  let shifted = x;
  // The terms of the expansion below decrease while 2j + n stays below 2 pi times the argument.
  const threshold = Math.max(SHIFT_THRESHOLD, n + 10);
  let isComplete = false;
  while (shifted < threshold && !isComplete) {
    const term = factorialOverPower(n, shifted);
    recurrenceSum += term;
    // The sum of all later terms is below term * (1 + shifted / n).
    isComplete = shifted > 0 && term * (1 + shifted / n) <= 1e-17 * Math.abs(recurrenceSum);
    shifted += 1;
  }
  if (!Number.isFinite(recurrenceSum) && x < 0) {
    recurrenceSum = scaledRecurrenceSum(n, x, Math.round(shifted - x));
  }
  if (isComplete) return sign * recurrenceSum;

  const lead = factorialOverPower(n - 1, shifted);
  let bracket = lead + (lead * n) / (2 * shifted);
  // (2j + n - 1)! / ((2j)! shifted^(2j + n))
  let factor = (((lead * n) / shifted) * ((n + 1) / shifted)) / 2;
  for (let j = 1; j <= BERNOULLI_EVEN.length; j++) {
    const term = BERNOULLI_EVEN[j - 1] * factor;
    bracket += term;
    if (Math.abs(term) <= 1e-17 * bracket) break;
    factor *= ((2 * j + n) / (2 * j + 1) / shifted) * ((2 * j + n + 1) / (2 * j + 2) / shifted);
  }

  return sign * (recurrenceSum + bracket);
}

/**
 * Trigamma function ψ'(x) = ψ^(1)(x): the first derivative of the digamma
 * function. Equivalent to `polygamma(1, x)`.
 *
 * @param x - Argument
 * @returns ψ'(x)
 *
 * @example
 * trigamma(2) // ~0.6449340668 (= zeta(2) - 1 = pi^2/6 - 1)
 */
export function trigamma(x: number): number {
  return polygamma(1, x);
}

function jacobiPScalar(n: number, alpha: number, beta: number, x: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error('jacobiP: n must be a nonnegative integer');
  }
  if (n === 0) return 1;

  let pPrev = 1; // P_0
  let pCurr = alpha + 1 + ((alpha + beta + 2) * (x - 1)) / 2; // P_1
  if (n === 1) return pCurr;
  assertLoopOrder('jacobiP', 'n', n, MAX_JACOBI_ORDER);

  for (let k = 2; k <= n; k++) {
    const a1 = 2 * k * (k + alpha + beta) * (2 * k + alpha + beta - 2);
    const a2 =
      (2 * k + alpha + beta - 1) *
      ((2 * k + alpha + beta) * (2 * k + alpha + beta - 2) * x + alpha * alpha - beta * beta);
    const a3 = 2 * (k + alpha - 1) * (k + beta - 1) * (2 * k + alpha + beta);
    const pNext = (a2 * pCurr - a3 * pPrev) / a1;
    if (Number.isNaN(pNext)) return NaN;
    pPrev = pCurr;
    pCurr = pNext;
  }
  return pCurr;
}

/**
 * Jacobi polynomial P_n^(alpha,beta)(x), evaluated via the standard
 * three-term recurrence (DLMF 18.9.2), or returned as an exact symbolic
 * polynomial string when `x` is a variable string.
 *
 * @param n - Degree (nonnegative integer)
 * @param alpha - Parameter alpha (> -1)
 * @param beta - Parameter beta (> -1)
 * @param x - Evaluation point, numeric array, Float64Array, or symbolic variable string
 * @returns P_n^(alpha,beta)(x)
 *
 * @example
 * jacobiP(2, 1, 1, 0.5) // 0.1875
 * jacobiP(2, 1, 1, 'x') // '15*x^2/4 - 3/4'
 */
export function jacobiP(n: number, alpha: number, beta: number, x: number): number;
export function jacobiP(n: number, alpha: number, beta: number, x: Float64Array): Float64Array;
export function jacobiP(n: number, alpha: number, beta: number, x: readonly number[]): number[];
export function jacobiP(n: number, alpha: number, beta: number, x: string): string;
export function jacobiP(
  n: number,
  alpha: number,
  beta: number,
  x: number | Float64Array | readonly number[] | string
): number | Float64Array | number[] | string {
  if (typeof x === 'string') return jacobiPSymbolic(n, alpha, beta, x);
  if (typeof x === 'number') return jacobiPScalar(n, alpha, beta, x);
  if (x instanceof Float64Array) {
    const out = new Float64Array(x.length);
    for (let i = 0; i < x.length; i++) out[i] = jacobiPScalar(n, alpha, beta, x[i]);
    return out;
  }
  if (Array.isArray(x)) {
    return x.map((v, i) => {
      if (typeof v !== 'number') {
        throw new TypeError(
          `jacobiP: array elements must be numbers, got ${typeof v} at index ${i}`
        );
      }
      return jacobiPScalar(n, alpha, beta, v);
    });
  }
  throw new TypeError(`jacobiP: expected number, array, Float64Array, or string for x`);
}

function gegenbauerCScalar(n: number, alpha: number, x: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error('gegenbauerC: n must be a nonnegative integer');
  }
  if (n === 0) return 1;

  let cPrev = 1; // C_0
  let cCurr = 2 * alpha * x; // C_1
  if (n === 1) return cCurr;
  assertLoopOrder('gegenbauerC', 'n', n, MAX_GEGENBAUER_ORDER);

  for (let k = 2; k <= n; k++) {
    const cNext = (2 * x * (k + alpha - 1) * cCurr - (k + 2 * alpha - 2) * cPrev) / k;
    if (Number.isNaN(cNext)) return NaN;
    cPrev = cCurr;
    cCurr = cNext;
  }
  return cCurr;
}

/**
 * Gegenbauer (ultraspherical) polynomial C_n^(alpha)(x), evaluated via the
 * standard three-term recurrence (DLMF 18.9.1), or returned as an exact
 * symbolic polynomial string when `x` is a variable string.
 *
 * @param n - Degree (nonnegative integer)
 * @param alpha - Parameter alpha (> -1/2, alpha != 0)
 * @param x - Evaluation point, numeric array, Float64Array, or symbolic variable string
 * @returns C_n^(alpha)(x)
 *
 * @example
 * gegenbauerC(2, 1, 1)   // 3 (C_2^(1)(x) = 4x^2 - 1)
 * gegenbauerC(2, 1, 'x') // '4*x^2 - 1'
 */
export function gegenbauerC(n: number, alpha: number, x: number): number;
export function gegenbauerC(n: number, alpha: number, x: Float64Array): Float64Array;
export function gegenbauerC(n: number, alpha: number, x: readonly number[]): number[];
export function gegenbauerC(n: number, alpha: number, x: string): string;
export function gegenbauerC(
  n: number,
  alpha: number,
  x: number | Float64Array | readonly number[] | string
): number | Float64Array | number[] | string {
  if (typeof x === 'string') return gegenbauerCSymbolic(n, alpha, x);
  if (typeof x === 'number') return gegenbauerCScalar(n, alpha, x);
  if (x instanceof Float64Array) {
    const out = new Float64Array(x.length);
    for (let i = 0; i < x.length; i++) out[i] = gegenbauerCScalar(n, alpha, x[i]);
    return out;
  }
  if (Array.isArray(x)) {
    return x.map((v, i) => {
      if (typeof v !== 'number') {
        throw new TypeError(
          `gegenbauerC: array elements must be numbers, got ${typeof v} at index ${i}`
        );
      }
      return gegenbauerCScalar(n, alpha, v);
    });
  }
  throw new TypeError(`gegenbauerC: expected number, array, Float64Array, or string for x`);
}
