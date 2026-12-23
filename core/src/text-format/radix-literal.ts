/**
 * Binary, octal and hexadecimal number text: `0b101`, `0o17`, `0xff`, with a fraction part
 * (`0x1.8` is 1.5) or a word-size suffix (`0xffi8` is -1, two's complement in 8 bits). One
 * reader for the expression parser and for the string conversions of the native packages
 * (`number`, `fraction`, `bignumber`), so a literal means the same value everywhere.
 *
 * Every radix is a power of 2, so the value is exactly `mantissa / 2^scale`; it has a finite
 * decimal expansion, which {@link radixLiteralDecimalText} writes out.
 */

import { trimRadixFractionZeros } from './decimal-text.js';

/** A radix number text, read exactly. */
export interface RadixLiteral {
  /** The signed integer of all the digits (integer and fraction part), word size applied. */
  readonly mantissa: bigint;
  /** The value is `mantissa * 2^-scale`; `scale` is negative for a positive binary exponent. */
  readonly scale: number;
  /** Whether the text had no radix point and no binary exponent (an integer literal). */
  readonly integer: boolean;
}

/** Why a text that starts like a radix number is not one. */
export type RadixLiteralFailure = 'malformed' | 'range';

/** The result of {@link readRadixLiteral}. */
export type RadixLiteralResult =
  | { readonly ok: true; readonly literal: RadixLiteral }
  | { readonly ok: false; readonly reason: RadixLiteralFailure };

/** Options of {@link readRadixLiteral}. */
export interface RadixLiteralOptions {
  /** Accept a leading `+` or `-` (applied after the word size: `-0xffi8` is 1). */
  readonly sign?: boolean;
  /**
   * Accept a binary exponent `p` (`0x1p3` is 8), whose magnitude is at most this value. The
   * expression language has no such form; the BigNumber string reader has it (decimal.js).
   */
  readonly maxBinaryExponent?: number;
}

const BITS_PER_DIGIT: Readonly<Record<string, number>> = { b: 1, o: 3, x: 4 };
const DIGITS: Readonly<Record<string, RegExp>> = {
  b: /^[01]*$/,
  o: /^[0-7]*$/,
  x: /^[0-9a-fA-F]*$/,
};

/** Whether `text` starts like a radix number (`0b`, `0o`, `0x`, optionally signed). */
export function isRadixLiteralText(text: string): boolean {
  return /^[+-]?0[bBoOxX]/.test(text);
}

/**
 * Read a radix number text exactly. The grammar is
 * `[sign] 0 (b|o|x) digits [. digits] [p exponent]` or `[sign] 0 (b|o|x) digits i size`, where
 * the digits fit the radix, at least one digit is present, the sign and `p` only when the options
 * allow them, and the size is a positive integer. A word-size literal must fit the size as an
 * unsigned number (`0x1ffi8` is out of range) and reads as two's complement.
 *
 * @param text - The text to read.
 * @param options - Which optional forms are accepted.
 * @returns The literal, or `undefined` when the text does not start like a radix number, or a
 *   failure when it starts like one and is not one.
 */
export function readRadixLiteral(
  text: string,
  options: RadixLiteralOptions = {}
): RadixLiteralResult | undefined {
  if (!isRadixLiteralText(text)) return undefined;
  const match =
    /^([+-]?)0([bBoOxX])([0-9a-zA-Z]*?)(?:\.([0-9a-zA-Z]*?))?(?:[pP]([+-]?\d+))?(?:i(\d+))?$/.exec(
      text
    );
  if (match === null) return { ok: false, reason: 'malformed' };
  const [, sign, radixChar, intDigits, fracDigits, expText, sizeText] = match;
  const radix = radixChar.toLowerCase();
  const digits = DIGITS[radix];
  const fraction = fracDigits ?? '';
  if (
    (sign !== '' && options.sign !== true) ||
    !digits.test(intDigits) ||
    !digits.test(fraction) ||
    intDigits.length + fraction.length === 0 ||
    (sizeText !== undefined && (fracDigits !== undefined || expText !== undefined))
  ) {
    return { ok: false, reason: 'malformed' };
  }
  let binaryExponent = 0;
  if (expText !== undefined) {
    const max = options.maxBinaryExponent;
    binaryExponent = Number(expText);
    if (max === undefined || Math.abs(binaryExponent) > max) {
      return { ok: false, reason: 'malformed' };
    }
  }
  let mantissa = BigInt('0' + radix + (intDigits + fraction || '0'));
  if (sizeText !== undefined) {
    const size = Number(sizeText);
    if (size < 1) return { ok: false, reason: 'range' };
    // 2^size is built only when size <= the bit length, so `0xffi999999999` costs nothing.
    const bitLength = mantissa === 0n ? 0 : mantissa.toString(2).length;
    if (size <= bitLength) {
      const twoPowSize = 1n << BigInt(size);
      if (mantissa > twoPowSize - 1n) return { ok: false, reason: 'range' };
      if (mantissa >= twoPowSize >> 1n) mantissa -= twoPowSize;
    }
  }
  if (sign === '-') mantissa = -mantissa;
  return {
    ok: true,
    literal: {
      mantissa,
      scale: BITS_PER_DIGIT[radix] * fraction.length - binaryExponent,
      integer: fracDigits === undefined && expText === undefined,
    },
  };
}

/**
 * The exact decimal text of a radix literal: `0x1.8` gives `'1.5'`, `0xffi8` gives `'-1'`.
 * Every reader of decimal text (`Number`, BigNumber, Fraction, BigInt for an integer) then
 * converts it as it converts any decimal literal: correctly rounded, or exactly.
 */
export function radixLiteralDecimalText(literal: RadixLiteral): string {
  const { scale } = literal;
  const negative = literal.mantissa < 0n;
  let n = negative ? -literal.mantissa : literal.mantissa;
  // value = n * 2^-scale = n * 5^scale / 10^scale for scale >= 0
  if (scale <= 0) {
    n <<= BigInt(-scale);
    return (negative && n !== 0n ? '-' : '') + n.toString();
  }
  n *= 5n ** BigInt(scale);
  let text = n.toString().padStart(scale + 1, '0');
  text = text.slice(0, -scale) + '.' + text.slice(-scale);
  text = trimRadixFractionZeros(text);
  return (negative && n !== 0n ? '-' : '') + text;
}
