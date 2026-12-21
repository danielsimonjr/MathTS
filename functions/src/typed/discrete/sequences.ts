import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  fibonacciBigInt,
  fractionOf,
  lazyExactNumbers,
  lucasBigInt,
  unaryExactRows,
} from '../../combinatorics/integers.js';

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

export {
  doubleFactorial,
  risingFactorial,
  fallingFactorial,
  subfactorial,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
