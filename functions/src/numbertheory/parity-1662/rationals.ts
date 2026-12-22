/**
 * Continued fraction reconstruction and tolerance-controlled rational approximations
 * (`FromContinuedFraction`, `Rationalize`, MATLAB `rat` and `rats`).
 *
 * @packageDocumentation
 */

import { Fraction, isFraction } from '@danielsimonjr/mathts-core';
import { gcdBigInt } from '@danielsimonjr/mathts-core/internal';

/** Input term of a finite or periodic continued fraction. */
export type ContinuedFractionTerm = number | bigint;

/**
 * Periodic continued fraction specification: optional pre-periodic integer terms followed
 * by a trailing non-empty array of positive integer repeating terms, matching Wolfram
 * Language `FromContinuedFraction[{a0, a1, ..., {b1, ..., bk}}]`.
 */
export type PeriodicContinuedFraction = readonly [
  ...ContinuedFractionTerm[],
  readonly ContinuedFractionTerm[],
];

/** Result of MATLAB-style rounding continued fraction approximation {@link rat}. */
export interface RatResult {
  /** Approximating numerator (signed). */
  readonly n: number;
  /** Approximating denominator (non-negative; `0` for `±Infinity` and `NaN`). */
  readonly d: number;
  /** Signed partial quotients from the rounding continued fraction expansion. */
  readonly terms: number[];
  /** Human-readable continued fraction string (e.g. `'3 + 1/(7 + 1/(16))'`). */
  readonly expression: string;
}

/** Exact IEEE-754 binary64 decomposition of a finite number `x` into `num / den`. */
function floatToExactBigIntRatio(x: number): [bigint, bigint] {
  if (x === 0) return [0n, 1n];
  const buf = new ArrayBuffer(8);
  const view = new DataView(buf);
  view.setFloat64(0, x, false);
  const bits = view.getBigUint64(0, false);
  const sign = bits >> 63n === 1n ? -1n : 1n;
  const rawExp = Number((bits >> 52n) & 0x7ffn);
  const frac = bits & 0xfffffffffffffn;
  let mantissa: bigint;
  let exp: number;
  if (rawExp === 0) {
    // Subnormal: value = (-1)^s * frac * 2^(-1074)
    mantissa = frac;
    exp = -1074;
  } else {
    // Normal: value = (-1)^s * (2^52 + frac) * 2^(rawExp - 1075)
    mantissa = (1n << 52n) | frac;
    exp = rawExp - 1075;
  }
  // Strip trailing factors of 2 from mantissa.
  while ((mantissa & 1n) === 0n && exp < 0) {
    mantissa >>= 1n;
    exp++;
  }
  if (exp >= 0) {
    return [sign * (mantissa << BigInt(exp)), 1n];
  }
  return [sign * mantissa, 1n << BigInt(-exp)];
}

/**
 * Find the unique rational `p/q` in the closed interval `[p1/q1, p2/q2]` (`0 <= p1/q1 <= p2/q2`)
 * with the smallest positive denominator `q` (and smallest numerator `p` on ties).
 */
function simplestInNonNegativeInterval(
  p1: bigint,
  q1: bigint,
  p2: bigint,
  q2: bigint
): [bigint, bigint] {
  // Smallest integer >= p1/q1 is ceil(p1/q1) = (p1 + q1 - 1) / q1.
  const k = (p1 + q1 - 1n) / q1;
  if (k * q2 <= p2) {
    return [k, 1n];
  }
  const a = p1 / q1;
  const [num, den] = simplestInNonNegativeInterval(q2, p2 - a * q2, q1, p1 - a * q1);
  return [a * num + den, num];
}

function toBigIntTerm(v: unknown, fnName: string): bigint {
  if (typeof v === 'bigint') return v;
  if (typeof v === 'number') {
    if (!Number.isSafeInteger(v)) {
      throw new RangeError(`${fnName}: continued fraction terms must be safe integers`);
    }
    return BigInt(v);
  }
  throw new TypeError(`${fnName}: continued fraction terms must be integers`);
}

/**
 * Reconstruct a number from its finite or periodic simple continued fraction expansion.
 *
 * - For a finite list `[a0, a1, ..., an]` of integers, returns the exact {@link Fraction}
 *   `a0 + 1/(a1 + 1/(... + 1/an))` using arbitrary-precision `BigInt` arithmetic.
 * - For a periodic specification `[a0, ..., [b1, ..., bk]]` (Wolfram Language convention),
 *   solves the exact quadratic fixed-point equation of the repeating tail and returns the
 *   resulting real `number`.
 *
 * Matches Wolfram Language `FromContinuedFraction[list]`.
 *
 * @param terms - Finite integer list or periodic continued fraction with a trailing period array
 * @returns Exact `Fraction` for finite expansions, or `number` for periodic expansions
 * @throws TypeError if `terms` is not an array or contains non-integer terms
 * @throws RangeError if `terms` or its periodic block is empty, or a periodic term is not positive
 *
 * @example
 * ```ts
 * fromContinuedFraction([0, 1, 3]);         // Fraction(3, 4)
 * fromContinuedFraction([3, 7, 15, 1]);     // Fraction(355, 113)
 * fromContinuedFraction([1, [2]]);          // 1.4142135623730951 (sqrt(2))
 * fromContinuedFraction([[1]]);             // 1.618033988749895  (golden ratio)
 * ```
 */
export function fromContinuedFraction(terms: readonly ContinuedFractionTerm[]): Fraction;
export function fromContinuedFraction(terms: PeriodicContinuedFraction): number;
export function fromContinuedFraction(
  terms: readonly ContinuedFractionTerm[] | PeriodicContinuedFraction
): Fraction | number {
  if (!Array.isArray(terms)) {
    throw new TypeError('fromContinuedFraction: terms must be an array');
  }
  if (terms.length === 0) {
    throw new RangeError('fromContinuedFraction: terms must be non-empty');
  }

  const last = terms[terms.length - 1];
  if (Array.isArray(last)) {
    // Periodic continued fraction: [prefix..., [period...]]
    if (last.length === 0) {
      throw new RangeError('fromContinuedFraction: periodic block must be non-empty');
    }
    const period: bigint[] = last.map((v) => {
      const b = toBigIntTerm(v, 'fromContinuedFraction');
      if (b < 1n) {
        throw new RangeError('fromContinuedFraction: periodic terms must be positive integers');
      }
      return b;
    });
    // Compose Mobius matrices [[b_i, 1], [1, 0]] across the repeating block:
    // y = (A*y + B) / (C*y + D) => C*y^2 + (D - A)*y - B = 0, positive root.
    let A = 1n;
    let B = 0n;
    let C = 0n;
    let D = 1n;
    for (const b of period) {
      const nA = A * b + B;
      const nB = A;
      const nC = C * b + D;
      const nD = C;
      A = nA;
      B = nB;
      C = nC;
      D = nD;
    }
    const diff = Number(A - D);
    const disc = Number((A - D) * (A - D) + 4n * B * C);
    let val = (diff + Math.sqrt(disc)) / (2 * Number(C));

    for (let i = terms.length - 2; i >= 0; i--) {
      const a = Number(toBigIntTerm(terms[i], 'fromContinuedFraction'));
      val = a + 1 / val;
    }
    return val;
  }

  // Finite simple continued fraction: fold right-to-left using exact BigInt.
  let num = toBigIntTerm(terms[terms.length - 1], 'fromContinuedFraction');
  let den = 1n;
  for (let i = terms.length - 2; i >= 0; i--) {
    const a = toBigIntTerm(terms[i], 'fromContinuedFraction');
    if (num === 0n) {
      throw new RangeError('fromContinuedFraction: division by zero in continued fraction');
    }
    const nextNum = a * num + den;
    den = num;
    num = nextNum;
  }
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  const g = gcdBigInt(num < 0n ? -num : num, den);
  return new Fraction(num / g, den / g);
}

/**
 * Find the simplest rational approximation `p/q` within tolerance `dx` of `x`.
 *
 * Implements Wolfram Language `Rationalize[x, dx]`:
 * - When `dx > 0` (default `1e-4`), returns the unique {@link Fraction} `p/q` with
 *   smallest positive denominator `q` satisfying `|p/q - x| <= dx` (computed exactly
 *   via Stern-Brocot interval narrowing in `BigInt` arithmetic).
 * - When `dx === 0`, returns the exact rational value of `x` (exact IEEE-754 binary64
 *   dyadic rational `m * 2^e` for `number`, unchanged for `Fraction` or `bigint`).
 *
 * Distinct from the mathjs expression transformation `rationalize`.
 *
 * @param x - Real number, `bigint`, or {@link Fraction} to approximate
 * @param dx - Non-negative absolute tolerance (default `1e-4`; pass `0` for exact conversion)
 * @returns Simplest {@link Fraction} within `dx` of `x`
 * @throws TypeError if `x` is not a `number`, `bigint`, or `Fraction`, or `dx` is not a `number`
 * @throws RangeError if `x` is non-finite or `dx` is negative or non-finite
 *
 * @example
 * ```ts
 * rationalApproximation(Math.PI, 0.01);  // Fraction(22, 7)
 * rationalApproximation(Math.PI, 0.001); // Fraction(201, 64)
 * rationalApproximation(Math.PI, 1e-6);  // Fraction(355, 113)
 * rationalApproximation(0.5, 0);         // Fraction(1, 2)
 * ```
 */
export function rationalApproximation(x: number | bigint | Fraction, dx = 1e-4): Fraction {
  if (typeof dx !== 'number') {
    throw new TypeError('rationalApproximation: tolerance dx must be a number');
  }
  if (!Number.isFinite(dx) || dx < 0) {
    throw new RangeError(
      'rationalApproximation: tolerance dx must be a non-negative finite number'
    );
  }

  let xn: bigint;
  let xd: bigint;
  if (typeof x === 'bigint') {
    xn = x;
    xd = 1n;
  } else if (isFraction(x)) {
    xn = x.numerator;
    xd = x.denominator;
  } else if (typeof x === 'number') {
    if (!Number.isFinite(x)) {
      throw new RangeError('rationalApproximation: x must be a finite number');
    }
    [xn, xd] = floatToExactBigIntRatio(x);
  } else {
    throw new TypeError('rationalApproximation: x must be a number, bigint, or Fraction');
  }

  if (dx === 0) {
    return new Fraction(xn, xd);
  }

  const [tn, td] = floatToExactBigIntRatio(dx);
  // Exact interval [lo, hi] = [xn/xd - tn/td, xn/xd + tn/td] over common denominator xd*td.
  const denom = xd * td;
  const loNum = xn * td - tn * xd;
  const hiNum = xn * td + tn * xd;

  // If 0 is inside [lo, hi], pick the closest integer to x inside [lo, hi] (0 if |x| <= 0.5, etc.).
  const ceilLo = loNum >= 0n ? (loNum + denom - 1n) / denom : -(-loNum / denom);
  const floorHi = hiNum >= 0n ? hiNum / denom : -((-hiNum + denom - 1n) / denom);
  if (ceilLo <= floorHi) {
    // At least one integer lies in [lo, hi]; choose the one closest to x (ties toward 0).
    // Round x = xn / xd to nearest integer.
    const absXn = xn < 0n ? -xn : xn;
    const q = absXn / xd;
    const rem2 = 2n * (absXn % xd);
    const nearestAbs = rem2 > xd ? q + 1n : q;
    let best = xn < 0n ? -nearestAbs : nearestAbs;
    if (best < ceilLo) best = ceilLo;
    if (best > floorHi) best = floorHi;
    return new Fraction(best, 1n);
  }

  if (hiNum < 0n) {
    // Both bounds strictly negative: reflect into positive interval.
    const [p, q] = simplestInNonNegativeInterval(-hiNum, denom, -loNum, denom);
    return new Fraction(-p, q);
  }

  const [p, q] = simplestInNonNegativeInterval(loNum, denom, hiNum, denom);
  return new Fraction(p, q);
}

/** Format MATLAB rounding continued fraction terms into `'a0 + 1/(a1 + 1/(a2))'`. */
function formatRatTerms(terms: readonly number[]): string {
  if (terms.length === 0) return '0';
  let expr = String(terms[0]);
  for (let i = 1; i < terms.length; i++) {
    expr += ` + 1/(${terms[i]}`;
  }
  if (terms.length > 1) {
    expr += ')'.repeat(terms.length - 1);
  }
  return expr;
}

/**
 * Rational fraction approximation using MATLAB's rounding continued fraction algorithm.
 *
 * Computes integer pair `(n, d)` with `|n/d - x| <= tol` (default `1e-6 * |x|`, or `1e-6`
 * for `x === 0`), together with the signed partial quotients and MATLAB continued-fraction
 * string expression.
 *
 * Matches MATLAB `[N, D] = rat(x, tol)` and `S = rat(x, tol)`.
 *
 * @param x - Real number to approximate
 * @param tol - Non-negative absolute tolerance (default `1e-6 * max(|x|, 1)` when `x === 0 ? 1e-6 : 1e-6 * |x|`)
 * @returns Object `{ n, d, terms, expression }`
 * @throws TypeError if `x` or `tol` is not a `number`
 * @throws RangeError if `tol` is negative or `NaN`
 *
 * @example
 * ```ts
 * rat(Math.PI, 1e-6);
 * // { n: 355, d: 113, terms: [3, 7, 16], expression: '3 + 1/(7 + 1/(16))' }
 * ```
 */
export function rat(x: number, tol?: number): RatResult {
  if (typeof x !== 'number') {
    throw new TypeError('rat: x must be a number');
  }
  if (tol !== undefined) {
    if (typeof tol !== 'number') {
      throw new TypeError('rat: tol must be a number');
    }
    if (Number.isNaN(tol) || tol < 0) {
      throw new RangeError('rat: tol must be a non-negative number');
    }
  }
  if (Number.isNaN(x)) {
    return { n: 0, d: 0, terms: [NaN], expression: '0/0' };
  }
  if (!Number.isFinite(x)) {
    const s = x > 0 ? 1 : -1;
    return { n: s, d: 0, terms: [x], expression: s > 0 ? '1/0' : '-1/0' };
  }

  const effectiveTol = tol ?? (x === 0 ? 1e-6 : 1e-6 * Math.abs(x));
  if (x === 0) {
    return { n: 0, d: 1, terms: [0], expression: '0' };
  }

  const terms: number[] = [];
  // Convergent matrix C = [[c00, c01], [c10, c11]], initialized to I.
  let c00 = 1;
  let c01 = 0;
  let c10 = 0;
  let c11 = 1;
  let r = x;
  const maxSteps = 64;

  for (let step = 0; step < maxSteps; step++) {
    const d = Math.round(r);
    terms.push(d);
    const nextN = c00 * d + c01;
    const nextD = c10 * d + c11;
    c01 = c00;
    c00 = nextN;
    c11 = c10;
    c10 = nextD;

    const rem = r - d;
    if (rem === 0 || Math.abs(c00 / c10 - x) <= effectiveTol) {
      break;
    }
    r = 1 / rem;
    if (!Number.isFinite(r)) break;
  }

  // Normalize sign onto numerator with positive denominator.
  let n = c00;
  let d = c10;
  if (d < 0) {
    n = -n;
    d = -d;
  }
  if (Object.is(n, -0)) n = 0;

  return {
    n,
    d,
    terms,
    expression: formatRatTerms(terms),
  };
}

/** Format a single scalar for MATLAB `rats(x, strlen)`. */
function formatSingleRats(x: number, strlen: number): string {
  if (Number.isNaN(x)) {
    return '0/0'.padStart(strlen, ' ');
  }
  if (!Number.isFinite(x)) {
    return (x > 0 ? '1/0' : '-1/0').padStart(strlen, ' ');
  }
  if (x === 0) {
    return '0'.padStart(strlen, ' ');
  }
  // Choose tolerance matching MATLAB rats: precision scales with field width strlen.
  const absX = Math.abs(x);
  const tol = Math.min(
    Math.pow(10, -Math.floor((strlen - 1) / 2)) * Math.max(1, absX),
    1e-6 * absX
  );
  let best = rat(x, tol);
  let text = best.d === 1 ? String(best.n) : `${best.n}/${best.d}`;
  // If the approximation overflows strlen, relax tolerance step-by-step until it fits.
  if (text.length > strlen) {
    let relaxedTol = tol * 10;
    while (text.length > strlen && relaxedTol <= Math.max(1, absX)) {
      best = rat(x, relaxedTol);
      text = best.d === 1 ? String(best.n) : `${best.n}/${best.d}`;
      relaxedTol *= 10;
    }
  }
  if (text.length > strlen) {
    const pad = Math.floor((strlen - 1) / 2);
    return '*'.padStart(pad + 1, ' ').padEnd(strlen, ' ');
  }
  return text.padStart(strlen, ' ');
}

/**
 * Format a number, vector, or 2D matrix as rational fractions padded to fixed width.
 *
 * Matches MATLAB `rats(X, strlen)` (default `strlen = 13`): each element is approximated
 * via {@link rat} and formatted as `'n/d'` (or `'n'` for integers, `'1/0'`/`'-1/0'` for
 * infinities, `'0/0'` for `NaN`, and `'*'` when the representation cannot fit in `strlen`
 * characters).
 *
 * @param x - Number, 1D number array, or 2D number matrix
 * @param strlen - Character width per formatted entry (integer >= 3, default `13`)
 * @returns Formatted fixed-width string (rows separated by `\n` for 2D inputs)
 * @throws TypeError if `x` is not a number, number array, or 2D number array
 * @throws RangeError if `strlen` is not an integer >= 3
 *
 * @example
 * ```ts
 * rats(Math.PI).trim();    // '355/113'
 * rats(0.5, 6);            // '   1/2'
 * rats([1 / 3, 2 / 5], 6); // '   1/3   2/5'
 * ```
 */
export function rats(
  x: number | readonly number[] | readonly (readonly number[])[],
  strlen = 13
): string {
  if (typeof strlen !== 'number' || !Number.isInteger(strlen) || strlen < 3) {
    throw new RangeError('rats: strlen must be an integer >= 3');
  }
  if (typeof x === 'number') {
    return formatSingleRats(x, strlen);
  }
  if (!Array.isArray(x)) {
    throw new TypeError('rats: x must be a number, 1D number array, or 2D number array');
  }
  if (x.length === 0) return '';
  if (Array.isArray(x[0])) {
    const rows: string[] = [];
    for (const row of x) {
      if (!Array.isArray(row)) {
        throw new TypeError('rats: 2D input must contain arrays of numbers');
      }
      rows.push(
        row
          .map((v) => {
            if (typeof v !== 'number') throw new TypeError('rats: matrix entries must be numbers');
            return formatSingleRats(v, strlen);
          })
          .join('')
      );
    }
    return rows.join('\n');
  }
  const parts: string[] = [];
  for (const v of x) {
    if (typeof v !== 'number') {
      throw new TypeError('rats: array entries must be numbers');
    }
    parts.push(formatSingleRats(v, strlen));
  }
  return parts.join('');
}
