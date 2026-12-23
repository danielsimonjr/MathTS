/**
 * Issue #1620: `AlternatingFactorial`, `AlternatingHarmonicNumber`, `Fibonorial`,
 * `HyperHarmonicNumber` and `MultipleHarmonicNumber` (rows 27, 28, 45, 50, 55) against exact
 * fractions (`harmonic-numbers-1620-ref.py`).
 */
import { describe, expect, it } from 'vitest';
import {
  AlternatingFactorial,
  AlternatingHarmonicNumber,
  Fibonorial,
  HyperHarmonicNumber,
  MultipleHarmonicNumber,
} from '../../src/numbertheory/index.js';
import { wrongType } from '../cas/exact-text.js';
import ref from './harmonic-numbers-1620-ref.json' with { type: 'json' };

const close = (got: number, want: number): void => {
  expect(Math.abs(got - want)).toBeLessThanOrEqual(1e-15 * 4 * Math.max(Math.abs(want), 1));
};

describe('exact sequences', () => {
  it('AlternatingFactorial and Fibonorial, as bigint and as number', () => {
    ref.alternatingFactorial.forEach((v, n) => {
      expect(AlternatingFactorial(BigInt(n))).toBe(BigInt(v));
      expect(AlternatingFactorial(n)).toBe(Number(v));
    });
    ref.fibonorial.forEach((v, n) => {
      expect(Fibonorial(BigInt(n))).toBe(BigInt(v));
      expect(Fibonorial(n)).toBe(Number(v));
    });
  });

  it('the largest numbers that a double holds', () => {
    expect(Number.isFinite(AlternatingFactorial(170))).toBe(true);
    expect(AlternatingFactorial(171)).toBe(Number(AlternatingFactorial(171n)));
    expect(AlternatingFactorial(300)).toBe(Infinity);
    for (const n of [50, 55, 60, 61, 70]) expect(Fibonorial(n)).toBe(Number(Fibonorial(BigInt(n))));
  });

  it('wrong input', () => {
    expect(() => AlternatingFactorial(-1)).toThrow(RangeError);
    expect(() => AlternatingFactorial(1.5)).toThrow(RangeError);
    expect(() => Fibonorial(wrongType<number>('3'))).toThrow(TypeError);
    expect(() => Fibonorial(-2n)).toThrow(RangeError);
    expect(() => Fibonorial(NaN)).toThrow(RangeError);
  });
});

describe('harmonic numbers', () => {
  it.each(ref.alternatingHarmonic)('AlternatingHarmonicNumber($n, $r)', ({ n, r, value }) => {
    close(AlternatingHarmonicNumber(n, r), value);
  });

  it.each(ref.hyperHarmonic)('HyperHarmonicNumber($n, $r)', ({ n, r, value }) => {
    expect(Math.abs(HyperHarmonicNumber(n, r) / value - 1)).toBeLessThan(1e-14);
  });

  it.each(ref.multiple)('MultipleHarmonicNumber($n, $s)', ({ n, s, value }) => {
    close(MultipleHarmonicNumber(n, s), value);
  });

  it('limits, empty sums and wrong input', () => {
    expect(AlternatingHarmonicNumber(Infinity)).toBe(Math.LN2);
    expect(HyperHarmonicNumber(0, 3)).toBe(0);
    // zeta(2, 1) = zeta(3); the tail is about log(n)/n
    expect(MultipleHarmonicNumber(200000, [2, 1])).toBeCloseTo(1.2020569, 3);
    expect(() => AlternatingHarmonicNumber(3, NaN)).toThrow(TypeError);
    expect(() => HyperHarmonicNumber(3, 1.5)).toThrow(RangeError);
    expect(() => MultipleHarmonicNumber(3, wrongType<number[]>(2))).toThrow(TypeError);
    expect(() => MultipleHarmonicNumber(-3, [2])).toThrow(RangeError);
  });
});
