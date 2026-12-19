/**
 * The public `factorial`, `stirlingS2`, `bellNumbers`, `catalan`, `composition`, `invmod` and
 * `isPrime`: the mathjs-derived factory of the same name plus exact rows (#1860).
 *
 * An exact input keeps an exact result type: a bigint gives a bigint, an integer Fraction gives a
 * Fraction, at every size. Before, `factorial(30n)` was the rounded double 2.6525285981219107e32,
 * `bellNumbers(5n)` and `composition(5n, 2n)` were BigNumbers, and a Fraction argument of every
 * one of them went through the Fraction to BigNumber conversion.
 *
 * The factory signatures retain their scalar kernels ({@link factorySignatures}:
 * the number fast paths, the BigNumber rounding and the collection forms, whose elements come
 * back through these public functions). Native sparse primality produces a dense boolean mask.
 * The bigint and Fraction rows are added here, or
 * replace the factory row where that row lost the exact type (`factorial(bigint)`, which gave a
 * number). The factories themselves are unchanged, so `factoryScope` and the compat instance,
 * which build on them, keep their results.
 */
import { mathTyped } from '@danielsimonjr/mathts-core';
import { BigNumber } from '@danielsimonjr/mathts-core';
import type { Fraction, TypedFunction } from '@danielsimonjr/mathts-core';
import { mapEachLeaf, boxedOfNative, denseOfSize } from '@danielsimonjr/mathts-matrix/internal';
import { isSparseMatrix as isNativeSparseMatrix } from '@danielsimonjr/mathts-matrix';
import { DomainError } from '@danielsimonjr/mathts-core/internal';
import {
  factoryImplementation,
  factorySignatures,
} from '@danielsimonjr/mathts-arithmetic/internal';
import {
  STIRLING_EXACT_MAX_CELLS,
  factorialBigInt,
  fractionOf,
  integerOfFraction,
  isPrimeExact,
  lazyExactNumbers,
  stirlingS2BigInt,
} from '../../combinatorics/integers.js';
import { binomialBigInt } from '../../combinatorics/bigint-binomial.js';
import { bellLoop } from '../../combinatorics/rounded-loop.js';
import { assertAllocSize, assertLoopOrder } from '../../shared/limits.js';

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

// =============================================================================
// stirlingS2
// =============================================================================

const STIRLING_INTEGER = 'Non-negative integer value expected in function stirlingS2';

/** The error of a call that mixes a Fraction and a BigNumber, as in mathjs. */
function rejectFractionBigNumber(): never {
  throw new TypeError(
    'Cannot implicitly convert a Fraction to BigNumber or vice versa. ' +
      'Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.'
  );
}

/** The integer of a number, bigint or integer Fraction argument of stirlingS2. */
function stirlingInteger(v: number | bigint | Fraction): bigint {
  if (typeof v === 'bigint') return v;
  if (typeof v === 'number') {
    if (!Number.isInteger(v)) throw new TypeError(STIRLING_INTEGER);
    return BigInt(v);
  }
  const integer = integerOfFraction(v);
  if (integer === undefined) throw new TypeError(STIRLING_INTEGER);
  return integer;
}

/** S(n, k) exactly, with the checks and texts of the factory. */
function stirlingExact(n: bigint, k: bigint): bigint {
  if (n < 0n || k < 0n) throw new TypeError(STIRLING_INTEGER);
  if (k > n) throw new TypeError('k must be less than or equal to n in function stirlingS2');
  return stirlingS2BigInt(n, k);
}

/**
 * S(n, k) as a number: the correctly rounded double of the exact integer (#1872; the double table
 * of the factory rounded at every step, stirlingS2(27, 6) was 1359801318005044700, the correctly
 * rounded value is 1359801318005044500). Infinity when S(n, k) is above the largest double: for
 * k ≥ 2, S(n, k) ≥ S(n − k + 2, 2) = 2^(n − k + 1) − 1, so from n − k = 1024 on. A table above
 * {@link STIRLING_EXACT_MAX_CELLS} cells keeps the double table of the factory (rounded).
 */
function stirlingNumber(self: TypedFunction, n: bigint, k: bigint): number {
  if (n < 0n || k < 0n) throw new TypeError(STIRLING_INTEGER);
  if (k > n) throw new TypeError('k must be less than or equal to n in function stirlingS2');
  if (k >= 2n && n - k >= 1024n) return Infinity;
  const nn = Number(n);
  const kk = Number(k);
  if (nn * Math.min(kk, nn - kk + 1) > STIRLING_EXACT_MAX_CELLS) {
    return factoryImplementation('stirlingS2', 'number,number', self)(nn, kk) as number;
  }
  return Number(stirlingS2BigInt(n, k));
}

/**
 * Stirling numbers of the second kind.
 *
 * Result types (the mixed-argument rule of `docs/migration-guide.md`, with the mathjs exceptions
 * that compat relies on): two numbers give the correctly rounded value of the exact integer; a
 * bigint with a number or a BigNumber gives the exact bigint, as in mathjs; a number with a
 * BigNumber gives a BigNumber; a Fraction with a bigint or a Fraction gives the exact Fraction, with
 * a number a number; a Fraction with a BigNumber throws, as in mathjs. Exact tables are bounded ({@link STIRLING_EXACT_MAX_CELLS} cells, a RangeError above).
 *
 * @example
 * stirlingS2(5n, 3n)  // 25n
 * stirlingS2(5n, 3)   // 25
 */
export const stirlingS2 = mathTyped('stirlingS2', {
  // A bigint with a BigNumber keeps the factory row, the exact bigint, as in mathjs 15.3.0.
  ...factorySignatures('stirlingS2', [
    'bigint,BigNumber',
    'BigNumber,bigint',
    'number,BigNumber',
    'BigNumber,number',
    'BigNumber,BigNumber',
  ]),
  'bigint, bigint': stirlingExact,
  'number, number': mathTyped.referToSelf(
    (self) =>
      (n: number, k: number): number =>
        stirlingNumber(self, stirlingInteger(n), stirlingInteger(k))
  ),
  // A bigint with a number gives the exact bigint, as in mathjs 15.3.0 ("either argument bigint
  // makes the result bigint"): compat re-exports this function and pins that type (G11). With a
  // BigNumber the same holds (the factory rows above). These are the exceptions to the
  // mixed-argument rule here.
  'bigint, number': (n: bigint, k: number): bigint => stirlingExact(n, stirlingInteger(k)),
  'number, bigint': (n: number, k: bigint): bigint => stirlingExact(stirlingInteger(n), k),
  'Fraction, Fraction | bigint': (n: Fraction, k: Fraction | bigint): Fraction =>
    fractionOf(stirlingExact(stirlingInteger(n), stirlingInteger(k))),
  'bigint, Fraction': (n: bigint, k: Fraction): Fraction =>
    fractionOf(stirlingExact(n, stirlingInteger(k))),
  'Fraction, number': mathTyped.referToSelf(
    (self) =>
      (n: Fraction, k: number): number =>
        stirlingNumber(self, stirlingInteger(n), stirlingInteger(k))
  ),
  'number, Fraction': mathTyped.referToSelf(
    (self) =>
      (n: number, k: Fraction): number =>
        stirlingNumber(self, stirlingInteger(n), stirlingInteger(k))
  ),
  'Fraction, BigNumber': rejectFractionBigNumber,
  'BigNumber, Fraction': rejectFractionBigNumber,
});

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
 * B(n) as the correctly rounded double of the exact integer (the Bell triangle on bigints, built
 * once up to B(218), the last finite one; Infinity beyond). Before #1872 the number row summed
 * double Stirling numbers, and bellNumbers(25) was 4638590332229999000 (exact: 4638590332230000000).
 */
const bellNumbersAsNumbers = lazyExactNumbers([1n], (i) => bellLoop(i).exact());

/**
 * The Bell numbers. A number gives the correctly rounded value of the exact B(n). A bigint gives
 * the exact bigint B(n), an integer Fraction the exact Fraction.
 *
 * @example
 * bellNumbers(60n)  // 976939307467007552986994066961675455550246347757474482558637n
 */
export const bellNumbers = mathTyped('bellNumbers', {
  ...factorySignatures('bellNumbers', ['BigNumber']),
  number: (n: number): number => {
    if (!Number.isInteger(n) || n < 0) throw new TypeError(BELL_INTEGER);
    return bellNumbersAsNumbers(n);
  },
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
 * C(n) as the correctly rounded double of the exact integer, by C(i) = C(i − 1)·(4i − 2)/(i + 1)
 * on bigints (each division exact), built once up to C(518), the last finite one (#1872: the
 * double row was off from C(33) on, catalan(35) was 3116285494907302000, the correctly rounded
 * value is 3116285494907301400).
 */
const catalanNumbers = lazyExactNumbers(
  [1n],
  (i, a) => (a[i - 1] * BigInt(4 * i - 2)) / BigInt(i + 1)
);

/**
 * The Catalan numbers. A number gives the correctly rounded value of the exact C(n). A bigint
 * gives the exact bigint (the factory row), an integer Fraction the exact Fraction.
 *
 * @example
 * catalan(40n)  // 2622127042276492108820n
 */
export const catalan = mathTyped('catalan', {
  ...factorySignatures('catalan', ['BigNumber', 'bigint']),
  number: (n: number): number => {
    if (!Number.isInteger(n) || n < 0) {
      throw new TypeError('Non-negative integer value expected in function catalan');
    }
    return catalanNumbers(n);
  },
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
    'number,BigNumber',
    'BigNumber,number',
    'BigNumber,BigNumber',
  ]),
  'bigint, bigint': compositionOfBigInts,
  'bigint | Fraction, Fraction': (n: bigint | Fraction, k: Fraction): Fraction =>
    fractionOf(compositionOfBigInts(...integerPair(n, k, COMPOSITION_INTEGER))),
  'Fraction, bigint': (n: Fraction, k: bigint): Fraction =>
    fractionOf(compositionOfBigInts(...integerPair(n, k, COMPOSITION_INTEGER))),
  // A number argument gives a number (the mixed-argument rule of docs/migration-guide.md;
  // before, `composition(5n, 2)` was a BigNumber and `composition(5, 2n)` a Fraction), and that
  // number is the correctly rounded value of the exact count (#1872: composition(57, 24) was
  // 3167295784216201, the exact value is 3167295784216200).
  'number, number | bigint | Fraction': (n: number, k: number | bigint | Fraction): number =>
    compositionNumber(n, k),
  'bigint | Fraction, number': (n: bigint | Fraction, k: number): number => compositionNumber(n, k),
  'bigint, BigNumber': mathTyped.referToSelf(
    (self) =>
      (n: bigint, k: BigNumber): BigNumber =>
        self(new BigNumber(n), k) as BigNumber
  ),
  'BigNumber, bigint': mathTyped.referToSelf(
    (self) =>
      (n: BigNumber, k: bigint): BigNumber =>
        self(n, new BigNumber(k)) as BigNumber
  ),
  'Fraction, BigNumber': rejectFractionBigNumber,
  'BigNumber, Fraction': rejectFractionBigNumber,
});

/**
 * composition with at least one number argument: Number of the exact C(n − 1, k − 1), which is
 * Infinity above the largest double (the exact binomial only runs while the count is finite).
 */
function compositionNumber(n: number | bigint | Fraction, k: number | bigint | Fraction): number {
  const asInteger = (v: number | bigint | Fraction): bigint => {
    if (typeof v === 'bigint') return v;
    if (typeof v === 'number') {
      if (!Number.isInteger(v)) throw new TypeError(COMPOSITION_INTEGER);
      return BigInt(v);
    }
    const integer = integerOfFraction(v);
    if (integer === undefined) throw new TypeError(COMPOSITION_INTEGER);
    return integer;
  };
  const nn = asInteger(n);
  const kk = asInteger(k);
  if (nn < 1n || kk < 1n) throw new TypeError(COMPOSITION_INTEGER);
  if (kk > nn) throw new TypeError('k must be less than or equal to n in function composition');
  // C(n − 1, k − 1) of the shorter side, which is Infinity from 1100 steps on (C(m, j) ≥ 2^j
  // for j ≤ m/2): the exact bigint, rounded once.
  const m = nn - 1n;
  const j = kk - 1n < m - (kk - 1n) ? kk - 1n : m - (kk - 1n);
  if (j > 1100n) return Infinity;
  return Number(binomialBigInt(m, j));
}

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
  ...factorySignatures('isPrime', ['number', 'bigint', 'BigNumber', 'Array']),
  Matrix: mathTyped.referToSelf((self) => {
    let applyFactory: ReturnType<typeof factoryImplementation> | undefined;
    return (value: unknown): unknown => {
      if (!isNativeSparseMatrix(value)) {
        return (applyFactory ??= factoryImplementation('isPrime', 'Matrix', self))(
          boxedOfNative(value)
        );
      }
      // Numeric sparse storage represents omitted entries as 0. A primality mask
      // needs a container that represents every entry as a boolean.
      const shape = [value.rows, value.cols];
      assertAllocSize('isPrime', shape);
      const mask = Array.from({ length: value.rows }, () =>
        new Array<boolean>(value.cols).fill(false)
      );
      for (const entry of value.entries()) {
        mask[entry.row]![entry.col] = self(entry.value) as boolean;
      }
      return denseOfSize(mask, shape);
    };
  }),
  Fraction: (n: Fraction): boolean => {
    const integer = integerOfFraction(n);
    return integer !== undefined && isPrimeExact(integer);
  },
});
