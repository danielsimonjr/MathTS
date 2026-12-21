import { mathTyped, type Fraction } from '@danielsimonjr/mathts-core';
import { mapEachLeaf } from '@danielsimonjr/mathts-matrix/internal';
import { DomainError } from '@danielsimonjr/mathts-core/internal';
import { factorySignatures } from '@danielsimonjr/mathts-arithmetic/internal';
import { integerOfFraction, fractionOf, factorialBigInt } from './integers.js';
// =============================================================================
// factorial
// =============================================================================

/**
 * n! of a bigint, exactly.
 * @throws DomainError for a negative n, as for a number
 * @throws RangeError above 10^6
 */
function factorialOfBigInt(n: bigint): bigint {
  if (n < 0n) {
    throw new DomainError({
      fn: 'factorial',
      value: n.toString(),
      domain: 'n >= 0',
      message: 'Value must be non-negative',
    });
  }
  return factorialBigInt('factorial', n);
}

/**
 * Compute the factorial of a value. A bigint gives the exact bigint n!, an integer Fraction the
 * exact Fraction. A non-integer Fraction has the irrational value gamma(n + 1), which is a number,
 * as for a non-integer number.
 *
 * @example
 * factorial(5)    // 120
 * factorial(30n)  // 265252859812191058636308480000000n
 */
export const factorial = mathTyped('factorial', {
  ...factorySignatures('factorial', ['number', 'BigNumber', 'Array']),
  Matrix: mapEachLeaf((self, x) => self(x)),
  bigint: factorialOfBigInt,
  Fraction: mathTyped.referToSelf((self) => (n: Fraction): Fraction | number => {
    const integer = integerOfFraction(n);
    return integer === undefined
      ? (self(n.valueOf()) as number)
      : fractionOf(factorialOfBigInt(integer));
  }),
});
