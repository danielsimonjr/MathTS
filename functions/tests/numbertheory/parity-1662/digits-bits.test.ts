/**
 * Tests for Issue #1662 (FN-NT-1) digit, base, mixed-radix, mantissa, numeral,
 * character-code, byte-array, base-encoding, and bit-manipulation functions.
 */
import { describe, it, expect } from 'vitest';
import { Fraction } from '@danielsimonjr/mathts-core';
import {
  baseDecode,
  baseEncode,
  bitClear,
  bitFlip,
  bitGet,
  bitLength,
  bitSet,
  byteArray,
  characterCounts,
  digitCount,
  fromCharacterCode,
  fromDigits,
  fromRomanNumeral,
  integerDigits,
  integerExponent,
  integerLength,
  integerName,
  integerReverse,
  mantissaExponent,
  mixedRadix,
  numberCompose,
  numberDecompose,
  numberDigit,
  numberExpand,
  realDigits,
  romanNumeral,
  toCharacterCode,
} from '../../../src/index.js';

const callRaw = (fn: (...args: never[]) => unknown, ...args: unknown[]): unknown =>
  Reflect.apply(fn, undefined, args);

describe('Issue #1662: bitSet, bitClear, bitFlip, bitGet, bitLength', () => {
  it('supports numbers beyond 32 bits, negative two-s complement, and arbitrary bigints', () => {
    expect(bitSet(0, 3)).toBe(8);
    expect(bitSet(5, 1)).toBe(7);
    expect(bitSet(-2, 0)).toBe(-1);
    expect(bitSet(-1, 100)).toBe(-1);
    expect(bitSet(0, 40)).toBe(2 ** 40);
    expect(bitSet(0n, 100)).toBe(1n << 100n);

    expect(bitClear(7, 1)).toBe(5);
    expect(bitClear(-1, 0)).toBe(-2);
    expect(bitClear(0, 100)).toBe(0);
    expect(bitClear((1n << 80n) | 1n, 80)).toBe(1n);

    expect(bitFlip(5, 1)).toBe(7);
    expect(bitFlip(7, 1)).toBe(5);
    expect(bitFlip(-1, 0)).toBe(-2);
    expect(bitFlip(0n, 64)).toBe(1n << 64n);

    expect(bitGet(10, 0)).toBe(0);
    expect(bitGet(10, 1)).toBe(1);
    expect(bitGet(10, 2)).toBe(0);
    expect(bitGet(10, 3)).toBe(1);
    expect(bitGet(10, 500)).toBe(0);
    expect(bitGet(-1, 0)).toBe(1);
    expect(bitGet(-1, 1000)).toBe(1);
    expect(bitGet(-2, 0)).toBe(0);
    expect(bitGet(-2, 1)).toBe(1);
    expect(bitGet(1n << 90n, 90)).toBe(1);

    // Wolfram BitLength conventions (including negatives via ~n)
    expect(bitLength(0)).toBe(0);
    expect(bitLength(1)).toBe(1);
    expect(bitLength(2)).toBe(2);
    expect(bitLength(7)).toBe(3);
    expect(bitLength(8)).toBe(4);
    expect(bitLength(-1)).toBe(0);
    expect(bitLength(-2)).toBe(1);
    expect(bitLength(-4)).toBe(2);
    expect(bitLength(-5)).toBe(3);
    expect(bitLength(1n << 100n)).toBe(101);
    expect(bitLength(-(1n << 100n))).toBe(100);
  });

  it('rejects non-integers, negative bit indices, safe-integer overflow, and wrong types', () => {
    expect(() => bitSet(0, -1)).toThrow(RangeError);
    expect(() => bitSet(0, 53)).toThrow(RangeError);
    expect(() => bitSet(1.5, 0)).toThrow(RangeError);
    expect(() => callRaw(bitSet, '5', 0)).toThrow(TypeError);
    expect(() => bitClear(5, -1)).toThrow(RangeError);
    expect(() => bitFlip(5, -1)).toThrow(RangeError);
    expect(() => bitGet(5, -1)).toThrow(RangeError);
    expect(() => bitLength(NaN)).toThrow(RangeError);
    expect(() => bitLength(Infinity)).toThrow(RangeError);
    expect(() => callRaw(bitLength, '5')).toThrow(TypeError);
  });
});

describe('Issue #1662: fromDigits, realDigits, mixedRadix, digitCount, integerExponent/Length/Reverse', () => {
  it('fromDigits inverts integerDigits, realDigits, strings, and MixedRadix', () => {
    expect(fromDigits(integerDigits(123456) as number[])).toBe(123456);
    expect(fromDigits([1, 0, 1, 0], 2)).toBe(10);
    expect(fromDigits([1, 15], 10)).toBe(25);
    expect(fromDigits([1n, 0n, 1n], 2n)).toBe(5n);
    expect(fromDigits([1, 2, 3], 10n)).toBe(123n);
    expect(fromDigits('ff', 16)).toBe(255);
    expect(fromDigits('-101.1', 2)).toBe(-5.5);
    expect(fromDigits('+12.25', 10)).toBe(12.25);
    expect(fromDigits({ digits: [1, 2, 3, 4], exponent: 2 }, 10)).toBeCloseTo(12.34, 14);
    expect(fromDigits({ digits: [1, 1, 0, 0, 1, 1], exponent: 4 }, 2)).toBeCloseTo(12.75, 14);

    const hms = mixedRadix([24, 60, 60]);
    expect(hms.toDigits(100000)).toEqual([1, 3, 46, 40]);
    expect(hms.toDigits(65)).toEqual([1, 5]);
    expect(hms.toDigits(0)).toEqual([0]);
    expect(fromDigits([1, 3, 46, 40], hms)).toBe(100000);
    expect(fromDigits([1, 5], hms)).toBe(65);
    expect(() => mixedRadix([])).toThrow(RangeError);
    expect(() => mixedRadix([1, 2])).toThrow(RangeError);
    expect(() => fromDigits([1, 2, 3, 4, 5], hms)).toThrow(RangeError);
    expect(() => fromDigits('xyz', 10)).toThrow(RangeError);
    expect(() => fromDigits('', 10)).toThrow(RangeError);
    expect(() => callRaw(fromDigits, 123)).toThrow(TypeError);
  });

  it('realDigits extracts decimal, binary, fractional, and positional digits accurately', () => {
    expect(realDigits(123.45)).toEqual({ digits: [1, 2, 3, 4, 5], exponent: 3 });
    expect(realDigits(0.0123, 10, 4)).toEqual({ digits: [1, 2, 3, 0], exponent: -1 });
    expect(realDigits(Math.PI, 10, 6)).toEqual({ digits: [3, 1, 4, 1, 5, 9], exponent: 1 });
    expect(realDigits(123.45, 10, 4, 1)).toEqual({ digits: [2, 3, 4, 5], exponent: 2 });
    expect(realDigits(12.75, 2)).toEqual({ digits: [1, 1, 0, 0, 1, 1], exponent: 4 });
    expect(realDigits(0)).toEqual({ digits: [0], exponent: 0 });
    expect(realDigits(0, 10, 3)).toEqual({ digits: [0, 0, 0], exponent: 0 });
    expect(realDigits(new Fraction(1n, 3n), 10, 5)).toEqual({
      digits: [3, 3, 3, 3, 3],
      exponent: 0,
    });
    expect(realDigits(new Fraction(1n, 8n), 10, 4)).toEqual({
      digits: [1, 2, 5, 0],
      exponent: 0,
    });
    expect(realDigits(255n, 16)).toEqual({ digits: [15, 15], exponent: 2 });
    expect(() => realDigits(NaN)).toThrow(RangeError);
    expect(() => realDigits(Infinity)).toThrow(RangeError);
    expect(() => realDigits(1.5, 1)).toThrow(RangeError);
    expect(() => callRaw(realDigits, '1.5')).toThrow(TypeError);
  });

  it('digitCount follows Wolfram ordering (0 last) and supports patterns and bigints', () => {
    expect(digitCount(102030)).toEqual([1, 1, 1, 0, 0, 0, 0, 0, 0, 3]);
    expect(digitCount(0)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(digitCount(-112233, 10, 2)).toBe(2);
    expect(digitCount(255, 2, 1)).toBe(8);
    expect(digitCount(255, 2)).toEqual([8, 0]);
    expect(digitCount(121212, 10, [1, 2])).toBe(3);
    expect(digitCount(1111, 10, [1, 1])).toBe(2); // non-overlapping
    expect(digitCount((1n << 64n) - 1n, 2, 1)).toBe(64);
    expect(() => digitCount(123, 10, 10)).toThrow(RangeError);
    expect(() => digitCount(123, 10, [])).toThrow(RangeError);
    expect(() => digitCount(1.5)).toThrow(RangeError);
  });

  it('integerExponent, integerLength, and integerReverse handle zero, negatives, bases, and bigints', () => {
    expect(integerExponent(12000)).toBe(3);
    expect(integerExponent(24, 2)).toBe(3);
    expect(integerExponent(-54, 3)).toBe(3);
    expect(integerExponent(7, 2)).toBe(0);
    expect(integerExponent(0, 10)).toBe(Infinity);
    expect(integerExponent(1n << 80n, 2)).toBe(80);

    expect(integerLength(0)).toBe(0);
    expect(integerLength(1)).toBe(1);
    expect(integerLength(9)).toBe(1);
    expect(integerLength(10)).toBe(2);
    expect(integerLength(-12345)).toBe(5);
    expect(integerLength(8, 2)).toBe(4);
    expect(integerLength(255, 16)).toBe(2);
    expect(integerLength(27, 3)).toBe(4);
    expect(integerLength(10n ** 30n)).toBe(31);

    expect(integerReverse(1234)).toBe(4321);
    expect(integerReverse(1200)).toBe(21);
    expect(integerReverse(-123)).toBe(-321);
    expect(integerReverse(0)).toBe(0);
    expect(integerReverse(10, 2)).toBe(5);
    expect(integerReverse(123456789012345678901n)).toBe(109876543210987654321n);

    expect(() => integerExponent(1.5)).toThrow(RangeError);
    expect(() => integerLength(10, 1)).toThrow(RangeError);
    expect(() => integerReverse(NaN)).toThrow(RangeError);
  });
});

describe('Issue #1662: mantissaExponent, numberDecompose, numberCompose, numberExpand, numberDigit', () => {
  it('mantissaExponent normalizes into [1/b, 1) and handles non-finite values', () => {
    const me1 = mantissaExponent(123.45);
    expect(me1.exponent).toBe(3);
    expect(me1.mantissa).toBeCloseTo(0.12345, 15);

    expect(mantissaExponent(100)).toEqual({ mantissa: 0.1, exponent: 3 });
    expect(mantissaExponent(1000)).toEqual({ mantissa: 0.1, exponent: 4 });
    expect(mantissaExponent(8, 2)).toEqual({ mantissa: 0.5, exponent: 4 });
    const meNeg = mantissaExponent(-0.05);
    expect(meNeg.exponent).toBe(-1);
    expect(meNeg.mantissa).toBeCloseTo(-0.5, 15);
    expect(mantissaExponent(0)).toEqual({ mantissa: 0, exponent: 0 });
    expect(mantissaExponent(NaN).mantissa).toBeNaN();
    expect(mantissaExponent(Infinity).mantissa).toBeNaN();
    expect(() => mantissaExponent(10, 1)).toThrow(RangeError);
    expect(() => callRaw(mantissaExponent, '10')).toThrow(TypeError);
  });

  it('numberDecompose and numberCompose are exact inverses', () => {
    expect(numberDecompose(3661, [3600, 60, 1])).toEqual([1, 1, 1]);
    expect(numberDecompose(-3661, [3600, 60, 1])).toEqual([-1, -1, -1]);
    expect(numberDecompose(10.75, [5, 1, 0.25])).toEqual([2, 0, 3]);
    expect(numberCompose([1, 1, 1], [3600, 60, 1])).toBe(3661);
    expect(numberCompose([2, 0, 3], [5, 1, 0.25])).toBe(10.75);
    expect(() => numberDecompose(10, [])).toThrow(RangeError);
    expect(() => numberDecompose(10, [5, -1])).toThrow(RangeError);
    expect(() => numberDecompose(NaN, [1])).toThrow(RangeError);
    expect(() => numberCompose([1, 2], [1])).toThrow(RangeError);
    expect(() => callRaw(numberCompose, 'bad', [1])).toThrow(TypeError);
  });

  it('numberExpand and numberDigit extract place-value expansions and individual digits', () => {
    expect(numberExpand(1234)).toEqual([1000, 200, 30, 4]);
    expect(numberExpand(-123)).toEqual([-100, -20, -3]);
    expect(numberExpand(0)).toEqual([0]);
    expect(numberExpand(12.34)).toEqual([10, 2, 0.3, 0.04]);
    expect(numberExpand(123n)).toEqual([100n, 20n, 3n]);
    expect(numberExpand(0n)).toEqual([0n]);
    expect(numberExpand(10, 2)).toEqual([8, 0, 2, 0]);

    expect(numberDigit(1234.56, 3)).toBe(1);
    expect(numberDigit(1234.56, 2)).toBe(2);
    expect(numberDigit(1234.56, 0)).toBe(4);
    expect(numberDigit(1234.56, -1)).toBe(5);
    expect(numberDigit(1234.56, -2)).toBe(6);
    expect(numberDigit(1234.56, -3)).toBe(0);
    expect(numberDigit(1234, 5)).toBe(0);
    expect(numberDigit(-1234, 1)).toBe(3);
    expect(numberDigit(0, 0)).toBe(0);
    expect(numberDigit(123456n, 2)).toBe(4);
    expect(numberDigit(123456n, -1)).toBe(0);
    expect(numberDigit(new Fraction(1n, 3n), -5)).toBe(3);
    expect(numberDigit(10, 3, 2)).toBe(1);
    expect(numberDigit(NaN, 0)).toBeNaN();
    expect(numberDigit(1.5, NaN)).toBeNaN();
    expect(numberDigit(Infinity, 0)).toBeNaN();
    expect(() => numberDigit(1.5, 0.5)).toThrow(RangeError);
    expect(() => numberExpand(Infinity)).toThrow(RangeError);
  });
});

describe('Issue #1662: integerName, romanNumeral, fromRomanNumeral, char codes, byteArray, baseEncode/Decode', () => {
  it('integerName formats cardinals, ordinals, negatives, and large bigints', () => {
    expect(integerName(0)).toBe('zero');
    expect(integerName(0, 'Ordinal')).toBe('zeroth');
    expect(integerName(1)).toBe('one');
    expect(integerName(1, 'Ordinal')).toBe('first');
    expect(integerName(12, 'Ordinal')).toBe('twelfth');
    expect(integerName(20, 'Ordinal')).toBe('twentieth');
    expect(integerName(22, 'Ordinal')).toBe('twenty-second');
    expect(integerName(42)).toBe('forty-two');
    expect(integerName(100)).toBe('one hundred');
    expect(integerName(1001)).toBe('one thousand one');
    expect(integerName(-17)).toBe('negative seventeen');
    expect(integerName(1_234_567)).toBe(
      'one million two hundred thirty-four thousand five hundred sixty-seven'
    );
    expect(integerName(10n ** 18n)).toBe('one quintillion');
    expect(() => integerName(1.5)).toThrow(RangeError);
    expect(() => integerName(10n ** 70n)).toThrow(RangeError);
    expect(() => callRaw(integerName, 5, 'BadFormat')).toThrow(TypeError);
  });

  it('romanNumeral and fromRomanNumeral round-trip all canonical values and reject malformed strings', () => {
    expect(romanNumeral(0)).toBe('N');
    expect(romanNumeral(4)).toBe('IV');
    expect(romanNumeral(9)).toBe('IX');
    expect(romanNumeral(42)).toBe('XLII');
    expect(romanNumeral(1994)).toBe('MCMXCIV');
    expect(romanNumeral(2026)).toBe('MMXXVI');
    expect(romanNumeral(3999)).toBe('MMMCMXCIX');
    expect(romanNumeral(-42)).toBe('-XLII');

    expect(fromRomanNumeral('N')).toBe(0);
    expect(fromRomanNumeral('mcmxciv')).toBe(1994);
    expect(fromRomanNumeral('-XLII')).toBe(-42);
    for (const n of [1, 4, 9, 14, 49, 99, 444, 999, 1776, 2026, 3999]) {
      expect(fromRomanNumeral(romanNumeral(n))).toBe(n);
    }
    expect(() => romanNumeral(4000)).toThrow(RangeError);
    expect(() => romanNumeral(-4000)).toThrow(RangeError);
    expect(() => romanNumeral(1.5)).toThrow(RangeError);
    expect(() => fromRomanNumeral('')).toThrow(RangeError);
    expect(() => fromRomanNumeral('IIII')).toThrow(RangeError);
    expect(() => fromRomanNumeral('VX')).toThrow(RangeError);
    expect(() => callRaw(fromRomanNumeral, 42)).toThrow(TypeError);
  });

  it('toCharacterCode, fromCharacterCode, and characterCounts handle Unicode, UTF-8, ASCII, and n-grams', () => {
    expect(toCharacterCode('ABC')).toEqual([65, 66, 67]);
    expect(fromCharacterCode([65, 66, 67])).toBe('ABC');
    expect(fromCharacterCode(960)).toBe('π');
    // Astral Unicode character (U+1D400 MATHEMATICAL BOLD CAPITAL A)
    const astral = '𝐀πA';
    const codes = toCharacterCode(astral);
    expect(codes).toEqual([0x1d400, 0x03c0, 65]);
    expect(fromCharacterCode(codes)).toBe(astral);

    // UTF-8 encoding round-trip (1, 2, 3, 4-byte UTF-8 sequences)
    const multi = 'Aπ€𝐀';
    const utf8Bytes = toCharacterCode(multi, 'UTF-8');
    expect(utf8Bytes).toEqual([65, 207, 128, 226, 130, 172, 240, 157, 144, 128]);
    expect(fromCharacterCode(utf8Bytes, 'UTF-8')).toBe(multi);

    expect(toCharacterCode('Hi!', 'ASCII')).toEqual([72, 105, 33]);
    expect(fromCharacterCode([72, 105, 33], 'ASCII')).toBe('Hi!');
    expect(() => toCharacterCode('π', 'ASCII')).toThrow(RangeError);
    expect(() => fromCharacterCode([200], 'ASCII')).toThrow(RangeError);
    expect(() => fromCharacterCode([-1])).toThrow(RangeError);
    expect(() => fromCharacterCode([0x110000])).toThrow(RangeError);
    expect(() => callRaw(toCharacterCode, 123)).toThrow(TypeError);

    expect(characterCounts('banana')).toEqual({ a: 3, n: 2, b: 1 });
    expect(Object.keys(characterCounts('banana'))).toEqual(['a', 'n', 'b']);
    expect(characterCounts('banana', 2)).toEqual({ an: 2, na: 2, ba: 1 });
    expect(characterCounts('')).toEqual({});
    expect(() => characterCounts('abc', 0)).toThrow(RangeError);
    expect(() => callRaw(characterCounts, 123)).toThrow(TypeError);
  });

  it('byteArray, baseEncode, and baseDecode support Base64, Base64URL, Base32, Base16/Hex, and Base85', () => {
    expect(Array.from(byteArray([72, 105]))).toEqual([72, 105]);
    expect(Array.from(byteArray('SGk='))).toEqual([72, 105]);
    const copy = byteArray(new Uint8Array([1, 2, 3]));
    expect(Array.from(copy)).toEqual([1, 2, 3]);
    expect(() => byteArray([256])).toThrow(RangeError);
    expect(() => byteArray([-1])).toThrow(RangeError);
    expect(() => callRaw(byteArray, 123)).toThrow(TypeError);

    // RFC 4648 test vectors
    expect(baseEncode('')).toBe('');
    expect(baseEncode('f')).toBe('Zg==');
    expect(baseEncode('fo')).toBe('Zm8=');
    expect(baseEncode('foo')).toBe('Zm9v');
    expect(baseEncode('foobar')).toBe('Zm9vYmFy');
    expect(Array.from(baseDecode('Zm9vYmFy'))).toEqual([102, 111, 111, 98, 97, 114]);

    // Base64URL
    const bin = new Uint8Array([0xfb, 0xff, 0xfe]);
    const b64url = baseEncode(bin, 'Base64URL');
    expect(b64url).toBe('-__-');
    expect(Array.from(baseDecode(b64url, 'Base64URL'))).toEqual([0xfb, 0xff, 0xfe]);

    // Base32 RFC 4648
    expect(baseEncode('foobar', 'Base32')).toBe('MZXW6YTBOI======');
    expect(Array.from(baseDecode('MZXW6YTBOI======', 'Base32'))).toEqual([
      102, 111, 111, 98, 97, 114,
    ]);

    // Base16 / Hex
    expect(baseEncode([0xff, 0x00, 0xab], 'Base16')).toBe('FF00AB');
    expect(Array.from(baseDecode('ff00ab', 'Hex'))).toEqual([0xff, 0x00, 0xab]);

    // Base85 (RFC 1924) round-trip on multiple lengths (1, 2, 3, 4, 7 bytes)
    for (const arr of [
      [0],
      [1, 2],
      [1, 2, 3],
      [0xde, 0xad, 0xbe, 0xef],
      [10, 20, 30, 40, 50, 60, 70],
    ]) {
      const enc = baseEncode(arr, 'Base85');
      expect(Array.from(baseDecode(enc, 'Base85'))).toEqual(arr);
    }

    expect(() => baseDecode('!!!', 'Base64')).toThrow(RangeError);
    expect(() => baseDecode('ABC', 'Base16')).toThrow(RangeError);
    expect(() => baseDecode('ZZ', 'Base16')).toThrow(RangeError);
    expect(() => baseDecode('!', 'Base32')).toThrow(RangeError);
    expect(() => baseDecode('A', 'Base85')).toThrow(RangeError);
    expect(() => callRaw(baseDecode, 123)).toThrow(TypeError);
  });
});
