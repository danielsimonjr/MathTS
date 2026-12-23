/**
 * Long decimal text must stay linear: overlapping digit quantifiers and a
 * trailing-zero pattern used to grow with the square of the input length.
 */
import { describe, it, expect } from 'vitest';
import { BigNumber } from '../../src/types/bignumber/bignumber.js';
import { Fraction } from '../../src/types/fraction/fraction.js';
import { splitNumber, format, toFixed } from '../../src/numeric/number.js';
import { stripAutoFractionZeros, trimTrailingZeros } from '../../src/text-format/decimal-text.js';

const BUDGET_MS = 750;

function elapsed(fn: () => void): number {
  const t0 = performance.now();
  fn();
  return performance.now() - t0;
}

describe('decimal text stays bounded on long inputs', () => {
  it('rejects a long invalid BigNumber string quickly', () => {
    const text = '1'.repeat(100_000) + 'x';
    const ms = elapsed(() => {
      expect(() => BigNumber.parse(text)).toThrow(SyntaxError);
    });
    expect(ms).toBeLessThan(BUDGET_MS);
  });

  it('parses a long valid BigNumber and a long Fraction integer', () => {
    const digits = '1'.repeat(20_000);
    expect(BigNumber.parse(digits).toFixed()).toBe(digits);
    expect(Fraction.parse(digits).numerator.toString()).toBe(digits);
  });

  it('rejects a long invalid Fraction exponent string quickly', () => {
    const text = '1'.repeat(100_000) + 'e';
    const ms = elapsed(() => {
      expect(() => Fraction.parse(text)).toThrow();
    });
    expect(ms).toBeLessThan(BUDGET_MS);
  });

  it('parses a long Fraction integer quickly', () => {
    const text = '1'.repeat(100_000);
    const ms = elapsed(() => {
      expect(Fraction.parse(text).denominator).toBe(1n);
    });
    expect(ms).toBeLessThan(BUDGET_MS);
  });

  it('splits and formats long numeric strings quickly', () => {
    const text = '1'.repeat(50_000);
    expect(splitNumber(text).coefficients.length).toBe(50_000);
    expect(toFixed(text)).toBe(text);
    const bad = text + 'x';
    const ms = elapsed(() => {
      expect(() => splitNumber(bad)).toThrow(SyntaxError);
    });
    expect(ms).toBeLessThan(BUDGET_MS);
  });

  it('formats a BigNumber whose radix fraction starts with a long zero run', () => {
    const value = BigNumber.parse('0.' + '0'.repeat(20_000) + '1');
    const ms = elapsed(() => {
      const hex = value.toHexadecimal();
      expect(hex.startsWith('0x')).toBe(true);
      expect(hex.length).toBeGreaterThan(2);
    });
    expect(ms).toBeLessThan(BUDGET_MS);
  });

  it('keeps auto-notation trailing-zero stripping', () => {
    expect(stripAutoFractionZeros('1.2300')).toBe('1.23');
    expect(stripAutoFractionZeros('1.000')).toBe('1');
    expect(stripAutoFractionZeros('1.2300e+2')).toBe('1.23e+2');
    expect(stripAutoFractionZeros('1.23')).toBe('1.23');
    expect(format(1.23, { notation: 'auto' })).toBe('1.23');
    expect(trimTrailingZeros('1200')).toBe('12');
    expect(trimTrailingZeros('12')).toBe('12');
  });
});
