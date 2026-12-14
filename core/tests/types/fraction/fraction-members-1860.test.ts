import { describe, it, expect } from 'vitest';
import { Fraction } from '../../../src/index.js';

/**
 * #1860 (native parity work package 9): the `Fraction` members that mathjs (fraction.js 5) has
 * and the native class lacked: `divisible`, `roundTo` and `log`. Every result is checked as an
 * exact rational (numerator and denominator as bigints), never through a float.
 */
const q = (n: bigint | number, d: bigint | number = 1n): Fraction =>
  new Fraction(BigInt(n), BigInt(d));

function expectExact(actual: Fraction | null, n: bigint, d: bigint = 1n): void {
  expect(actual).not.toBeNull();
  expect([actual?.numerator, actual?.denominator]).toEqual([n, d]);
}

describe('Fraction#divisible (#1860)', () => {
  it('is true exactly when the quotient is an integer', () => {
    expect(q(3, 2).divisible(q(1, 2))).toBe(true);
    expect(q(1, 2).divisible(q(1, 3))).toBe(false); // 3/2
    expect(q(7, 3).divisible(q(7, 6))).toBe(true); // 2
    expect(q(98, 5).divisible(q(3, 2))).toBe(false); // fraction.js example: 19.6 / 1.5
  });

  it('ignores the signs of both operands', () => {
    expect(q(-3, 2).divisible(q(1, 2))).toBe(true);
    expect(q(3, 2).divisible(q(-1, 2))).toBe(true);
    expect(q(-3, 2).divisible(q(-1, 2))).toBe(true);
    expect(q(-1, 2).divisible(q(-1, 3))).toBe(false);
  });

  it('zero is divisible by any non-zero value; nothing is divisible by zero', () => {
    expect(q(0).divisible(q(5, 7))).toBe(true);
    expect(q(0).divisible(q(-5))).toBe(true);
    expect(q(5).divisible(q(0))).toBe(false);
    expect(q(0).divisible(q(0))).toBe(false);
  });

  it('accepts a bigint, an integer number, a string and an exact decimal number', () => {
    expect(q(12).divisible(4n)).toBe(true);
    expect(q(6).divisible(4n)).toBe(false);
    expect(q(12).divisible(-3)).toBe(true);
    expect(q(3, 4).divisible('1/4')).toBe(true);
    expect(q(3, 4).divisible(0.25)).toBe(true);
  });
});

describe('Fraction#roundTo (#1860)', () => {
  it('rounds to the nearest multiple', () => {
    expectExact(q(9, 10).roundTo(q(1, 8)), 7n, 8n); // fraction.js example: 0.9 -> 7/8
    expectExact(q(7, 10).roundTo(q(1, 4)), 3n, 4n); // 2.8 quarters -> 3
    expectExact(q(1, 3).roundTo(q(1, 4)), 1n, 4n); // 1.33 quarters -> 1
    expectExact(q(-1, 3).roundTo(q(1, 4)), -1n, 4n);
  });

  it('keeps an exact multiple and zero', () => {
    expectExact(q(3, 2).roundTo(q(1, 2)), 3n, 2n);
    expectExact(q(-3, 2).roundTo(q(1, 2)), -3n, 2n);
    expectExact(q(0).roundTo(q(1, 3)), 0n);
  });

  it('rounds a tie away from zero, symmetric in the sign (fraction.js roundTo)', () => {
    expectExact(q(1, 2).roundTo(q(1)), 1n);
    expectExact(q(-1, 2).roundTo(q(1)), -1n);
    expectExact(q(3, 4).roundTo(q(1, 2)), 1n); // 1.5 halves -> 2 halves
    expectExact(q(-3, 4).roundTo(q(1, 2)), -1n);
    expectExact(q(5, 4).roundTo(q(1, 2)), 3n, 2n); // 2.5 halves -> 3 halves
    expectExact(q(-5, 4).roundTo(q(1, 2)), -3n, 2n);
  });

  it('uses the magnitude of a negative multiple', () => {
    expectExact(q(7, 10).roundTo(q(-1, 4)), 3n, 4n);
    expectExact(q(-7, 10).roundTo(q(-1, 4)), -3n, 4n);
  });

  it('accepts a bigint, a number and a string', () => {
    expectExact(q(7, 2).roundTo(2n), 4n); // 1.75 twos -> 2
    expectExact(q(1, 3).roundTo(0.25), 1n, 4n);
    expectExact(q(5, 6).roundTo('1/3'), 1n); // 2.5 thirds -> 3 thirds
  });

  it('throws for a zero multiple', () => {
    expect(() => q(1, 2).roundTo(q(0))).toThrow('Division by zero');
    expect(() => q(1, 2).roundTo(0)).toThrow('Division by zero');
  });
});

describe('Fraction#log (#1860)', () => {
  it('returns the exact rational logarithm when one exists', () => {
    expectExact(q(27, 8).log(q(9, 4)), 3n, 2n); // fraction.js example
    expectExact(q(8).log(q(2)), 3n);
    expectExact(q(1, 8).log(q(2)), -3n);
    expectExact(q(2).log(q(8)), 1n, 3n);
    expectExact(q(1, 2).log(q(1, 8)), 1n, 3n);
    expectExact(q(4, 9).log(q(27, 8)), -2n, 3n); // 2 ln(2/3) / 3 ln(3/2)
    expectExact(q(1024).log(q(8)), 10n, 3n);
    expectExact(q(1296).log(q(36)), 2n); // 6^4 = 36^2
    expectExact(q(5).log(q(5)), 1n);
  });

  it('log of 1 is 0 for every admissible base (fraction.js 5 returns null here)', () => {
    expectExact(q(1).log(q(5)), 0n);
    expectExact(q(1).log(q(2, 3)), 0n);
  });

  it('works on large integers without factoring them', () => {
    const big = 2n ** 200n * 3n ** 100n; // (2^2 * 3)^100
    expectExact(q(big).log(q(12)), 100n);
    const p = 2n ** 127n - 1n; // a Mersenne prime
    expectExact(q(p ** 6n).log(q(p ** 4n)), 3n, 2n);
    expect(q(p ** 6n * 2n).log(q(p ** 4n))).toBeNull();
  });

  it('returns null when the logarithm is irrational', () => {
    expect(q(3).log(q(2))).toBeNull();
    expect(q(12).log(q(6))).toBeNull(); // 2^2*3 vs 2*3
    expectExact(q(2, 3).log(q(4, 9)), 1n, 2n);
    expect(q(2, 3).log(q(4, 3))).toBeNull();
  });

  it('returns null where the real logarithm is undefined', () => {
    expect(q(0).log(q(2))).toBeNull();
    expect(q(-8).log(q(2))).toBeNull();
    expect(q(8).log(q(-2))).toBeNull();
    expect(q(8).log(q(0))).toBeNull();
    expect(q(8).log(q(1))).toBeNull();
    expect(q(1).log(q(1))).toBeNull();
  });

  it('accepts a bigint, a number and a string base', () => {
    expectExact(q(81).log(3n), 4n);
    expectExact(q(81).log(9), 2n);
    expectExact(q(1, 81).log('1/3'), 4n);
  });
});

describe('Fraction comparisons, the native names of mathjs gt/gte/lt/lte (#1860)', () => {
  it('compare across signs exactly', () => {
    expect(q(-1, 2).lessThan(q(1, 3))).toBe(true);
    expect(q(1, 3).greaterThan(q(-1, 2))).toBe(true);
    expect(q(-1, 2).lessThan(q(-1, 3))).toBe(true);
    expect(q(-1, 3).greaterThanOrEqual(q(-1, 3))).toBe(true);
    expect(q(-1, 3).lessThanOrEqual(q(-2, 6))).toBe(true);
    // 1/3 and 333333333333333333/10^18 differ by 1/(3*10^18): far below the resolution of a float
    const near = new Fraction(333333333333333333n, 10n ** 18n);
    expect(near.lessThan(q(1, 3))).toBe(true);
    expect(q(1, 3).greaterThan(near)).toBe(true);
  });
});
