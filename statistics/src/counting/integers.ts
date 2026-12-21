/**
 * Exact integer kernels for the combinatorics functions (#1860).
 *
 * An exact input keeps an exact result: a bigint argument gives a bigint, and an integer Fraction
 * argument gives a Fraction, at every size. The number rows of the public functions keep their
 * own implementations; these kernels serve only the bigint and Fraction rows. Every kernel is a
 * pure function of bigints. The callers check the domain first, so that an argument out of the
 * domain throws the error of the number row.
 *
 * Costs: a factorial-sized product is a balanced product tree (`rangeProductBigInt`), so n! costs
 * about the time of a few multiplications of numbers of n log2(n) bits. A linear recurrence on
 * growing integers costs O(n^2 log n) bit operations. Each kernel bounds its argument (the limits
 * below) and throws a RangeError above it, instead of running for minutes.
 *
 * Not exported from the package barrel.
 */
import { Fraction } from '@danielsimonjr/mathts-core';
import { assertLoopOrder } from '@danielsimonjr/mathts-core/internal';
import { rangeProductBigInt } from './bigint-binomial.js';

/**
 * Largest n of an exact product of about n factors (n!, n!!, a rising or falling factorial):
 * 10^6! has 5.6 million digits and takes about one second.
 */
const EXACT_PRODUCT_MAX = 1_000_000;

/**
 * Largest n of the exact subfactorial: the recurrence multiplies n times a value that grows like
 * n!, so the cost is quadratic in n (3 * 10^4 takes about half a second, 10^5 about six seconds).
 */
const EXACT_RECURRENCE_MAX = 30_000;

/**
 * Largest n of the exact partition number: n^1.5 additions of values of about 2.6 sqrt(n) digits
 * (10^5 takes about one second).
 */
const EXACT_PARTITIONS_MAX = 100_000;

/**
 * Largest n of the exact harmonic number: its numerator and denominator have about 0.43 n digits,
 * and reducing the binary-splitting quotient is quadratic in that size.
 */
const EXACT_HARMONIC_MAX = 10_000;

/** Largest n of an exact Fibonacci or Lucas number (F(n) has 0.694 n bits). */
const EXACT_FIBONACCI_MAX = 10_000_000;

// =============================================================================
// Exact arguments
// =============================================================================

/** The integer of a Fraction with denominator 1, or `undefined` for a non-integer Fraction. */
export function integerOfFraction(value: Fraction): bigint | undefined {
  return value.denominator === 1n ? value.numerator : undefined;
}

/** A bigint as an exact Fraction. */
export function fractionOf(value: bigint): Fraction {
  return new Fraction(value, 1n);
}

/** Each bigint of a list as an exact Fraction. */
export function fractionsOf(values: readonly bigint[]): Fraction[] {
  return values.map(fractionOf);
}

// =============================================================================
// Correctly rounded numbers of exact integers (#1872)
// =============================================================================

/**
 * The values of an exact integer sequence a(0), a(1), … as numbers, each the correctly rounded
 * double of the exact bigint (`Number(bigint)` rounds to nearest, ties to even, and gives Infinity
 * beyond the range), up to the last finite one. `first` holds the start values and `next(i, a)`
 * computes a(i) from the earlier ones. A number row then returns the correctly rounded value of
 * the exact integer at every argument, where the double arithmetic of the old rows rounded at
 * every step (#1872: `catalan(35)`, `fibonacci(83)`, `subfactorial(20)`, … were off).
 */
export function exactNumberTable(
  first: readonly bigint[],
  next: (i: number, a: bigint[]) => bigint
): number[] {
  const exact = [...first];
  const out = first.map((v) => Number(v));
  for (let i = first.length; ; i++) {
    const v = next(i, exact);
    const x = Number(v);
    if (x === Infinity) return out;
    exact.push(v);
    out.push(x);
  }
}

/**
 * A lazily built {@link exactNumberTable}: the returned function gives a(n), or Infinity past the
 * last finite value.
 */
export function lazyExactNumbers(
  first: readonly bigint[],
  next: (i: number, a: bigint[]) => bigint
): (n: number) => number {
  let table: number[] | undefined;
  return (n: number): number => {
    table ??= exactNumberTable(first, next);
    return n < table.length ? table[n] : Infinity;
  };
}

// =============================================================================
// Products and sequences
// =============================================================================

/** The product f(lo) * f(lo + 1) * ... * f(hi) as a balanced tree: 1 when hi < lo. */
function productTreeBigInt(lo: number, hi: number, f: (i: number) => bigint): bigint {
  if (hi < lo) return 1n;
  if (hi === lo) return f(lo);
  const mid = lo + Math.floor((hi - lo) / 2);
  return productTreeBigInt(lo, mid, f) * productTreeBigInt(mid + 1, hi, f);
}

/**
 * n! for a non-negative bigint n.
 * @throws RangeError when n is above {@link EXACT_PRODUCT_MAX}
 */
export function factorialBigInt(fn: string, n: bigint): bigint {
  assertLoopOrder(fn, 'n', Number(n), EXACT_PRODUCT_MAX);
  return n < 2n ? 1n : rangeProductBigInt(2n, n);
}

/**
 * The falling product n * (n - 1) * ... * (n - k + 1) of k factors, for 0 <= k.
 * @throws RangeError when k is above {@link EXACT_PRODUCT_MAX}
 */
export function fallingProductBigInt(fn: string, n: bigint, k: bigint): bigint {
  assertLoopOrder(fn, 'k', Number(k), EXACT_PRODUCT_MAX);
  return k === 0n ? 1n : rangeProductBigInt(n - k + 1n, n);
}

/**
 * The double factorial n!! for n >= -1: 1 for n <= 0.
 * @throws RangeError when n is above 2 * {@link EXACT_PRODUCT_MAX}
 */
export function doubleFactorialBigInt(n: bigint): bigint {
  assertLoopOrder('doubleFactorial', 'n', Number(n), 2 * EXACT_PRODUCT_MAX);
  if (n <= 0n) return 1n;
  const count = Number(n / 2n);
  const first = n % 2n === 0n ? 2n : 1n;
  // n!! = first * (first + 2) * ... * n: count + 1 factors when n is odd, count when even.
  const terms = n % 2n === 0n ? count : count + 1;
  return productTreeBigInt(0, terms - 1, (i) => first + 2n * BigInt(i));
}

/**
 * The subfactorial !n for n >= 0 (the derangements of n elements): !n = n * !(n - 1) + (-1)^n.
 * @throws RangeError when n is above {@link EXACT_RECURRENCE_MAX}
 */
export function subfactorialBigInt(n: bigint): bigint {
  assertLoopOrder('subfactorial', 'n', Number(n), EXACT_RECURRENCE_MAX);
  let d = 1n; // !0
  const count = Number(n);
  for (let m = 1; m <= count; m++) d = BigInt(m) * d + (m % 2 === 0 ? 1n : -1n);
  return d;
}

/** [F(n), F(n + 1)] by fast doubling on bigints, for n >= 0. */
function fibonacciPairBigInt(n: bigint): [bigint, bigint] {
  let a = 0n;
  let b = 1n;
  for (const bit of n.toString(2)) {
    const c = a * (2n * b - a);
    const d = a * a + b * b;
    if (bit === '1') {
      a = d;
      b = c + d;
    } else {
      a = c;
      b = d;
    }
  }
  return [a, b];
}

/**
 * The Fibonacci number F(n) for n >= 0.
 * @throws RangeError when n is above {@link EXACT_FIBONACCI_MAX}
 */
export function fibonacciBigInt(fn: string, n: bigint): bigint {
  assertLoopOrder(fn, 'n', Number(n), EXACT_FIBONACCI_MAX);
  return fibonacciPairBigInt(n)[0];
}

/**
 * The Lucas number L(n) = 2 F(n + 1) - F(n) for n >= 0.
 * @throws RangeError when n is above {@link EXACT_FIBONACCI_MAX}
 */
export function lucasBigInt(fn: string, n: bigint): bigint {
  assertLoopOrder(fn, 'n', Number(n), EXACT_FIBONACCI_MAX);
  const [f, f1] = fibonacciPairBigInt(n);
  return 2n * f1 - f;
}

/**
 * The partition number p(n) for n >= 0 by Euler's pentagonal recurrence
 * p(m) = sum_{k >= 1} (-1)^(k+1) [p(m - k(3k-1)/2) + p(m - k(3k+1)/2)], O(n^1.5) additions.
 * @throws RangeError when n is above {@link EXACT_PARTITIONS_MAX}
 */
export function partitionsBigInt(n: bigint): bigint {
  assertLoopOrder('partitions', 'n', Number(n), EXACT_PARTITIONS_MAX);
  const count = Number(n);
  const p: bigint[] = [1n];
  for (let m = 1; m <= count; m++) {
    let sum = 0n;
    for (let k = 1; ; k++) {
      const g1 = (k * (3 * k - 1)) / 2;
      if (g1 > m) break;
      const g2 = (k * (3 * k + 1)) / 2;
      const term = p[m - g1] + (g2 <= m ? p[m - g2] : 0n);
      sum = k % 2 === 1 ? sum + term : sum - term;
    }
    p.push(sum);
  }
  return p[count];
}

/**
 * Largest number of table cells of an exact Stirling number of the second kind (#1872): the band
 * of the recurrence holds n · min(k, n − k + 1) cells of values up to S(n, k) ≤ k^n. 10^6 cells
 * of about 10^4 bits take about a second; before, `stirlingS2(3000n, 1500n)` ran 2.3 s unbounded.
 */
export const STIRLING_EXACT_MAX_CELLS = 1_000_000;

/**
 * S(n, k), the Stirling number of the second kind, for 0 ≤ k ≤ n, by the recurrence
 * S(m, j) = j·S(m − 1, j) + S(m − 1, j − 1) on the band of the table that S(n, k) depends on
 * (j from k − (n − m) to k), n · min(k, n − k + 1) cells.
 * @throws RangeError above {@link STIRLING_EXACT_MAX_CELLS} cells
 */
export function stirlingS2BigInt(n: bigint, k: bigint): bigint {
  if (k === 0n) return n === 0n ? 1n : 0n;
  if (k === n || k === 1n) return 1n;
  const nn = Number(n);
  const kk = Number(k);
  assertLoopOrder(
    'stirlingS2',
    'n * min(k, n - k + 1)',
    nn * Math.min(kk, nn - kk + 1),
    STIRLING_EXACT_MAX_CELLS
  );
  // s[j] = S(m, j), updated in place row by row with j descending (so s[j − 1] still holds
  // S(m − 1, j − 1)); only the band is written. S(m, 0) = 0 for m ≥ 1.
  const s: bigint[] = new Array<bigint>(kk + 1).fill(0n);
  s[0] = 1n;
  for (let m = 1; m <= nn; m++) {
    const lo = Math.max(1, kk - (nn - m));
    const hi = Math.min(m, kk);
    for (let j = hi; j >= lo; j--) s[j] = BigInt(j) * s[j] + s[j - 1];
    s[0] = 0n;
  }
  return s[kk];
}

/**
 * The harmonic number H(n) = 1 + 1/2 + ... + 1/n for n >= 1 as an exact Fraction, summed by
 * binary splitting (each half gives a numerator and a denominator).
 * @throws RangeError when n is above {@link EXACT_HARMONIC_MAX}
 */
export function harmonicFraction(n: bigint): Fraction {
  assertLoopOrder('harmonicNumber', 'n', Number(n), EXACT_HARMONIC_MAX);
  const split = (lo: number, hi: number): [bigint, bigint] => {
    if (lo === hi) return [1n, BigInt(lo)];
    const mid = lo + Math.floor((hi - lo) / 2);
    const [p1, q1] = split(lo, mid);
    const [p2, q2] = split(mid + 1, hi);
    return [p1 * q2 + p2 * q1, q1 * q2];
  };
  const [p, q] = split(1, Number(n));
  return new Fraction(p, q);
}

/**
 * The rising factorial x (x + 1) ... (x + n - 1) of a rational x = p / q, as an exact Fraction.
 * @throws RangeError when n is above {@link EXACT_PRODUCT_MAX}
 */
export function risingFactorialFraction(x: Fraction, n: bigint): Fraction {
  assertLoopOrder('risingFactorial', 'n', Number(n), EXACT_PRODUCT_MAX);
  const p = x.numerator;
  const q = x.denominator;
  const top = productTreeBigInt(0, Number(n) - 1, (i) => p + BigInt(i) * q);
  return new Fraction(top, q ** n);
}

/**
 * The falling factorial x (x - 1) ... (x - n + 1) of a rational x = p / q, as an exact Fraction.
 * @throws RangeError when n is above {@link EXACT_PRODUCT_MAX}
 */
export function fallingFactorialFraction(x: Fraction, n: bigint): Fraction {
  assertLoopOrder('fallingFactorial', 'n', Number(n), EXACT_PRODUCT_MAX);
  const p = x.numerator;
  const q = x.denominator;
  const top = productTreeBigInt(0, Number(n) - 1, (i) => p - BigInt(i) * q);
  return new Fraction(top, q ** n);
}

// =============================================================================
// Rows of the public functions
// =============================================================================

/**
 * Throw the domain error of a number row for an exact argument that the exact row does not take,
 * so that a bigint or a Fraction out of the domain fails as the number does.
 * @throws whatever the number row throws; a RangeError if it returns
 */
export function refuseLike(
  fn: string,
  numberRow: (value: number) => unknown,
  value: number
): never {
  numberRow(value);
  throw new RangeError(`${fn}: the argument ${value} is out of the domain`);
}

/**
 * The bigint and Fraction rows of a unary function on the integers: a bigint in the domain takes
 * the exact kernel, an integer Fraction takes it too and gives Fraction values, and every other
 * exact argument goes to the number row, which throws its domain error.
 *
 * @param fn - The public name, for the errors.
 * @param numberRow - The number implementation, which rejects the arguments out of the domain.
 * @param inDomain - True for the integers the exact kernel accepts.
 * @param exact - The exact kernel.
 * @param asFraction - The kernel result as Fraction values.
 */
export function unaryExactRows<B, F>(
  fn: string,
  numberRow: (value: number) => unknown,
  inDomain: (n: bigint) => boolean,
  exact: (n: bigint) => B,
  asFraction: (value: B) => F
): { bigint: (n: bigint) => B; Fraction: (n: Fraction) => F } {
  const bigintRow = (n: bigint): B =>
    inDomain(n) ? exact(n) : refuseLike(fn, numberRow, Number(n));
  return {
    bigint: bigintRow,
    Fraction: (n: Fraction): F => {
      const integer = integerOfFraction(n);
      return integer === undefined
        ? refuseLike(fn, numberRow, n.valueOf())
        : asFraction(bigintRow(integer));
    },
  };
}
