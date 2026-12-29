/**
 * The one character-class table for the expression tokenizer and for the
 * variable-name check. Every rule about a non-ASCII symbol lives here.
 *
 * - Radical signs (`√ ∛ ∜`) are prefix operators. The parser builds a function call.
 * - Operator signs (`· ⋅ × ÷ −`) are binary operators. The tokenizer maps each to its ASCII token.
 * - Mathematical digits (U+1D7CE to U+1D7FF) are not letters and not numbers. The
 *   tokenizer rejects them at parse time, so parse and evaluate agree.
 */

/** A radical sign: the function that the prefix operator calls. */
export interface RadicalSpec {
  /** Function name in the math scope. */
  readonly fn: 'sqrt' | 'cbrt' | 'nthRoot';
  /** Fixed second argument, used by `nthRoot` (`∜x` is `nthRoot(x, 4)`). */
  readonly index?: number;
}

export const RADICAL_SYMBOLS: Readonly<Record<string, RadicalSpec>> = Object.freeze({
  '√': { fn: 'sqrt' },
  '∛': { fn: 'cbrt' },
  '∜': { fn: 'nthRoot', index: 4 },
});

/** Operator signs and the ASCII token each one stands for. */
export const OPERATOR_SYMBOLS: Readonly<Record<string, string>> = Object.freeze({
  '·': '*',
  '⋅': '*',
  '×': '*',
  '÷': '/',
  '−': '-',
});

/** High surrogate code unit of every mathematical alphanumeric/digit pair (U+1D400..U+1D7FF). */
const MATH_ALNUM_HIGH = 0xd835;

/** Unassigned low-surrogate code units in U+1D400..U+1D7FF (paired with high surrogate 0xD835). */
const UNASSIGNED_MATH_LETTER_LOW: ReadonlySet<number> = /* @__PURE__ */ new Set([
  0xdc55, 0xdc9d, 0xdca0, 0xdca1, 0xdca3, 0xdca4, 0xdca7, 0xdca8, 0xdcad, 0xdcba, 0xdcbc, 0xdcc4,
  0xdd06, 0xdd0b, 0xdd0c, 0xdd15, 0xdd1d, 0xdd3a, 0xdd3f, 0xdd45, 0xdd47, 0xdd48, 0xdd49, 0xdd51,
  0xdea6, 0xdea7, 0xdfcc, 0xdfcd,
]);

/** True when two UTF-16 code units form a mathematical digit (U+1D7CE to U+1D7FF). */
export function isMathDigitCodePair(high: number, low: number): boolean {
  return high === MATH_ALNUM_HIGH && low >= 0xdfce && low <= 0xdfff;
}

/** True when the two code units start a mathematical digit (U+1D7CE to U+1D7FF). */
export function isMathDigitPair(high: string, low: string): boolean {
  return (
    high.length === 1 &&
    low.length === 1 &&
    isMathDigitCodePair(high.charCodeAt(0), low.charCodeAt(0))
  );
}

/** True for a Latin, Greek or letter-like UTF-16 code unit, excluding the operator signs × and ÷. */
export function isLatinOrGreekCode(code: number): boolean {
  if (code < 128) {
    return (code >= 97 && code <= 122) || (code >= 65 && code <= 90) || code === 95 || code === 36;
  }
  return (
    (code >= 0x00c0 && code <= 0x00d6) ||
    (code >= 0x00d8 && code <= 0x00f6) ||
    (code >= 0x00f8 && code <= 0x02af) ||
    (code >= 0x0370 && code <= 0x03ff) ||
    (code >= 0x2100 && code <= 0x214f)
  );
}

/** True for a Latin, Greek or letter-like code unit, excluding the operator signs × and ÷. */
export function isLatinOrGreekLetter(c: string): boolean {
  return c.length === 1 && isLatinOrGreekCode(c.charCodeAt(0));
}

/** True when two UTF-16 code units form an assigned mathematical alphanumeric letter pair. */
export function isMathLetterCodePair(high: number, low: number): boolean {
  return (
    high === MATH_ALNUM_HIGH &&
    low >= 0xdc00 &&
    low <= 0xdfcd &&
    !UNASSIGNED_MATH_LETTER_LOW.has(low)
  );
}

/**
 * True for a mathematical alphanumeric letter pair (U+1D400 to U+1D7FF), without the
 * mathematical digits and without the code points that the Unicode standard leaves unassigned.
 */
export function isMathLetterPair(high: string, low: string): boolean {
  return (
    high.length === 1 &&
    low.length === 1 &&
    isMathLetterCodePair(high.charCodeAt(0), low.charCodeAt(0))
  );
}
