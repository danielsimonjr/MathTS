/**
 * The public `factorial`, `stirlingS2`, `bellNumbers`, `catalan`, `composition`, `invmod` and
 * `isPrime`: the mathjs-derived factory of the same name plus exact rows (#1860).
 *
 * An exact input keeps an exact result type: a bigint gives a bigint, an integer Fraction gives a
 * Fraction, at every size. Before, `factorial(30n)` was the rounded double 2.6525285981219107e32,
 * `bellNumbers(5n)` and `composition(5n, 2n)` were BigNumbers, and a Fraction argument of every
 * one of them went through the Fraction to BigNumber conversion.
 *
 * Every signature key of the factory keeps the factory implementation ({@link factorySignatures}:
 * the number fast paths, the BigNumber rounding and the collection forms, whose elements come
 * back through these public functions). Only the bigint and Fraction rows are added here, or
 * replace the factory row where that row lost the exact type (`factorial(bigint)`, which gave a
 * number). The factories themselves are unchanged, so `factoryScope` and the compat instance,
 * which build on them, keep their results.
 */
import { mathTyped } from '@danielsimonjr/mathts-core';
import type { BigNumber, Fraction } from '@danielsimonjr/mathts-core';
import { DomainError } from '@danielsimonjr/mathts-core/internal';
import { factorySignatures } from './factory-signatures.js';
import { factorialBigInt, fractionOf, integerOfFraction, isPrimeExact } from './exact-integers.js';
import { binomialBigInt } from '../probability/bigint-binomial.js';
import { bellLoop } from '../probability/rounded-loop.js';
import { assertLoopOrder } from '../utils/limits.js';

/** Largest n of an exact Bell number: the triangle has n^2 / 2 additions (as the BigNumber path). */
const BELL_EXACT_MAX = 2000;

/** The integer of a bigint or of an integer Fraction, or `undefined` for another Fraction. */
function integerOf(value: bigint | Fraction): bigint | undefined {
  return typeof value === 'bigint' ? value : integerOfFraction(value);
}

/**
 * The integers of two exact arguments.
 * @throws TypeError with `message` when one of them is a non-integer Fraction
 */
function integerPair(
  a: bigint | Fraction,
  b: bigint | Fraction,
  message: string
): [bigint, bigint] {
  const x = integerOf(a);
  const y = integerOf(b);
  if (x === undefined || y === undefined) throw new TypeError(message);
  return [x, y];
}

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
  ...factorySignatures('factorial', ['number', 'BigNumber', 'Array', 'Matrix']),
  bigint: factorialOfBigInt,
  Fraction: mathTyped.referToSelf((self) => (n: Fraction): Fraction | number => {
    const integer = integerOfFraction(n);
    return integer === undefined
      ? (self(n.valueOf()) as number)
      : fractionOf(factorialOfBigInt(integer));
  }),
});

// =============================================================================
// stirlingS2
// =============================================================================

const STIRLING_INTEGER = 'Non-negative integer value expected in function stirlingS2';

/**
 * Stirling numbers of the second kind. Two bigints give the exact bigint (the factory row), and a
 * Fraction argument gives the exact Fraction, as a bigint does with a number or a BigNumber.
 *
 * @example
 * stirlingS2(5n, 3n)  // 25n
 */
export const stirlingS2 = mathTyped('stirlingS2', {
  ...factorySignatures('stirlingS2', [
    'bigint,bigint',
    'bigint,number',
    'bigint,BigNumber',
    'number,bigint',
    'BigNumber,bigint',
    'number,number',
    'number,BigNumber',
    'BigNumber,number',
    'BigNumber,BigNumber',
  ]),
  'Fraction, Fraction | bigint | number | BigNumber': mathTyped.referToSelf(
    (self) =>
      (n: Fraction, k: Fraction | bigint | number | BigNumber): Fraction =>
        stirlingOfFraction(self, n, k)
  ),
  'bigint | number | BigNumber, Fraction': mathTyped.referToSelf(
    (self) =>
      (n: bigint | number | BigNumber, k: Fraction): Fraction =>
        stirlingOfFraction(self, n, k)
  ),
});

/** S(n, k) with a Fraction argument: the exact bigint of the integer arguments, as a Fraction. */
function stirlingOfFraction(
  self: (...args: unknown[]) => unknown,
  n: Fraction | bigint | number | BigNumber,
  k: Fraction | bigint | number | BigNumber
): Fraction {
  const asInteger = (v: Fraction | bigint | number | BigNumber): bigint => {
    if (typeof v === 'bigint') return v;
    if (typeof v === 'number') {
      if (!Number.isInteger(v)) throw new TypeError(STIRLING_INTEGER);
      return BigInt(v);
    }
    if ('isFraction' in v && v.isFraction === true) {
      const integer = integerOfFraction(v as Fraction);
      if (integer === undefined) throw new TypeError(STIRLING_INTEGER);
      return integer;
    }
    const big = v as BigNumber;
    if (!big.isInteger()) throw new TypeError(STIRLING_INTEGER);
    return big.toBigInt();
  };
  return fractionOf(self(asInteger(n), asInteger(k)) as bigint);
}

// =============================================================================
// bellNumbers
// =============================================================================

const BELL_INTEGER = 'Non-negative integer value expected in function bellNumbers';

/**
 * B(n) of a bigint: the Bell triangle on bigints, exactly.
 * @throws TypeError for a negative n
 * @throws RangeError above 2000
 */
function bellOfBigInt(n: bigint): bigint {
  if (n < 0n) throw new TypeError(BELL_INTEGER);
  assertLoopOrder('bellNumbers', 'n', Number(n), BELL_EXACT_MAX);
  return bellLoop(Number(n)).exact();
}

/**
 * The Bell numbers. A bigint gives the exact bigint B(n), an integer Fraction the exact Fraction.
 *
 * @example
 * bellNumbers(60n)  // 976939307467007552986994066961675455550246347757474482558637n
 */
export const bellNumbers = mathTyped('bellNumbers', {
  ...factorySignatures('bellNumbers', ['number', 'BigNumber']),
  bigint: bellOfBigInt,
  Fraction: (n: Fraction): Fraction => {
    const integer = integerOfFraction(n);
    if (integer === undefined) throw new TypeError(BELL_INTEGER);
    return fractionOf(bellOfBigInt(integer));
  },
});

// =============================================================================
// catalan
// =============================================================================

/**
 * The Catalan numbers. A bigint gives the exact bigint (the factory row), an integer Fraction the
 * exact Fraction.
 *
 * @example
 * catalan(40n)  // 2622127042276492108820n
 */
export const catalan = mathTyped('catalan', {
  ...factorySignatures('catalan', ['number', 'BigNumber', 'bigint']),
  Fraction: mathTyped.referToSelf((self) => (n: Fraction): Fraction => {
    const integer = integerOfFraction(n);
    if (integer === undefined) {
      throw new TypeError('Non-negative integer value expected in function catalan');
    }
    return fractionOf(self(integer) as bigint);
  }),
});

// =============================================================================
// composition
// =============================================================================

const COMPOSITION_INTEGER = 'Positive integer value expected in function composition';

/**
 * The compositions of n into k parts, C(n - 1, k - 1), exactly.
 * @throws TypeError when an argument is not positive, or when k > n
 * @throws RangeError when the loop would need more than the supported number of steps
 */
function compositionOfBigInts(n: bigint, k: bigint): bigint {
  if (n < 1n || k < 1n) throw new TypeError(COMPOSITION_INTEGER);
  if (k > n) throw new TypeError('k must be less than or equal to n in function composition');
  const steps = k - 1n < n - k ? k - 1n : n - k;
  assertLoopOrder('composition', 'min(k - 1, n - k)', Number(steps));
  return binomialBigInt(n - 1n, k - 1n);
}

/**
 * The composition count. Two exact arguments give the exact value: a bigint, or a Fraction when
 * one of them is a Fraction.
 *
 * @example
 * composition(60n, 30n)  // 59132290782430712n
 */
export const composition = mathTyped('composition', {
  ...factorySignatures('composition', [
    'number,number',
    'number,BigNumber',
    'BigNumber,number',
    'BigNumber,BigNumber',
  ]),
  'bigint, bigint': compositionOfBigInts,
  'bigint | Fraction, Fraction': (n: bigint | Fraction, k: Fraction): Fraction =>
    fractionOf(compositionOfBigInts(...integerPair(n, k, COMPOSITION_INTEGER))),
  'Fraction, bigint': (n: Fraction, k: bigint): Fraction =>
    fractionOf(compositionOfBigInts(...integerPair(n, k, COMPOSITION_INTEGER))),
});

// =============================================================================
// invmod
// =============================================================================

/**
 * The modular inverse. Two bigints give the exact bigint (the factory row); an integer Fraction
 * argument gives the exact Fraction.
 */
export const invmod = mathTyped('invmod', {
  ...factorySignatures('invmod', [
    'bigint,bigint',
    'number,number',
    'number,BigNumber',
    'number,bigint',
    'BigNumber,number',
    'BigNumber,BigNumber',
    'BigNumber,bigint',
    'bigint,number',
    'bigint,BigNumber',
  ]),
  'bigint | Fraction, Fraction': mathTyped.referToSelf(
    (self) =>
      (a: bigint | Fraction, b: Fraction): Fraction | number =>
        invmodOfFraction(self, a, b)
  ),
  'Fraction, bigint': mathTyped.referToSelf(
    (self) =>
      (a: Fraction, b: bigint): Fraction | number =>
        invmodOfFraction(self, a, b)
  ),
});

/**
 * invmod with a Fraction argument: the bigint row on the integers as a Fraction (NaN when there is
 * no inverse, as for numbers), or the number row's error for a non-integer.
 */
function invmodOfFraction(
  self: (...args: unknown[]) => unknown,
  a: bigint | Fraction,
  b: bigint | Fraction
): Fraction | number {
  const x = integerOf(a);
  const y = integerOf(b);
  if (x === undefined || y === undefined) {
    // The number row rejects a non-integer with its own error.
    self(
      Number(typeof a === 'bigint' ? a : a.valueOf()),
      Number(typeof b === 'bigint' ? b : b.valueOf())
    );
    throw new Error(`Arguments of invmod must be integers, not ${String(a)} and ${String(b)}`);
  }
  // No inverse: the bigint row gives NaN, as the number row does.
  const inverse = self(x, y);
  return typeof inverse === 'bigint' ? fractionOf(inverse) : (inverse as number);
}

// =============================================================================
// isPrime
// =============================================================================

/**
 * Primality. An integer Fraction is tested exactly (Miller-Rabin above 2^32); a non-integer
 * Fraction is not prime. Before, a Fraction went through the BigNumber conversion, and
 * `isPrime(fraction(7, 2))` was true.
 */
export const isPrime = mathTyped('isPrime', {
  ...factorySignatures('isPrime', ['number', 'bigint', 'BigNumber', 'Array', 'Matrix']),
  Fraction: (n: Fraction): boolean => {
    const integer = integerOfFraction(n);
    return integer !== undefined && isPrimeExact(integer);
  },
});
