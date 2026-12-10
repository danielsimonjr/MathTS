/**
 * #1872 item 8: the plain number-theory helpers accept bigints and stay exact.
 *
 * Rule of the family: a bigint argument gives the exact bigint; all-number arguments give a
 * number, and a number result is only returned when it is exact (`chineseRemainder` throws a
 * RangeError that asks for bigints when the solution is above 2^53 − 1). Expected values are
 * checked independently: the congruences themselves, the decimal digits of the string form, and
 * Euclid's perfect numbers 2^(p−1)(2^p − 1) for the Mersenne primes p = 31, 61.
 */
import { describe, expect, it } from 'vitest';
import { chineseRemainder } from '../src/index.js';
import { digitSum, isPerfect } from '../src/native/numbertheory/arithmetic-functions.js';
import { modPow } from '../src/native/numbertheory/modular.js';

describe('chineseRemainder', () => {
  it('is exact for bigints whose moduli multiply past 2^53 (before: silently wrong)', () => {
    const moduli = [1000003n, 1000033n, 1000037n, 1000039n];
    const remainders = [5n, 77n, 123456n, 999999n];
    const x = chineseRemainder(remainders, moduli) as bigint;
    expect(typeof x).toBe('bigint');
    const M = moduli.reduce((a, b) => a * b, 1n);
    expect(x >= 0n && x < M).toBe(true);
    moduli.forEach((m, i) => expect(x % m).toBe(remainders[i]));
  });

  it('gives a number for numbers when the solution is a safe integer', () => {
    expect(chineseRemainder([2, 3, 2], [3, 5, 7])).toBe(23);
  });

  it('throws a RangeError for numbers whose solution is above 2^53 - 1', () => {
    expect(() =>
      chineseRemainder([5, 77, 123456, 999999], [1000003, 1000033, 1000037, 1000039])
    ).toThrow(/pass bigints/);
  });
});

describe('digitSum, isPerfect, modPow', () => {
  it('digitSum of a bigint is the exact bigint', () => {
    const n = 7n ** 200n;
    const expected = [...n.toString()].reduce((s, d) => s + BigInt(d), 0n);
    expect(digitSum(n)).toBe(expected);
    expect(digitSum(12345)).toBe(15);
  });

  it('isPerfect accepts bigints (Euclid: 2^(p-1)(2^p - 1) for Mersenne primes p)', () => {
    for (const p of [31n, 61n]) {
      const perfect = 2n ** (p - 1n) * (2n ** p - 1n);
      expect(isPerfect(perfect)).toBe(true);
      expect(isPerfect(perfect + 2n)).toBe(false);
    }
    expect(isPerfect(28)).toBe(true);
  });

  it('modPow: numbers give a number, a bigint argument a bigint', () => {
    let naive = 1;
    for (let i = 0; i < 10; i++) naive = (naive * 2) % 1000;
    expect(modPow(2, 10, 1000)).toBe(naive);
    expect(modPow(2n, 10, 1000)).toBe(24n);
    // (2^127 − 1) is prime, so 3^(p − 1) ≡ 1 (mod p) by Fermat.
    const p = 2n ** 127n - 1n;
    expect(modPow(3n, p - 1n, p)).toBe(1n);
  });
});
