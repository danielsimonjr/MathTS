import { BigNumber, isBigNumber } from '@danielsimonjr/mathts-core';
import type { Decimal } from 'decimal.js';

// The literal patterns of decimal.js 10.6: `parseDecimal` reads an unsigned decimal literal, and
// `parseOther` reads the radix literals.
const decimalLiteral = /^(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i;
const radixLiteral =
  /^(?:0b([01]+(\.[01]*)?|\.[01]+)|0o([0-7]+(\.[0-7]*)?|\.[0-7]+)|0x([0-9a-f]+(\.[0-9a-f]*)?|\.[0-9a-f]+))(p[+-]?\d+)?$/i;
const radixZero = /^0[box][0.]*(?:p[+-]?\d+)?$/i;

/** Decimal.js stores digits in base-1e7 words. */
const LOG_BASE = 7;
/** No Decimal exponent bound lies beyond 9e15. */
const EXPONENT_LIMIT = 9e15;
const SAFE_BIGINT = 9007199254740992n;
/**
 * The widest coefficient, in decimal digits, that the native sum handles. A wider aligned
 * coefficient makes the bigint path slower than decimal.js, whose base-1e7 words shift without a
 * multiplication and print without a radix conversion: at 750 to 1,000 digits the two measured
 * even, and at 1,500 digits and more decimal.js was up to 2.8 times faster for a 3-term sum
 * (`Decimal.clone` + `sum` against this function, two Node 22 runs). Up to 500 digits the native
 * sum measured 1.3 to 9 times faster.
 */
const WIDTH_LIMIT = 700;

type DecimalInput = ConstructorParameters<typeof BigNumber>[0];

interface DecimalSumConstructor {
  new (value: DecimalInput): BigNumber;
  precision: number;
  rounding: number;
  minE: number;
  maxE: number;
}

type Sign = 1 | -1;

/** `sign * n * 10^x`, where `n > 0` has `d` digits and no trailing zero. */
interface Finite {
  readonly kind: 'finite';
  readonly sign: Sign;
  readonly n: bigint;
  readonly x: number;
  readonly d: number;
}

/**
 * A Decimal.js value. `wide` is a finite nonzero value whose digits the native sum does not hold
 * (its exponent lies beyond 9e15, or it has more than `WIDTH_LIMIT` digits). `radix` is a nonzero
 * radix literal after the first term, which changes how decimal.js adds every later term.
 */
type Term =
  | { readonly kind: 'nan' }
  | { readonly kind: 'infinite'; readonly sign: Sign }
  | { readonly kind: 'zero'; readonly sign: Sign }
  | Finite
  | { readonly kind: 'wide'; readonly sign: Sign; readonly order: number }
  | { readonly kind: 'radix' };

const NAN: Term = { kind: 'nan' };
const RADIX: Term = { kind: 'radix' };

/**
 * Thrown inside the native loop for a sum that only the reference reproduces. One instance, so a
 * fallback does not capture a stack trace, and no class, so the module stays free of side effects.
 */
const NEEDS_REFERENCE = /* @__PURE__ */ new Error('decimal sum needs the reference');

const pow10Cache: bigint[] = [];
function pow10(k: number): bigint {
  if (k <= 2 * WIDTH_LIMIT) return (pow10Cache[k] ??= 10n ** BigInt(k));
  return 10n ** BigInt(k);
}

/** Decimal digits of a positive bigint. */
function decimalDigits(n: bigint): number {
  return n < SAFE_BIGINT ? String(Number(n)).length : n.toString().length;
}

/** A finite term from a positive coefficient that may end in zeros. */
function finite(sign: Sign, n: bigint, x: number, d: number): Finite {
  while (n % 10n === 0n) {
    n /= 10n;
    x++;
    d--;
  }
  return { kind: 'finite', sign, n, x, d };
}

/** Read an unsigned literal that `decimalLiteral` accepts, as `parseDecimal` does. */
function parseUnsignedDecimal(str: string, sign: Sign): Term {
  let e = str.indexOf('.');
  if (e > -1) str = str.replace('.', '');
  const i = str.search(/e/i);
  if (i > 0) {
    if (e < 0) e = i;
    e += +str.slice(i + 1);
    str = str.substring(0, i);
  } else if (e < 0) {
    e = str.length;
  }
  let lead = 0;
  while (str.charCodeAt(lead) === 48) lead++;
  let end = str.length;
  while (end > lead && str.charCodeAt(end - 1) === 48) end--;
  if (end === lead) return { kind: 'zero', sign };
  const order = e - lead - 1;
  if (!(Math.abs(order) <= EXPONENT_LIMIT)) return { kind: 'wide', sign, order };
  const d = end - lead;
  if (d > WIDTH_LIMIT) return { kind: 'wide', sign, order };
  return { kind: 'finite', sign, n: BigInt(str.slice(lead, end)), x: order - d + 1, d };
}

/** A MathTS BigNumber's exact value. */
function fromBigNumber(value: BigNumber): Term {
  if (value.isNaN()) return NAN;
  const sign = value.isNegative() ? -1 : 1;
  if (!value.isFinite()) return { kind: 'infinite', sign };
  if (value.isZero()) return { kind: 'zero', sign };
  const words = value.coefficientWords(LOG_BASE) as number[];
  const text = words
    .map((word, index) => (index === 0 ? String(word) : String(word).padStart(LOG_BASE, '0')))
    .join('');
  if (text.length > WIDTH_LIMIT) return { kind: 'wide', sign, order: value.e };
  const x = LOG_BASE * (Math.floor(value.e / LOG_BASE) - words.length + 1);
  return finite(sign, BigInt(text), x, text.length);
}

/**
 * The value of `new Decimal(input)` with `external` false (no exponent bounds), as `Decimal.sum`
 * reads its later terms. Invalid input throws the constructor's error.
 */
function parseTerm(Constructor: DecimalSumConstructor, input: DecimalInput): Term {
  if (typeof input === 'number') {
    if (input === 0) return { kind: 'zero', sign: 1 / input < 0 ? -1 : 1 };
    if (Number.isNaN(input)) return NAN;
    const sign = input < 0 ? -1 : 1;
    if (!Number.isFinite(input)) return { kind: 'infinite', sign };
    return parseUnsignedDecimal(String(Math.abs(input)), sign);
  }
  if (typeof input === 'bigint') {
    if (input === 0n) return { kind: 'zero', sign: 1 };
    return parseUnsignedDecimal((input < 0n ? -input : input).toString(), input < 0n ? -1 : 1);
  }
  if (typeof input === 'string') {
    let str = input;
    let sign: Sign = 1;
    const first = str.charCodeAt(0);
    if (first === 45) {
      str = str.slice(1);
      sign = -1;
    } else if (first === 43) {
      str = str.slice(1);
    }
    if (decimalLiteral.test(str)) return parseUnsignedDecimal(str, sign);
    // The constructor validates every other string and throws Decimal's error.
    new Constructor(input);
    if (str.indexOf('_') > -1) {
      str = str.replace(/(\d)_(?=\d)/g, '$1');
      if (decimalLiteral.test(str)) return parseUnsignedDecimal(str, sign);
    } else if (str === 'Infinity') {
      return { kind: 'infinite', sign };
    } else if (str === 'NaN') {
      return NAN;
    }
    // `parseOther` returns a radix zero before it touches `external`.
    if (radixLiteral.test(str) && radixZero.test(str)) return { kind: 'zero', sign };
    // A nonzero radix literal sets Decimal's module-wide `external` flag to true, so every later
    // step of the sum rounds, and every later term takes the exponent bounds.
    return RADIX;
  }
  if (input instanceof BigNumber) return fromBigNumber(input);
  // The constructor validates other objects. A finite value of one stays with the reference.
  const value = fromBigNumber(new Constructor(input));
  if (value.kind !== 'finite' && value.kind !== 'zero') return value;
  return { kind: 'wide', sign: value.sign, order: 0 };
}

/** The first term: `new Decimal(input)` with `external` true, which applies minE and maxE. */
function parseFirstTerm(Constructor: DecimalSumConstructor, input: DecimalInput): Term {
  const { minE, maxE } = Constructor;
  const isPrimitive =
    typeof input === 'number' ||
    typeof input === 'bigint' ||
    (typeof input === 'string' && decimalLiteral.test(input.replace(/^[+-]/, '')));
  if (typeof input === 'string' && !isPrimitive) {
    // `parseOther` applies no exponent bounds to a radix literal, unlike the constructor.
    const term = parseTerm(Constructor, input);
    if (term.kind === 'radix') throw NEEDS_REFERENCE;
    if (term.kind !== 'finite' && term.kind !== 'wide') return term;
  }
  if (!isPrimitive) return fromBigNumber(new Constructor(input));
  const term = parseTerm(Constructor, input);
  if (term.kind !== 'finite' && term.kind !== 'wide') return term;
  const order = term.kind === 'wide' ? term.order : term.x + term.d - 1;
  if (order > maxE) return { kind: 'infinite', sign: term.sign };
  if (order < minE) return { kind: 'zero', sign: term.sign };
  return term;
}

/**
 * `P.plus` / `P.minus` of decimal.js with `external` false, for finite nonzero operands. When
 * the base-1e7 word exponents differ by more than `max(ceil(pr / 7), L) + 1` (`+ 2` for opposite
 * signs), with L the word count of the operand of the larger word exponent, the other operand
 * keeps only its leading word, placed that many words below. Everything else is exact.
 */
function addFinite(a: Finite, b: Finite, precisionWords: number, rounding: number): Term {
  const wordA = Math.floor((a.x + a.d - 1) / LOG_BASE);
  const wordB = Math.floor((b.x + b.d - 1) / LOG_BASE);
  const gap = Math.abs(wordA - wordB);
  if (gap > precisionWords + 1) {
    const bigIsA = wordA > wordB;
    const big = bigIsA ? a : b;
    const small = bigIsA ? b : a;
    const bigWord = bigIsA ? wordA : wordB;
    const words = bigWord - Math.floor(big.x / LOG_BASE) + 1;
    const limit = Math.max(precisionWords, words) + (a.sign === b.sign ? 1 : 2);
    if (gap > limit) {
      const shift = small.x - LOG_BASE * (bigIsA ? wordB : wordA);
      const leading = shift >= 0 ? small.n * pow10(shift) : small.n / pow10(-shift);
      const truncated = finite(
        small.sign,
        leading,
        LOG_BASE * (bigWord - limit),
        decimalDigits(leading)
      );
      return bigIsA ? exactSum(a, truncated, rounding) : exactSum(truncated, b, rounding);
    }
  }
  return exactSum(a, b, rounding);
}

function exactSum(a: Finite, b: Finite, rounding: number): Term {
  const x = Math.min(a.x, b.x);
  const digits = Math.max(a.d + a.x - x, b.d + b.x - x);
  if (digits > WIDTH_LIMIT) throw NEEDS_REFERENCE;
  const an = a.x === x ? a.n : a.n * pow10(a.x - x);
  const bn = b.x === x ? b.n : b.n * pow10(b.x - x);
  if (a.sign === b.sign) {
    const n = an + bn;
    return finite(a.sign, n, x, n >= pow10(digits) ? digits + 1 : digits);
  }
  const difference = an - bn;
  // Exact cancellation gives -0 when rounding to -Infinity, else +0 (IEEE 754 6.3).
  if (difference === 0n) return { kind: 'zero', sign: rounding === 3 ? -1 : 1 };
  const sign = difference < 0n ? b.sign : a.sign;
  const n = difference < 0n ? -difference : difference;
  return finite(sign, n, x, n >= pow10(digits - 1) ? digits : decimalDigits(n));
}

/** One step of `Decimal.sum`: `x.plus(y)` with `external` false. */
function step(x: Term, y: Term, precisionWords: number, rounding: number): Term {
  if (x.kind === 'nan' || y.kind === 'nan') return NAN;
  if (y.kind === 'radix') throw NEEDS_REFERENCE;
  if (x.kind === 'infinite') {
    if (y.kind === 'infinite') return x.sign === y.sign ? x : NAN;
    // A finite term leaves an infinite accumulator unchanged, whatever its digits.
    return x;
  }
  if (y.kind === 'infinite') return y;
  if (x.kind !== 'zero' && x.kind !== 'finite') throw NEEDS_REFERENCE;
  if (y.kind !== 'zero' && y.kind !== 'finite') throw NEEDS_REFERENCE;
  if (y.kind === 'zero') {
    if (x.kind !== 'zero' || x.sign === y.sign) return x;
    return { kind: 'zero', sign: rounding === 3 ? -1 : 1 };
  }
  if (x.kind === 'zero') return y;
  return addFinite(x, y, precisionWords, rounding);
}

/** `finalise(x, precision, rounding)` with `external` true: round, then apply minE and maxE. */
function finalise(value: Term, Constructor: DecimalSumConstructor): string | number {
  switch (value.kind) {
    case 'nan':
      return 'NaN';
    case 'infinite':
      return value.sign < 0 ? '-Infinity' : 'Infinity';
    case 'zero':
      return value.sign < 0 ? -0 : 0;
    case 'wide':
    case 'radix':
      throw NEEDS_REFERENCE;
  }
  const { precision, rounding, minE, maxE } = Constructor;
  const { sign } = value;
  let { n, x, d } = value;
  if (d > precision) {
    const drop = d - precision;
    const power = pow10(drop);
    const q = n / power;
    const r = n - q * power;
    let up = false;
    if (rounding < 4) {
      up = rounding === 0 || rounding === (sign < 0 ? 3 : 2);
    } else {
      const half = power / 2n;
      up =
        r > half ||
        (r === half &&
          (rounding === 4 ||
            (rounding === 6 && (q & 1n) === 1n) ||
            rounding === (sign < 0 ? 8 : 7)));
    }
    // r is nonzero: n has no trailing zero.
    n = up ? q + 1n : q;
    x += drop;
    d = up && n === pow10(precision) ? precision + 1 : precision;
  }
  const order = x + d - 1;
  if (order > maxE) return sign < 0 ? '-Infinity' : 'Infinity';
  if (order < minE) return sign < 0 ? -0 : 0;
  return (sign < 0 ? '-' : '') + n.toString() + 'e' + x;
}

/**
 * `Decimal.sum` of decimal.js 10.6 at a constructor's precision, rounding and exponent bounds,
 * computed with exact bigint coefficients.
 *
 * `Decimal.sum` adds with `external` false: no step rounds, and later terms take no exponent
 * bounds. Its one inexact step is the alignment in `P.plus` / `P.minus`, which keeps only the
 * leading base-1e7 word of an operand far below the other (see `addFinite`). This reproduces that
 * truncation, then rounds once and applies the bounds, as the final `finalise` does.
 *
 * `reference` (decimal.js) computes the sum while the accumulator is finite and a later term is a
 * nonzero radix literal (`parseOther` turns `external` back on, so each later step rounds), a
 * decimal literal with an exponent beyond 9e15, or an object that is not a MathTS BigNumber; and
 * when a coefficient, aligned or not, is wider than `WIDTH_LIMIT` digits.
 */
export function sumDecimal(
  Constructor: DecimalSumConstructor,
  inputs: readonly DecimalInput[],
  reference: typeof Decimal
): BigNumber | string | number {
  const precisionWords = Math.ceil(Constructor.precision / LOG_BASE);
  const rounding = Constructor.rounding;
  try {
    let total = parseFirstTerm(Constructor, inputs[0]);
    for (let index = 1; index < inputs.length && total.kind !== 'nan'; index++) {
      total = step(total, parseTerm(Constructor, inputs[index]), precisionWords, rounding);
    }
    return finalise(total, Constructor);
  } catch (error) {
    if (error !== NEEDS_REFERENCE) throw error;
  }
  const Reference = reference.clone({
    precision: Constructor.precision,
    rounding: rounding as Decimal.Rounding,
    minE: Constructor.minE,
    maxE: Constructor.maxE,
  });
  return Reference.sum(
    ...inputs.map((input) => {
      if (!isBigNumber(input)) return input as Decimal.Value;
      return input.isZero() && input.isNegative() ? '-0' : input.toString();
    })
  ).valueOf();
}
