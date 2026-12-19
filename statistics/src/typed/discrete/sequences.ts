import { mathTyped, type Fraction } from '@danielsimonjr/mathts-core';
import {
  doubleFactorialBigInt,
  fallingFactorialFraction,
  fallingProductBigInt,
  fibonacciBigInt,
  fractionOf,
  lazyExactNumbers,
  lucasBigInt,
  refuseLike,
  risingFactorialFraction,
  subfactorialBigInt,
  unaryExactRows,
} from '../../combinatorics/integers.js';
import { exactCount } from './helpers.js';

/** Largest n with a finite n!! as a double (301!! overflows). */
const DOUBLE_FACTORIAL_MAX_FINITE = 300;

/** Largest n with a finite !n as a double (171 overflows). */
const SUBFACTORIAL_MAX_FINITE = 170;

/** Smallest n with p(n) above the largest double. */
export const PARTITIONS_FIRST_INFINITE = 79446;

/** Above this n, harmonicNumber uses the asymptotic series. */
export const HARMONIC_SERIES_FROM = 100;

/** The Euler-Mascheroni constant. */
export const EULER_GAMMA = 0.5772156649015329;

// =============================================================================
// fibonacci - Fibonacci Number
// =============================================================================

/**
 * Compute the nth Fibonacci number.
 *
 * A number argument gives the correctly rounded double of the exact F(n) (a table of the exact
 * values, built once on bigints up to F(1476), the last finite one; Infinity beyond). A bigint
 * gives the exact bigint by fast doubling (`fibonacciBigInt`).
 *
 * @param n - Non-negative integer index
 * @returns The nth Fibonacci number
 *
 * @example
 * fibonacci(0)  // => 0
 * fibonacci(1)  // => 1
 * fibonacci(10) // => 55
 * fibonacci(20) // => 6765
 */
const fibonacciNumber = (n: number): number => {
  if (n < 0 || !Number.isInteger(n)) {
    throw new Error('fibonacci requires a non-negative integer');
  }
  return fibonacciNumbers(n);
};

/** F(n) as the correctly rounded double of the exact integer, Infinity from F(1477) on (#1872). */
const fibonacciNumbers = lazyExactNumbers([0n, 1n], (i, a) => a[i - 1] + a[i - 2]);

export const fibonacci = mathTyped('fibonacci', {
  number: fibonacciNumber,
  // An exact argument keeps an exact result (#1860).
  ...unaryExactRows(
    'fibonacci',
    fibonacciNumber,
    (n) => n >= 0n,
    (n) => fibonacciBigInt('fibonacci', n),
    fractionOf
  ),
});

// =============================================================================
// lucas - Lucas Number
// =============================================================================

/**
 * Compute the nth Lucas number (L(0) = 2, L(1) = 1, L(n) = L(n − 1) + L(n − 2)).
 *
 * A number argument gives the correctly rounded double of the exact L(n) (a table of the exact
 * values up to L(1474), the last finite one; Infinity beyond). A bigint gives the exact bigint.
 *
 * @param n - Non-negative integer index
 * @returns The nth Lucas number
 *
 * @example
 * lucas(0)  // => 2
 * lucas(1)  // => 1
 * lucas(10) // => 123
 */
const lucasNumber = (n: number): number => {
  if (n < 0 || !Number.isInteger(n)) {
    throw new Error('lucas requires a non-negative integer');
  }
  return lucasNumbers(n);
};

/** L(n) as the correctly rounded double of the exact integer, Infinity from L(1475) on (#1872). */
export const lucasNumbers = lazyExactNumbers([2n, 1n], (i, a) => a[i - 1] + a[i - 2]);

export const lucas = mathTyped('lucas', {
  number: lucasNumber,
  // An exact argument keeps an exact result (#1860).
  ...unaryExactRows(
    'lucas',
    lucasNumber,
    (n) => n >= 0n,
    (n) => lucasBigInt('lucas', n),
    fractionOf
  ),
});

// =============================================================================
// doubleFactorial - n!!
// =============================================================================

/**
 * Compute the double factorial n!!.
 *
 * n!! = n * (n-2) * (n-4) * ... * (2 or 1)
 *
 * For odd n:  n!! = n * (n-2) * ... * 3 * 1
 * For even n: n!! = n * (n-2) * ... * 4 * 2
 *
 * Special cases: 0!! = 1, (-1)!! = 1
 *
 * @param n - Non-negative integer (or -1)
 * @returns The double factorial; `Infinity` for `n > 300`
 *
 * @example
 * doubleFactorial(7) // => 105 (7*5*3*1)
 * doubleFactorial(6) // => 48 (6*4*2)
 * doubleFactorial(0) // => 1
 */
const doubleFactorialNumber = (n: number): number => {
  if (!Number.isInteger(n) || n < -1) {
    throw new Error('doubleFactorial requires an integer >= -1');
  }
  if (n <= 0) return 1;
  if (n > DOUBLE_FACTORIAL_MAX_FINITE) return Infinity;
  return doubleFactorialNumbers(n);
};

/** n!! as the correctly rounded double of the exact integer, Infinity from 301!! on (#1872). */
const doubleFactorialNumbers = lazyExactNumbers([1n, 1n], (i, a) => BigInt(i) * a[i - 2]);

export const doubleFactorial = mathTyped('doubleFactorial', {
  number: doubleFactorialNumber,
  // An exact argument keeps an exact result (#1860).
  ...unaryExactRows(
    'doubleFactorial',
    doubleFactorialNumber,
    (n) => n >= -1n,
    doubleFactorialBigInt,
    fractionOf
  ),
});

// =============================================================================
// risingFactorial - Pochhammer Symbol
// =============================================================================

/**
 * Compute the rising factorial (Pochhammer symbol).
 *
 * x^(n) = x * (x+1) * (x+2) * ... * (x+n-1)
 *
 * Also written as (x)_n in some notations.
 * Rising factorial of 0 terms is 1 by convention.
 *
 * @param x - Base value
 * @param n - Number of terms (non-negative integer)
 * @returns The rising factorial
 *
 * @example
 * risingFactorial(3, 4) // => 3*4*5*6 = 360
 * risingFactorial(1, 5) // => 1*2*3*4*5 = 120 = 5!
 */
const risingFactorialNumber = (x: number, n: number): number => {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error('risingFactorial requires a non-negative integer for n');
  }
  if (n === 0) return 1;

  // A NaN stays NaN. A zero stays a zero, because every later factor is positive and
  // finite. After an infinity, only a zero factor and the signs of the later factors count.
  let result = 1;
  for (let i = 0; i < n; i++) {
    result *= x + i;
    if (Number.isNaN(result)) return NaN;
    if (result === 0) return result;
    if (Math.abs(result) === Infinity) {
      // Factors i+1 .. n-1 remain. The factor x + j is negative for j < -x and zero for j = -x.
      const zeroAt = -x;
      if (Number.isInteger(x) && zeroAt > i && zeroAt <= n - 1) return NaN;
      const lastNegative = Math.min(n - 1, Math.ceil(zeroAt) - 1);
      if (lastNegative <= i) return result;
      return lastNegative % 2 === i % 2 ? result : -result;
    }
  }
  return result;
};

export const risingFactorial = mathTyped('risingFactorial', {
  'number, number': risingFactorialNumber,
  // Exact arguments keep an exact result (#1860): an integer x gives the bigint product, a
  // rational x the Fraction. The count n must be a non-negative integer, as for numbers.
  'bigint, bigint': (x: bigint, n: bigint): bigint =>
    n >= 0n
      ? fallingProductBigInt('risingFactorial', x + n - 1n, n)
      : refuseLike('risingFactorial', (v) => risingFactorialNumber(Number(x), v), Number(n)),
  'Fraction, bigint | Fraction': (x: Fraction, n: bigint | Fraction): Fraction =>
    risingFactorialFraction(x, exactCount('risingFactorial', risingFactorialNumber, x, n)),
  'bigint, Fraction': (x: bigint, n: Fraction): Fraction =>
    risingFactorialFraction(
      fractionOf(x),
      exactCount('risingFactorial', risingFactorialNumber, x, n)
    ),
});

// =============================================================================
// fallingFactorial
// =============================================================================

/**
 * Compute the falling factorial.
 *
 * x_(n) = x * (x-1) * (x-2) * ... * (x-n+1)
 *
 * Falling factorial of 0 terms is 1 by convention.
 *
 * @param x - Base value
 * @param n - Number of terms (non-negative integer)
 * @returns The falling factorial
 *
 * @example
 * fallingFactorial(5, 3) // => 5*4*3 = 60
 * fallingFactorial(5, 5) // => 5*4*3*2*1 = 120 = 5!
 */
const fallingFactorialNumber = (x: number, n: number): number => {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error('fallingFactorial requires a non-negative integer for n');
  }
  if (n === 0) return 1;

  // A NaN stays NaN. After a zero, every later factor is a finite negative number, so
  // the zero only changes its sign. After an infinity, only a zero factor and the signs
  // of the later factors count.
  let result = 1;
  for (let i = 0; i < n; i++) {
    result *= x - i;
    if (Number.isNaN(result)) return NaN;
    if (result === 0) return (n - i - 1) % 2 === 0 ? result : -result;
    if (Math.abs(result) === Infinity) {
      // Factors i+1 .. n-1 remain. The factor x - j is negative for j > x and zero for j = x.
      if (Number.isInteger(x) && x > i && x <= n - 1) return NaN;
      const firstNegative = Math.max(i + 1, Math.floor(x) + 1);
      if (firstNegative > n - 1) return result;
      return n % 2 === firstNegative % 2 ? result : -result;
    }
  }
  return result;
};

export const fallingFactorial = mathTyped('fallingFactorial', {
  'number, number': fallingFactorialNumber,
  // Exact arguments keep an exact result (#1860), as for risingFactorial.
  'bigint, bigint': (x: bigint, n: bigint): bigint =>
    n >= 0n
      ? fallingProductBigInt('fallingFactorial', x, n)
      : refuseLike('fallingFactorial', (v) => fallingFactorialNumber(Number(x), v), Number(n)),
  'Fraction, bigint | Fraction': (x: Fraction, n: bigint | Fraction): Fraction =>
    fallingFactorialFraction(x, exactCount('fallingFactorial', fallingFactorialNumber, x, n)),
  'bigint, Fraction': (x: bigint, n: Fraction): Fraction =>
    fallingFactorialFraction(
      fractionOf(x),
      exactCount('fallingFactorial', fallingFactorialNumber, x, n)
    ),
});

// =============================================================================
// subfactorial - Derangements
// =============================================================================

/**
 * Compute the subfactorial (number of derangements).
 *
 * !n = n! * sum_{k=0}^{n} (-1)^k / k!
 *
 * A derangement is a permutation where no element appears in its original position.
 *
 * @param n - Non-negative integer
 * @returns The number of derangements of n elements; `Infinity` for `n > 170`
 *
 * @example
 * subfactorial(0) // => 1
 * subfactorial(1) // => 0
 * subfactorial(2) // => 1
 * subfactorial(5) // => 44
 */
const subfactorialNumber = (n: number): number => {
  if (n < 0 || !Number.isInteger(n)) {
    throw new Error('subfactorial requires a non-negative integer');
  }
  if (n > SUBFACTORIAL_MAX_FINITE) return Infinity;
  return subfactorialNumbers(n);
};

/**
 * !n as the correctly rounded double of the exact integer, by !n = (n − 1)(!(n − 1) + !(n − 2)) on
 * bigints; Infinity from !171 on (#1872).
 */
const subfactorialNumbers = lazyExactNumbers(
  [1n, 0n],
  (i, a) => BigInt(i - 1) * (a[i - 1] + a[i - 2])
);

export const subfactorial = mathTyped('subfactorial', {
  number: subfactorialNumber,
  // An exact argument keeps an exact result (#1860).
  ...unaryExactRows(
    'subfactorial',
    subfactorialNumber,
    (n) => n >= 0n,
    subfactorialBigInt,
    fractionOf
  ),
});
