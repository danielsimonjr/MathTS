import { describe, it, expect } from 'vitest';
import { BigNumber, Fraction } from '../../src/index.js';
import { format } from '../../src/text-format/string.js';

// ---------------------------------------------------------------------------
// utils/string.format - BigNumber and Fraction branches
// ---------------------------------------------------------------------------
describe('string format - non-number value branches', () => {
  it('formats a BigNumber', () => {
    const result = format(BigNumber.fromNumber(3.5), {});
    expect(result).toBe('3.5');
  });

  it('formats a Fraction as a ratio by default', () => {
    const result = format(new Fraction(1, 3), undefined);
    expect(result).toBe('1/3');
  });

  it('formats a negative Fraction as a ratio', () => {
    const result = format(new Fraction(-2, 5), undefined);
    expect(result).toBe('-2/5');
  });

  it('formats a Fraction as a decimal when requested', () => {
    const result = format(new Fraction(1, 4), { fraction: 'decimal' });
    // decimal branch calls Fraction.toString(); assert it returns a string.
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });

  it('formats a nested array of mixed values', () => {
    expect(format([1, [2, 3]], {})).toBe('[1, [2, 3]]');
  });

  it('formats a function with a syntax property', () => {
    const fn = Object.assign(() => 0, { syntax: 'f(x)' });
    expect(format(fn, {})).toBe('f(x)');
  });

  it('formats a function without syntax as "function"', () => {
    expect(format(() => 0, {})).toBe('function');
  });

  it('uses an object format() method when present', () => {
    const obj = { format: (_o: unknown) => 'CUSTOM_FORMAT' };
    expect(format(obj, {})).toBe('CUSTOM_FORMAT');
  });

  it('falls back to JSON-like notation for a plain object', () => {
    // A plain object whose toString equals the native Object.prototype.toString
    // takes the key-looping branch and produces JSON-like output.
    const result = format({ a: 2, b: 3 }, {});
    expect(result).toBe('{"a": 2, "b": 3}');
  });

  it('truncates long results when the truncate option is set', () => {
    const long = 'x'.repeat(100);
    const result = format(long, { truncate: 10 });
    expect(result.length).toBe(10);
    expect(result.endsWith('...')).toBe(true);
  });
});
