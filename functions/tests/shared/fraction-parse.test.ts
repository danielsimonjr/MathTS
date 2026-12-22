import { describe, it, expect } from 'vitest';
import { parseFractionInput } from '../../src/shared/fraction-parse.js';

describe('parseFractionInput (DR-4 replacement for fraction.js)', () => {
  it('parses integers and zero', () => {
    expect(parseFractionInput(0)).toMatchObject({ s: 1n, n: 0n, d: 1n });
    expect(parseFractionInput(-0)).toMatchObject({ s: 1n, n: 0n, d: 1n });
    expect(parseFractionInput(42)).toMatchObject({ s: 1n, n: 42n, d: 1n });
    expect(parseFractionInput(-17)).toMatchObject({ s: -1n, n: 17n, d: 1n });
    expect(parseFractionInput('0')).toMatchObject({ s: 1n, n: 0n, d: 1n });
    expect(parseFractionInput('-42')).toMatchObject({ s: -1n, n: 42n, d: 1n });
    expect(parseFractionInput('+15')).toMatchObject({ s: 1n, n: 15n, d: 1n });
  });

  it('parses exact decimals and Farey-approximated floats', () => {
    expect(parseFractionInput(0.5)).toMatchObject({ s: 1n, n: 1n, d: 2n });
    expect(parseFractionInput(-0.25)).toMatchObject({ s: -1n, n: 1n, d: 4n });
    expect(parseFractionInput(0.1 + 0.2)).toMatchObject({ s: 1n, n: 3n, d: 10n });
    expect(parseFractionInput(123.456)).toMatchObject({ s: 1n, n: 15432n, d: 125n });
    expect(parseFractionInput(1 / 3)).toMatchObject({ s: 1n, n: 1n, d: 3n });
    expect(parseFractionInput(1e-7)).toMatchObject({ s: 1n, n: 1n, d: 10_000_000n });

    // Values without a denominator <= 10^7 Farey exact match must not claim valueOf() === n
    expect(parseFractionInput(66079.39738442015).valueOf()).not.toBe(66079.39738442015);
    expect(parseFractionInput(154905.87719165272).valueOf()).not.toBe(154905.87719165272);
    expect(parseFractionInput(Math.PI).valueOf()).not.toBe(Math.PI);
  });

  it('parses repeating decimal strings in both parenthesized and apostrophe forms', () => {
    expect(parseFractionInput('0.(3)')).toMatchObject({ s: 1n, n: 1n, d: 3n });
    expect(parseFractionInput("0.'3'")).toMatchObject({ s: 1n, n: 1n, d: 3n });
    expect(parseFractionInput('0.1(6)')).toMatchObject({ s: 1n, n: 1n, d: 6n });
    expect(parseFractionInput('-0.(142857)')).toMatchObject({ s: -1n, n: 1n, d: 7n });
    expect(parseFractionInput('2.(3)')).toMatchObject({ s: 1n, n: 7n, d: 3n });
    expect(parseFractionInput('.5')).toMatchObject({ s: 1n, n: 1n, d: 2n });
    expect(parseFractionInput('-.(3)')).toMatchObject({ s: -1n, n: 1n, d: 3n });
  });

  it('parses ratios, colons, mixed numbers, and underscore separators', () => {
    expect(parseFractionInput('6/8')).toMatchObject({ s: 1n, n: 3n, d: 4n });
    expect(parseFractionInput('-6/8')).toMatchObject({ s: -1n, n: 3n, d: 4n });
    expect(parseFractionInput('3:4')).toMatchObject({ s: 1n, n: 3n, d: 4n });
    expect(parseFractionInput('1 2/4')).toMatchObject({ s: 1n, n: 3n, d: 2n });
    expect(parseFractionInput('-2 3/4')).toMatchObject({ s: -1n, n: 11n, d: 4n });
    expect(parseFractionInput('1_000/2_500')).toMatchObject({ s: 1n, n: 2n, d: 5n });
  });

  it('throws on invalid inputs and division by zero', () => {
    expect(() => parseFractionInput(Number.NaN)).toThrow();
    expect(() => parseFractionInput('1/0')).toThrow(/Division by Zero/);
    expect(() => parseFractionInput('0/0')).toThrow(/Division by Zero/);
    expect(() => parseFractionInput('')).toThrow();
    expect(() => parseFractionInput('not-a-fraction')).toThrow();
    expect(() => parseFractionInput('1/2/3')).toThrow();
  });
});
