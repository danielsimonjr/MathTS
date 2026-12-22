import { assertLoopOrder, gcdBigInt } from '@danielsimonjr/mathts-core/internal';
import { isPrimeBigInt } from '../numbertheory/isPrime.js';

export {
  integerOfFraction,
  fractionOf,
  fractionsOf,
  exactNumberTable,
  lazyExactNumbers,
  factorialBigInt,
  fallingProductBigInt,
  doubleFactorialBigInt,
  subfactorialBigInt,
  fibonacciBigInt,
  lucasBigInt,
  partitionsBigInt,
  STIRLING_EXACT_MAX_CELLS,
  stirlingS2BigInt,
  harmonicFraction,
  risingFactorialFraction,
  fallingFactorialFraction,
  refuseLike,
  unaryExactRows,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

/** Largest number of bits of an exact power (p^k in divisorSigma). */
const EXACT_POWER_BITS_MAX = 1 << 25;

/** Largest number of Pollard rho steps spent on one composite factor. */
const POLLARD_STEPS_MAX = 10_000_000;

/** Largest divisor count of an exact divisor list. */
const DIVISOR_COUNT_MAX = 10_000_000;

/** The bit length of |n| (0 for 0). */
function bitLength(n: bigint): number {
  return (n < 0n ? -n : n).toString(2).length - (n === 0n ? 1 : 0);
}

// =============================================================================
// Factorization
// =============================================================================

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
 * The prime factorization of `n >= 1` as a sorted list of `[prime, exponent]` pairs (empty for 1).
 * Trial division by the primes below 1000, then Miller-Rabin and Pollard's rho.
 *
 * @param fn - Caller function name for error messages
 * @param n - Positive integer to factorize
 * @returns Sorted `[prime, exponent]` pairs
 * @throws RangeError when a composite factor resists {@link POLLARD_STEPS_MAX} rho steps
 */
export function factorizeBigInt(fn: string, n: bigint): Array<[bigint, number]> {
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
