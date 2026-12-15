/**
 * Extended Combinatorics Functions
 *
 * Provides combinatorial number sequences and factorial variants:
 * - fibonacci: nth Fibonacci number (fast doubling, O(log n))
 * - lucas: nth Lucas number
 * - doubleFactorial: n!! = n * (n-2) * (n-4) * ...
 * - risingFactorial: Pochhammer symbol x^(n) = x(x+1)...(x+n-1)
 * - fallingFactorial: x_(n) = x(x-1)...(x-n+1)
 * - subfactorial: !n = number of derangements
 *
 * Uses mathTyped for type dispatch on numeric arguments.
 *
 * @packageDocumentation
 */

import { mathTyped } from '@danielsimonjr/mathts-core';
import type { Fraction } from '@danielsimonjr/mathts-core';
import { assertLoopOrder } from '../shared/limits.js';
import {
  carmichaelLambdaBigInt,
  divisorSigmaBigInt,
  divisorsBigInt,
  doubleFactorialBigInt,
  eulerPhiBigInt,
  fallingFactorialFraction,
  fallingProductBigInt,
  fibonacciBigInt,
  fractionOf,
  fractionsOf,
  harmonicFraction,
  integerDigitsBigInt,
  integerOfFraction,
  jacobiBigInt,
  lazyExactNumbers,
  lucasBigInt,
  moebiusMuBigInt,
  nextPrimeBigInt,
  partitionsBigInt,
  primeFactorsBigInt,
  refuseLike,
  risingFactorialFraction,
  subfactorialBigInt,
  unaryExactRows,
} from './exact-integers.js';

/** Largest n with a finite n!! as a double (301!! overflows). */
const DOUBLE_FACTORIAL_MAX_FINITE = 300;
/** Largest n with a finite !n as a double (171 overflows). */
const SUBFACTORIAL_MAX_FINITE = 170;
/** Smallest n with p(n) above the largest double. */
const PARTITIONS_FIRST_INFINITE = 79446;
/** Above this n, harmonicNumber uses the asymptotic series. */
const HARMONIC_SERIES_FROM = 100;
/** The Euler-Mascheroni constant. */
const EULER_GAMMA = 0.5772156649015329;
/** Largest sieve limit for prime and primePi (a limit of 1e9 takes about 8 s). */
const PRIME_SIEVE_MAX = 1_000_000_000;
/** Largest block of the segmented sieve. */
const SIEVE_SEGMENT = 262144;
/** Largest sqrt(n) for the trial-division loop of divisors and divisorSigma. */
const DIVISOR_LOOP_MAX = 2e9;

/** The value of a number, a bigint or a Fraction, for a number row that rejects it. */
function valueOfExact(value: number | bigint | Fraction): number {
  return typeof value === 'number'
    ? value
    : Number(typeof value === 'bigint' ? value : value.valueOf());
}

/**
 * The count n of a rising or falling factorial with an exact base x: a non-negative integer.
 * @throws the error of the number row for any other count
 */
function exactCount(
  fn: string,
  numberRow: (x: number, n: number) => number,
  x: bigint | Fraction,
  n: bigint | Fraction
): bigint {
  const count = typeof n === 'bigint' ? n : integerOfFraction(n);
  if (count !== undefined && count >= 0n) return count;
  return refuseLike(fn, (v) => numberRow(valueOfExact(x), v), valueOfExact(n));
}

/**
 * The integer of an exact argument of a two-argument function, or the error of its number row.
 * @throws the error of the number row for a non-integer Fraction
 */
function exactIntegerPair(
  fn: string,
  numberRow: (a: number, b: number) => unknown,
  a: bigint | Fraction,
  b: bigint | Fraction
): [bigint, bigint] {
  const x = typeof a === 'bigint' ? a : integerOfFraction(a);
  const y = typeof b === 'bigint' ? b : integerOfFraction(b);
  if (x !== undefined && y !== undefined) return [x, y];
  return refuseLike(fn, (v) => numberRow(valueOfExact(a), v), valueOfExact(b));
}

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
const lucasNumbers = lazyExactNumbers([2n, 1n], (i, a) => a[i - 1] + a[i - 2]);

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

// =============================================================================
// Number Theory & Extended Combinatorics
// =============================================================================

// =============================================================================
// prime - nth Prime Number
// =============================================================================

/**
 * Return the nth prime number (1-indexed).
 *
 * Uses a sieve-based approach. For n <= 6, returns from lookup.
 * For larger n, sieves in segments up to the Rosser bound n (ln n + ln ln n).
 *
 * @param n - Positive integer index (1-indexed)
 * @returns The nth prime number
 * @throws RangeError if the sieve limit is above 1000000000 (n above 48607823)
 *
 * @example
 * prime(1)  // => 2
 * prime(4)  // => 7
 * prime(10) // => 29
 */
const primeNumber = (n: number): number => {
  if (n < 1 || !Number.isInteger(n)) {
    throw new Error('prime requires a positive integer');
  }
  const small = [2, 3, 5, 7, 11, 13];
  if (n <= small.length) return small[n - 1];

  // Upper bound for nth prime: p_n < n * (ln(n) + ln(ln(n))) for n >= 6
  const lnN = Math.log(n);
  const limit = Math.ceil(n * (lnN + Math.log(lnN)));
  assertLoopOrder('prime', 'sieve limit', limit, PRIME_SIEVE_MAX);
  const { nth } = _walkPrimes(limit, n);
  if (nth === 0) {
    throw new Error('prime: sieve too small (internal error)');
  }
  return nth;
};

export const prime = mathTyped('prime', {
  number: primeNumber,
  // An exact argument keeps an exact result (#1860).
  ...unaryExactRows(
    'prime',
    primeNumber,
    (n) => n >= 1n,
    (n) => BigInt(primeNumber(Number(n))),
    fractionOf
  ),
});

/**
 * Sieve of Eratosthenes returning all primes up to limit.
 */
function _sieveOfEratosthenes(limit: number): number[] {
  const isComposite = new Uint8Array(limit + 1);
  const primes: number[] = [];
  for (let i = 2; i <= limit; i++) {
    if (!isComposite[i]) {
      primes.push(i);
      if (i * i <= limit) {
        for (let j = i * i; j <= limit; j += i) {
          isComposite[j] = 1;
        }
      }
    }
  }
  return primes;
}

/**
 * Segmented sieve over 2..limit. Returns the count of primes, and the target-th prime
 * (0 when the count stays below target).
 */
function _walkPrimes(limit: number, target: number): { count: number; nth: number } {
  const base = _sieveOfEratosthenes(Math.floor(Math.sqrt(limit)));
  const block = new Uint8Array(Math.min(SIEVE_SEGMENT, limit - 1));
  let count = 0;
  for (let lo = 2; lo <= limit; lo += SIEVE_SEGMENT) {
    const hi = Math.min(lo + SIEVE_SEGMENT - 1, limit);
    block.fill(0);
    for (const p of base) {
      if (p * p > hi) break;
      for (let j = Math.max(p * p, Math.ceil(lo / p) * p); j <= hi; j += p) block[j - lo] = 1;
    }
    for (let j = lo; j <= hi; j++) {
      if (block[j - lo] === 0 && ++count === target) return { count, nth: j };
    }
  }
  return { count, nth: 0 };
}

// =============================================================================
// nextPrime - Smallest prime > n
// =============================================================================

/**
 * Return the smallest prime number strictly greater than n.
 *
 * @param n - Non-negative number
 * @returns Smallest prime > n
 *
 * @example
 * nextPrime(4)  // => 5
 * nextPrime(7)  // => 11
 * nextPrime(10) // => 11
 */
const nextPrimeNumber = (n: number): number => {
  if (!Number.isFinite(n) || n >= Number.MAX_SAFE_INTEGER) {
    throw new RangeError('nextPrime requires a finite number below Number.MAX_SAFE_INTEGER');
  }
  if (n < 0) throw new Error('nextPrime requires a non-negative number');
  let candidate = Math.floor(n) + 1;
  if (candidate <= 2) return 2;
  if (candidate % 2 === 0) candidate++;
  while (!_isPrime(candidate)) {
    candidate += 2;
  }
  return candidate;
};

export const nextPrime = mathTyped('nextPrime', {
  number: nextPrimeNumber,
  // An exact argument keeps an exact result (#1860).
  ...unaryExactRows('nextPrime', nextPrimeNumber, (n) => n >= 0n, nextPrimeBigInt, fractionOf),
});

/**
 * Primality test using trial division (sufficient for JS safe integer range).
 */
function _isPrime(n: number): boolean {
  if (n < 2) return false;
  if (n < 4) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

// =============================================================================
// primePi - Prime Counting Function
// =============================================================================

/**
 * Prime counting function pi(n): number of primes <= n.
 *
 * @param n - Non-negative integer
 * @returns Number of primes not exceeding n
 * @throws RangeError if `n` is above 1000000000
 *
 * @example
 * primePi(10) // => 4 (primes: 2, 3, 5, 7)
 * primePi(1)  // => 0
 */
const primePiNumber = (n: number): number => {
  if (n !== n) return NaN;
  if (n < 2) return 0;
  const limit = Math.floor(n);
  assertLoopOrder('primePi', 'n', limit, PRIME_SIEVE_MAX);
  return _walkPrimes(limit, Infinity).count;
};

export const primePi = mathTyped('primePi', {
  number: primePiNumber,
  // An exact argument keeps an exact result (#1860).
  ...unaryExactRows(
    'primePi',
    primePiNumber,
    () => true,
    (n) => (n < 2n ? 0n : BigInt(primePiNumber(Number(n)))),
    fractionOf
  ),
});

// =============================================================================
// primeFactors - Prime Factorization
// =============================================================================

/**
 * Return the prime factorization of n as an array of prime factors
 * (with repetition, sorted ascending).
 *
 * @param n - Positive integer >= 2
 * @returns Array of prime factors
 *
 * @example
 * primeFactors(12)  // => [2, 2, 3]
 * primeFactors(60)  // => [2, 2, 3, 5]
 * primeFactors(7)   // => [7]
 */
const primeFactorsNumber = (n: number): number[] => {
  if (n < 2 || !Number.isInteger(n)) {
    throw new Error('primeFactors requires an integer >= 2');
  }
  const factors: number[] = [];
  let m = n;
  for (let d = 2; d * d <= m; d++) {
    while (m % d === 0) {
      factors.push(d);
      m /= d;
    }
  }
  if (m > 1) factors.push(m);
  return factors;
};

export const primeFactors = mathTyped('primeFactors', {
  number: primeFactorsNumber,
  // An exact argument keeps an exact result (#1860).
  ...unaryExactRows(
    'primeFactors',
    primeFactorsNumber,
    (n) => n >= 2n,
    primeFactorsBigInt,
    fractionsOf
  ),
});

// =============================================================================
// divisors - List All Divisors
// =============================================================================

/**
 * Return all positive divisors of n, sorted ascending.
 *
 * @param n - Positive integer
 * @returns Sorted array of divisors
 * @throws RangeError if `sqrt(n)` is above 2000000000
 *
 * @example
 * divisors(12) // => [1, 2, 3, 4, 6, 12]
 * divisors(7)  // => [1, 7]
 */
const divisorsNumber = (n: number): number[] => {
  if (n < 1 || !Number.isInteger(n)) {
    throw new Error('divisors requires a positive integer');
  }
  assertLoopOrder('divisors', 'sqrt(n)', Math.sqrt(n), DIVISOR_LOOP_MAX);
  const small: number[] = [];
  const large: number[] = [];
  for (let i = 1; i * i <= n; i++) {
    if (n % i === 0) {
      small.push(i);
      if (i !== n / i) large.push(n / i);
    }
  }
  return small.concat(large.reverse());
};

export const divisors = mathTyped('divisors', {
  number: divisorsNumber,
  // An exact argument keeps an exact result (#1860).
  ...unaryExactRows('divisors', divisorsNumber, (n) => n >= 1n, divisorsBigInt, fractionsOf),
});

// =============================================================================
// eulerPhi - Euler's Totient Function
// =============================================================================

/**
 * Euler's totient function phi(n): count of integers 1..n coprime to n.
 *
 * @param n - Positive integer
 * @returns phi(n)
 *
 * @example
 * eulerPhi(1)  // => 1
 * eulerPhi(10) // => 4 (1, 3, 7, 9)
 * eulerPhi(12) // => 4 (1, 5, 7, 11)
 */
const eulerPhiNumber = (n: number): number => {
  if (n < 1 || !Number.isInteger(n)) {
    throw new Error('eulerPhi requires a positive integer');
  }
  let result = n;
  let m = n;
  for (let p = 2; p * p <= m; p++) {
    if (m % p === 0) {
      while (m % p === 0) m /= p;
      result -= result / p;
    }
  }
  if (m > 1) result -= result / m;
  return result;
};

export const eulerPhi = mathTyped('eulerPhi', {
  number: eulerPhiNumber,
  // An exact argument keeps an exact result (#1860).
  ...unaryExactRows('eulerPhi', eulerPhiNumber, (n) => n >= 1n, eulerPhiBigInt, fractionOf),
});

// =============================================================================
// divisorSigma - Sum of Powers of Divisors
// =============================================================================

/**
 * Sum of the kth powers of divisors of n: sigma_k(n).
 *
 * sigma_0(n) = number of divisors
 * sigma_1(n) = sum of divisors
 *
 * @param n - Positive integer
 * @param k - Power (non-negative integer, default 1)
 * @returns sigma_k(n)
 *
 * @example
 * divisorSigma(12)     // => 28 (1+2+3+4+6+12)
 * divisorSigma(12, 0)  // => 6 (number of divisors)
 * divisorSigma(12, 2)  // => 210
 *
 * @throws RangeError if `sqrt(n)` is above 2000000000
 */
export const divisorSigma = mathTyped('divisorSigma', {
  number: (n: number): number => {
    return _divisorSigmaImpl(n, 1);
  },
  'number, number': (n: number, k: number): number => {
    return _divisorSigmaImpl(n, k);
  },
  // Exact arguments keep an exact result (#1860): the product formula on the factorization.
  bigint: (n: bigint): bigint => divisorSigmaExact(n, 1n),
  'bigint, bigint': divisorSigmaExact,
  Fraction: (n: Fraction): Fraction =>
    fractionOf(divisorSigmaExact(...exactIntegerPair('divisorSigma', _divisorSigmaImpl, n, 1n))),
  'Fraction, bigint | Fraction': (n: Fraction, k: bigint | Fraction): Fraction =>
    fractionOf(divisorSigmaExact(...exactIntegerPair('divisorSigma', _divisorSigmaImpl, n, k))),
  'bigint, Fraction': (n: bigint, k: Fraction): Fraction =>
    fractionOf(divisorSigmaExact(...exactIntegerPair('divisorSigma', _divisorSigmaImpl, n, k))),
});

/** sigma_k(n) of two bigints, with the checks of the number row. */
function divisorSigmaExact(n: bigint, k: bigint): bigint {
  if (n < 1n || k < 0n) {
    _divisorSigmaImpl(n < 1n ? Number(n) : 1, Number(k));
    throw new RangeError('divisorSigma: the argument is out of the domain');
  }
  return divisorSigmaBigInt(n, k);
}

function _divisorSigmaImpl(n: number, k: number): number {
  if (n < 1 || !Number.isInteger(n)) {
    throw new Error('divisorSigma requires a positive integer');
  }
  assertLoopOrder('divisorSigma', 'sqrt(n)', Math.sqrt(n), DIVISOR_LOOP_MAX);
  if (k < 0 || !Number.isInteger(k)) {
    throw new Error('divisorSigma: k must be a non-negative integer');
  }
  let sum = 0;
  for (let i = 1; i * i <= n; i++) {
    if (n % i === 0) {
      sum += Math.pow(i, k);
      if (i !== n / i) sum += Math.pow(n / i, k);
    }
  }
  return sum;
}

// =============================================================================
// carmichaelLambda - Carmichael Function
// =============================================================================

/**
 * Carmichael function lambda(n): smallest positive integer m such that
 * a^m === 1 (mod n) for all a coprime to n.
 *
 * @param n - Positive integer
 * @returns lambda(n)
 *
 * @example
 * carmichaelLambda(1)  // => 1
 * carmichaelLambda(8)  // => 2
 * carmichaelLambda(15) // => 4
 */
const carmichaelLambdaNumber = (n: number): number => {
  if (n < 1 || !Number.isInteger(n)) {
    throw new Error('carmichaelLambda requires a positive integer');
  }
  if (n === 1) return 1;

  // Factor n into prime powers, compute lambda for each, take LCM
  let m = n;
  let result = 1;
  for (let p = 2; p * p <= m; p++) {
    if (m % p === 0) {
      let pk = 1;
      while (m % p === 0) {
        pk *= p;
        m /= p;
      }
      const lam = _carmichaelPrimePower(p, pk);
      result = _lcm(result, lam);
    }
  }
  if (m > 1) {
    result = _lcm(result, m - 1);
  }
  return result;
};

export const carmichaelLambda = mathTyped('carmichaelLambda', {
  number: carmichaelLambdaNumber,
  // An exact argument keeps an exact result (#1860).
  ...unaryExactRows(
    'carmichaelLambda',
    carmichaelLambdaNumber,
    (n) => n >= 1n,
    carmichaelLambdaBigInt,
    fractionOf
  ),
});

function _carmichaelPrimePower(p: number, pk: number): number {
  if (p === 2) {
    if (pk <= 2) return 1;
    if (pk === 4) return 2;
    // For 2^a with a >= 3: lambda = 2^(a-2)
    return pk / 4;
  }
  // For odd prime p^a: lambda = p^(a-1) * (p-1) = phi(p^a)
  return (pk / p) * (p - 1);
}

function _gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    [a, b] = [b, a % b];
  }
  return a;
}

function _lcm(a: number, b: number): number {
  return (a / _gcd(a, b)) * b;
}

// =============================================================================
// moebiusMu - Mobius Function
// =============================================================================

/**
 * Mobius function mu(n).
 *
 * mu(1) = 1
 * mu(n) = 0 if n has a squared prime factor
 * mu(n) = (-1)^k if n is a product of k distinct primes
 *
 * @param n - Positive integer
 * @returns mu(n): -1, 0, or 1
 *
 * @example
 * moebiusMu(1)  // => 1
 * moebiusMu(6)  // => 1 (6 = 2*3, two distinct primes)
 * moebiusMu(4)  // => 0 (4 = 2^2, squared factor)
 * moebiusMu(30) // => -1 (30 = 2*3*5, three distinct primes)
 */
const moebiusMuNumber = (n: number): number => {
  if (n < 1 || !Number.isInteger(n)) {
    throw new Error('moebiusMu requires a positive integer');
  }
  if (n === 1) return 1;

  let m = n;
  let numFactors = 0;
  for (let p = 2; p * p <= m; p++) {
    if (m % p === 0) {
      m /= p;
      if (m % p === 0) return 0; // squared factor
      numFactors++;
    }
  }
  if (m > 1) numFactors++;
  return numFactors % 2 === 0 ? 1 : -1;
};

export const moebiusMu = mathTyped('moebiusMu', {
  number: moebiusMuNumber,
  // An exact argument keeps an exact result (#1860).
  ...unaryExactRows('moebiusMu', moebiusMuNumber, (n) => n >= 1n, moebiusMuBigInt, fractionOf),
});

// =============================================================================
// jacobiSymbol - Jacobi Symbol (a/n)
// =============================================================================

/**
 * Jacobi symbol (a/n), a generalization of the Legendre symbol.
 *
 * n must be a positive odd integer.
 *
 * @param a - Integer
 * @param n - Positive odd integer
 * @returns -1, 0, or 1
 *
 * @example
 * jacobiSymbol(2, 7)  // => 1
 * jacobiSymbol(5, 21) // => 1
 * jacobiSymbol(7, 15) // => -1
 */
const jacobiSymbolNumber = (a: number, n: number): number => {
  if (n < 1 || !Number.isInteger(n) || n % 2 === 0) {
    throw new Error('jacobiSymbol: n must be a positive odd integer');
  }
  if (!Number.isInteger(a)) {
    throw new Error('jacobiSymbol: a must be an integer');
  }
  if (n === 1) return 1;

  a = ((a % n) + n) % n;
  let result = 1;
  let aa = a;
  let nn = n;

  while (aa !== 0) {
    while (aa % 2 === 0) {
      aa /= 2;
      if (nn % 8 === 3 || nn % 8 === 5) result = -result;
    }
    [aa, nn] = [nn, aa];
    if (aa % 4 === 3 && nn % 4 === 3) result = -result;
    aa = aa % nn;
  }
  return nn === 1 ? result : 0;
};

/** The Jacobi symbol of two bigints, with the checks of the number row. */
function jacobiExact(a: bigint, n: bigint): bigint {
  if (n < 1n || n % 2n === 0n) {
    return refuseLike('jacobiSymbol', (v) => jacobiSymbolNumber(Number(a), v), Number(n));
  }
  return jacobiBigInt(a, n);
}

export const jacobiSymbol = mathTyped('jacobiSymbol', {
  'number, number': jacobiSymbolNumber,
  // Exact arguments keep an exact result (#1860).
  'bigint, bigint': (a: bigint, n: bigint): bigint => jacobiExact(a, n),
  'bigint | Fraction, Fraction': (a: bigint | Fraction, n: Fraction): Fraction =>
    fractionOf(jacobiExact(...exactIntegerPair('jacobiSymbol', jacobiSymbolNumber, a, n))),
  'Fraction, bigint': (a: Fraction, n: bigint): Fraction =>
    fractionOf(jacobiExact(...exactIntegerPair('jacobiSymbol', jacobiSymbolNumber, a, n))),
});

// =============================================================================
// chineseRemainder - Chinese Remainder Theorem
// =============================================================================

/**
 * Solve a system of simultaneous congruences using the Chinese Remainder Theorem.
 *
 * Find x such that x === remainders[i] (mod moduli[i]) for all i.
 * Moduli must be pairwise coprime.
 *
 * @param remainders - Array of remainders
 * @param moduli - Array of moduli (pairwise coprime)
 * @returns Solution x (smallest non-negative)
 *
 * @example
 * chineseRemainder([2, 3, 2], [3, 5, 7]) // => 23
 * // x === 2 (mod 3), x === 3 (mod 5), x === 2 (mod 7)
 */
export const chineseRemainder = mathTyped('chineseRemainder', {
  'Array, Array': (remainders: (number | bigint)[], moduli: (number | bigint)[]): number | bigint =>
    chineseRemainderExact(remainders, moduli),
});

/**
 * The CRT solution, computed exactly on bigints (#1872). The rule of the number-theory helpers: a
 * bigint entry gives the exact bigint; all-number entries give a number when the solution is a
 * safe integer, and a RangeError that asks for bigints otherwise (before, the double arithmetic
 * lost digits silently once the product of the moduli passed 2^53).
 */
function chineseRemainderExact(
  remainders: (number | bigint)[],
  moduli: (number | bigint)[]
): number | bigint {
  if (remainders.length !== moduli.length) {
    throw new Error('chineseRemainder: remainders and moduli must have same length');
  }
  if (remainders.length === 0) {
    throw new Error('chineseRemainder: arrays must be non-empty');
  }
  let anyBigint = false;
  const big = (v: number | bigint, what: string): bigint => {
    if (typeof v === 'bigint') {
      anyBigint = true;
      return v;
    }
    if (!Number.isInteger(v)) throw new Error(`chineseRemainder: ${what} must be integers`);
    return BigInt(v);
  };
  const r = remainders.map((v) => big(v, 'remainders'));
  const m = moduli.map((v) => {
    const b = big(v, 'moduli');
    if (b < 1n) throw new Error('chineseRemainder: moduli must be positive integers');
    return b;
  });
  let M = 1n;
  for (const mi of m) M *= mi;
  let x = 0n;
  for (let i = 0; i < m.length; i++) {
    const Mi = M / m[i];
    const yi = modInverseBigInt(Mi % m[i], m[i]);
    if (yi === undefined) throw new Error('chineseRemainder: moduli must be pairwise coprime');
    x += r[i] * Mi * yi;
  }
  x = ((x % M) + M) % M;
  if (anyBigint) return x;
  if (x > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new RangeError(
      `chineseRemainder: the solution ${x} is above 2^53 - 1; pass bigints for an exact bigint`
    );
  }
  return Number(x);
}

/** a^-1 mod m for 0 ≤ a < m, or `undefined` when gcd(a, m) ≠ 1. */
function modInverseBigInt(a: bigint, m: bigint): bigint | undefined {
  if (m === 1n) return 0n;
  let [oldR, r] = [a, m];
  let [oldS, s] = [1n, 0n];
  while (r !== 0n) {
    const q = oldR / r;
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
  }
  if (oldR !== 1n) return undefined;
  return ((oldS % m) + m) % m;
}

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
