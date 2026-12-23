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

  it('matches the previous auto-notation zero strip, including an uppercase exponent', () => {
    const cases = ['1.20E50', '1.2E10', '1.000', '1.2300e5', '1.000e-7', '100', '0.0'];
    for (const text of cases) {
      expect(stripAutoFractionZeros(text), text).toBe(legacyStripAutoFractionZeros(text));
    }
    expect(stripAutoFractionZeros('1.20E50')).toBe('1.20E50');
  });

  it('matches the previous zero strip on formatted decimal text', () => {
    const next = mulberry32(0xdec1a1);
    for (let n = 0; n < 400; n++) {
      const text = formattedDecimal(next);
      expect(stripAutoFractionZeros(text), text).toBe(legacyStripAutoFractionZeros(text));
    }
  });

  it('matches the previous zero strip on random text with at most one point', () => {
    const alphabet = '0123456789.eE+-';
    const next = mulberry32(0x51a7e);
    let kept = 0;
    for (let n = 0; n < 800 && kept < 400; n++) {
      const length = 1 + Math.floor(next() * 24);
      let text = '';
      for (let i = 0; i < length; i++) {
        text += alphabet[Math.floor(next() * alphabet.length)]!;
      }
      if (countDots(text) > 1) continue;
      kept++;
      expect(stripAutoFractionZeros(text), text).toBe(legacyStripAutoFractionZeros(text));
    }
    expect(kept).toBe(400);
  });
});

/** The replacement `notation: 'auto'` used before the linear scan. */
function legacyStripAutoFractionZeros(str: string): string {
  return str.replace(
    /((\.\d*?)(0+))($|e)/,
    (_match: string, _all: string, digits: string, _zeros: string, e: string) =>
      digits !== '.' ? digits + e : e
  );
}

/** Count `'.'` characters. The formatter output this scan receives has at most one. */
function countDots(text: string): number {
  let count = 0;
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) === 46) count++;
  }
  return count;
}

/**
 * One string in the domain `stripAutoFractionZeros` receives: an optional sign,
 * digits, an optional fraction, and an optional exponent. Trailing zeros are common.
 */
function formattedDecimal(next: () => number): string {
  const digit = () => String(Math.floor(next() * 10));
  const digits = (count: number) => {
    let text = '';
    for (let i = 0; i < count; i++) text += digit();
    return text;
  };
  let text = next() < 0.5 ? '-' : '';
  text += digits(1 + Math.floor(next() * 6));
  if (next() < 0.75) {
    const fractionLength = 1 + Math.floor(next() * 6);
    let fraction = digits(fractionLength);
    if (next() < 0.6) {
      const zeros = 1 + Math.floor(next() * 4);
      fraction += '0'.repeat(zeros);
    }
    text += '.' + fraction;
  }
  if (next() < 0.5) {
    text += next() < 0.5 ? 'e' : 'E';
    if (next() < 0.5) text += next() < 0.5 ? '+' : '-';
    text += digits(1 + Math.floor(next() * 3));
  }
  return text;
}

/** Fixed-seed generator so the differential cases stay the same on every run. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
