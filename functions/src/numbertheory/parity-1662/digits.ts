/**
 * Digit, radix, mantissa, numeral, character-code, byte-array, and base-encoding
 * functions (`FromDigits`, `RealDigits`, `DigitCount`, `IntegerExponent`,
 * `IntegerLength`, `IntegerReverse`, `MantissaExponent`, `NumberDecompose`,
 * `NumberCompose`, `NumberExpand`, `NumberDigit`, `MixedRadix`, `IntegerName`,
 * `RomanNumeral`, `FromRomanNumeral`, `ToCharacterCode`, `FromCharacterCode`,
 * `CharacterCounts`, `ByteArray`, `BaseEncode`, `BaseDecode`).
 *
 * Pure ES2022 implementation with zero Node or DOM type dependencies.
 *
 * @packageDocumentation
 */

import { Fraction, isFraction } from '@danielsimonjr/mathts-core';
import { assertAllocSize } from '../../shared/limits.js';
import { rationalApproximation } from './rationals.js';

const MAX_SAFE_BIG = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE_BIG = BigInt(Number.MIN_SAFE_INTEGER);

/** Result of {@link realDigits}: digit sequence and base exponent (`digits.length` before radix point). */
export interface RealDigitsResult {
  /** Base-`b` digits in most-significant-first order. */
  readonly digits: number[];
  /** Number of digits to the left of the radix point (`|x| ≈ sum digits[i] * b^(exponent - 1 - i)`). */
  readonly exponent: number;
}

/** Result of {@link mantissaExponent}: normalized mantissa in `[1/b, 1)` and integer exponent. */
export interface MantissaExponentResult {
  /** Mantissa `m` satisfying `1/b <= |m| < 1` (or `0` for `x === 0`). */
  readonly mantissa: number;
  /** Integer exponent `e` satisfying `x === mantissa * b^e`. */
  readonly exponent: number;
}

/** Mixed-radix base specification produced by {@link mixedRadix}. */
export interface MixedRadixBase {
  /** Structural type tag for runtime identification. */
  readonly type: 'MixedRadix';
  /** Positive integer radices `[b1, b2, ..., bk]` (each `>= 2`). */
  readonly bases: readonly number[];
  /** Decompose a non-negative integer into mixed-radix digits. */
  toDigits(n: number | bigint): number[];
  /** Reconstruct a non-negative integer from mixed-radix digits. */
  fromDigits(digits: readonly (number | bigint)[]): number;
}

/** Supported character encodings for {@link toCharacterCode} and {@link fromCharacterCode}. */
export type CharacterEncoding = 'Unicode' | 'UTF-8' | 'ASCII';

/** Supported formatting variants for {@link integerName}. */
export type IntegerNameFormat = 'Words' | 'Cardinal' | 'Ordinal';

/** Supported binary-to-text encodings for {@link baseEncode} and {@link baseDecode}. */
export type BaseEncoding = 'Base64' | 'Base64URL' | 'Base32' | 'Base16' | 'Hex' | 'Base85';

// =============================================================================
// Internal UTF-8 & Exact Integer Helpers (pure ES2022, no DOM/Node globals)
// =============================================================================

/** Encode a JavaScript string into UTF-8 bytes without relying on DOM `TextEncoder`. */
export function utf8Encode(str: string): Uint8Array {
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    const code = str.codePointAt(i);
    if (code === undefined) break;
    if (code > 0xffff) i++;
    if (code <= 0x7f) {
      bytes.push(code);
    } else if (code <= 0x7ff) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code <= 0xffff) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }
  return new Uint8Array(bytes);
}

/** Decode UTF-8 bytes into a JavaScript string without relying on DOM `TextDecoder`. */
export function utf8Decode(bytes: Uint8Array): string {
  const codePoints: number[] = [];
  let i = 0;
  while (i < bytes.length) {
    const b0 = bytes[i];
    if (b0 <= 0x7f) {
      codePoints.push(b0);
      i += 1;
    } else if ((b0 & 0xe0) === 0xc0) {
      if (i + 1 >= bytes.length) throw new RangeError('utf8Decode: truncated 2-byte sequence');
      const b1 = bytes[i + 1];
      if ((b1 & 0xc0) !== 0x80) throw new RangeError('utf8Decode: invalid continuation byte');
      const cp = ((b0 & 0x1f) << 6) | (b1 & 0x3f);
      if (cp < 0x80) throw new RangeError('utf8Decode: overlong 2-byte sequence');
      codePoints.push(cp);
      i += 2;
    } else if ((b0 & 0xf0) === 0xe0) {
      if (i + 2 >= bytes.length) throw new RangeError('utf8Decode: truncated 3-byte sequence');
      const b1 = bytes[i + 1];
      const b2 = bytes[i + 2];
      if ((b1 & 0xc0) !== 0x80 || (b2 & 0xc0) !== 0x80) {
        throw new RangeError('utf8Decode: invalid continuation byte');
      }
      const cp = ((b0 & 0x0f) << 12) | ((b1 & 0x3f) << 6) | (b2 & 0x3f);
      if (cp < 0x800 || (cp >= 0xd800 && cp <= 0xdfff)) {
        throw new RangeError('utf8Decode: invalid 3-byte code point');
      }
      codePoints.push(cp);
      i += 3;
    } else if ((b0 & 0xf8) === 0xf0) {
      if (i + 3 >= bytes.length) throw new RangeError('utf8Decode: truncated 4-byte sequence');
      const b1 = bytes[i + 1];
      const b2 = bytes[i + 2];
      const b3 = bytes[i + 3];
      if ((b1 & 0xc0) !== 0x80 || (b2 & 0xc0) !== 0x80 || (b3 & 0xc0) !== 0x80) {
        throw new RangeError('utf8Decode: invalid continuation byte');
      }
      const cp = ((b0 & 0x07) << 18) | ((b1 & 0x3f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f);
      if (cp < 0x10000 || cp > 0x10ffff) {
        throw new RangeError('utf8Decode: invalid 4-byte code point');
      }
      codePoints.push(cp);
      i += 4;
    } else {
      throw new RangeError(`utf8Decode: invalid leading byte 0x${b0.toString(16)}`);
    }
  }
  // Chunk String.fromCodePoint to avoid call-stack limits on long buffers.
  const chunks: string[] = [];
  const CHUNK = 8192;
  for (let offset = 0; offset < codePoints.length; offset += CHUNK) {
    chunks.push(String.fromCodePoint(...codePoints.slice(offset, offset + CHUNK)));
  }
  return chunks.join('');
}

function assertExactInt(value: unknown, fnName: string, paramName: string): bigint {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value)) {
      throw new RangeError(`${fnName}: ${paramName} must be a safe integer`);
    }
    return BigInt(value);
  }
  throw new TypeError(`${fnName}: ${paramName} must be an integer number or bigint`);
}

function assertBase(base: unknown, fnName: string): number {
  if (typeof base !== 'number') {
    throw new TypeError(`${fnName}: base must be a number`);
  }
  if (!Number.isSafeInteger(base) || base < 2) {
    throw new RangeError(`${fnName}: base must be an integer >= 2`);
  }
  return base;
}

function isMixedRadixBase(value: unknown): value is MixedRadixBase {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as Partial<MixedRadixBase>).type === 'MixedRadix' &&
    Array.isArray((value as Partial<MixedRadixBase>).bases)
  );
}

function isRealDigitsResult(value: unknown): value is RealDigitsResult {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const rec = value as Partial<RealDigitsResult>;
  return Array.isArray(rec.digits) && typeof rec.exponent === 'number';
}

/** Extract exact digits of `absVal > 0n` in `base >= 2n` (most significant first). */
function bigIntDigitsAbs(absVal: bigint, base: bigint): number[] {
  if (absVal === 0n) return [];
  const out: number[] = [];
  let m = absVal;
  while (m > 0n) {
    out.push(Number(m % base));
    m /= base;
  }
  out.reverse();
  return out;
}

/** Parse shortest decimal representation of a positive finite float `x` into `{ digits, exponent }`. */
function decimalDigitsOfPositiveFloat(x: number): { digits: number[]; exponent: number } {
  const expStr = x.toExponential();
  const [mantStr, powStr] = expStr.split('e');
  const dotIdx = mantStr.indexOf('.');
  const rawDigits = dotIdx === -1 ? mantStr : mantStr.slice(0, dotIdx) + mantStr.slice(dotIdx + 1);
  const digits = Array.from(rawDigits, (ch) => ch.charCodeAt(0) - 48);
  const exponent = Number.parseInt(powStr, 10) + 1;
  return { digits, exponent };
}

/** Extract exact base-`b` digits of a positive rational `num / den` starting from most significant digit or `startPos`. */
function rationalRealDigits(
  num: bigint,
  den: bigint,
  base: number,
  len: number,
  startPos?: number
): RealDigitsResult {
  const b = BigInt(base);
  if (num === 0n) {
    return {
      digits: new Array<number>(len).fill(0),
      exponent: startPos !== undefined ? startPos + 1 : 0,
    };
  }
  // Find integer exponent e such that b^(e-1) <= num/den < b^e.
  let e = 0;
  if (num >= den) {
    let p = 1n;
    while (p * den <= num) {
      p *= b;
      e++;
    }
  } else {
    let scaled = num;
    while (scaled < den) {
      scaled *= b;
      e--;
    }
    e += 1;
  }

  const firstPow = startPos !== undefined ? startPos : e - 1;
  const outExponent = firstPow + 1;
  // Scale num/den by b^(-firstPow) so the first extracted digit is floor(scaledNum / scaledDen).
  let sNum = num;
  let sDen = den;
  if (firstPow > 0) {
    sDen *= b ** BigInt(firstPow);
  } else if (firstPow < 0) {
    sNum *= b ** BigInt(-firstPow);
  }

  // Discard any higher-order digits strictly above place b^firstPow.
  sNum %= sDen * b;

  const digits: number[] = [];
  for (let i = 0; i < len; i++) {
    const q = sNum / sDen;
    digits.push(Number(q));
    sNum = (sNum - q * sDen) * b;
  }
  return { digits, exponent: outExponent };
}

// =============================================================================
// MixedRadix, FromDigits, RealDigits (Rows 58, 2, 27)
// =============================================================================

/**
 * Create a mixed-radix base specification for positional conversions.
 *
 * Matches Wolfram Language `MixedRadix[{b1, b2, ..., bk}]`: digits are aligned from the
 * right against `[b1, ..., bk]`, and any overflow beyond `b1` occupies an unbounded
 * leading digit (e.g. `mixedRadix([24, 60, 60])` decomposes seconds into `[days, hours, minutes, seconds]`).
 *
 * @param bases - Non-empty array of integer radices, each `>= 2`
 * @returns Frozen {@link MixedRadixBase} descriptor compatible with {@link fromDigits}
 * @throws TypeError if `bases` is not an array of numbers
 * @throws RangeError if `bases` is empty or contains any radix `< 2` or non-integer
 *
 * @example
 * ```ts
 * const hms = mixedRadix([24, 60, 60]);
 * hms.toDigits(100000);            // [1, 3, 46, 40]
 * fromDigits([1, 3, 46, 40], hms); // 100000
 * ```
 */
export function mixedRadix(bases: readonly number[]): MixedRadixBase {
  if (!Array.isArray(bases)) {
    throw new TypeError('mixedRadix: bases must be an array of integers');
  }
  if (bases.length === 0) {
    throw new RangeError('mixedRadix: bases must be non-empty');
  }
  const cleanBases = bases.map((b, idx) => {
    if (typeof b !== 'number' || !Number.isSafeInteger(b) || b < 2) {
      throw new RangeError(`mixedRadix: bases[${idx}] must be an integer >= 2`);
    }
    return b;
  });
  const frozenBases = Object.freeze(cleanBases);

  const toDigits = (n: number | bigint): number[] => {
    const big = assertExactInt(n, 'mixedRadix.toDigits', 'n');
    const abs = big < 0n ? -big : big;
    if (abs === 0n) return [0];
    const digits: number[] = [];
    let rem = abs;
    for (let i = frozenBases.length - 1; i >= 0 && rem > 0n; i--) {
      const bi = BigInt(frozenBases[i]);
      digits.push(Number(rem % bi));
      rem /= bi;
    }
    if (rem > 0n) {
      digits.push(Number(rem));
    }
    digits.reverse();
    return digits;
  };

  const fromMixed = (digits: readonly (number | bigint)[]): number => {
    if (!Array.isArray(digits)) {
      throw new TypeError('mixedRadix.fromDigits: digits must be an array');
    }
    if (digits.length > frozenBases.length + 1) {
      throw new RangeError(
        `mixedRadix.fromDigits: at most ${frozenBases.length + 1} digits allowed for ${frozenBases.length} radices`
      );
    }
    let total = 0n;
    let weight = 1n;
    for (let i = digits.length - 1, bi = frozenBases.length - 1; i >= 0; i--, bi--) {
      const d = assertExactInt(digits[i], 'mixedRadix.fromDigits', `digits[${i}]`);
      total += d * weight;
      if (bi >= 0) {
        weight *= BigInt(frozenBases[bi]);
      }
    }
    if (total < MIN_SAFE_BIG || total > MAX_SAFE_BIG) {
      throw new RangeError('mixedRadix.fromDigits: result exceeds safe integer range');
    }
    return Number(total);
  };

  return Object.freeze({
    type: 'MixedRadix' as const,
    bases: frozenBases,
    toDigits,
    fromDigits: fromMixed,
  });
}

/**
 * Reconstruct a number from a digit array, a {@link RealDigitsResult}, or a base-`b` string.
 *
 * Matches Wolfram Language `FromDigits[list, b]`:
 * - `fromDigits([1, 2, 3])` → `123` (inverse of `integerDigits`)
 * - `fromDigits([1, 15], 10)` → `25` (carries are folded naturally)
 * - `fromDigits([1n, 0n, 1n], 2n)` → `5n` (exact `bigint`)
 * - `fromDigits({ digits: [1, 2, 3, 4], exponent: 2 }, 10)` → `12.34` (inverse of {@link realDigits})
 * - `fromDigits('ff', 16)` → `255`
 * - `fromDigits([1, 3, 46, 40], mixedRadix([24, 60, 60]))` → `100000`
 *
 * @param input - Digit array, `{ digits, exponent }` object, or base-`b` string
 * @param base - Integer radix `>= 2` (default `10`), `bigint` radix, or {@link MixedRadixBase}
 * @returns Reconstructed `number` or `bigint`
 * @throws TypeError if `input` or `base` has an invalid type
 * @throws RangeError if `base < 2`, a string digit is invalid, or an integer result overflows
 *
 * @example
 * ```ts
 * fromDigits([1, 2, 3, 4]);                     // 1234
 * fromDigits([1, 0, 1, 0], 2);                  // 10
 * fromDigits({ digits: [3, 1, 4], exponent: 1 }); // 3.14
 * fromDigits('1a', 16);                         // 26
 * ```
 */
export function fromDigits(input: readonly bigint[], base?: number | bigint): bigint;
export function fromDigits(input: readonly number[], base: bigint): bigint;
export function fromDigits(
  input: readonly number[] | RealDigitsResult | string,
  base?: number | MixedRadixBase
): number;
export function fromDigits(
  input: readonly (number | bigint)[] | RealDigitsResult | string,
  base: number | bigint | MixedRadixBase = 10
): number | bigint {
  if (isMixedRadixBase(base)) {
    if (!Array.isArray(input)) {
      throw new TypeError('fromDigits: MixedRadix base requires a digit array');
    }
    return base.fromDigits(input);
  }

  if (typeof input === 'string') {
    const b = assertBase(typeof base === 'bigint' ? Number(base) : base, 'fromDigits');
    if (b > 36) {
      throw new RangeError('fromDigits: string input supports bases 2..36');
    }
    const trimmed = input.trim();
    if (trimmed.length === 0) {
      throw new RangeError('fromDigits: string input must be non-empty');
    }
    let sign = 1;
    let body = trimmed;
    if (body[0] === '-') {
      sign = -1;
      body = body.slice(1);
    } else if (body[0] === '+') {
      body = body.slice(1);
    }
    const dotIdx = body.indexOf('.');
    if (dotIdx !== -1 && body.indexOf('.', dotIdx + 1) !== -1) {
      throw new RangeError('fromDigits: invalid numeric string (multiple radix points)');
    }
    const intPart = dotIdx === -1 ? body : body.slice(0, dotIdx);
    const fracPart = dotIdx === -1 ? '' : body.slice(dotIdx + 1);
    if (intPart.length === 0 && fracPart.length === 0) {
      throw new RangeError('fromDigits: invalid numeric string');
    }
    const parseChar = (ch: string): number => {
      const v = Number.parseInt(ch, b);
      if (Number.isNaN(v)) {
        throw new RangeError(`fromDigits: invalid base-${b} digit "${ch}"`);
      }
      return v;
    };
    let val = 0;
    for (const ch of intPart) {
      val = val * b + parseChar(ch);
    }
    let fracWeight = 1 / b;
    for (const ch of fracPart) {
      val += parseChar(ch) * fracWeight;
      fracWeight /= b;
    }
    return sign * val;
  }

  if (isRealDigitsResult(input)) {
    const b = assertBase(typeof base === 'bigint' ? Number(base) : base, 'fromDigits');
    if (!Number.isInteger(input.exponent)) {
      throw new RangeError('fromDigits: RealDigitsResult exponent must be an integer');
    }
    let total = 0;
    for (let i = 0; i < input.digits.length; i++) {
      const d = input.digits[i];
      if (typeof d !== 'number' || !Number.isFinite(d)) {
        throw new RangeError(`fromDigits: digits[${i}] must be a finite number`);
      }
      total += d * Math.pow(b, input.exponent - 1 - i);
    }
    return total;
  }

  if (!Array.isArray(input)) {
    throw new TypeError('fromDigits: input must be a digit array, RealDigitsResult, or string');
  }

  const wantBig = typeof base === 'bigint' || input.some((d) => typeof d === 'bigint');
  const bigBase = typeof base === 'bigint' ? base : BigInt(assertBase(base, 'fromDigits'));
  if (bigBase < 2n) {
    throw new RangeError('fromDigits: base must be an integer >= 2');
  }
  if (wantBig) {
    let acc = 0n;
    for (let i = 0; i < input.length; i++) {
      acc = acc * bigBase + assertExactInt(input[i], 'fromDigits', `digits[${i}]`);
    }
    return acc;
  }
  const numBase = Number(bigBase);
  let acc = 0;
  for (let i = 0; i < input.length; i++) {
    const d = input[i];
    if (typeof d !== 'number' || !Number.isFinite(d)) {
      throw new RangeError(`fromDigits: digits[${i}] must be a finite number`);
    }
    acc = acc * numBase + d;
  }
  return acc;
}

/**
 * Extract the base-`b` digits and exponent of a real number, `bigint`, or {@link Fraction}.
 *
 * Matches Wolfram Language `RealDigits[x, b, len, n]`:
 * returns `{ digits, exponent }` such that `|x| ≈ sum_{i} digits[i] * b^(exponent - 1 - i)`.
 * For `x = 123.45` in base 10, `digits = [1, 2, 3, 4, 5]` and `exponent = 3`.
 * For `x = 0.0123`, `digits = [1, 2, 3]` and `exponent = -1`.
 *
 * @param x - Finite `number`, `bigint`, or {@link Fraction}
 * @param base - Integer radix `>= 2` (default `10`)
 * @param len - Optional number of digits to return (defaults to significant digits for floats)
 * @param startPos - Optional starting place exponent `n` (digit of `b^n` is returned first)
 * @returns `{ digits, exponent }`
 * @throws TypeError if `x` is not a `number`, `bigint`, or `Fraction`
 * @throws RangeError if `x` is non-finite, `base < 2`, or `len`/`startPos` is invalid
 *
 * @example
 * ```ts
 * realDigits(123.45);                      // { digits: [1, 2, 3, 4, 5], exponent: 3 }
 * realDigits(Math.PI, 10, 5);              // { digits: [3, 1, 4, 1, 5], exponent: 1 }
 * realDigits(new Fraction(1, 3), 10, 4);   // { digits: [3, 3, 3, 3], exponent: 0 }
 * realDigits(12.75, 2);                    // { digits: [1, 1, 0, 0, 1, 1], exponent: 4 }
 * ```
 */
export function realDigits(
  x: number | bigint | Fraction,
  base = 10,
  len?: number,
  startPos?: number
): RealDigitsResult {
  const b = assertBase(base, 'realDigits');
  if (len !== undefined) {
    if (typeof len !== 'number' || !Number.isInteger(len) || len < 0) {
      throw new RangeError('realDigits: len must be a non-negative integer');
    }
    assertAllocSize('realDigits', [len]);
  }
  if (startPos !== undefined) {
    if (typeof startPos !== 'number' || !Number.isSafeInteger(startPos)) {
      throw new RangeError('realDigits: startPos must be a safe integer');
    }
  }

  if (typeof x === 'bigint') {
    const abs = x < 0n ? -x : x;
    const defaultLen = len ?? (abs === 0n ? 1 : bigIntDigitsAbs(abs, BigInt(b)).length);
    return rationalRealDigits(abs, 1n, b, defaultLen, startPos);
  }
  if (isFraction(x)) {
    const absNum = x.numerator < 0n ? -x.numerator : x.numerator;
    const defaultLen = len ?? 16;
    return rationalRealDigits(absNum, x.denominator, b, defaultLen, startPos);
  }
  if (typeof x !== 'number') {
    throw new TypeError('realDigits: x must be a number, bigint, or Fraction');
  }
  if (!Number.isFinite(x)) {
    throw new RangeError('realDigits: x must be a finite number');
  }
  const absX = Math.abs(x);
  if (absX === 0) {
    return {
      digits: new Array<number>(len ?? 1).fill(0),
      exponent: startPos !== undefined ? startPos + 1 : 0,
    };
  }

  if (b === 10) {
    const dec = decimalDigitsOfPositiveFloat(absX);
    if (startPos === undefined && len === undefined) {
      return dec;
    }
    const targetLen = len ?? dec.digits.length;
    const firstPow = startPos !== undefined ? startPos : dec.exponent - 1;
    const digits: number[] = [];
    for (let i = 0; i < targetLen; i++) {
      const place = firstPow - i;
      const idx = dec.exponent - 1 - place;
      digits.push(idx >= 0 && idx < dec.digits.length ? dec.digits[idx] : 0);
    }
    return { digits, exponent: firstPow + 1 };
  }

  // Non-10 base: use exact binary64 dyadic rational.
  const exact = rationalApproximation(absX, 0);
  if (len === undefined && startPos === undefined && b === 2) {
    // Strip trailing zero bits for clean finite binary expansion (e.g. 12.75 -> [1,1,0,0,1,1], exp 4).
    let num = exact.numerator;
    let den = exact.denominator;
    while (num > 0n && (num & 1n) === 0n && den > 1n) {
      num >>= 1n;
      den >>= 1n;
    }
    // Exact binary digits length = bitLength(num) when den is a power of 2.
    let exp2 = 0;
    let tmp = den;
    while (tmp > 1n) {
      tmp >>= 1n;
      exp2++;
    }
    const numBits = num.toString(2);
    let bitEnd = numBits.length;
    while (bitEnd > 0 && numBits.charCodeAt(bitEnd - 1) === 48) bitEnd--;
    const stripped = bitEnd === numBits.length ? numBits : numBits.slice(0, bitEnd);
    const digits = Array.from(stripped, (ch) => (ch === '1' ? 1 : 0));
    return { digits, exponent: numBits.length - exp2 };
  }
  const targetLen = len ?? Math.ceil(53 / Math.log2(b));
  return rationalRealDigits(exact.numerator, exact.denominator, b, targetLen, startPos);
}

// =============================================================================
// DigitCount, IntegerExponent, IntegerLength, IntegerReverse (Rows 11, 17, 18, 55)
// =============================================================================

/**
 * Count digit occurrences in the base-`b` representation of integer `|n|`.
 *
 * Matches Wolfram Language `DigitCount[n, b, d]` conventions:
 * - When `digit` is omitted, returns an array of length `b` ordered `[count(1), count(2), ..., count(b-1), count(0)]`
 *   (digit `0` is **last**, following Mathematica).
 * - When `digit` is a single integer `0 <= d < b`, returns the count of digit `d`.
 * - When `digit` is an array of digits `[d1, ..., dm]`, returns the count of non-overlapping
 *   occurrences of that digit pattern.
 * - For `n === 0`, returns all zeros (matching Wolfram `DigitCount[0]`).
 *
 * @param n - Integer (`number` safe integer or `bigint`)
 * @param base - Integer radix `>= 2` (default `10`)
 * @param digit - Optional single digit or digit-sequence pattern to count
 * @returns Array of counts (length `base`) or a single count `number`
 * @throws TypeError if arguments have invalid types
 * @throws RangeError if `n` is not an integer, `base < 2`, or `digit` is out of range
 *
 * @example
 * ```ts
 * digitCount(102030);         // [1, 1, 1, 0, 0, 0, 0, 0, 0, 3]
 * digitCount(255, 2, 1);      // 8 (popcount)
 * digitCount(121212, 10, [1, 2]); // 3
 * ```
 */
export function digitCount(n: number | bigint, base?: number): number[];
export function digitCount(
  n: number | bigint,
  base: number,
  digit: number | readonly number[]
): number;
export function digitCount(
  n: number | bigint,
  base = 10,
  digit?: number | readonly number[]
): number[] | number {
  const big = assertExactInt(n, 'digitCount', 'n');
  const b = assertBase(base, 'digitCount');
  const abs = big < 0n ? -big : big;
  const digits = bigIntDigitsAbs(abs, BigInt(b));

  if (digit !== undefined) {
    if (typeof digit === 'number') {
      if (!Number.isInteger(digit) || digit < 0 || digit >= b) {
        throw new RangeError(`digitCount: digit must be an integer in [0, ${b - 1}]`);
      }
      let count = 0;
      for (const d of digits) {
        if (d === digit) count++;
      }
      return count;
    }
    if (Array.isArray(digit)) {
      if (digit.length === 0) {
        throw new RangeError('digitCount: digit pattern must be non-empty');
      }
      for (const d of digit) {
        if (typeof d !== 'number' || !Number.isInteger(d) || d < 0 || d >= b) {
          throw new RangeError(`digitCount: pattern digits must be integers in [0, ${b - 1}]`);
        }
      }
      let count = 0;
      let i = 0;
      while (i <= digits.length - digit.length) {
        let match = true;
        for (let j = 0; j < digit.length; j++) {
          if (digits[i + j] !== digit[j]) {
            match = false;
            break;
          }
        }
        if (match) {
          count++;
          i += digit.length;
        } else {
          i++;
        }
      }
      return count;
    }
    throw new TypeError('digitCount: digit must be a number or an array of numbers');
  }

  assertAllocSize('digitCount', [b]);
  // Wolfram order: [count(1), count(2), ..., count(b - 1), count(0)].
  const counts = new Array<number>(b).fill(0);
  for (const d of digits) {
    const idx = d === 0 ? b - 1 : d - 1;
    counts[idx]++;
  }
  return counts;
}

/**
 * Highest power of `base` that divides integer `n` (`b`-adic valuation `v_b(n)`).
 *
 * Matches Wolfram Language `IntegerExponent[n, b]`: returns `Infinity` when `n === 0`.
 *
 * @param n - Integer (`number` safe integer or `bigint`)
 * @param base - Integer radix `>= 2` (default `10`)
 * @returns Non-negative integer exponent (or `Infinity` when `n === 0`)
 * @throws TypeError if `n` or `base` has an invalid type
 * @throws RangeError if `n` is not an integer or `base < 2`
 *
 * @example
 * ```ts
 * integerExponent(12000);     // 3
 * integerExponent(24, 2);     // 3
 * integerExponent(-54, 3);    // 3
 * integerExponent(0, 10);     // Infinity
 * ```
 */
export function integerExponent(n: number | bigint, base = 10): number {
  const big = assertExactInt(n, 'integerExponent', 'n');
  const b = BigInt(assertBase(base, 'integerExponent'));
  if (big === 0n) return Infinity;
  let m = big < 0n ? -big : big;
  let exp = 0;
  while (m % b === 0n) {
    m /= b;
    exp++;
  }
  return exp;
}

/**
 * Number of digits of `|n|` in base `base`.
 *
 * Matches Wolfram Language `IntegerLength[n, b]`: returns `0` for `n === 0`.
 *
 * @param n - Integer (`number` safe integer or `bigint`)
 * @param base - Integer radix `>= 2` (default `10`)
 * @returns Non-negative digit count (`0` when `n === 0`)
 * @throws TypeError if `n` or `base` has an invalid type
 * @throws RangeError if `n` is not an integer or `base < 2`
 *
 * @example
 * ```ts
 * integerLength(0);       // 0
 * integerLength(12345);   // 5
 * integerLength(-99);     // 2
 * integerLength(8, 2);    // 4
 * ```
 */
export function integerLength(n: number | bigint, base = 10): number {
  const big = assertExactInt(n, 'integerLength', 'n');
  const b = assertBase(base, 'integerLength');
  const abs = big < 0n ? -big : big;
  if (abs === 0n) return 0;
  if (b === 10) return abs.toString(10).length;
  if (b === 2) return abs.toString(2).length;
  if (b === 16) return abs.toString(16).length;
  let m = abs;
  const bigB = BigInt(b);
  let len = 0;
  while (m > 0n) {
    m /= bigB;
    len++;
  }
  return len;
}

/**
 * Reverse the base-`b` digits of integer `n`, preserving sign and dropping leading zeros.
 *
 * Matches Wolfram Language `IntegerReverse[n, b]`.
 *
 * @param n - Integer (`number` safe integer or `bigint`)
 * @param base - Integer radix `>= 2` (default `10`)
 * @returns Digit-reversed integer (same numeric type as `n`)
 * @throws TypeError if `n` or `base` has an invalid type
 * @throws RangeError if `n` is not an integer, `base < 2`, or a `number` result overflows
 *
 * @example
 * ```ts
 * integerReverse(1234);    // 4321
 * integerReverse(1200);    // 21
 * integerReverse(-123);    // -321
 * integerReverse(10, 2);   // 5 (1010_2 -> 0101_2)
 * ```
 */
export function integerReverse(n: number, base?: number): number;
export function integerReverse(n: bigint, base?: number): bigint;
export function integerReverse(n: number | bigint, base = 10): number | bigint {
  const big = assertExactInt(n, 'integerReverse', 'n');
  const b = BigInt(assertBase(base, 'integerReverse'));
  if (big === 0n) return typeof n === 'bigint' ? 0n : 0;
  const sign = big < 0n ? -1n : 1n;
  let m = big < 0n ? -big : big;
  let rev = 0n;
  while (m > 0n) {
    rev = rev * b + (m % b);
    m /= b;
  }
  const result = sign * rev;
  if (typeof n === 'bigint') return result;
  if (result < MIN_SAFE_BIG || result > MAX_SAFE_BIG) {
    throw new RangeError('integerReverse: result exceeds safe integer range; pass a bigint');
  }
  return Number(result);
}

// =============================================================================
// MantissaExponent, NumberDecompose, NumberCompose, NumberExpand, NumberDigit
// =============================================================================

/**
 * Decompose a real number `x` into `{ mantissa, exponent }` in base `base` such that
 * `x === mantissa * base^exponent` and `1 / base <= |mantissa| < 1` (for `x !== 0`).
 *
 * Matches Wolfram Language `MantissaExponent[x, b]`. Returns `{ mantissa: 0, exponent: 0 }`
 * for `x === 0` and `{ mantissa: NaN, exponent: NaN }` for `NaN` or `±Infinity`.
 *
 * @param x - Real number
 * @param base - Positive real base `> 1` (default `10`)
 * @returns `{ mantissa, exponent }`
 * @throws TypeError if `x` or `base` is not a `number`
 * @throws RangeError if `base <= 1` or non-finite
 *
 * @example
 * ```ts
 * mantissaExponent(123.45);  // { mantissa: 0.12345, exponent: 3 }
 * mantissaExponent(100);     // { mantissa: 0.1, exponent: 3 }
 * mantissaExponent(8, 2);    // { mantissa: 0.5, exponent: 4 }
 * ```
 */
export function mantissaExponent(x: number, base = 10): MantissaExponentResult {
  if (typeof x !== 'number') {
    throw new TypeError('mantissaExponent: x must be a number');
  }
  if (typeof base !== 'number') {
    throw new TypeError('mantissaExponent: base must be a number');
  }
  if (!Number.isFinite(base) || base <= 1) {
    throw new RangeError('mantissaExponent: base must be a finite number > 1');
  }
  if (!Number.isFinite(x)) {
    return { mantissa: NaN, exponent: NaN };
  }
  if (x === 0) {
    return { mantissa: 0, exponent: 0 };
  }
  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x);
  const logB =
    base === 10 ? Math.log10(absX) : base === 2 ? Math.log2(absX) : Math.log(absX) / Math.log(base);
  let exp = Math.floor(logB) + 1;
  let mant = absX / Math.pow(base, exp);
  const invBase = 1 / base;
  // Correct boundary rounding (e.g. log10(1000) rounding to 2.9999999999999996).
  while (mant >= 1) {
    mant /= base;
    exp++;
  }
  while (mant < invBase) {
    mant *= base;
    exp--;
  }
  return { mantissa: sign * mant, exponent: exp };
}

/**
 * Greedily decompose `x` into coefficients along a descending basis `[u1, u2, ..., uk]`.
 *
 * Matches Wolfram Language `NumberDecompose[x, basis]`: returns `[c1, ..., ck]` where
 * `c1, ..., c_{k-1}` are integers (truncated toward zero) and `ck` holds the exact
 * remainder in units of `uk`, so `sum(c_i * u_i) === x`.
 *
 * @param x - Finite real number to decompose
 * @param basis - Non-empty array of positive finite basis units
 * @returns Coefficient array `[c1, ..., ck]`
 * @throws TypeError if `x` is not a number or `basis` is not an array of numbers
 * @throws RangeError if `x` is non-finite, `basis` is empty, or any basis unit is `<= 0`
 *
 * @example
 * ```ts
 * numberDecompose(3661, [3600, 60, 1]);     // [1, 1, 1]
 * numberDecompose(10.75, [5, 1, 0.25]);     // [2, 0, 3]
 * numberDecompose(-3661, [3600, 60, 1]);    // [-1, -1, -1]
 * ```
 */
export function numberDecompose(x: number, basis: readonly number[]): number[] {
  if (typeof x !== 'number') {
    throw new TypeError('numberDecompose: x must be a number');
  }
  if (!Number.isFinite(x)) {
    throw new RangeError('numberDecompose: x must be a finite number');
  }
  if (!Array.isArray(basis)) {
    throw new TypeError('numberDecompose: basis must be an array of numbers');
  }
  if (basis.length === 0) {
    throw new RangeError('numberDecompose: basis must be non-empty');
  }
  for (let i = 0; i < basis.length; i++) {
    if (typeof basis[i] !== 'number') {
      throw new TypeError(`numberDecompose: basis[${i}] must be a number`);
    }
    if (!Number.isFinite(basis[i]) || basis[i] <= 0) {
      throw new RangeError(`numberDecompose: basis[${i}] must be a positive finite number`);
    }
  }
  const out: number[] = [];
  let rem = x;
  for (let i = 0; i < basis.length - 1; i++) {
    const u = basis[i];
    const q = Math.trunc(rem / u);
    const cleanQ = Object.is(q, -0) ? 0 : q;
    out.push(cleanQ);
    rem -= cleanQ * u;
  }
  const last = rem / basis[basis.length - 1];
  out.push(Object.is(last, -0) ? 0 : last);
  return out;
}

/**
 * Reconstruct a number from basis coefficients and units (`sum(coeffs[i] * basis[i])`).
 *
 * Inverse of {@link numberDecompose}; matches Wolfram Language `NumberCompose[coeffs, basis]`.
 *
 * @param coeffs - Array of coefficients
 * @param basis - Array of basis units (same length as `coeffs`)
 * @returns Linear combination `sum(coeffs[i] * basis[i])`
 * @throws TypeError if `coeffs` or `basis` is not an array of numbers
 * @throws RangeError if arrays have different lengths or are empty
 *
 * @example
 * ```ts
 * numberCompose([1, 1, 1], [3600, 60, 1]); // 3661
 * numberCompose([2, 0, 3], [5, 1, 0.25]);  // 10.75
 * ```
 */
export function numberCompose(coeffs: readonly number[], basis: readonly number[]): number {
  if (!Array.isArray(coeffs) || !Array.isArray(basis)) {
    throw new TypeError('numberCompose: coeffs and basis must be arrays of numbers');
  }
  if (coeffs.length === 0 || coeffs.length !== basis.length) {
    throw new RangeError('numberCompose: coeffs and basis must be non-empty and have equal length');
  }
  let total = 0;
  for (let i = 0; i < coeffs.length; i++) {
    if (typeof coeffs[i] !== 'number' || typeof basis[i] !== 'number') {
      throw new TypeError(`numberCompose: elements at index ${i} must be numbers`);
    }
    total += coeffs[i] * basis[i];
  }
  return total;
}

/**
 * Expand a number into its positional base-`b` place-value components whose sum equals `x`.
 *
 * Matches Wolfram Language `NumberExpand[x, b]`.
 *
 * @param x - Finite `number` or `bigint`
 * @param base - Integer radix `>= 2` (default `10`)
 * @returns Array of positional terms summing to `x`
 * @throws TypeError if `x` or `base` has an invalid type
 * @throws RangeError if `x` is non-finite or `base < 2`
 *
 * @example
 * ```ts
 * numberExpand(1234);   // [1000, 200, 30, 4]
 * numberExpand(-123);   // [-100, -20, -3]
 * numberExpand(12.34);  // [10, 2, 0.3, 0.04]
 * numberExpand(123n);   // [100n, 20n, 3n]
 * ```
 */
export function numberExpand(x: bigint, base?: number): bigint[];
export function numberExpand(x: number, base?: number): number[];
export function numberExpand(x: number | bigint, base = 10): number[] | bigint[] {
  const b = assertBase(base, 'numberExpand');
  if (typeof x === 'bigint') {
    if (x === 0n) return [0n];
    const sign = x < 0n ? -1n : 1n;
    const digits = bigIntDigitsAbs(x < 0n ? -x : x, BigInt(b));
    const bigB = BigInt(b);
    const out: bigint[] = [];
    for (let i = 0; i < digits.length; i++) {
      const place = bigB ** BigInt(digits.length - 1 - i);
      out.push(sign * BigInt(digits[i]) * place);
    }
    return out;
  }
  if (typeof x !== 'number') {
    throw new TypeError('numberExpand: x must be a number or bigint');
  }
  if (!Number.isFinite(x)) {
    throw new RangeError('numberExpand: x must be a finite number');
  }
  if (x === 0) return [0];
  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x);
  if (Number.isSafeInteger(absX)) {
    const digits = bigIntDigitsAbs(BigInt(absX), BigInt(b));
    const out: number[] = [];
    for (let i = 0; i < digits.length; i++) {
      const place = digits.length - 1 - i;
      const d = digits[i];
      out.push(d === 0 ? 0 : sign * d * Math.pow(b, place));
    }
    return out;
  }
  const rd = realDigits(absX, b);
  const out: number[] = [];
  for (let i = 0; i < rd.digits.length; i++) {
    const place = rd.exponent - 1 - i;
    const d = rd.digits[i];
    if (d === 0) {
      out.push(0);
    } else if (b === 10 && place < 0) {
      // Exact decimal float literal parsing avoids 3 * 0.1 = 0.30000000000000004.
      out.push(sign * Number(`${d}e${place}`));
    } else {
      out.push(sign * d * Math.pow(b, place));
    }
  }
  return out;
}

/**
 * Extract the digit at place `base^n` in the base-`base` representation of `|x|`.
 *
 * Matches Wolfram Language `NumberDigit[x, n, b]`: `n = 0` is the units digit,
 * `n = 1` is the `b`'s place, `n = -1` is the `1/b`'s place, etc.
 * Returns `NaN` when `x` or `n` is non-finite (`NaN` or `±Infinity`).
 *
 * @param x - Real `number`, `bigint`, or {@link Fraction}
 * @param n - Place exponent (integer; `0` = units, `-1` = first fractional digit)
 * @param base - Integer radix `>= 2` (default `10`)
 * @returns Integer digit in `[0, base - 1]` (or `NaN` for non-finite `x` or `n`)
 * @throws TypeError if arguments have invalid types
 * @throws RangeError if `n` is a finite non-integer or `base < 2`
 *
 * @example
 * ```ts
 * numberDigit(1234.56, 2);   // 2 (hundreds)
 * numberDigit(1234.56, 0);   // 4 (units)
 * numberDigit(1234.56, -1);  // 5 (tenths)
 * numberDigit(1234.56, -2);  // 6 (hundredths)
 * numberDigit(1234, 5);      // 0
 * ```
 */
export function numberDigit(x: number | bigint | Fraction, n: number, base = 10): number {
  if (typeof base !== 'number') {
    throw new TypeError('numberDigit: base must be a number');
  }
  if (Number.isNaN(base)) return NaN;
  const b = assertBase(base, 'numberDigit');

  if (typeof n !== 'number') {
    throw new TypeError('numberDigit: n must be a number');
  }
  if (!Number.isFinite(n)) return NaN;
  if (!Number.isSafeInteger(n)) {
    throw new RangeError('numberDigit: n must be a safe integer');
  }

  if (typeof x === 'bigint') {
    if (n < 0) return 0;
    const abs = x < 0n ? -x : x;
    const bigB = BigInt(b);
    return Number((abs / bigB ** BigInt(n)) % bigB);
  }
  if (isFraction(x)) {
    const absNum = x.numerator < 0n ? -x.numerator : x.numerator;
    return rationalRealDigits(absNum, x.denominator, b, 1, n).digits[0];
  }
  if (typeof x !== 'number') {
    throw new TypeError('numberDigit: x must be a number, bigint, or Fraction');
  }
  if (!Number.isFinite(x)) return NaN;
  if (x === 0) return 0;
  const absX = Math.abs(x);
  if (b === 10) {
    const dec = decimalDigitsOfPositiveFloat(absX);
    const idx = dec.exponent - 1 - n;
    return idx >= 0 && idx < dec.digits.length ? dec.digits[idx] : 0;
  }
  const exact = rationalApproximation(absX, 0);
  return rationalRealDigits(exact.numerator, exact.denominator, b, 1, n).digits[0];
}

// =============================================================================
// IntegerName, RomanNumeral, FromRomanNumeral (Rows 54, 80, 52)
// =============================================================================

const ONES = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];

const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

const SHORT_SCALES = [
  '',
  'thousand',
  'million',
  'billion',
  'trillion',
  'quadrillion',
  'quintillion',
  'sextillion',
  'septillion',
  'octillion',
  'nonillion',
  'decillion',
  'undecillion',
  'duodecillion',
  'tredecillion',
  'quattuordecillion',
  'quindecillion',
  'sexdecillion',
  'septendecillion',
  'octodecillion',
  'novemdecillion',
  'vigintillion',
];

const IRREGULAR_ORDINALS: Record<string, string> = {
  one: 'first',
  two: 'second',
  three: 'third',
  five: 'fifth',
  eight: 'eighth',
  nine: 'ninth',
  twelve: 'twelfth',
};

function chunkUnderThousand(n: number): string {
  const parts: string[] = [];
  const hundreds = Math.floor(n / 100);
  const rem = n % 100;
  if (hundreds > 0) {
    parts.push(`${ONES[hundreds]} hundred`);
  }
  if (rem > 0) {
    if (rem < 20) {
      parts.push(ONES[rem]);
    } else {
      const t = Math.floor(rem / 10);
      const u = rem % 10;
      parts.push(u === 0 ? TENS[t] : `${TENS[t]}-${ONES[u]}`);
    }
  }
  return parts.join(' ');
}

function toOrdinalWord(word: string): string {
  if (word in IRREGULAR_ORDINALS) return IRREGULAR_ORDINALS[word];
  if (word.endsWith('y')) return `${word.slice(0, -1)}ieth`;
  return `${word}th`;
}

/**
 * Convert an integer into its English name (`'Words'`/`'Cardinal'` or `'Ordinal'`).
 *
 * Matches Wolfram Language `IntegerName[n, format]`. Supports `number` safe integers
 * and `bigint` values with magnitude `< 10^66` (up to vigintillion).
 *
 * @param n - Integer (`number` safe integer or `bigint`)
 * @param format - `'Words'` / `'Cardinal'` (default) or `'Ordinal'`
 * @returns English name string
 * @throws TypeError if `n` is not a `number` or `bigint`, or `format` is invalid
 * @throws RangeError if `n` is not an integer or exceeds `10^66 - 1`
 *
 * @example
 * ```ts
 * integerName(0);              // 'zero'
 * integerName(42);             // 'forty-two'
 * integerName(1001);           // 'one thousand one'
 * integerName(-17);            // 'negative seventeen'
 * integerName(22, 'Ordinal');  // 'twenty-second'
 * ```
 */
export function integerName(n: number | bigint, format: IntegerNameFormat = 'Words'): string {
  if (format !== 'Words' && format !== 'Cardinal' && format !== 'Ordinal') {
    throw new TypeError('integerName: format must be "Words", "Cardinal", or "Ordinal"');
  }
  const big = assertExactInt(n, 'integerName', 'n');
  if (big === 0n) {
    return format === 'Ordinal' ? 'zeroth' : 'zero';
  }
  const negative = big < 0n;
  let rem = negative ? -big : big;
  const groups: number[] = [];
  while (rem > 0n) {
    groups.push(Number(rem % 1000n));
    rem /= 1000n;
  }
  if (groups.length > SHORT_SCALES.length) {
    throw new RangeError('integerName: |n| exceeds maximum supported scale (10^66 - 1)');
  }
  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    if (groups[i] === 0) continue;
    const chunk = chunkUnderThousand(groups[i]);
    const scale = SHORT_SCALES[i];
    parts.push(scale ? `${chunk} ${scale}` : chunk);
  }
  let words = parts.join(' ');
  if (format === 'Ordinal') {
    const lastSpace = words.lastIndexOf(' ');
    const lastHyphen = words.lastIndexOf('-');
    const splitAt = Math.max(lastSpace, lastHyphen);
    if (splitAt === -1) {
      words = toOrdinalWord(words);
    } else {
      words = words.slice(0, splitAt + 1) + toOrdinalWord(words.slice(splitAt + 1));
    }
  }
  return negative ? `negative ${words}` : words;
}

const ROMAN_TABLE: readonly [number, string][] = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];

const ROMAN_VALUES: Record<string, number> = {
  I: 1,
  V: 5,
  X: 10,
  L: 50,
  C: 100,
  D: 500,
  M: 1000,
};

const STRICT_ROMAN_RE = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;

/**
 * Convert an integer in `[-3999, 3999]` to its standard subtractive Roman numeral.
 *
 * Matches Wolfram Language `RomanNumeral[n]`: `0` maps to `'N'` (nulla), positive
 * integers `1..3999` map to standard uppercase Roman numerals, and negative integers
 * `-3999..-1` are prefixed with `'-'`.
 *
 * @param n - Integer in `[-3999, 3999]`
 * @returns Roman numeral string
 * @throws TypeError if `n` is not a `number` or `bigint`
 * @throws RangeError if `n` is not an integer or outside `[-3999, 3999]`
 *
 * @example
 * ```ts
 * romanNumeral(1994); // 'MCMXCIV'
 * romanNumeral(2026); // 'MMXXVI'
 * romanNumeral(0);    // 'N'
 * romanNumeral(-42);  // '-XLII'
 * ```
 */
export function romanNumeral(n: number | bigint): string {
  const big = assertExactInt(n, 'romanNumeral', 'n');
  if (big < -3999n || big > 3999n) {
    throw new RangeError('romanNumeral: n must be an integer in [-3999, 3999]');
  }
  const num = Number(big);
  if (num === 0) return 'N';
  const sign = num < 0 ? '-' : '';
  let rem = Math.abs(num);
  let out = '';
  for (const [val, sym] of ROMAN_TABLE) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return sign + out;
}

/**
 * Parse a standard Roman numeral string into an integer.
 *
 * Matches Wolfram Language `FromRomanNumeral[str]`: case-insensitive, accepts `'N'` for `0`
 * and an optional leading `'-'` for negative numerals. Rejects non-canonical or malformed
 * strings with a `RangeError`.
 *
 * @param str - Roman numeral string
 * @returns Integer value in `[-3999, 3999]`
 * @throws TypeError if `str` is not a `string`
 * @throws RangeError if `str` is empty or not a valid Roman numeral
 *
 * @example
 * ```ts
 * fromRomanNumeral('MCMXCIV'); // 1994
 * fromRomanNumeral('xlii');    // 42
 * fromRomanNumeral('N');       // 0
 * fromRomanNumeral('-IX');     // -9
 * ```
 */
export function fromRomanNumeral(str: string): number {
  if (typeof str !== 'string') {
    throw new TypeError('fromRomanNumeral: input must be a string');
  }
  const trimmed = str.trim().toUpperCase();
  if (trimmed.length === 0) {
    throw new RangeError('fromRomanNumeral: input must be non-empty');
  }
  if (trimmed === 'N') return 0;
  let sign = 1;
  let body = trimmed;
  if (body[0] === '-') {
    sign = -1;
    body = body.slice(1);
  }
  if (body.length === 0 || !STRICT_ROMAN_RE.test(body)) {
    throw new RangeError(`fromRomanNumeral: invalid Roman numeral "${str}"`);
  }
  let total = 0;
  for (let i = 0; i < body.length; i++) {
    const curr = ROMAN_VALUES[body[i]];
    const next = i + 1 < body.length ? ROMAN_VALUES[body[i + 1]] : 0;
    total += curr < next ? -curr : curr;
  }
  return sign * total;
}

// =============================================================================
// Character Codes & Counts (Rows 84, 51, 44)
// =============================================================================

/**
 * Convert a string into an array of integer character codes.
 *
 * Matches Wolfram Language `ToCharacterCode[string, encoding]`:
 * - `'Unicode'` (default): full Unicode code points (`0..0x10FFFF`, handling surrogate pairs).
 * - `'UTF-8'`: UTF-8 byte sequence (`0..255`).
 * - `'ASCII'`: 7-bit ASCII codes (`0..127`; throws `RangeError` for non-ASCII characters).
 *
 * @param str - Input string
 * @param encoding - `'Unicode'` (default), `'UTF-8'`, or `'ASCII'`
 * @returns Array of integer character codes
 * @throws TypeError if `str` is not a `string` or `encoding` is unrecognized
 * @throws RangeError if `encoding === 'ASCII'` and `str` contains a character `> 127`
 *
 * @example
 * ```ts
 * toCharacterCode('ABC');       // [65, 66, 67]
 * toCharacterCode('π', 'UTF-8'); // [207, 128]
 * ```
 */
export function toCharacterCode(str: string, encoding: CharacterEncoding = 'Unicode'): number[] {
  if (typeof str !== 'string') {
    throw new TypeError('toCharacterCode: str must be a string');
  }
  if (encoding === 'Unicode') {
    const out: number[] = [];
    for (const ch of str) {
      const cp = ch.codePointAt(0);
      if (cp !== undefined) out.push(cp);
    }
    return out;
  }
  if (encoding === 'UTF-8') {
    return Array.from(utf8Encode(str));
  }
  if (encoding === 'ASCII') {
    const out: number[] = [];
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      if (code > 127) {
        throw new RangeError(`toCharacterCode: character at index ${i} is outside ASCII range`);
      }
      out.push(code);
    }
    return out;
  }
  throw new TypeError('toCharacterCode: encoding must be "Unicode", "UTF-8", or "ASCII"');
}

/**
 * Reconstruct a string from a single character code or an array of character codes.
 *
 * Inverse of {@link toCharacterCode}; matches Wolfram Language `FromCharacterCode[codes, encoding]`.
 *
 * @param codes - Single integer code or array of integer codes
 * @param encoding - `'Unicode'` (default), `'UTF-8'`, or `'ASCII'`
 * @returns Decoded string
 * @throws TypeError if `codes` or `encoding` has an invalid type
 * @throws RangeError if any code point / byte is out of range for `encoding`
 *
 * @example
 * ```ts
 * fromCharacterCode([65, 66, 67]);      // 'ABC'
 * fromCharacterCode(960);               // 'π'
 * fromCharacterCode([207, 128], 'UTF-8'); // 'π'
 * ```
 */
export function fromCharacterCode(
  codes: number | readonly number[],
  encoding: CharacterEncoding = 'Unicode'
): string {
  const list = typeof codes === 'number' ? [codes] : codes;
  if (!Array.isArray(list)) {
    throw new TypeError('fromCharacterCode: codes must be a number or an array of numbers');
  }
  if (encoding === 'Unicode') {
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (typeof c !== 'number') {
        throw new TypeError(`fromCharacterCode: codes[${i}] must be a number`);
      }
      if (!Number.isInteger(c) || c < 0 || c > 0x10ffff) {
        throw new RangeError(`fromCharacterCode: invalid Unicode code point ${c}`);
      }
    }
    const chunks: string[] = [];
    const CHUNK = 8192;
    for (let off = 0; off < list.length; off += CHUNK) {
      chunks.push(String.fromCodePoint(...list.slice(off, off + CHUNK)));
    }
    return chunks.join('');
  }
  if (encoding === 'UTF-8') {
    const bytes = new Uint8Array(list.length);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (typeof b !== 'number' || !Number.isInteger(b) || b < 0 || b > 255) {
        throw new RangeError(
          `fromCharacterCode: UTF-8 byte at index ${i} must be an integer in [0, 255]`
        );
      }
      bytes[i] = b;
    }
    return utf8Decode(bytes);
  }
  if (encoding === 'ASCII') {
    const chars: string[] = [];
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (typeof c !== 'number' || !Number.isInteger(c) || c < 0 || c > 127) {
        throw new RangeError(
          `fromCharacterCode: ASCII code at index ${i} must be an integer in [0, 127]`
        );
      }
      chars.push(String.fromCharCode(c));
    }
    return chars.join('');
  }
  throw new TypeError('fromCharacterCode: encoding must be "Unicode", "UTF-8", or "ASCII"');
}

/**
 * Count occurrences of each character (or `n`-character substring) in a string.
 *
 * Matches Wolfram Language `CharacterCounts[string, n]` (default `n = 1`): keys are
 * ordered by descending frequency (breaking ties by first appearance), using full
 * Unicode code points rather than UTF-16 code units.
 *
 * @param str - Input string
 * @param n - Substring length (positive integer, default `1`)
 * @returns Record mapping each character / `n`-gram to its count
 * @throws TypeError if `str` is not a `string` or `n` is not a `number`
 * @throws RangeError if `n < 1` or is not an integer
 *
 * @example
 * ```ts
 * characterCounts('banana');    // { a: 3, n: 2, b: 1 }
 * characterCounts('banana', 2); // { an: 2, na: 2, ba: 1 }
 * ```
 */
export function characterCounts(str: string, n = 1): Record<string, number> {
  if (typeof str !== 'string') {
    throw new TypeError('characterCounts: str must be a string');
  }
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 1) {
    throw new RangeError('characterCounts: n must be a positive integer');
  }
  const chars = Array.from(str);
  const counts = new Map<string, number>();
  if (n === 1) {
    for (const ch of chars) {
      counts.set(ch, (counts.get(ch) ?? 0) + 1);
    }
  } else {
    for (let i = 0; i <= chars.length - n; i++) {
      const gram = chars.slice(i, i + n).join('');
      counts.set(gram, (counts.get(gram) ?? 0) + 1);
    }
  }
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const out: Record<string, number> = {};
  for (const [k, v] of sorted) {
    out[k] = v;
  }
  return out;
}

// =============================================================================
// ByteArray, BaseEncode, BaseDecode (Rows 43, 38, 37)
// =============================================================================

const BASE64_STD = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const BASE64_URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const BASE32_STD = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const BASE16_HEX = '0123456789ABCDEF';
const BASE85_RFC1924 =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-;<=>?@^_`{|}~';

function encodeBase64Core(bytes: Uint8Array, alphabet: string, pad: boolean): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const has1 = i + 1 < bytes.length;
    const has2 = i + 2 < bytes.length;
    const b1 = has1 ? bytes[i + 1] : 0;
    const b2 = has2 ? bytes[i + 2] : 0;
    const triple = (b0 << 16) | (b1 << 8) | b2;
    out += alphabet[(triple >>> 18) & 0x3f];
    out += alphabet[(triple >>> 12) & 0x3f];
    out += has1 ? alphabet[(triple >>> 6) & 0x3f] : pad ? '=' : '';
    out += has2 ? alphabet[triple & 0x3f] : pad ? '=' : '';
  }
  return out;
}

function decodeBase64Core(input: string, alphabet: string, fnName: string): Uint8Array {
  const clean = input.replace(/\s+/g, '');
  if (clean.length === 0) return new Uint8Array(0);
  const stripped = clean.replace(/=+$/, '');
  const padLen = clean.length - stripped.length;
  if (padLen > 2 || stripped.length % 4 === 1) {
    throw new RangeError(`${fnName}: invalid Base64 length or padding`);
  }
  if (padLen > 0 && clean.length % 4 !== 0) {
    throw new RangeError(`${fnName}: padded Base64 length must be a multiple of 4`);
  }
  const lookup = new Int16Array(128).fill(-1);
  for (let i = 0; i < alphabet.length; i++) {
    lookup[alphabet.charCodeAt(i)] = i;
  }
  const out: number[] = [];
  for (let i = 0; i < stripped.length; i += 4) {
    const rem = Math.min(4, stripped.length - i);
    const vals: number[] = [0, 0, 0, 0];
    for (let j = 0; j < rem; j++) {
      const code = stripped.charCodeAt(i + j);
      const v = code < 128 ? lookup[code] : -1;
      if (v === -1) {
        throw new RangeError(`${fnName}: invalid Base64 character "${stripped[i + j]}"`);
      }
      vals[j] = v;
    }
    const triple = (vals[0] << 18) | (vals[1] << 12) | (vals[2] << 6) | vals[3];
    out.push((triple >>> 16) & 0xff);
    if (rem >= 3) out.push((triple >>> 8) & 0xff);
    if (rem >= 4) out.push(triple & 0xff);
  }
  return new Uint8Array(out);
}

function encodeBase32Core(bytes: Uint8Array): string {
  let out = '';
  let buffer = 0;
  let bitsLeft = 0;
  for (let i = 0; i < bytes.length; i++) {
    buffer = (buffer << 8) | bytes[i];
    bitsLeft += 8;
    while (bitsLeft >= 5) {
      bitsLeft -= 5;
      out += BASE32_STD[(buffer >>> bitsLeft) & 0x1f];
    }
  }
  if (bitsLeft > 0) {
    out += BASE32_STD[(buffer << (5 - bitsLeft)) & 0x1f];
  }
  while (out.length % 8 !== 0) {
    out += '=';
  }
  return out;
}

function decodeBase32Core(input: string): Uint8Array {
  const clean = input.replace(/\s+/g, '').toUpperCase();
  if (clean.length === 0) return new Uint8Array(0);
  const stripped = clean.replace(/=+$/, '');
  const lookup = new Int16Array(128).fill(-1);
  for (let i = 0; i < BASE32_STD.length; i++) {
    lookup[BASE32_STD.charCodeAt(i)] = i;
  }
  const out: number[] = [];
  let buffer = 0;
  let bitsLeft = 0;
  for (let i = 0; i < stripped.length; i++) {
    const code = stripped.charCodeAt(i);
    const v = code < 128 ? lookup[code] : -1;
    if (v === -1) {
      throw new RangeError(`baseDecode: invalid Base32 character "${stripped[i]}"`);
    }
    buffer = (buffer << 5) | v;
    bitsLeft += 5;
    if (bitsLeft >= 8) {
      bitsLeft -= 8;
      out.push((buffer >>> bitsLeft) & 0xff);
    }
  }
  return new Uint8Array(out);
}

function encodeBase85Core(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 4) {
    const rem = Math.min(4, bytes.length - i);
    let val = 0;
    for (let j = 0; j < 4; j++) {
      val = val * 256 + (j < rem ? bytes[i + j] : 0);
    }
    const chars = new Array<string>(5);
    for (let j = 4; j >= 0; j--) {
      chars[j] = BASE85_RFC1924[val % 85];
      val = Math.floor(val / 85);
    }
    out += chars.slice(0, rem + 1).join('');
  }
  return out;
}

function decodeBase85Core(input: string): Uint8Array {
  const clean = input.replace(/\s+/g, '');
  if (clean.length === 0) return new Uint8Array(0);
  if (clean.length % 5 === 1) {
    throw new RangeError('baseDecode: invalid Base85 length');
  }
  const lookup = new Int16Array(128).fill(-1);
  for (let i = 0; i < BASE85_RFC1924.length; i++) {
    lookup[BASE85_RFC1924.charCodeAt(i)] = i;
  }
  const out: number[] = [];
  for (let i = 0; i < clean.length; i += 5) {
    const rem = Math.min(5, clean.length - i);
    let val = 0;
    for (let j = 0; j < 5; j++) {
      if (j < rem) {
        const code = clean.charCodeAt(i + j);
        const v = code < 128 ? lookup[code] : -1;
        if (v === -1) {
          throw new RangeError(`baseDecode: invalid Base85 character "${clean[i + j]}"`);
        }
        val = val * 85 + v;
      } else {
        val = val * 85 + 84;
      }
    }
    if (val > 0xffffffff) {
      throw new RangeError('baseDecode: Base85 block overflows 32 bits');
    }
    const byteCount = rem - 1;
    for (let j = 0; j < byteCount; j++) {
      out.push((val >>> (24 - 8 * j)) & 0xff);
    }
  }
  return new Uint8Array(out);
}

/**
 * Construct a validated `Uint8Array` byte sequence from byte values, another `Uint8Array`,
 * or a Base64 string.
 *
 * Matches Wolfram Language `ByteArray[{b1, b2, ...}]` and `ByteArray["base64"]`.
 *
 * @param input - Array of integers in `0..255`, `Uint8Array`, or Base64 string
 * @returns Newly allocated `Uint8Array`
 * @throws TypeError if `input` is not an array, `Uint8Array`, or `string`
 * @throws RangeError if any element is not an integer in `[0, 255]` or the Base64 string is invalid
 *
 * @example
 * ```ts
 * byteArray([72, 105]);  // Uint8Array [72, 105]
 * byteArray('SGk=');     // Uint8Array [72, 105]
 * ```
 */
export function byteArray(input: readonly number[] | Uint8Array | string): Uint8Array {
  if (input instanceof Uint8Array) {
    return new Uint8Array(input);
  }
  if (typeof input === 'string') {
    return decodeBase64Core(input, BASE64_STD, 'byteArray');
  }
  if (!Array.isArray(input)) {
    throw new TypeError('byteArray: input must be an array of bytes, Uint8Array, or Base64 string');
  }
  const out = new Uint8Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const b = input[i];
    if (typeof b !== 'number') {
      throw new TypeError(`byteArray: element at index ${i} must be a number`);
    }
    if (!Number.isInteger(b) || b < 0 || b > 255) {
      throw new RangeError(
        `byteArray: byte value at index ${i} (${b}) must be an integer in [0, 255]`
      );
    }
    out[i] = b;
  }
  return out;
}

/**
 * Encode binary data (or a UTF-8 string) into text using `'Base64'`, `'Base64URL'`,
 * `'Base32'`, `'Base16'` / `'Hex'`, or `'Base85'` (RFC 1924).
 *
 * Matches Wolfram Language `BaseEncode[ba, format]`. Pure ES2022 with no Node/DOM dependencies.
 *
 * @param data - `Uint8Array`, array of byte integers `0..255`, or UTF-8 string
 * @param encoding - Target encoding format (default `'Base64'`)
 * @returns Encoded ASCII string
 * @throws TypeError if `data` or `encoding` has an invalid type
 * @throws RangeError if byte array elements are outside `0..255`
 *
 * @example
 * ```ts
 * baseEncode('Hello');                 // 'SGVsbG8='
 * baseEncode([255, 0, 170], 'Base16'); // 'FF00AA'
 * ```
 */
export function baseEncode(
  data: Uint8Array | readonly number[] | string,
  encoding: BaseEncoding = 'Base64'
): string {
  let bytes: Uint8Array;
  if (data instanceof Uint8Array) {
    bytes = data;
  } else if (typeof data === 'string') {
    bytes = utf8Encode(data);
  } else if (Array.isArray(data)) {
    bytes = byteArray(data);
  } else {
    throw new TypeError('baseEncode: data must be a Uint8Array, byte array, or string');
  }

  switch (encoding) {
    case 'Base64':
      return encodeBase64Core(bytes, BASE64_STD, true);
    case 'Base64URL':
      return encodeBase64Core(bytes, BASE64_URL, false);
    case 'Base32':
      return encodeBase32Core(bytes);
    case 'Base16':
    case 'Hex': {
      let out = '';
      for (let i = 0; i < bytes.length; i++) {
        out += BASE16_HEX[bytes[i] >>> 4] + BASE16_HEX[bytes[i] & 0x0f];
      }
      return out;
    }
    case 'Base85':
      return encodeBase85Core(bytes);
    default:
      throw new TypeError(
        'baseEncode: encoding must be "Base64", "Base64URL", "Base32", "Base16", "Hex", or "Base85"'
      );
  }
}

/**
 * Decode a base-encoded string back into a `Uint8Array`.
 *
 * Inverse of {@link baseEncode}; matches Wolfram Language `BaseDecode[str, format]`.
 *
 * @param str - Encoded string
 * @param encoding - Source encoding format (default `'Base64'`)
 * @returns Decoded `Uint8Array`
 * @throws TypeError if `str` is not a string or `encoding` is unrecognized
 * @throws RangeError if `str` contains invalid characters, length, or padding
 *
 * @example
 * ```ts
 * baseDecode('SGVsbG8=');            // Uint8Array [72, 101, 108, 108, 111]
 * baseDecode('FF00AA', 'Base16');    // Uint8Array [255, 0, 170]
 * ```
 */
export function baseDecode(str: string, encoding: BaseEncoding = 'Base64'): Uint8Array {
  if (typeof str !== 'string') {
    throw new TypeError('baseDecode: str must be a string');
  }
  switch (encoding) {
    case 'Base64':
      return decodeBase64Core(str, BASE64_STD, 'baseDecode');
    case 'Base64URL':
      return decodeBase64Core(str, BASE64_URL, 'baseDecode');
    case 'Base32':
      return decodeBase32Core(str);
    case 'Base16':
    case 'Hex': {
      const clean = str.replace(/\s+/g, '');
      if (clean.length % 2 !== 0) {
        throw new RangeError('baseDecode: Base16/Hex string must have even length');
      }
      const out = new Uint8Array(clean.length / 2);
      for (let i = 0; i < out.length; i++) {
        const hi = Number.parseInt(clean[2 * i], 16);
        const lo = Number.parseInt(clean[2 * i + 1], 16);
        if (Number.isNaN(hi) || Number.isNaN(lo)) {
          throw new RangeError(`baseDecode: invalid Hex pair "${clean.slice(2 * i, 2 * i + 2)}"`);
        }
        out[i] = (hi << 4) | lo;
      }
      return out;
    }
    case 'Base85':
      return decodeBase85Core(str);
    default:
      throw new TypeError(
        'baseDecode: encoding must be "Base64", "Base64URL", "Base32", "Base16", "Hex", or "Base85"'
      );
  }
}
