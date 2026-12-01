/**
 * Exact integer kernels for the combinatorics and number-theory functions (#1860).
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
import { Fraction, mathTyped } from '@danielsimonjr/mathts-core';
import type { ReferToSelf } from '@danielsimonjr/mathts-core';
import { assertLoopOrder } from '../utils/limits.js';
import { rangeProductBigInt } from '../probability/bigint-binomial.js';
import { isPrimeBigInt } from '../utils/isPrime.js';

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

/** Largest number of bits of an exact power (p^k in divisorSigma). */
const EXACT_POWER_BITS_MAX = 1 << 25;

/** Largest number of Pollard rho steps spent on one composite factor. */
const POLLARD_STEPS_MAX = 10_000_000;

/** Largest divisor count of an exact divisor list. */
const DIVISOR_COUNT_MAX = 10_000_000;

// =============================================================================
// Exact arguments
// =============================================================================

/** The integer of a Fraction with denominator 1, or `undefined` for a non-integer Fraction. */
export function integerOfFraction(value: Fraction): bigint | undefined {
  return value.denominator === 1n ? value.numerator : undefined;
}

/**
 * The row that sends a Fraction argument of a real transcendental function to its number row
 * (#1872): exp, log, sin, … of a rational are irrational in general, so the number is the honest
 * result. Before, a Fraction took the Fraction→Complex conversion and `exp(fraction(0))` was the
 * Complex 1. The number row keeps its own rules (a negative argument of `log`, `predictable`).
 */
export function fractionAsNumberRow(): { Fraction: ReferToSelf } {
  return {
    Fraction: mathTyped.referToSelf(
      (self) =>
        (x: Fraction): unknown =>
          (self as unknown as (v: number) => unknown)(x.valueOf())
    ),
  };
}

/** A bigint as an exact Fraction. */
export function fractionOf(value: bigint): Fraction {
  return new Fraction(value, 1n);
}

/** Each bigint of a list as an exact Fraction. */
export function fractionsOf(values: readonly bigint[]): Fraction[] {
  return values.map(fractionOf);
}

/** The bit length of |n| (0 for 0). */
function bitLength(n: bigint): number {
  return (n < 0n ? -n : n).toString(2).length - (n === 0n ? 1 : 0);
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
// Factorization
// =============================================================================

/** gcd of two non-negative bigints. */
function gcdBigInt(a: bigint, b: bigint): bigint {
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

/** True when n >= 2 is prime: trial division below 2^32, else the Miller-Rabin test. */
export function isPrimeExact(n: bigint): boolean {
  if (n < 2n) return false;
  if (n < 4n) return true;
  if (n % 2n === 0n || n % 3n === 0n) return false;
  if (n < 1n << 32n) {
    const x = Number(n);
    for (let i = 5; i * i <= x; i += 6) if (x % i === 0 || x % (i + 2) === 0) return false;
    return true;
  }
  return isPrimeBigInt(n);
}

/**
 * A non-trivial factor of an odd composite n, by Pollard's rho with Brent's cycle detection and
 * batched gcds. The polynomial x^2 + c runs with c = 1, 2, ... until a factor appears, so the
 * search is deterministic.
 * @throws RangeError when no factor appears within {@link POLLARD_STEPS_MAX} steps
 */
function pollardBrent(fn: string, n: bigint): bigint {
  let steps = 0;
  for (let c = 1n; ; c++) {
    let y = 2n;
    let g = 1n;
    let q = 1n;
    let x = y;
    let ys = y;
    let r = 1;
    const m = 128;
    while (g === 1n) {
      x = y;
      for (let i = 0; i < r; i++) y = (y * y + c) % n;
      let k = 0;
      while (k < r && g === 1n) {
        ys = y;
        const limit = Math.min(m, r - k);
        for (let i = 0; i < limit; i++) {
          y = (y * y + c) % n;
          q = (q * (x > y ? x - y : y - x)) % n;
        }
        g = gcdBigInt(q, n);
        k += m;
        steps += limit;
        if (steps > POLLARD_STEPS_MAX) {
          throw new RangeError(
            `${fn}: no factor of ${n} found within ${POLLARD_STEPS_MAX} steps of Pollard's rho`
          );
        }
      }
      r *= 2;
    }
    if (g === n) {
      // The batch overshot: step one at a time from the saved point.
      do {
        ys = (ys * ys + c) % n;
        g = gcdBigInt(x > ys ? x - ys : ys - x, n);
      } while (g === 1n);
    }
    if (g !== n) return g;
  }
}

/** Small primes for the trial division that precedes Pollard's rho. */
const TRIAL_PRIMES: readonly bigint[] = (() => {
  const out: bigint[] = [];
  for (let i = 2; i < 1000; i++) {
    let prime = true;
    for (let j = 2; j * j <= i; j++) {
      if (i % j === 0) {
        prime = false;
        break;
      }
    }
    if (prime) out.push(BigInt(i));
  }
  return out;
})();

/**
 * The prime factorization of n >= 1 as a sorted list of [prime, exponent] pairs (empty for 1).
 * Trial division by the primes below 1000, then Miller-Rabin and Pollard's rho.
 * @throws RangeError when a composite factor resists {@link POLLARD_STEPS_MAX} rho steps
 */
function factorizeBigInt(fn: string, n: bigint): Array<[bigint, number]> {
  const counts = new Map<bigint, number>();
  const add = (p: bigint): void => {
    counts.set(p, (counts.get(p) ?? 0) + 1);
  };
  let m = n;
  for (const p of TRIAL_PRIMES) {
    if (p * p > m) break;
    while (m % p === 0n) {
      add(p);
      m /= p;
    }
  }
  const pending: bigint[] = m > 1n ? [m] : [];
  while (pending.length > 0) {
    const f = pending.pop() as bigint;
    if (isPrimeExact(f)) {
      add(f);
      continue;
    }
    const d = pollardBrent(fn, f);
    pending.push(d, f / d);
  }
  return [...counts.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

/** The prime factors of n >= 2 with repetition, ascending. */
export function primeFactorsBigInt(n: bigint): bigint[] {
  const out: bigint[] = [];
  for (const [p, e] of factorizeBigInt('primeFactors', n)) for (let i = 0; i < e; i++) out.push(p);
  return out;
}

/**
 * The positive divisors of n >= 1, ascending.
 * @throws RangeError when n has more than {@link DIVISOR_COUNT_MAX} divisors
 */
export function divisorsBigInt(n: bigint): bigint[] {
  const factors = factorizeBigInt('divisors', n);
  const count = factors.reduce((acc, [, e]) => acc * (e + 1), 1);
  assertLoopOrder('divisors', 'the number of divisors', count, DIVISOR_COUNT_MAX);
  let out: bigint[] = [1n];
  for (const [p, e] of factors) {
    const next: bigint[] = [];
    for (const d of out) {
      let pk = 1n;
      for (let i = 0; i <= e; i++) {
        next.push(d * pk);
        pk *= p;
      }
    }
    out = next;
  }
  return out.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/**
 * sigma_k(n) = sum of d^k over the divisors d of n >= 1, for k >= 0, by the product formula
 * prod_p (p^(k(e+1)) - 1) / (p^k - 1) (and prod_p (e + 1) for k = 0).
 * @throws RangeError when the result would have more than 2^25 bits
 */
export function divisorSigmaBigInt(n: bigint, k: bigint): bigint {
  assertLoopOrder('divisorSigma', 'k * log2(n)', Number(k) * bitLength(n), EXACT_POWER_BITS_MAX);
  let result = 1n;
  for (const [p, e] of factorizeBigInt('divisorSigma', n)) {
    if (k === 0n) {
      result *= BigInt(e + 1);
    } else {
      const pk = p ** k;
      result *= (pk ** BigInt(e + 1) - 1n) / (pk - 1n);
    }
  }
  return result;
}

/** Euler's totient phi(n) for n >= 1. */
export function eulerPhiBigInt(n: bigint): bigint {
  let result = n;
  for (const [p] of factorizeBigInt('eulerPhi', n)) result = (result / p) * (p - 1n);
  return result;
}

/** The Carmichael function lambda(n) for n >= 1: the lcm of lambda(p^e) over the prime powers. */
export function carmichaelLambdaBigInt(n: bigint): bigint {
  let result = 1n;
  for (const [p, e] of factorizeBigInt('carmichaelLambda', n)) {
    const pe1 = p ** BigInt(e - 1);
    const lam = p === 2n ? (e <= 2 ? pe1 : pe1 / 2n) : pe1 * (p - 1n);
    result = (result / gcdBigInt(result, lam)) * lam;
  }
  return result;
}

/** The Moebius function mu(n) for n >= 1: 0 with a squared prime factor, else (-1)^(primes). */
export function moebiusMuBigInt(n: bigint): bigint {
  const factors = factorizeBigInt('moebiusMu', n);
  if (factors.some(([, e]) => e > 1)) return 0n;
  return factors.length % 2 === 0 ? 1n : -1n;
}

/** The smallest prime strictly above n (n >= 0). */
export function nextPrimeBigInt(n: bigint): bigint {
  if (n < 2n) return 2n;
  let candidate = n + 1n;
  if (candidate % 2n === 0n) candidate += 1n;
  while (!isPrimeExact(candidate)) candidate += 2n;
  return candidate;
}

/** The Jacobi symbol (a / n) for an odd n >= 1. */
export function jacobiBigInt(a: bigint, n: bigint): bigint {
  let aa = ((a % n) + n) % n;
  let nn = n;
  let result = 1n;
  while (aa !== 0n) {
    while (aa % 2n === 0n) {
      aa /= 2n;
      const r = nn % 8n;
      if (r === 3n || r === 5n) result = -result;
    }
    [aa, nn] = [nn, aa];
    if (aa % 4n === 3n && nn % 4n === 3n) result = -result;
    aa %= nn;
  }
  return nn === 1n ? result : 0n;
}

/** The digits of n >= 0 in base b >= 2, most significant first ([0] for 0). */
export function integerDigitsBigInt(n: bigint, base: bigint): bigint[] {
  if (n === 0n) return [0n];
  const out: bigint[] = [];
  let m = n;
  while (m > 0n) {
    out.push(m % base);
    m /= base;
  }
  return out.reverse();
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
