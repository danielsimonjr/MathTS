import { describe, it, expect } from 'vitest';
import { BigNumber, Complex, Fraction, Unit } from '@danielsimonjr/mathts-core';
import {
  ceil,
  divide,
  equal,
  expm1,
  gcd,
  lcm,
  mean,
  norm,
  pow,
  sqrt,
  sum,
  variance,
} from '../src/index.js';

describe('arithmetic without the host', () => {
  it('activates exact and dimensional reductions', () => {
    const data = [new Fraction(1, 4), new Fraction(3, 4)];
    expect(String(mean(data))).toBe('0.5');
    expect(String(variance(data))).toBe('0.125');
    expect(
      sum(
        [
          [1, 2],
          [3, 4],
        ],
        0
      )
    ).toEqual([4, 6]);
  });
  it('uses the comparison, rounding and inverse factories', () => {
    expect(equal([1, 2], 1)).toEqual([true, false]);
    expect(ceil([1.21, 2.34], 1)).toEqual([1.3, 2.4]);
    expect(divide(2, [[4]])).toEqual([[0.5]]);
    expect(pow([[4]], -1)).toEqual([[0.25]]);
  });
  it('dispatches collection gcd and lcm before the host is imported', () => {
    expect(gcd([12, 10], 6)).toEqual([6, 2]);
    expect(lcm(6, [4, 5])).toEqual([12, 30]);
  });
  it('handles rich scalar and matrix inputs', () => {
    expect(String(sqrt(new Unit(4, 'm^2')))).toBe('2 m');
    expect(expm1(new Complex(0, 0))).toEqual(new Complex(0, 0));
    const one = new BigNumber(1);
    expect(
      String(
        norm([
          [one, one],
          [one, one],
        ])
      )
    ).toBe('2');
  });
});
