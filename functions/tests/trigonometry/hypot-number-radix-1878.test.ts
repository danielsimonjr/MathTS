/**
 * #1878 (P11): `hypot` of a bigint collection, and `number` of a radix text with a word-size
 * suffix. Expected values: sqrt(3^2 + 4^2 + 5^2) = sqrt(50) = 5 sqrt 2; `0b11111111i8` is the
 * 8-bit two's complement of 255, which is -1.
 */
import { describe, it, expect } from 'vitest';
import { hypot, number, fraction, bignumber, format } from '../../src/index.js';

describe('#1878 hypot of bigint and Fraction collections', () => {
  it('an Array of bigints is the BigNumber the scalar rows give', () => {
    const list = hypot([3n, 4n, 5n] as never);
    const args = hypot(3n as never, 4n as never, 5n as never);
    expect(format(list)).toBe(format(args));
    // sqrt(50) = 7.0710678118654752440084436210484903928483593768847403658833986899536...
    expect(format(list, { precision: 30 })).toBe('7.07106781186547524400844362105');
    expect(format(hypot([[3n], [4n]] as never))).toBe('5');
  });

  it('Fractions and mixed entries', () => {
    expect(format(hypot([fraction(3, 5), fraction(4, 5)] as never))).toBe('1');
    expect(format(hypot([3, 4n, bignumber(12)] as never))).toBe('13');
  });

  it('other entries are still refused', () => {
    expect(() => hypot(['3', 4] as never)).toThrow(TypeError);
  });
});

describe('#1878 number of a radix text with a word size', () => {
  it('is the signed integer of that many bits', () => {
    expect(number('0b11111111i8')).toBe(-1);
    expect(number('0xffi8')).toBe(-1);
    expect(number('0x7fi8')).toBe(127);
    expect(number('0x80i8')).toBe(-128);
    expect(number('0o777i16')).toBe(511);
    expect(number('0xffffi16')).toBe(-1);
    expect(number('0xffffffffffffffffi64')).toBe(-1);
    expect(number('0x8000000000000000i64')).toBe(-(2 ** 63));
  });

  it('a value too wide for the word throws', () => {
    expect(() => number('0x1ffi8')).toThrow(SyntaxError);
    expect(() => number('0x1i0')).toThrow(SyntaxError);
  });

  it('a radix text without a suffix is unchanged', () => {
    expect(number('0b101')).toBe(5);
    expect(number('0xff')).toBe(255);
  });
});
