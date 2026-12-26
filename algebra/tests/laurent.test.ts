import { describe, expect, it } from 'vitest';
import { Fraction } from '@danielsimonjr/mathts-core';
import {
  laurent,
  addLaurent,
  subtractLaurent,
  multiplyLaurent,
  divideLaurentExact,
  evaluateLaurent,
  formatLaurent,
  quantumInteger,
  quantumFactorial,
  quantumBinomial,
} from '../src/index.js';

describe('Laurent arithmetic', () => {
  const vars = ['x', 'y'];
  const a = laurent(vars, [
    [[-1, 2], 3n],
    [[1, -2], -1n],
  ]);
  const b = laurent(vars, [
    [[0, 1], new Fraction(1n, 2n)],
    [[0, 0], -1n],
  ]);
  const zero = laurent(vars, []);
  it('merges terms before lexicographic printing', () => {
    expect(formatLaurent(a)).toBe('-x*y^-2 + 3*x^-1*y^2');
    expect(formatLaurent(b)).toBe('1/2*y - 1');
    expect(formatLaurent(subtractLaurent(a, a))).toBe('0');
    expect(subtractLaurent(addLaurent(a, b), b)).toEqual(a);
    expect(formatLaurent(addLaurent(a, a))).toBe('-2*x*y^-2 + 6*x^-1*y^2');
  });
  it('matches a Sage 10.6 Laurent morphism at t=2', () => {
    expect(
      evaluateLaurent(
        laurent(
          ['t'],
          [
            [[2], 1n],
            [[-2], 1n],
          ]
        ),
        [2n]
      )
    ).toEqual(new Fraction(17n, 4n));
    expect(evaluateLaurent(b, [0n, new Fraction(1n, 3n)])).toEqual(new Fraction(-5n, 6n));
  });
  it('recovers multivariate Laurent quotients and preserves the requested ring', () => {
    const product = multiplyLaurent(a, b);
    expect(formatLaurent(product)).toBe('-1/2*x*y^-1 + x*y^-2 + 3/2*x^-1*y^3 - 3*x^-1*y^2');
    expect(divideLaurentExact(product, a)).toEqual(b);
    expect(divideLaurentExact(product, b)).toEqual(a);
    expect(divideLaurentExact(zero, b)).toEqual(zero);
    expect(divideLaurentExact(a, addLaurent(a, a))).toEqual(
      laurent(vars, [[[0, 0], new Fraction(1n, 2n)]])
    );
    expect(() => divideLaurentExact(a, addLaurent(a, a), 'Z')).toThrow(/Inexact/);
    expect(() => divideLaurentExact(b, a, 'Z')).toThrow(/integer/);
    expect(() => divideLaurentExact(a, b)).toThrow(/Inexact/);
    expect(() => divideLaurentExact(a, zero)).toThrow(/zero/);
  });
  it('checks dimensions and exponents and rejects singular substitutions', () => {
    expect(() => laurent(['x', 'x'], [])).toThrow();
    expect(() => laurent(vars, [[[0], 1n]])).toThrow();
    expect(() => laurent(vars, [[[0, 0.5], 1n]])).toThrow();
    expect(() => addLaurent(a, laurent(['y', 'x'], []))).toThrow();
    expect(() =>
      multiplyLaurent(laurent(['q'], [[[Number.MAX_SAFE_INTEGER], 1n]]), quantumInteger(2))
    ).toThrow();
    expect(() => evaluateLaurent(a, [0n, 1n])).toThrow();
    expect(() => evaluateLaurent(a, [1n])).toThrow();
    expect(() => evaluateLaurent(laurent(['x'], [[[100001], 1n]]), [2n])).toThrow();
  });
});
describe('symmetric quantum numbers (SageMath 10.6 q_numbers)', () => {
  it('agrees coefficient by coefficient after reversing display order', () => {
    expect(formatLaurent(quantumInteger(3))).toBe('q^2 + 1 + q^-2');
    expect(formatLaurent(quantumFactorial(3))).toBe('q^3 + 2*q + 2*q^-1 + q^-3');
    expect(formatLaurent(quantumBinomial(4, 3))).toBe('q^3 + q + q^-1 + q^-3');
    expect(quantumBinomial(4, 1)).toEqual(quantumBinomial(4, 3));
    expect(formatLaurent(quantumBinomial(4, 2))).toBe('q^4 + q^2 + 2 + q^-2 + q^-4');
  });
  it('specializes at 1 without a removable singularity', () => {
    expect(evaluateLaurent(quantumInteger(5), [1n]).numerator).toBe(5n);
    expect(evaluateLaurent(quantumFactorial(5), [1n]).numerator).toBe(120n);
    expect(evaluateLaurent(quantumBinomial(8, 3), [1n]).numerator).toBe(56n);
    expect(formatLaurent(quantumFactorial(0))).toBe('1');
    expect(formatLaurent(quantumBinomial(2, 3))).toBe('0');
    expect(() => quantumFactorial(-1)).toThrow();
    expect(() => quantumInteger(33)).toThrow();
  });
});
