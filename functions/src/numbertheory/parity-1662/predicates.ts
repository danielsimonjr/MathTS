/**
 * Number-theoretic predicates, modular remainders, extended GCD, prime listing,
 * power factorization, primitive root test, divisor sums, seeded random primes,
 * mathematical domains (`Rationals` / `isElementOf`), and root-of-unity testing.
 *
 * Covers Issue #1662 rows: `EvenQ`, `OddQ`, `CoprimeQ`, `CompositeQ`, `Divisible`,
 * `rem` (Mathcad/MATLAB truncated remainder), `gcdExtended` (MATLAB Bezout output),
 * `QuotientRemainder`, `primes`, `factorIntegerPower`, `isPrimitiveRoot`, `DivisorSum`,
 * `RandomPrime`, `Rationals`, `Element` (`isElementOf`), and `RootOfUnityQ`.
 *
 * @packageDocumentation
 */

import {
  createSeededRng,
  Fraction,
  isBigNumber,
  isComplex,
  isFraction,
  type SeededRng,
} from '@danielsimonjr/mathts-core';
import { gcdBigInt } from '@danielsimonjr/mathts-core/internal';
import {
  divisorsBigInt,
  eulerPhiBigInt,
  factorizeBigInt,
  isPrimeExact,
} from '../../combinatorics/integers.js';
import { assertAllocSize } from '../../shared/limits.js';
import { integerNthRoot } from '../arithmetic-functions.js';
import { modPowBigInt } from '../modular.js';
import {
  algMinimalPolynomial,
  isAlgebraicNumber,
  isAlgebraicRootOfUnity,
} from './algebraic-number.js';
import { rationalApproximation } from './rationals.js';

const MAX_SAFE_BIG = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE_BIG = BigInt(Number.MIN_SAFE_INTEGER);
/** Largest upper limit accepted by {@link primes} (sieve size guard). */
const PRIMES_LIST_MAX = 50_000_000;
/** Default seeded PRNG used by {@link randomPrime} when neither `rng` nor `seed` is passed. */
const defaultPrimeRng: SeededRng = createSeededRng(0x9e3779b9);

/** Supported Wolfram Language mathematical domain names for {@link isElementOf}. */
export type NumberDomainName =
  | 'Rationals'
  | 'Integers'
  | 'Reals'
  | 'Complexes'
  | 'Primes'
  | 'Algebraics'
  | 'Booleans'
  | 'PositiveIntegers'
  | 'NonNegativeIntegers'
  | 'NegativeIntegers'
  | 'NonPositiveIntegers'
  | 'PositiveRationals'
  | 'NonNegativeRationals'
  | 'NegativeRationals'
  | 'NonPositiveRationals'
  | 'PositiveReals'
  | 'NonNegativeReals'
  | 'NegativeReals'
  | 'NonPositiveReals';

/** Descriptor object for a mathematical domain (e.g. {@link Rationals}). */
export interface NumberDomainDescriptor {
  /** Structural type tag for runtime identification. */
  readonly type: 'NumberDomain';
  /** Canonical Wolfram Language domain name. */
  readonly name: NumberDomainName;
  /** Standard mathematical blackboard-bold symbol. */
  readonly symbol: string;
  /** Membership predicate for this domain. */
  contains(value: unknown): boolean;
}

/** Result of {@link gcdExtended}: greatest common divisor and Bezout coefficients. */
export interface GcdExtendedResult<T extends number | bigint = number> {
  /** Non-negative greatest common divisor `gcd(a, b)`. */
  readonly gcd: T;
  /** Bezout coefficient `u` such that `a * u + b * v === gcd`. */
  readonly u: T;
  /** Bezout coefficient `v` such that `a * u + b * v === gcd`. */
  readonly v: T;
}

/** Result of {@link factorIntegerPower}: `n = base ^ exp` with maximal `exp >= 1`. */
export interface IntegerPowerFactor<T extends number | bigint = number> {
  /** Base integer `b >= 1`. */
  readonly base: T;
  /** Maximal exponent `e >= 1` such that `base ** exp === n`. */
  readonly exp: number;
}

/** Options for {@link randomPrime}. */
export interface RandomPrimeOptions {
  /** Number of random primes to generate (when omitted, returns a single prime). */
  readonly count?: number;
  /** Seeded random number generator instance (`createSeededRng`). */
  readonly rng?: SeededRng;
  /** Seed value to construct a fresh `createSeededRng(seed)`. */
  readonly seed?: number | string;
}

/** Extract an exact `bigint` if `x` represents an exact integer, otherwise `null`. */
function extractExactInteger(x: unknown): bigint | null {
  if (typeof x === 'bigint') return x;
  if (typeof x === 'number') {
    if (!Number.isFinite(x) || !Number.isInteger(x)) return null;
    return BigInt(x);
  }
  if (isFraction(x)) {
    return x.denominator === 1n ? x.numerator : null;
  }
  if (isBigNumber(x)) {
    return x.isFinite() && x.isInteger() ? x.toBigInt() : null;
  }
  return null;
}

function assertSafeInteger(x: unknown, fnName: string, paramName: string): bigint {
  if (typeof x === 'bigint') return x;
  if (typeof x === 'number') {
    if (!Number.isSafeInteger(x)) {
      throw new RangeError(`${fnName}: ${paramName} must be a safe integer`);
    }
    return BigInt(x);
  }
  throw new TypeError(`${fnName}: ${paramName} must be an integer number or bigint`);
}

function bigToSafeNumber(v: bigint, fnName: string): number {
  if (v < MIN_SAFE_BIG || v > MAX_SAFE_BIG) {
    throw new RangeError(`${fnName}: result exceeds safe integer range; pass bigint arguments`);
  }
  return Number(v);
}

// =============================================================================
// Predicates: EvenQ, OddQ, CoprimeQ, CompositeQ, Divisible
// =============================================================================

/**
 * Test whether `x` is an even integer.
 *
 * Matches Wolfram Language `EvenQ[x]`: returns `true` for even integers (`number`,
 * `bigint`, integer {@link Fraction}, or integer `BigNumber`), and `false` for odd
 * integers, non-integers, `NaN`, `±Infinity`, and non-numeric values. Never throws.
 *
 * @param x - Value to test
 * @returns `true` if `x` is an even integer, `false` otherwise
 *
 * @example
 * ```ts
 * evenQ(4);    // true
 * evenQ(-2n);  // true
 * evenQ(3);    // false
 * evenQ(2.5);  // false
 * ```
 */
export function evenQ(x: unknown): boolean {
  const n = extractExactInteger(x);
  return n !== null && (n & 1n) === 0n;
}

/**
 * Test whether `x` is an odd integer.
 *
 * Matches Wolfram Language `OddQ[x]`: returns `true` for odd integers (`number`,
 * `bigint`, integer {@link Fraction}, or integer `BigNumber`), and `false` for even
 * integers, non-integers, `NaN`, `±Infinity`, and non-numeric values. Never throws.
 *
 * @param x - Value to test
 * @returns `true` if `x` is an odd integer, `false` otherwise
 *
 * @example
 * ```ts
 * oddQ(3);    // true
 * oddQ(-7n);  // true
 * oddQ(4);    // false
 * oddQ(NaN);  // false
 * ```
 */
export function oddQ(x: unknown): boolean {
  const n = extractExactInteger(x);
  return n !== null && (n & 1n) !== 0n;
}

/**
 * Test whether all pairs of integers in the argument list are relatively prime (`gcd = 1`).
 *
 * Matches Wolfram Language `CoprimeQ[n1, n2, ...]`: note that for 3 or more arguments,
 * `coprimeQ` tests **pairwise** coprimality (so `coprimeQ(6, 10, 15)` is `false` because
 * `gcd(6, 10) = 2`, even though `gcd(6, 10, 15) = 1`).
 *
 * @param values - Two or more integer values (`number` or `bigint`)
 * @returns `true` if `gcd(|values[i]|, |values[j]|) === 1` for every pair `i < j`
 * @throws TypeError if any argument is not a `number` or `bigint`
 * @throws RangeError if fewer than 2 arguments are provided or a `number` is not a safe integer
 *
 * @example
 * ```ts
 * coprimeQ(7, 10);       // true
 * coprimeQ(7, 10, 11);   // true
 * coprimeQ(6, 10, 15);   // false (gcd(6, 10) = 2)
 * ```
 */
export function coprimeQ(...values: readonly (number | bigint)[]): boolean {
  if (values.length < 2) {
    throw new RangeError('coprimeQ requires at least two integer arguments');
  }
  const bigs: bigint[] = values.map((v, i) => {
    const b = assertSafeInteger(v, 'coprimeQ', `values[${i}]`);
    return b < 0n ? -b : b;
  });
  for (let i = 0; i < bigs.length; i++) {
    for (let j = i + 1; j < bigs.length; j++) {
      if (gcdBigInt(bigs[i], bigs[j]) !== 1n) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Test whether `x` is a positive composite integer (`n >= 4` and not prime).
 *
 * Matches Wolfram Language `CompositeQ[x]`: returns `false` for `0`, `1`, primes,
 * negative integers, non-integers, `NaN`, `±Infinity`, and non-numeric values.
 * Exact for arbitrary-precision `bigint` via trial division + Miller-Rabin.
 *
 * @param x - Value to test
 * @returns `true` if `x` is a composite positive integer, `false` otherwise
 *
 * @example
 * ```ts
 * compositeQ(4);    // true
 * compositeQ(1);    // false
 * compositeQ(7);    // false
 * compositeQ(-4);   // false
 * ```
 */
export function compositeQ(x: unknown): boolean {
  const n = extractExactInteger(x);
  if (n === null || n < 4n) return false;
  return !isPrimeExact(n);
}

/**
 * Test whether `n` is evenly divisible by `m` (i.e. `n / m` is an integer).
 *
 * Matches Wolfram Language `Divisible[n, m]`. Supports `number` safe integers, `bigint`,
 * and exact {@link Fraction} operands.
 *
 * @param n - Dividend
 * @param m - Non-zero divisor
 * @returns `true` if `m` divides `n`, `false` otherwise
 * @throws TypeError if `n` or `m` is not a `number`, `bigint`, or `Fraction`
 * @throws RangeError if `m === 0` or a `number` operand is non-finite / not an integer
 *
 * @example
 * ```ts
 * divisible(12, 4);                        // true
 * divisible(12, 5);                        // false
 * divisible(new Fraction(3, 2), new Fraction(1, 2)); // true
 * ```
 */
export function divisible(n: number | bigint | Fraction, m: number | bigint | Fraction): boolean {
  if (isFraction(n) || isFraction(m)) {
    const fn = isFraction(n)
      ? n
      : typeof n === 'bigint'
        ? new Fraction(n, 1n)
        : typeof n === 'number'
          ? (() => {
              if (!Number.isFinite(n)) throw new RangeError('divisible: n must be finite');
              return rationalApproximation(n, 0);
            })()
          : (() => {
              throw new TypeError('divisible: n must be a number, bigint, or Fraction');
            })();
    const fm = isFraction(m)
      ? m
      : typeof m === 'bigint'
        ? new Fraction(m, 1n)
        : typeof m === 'number'
          ? (() => {
              if (!Number.isFinite(m)) throw new RangeError('divisible: m must be finite');
              return rationalApproximation(m, 0);
            })()
          : (() => {
              throw new TypeError('divisible: m must be a number, bigint, or Fraction');
            })();
    if (fm.numerator === 0n) {
      throw new RangeError('divisible: divisor m cannot be zero');
    }
    return fn.div(fm).denominator === 1n;
  }
  const bn = assertSafeInteger(n, 'divisible', 'n');
  const bm = assertSafeInteger(m, 'divisible', 'm');
  if (bm === 0n) {
    throw new RangeError('divisible: divisor m cannot be zero');
  }
  return bn % bm === 0n;
}

// =============================================================================
// Modular / Division Operations: rem, gcdExtended, quotientRemainder
// =============================================================================

/**
 * Truncated remainder after division (`x - trunc(x / y) * y`).
 *
 * Matches MATLAB `rem(x, y)` and Mathcad Prime `mod(x, y)`: the non-zero remainder
 * has the same sign as the dividend `x` (`rem(-5, 3) === -2`), in contrast to
 * floored `mod(-5, 3) === 1` (which keeps mathjs parity).
 *
 * For `number` inputs, follows IEEE-754 / MATLAB non-finite semantics:
 * - `rem(NaN, y)`, `rem(x, NaN)`, `rem(±Infinity, y)`, and `rem(x, 0)` return `NaN`.
 * - `rem(x, ±Infinity)` returns `x` for finite `x`.
 *
 * @param x - Dividend (`number`, `bigint`, or {@link Fraction})
 * @param y - Divisor (same type as `x`)
 * @returns Truncated remainder with the sign of `x`
 * @throws TypeError if operand types are unsupported or mismatched
 * @throws RangeError if `y === 0` for `bigint` or `Fraction`
 *
 * @example
 * ```ts
 * rem(-5, 3);  // -2
 * rem(5, -3);  //  2
 * rem(-5, -3); // -2
 * rem(5, 3);   //  2
 * ```
 */
export function rem(x: number, y: number): number;
export function rem(x: bigint, y: bigint): bigint;
export function rem(x: Fraction, y: Fraction): Fraction;
export function rem(
  x: number | bigint | Fraction,
  y: number | bigint | Fraction
): number | bigint | Fraction {
  if (typeof x === 'number' && typeof y === 'number') {
    if (Number.isNaN(x) || Number.isNaN(y) || !Number.isFinite(x) || y === 0) {
      return NaN;
    }
    if (!Number.isFinite(y)) {
      return x;
    }
    const r = x % y;
    return Object.is(r, -0) ? 0 : r;
  }
  if (typeof x === 'bigint' && typeof y === 'bigint') {
    if (y === 0n) {
      throw new RangeError('rem: divisor y cannot be zero');
    }
    return x % y;
  }
  if (isFraction(x) && isFraction(y)) {
    if (y.numerator === 0n) {
      throw new RangeError('rem: divisor y cannot be zero');
    }
    // Truncated quotient q = trunc((x.num * y.den) / (x.den * y.num)).
    const q = (x.numerator * y.denominator) / (x.denominator * y.numerator);
    return x.sub(y.mul(new Fraction(q, 1n)));
  }
  throw new TypeError(
    'rem: expected matching (number, number), (bigint, bigint), or (Fraction, Fraction) arguments'
  );
}

/**
 * Extended Euclidean algorithm returning `{ gcd, u, v }` with `gcd >= 0` and
 * `a * u + b * v === gcd`.
 *
 * Closes the MATLAB `[G, U, V] = gcd(A, B)` multi-output parity gap without altering
 * the scalar return value of `gcd(a, b)` (required for mathjs compat).
 *
 * @param a - First integer (`number` or `bigint`)
 * @param b - Second integer (same type as `a`)
 * @returns Object `{ gcd, u, v }` satisfying `a * u + b * v === gcd >= 0`
 * @throws TypeError if arguments are not matching integer numbers or bigints
 * @throws RangeError if a `number` argument is not a safe integer
 *
 * @example
 * ```ts
 * gcdExtended(12, 18);  // { gcd: 6, u: -1, v: 1 }
 * gcdExtended(240, 46); // { gcd: 2, u: -9, v: 47 }
 * gcdExtended(0, 0);    // { gcd: 0, u: 0, v: 0 }
 * ```
 */
export function gcdExtended(a: number, b: number): GcdExtendedResult<number>;
export function gcdExtended(a: bigint, b: bigint): GcdExtendedResult<bigint>;
export function gcdExtended(
  a: number | bigint,
  b: number | bigint
): GcdExtendedResult<number> | GcdExtendedResult<bigint> {
  const isBig = typeof a === 'bigint' && typeof b === 'bigint';
  if (!isBig && !(typeof a === 'number' && typeof b === 'number')) {
    throw new TypeError('gcdExtended: expected two numbers or two bigints');
  }
  const ba = assertSafeInteger(a, 'gcdExtended', 'a');
  const bb = assertSafeInteger(b, 'gcdExtended', 'b');

  if (ba === 0n && bb === 0n) {
    return isBig ? { gcd: 0n, u: 0n, v: 0n } : { gcd: 0, u: 0, v: 0 };
  }

  let oldR = ba < 0n ? -ba : ba;
  let r = bb < 0n ? -bb : bb;
  let oldS = 1n;
  let s = 0n;
  let oldT = 0n;
  let t = 1n;

  while (r !== 0n) {
    const q = oldR / r;
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
    [oldT, t] = [t, oldT - q * t];
  }

  const u = ba < 0n ? -oldS : oldS;
  const v = bb < 0n ? -oldT : oldT;
  if (isBig) {
    return { gcd: oldR, u, v };
  }
  return {
    gcd: bigToSafeNumber(oldR, 'gcdExtended'),
    u: bigToSafeNumber(u, 'gcdExtended'),
    v: bigToSafeNumber(v, 'gcdExtended'),
  };
}

/**
 * Floored integer quotient and remainder `[q, r]` satisfying `m === q * n + r` with
 * `q = floor(m / n)` and `r` having the sign of `n` (or `0`).
 *
 * Matches Wolfram Language `QuotientRemainder[m, n]` and Python `divmod(m, n)`.
 *
 * @param m - Dividend (`number` safe integer or `bigint`)
 * @param n - Non-zero divisor (same type as `m`)
 * @returns Tuple `[quotient, remainder]`
 * @throws TypeError if operand types are unsupported or mismatched
 * @throws RangeError if `n === 0` or a `number` operand is not a safe integer
 *
 * @example
 * ```ts
 * quotientRemainder(17, 5);   // [3, 2]
 * quotientRemainder(-17, 5);  // [-4, 3]
 * quotientRemainder(17, -5);  // [-4, -3]
 * quotientRemainder(-17, -5); // [3, -2]
 * ```
 */
export function quotientRemainder(m: number, n: number): [number, number];
export function quotientRemainder(m: bigint, n: bigint): [bigint, bigint];
export function quotientRemainder(
  m: number | bigint,
  n: number | bigint
): [number, number] | [bigint, bigint] {
  const isBig = typeof m === 'bigint' && typeof n === 'bigint';
  if (!isBig && !(typeof m === 'number' && typeof n === 'number')) {
    throw new TypeError('quotientRemainder: expected two numbers or two bigints');
  }
  const bm = assertSafeInteger(m, 'quotientRemainder', 'm');
  const bn = assertSafeInteger(n, 'quotientRemainder', 'n');
  if (bn === 0n) {
    throw new RangeError('quotientRemainder: divisor n cannot be zero');
  }
  let q = bm / bn;
  let r = bm % bn;
  // Adjust from truncated division toward 0 to floored division toward -Infinity.
  if (r !== 0n && r < 0n !== bn < 0n) {
    q -= 1n;
    r += bn;
  }
  if (isBig) {
    return [q, r];
  }
  return [bigToSafeNumber(q, 'quotientRemainder'), bigToSafeNumber(r, 'quotientRemainder')];
}

// =============================================================================
// Primes, Integer Power Factorization, Primitive Root Predicate, DivisorSum, RandomPrime
// =============================================================================

/**
 * List all prime numbers less than or equal to `n`, in ascending order.
 *
 * Matches MATLAB `primes(n)`. Uses an odd-only Sieve of Eratosthenes with an
 * allocation guard (`n <= 50,000,000`). Returns `[]` for `n < 2`.
 *
 * @param n - Upper bound (finite `number`)
 * @returns Ascending array of all primes `<= floor(n)`
 * @throws TypeError if `n` is not a `number`
 * @throws RangeError if `n` is non-finite or exceeds `50,000,000`
 *
 * @example
 * ```ts
 * primes(10); // [2, 3, 5, 7]
 * primes(2);  // [2]
 * primes(1);  // []
 * ```
 */
export function primes(n: number): number[] {
  if (typeof n !== 'number') {
    throw new TypeError('primes: n must be a number');
  }
  if (!Number.isFinite(n)) {
    throw new RangeError('primes: n must be a finite number');
  }
  const limit = Math.floor(n);
  if (limit < 2) return [];
  if (limit > PRIMES_LIST_MAX) {
    throw new RangeError(`primes: limit ${limit} exceeds maximum supported ${PRIMES_LIST_MAX}`);
  }
  // Odd-only sieve: index i represents odd integer 2*i + 1.
  const half = (limit - 1) >> 1;
  assertAllocSize('primes', [half + 1]);
  const composite = new Uint8Array(half + 1);
  const sqrtLimit = Math.floor(Math.sqrt(limit));
  for (let p = 3; p <= sqrtLimit; p += 2) {
    if (composite[p >> 1] === 0) {
      for (let m = p * p; m <= limit; m += 2 * p) {
        composite[m >> 1] = 1;
      }
    }
  }
  const result: number[] = [2];
  for (let i = 1; i <= half; i++) {
    if (composite[i] === 0) {
      result.push(2 * i + 1);
    }
  }
  return result;
}

/**
 * Express a positive integer `n` as `base ^ exp` with `exp >= 1` maximized.
 *
 * Matches MATLAB `[b, e] = factorIntegerPower(n)`: unlike `isPerfectPower` (which
 * returns `null` for non-powers), `factorIntegerPower` returns `{ base: n, exp: 1 }`
 * when `n` is not a perfect power (and `{ base: 1, exp: 1 }` for `n = 1`).
 *
 * @param n - Positive integer (`number` safe integer or `bigint`)
 * @returns `{ base, exp }` with `base ** exp === n` and maximal `exp >= 1`
 * @throws TypeError if `n` is not a `number` or `bigint`
 * @throws RangeError if `n < 1` or is not an integer
 *
 * @example
 * ```ts
 * factorIntegerPower(64);  // { base: 2, exp: 6 }
 * factorIntegerPower(63);  // { base: 63, exp: 1 }
 * factorIntegerPower(1);   // { base: 1, exp: 1 }
 * ```
 */
export function factorIntegerPower(n: number): IntegerPowerFactor<number>;
export function factorIntegerPower(n: bigint): IntegerPowerFactor<bigint>;
export function factorIntegerPower(
  n: number | bigint
): IntegerPowerFactor<number> | IntegerPowerFactor<bigint> {
  const big = assertSafeInteger(n, 'factorIntegerPower', 'n');
  if (big < 1n) {
    throw new RangeError('factorIntegerPower: n must be a positive integer');
  }
  if (big === 1n) {
    return typeof n === 'bigint' ? { base: 1n, exp: 1 } : { base: 1, exp: 1 };
  }
  const maxExp = big.toString(2).length;
  for (let k = maxExp; k >= 2; k--) {
    const r = integerNthRoot(big, k);
    if (r > 1n && r ** BigInt(k) === big) {
      return typeof n === 'bigint' ? { base: r, exp: k } : { base: Number(r), exp: k };
    }
  }
  return typeof n === 'bigint' ? { base: big, exp: 1 } : { base: Number(big), exp: 1 };
}

/**
 * Test whether `a` is a primitive root modulo `n`.
 *
 * Matches MATLAB `isPrimitiveRoot(a, n)` and SymPy `is_primitive_root(a, n)`:
 * returns `true` iff `gcd(a, n) === 1` and the multiplicative order of `a` modulo `n`
 * equals `eulerPhi(n)` (which requires `n` to be of the form `2`, `4`, `p^k`, or `2*p^k`
 * for an odd prime `p`). Supports both `number` and arbitrary-precision `bigint`.
 *
 * @param a - Candidate root integer (`number` or `bigint`)
 * @param n - Integer modulus `>= 2` (`number` or `bigint`)
 * @returns `true` if `a` is a primitive root modulo `n`, `false` otherwise
 * @throws TypeError if `a` or `n` is not a `number` or `bigint`
 * @throws RangeError if `n < 2` or a `number` argument is not a safe integer
 *
 * @example
 * ```ts
 * isPrimitiveRoot(3, 7);   // true
 * isPrimitiveRoot(2, 7);   // false (order is 3, phi(7) is 6)
 * isPrimitiveRoot(3, 8);   // false (8 has no primitive roots)
 * isPrimitiveRoot(-1, 4);  // true
 * ```
 */
export function isPrimitiveRoot(a: number | bigint, n: number | bigint): boolean {
  const ba = assertSafeInteger(a, 'isPrimitiveRoot', 'a');
  const bn = assertSafeInteger(n, 'isPrimitiveRoot', 'n');
  if (bn < 2n) {
    throw new RangeError('isPrimitiveRoot: modulus n must be an integer >= 2');
  }
  const aMod = ((ba % bn) + bn) % bn;
  if (gcdBigInt(aMod, bn) !== 1n) return false;
  if (bn === 2n) return aMod === 1n;
  if (bn === 4n) return aMod === 3n;

  // Primitive roots exist only when n = p^k or 2 * p^k for an odd prime p.
  const oddPart = bn % 2n === 0n ? bn / 2n : bn;
  if (oddPart % 2n === 0n) return false;
  const factors = factorizeBigInt('isPrimitiveRoot', oddPart);
  if (factors.length !== 1) return false;

  const phi = eulerPhiBigInt(bn);
  const phiFactors = factorizeBigInt('isPrimitiveRoot', phi);
  for (const [q] of phiFactors) {
    if (modPowBigInt(aMod, phi / q, bn) === 1n) {
      return false;
    }
  }
  return true;
}

/**
 * Sum a function over the positive divisors of `n`, optionally filtered by a predicate.
 *
 * Matches Wolfram Language `DivisorSum[n, form]` and `DivisorSum[n, form, cond]`.
 * When `form` is omitted, sums the divisors themselves (`divisorSigma(n, 1)`).
 *
 * @param n - Positive integer (`number` or `bigint`)
 * @param form - Optional mapping applied to each divisor (default: identity)
 * @param condition - Optional predicate filtering which divisors are included
 * @returns Sum of `form(d)` over all matching positive divisors `d | n`
 * @throws TypeError if `n` is not a `number` or `bigint`, or callbacks are not functions
 * @throws RangeError if `n < 1` or is not an integer
 *
 * @example
 * ```ts
 * divisorSum(12);                             // 28 (1+2+3+4+6+12)
 * divisorSum(12, (d) => d * d);               // 210
 * divisorSum(12, (d) => d, (d) => d % 2 === 1); // 4 (1+3)
 * ```
 */
export function divisorSum(
  n: number,
  form?: (d: number) => number,
  condition?: (d: number) => boolean
): number;
export function divisorSum(
  n: bigint,
  form?: (d: bigint) => bigint,
  condition?: (d: bigint) => boolean
): bigint;
export function divisorSum(
  n: number | bigint,
  form?: ((d: number) => number) | ((d: bigint) => bigint),
  condition?: ((d: number) => boolean) | ((d: bigint) => boolean)
): number | bigint {
  if (form !== undefined && typeof form !== 'function') {
    throw new TypeError('divisorSum: form must be a function');
  }
  if (condition !== undefined && typeof condition !== 'function') {
    throw new TypeError('divisorSum: condition must be a function');
  }
  const big = assertSafeInteger(n, 'divisorSum', 'n');
  if (big < 1n) {
    throw new RangeError('divisorSum: n must be a positive integer');
  }
  const divs = divisorsBigInt(big);

  if (typeof n === 'bigint') {
    const fn = form as ((d: bigint) => bigint) | undefined;
    const cond = condition as ((d: bigint) => boolean) | undefined;
    let total = 0n;
    for (const d of divs) {
      if (cond !== undefined && !cond(d)) continue;
      total += fn !== undefined ? fn(d) : d;
    }
    return total;
  }

  const fn = form as ((d: number) => number) | undefined;
  const cond = condition as ((d: number) => boolean) | undefined;
  let total = 0;
  for (const dBig of divs) {
    const d = Number(dBig);
    if (cond !== undefined && !cond(d)) continue;
    total += fn !== undefined ? fn(d) : d;
  }
  return total;
}

/** Generate a uniform `bigint` in `[0, span)` using a `SeededRng`. */
function randomBigIntBelow(span: bigint, rng: SeededRng): bigint {
  if (span <= 1n) return 0n;
  const bits = span.toString(2).length;
  const words = Math.ceil(bits / 32);
  const topBits = bits - (words - 1) * 32;
  const topMask = topBits === 32 ? 0xffffffffn : (1n << BigInt(topBits)) - 1n;
  for (;;) {
    let val = 0n;
    for (let i = 0; i < words; i++) {
      const w = BigInt(Math.floor(rng.next() * 4294967296));
      val = (val << 32n) | (i === 0 ? w & topMask : w);
    }
    if (val < span) return val;
  }
}

/** Check if any prime exists in `[lo, hi]` (for large intervals where sieve is impractical). */
function hasPrimeInRangeBigInt(lo: bigint, hi: bigint): boolean {
  let c = lo < 2n ? 2n : lo;
  if (c > hi) return false;
  if (c === 2n) return true;
  if (c % 2n === 0n) c += 1n;
  // Limit linear scan for empty-interval detection to a generous prime gap bound.
  const maxScan = 50000;
  for (let steps = 0; c <= hi && steps < maxScan; c += 2n, steps++) {
    if (isPrimeExact(c)) return true;
  }
  return false;
}

/**
 * Generate one or more uniformly distributed random primes in `[2, imax]` or `[imin, imax]`.
 *
 * Matches Wolfram Language `RandomPrime[imax]`, `RandomPrime[{imin, imax}]`, and
 * `RandomPrime[range, n]`. Always uses a deterministic PRNG (`createSeededRng` from
 * `@danielsimonjr/mathts-core`), never `Math.random()`.
 *
 * @param range - Upper bound `imax` (interval `[2, imax]`) or inclusive `[imin, imax]` pair
 * @param options - Optional `{ count, rng, seed }` configuration
 * @returns A single prime (or array of `count` primes when `options.count` is specified)
 * @throws TypeError if `range` or `options` has an invalid type
 * @throws RangeError if the interval is invalid or contains no prime numbers
 *
 * @example
 * ```ts
 * randomPrime(100, { seed: 42 });                 // deterministic prime in [2, 100]
 * randomPrime([100, 200], { count: 5, seed: 7 }); // 5 primes in [100, 200]
 * ```
 */
export function randomPrime(
  range: number | readonly [number, number],
  options?: Omit<RandomPrimeOptions, 'count'>
): number;
export function randomPrime(
  range: number | readonly [number, number],
  options: RandomPrimeOptions & { readonly count: number }
): number[];
export function randomPrime(
  range: bigint | readonly [bigint, bigint],
  options?: Omit<RandomPrimeOptions, 'count'>
): bigint;
export function randomPrime(
  range: bigint | readonly [bigint, bigint],
  options: RandomPrimeOptions & { readonly count: number }
): bigint[];
export function randomPrime(
  range: number | bigint | readonly [number, number] | readonly [bigint, bigint],
  options?: RandomPrimeOptions
): number | bigint | number[] | bigint[] {
  let lo: bigint;
  let hi: bigint;
  let isBig: boolean;

  if (Array.isArray(range)) {
    if (range.length !== 2) {
      throw new RangeError('randomPrime: range tuple must have length 2');
    }
    const [a, b] = range;
    isBig = typeof a === 'bigint' || typeof b === 'bigint';
    lo = assertSafeInteger(a, 'randomPrime', 'range[0]');
    hi = assertSafeInteger(b, 'randomPrime', 'range[1]');
  } else if (typeof range === 'number' || typeof range === 'bigint') {
    isBig = typeof range === 'bigint';
    lo = 2n;
    hi = assertSafeInteger(range, 'randomPrime', 'range');
  } else {
    throw new TypeError('randomPrime: range must be an integer or [min, max] pair');
  }

  if (lo > hi || hi < 2n) {
    throw new RangeError('randomPrime: interval contains no primes');
  }
  const effectiveLo = lo < 2n ? 2n : lo;

  const count = options?.count;
  if (count !== undefined) {
    if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) {
      throw new RangeError('randomPrime: count must be a non-negative integer');
    }
    assertAllocSize('randomPrime', [count]);
  }
  const rng =
    options?.rng ?? (options?.seed !== undefined ? createSeededRng(options.seed) : defaultPrimeRng);

  const sampleCount = count ?? 1;
  const picks: bigint[] = [];

  // Small range: exact sieve guarantees O(1) per sample and exact empty-interval detection.
  if (hi <= 1_000_000n) {
    const all = primes(Number(hi));
    const loNum = Number(effectiveLo);
    // Binary search for first prime >= loNum.
    let left = 0;
    let right = all.length;
    while (left < right) {
      const mid = (left + right) >>> 1;
      if (all[mid] < loNum) left = mid + 1;
      else right = mid;
    }
    const poolLen = all.length - left;
    if (poolLen <= 0) {
      throw new RangeError(`randomPrime: no primes exist in [${lo}, ${hi}]`);
    }
    for (let i = 0; i < sampleCount; i++) {
      const idx = left + Math.floor(rng.next() * poolLen);
      picks.push(BigInt(all[idx]));
    }
  } else {
    // Large range: exact rejection sampling with isPrimeExact (uniform over all primes in [lo, hi]).
    const span = hi - effectiveLo + 1n;
    if (span <= 100_000n && !hasPrimeInRangeBigInt(effectiveLo, hi)) {
      throw new RangeError(`randomPrime: no primes exist in [${lo}, ${hi}]`);
    }
    const maxAttemptsPerPick = 200_000;
    for (let i = 0; i < sampleCount; i++) {
      let found: bigint | null = null;
      for (let attempt = 0; attempt < maxAttemptsPerPick; attempt++) {
        const candidate = effectiveLo + randomBigIntBelow(span, rng);
        if (isPrimeExact(candidate)) {
          found = candidate;
          break;
        }
      }
      if (found === null) {
        throw new RangeError(`randomPrime: no prime found in [${lo}, ${hi}]`);
      }
      picks.push(found);
    }
  }

  if (count === undefined) {
    return isBig ? picks[0] : Number(picks[0]);
  }
  return isBig ? picks : picks.map((p) => Number(p));
}

// =============================================================================
// Mathematical Domains: Rationals, isElementOf (Rows 78, 14)
// =============================================================================

/** Extract real sign (-1, 0, +1) if `x` is a finite real value, otherwise `null`. */
function realSign(x: unknown): -1 | 0 | 1 | null {
  if (typeof x === 'number') {
    if (!Number.isFinite(x)) return null;
    return x < 0 ? -1 : x > 0 ? 1 : 0;
  }
  if (typeof x === 'bigint') {
    return x < 0n ? -1 : x > 0n ? 1 : 0;
  }
  if (isFraction(x)) {
    return x.numerator < 0n ? -1 : x.numerator > 0n ? 1 : 0;
  }
  if (isBigNumber(x)) {
    if (!x.isFinite()) return null;
    return x.isNegative() ? -1 : x.isZero() ? 0 : 1;
  }
  if (isComplex(x)) {
    if (!Number.isFinite(x.re) || x.im !== 0) return null;
    return x.re < 0 ? -1 : x.re > 0 ? 1 : 0;
  }
  return null;
}

/** True when `x` is an exact rational number (integer, `Fraction`, or degree-1 `AlgebraicNumber`). */
function isExactRational(x: unknown): boolean {
  if (typeof x === 'bigint') return true;
  if (isFraction(x)) return true;
  if (typeof x === 'number') return Number.isFinite(x) && Number.isInteger(x);
  if (isBigNumber(x)) return x.isFinite() && x.isInteger();
  if (isComplex(x)) return Number.isFinite(x.re) && Number.isInteger(x.re) && x.im === 0;
  if (isAlgebraicNumber(x)) {
    return algMinimalPolynomial(x).length === 2;
  }
  return false;
}

/** Extract sign of an exact rational (including degree-1 `AlgebraicNumber`), or `null`. */
function rationalSign(x: unknown): -1 | 0 | 1 | null {
  if (!isExactRational(x)) return null;
  if (isAlgebraicNumber(x)) {
    const mu = algMinimalPolynomial(x);
    // mu(t) = t + c0 => value is -c0.
    const val = mu[0].neg();
    return val.numerator < 0n ? -1 : val.numerator > 0n ? 1 : 0;
  }
  return realSign(x);
}

/**
 * The mathematical domain of rational numbers `ℚ`.
 *
 * Matches Wolfram Language `Rationals`. Pass to {@link isElementOf} (`isElementOf(x, Rationals)`)
 * or invoke `Rationals.contains(x)` directly. Following Wolfram semantics, exact rationals
 * (`bigint`, {@link Fraction}, integer `number` / `BigNumber`, and degree-1 {@link AlgebraicNumber})
 * belong to `Rationals`, whereas inexact non-integer floats (such as `Math.PI`) do not.
 *
 * @example
 * ```ts
 * isElementOf(new Fraction(3, 4), Rationals); // true
 * isElementOf(5, Rationals);                  // true
 * isElementOf(Math.PI, Rationals);            // false
 * ```
 */
export const Rationals: NumberDomainDescriptor = Object.freeze({
  type: 'NumberDomain' as const,
  name: 'Rationals' as const,
  symbol: 'ℚ',
  contains: isExactRational,
});

const VALID_DOMAINS: ReadonlySet<string> = new Set<NumberDomainName>([
  'Rationals',
  'Integers',
  'Reals',
  'Complexes',
  'Primes',
  'Algebraics',
  'Booleans',
  'PositiveIntegers',
  'NonNegativeIntegers',
  'NegativeIntegers',
  'NonPositiveIntegers',
  'PositiveRationals',
  'NonNegativeRationals',
  'NegativeRationals',
  'NonPositiveRationals',
  'PositiveReals',
  'NonNegativeReals',
  'NegativeReals',
  'NonPositiveReals',
]);

/**
 * Test whether value `x` belongs to a mathematical domain.
 *
 * Implements Wolfram Language `Element[x, dom]` under the non-colliding native name
 * `isElementOf` (preserving the existing array-indexing export `element`).
 *
 * Supported domains include {@link Rationals} and the domain names `'Rationals'`,
 * `'Integers'`, `'Reals'`, `'Complexes'`, `'Primes'`, `'Algebraics'`, `'Booleans'`,
 * and their `Positive*` / `NonNegative*` / `Negative*` / `NonPositive*` subsets.
 *
 * @param x - Value to test for membership
 * @param domain - Domain descriptor (such as {@link Rationals}) or domain name string
 * @returns `true` if `x` is a member of `domain`, `false` otherwise
 * @throws TypeError if `domain` is not a recognized domain descriptor or domain name
 *
 * @example
 * ```ts
 * isElementOf(42, 'Integers');                // true
 * isElementOf(new Fraction(2, 3), Rationals); // true
 * isElementOf(7, 'Primes');                   // true
 * isElementOf(new Complex(1, 2), 'Complexes');// true
 * isElementOf(new Complex(1, 2), 'Reals');    // false
 * ```
 */
export function isElementOf(
  x: unknown,
  domain: NumberDomainDescriptor | NumberDomainName
): boolean {
  let name: NumberDomainName;
  if (typeof domain === 'string') {
    if (!VALID_DOMAINS.has(domain)) {
      throw new TypeError(`isElementOf: unknown domain "${domain}"`);
    }
    name = domain;
  } else if (
    typeof domain === 'object' &&
    domain !== null &&
    domain.type === 'NumberDomain' &&
    typeof domain.contains === 'function'
  ) {
    return domain.contains(x);
  } else {
    throw new TypeError(
      'isElementOf: domain must be a NumberDomainDescriptor or valid domain name'
    );
  }

  switch (name) {
    case 'Booleans':
      return typeof x === 'boolean';
    case 'Integers':
      return extractExactInteger(x) !== null;
    case 'PositiveIntegers': {
      const n = extractExactInteger(x);
      return n !== null && n > 0n;
    }
    case 'NonNegativeIntegers': {
      const n = extractExactInteger(x);
      return n !== null && n >= 0n;
    }
    case 'NegativeIntegers': {
      const n = extractExactInteger(x);
      return n !== null && n < 0n;
    }
    case 'NonPositiveIntegers': {
      const n = extractExactInteger(x);
      return n !== null && n <= 0n;
    }
    case 'Primes': {
      const n = extractExactInteger(x);
      return n !== null && isPrimeExact(n);
    }
    case 'Rationals':
      return isExactRational(x);
    case 'PositiveRationals':
      return rationalSign(x) === 1;
    case 'NonNegativeRationals': {
      const s = rationalSign(x);
      return s === 0 || s === 1;
    }
    case 'NegativeRationals':
      return rationalSign(x) === -1;
    case 'NonPositiveRationals': {
      const s = rationalSign(x);
      return s === 0 || s === -1;
    }
    case 'Algebraics':
      return isAlgebraicNumber(x) || isExactRational(x);
    case 'Reals':
      return realSign(x) !== null;
    case 'PositiveReals':
      return realSign(x) === 1;
    case 'NonNegativeReals': {
      const s = realSign(x);
      return s === 0 || s === 1;
    }
    case 'NegativeReals':
      return realSign(x) === -1;
    case 'NonPositiveReals': {
      const s = realSign(x);
      return s === 0 || s === -1;
    }
    case 'Complexes':
      if (realSign(x) !== null) return true;
      if (isComplex(x)) return Number.isFinite(x.re) && Number.isFinite(x.im);
      return isAlgebraicNumber(x);
  }
}

// =============================================================================
// RootOfUnityQ (Row 81)
// =============================================================================

/**
 * Test whether `z` is a root of unity (`z^n === 1` for some positive integer `n`).
 *
 * Matches Wolfram Language `RootOfUnityQ[z]`:
 * - For real scalars (`number`, `bigint`, {@link Fraction}, `BigNumber`): `true` iff `z = ±1`.
 * - For {@link AlgebraicNumber}: **exact** test via its minimal polynomial and Euler totient bound.
 * - For {@link Complex}: `true` iff `| |z| - 1 | <= tol` and `arg(z) / (2π)` is within `tol`
 *   of a rational number `p / q` (`1 <= q <= 10000`) whose power satisfies `|z^q - 1| <= max(tol * q, 1e-9)`.
 *
 * @param z - Number, `bigint`, {@link Fraction}, {@link Complex}, or {@link AlgebraicNumber}
 * @param tol - Numerical tolerance for floating-point `Complex` inputs (default `1e-12`)
 * @returns `true` if `z` is a root of unity, `false` otherwise
 *
 * @example
 * ```ts
 * rootOfUnityQ(1);                           // true
 * rootOfUnityQ(-1);                          // true
 * rootOfUnityQ(new Complex(0, 1));           // true  (i^4 = 1)
 * rootOfUnityQ(algebraicNumber([1, 1, 1]));  // true  (primitive cube root of unity)
 * rootOfUnityQ(2);                           // false
 * ```
 */
export function rootOfUnityQ(z: unknown, tol = 1e-12): boolean {
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    throw new RangeError('rootOfUnityQ: tol must be a non-negative finite number');
  }
  if (typeof z === 'number') return z === 1 || z === -1;
  if (typeof z === 'bigint') return z === 1n || z === -1n;
  if (isFraction(z)) {
    return z.denominator === 1n && (z.numerator === 1n || z.numerator === -1n);
  }
  if (isBigNumber(z)) {
    return z.isFinite() && (z.equals(1) || z.equals(-1));
  }
  if (isAlgebraicNumber(z)) {
    return isAlgebraicRootOfUnity(z);
  }
  if (isComplex(z)) {
    if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) return false;
    const r = Math.hypot(z.re, z.im);
    if (Math.abs(r - 1) > tol) return false;
    const angleFrac = Math.atan2(z.im, z.re) / (2 * Math.PI);
    const approx = rationalApproximation(angleFrac, Math.max(tol, 1e-12));
    if (approx.denominator > 10000n) return false;
    const q = Number(approx.denominator);
    // Verify z^q ≈ 1 directly by repeated squaring.
    let pRe = 1;
    let pIm = 0;
    let bRe = z.re;
    let bIm = z.im;
    let e = q;
    while (e > 0) {
      if ((e & 1) === 1) {
        const nr = pRe * bRe - pIm * bIm;
        const ni = pRe * bIm + pIm * bRe;
        pRe = nr;
        pIm = ni;
      }
      const br = bRe * bRe - bIm * bIm;
      const bi = 2 * bRe * bIm;
      bRe = br;
      bIm = bi;
      e >>= 1;
    }
    return Math.hypot(pRe - 1, pIm) <= Math.max(tol * q * 10, 1e-9);
  }
  return false;
}
