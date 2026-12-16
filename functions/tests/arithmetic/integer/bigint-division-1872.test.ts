/**
 * #1872 item 5: the quotient of two bigints is the exact Fraction (the type does not depend on the
 * values), and integer division is `floorDivide`, the floored quotient of the floored `mod`:
 * a = floorDivide(a, b) · b + mod(a, b), with mod(a, b) between 0 and b (excluding b).
 */
import { describe, expect, it } from 'vitest';
import { BigNumber, Fraction } from '@danielsimonjr/mathts-core';
import { divide, evaluate, floorDivide, mod } from '../../../src/index.js';

describe('divide of two bigints', () => {
  it('is the exact Fraction for every pair (before: divide(3n, 2n) truncated to 1n)', () => {
    const q = divide(3n, 2n) as Fraction;
    expect(q).toBeInstanceOf(Fraction);
    expect(q.equals(new Fraction(3n, 2n))).toBe(true);
    expect((divide(-7n, 2n) as Fraction).equals(new Fraction(-7n, 2n))).toBe(true);
    expect((divide(20n, 4n) as Fraction).equals(new Fraction(5n))).toBe(true);
    expect(() => divide(1n, 0n)).toThrow(/Division by zero/);
  });

  it('the / operator follows', () => {
    expect(String(evaluate('bigint(3) / bigint(2)'))).toBe('1.5');
  });
});

describe('floorDivide', () => {
  it('satisfies a = floorDivide(a, b)·b + mod(a, b) for bigints of every sign', () => {
    for (const a of [-17n, -7n, -1n, 0n, 1n, 7n, 17n, 2n ** 70n + 3n]) {
      for (const b of [-5n, -2n, 1n, 2n, 5n, 3n ** 40n]) {
        const q = floorDivide(a, b) as bigint;
        const r = mod(a, b) as bigint;
        expect(q * b + r).toBe(a);
        expect(b > 0n ? r >= 0n && r < b : r <= 0n && r > b).toBe(true);
      }
    }
    expect(floorDivide(-7n, 2n)).toBe(-4n);
    expect(() => floorDivide(1n, 0n)).toThrow(RangeError);
  });

  it('numbers, Fractions and BigNumbers give the floor of the quotient', () => {
    expect(floorDivide(7, 2)).toBe(3);
    expect(floorDivide(7, -2)).toBe(-4);
    expect(floorDivide(-7.5, 2)).toBe(-4);
    expect(
      (floorDivide(new Fraction(7n, 2n), new Fraction(1n, 3n)) as Fraction).equals(
        new Fraction(10n)
      )
    ).toBe(true);
    expect((floorDivide(new BigNumber(-7), new BigNumber(2)) as BigNumber).toString()).toBe('-4');
  });
});
