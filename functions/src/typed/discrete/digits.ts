import { mathTyped, type Fraction } from '@danielsimonjr/mathts-core';
import { fractionsOf, integerDigitsBigInt } from '../../combinatorics/integers.js';
import { exactIntegerPair } from './helpers.js';

// =============================================================================
// integerDigits - Digits of n in given base
// =============================================================================

/**
 * Return the digits of n in the given base as an array (most significant first).
 *
 * @param n - Non-negative integer
 * @param base - Base (integer >= 2, default 10)
 * @returns Array of digits
 *
 * @example
 * integerDigits(123)     // => [1, 2, 3]
 * integerDigits(255, 16) // => [15, 15]
 * integerDigits(10, 2)   // => [1, 0, 1, 0]
 * integerDigits(0)       // => [0]
 */
export const integerDigits = mathTyped('integerDigits', {
  number: (n: number): number[] => {
    return _integerDigitsImpl(n, 10);
  },
  'number, number': (n: number, base: number): number[] => {
    return _integerDigitsImpl(n, base);
  },
  // Exact arguments keep exact digits (#1860), at every size of n.
  bigint: (n: bigint): bigint[] => integerDigitsExact(n, 10n),
  'bigint, bigint': (n: bigint, base: bigint): bigint[] => integerDigitsExact(n, base),
  Fraction: (n: Fraction): Fraction[] =>
    fractionsOf(
      integerDigitsExact(...exactIntegerPair('integerDigits', _integerDigitsImpl, n, 10n))
    ),
  'Fraction, bigint | Fraction': (n: Fraction, base: bigint | Fraction): Fraction[] =>
    fractionsOf(
      integerDigitsExact(...exactIntegerPair('integerDigits', _integerDigitsImpl, n, base))
    ),
  'bigint, Fraction': (n: bigint, base: Fraction): Fraction[] =>
    fractionsOf(
      integerDigitsExact(...exactIntegerPair('integerDigits', _integerDigitsImpl, n, base))
    ),
});

/** The digits of two bigints, with the checks of the number row. */
function integerDigitsExact(n: bigint, base: bigint): bigint[] {
  if (n < 0n || base < 2n) {
    _integerDigitsImpl(n < 0n ? Number(n) : 0, Number(base));
    throw new RangeError('integerDigits: the argument is out of the domain');
  }
  return integerDigitsBigInt(n, base);
}

function _integerDigitsImpl(n: number, base: number): number[] {
  if (n < 0 || !Number.isInteger(n)) {
    throw new Error('integerDigits requires a non-negative integer');
  }
  if (base < 2 || !Number.isInteger(base)) {
    throw new Error('integerDigits: base must be an integer >= 2');
  }
  if (n === 0) return [0];
  const digits: number[] = [];
  let m = n;
  while (m > 0) {
    digits.push(m % base);
    m = Math.floor(m / base);
  }
  return digits.reverse();
}
