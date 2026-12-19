import { invokeRuntime } from '../helpers/runtime-call.js';
import { describe, it, expect } from 'vitest';
import { BigNumber, Fraction } from '@danielsimonjr/mathts-core';
import {
  bignumber,
  chain,
  evaluate,
  format,
  fraction,
  number,
  parse,
  runWithConfig,
} from '../../src/index.js';

/**
 * #1879: binary, octal and hexadecimal literals. One reader (core `readRadixLiteral`) serves the
 * expression parser and the string conversions, so a literal has one value everywhere:
 * a fraction part (`0b1.1` = 1 + 1/2), a word-size suffix (`0xffi8` = -1, two's complement in
 * 8 bits), and a syntax error with a position for a malformed one (never a silent NaN).
 */

type NumberType = 'number' | 'BigNumber' | 'bigint' | 'Fraction';
const under = <T>(type: NumberType, f: () => T): T => runWithConfig({ number: type }, f);

describe('radix literals in expressions (#1879)', () => {
  it("word-size suffix: two's complement at the stated size", () => {
    expect(evaluate('0xffi8')).toBe(-1);
    expect(evaluate('0xffffffffi32')).toBe(-1);
    expect(evaluate('0x7fi8')).toBe(127);
    expect(evaluate('0x80i8')).toBe(-128);
    expect(evaluate('0b11111111i8')).toBe(-1);
    expect(evaluate('0o177773i16')).toBe(-5);
    expect(evaluate('0xffi64')).toBe(255);
  });

  it('fraction part: exact powers of the radix', () => {
    expect(evaluate('0b1.1')).toBe(1.5);
    expect(evaluate('0o1.4')).toBe(1.5);
    expect(evaluate('0x1.8')).toBe(1.5);
    expect(evaluate('0x.8')).toBe(0.5);
    expect(evaluate('0b0.0001')).toBe(1 / 16);
    // 0x0.1 = 1/16 exactly; 0x1.fffffffffffff is the largest double below 2
    expect(evaluate('0x0.1')).toBe(0.0625);
    expect(evaluate('0x1.fffffffffffff')).toBe(2 - 2 ** -52);
  });

  it('a malformed literal is a ParseError at the literal, never NaN', () => {
    for (const [text, column] of [
      ['0x1p3', 1],
      ['0xffn', 1],
      ['2 + 0b102', 5],
      ['0x1.8i8', 1],
      ['0xffi0', 1],
    ] as const) {
      let error: unknown;
      try {
        evaluate(text);
      } catch (e) {
        error = e;
      }
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).name).toBe('ParseError');
      expect((error as Error).message).toMatch(new RegExp(`\\(char ${column}\\)`));
    }
    expect(() => evaluate('0x1ffi8')).toThrow(/out of range for its word size \(char 1\)/);
    expect(() => evaluate('0xffn')).toThrow(/Invalid number literal "0xffn"/);
  });

  it('follows config.number: exact under BigNumber, bigint and Fraction', () => {
    const big = under('BigNumber', () => evaluate('0x10000000000000001'));
    expect(big).toBeInstanceOf(BigNumber);
    expect(String(big)).toBe('18446744073709551617');
    expect(String(under('BigNumber', () => evaluate('0xffi8')))).toBe('-1');
    expect(String(under('BigNumber', () => evaluate('0b1.1')))).toBe('1.5');

    expect(under('bigint', () => evaluate('0xff'))).toBe(255n);
    expect(under('bigint', () => evaluate('0xffi8'))).toBe(-1n);
    expect(under('bigint', () => evaluate('0x10000000000000001'))).toBe(18446744073709551617n);
    // a radix point gives the fallback type, as `1.5` does under bigint
    expect(under('bigint', () => evaluate('0b1.1'))).toBe(1.5);

    const half = invokeRuntime(under, 'Fraction', () => evaluate('0b1.1')) as Fraction;
    expect(half).toBeInstanceOf(Fraction);
    expect([half.numerator, half.denominator]).toEqual([3n, 2n]);
    const m1 = invokeRuntime(under, 'Fraction', () => evaluate('0xffi8')) as Fraction;
    expect([m1.numerator, m1.denominator]).toEqual([-1n, 1n]);
    for (const type of ['BigNumber', 'bigint', 'Fraction'] as const) {
      expect(() => under(type, () => evaluate('0x1p3'))).toThrow(/Invalid number literal/);
      expect(() => under(type, () => evaluate('0xffn'))).toThrow(/Invalid number literal/);
    }
  });

  it('a parsed literal is a ConstantNode of the value', () => {
    expect(parse('0xffi8').toString()).toBe('-1');
    expect(parse('0b1.1').toString()).toBe('1.5');
  });
});

describe('radix strings in the conversion functions (#1879)', () => {
  it('number reads the same forms', () => {
    expect(number('0b11111111i8')).toBe(-1);
    expect(number('0xffi8')).toBe(-1);
    expect(number('0x1.8')).toBe(1.5);
    expect(number('0o1.4')).toBe(1.5);
    expect(number('0xff')).toBe(255);
    expect(() => number('0x1ffi8')).toThrow(/out of range/);
    expect(() => number('0x1p3')).toThrow(/not a valid number/);
    expect(() => number('0xffn')).toThrow(/not a valid number/);
  });

  it('fraction reads them exactly', () => {
    const f = fraction('0b1.1');
    expect([f.numerator, f.denominator]).toEqual([3n, 2n]);
    const g = fraction('0x1.8');
    expect([g.numerator, g.denominator]).toEqual([3n, 2n]);
    const h = fraction('0xffi8');
    expect([h.numerator, h.denominator]).toEqual([-1n, 1n]);
    expect(() => fraction('0x1ffi8')).toThrow(/out of range/);
  });

  it('bignumber reads them (and keeps its binary exponent)', () => {
    expect(String(bignumber('0xffi8'))).toBe('-1');
    expect(String(bignumber('0b1.1'))).toBe('1.5');
    expect(String(bignumber('0x1p3'))).toBe('8');
    expect(String(bignumber('-0xffi8'))).toBe('1');
    expect(() => bignumber('0x1ffi8')).toThrow(/out of range/);
  });
});

describe('format round-trips with the literals (#1879)', () => {
  it('a negative value formatted with a word size reads back', () => {
    for (const [value, notation, wordSize] of [
      [-1, 'hex', 8],
      [-128, 'bin', 8],
      [-5, 'oct', 16],
      [-1, 'hex', 32],
      [-2147483648, 'hex', 32],
      [127, 'hex', 8],
      [-12345, 'bin', 16],
    ] as const) {
      const text = format(value, { notation, wordSize });
      expect([text, evaluate(text)]).toEqual([text, value]);
      expect([text, number(text)]).toEqual([text, value]);
    }
  });

  it('a fractional value formatted in a radix reads back', () => {
    for (const value of [1.5, 0.625, 255.75]) {
      for (const notation of ['bin', 'oct', 'hex'] as const) {
        const text = format(value, { notation });
        expect([text, evaluate(text)]).toEqual([text, value]);
      }
    }
  });
});

/** A chain link: every method returns the next link; `done()` is the value. */
interface Link {
  done(): unknown;
  [method: string]: (...args: unknown[]) => Link | unknown;
}
const link = (value: unknown): Record<string, (...args: unknown[]) => Link> =>
  chain(value) as Record<string, (...args: unknown[]) => Link>;

describe('expression methods of chain (#1879)', () => {
  it('evaluates, parses, compiles and transforms the expression it holds', () => {
    expect(link('2 + 3').evaluate().done()).toBe(5);
    expect(link('x + 3').evaluate({ x: 2 }).done()).toBe(5);
    expect(() => link('x = 3').evaluate().done()).toThrow(/Security: assignment/);
    expect(String(link('2 + x').parse().done())).toBe('2 + x');
    const compiled = link('2 + x').compile().done() as { evaluate(s: object): unknown };
    expect(compiled.evaluate({ x: 1 })).toBe(3);
    expect(String(link('2 x + x').simplify().done())).toBe('3 * x');
    expect(String(link('x^2').derivative('x').done())).toBe('2 * x');
    expect(String(link('1/x + 1').rationalize().done())).toBe('(x + 1) / x');
    expect(String(link(parse('x + y')).resolve({ x: 1 }).done())).toBe('1 + y');
  });
});
