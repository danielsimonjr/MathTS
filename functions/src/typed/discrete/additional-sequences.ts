import { mathTyped, type Fraction } from '@danielsimonjr/mathts-core';
import {
  fractionOf,
  harmonicFraction,
  lucasBigInt,
  partitionsBigInt,
  unaryExactRows,
} from '../../combinatorics/integers.js';
import {
  PARTITIONS_FIRST_INFINITE,
  HARMONIC_SERIES_FROM,
  EULER_GAMMA,
  lucasNumbers,
} from './sequences.js';

// =============================================================================
// lucasL - Lucas Number (standalone, not via Fibonacci relation)
// =============================================================================

/**
 * Compute the nth Lucas number L(n).
 *
 * L(0) = 2, L(1) = 1, L(n) = L(n-1) + L(n-2): the same values as `lucas` (the correctly rounded
 * double of the exact integer for a number argument).
 *
 * @param n - Non-negative integer
 * @returns L(n); `Infinity` for `n > 1474`
 *
 * @example
 * lucasL(0)  // => 2
 * lucasL(5)  // => 11
 * lucasL(10) // => 123
 */
const lucasLNumber = (n: number): number => {
  if (n < 0 || !Number.isInteger(n)) {
    throw new Error('lucasL requires a non-negative integer');
  }
  // The correctly rounded double of the exact L(n), as `lucas` (#1872).
  return lucasNumbers(n);
};

export const lucasL = mathTyped('lucasL', {
  number: lucasLNumber,
  // An exact argument keeps an exact result (#1860).
  ...unaryExactRows(
    'lucasL',
    lucasLNumber,
    (n) => n >= 0n,
    (n) => lucasBigInt('lucasL', n),
    fractionOf
  ),
});

// =============================================================================
// partitions - Integer Partition Count
// =============================================================================

/**
 * Number of integer partitions of n.
 *
 * A partition of n is a way to write n as a sum of positive integers
 * (order doesn't matter).
 *
 * Uses dynamic programming.
 *
 * @param n - Non-negative integer
 * @returns p(n); `Infinity` for `n >= 79446`
 *
 * @example
 * partitions(0) // => 1
 * partitions(4) // => 5 (4, 3+1, 2+2, 2+1+1, 1+1+1+1)
 * partitions(5) // => 7
 */
const partitionsNumber = (n: number): number => {
  if (n < 0 || !Number.isInteger(n)) {
    throw new Error('partitions requires a non-negative integer');
  }
  if (n >= PARTITIONS_FIRST_INFINITE) return Infinity;
  // The exact p(n) (Euler's pentagonal recurrence on bigints, O(n^1.5) additions), converted once:
  // the correctly rounded double, exact up to 2^53 (#1872: the O(n^2) double DP accumulated
  // roundings, partitions(400) was 6727090051741039000, p(400) = 6727090051741041926). It is also
  // faster than that DP (10^4: 50 ms instead of 90 ms).
  return Number(partitionsBigInt(BigInt(n)));
};

export const partitions = mathTyped('partitions', {
  number: partitionsNumber,
  // An exact argument keeps an exact result (#1860).
  ...unaryExactRows('partitions', partitionsNumber, (n) => n >= 0n, partitionsBigInt, fractionOf),
});

// =============================================================================
// harmonicNumber - nth Harmonic Number
// =============================================================================

/**
 * Compute the nth harmonic number H(n) = 1 + 1/2 + 1/3 + ... + 1/n.
 *
 * @param n - Positive integer
 * @returns H(n); for `n > 100` the asymptotic series in 1/n up to 1/(252 n^6)
 *
 * @example
 * harmonicNumber(1) // => 1
 * harmonicNumber(4) // => 2.0833... (1 + 1/2 + 1/3 + 1/4)
 */
const harmonicNumberNumber = (n: number): number => {
  if (n < 1 || !Number.isInteger(n)) {
    throw new Error('harmonicNumber requires a positive integer');
  }
  if (n > HARMONIC_SERIES_FROM) {
    // H(n) = ln n + gamma + 1/(2n) - 1/(12 n^2) + 1/(120 n^4) - 1/(252 n^6) + O(1/n^8)
    const r = 1 / (n * n);
    return Math.log(n) + EULER_GAMMA + 1 / (2 * n) - r * (1 / 12 - r * (1 / 120 - r * (1 / 252)));
  }
  let sum = 0;
  for (let i = 1; i <= n; i++) {
    sum += 1 / i;
  }
  return sum;
};

export const harmonicNumber = mathTyped('harmonicNumber', {
  number: harmonicNumberNumber,
  // An exact argument keeps an exact result (#1860).
  ...unaryExactRows(
    'harmonicNumber',
    harmonicNumberNumber,
    (n) => n >= 1n,
    harmonicFraction,
    (h: Fraction) => h
  ),
});
