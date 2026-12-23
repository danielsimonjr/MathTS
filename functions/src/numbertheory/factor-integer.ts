/**
 * Wolfram forms of the prime factorization and of the divisor function (#1712):
 * `FactorInteger` as `[prime, exponent]` pairs and `DivisorSigma[k, n]`.
 *
 * @packageDocumentation
 */
import { isBigNumber, isFraction, type BigNumber, type Fraction } from '@danielsimonjr/mathts-core';
import { factorizeBigInt } from '../combinatorics/integers.js';
import { divisorSigma } from '../typed/combinatorics.js';

type SignedFactors = Array<[bigint, number]>;

/** `[prime, exponent]` pairs of `num / den`, with the unit pair of Wolfram for 0, 1 and -1. */
function rationalFactors(num: bigint, den: bigint): SignedFactors {
  if (num === 0n) return [[0n, 1]];
  const out: SignedFactors = factorizeBigInt('factorInteger', num < 0n ? -num : num);
  // num and den are coprime, so no prime is in both lists.
  if (den > 1n) {
    for (const [p, e] of factorizeBigInt('factorInteger', den)) out.push([p, -e]);
    out.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  }
  if (num < 0n) out.unshift([-1n, 1]);
  return out.length === 0 ? [[1n, 1]] : out;
}

/**
 * Prime factorization as a list of `[prime, exponent]` pairs with ascending primes, as Wolfram
 * `FactorInteger`. (`primeFactors` gives the flat list with repetition.)
 *
 * The product of `prime ** exponent` over the pairs is `n`. A negative `n` has the first pair
 * `[-1, 1]`, a Fraction has negative exponents for the primes of its denominator, and the units
 * give `[[0, 1]]`, `[[1, 1]]` and `[[-1, 1]]`.
 *
 * @param n - Integer as a number (safe integer), bigint or BigNumber, or an exact Fraction
 * @returns Pairs of numbers for a number; for the exact types the prime is a bigint
 * @throws TypeError when `n` has another type
 * @throws RangeError when `n` is not an integer, or is a number above 2^53 - 1 in magnitude
 *
 * @example
 * factorInteger(360); // [[2, 3], [3, 2], [5, 1]]
 * factorInteger(-12); // [[-1, 1], [2, 2], [3, 1]]
 * factorInteger(360n); // [[2n, 3], [3n, 2], [5n, 1]]
 */
export function factorInteger(n: number): Array<[number, number]>;
export function factorInteger(n: bigint | Fraction | BigNumber): Array<[bigint, number]>;
export function factorInteger(
  n: number | bigint | Fraction | BigNumber
): Array<[number, number]> | Array<[bigint, number]> {
  if (typeof n === 'number') {
    if (!Number.isSafeInteger(n)) {
      throw new RangeError(
        `factorInteger: n must be a safe integer (got ${n}); pass a larger integer as a bigint`
      );
    }
    return rationalFactors(BigInt(n), 1n).map(([p, e]): [number, number] => [Number(p), e]);
  }
  if (typeof n === 'bigint') return rationalFactors(n, 1n);
  if (isFraction(n)) return rationalFactors(n.numerator, n.denominator);
  if (isBigNumber(n)) {
    if (!n.isInteger()) throw new RangeError('factorInteger: n must be an integer');
    return rationalFactors(BigInt(n.toFixed(0)), 1n);
  }
  throw new TypeError('factorInteger: n must be a number, bigint, BigNumber or Fraction');
}

/**
 * Divisor function with the argument order of Wolfram `DivisorSigma[k, n]`: the sum of the
 * `k`-th powers of the divisors of `n`.
 *
 * `DivisorSigma(k, n)` is `divisorSigma(n, k)`; the MathTS name keeps `n` first and has the
 * default `k = 1`.
 *
 * @param k - Power (non-negative integer)
 * @param n - Positive integer
 * @returns sigma_k(n), in the numeric type of the arguments (NaN for a NaN argument)
 *
 * @example
 * DivisorSigma(1, 6); // 12
 * DivisorSigma(2, 12); // 210
 */
export function DivisorSigma(k: number, n: number): number;
export function DivisorSigma(k: bigint, n: bigint): bigint;
export function DivisorSigma(k: number | bigint, n: number | bigint): number | bigint {
  if (n === undefined) throw new TypeError('DivisorSigma: expected two arguments (k, n)');
  if (Number.isNaN(k) || Number.isNaN(n)) return Number.NaN;
  return divisorSigma(n, k) as number | bigint;
}
