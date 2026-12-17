import { describe, expect, it } from 'vitest';
import { erf, factorial, gamma, lgamma, typeOf } from '../../../src/index.js';

/**
 * Functions with a number signature and a BigNumber signature but no bigint
 * signature used to convert safe-integer bigints onto the BigNumber path.
 * mathjs 15.3.0 converts bigint → number instead. Explicit bigint rows call
 * the number implementation through bigintToNumber.
 */

describe('special-function bigint dispatch', () => {
  it('gamma(2n) is a number matching gamma(2)', () => {
    expect(typeOf(gamma(2n))).toBe('number');
    expect(gamma(2n)).toBe(gamma(2));
  });

  it('lgamma(2n) is a number matching lgamma(2)', () => {
    expect(typeOf(lgamma(2n))).toBe('number');
    expect(lgamma(2n)).toBe(lgamma(2));
  });

  it('factorial(2n) is the exact bigint 2n (#1860: an exact input keeps an exact result)', () => {
    // Was a number, matching mathjs; #1860 keeps the bigint, so factorial(30n) is exact.
    expect(typeOf(factorial(2n))).toBe('bigint');
    expect(factorial(2n)).toBe(2n);
  });

  it('erf(2n) is a number matching erf(2) (no BigNumber signature to steal the conversion)', () => {
    expect(typeOf(erf(2n))).toBe('number');
    expect(erf(2n)).toBe(erf(2));
  });

  it('rejects bigint outside the safe integer range', () => {
    const huge = BigInt(Number.MAX_SAFE_INTEGER) + 1n;
    expect(() => gamma(huge)).toThrow(TypeError);
    // #1872: lgamma of a bigint beyond 2^53 is computed (the value is finite); see
    // special-gamma-accuracy-1872.test.ts. gamma still converts through the safe-integer guard.
    // Stirling's leading terms (n − ½)ln n − n at n = 2^53 + 1: 3.2188848345802304e17.
    expect(Math.abs((lgamma(huge) as number) / 3.2188848345802304e17 - 1)).toBeLessThan(1e-12);
    // #1860: factorial of a bigint is exact; 2^53! is above its size limit of 10^6.
    expect(() => factorial(huge)).toThrow(RangeError);
  });
});
