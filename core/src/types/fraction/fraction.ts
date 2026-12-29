/**
 * Fraction (rational number) implementation
 * @module @danielsimonjr/mathts-core/types/fraction/fraction
 */

import type { Scalar, IFraction } from '../interfaces.js';
import { FRACTION_BRAND, defineTypeMarkers } from '../type-marker.js';
import { gcdBigInt } from '../bigint-gcd.js';
import { jsonTagged, type JsonTagged } from '../json-tag.js';

/** A BigNumber, seen through its type marker, so this module does not import the BigNumber module. */
interface BigNumberLike {
  readonly isBigNumber: true;
  toString(): string;
}
const isBigNumberLike = (x: unknown): x is BigNumberLike =>
  typeof x === 'object' && x !== null && (x as { isBigNumber?: unknown }).isBigNumber === true;

/** Longest repeating period `Fraction#toString` prints before it falls back to `n/d`. */
const FRACTION_MAX_PERIOD_DIGITS = 1000;

/**
 * Check if a value is a Fraction.
 *
 * True for a `Fraction` of this copy of the package and for one of a second copy, which carries the
 * same prototype brand (see `type-marker.ts`). The `instanceof` test comes first: it is the fast
 * path for a value of this copy, and the brand test decides for every other value.
 */
export function isFraction(value: unknown): value is Fraction {
  return (
    value instanceof Fraction ||
    (typeof value === 'object' &&
      value !== null &&
      (value as { [FRACTION_BRAND]?: unknown })[FRACTION_BRAND] === true)
  );
}

const gcd = gcdBigInt;

const MAX_RATIONAL_POW_BITS = 65536n;

function bigIntBitLength(n: bigint): number {
  return n.toString(2).length;
}

/**
 * Exact integer `k`-th root of a non-negative integer (`k >= 2`), or `null` when
 * `value` is not a perfect `k`-th power. Uses Newton's method so large primes
 * never stall on trial division.
 */
function exactNthRoot(value: bigint, k: bigint): bigint | null {
  if (value === 0n || value === 1n) return value;
  const bits = bigIntBitLength(value);
  if (BigInt(bits - 1) < k) return null;
  const kNum = Number(k);
  let x = 1n << BigInt(Math.ceil(bits / kNum));
  const kMinus1 = k - 1n;
  while (true) {
    const next = (kMinus1 * x + value / x ** kMinus1) / k;
    if (next >= x) break;
    x = next;
  }
  return x ** k === value ? x : null;
}

/**
 * Raise `value` (non-negative) to `num/den` (`gcd(num, den) === 1`, `num >= 0`, `den >= 2`)
 * when the result is an integer within `MAX_RATIONAL_POW_BITS`. Returns `null` otherwise.
 */
function integerRationalPower(value: bigint, num: bigint, den: bigint): bigint | null {
  if (value === 1n) return 1n;
  if (value === 0n) return 0n;
  const root = exactNthRoot(value, den);
  if (root === null) return null;
  if (root <= 1n) return root;
  if (num * BigInt(bigIntBitLength(root)) > MAX_RATIONAL_POW_BITS) return null;
  return root ** num;
}

/**
 * Exact `base^exp` as a Fraction when the result is rational (and real).
 * Returns `null` when the power is irrational, not real (even root of a negative),
 * or exceeds the exact-BigInt bit budget.
 */
export function rationalPow(base: Fraction, exp: Fraction): Fraction | null {
  if (exp.denominator === 1n) {
    const absExp = exp.numerator < 0n ? -exp.numerator : exp.numerator;
    const absNum = base.numerator < 0n ? -base.numerator : base.numerator;
    if (absExp > 0n && (absNum > 1n || base.denominator > 1n)) {
      const maxBits = Math.max(bigIntBitLength(absNum), bigIntBitLength(base.denominator));
      if (absExp * BigInt(maxBits) > MAX_RATIONAL_POW_BITS) return null;
    }
    try {
      return base.pow(exp.numerator);
    } catch {
      return null;
    }
  }
  if (base.numerator === 0n) {
    if (exp.numerator < 0n) return null;
    return new Fraction(0n, 1n);
  }
  const negativeBase = base.numerator < 0n;
  if (negativeBase && exp.denominator % 2n === 0n) return null;

  const absPn = exp.numerator < 0n ? -exp.numerator : exp.numerator;
  const absNum = negativeBase ? -base.numerator : base.numerator;
  const rootedN = integerRationalPower(absNum, absPn, exp.denominator);
  const rootedD = integerRationalPower(base.denominator, absPn, exp.denominator);
  if (rootedN === null || rootedD === null) return null;

  let n = rootedN;
  let d = rootedD;
  if (exp.numerator < 0n) {
    const swapped = n;
    n = d;
    d = swapped;
  }
  if (negativeBase && absPn % 2n === 1n) n = -n;
  return new Fraction(n, d);
}

function absBig(n: bigint): bigint {
  return n < 0n ? -n : n;
}

/** `floor(a / b)` for `b > 0`. */
function floorDiv(a: bigint, b: bigint): bigint {
  const q = a / b;
  return a % b !== 0n && a < 0n ? q - 1n : q;
}

/**
 * The denominator of the simplest rational in the closed interval `[lo, hi]` (`lo <= hi`): the
 * smallest denominator of any rational in it. The simplest rational of an interval holding an
 * integer is an integer (denominator 1); otherwise both ends share the integer part `n`, and
 * the simplest rational is `n + 1 / y` with `y` the simplest rational of the reciprocal
 * interval, so the descent is Euclid's algorithm on the continued fractions of the two ends.
 */
function simplestDenominator(lo: Fraction, hi: Fraction): bigint {
  // An interval below zero is the mirror of one above it; one holding 0 holds an integer.
  if (hi.numerator < 0n) return simplestDenominator(hi.negate(), lo.negate());
  if (lo.numerator <= 0n) return 1n;
  let [ln, ld, hn, hd] = [lo.numerator, lo.denominator, hi.numerator, hi.denominator];
  const parts: bigint[] = [];
  let tail: bigint;
  for (;;) {
    const n = ln / ld; // floor: both positive
    if (n * ld === ln) {
      tail = n; // lo is an integer
      break;
    }
    if ((n + 1n) * hd <= hn) {
      tail = n + 1n; // the smallest integer above lo is at most hi
      break;
    }
    // Both ends lie in (n, n + 1): x = n + 1/y with y in [1/(hi - n), 1/(lo - n)].
    parts.push(n);
    [ln, ld, hn, hd] = [hd, hn - n * hd, ld, ln - n * ld];
  }
  // Fold back: x = n + 1/y with y = num/den gives x = (n * num + den) / num.
  let num = tail;
  let den = 1n;
  for (let i = parts.length - 1; i >= 0; i--) [num, den] = [parts[i]! * num + den, num];
  return den;
}

/** An operand of the exact methods `divisible`, `roundTo` and `log`. */
export type FractionOperand = Fraction | bigint | number | string;

/**
 * A pairwise coprime base of the given integers (each > 1): every input is a product of powers
 * of the base elements. Splitting `a`, `b` with `g = gcd(a, b) > 1` into `g, a/g, b/g` keeps that
 * property and lowers the product, so the loop ends. No integer is factored.
 */
function coprimeBase(values: readonly bigint[]): bigint[] {
  let base = values.filter((v) => v > 1n);
  for (;;) {
    let split: bigint[] | null = null;
    search: for (let i = 0; i < base.length; i++) {
      for (let j = i + 1; j < base.length; j++) {
        const a = base[i];
        const b = base[j];
        const g = a === b ? a : gcd(a, b);
        if (g === 1n) continue;
        const rest = base.filter((_, t) => t !== i && t !== j);
        const parts = a === b ? [a] : [g, a / g, b / g];
        split = rest.concat(parts.filter((v) => v > 1n));
        break search;
      }
    }
    if (split === null) return base;
    base = split;
  }
}

/** The exponent of `e` (> 1) in `n` (> 0). */
function valuation(n: bigint, e: bigint): bigint {
  let k = 0n;
  while (n % e === 0n) {
    n /= e;
    k++;
  }
  return k;
}

/**
 * Set by {@link Fraction.fromReduced} for the duration of one constructor call: the arguments
 * are already in lowest terms with a positive denominator, so the constructor skips the gcd.
 * Module-private on purpose; it keeps the public constructor signature unchanged.
 */
let reducedPending = false;

/**
 * Fraction class for exact rational arithmetic
 * Uses bigint for arbitrary precision numerator and denominator.
 * All fractions are automatically reduced to lowest terms.
 */
export class Fraction implements IFraction {
  readonly type = 'Fraction';
  readonly numerator: bigint;
  readonly denominator: bigint;

  constructor(
    numerator: bigint | number | string | Fraction | BigNumberLike,
    denominator: bigint | number | string | Fraction | BigNumberLike = 1n
  ) {
    // Trusted path (Fraction.fromReduced): lowest terms, positive denominator, nothing to do.
    if (reducedPending) {
      reducedPending = false;
      this.numerator = numerator as bigint;
      this.denominator = denominator as bigint;
      return;
    }
    // Hot path: both arguments already integers. Every arithmetic method lands
    // here, so skip the toRatio closure / type walk / cross-multiply / tuple alloc.
    if (typeof numerator === 'bigint' && typeof denominator === 'bigint') {
      if (denominator === 0n) throw new Error('Fraction denominator cannot be zero');
      let num = numerator;
      let den = denominator;
      if (den < 0n) {
        num = -num;
        den = -den;
      }
      if (num === 0n) {
        this.numerator = 0n;
        this.denominator = 1n;
        return;
      }
      if (den === 1n) {
        this.numerator = num;
        this.denominator = 1n;
        return;
      }
      const g = gcd(num, den);
      this.numerator = g === 1n ? num : num / g;
      this.denominator = g === 1n ? den : den / g;
      return;
    }
    if (typeof numerator === 'number' && Number.isInteger(numerator)) {
      if (typeof denominator === 'bigint') {
        if (denominator === 0n) throw new Error('Fraction denominator cannot be zero');
        let num = BigInt(numerator);
        let den = denominator;
        if (den < 0n) {
          num = -num;
          den = -den;
        }
        if (num === 0n) {
          this.numerator = 0n;
          this.denominator = 1n;
          return;
        }
        if (den === 1n) {
          this.numerator = num;
          this.denominator = 1n;
          return;
        }
        const g = gcd(num, den);
        this.numerator = g === 1n ? num : num / g;
        this.denominator = g === 1n ? den : den / g;
        return;
      }
      if (typeof denominator === 'number' && Number.isInteger(denominator)) {
        if (denominator === 0) throw new Error('Fraction denominator cannot be zero');
        let num = BigInt(numerator);
        let den = BigInt(denominator);
        if (den < 0n) {
          num = -num;
          den = -den;
        }
        if (num === 0n) {
          this.numerator = 0n;
          this.denominator = 1n;
          return;
        }
        if (den === 1n) {
          this.numerator = num;
          this.denominator = 1n;
          return;
        }
        const g = gcd(num, den);
        this.numerator = g === 1n ? num : num / g;
        this.denominator = g === 1n ? den : den / g;
        return;
      }
    }
    if (
      typeof numerator === 'bigint' &&
      typeof denominator === 'number' &&
      Number.isInteger(denominator)
    ) {
      if (denominator === 0) throw new Error('Fraction denominator cannot be zero');
      let num = numerator;
      let den = BigInt(denominator);
      if (den < 0n) {
        num = -num;
        den = -den;
      }
      if (num === 0n) {
        this.numerator = 0n;
        this.denominator = 1n;
        return;
      }
      if (den === 1n) {
        this.numerator = num;
        this.denominator = 1n;
        return;
      }
      const g = gcd(num, den);
      this.numerator = g === 1n ? num : num / g;
      this.denominator = g === 1n ? den : den / g;
      return;
    }

    // Decompose each argument into an exact integer ratio so that non-integer
    // numbers work too: `new Fraction(0.25)` → 1/4 (previously `BigInt(0.25)` threw).
    // A Fraction argument is accepted directly (mathjs parity: `new Fraction(frac)`
    // clones it) — without this, `BigInt(frac)` collapses it to a lossy float and
    // throws for non-integer values.
    // The constructor parses a string exactly ("0.5", "1/3", "0.(3)", "1e-3"). The constructor
    // reads a BigNumber (marked `isBigNumber === true`, so no import of the BigNumber module) from
    // its plain decimal text. The string and the BigNumber used to reach `BigInt(x)`, which throws
    // for any non-integer.
    const toRatio = (x: bigint | number | string | Fraction | BigNumberLike): [bigint, bigint] => {
      if (isFraction(x)) {
        return [x.numerator, x.denominator];
      }
      if (typeof x === 'string' || isBigNumberLike(x)) {
        const f = Fraction.parse(String(x));
        return [f.numerator, f.denominator];
      }
      if (typeof x === 'number' && !Number.isInteger(x)) {
        const f = Fraction.fromNumber(x);
        return [f.numerator, f.denominator];
      }
      return [typeof x === 'bigint' ? x : BigInt(x), 1n];
    };
    const [pn, qn] = toRatio(numerator);
    const [pd, qd] = toRatio(denominator);
    let num = pn * qd;
    let den = qn * pd;

    if (den === 0n) {
      throw new Error('Fraction denominator cannot be zero');
    }

    // Normalize sign: denominator is always positive
    if (den < 0n) {
      num = -num;
      den = -den;
    }

    // Reduce to lowest terms
    const g = gcd(num, den);
    this.numerator = num / g;
    this.denominator = den / g;
  }

  // ============================================================
  // Static Factory Methods
  // ============================================================

  /**
   * Build a Fraction from a pair the caller has already reduced (coprime, `den > 0`), skipping
   * the gcd of the public constructor. For results of operations on reduced fractions only.
   */
  private static fromReduced(numerator: bigint, denominator: bigint): Fraction {
    reducedPending = true;
    try {
      return new Fraction(numerator, denominator);
    } finally {
      reducedPending = false;
    }
  }

  /**
   * Create a Fraction from a number (with optional precision)
   */
  static fromNumber(n: number, maxDenominator: bigint = 1000000n): Fraction {
    if (!Number.isFinite(n)) {
      throw new Error('Cannot create fraction from non-finite number');
    }

    if (Number.isInteger(n)) {
      return new Fraction(BigInt(n), 1n);
    }

    // Use continued fraction algorithm for conversion
    const sign = n < 0 ? -1n : 1n;
    n = Math.abs(n);

    // Continued-fraction convergents h/k. The next convergent is computed first and
    // taken only while its denominator is within the cap, so the result is the last
    // convergent at or below `maxDenominator`, never one above it (the loop once
    // checked the cap only after stepping, and returned 739/200 for a cap of 64).
    let h1 = 1n,
      h2 = 0n;
    let k1 = 0n,
      k2 = 1n;
    let b = n;
    for (let iter = 0; iter < 128; iter++) {
      const a = BigInt(Math.floor(b));
      const hNext = a * h1 + h2;
      const kNext = a * k1 + k2;
      if (kNext > maxDenominator) break;
      h2 = h1;
      h1 = hNext;
      k2 = k1;
      k1 = kNext;
      if (Math.abs(n - Number(h1) / Number(k1)) <= Number.EPSILON * Math.max(1, n)) break;
      const rest = b - Number(a);
      if (rest <= 0) break;
      b = 1 / rest;
    }
    if (k1 === 0n) return new Fraction(sign * BigInt(Math.round(n)), 1n);

    return new Fraction(sign * h1, k1);
  }

  /**
   * Create a Fraction from a decimal string
   */
  static fromDecimalString(str: string): Fraction {
    str = str.trim();

    // Check for repeating decimal notation: "0.(3)" = 1/3
    const repeatingMatch = str.match(/^(-?\d*)\.(\d*)\((\d+)\)$/);
    if (repeatingMatch) {
      const sign = str.startsWith('-') ? -1n : 1n;
      const intPart = repeatingMatch[1] === '-' ? '0' : repeatingMatch[1] || '0';
      const nonRepeating = repeatingMatch[2] || '';
      const repeating = repeatingMatch[3];

      // Formula: (full number - non-repeating part) / (99...900...0)
      const fullDigits = intPart + nonRepeating + repeating;
      const nonRepDigits = intPart + nonRepeating;

      const fullNum = BigInt(fullDigits.replace('-', ''));
      const nonRepNum = BigInt(nonRepDigits.replace('-', '') || '0');

      const nines = BigInt('9'.repeat(repeating.length));
      const zeros = BigInt('1' + '0'.repeat(nonRepeating.length));

      const num = fullNum - nonRepNum;
      const den = nines * zeros;

      return new Fraction(sign * num, den);
    }

    // Regular decimal
    const [intPart, decPart = ''] = str.split('.');
    const sign = str.startsWith('-') ? -1n : 1n;
    const absInt = intPart.replace('-', '') || '0';
    const combined = absInt + decPart;
    const num = BigInt(combined);
    const den = BigInt('1' + '0'.repeat(decPart.length));

    return new Fraction(sign * num, den);
  }

  /**
   * Parse a fraction from a string
   * Supports formats: "3/4", "-3/4", "3", "3.14", "0.(3)"
   */
  static parse(str: string): Fraction {
    str = str.trim();

    // Fraction format: "n/d"
    if (str.includes('/')) {
      const [numStr, denStr] = str.split('/');
      return new Fraction(BigInt(numStr.trim()), BigInt(denStr.trim()));
    }

    // Exponent format: "1e-3", "2.5E2". The mantissa is exact; the power of ten scales the mantissa.
    const exp = str.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))[eE]([+-]?\d+)$/);
    if (exp) {
      const mantissa = Fraction.parse(exp[1]);
      const e = Number(exp[2]);
      const scale = 10n ** BigInt(Math.abs(e));
      return e >= 0
        ? new Fraction(mantissa.numerator * scale, mantissa.denominator)
        : new Fraction(mantissa.numerator, mantissa.denominator * scale);
    }

    // Decimal format
    if (str.includes('.') || str.includes('(')) {
      return Fraction.fromDecimalString(str);
    }

    // Integer format
    return new Fraction(BigInt(str), 1n);
  }

  /**
   * Create a Fraction from a JSON object
   */
  static fromJSON(
    json: { n: string; d: string } | { numerator: string; denominator: string }
  ): Fraction {
    if ('n' in json) {
      return new Fraction(BigInt(json.n), BigInt(json.d));
    }
    return new Fraction(BigInt(json.numerator), BigInt(json.denominator));
  }

  /**
   * Compare two fractions
   * @returns -1, 0, or 1
   */
  static compare(a: Fraction, b: Fraction): number {
    const diff = a.numerator * b.denominator - b.numerator * a.denominator;
    if (diff < 0n) return -1;
    if (diff > 0n) return 1;
    return 0;
  }

  // ============================================================
  // Conversion Methods
  // ============================================================

  valueOf(): number {
    return Number(this.numerator) / Number(this.denominator);
  }

  /**
   * Decimal form in the mathjs notation: a terminating expansion (`1/2` → `0.5`) or a
   * repeating one with the period in parentheses (`1/3` → `0.(3)`, `-1/6` → `-0.1(6)`).
   * A period longer than {@link FRACTION_MAX_PERIOD_DIGITS} digits keeps the `n/d` form.
   */
  toString(): string {
    if (this.denominator === 1n) {
      return this.numerator.toString();
    }
    const sign = this.numerator < 0n ? '-' : '';
    const num = this.numerator < 0n ? -this.numerator : this.numerator;
    const den = this.denominator;
    const whole = num / den;
    let rem = num % den;
    if (rem === 0n) {
      return sign + whole.toString();
    }
    const digits: string[] = [];
    const seenAt = new Map<bigint, number>();
    let cycleStart = -1;
    while (rem !== 0n) {
      const start = seenAt.get(rem);
      if (start !== undefined) {
        cycleStart = start;
        break;
      }
      if (digits.length >= FRACTION_MAX_PERIOD_DIGITS) {
        return `${this.numerator}/${this.denominator}`;
      }
      seenAt.set(rem, digits.length);
      rem *= 10n;
      digits.push((rem / den).toString());
      rem %= den;
    }
    if (cycleStart < 0) {
      return `${sign}${whole}.${digits.join('')}`;
    }
    return (
      `${sign}${whole}.${digits.slice(0, cycleStart).join('')}` +
      `(${digits.slice(cycleStart).join('')})`
    );
  }

  toJSON(): JsonTagged<'Fraction', { n: number | string; d: number | string }> {
    const nNum = Number(this.numerator);
    const dNum = Number(this.denominator);
    return jsonTagged('Fraction', {
      n: Number.isSafeInteger(nNum) ? nNum : this.numerator.toString(),
      d: Number.isSafeInteger(dNum) ? dNum : this.denominator.toString(),
    });
  }

  /**
   * Convert to number
   */
  toNumber(): number {
    return this.valueOf();
  }

  /**
   * Convert to decimal string with specified precision
   */
  toDecimal(precision: number = 10): string {
    const sign = this.numerator < 0n ? '-' : '';
    let num = this.numerator < 0n ? -this.numerator : this.numerator;
    const den = this.denominator;

    const intPart = num / den;
    num = num % den;

    if (num === 0n || precision === 0) {
      return sign + intPart.toString();
    }

    let decPart = '';
    for (let i = 0; i < precision && num !== 0n; i++) {
      num *= 10n;
      decPart += (num / den).toString();
      num = num % den;
    }

    return sign + intPart.toString() + '.' + decPart;
  }

  /** Format the exact ratio, optionally as a mixed number. */
  toFraction(showMixed = false): string {
    if (this.denominator === 1n) return this.numerator.toString();
    if (showMixed) {
      const { whole, numerator } = this.toMixed();
      if (whole !== 0n) return `${whole} ${numerator}/${this.denominator}`;
    }
    return `${this.numerator}/${this.denominator}`;
  }

  /**
   * Continued-fraction coefficients of the absolute value, as in fraction.js. The sign is lost:
   * use {@link toContinuedFraction} for an expansion that gives the fraction back.
   */
  toContinued(): bigint[] {
    let numerator = this.numerator < 0n ? -this.numerator : this.numerator;
    let denominator = this.denominator;
    const coefficients: bigint[] = [];
    while (denominator !== 0n) {
      coefficients.push(numerator / denominator);
      [numerator, denominator] = [denominator, numerator % denominator];
    }
    return coefficients;
  }

  /**
   * Convert to LaTeX string
   */
  toLatex(showMixed = false): string {
    if (this.denominator === 1n) {
      return this.numerator.toString();
    }
    if (showMixed) {
      const { whole, numerator } = this.toMixed();
      if (whole !== 0n) return `${whole}\\frac{${numerator}}{${this.denominator}}`;
    }
    const sign = this.numerator < 0n ? '-' : '';
    const absNum = this.numerator < 0n ? -this.numerator : this.numerator;
    return `${sign}\\frac{${absNum}}{${this.denominator}}`;
  }

  /**
   * Convert to mixed number representation
   */
  toMixed(): { whole: bigint; numerator: bigint; denominator: bigint } {
    const sign = this.numerator < 0n ? -1n : 1n;
    const absNum = this.numerator < 0n ? -this.numerator : this.numerator;
    const whole = sign * (absNum / this.denominator);
    const remainder = absNum % this.denominator;
    return {
      whole,
      numerator: remainder,
      denominator: this.denominator,
    };
  }

  // ============================================================
  // Arithmetic Operations (Scalar interface)
  // ============================================================

  /**
   * Addition: a/b + c/d = (ad + bc) / bd
   */
  add(other: Scalar): Fraction {
    const rhs = isFraction(other) ? other : Fraction.fromNumber(Number(other.valueOf()));
    const d1 = this.denominator;
    const d2 = rhs.denominator;
    if (d1 === d2) {
      return new Fraction(this.numerator + rhs.numerator, d1);
    }
    return new Fraction(this.numerator * d2 + rhs.numerator * d1, d1 * d2);
  }

  /**
   * Subtraction: a/b - c/d = (ad - bc) / bd
   */
  subtract(other: Scalar): Fraction {
    const rhs = isFraction(other) ? other : Fraction.fromNumber(Number(other.valueOf()));
    const d1 = this.denominator;
    const d2 = rhs.denominator;
    if (d1 === d2) {
      return new Fraction(this.numerator - rhs.numerator, d1);
    }
    return new Fraction(this.numerator * d2 - rhs.numerator * d1, d1 * d2);
  }

  /**
   * Multiplication: a/b * c/d = ac / bd.
   *
   * Cross-reduces first (Knuth, TAOCP 4.5.1): with both operands in lowest terms only `gcd(a, d)`
   * and `gcd(c, b)` can be common factors, so the product is already reduced and the two gcds run
   * on the small operands rather than on the full-size products.
   */
  multiply(other: Scalar): Fraction {
    if (isFraction(other)) {
      const a = this.numerator;
      const b = this.denominator;
      const c = other.numerator;
      const d = other.denominator;
      if (a === 0n || c === 0n) return Fraction.fromReduced(0n, 1n);
      const g1 = d === 1n ? 1n : gcd(a, d);
      const g2 = b === 1n ? 1n : gcd(c, b);
      return Fraction.fromReduced(
        (g1 === 1n ? a : a / g1) * (g2 === 1n ? c : c / g2),
        (g2 === 1n ? b : b / g2) * (g1 === 1n ? d : d / g1)
      );
    }
    return this.multiply(Fraction.fromNumber(Number(other.valueOf())));
  }

  /**
   * Division: a/b ÷ c/d = ad / bc
   */
  divide(other: Scalar): Fraction {
    if (isFraction(other)) {
      if (other.numerator === 0n) {
        throw new Error('Division by zero');
      }
      // a/b ÷ c/d = a/b * d/c, with the sign of c moved onto the numerator of d/c.
      const a = this.numerator;
      const b = this.denominator;
      if (a === 0n) return Fraction.fromReduced(0n, 1n);
      const negative = other.numerator < 0n;
      const p = negative ? -other.denominator : other.denominator;
      const q = negative ? -other.numerator : other.numerator;
      const g1 = q === 1n ? 1n : gcd(a, q);
      const g2 = b === 1n ? 1n : gcd(p, b);
      return Fraction.fromReduced(
        (g1 === 1n ? a : a / g1) * (g2 === 1n ? p : p / g2),
        (g2 === 1n ? b : b / g2) * (g1 === 1n ? q : q / g1)
      );
    }
    return this.divide(Fraction.fromNumber(Number(other.valueOf())));
  }

  // Short-name aliases (mathjs Fraction API). Ported mathjs functions such as
  // multiplyScalar/subtractScalar/divideScalar call x.mul/x.sub/x.div; without
  // these, mixed number/Fraction dispatch (e.g. affine unit conversion like
  // celsius→fahrenheit) threw "x.mul is not a function".
  mul(other: Scalar): Fraction {
    return this.multiply(other);
  }

  sub(other: Scalar): Fraction {
    return this.subtract(other);
  }

  div(other: Scalar): Fraction {
    return this.divide(other);
  }

  /**
   * Negation: -(a/b) = -a/b
   */
  negate(): Fraction {
    return Fraction.fromReduced(-this.numerator, this.denominator);
  }

  neg(): Fraction {
    return this.negate();
  }

  /**
   * Absolute value: |a/b|
   */
  abs(): Fraction {
    return Fraction.fromReduced(
      this.numerator < 0n ? -this.numerator : this.numerator,
      this.denominator
    );
  }

  /**
   * Reciprocal: b/a
   */
  inverse(): Fraction {
    if (this.numerator === 0n) {
      throw new Error('Cannot invert zero');
    }
    // The reciprocal of a reduced fraction is reduced; only the sign moves to the numerator.
    return this.numerator < 0n
      ? Fraction.fromReduced(-this.denominator, -this.numerator)
      : Fraction.fromReduced(this.denominator, this.numerator);
  }

  /**
   * Power.
   *
   * An integer exponent (a number, a bigint, or a Fraction or string with denominator 1) raises
   * numerator and denominator separately: powers of coprime integers stay coprime, so the result
   * is already in lowest terms and no gcd or intermediate Fraction is needed.
   *
   * A Fraction (or string) exponent `p/q` gives the exact power when it is a rational number:
   * `(9/4)^(1/2)` is `3/2`, `(8/27)^(2/3)` is `4/9`. It gives `null` when it is not (`2^(1/2)`),
   * as `log` does (mathjs / fraction.js `pow`). A negative base with a non-integer exponent is
   * `null` too: the principal power is not real (`(-8)^(1/3)` is `1 + 1.732i`, as `pow` of
   * numbers gives). `null` also stands for a result beyond the exact budget of `rationalPow`.
   *
   * @throws TypeError if a number exponent is not an integer (read it as a Fraction instead)
   * @throws Error `Cannot invert zero` for zero to a negative power
   */
  pow(n: number | bigint): Fraction;
  pow(n: Fraction | string): Fraction | null;
  pow(n: number | bigint | Fraction | string): Fraction | null {
    if (typeof n !== 'number' && typeof n !== 'bigint') {
      const e = toFraction(n);
      if (e.denominator === 1n) return this.pow(e.numerator);
      if (this.numerator < 0n) return null;
      if (this.numerator === 0n && e.numerator < 0n) throw new Error('Cannot invert zero');
      return rationalPow(this, e);
    }
    if (typeof n === 'number' && !Number.isInteger(n)) {
      throw new TypeError(`Fraction.pow: exponent must be an integer (got ${n})`);
    }
    const exp = typeof n === 'bigint' ? n : BigInt(n);
    if (exp === 0n) {
      return Fraction.fromReduced(1n, 1n);
    }
    if (exp < 0n) {
      return this.inverse().pow(-exp);
    }
    return Fraction.fromReduced(this.numerator ** exp, this.denominator ** exp);
  }

  /**
   * Modulo operation
   */
  mod(other: Fraction): Fraction {
    // a mod b = a - b * floor(a/b)
    const quotient = this.divide(other);
    const floorQuot = quotient.floor();
    return this.subtract(other.multiply(floorQuot)) as Fraction;
  }

  // ============================================================
  // Comparison Methods
  // ============================================================

  /**
   * Check equality
   */
  equals(other: Fraction): boolean {
    return this.numerator === other.numerator && this.denominator === other.denominator;
  }

  /**
   * Check if less than
   */
  lessThan(other: Fraction): boolean {
    return Fraction.compare(this, other) < 0;
  }

  /**
   * Check if less than or equal
   */
  lessThanOrEqual(other: Fraction): boolean {
    return Fraction.compare(this, other) <= 0;
  }

  /**
   * Check if greater than
   */
  greaterThan(other: Fraction): boolean {
    return Fraction.compare(this, other) > 0;
  }

  /**
   * Check if greater than or equal
   */
  greaterThanOrEqual(other: Fraction): boolean {
    return Fraction.compare(this, other) >= 0;
  }

  /**
   * Compare with another fraction
   * @returns -1, 0, or 1
   */
  compareTo(other: Fraction): number {
    return Fraction.compare(this, other);
  }

  compare(other: Fraction): number {
    return this.compareTo(other);
  }

  // ============================================================
  // Utility Methods
  // ============================================================

  /**
   * The fraction with the smallest denominator within `eps` of this value (`|p/q - x| <= eps`),
   * the closest one when several share that denominator (mathjs / fraction.js
   * `simplify(eps)`): `(3333/10000).simplify(0.01)` is `1/3`, `(415/93).simplify(0.001)` is
   * `58/13`. The smallest denominator is the one of the simplest rational of the interval
   * `[x - eps, x + eps]` (the Stern-Brocot / continued-fraction descent), in exact arithmetic.
   * Returns this instance when nothing simpler is within `eps` (`eps = 0` keeps the value).
   *
   * Before #1878 this was a no-op that returned `this` (the constructor already reduces).
   * @param eps - the error bound, 0.001 by default (a Fraction, a bigint, a number or a string)
   * @throws RangeError when `eps` is negative
   */
  simplify(eps: FractionOperand = 0.001): Fraction {
    const e = toFraction(eps);
    if (e.numerator < 0n) throw new RangeError('Fraction.simplify: eps must not be negative');
    const q = simplestDenominator(this.subtract(e), this.add(e));
    if (q === this.denominator) return this;
    // The integer p nearest to x * q, a tie toward +Infinity (`round`).
    const p = floorDiv(2n * this.numerator * q + this.denominator, 2n * this.denominator);
    return new Fraction(p, q);
  }

  /**
   * Check if this is zero
   */
  isZero(): boolean {
    return this.numerator === 0n;
  }

  /**
   * Check if this is positive
   */
  isPositive(): boolean {
    return this.numerator > 0n;
  }

  /**
   * Check if this is negative
   */
  isNegative(): boolean {
    return this.numerator < 0n;
  }

  /**
   * Check if this is an integer
   */
  isInteger(): boolean {
    return this.denominator === 1n;
  }

  /**
   * Check if this is a unit fraction (1/n)
   */
  isUnit(): boolean {
    return this.numerator === 1n || this.numerator === -1n;
  }

  /**
   * Floor: largest integer ≤ this, or — with `places` — the largest fraction
   * with `places` decimal digits that is ≤ this (fraction.js semantics, the
   * mathjs `floor(Fraction, digits)` behavior). The zero-places result is the
   * plain floor.
   */
  floor(places: number | bigint = 0): Fraction {
    const p = 10n ** BigInt(places);
    if (p === 1n) {
      return this.truncBound('floor');
    }
    return this.scaledBound('floor', p);
  }

  /**
   * Ceiling: smallest integer ≥ this, or — with `places` — the smallest
   * fraction with `places` decimal digits that is ≥ this (fraction.js
   * semantics, the mathjs `ceil(Fraction, digits)` behavior).
   */
  ceil(places: number | bigint = 0): Fraction {
    const p = 10n ** BigInt(places);
    if (p === 1n) {
      return this.truncBound('ceil');
    }
    return this.scaledBound('ceil', p);
  }

  /**
   * The fraction.js scaled floor/ceil: truncate `this * p` toward zero with a
   * bigint division, then step one unit of `1/p` away from zero in the
   * floor/ceil direction when the scaled value is not exact.
   */
  private scaledBound(toward: 'floor' | 'ceil', p: bigint): Fraction {
    const scaled = this.numerator * p;
    const quot = scaled / this.denominator;
    const inexact = scaled % this.denominator !== 0n;
    const bump =
      toward === 'floor'
        ? inexact && this.numerator < 0n
          ? 1n
          : 0n
        : inexact && this.numerator > 0n
          ? 1n
          : 0n;
    return new Fraction(toward === 'floor' ? quot - bump : quot + bump, p);
  }

  private truncBound(toward: 'floor' | 'ceil'): Fraction {
    if (this.denominator === 1n) {
      return this;
    }
    const quot = this.numerator / this.denominator;
    const exact = this.numerator % this.denominator === 0n;
    if (toward === 'floor') {
      if (this.numerator >= 0n || exact) {
        return new Fraction(quot, 1n);
      }
      return new Fraction(quot - 1n, 1n);
    }
    if (this.numerator <= 0n || exact) {
      return new Fraction(quot, 1n);
    }
    return new Fraction(quot + 1n, 1n);
  }

  /**
   * Round to `places` decimal places. A tie goes toward +Infinity (the rule of fraction.js, not
   * of a number or a BigNumber). The default `places` is 0: round to the nearest integer. A
   * negative count rounds to tens, hundreds, and so on (an extension: mathjs throws there).
   * @param places - the number of decimal places, an integer
   * @returns the rounded Fraction
   * @throws TypeError when `places` is not an integer
   */
  round(places: number = 0): Fraction {
    if (!Number.isInteger(places)) {
      throw new TypeError('Number of decimals in function round must be an integer');
    }
    if (places !== 0) {
      const scale = new Fraction(10n ** BigInt(Math.abs(places)), 1n);
      return places > 0
        ? this.multiply(scale).round().divide(scale)
        : this.divide(scale).round().multiply(scale);
    }
    const floor = this.floor();
    const diff = this.subtract(floor);
    const half = new Fraction(1n, 2n);
    if (diff.greaterThanOrEqual(half)) {
      return floor.add(new Fraction(1n, 1n)) as Fraction;
    }
    return floor;
  }

  /**
   * Truncate (round toward zero)
   */
  trunc(): Fraction {
    return new Fraction(this.numerator / this.denominator, 1n);
  }

  /**
   * Get the sign: -1, 0, or 1
   */
  sign(): number {
    if (this.numerator < 0n) return -1;
    if (this.numerator > 0n) return 1;
    return 0;
  }

  /**
   * Clone this fraction
   */
  clone(): Fraction {
    return new Fraction(this.numerator, this.denominator);
  }

  /**
   * The greatest common divisor of two rationals (mathjs / fraction.js `gcd`): the largest
   * rational `g >= 0` with `this / g` and `other / g` both integers, which is the gcd of the
   * numerators over the lcm of the denominators. `(3/4).gcd(1/6)` is `1/12`; `gcd(0, 0)` is 0.
   *
   * Before #1878 this took no argument and returned `1n` (the gcd of the reduced numerator and
   * denominator), which every caller expecting the gcd of two values read as a wrong result.
   * @param other - a Fraction, a bigint, a number or a string (read by the constructor)
   */
  gcd(other: FractionOperand): Fraction {
    const b = toFraction(other);
    const den = (this.denominator / gcd(this.denominator, b.denominator)) * b.denominator;
    return new Fraction(gcd(absBig(this.numerator), absBig(b.numerator)), den);
  }

  /**
   * The least common multiple of two rationals (mathjs / fraction.js `lcm`): the smallest
   * rational `m >= 0` that is an integer multiple of both, which is the lcm of the numerators
   * over the gcd of the denominators. `(3/4).lcm(1/6)` is `3/2`; it is 0 when either is 0.
   * @param other - a Fraction, a bigint, a number or a string (read by the constructor)
   */
  lcm(other: FractionOperand): Fraction {
    const b = toFraction(other);
    if (this.numerator === 0n || b.numerator === 0n) return new Fraction(0n, 1n);
    const a = absBig(this.numerator);
    const c = absBig(b.numerator);
    return new Fraction((a / gcd(a, c)) * c, gcd(this.denominator, b.denominator));
  }

  /**
   * The continued fraction `[a0; a1, a2, ...]` with `a0` the floor and every later term positive.
   * {@link fromContinuedFraction} gives the same fraction back, also for a negative one:
   * `-7/3` is `[-3; 1, 2]`.
   */
  toContinuedFraction(): bigint[] {
    let numerator = this.numerator;
    let denominator = this.denominator;
    const terms: bigint[] = [];
    while (denominator !== 0n) {
      const remainder = ((numerator % denominator) + denominator) % denominator;
      terms.push((numerator - remainder) / denominator);
      [numerator, denominator] = [denominator, remainder];
    }
    return terms;
  }

  /**
   * Create fraction from continued fraction
   */
  static fromContinuedFraction(cf: bigint[]): Fraction {
    if (cf.length === 0) {
      return new Fraction(0n, 1n);
    }

    let num = cf[cf.length - 1];
    let den = 1n;

    for (let i = cf.length - 2; i >= 0; i--) {
      const temp = num;
      num = cf[i] * num + den;
      den = temp;
    }

    return new Fraction(num, den);
  }

  /**
   * True when `this / other` is an integer (mathjs / fraction.js `divisible`). The signs do not
   * matter; zero is divisible by every non-zero value, and nothing is divisible by zero.
   * @param other - a Fraction, a bigint, a number or a string (read by the constructor)
   */
  divisible(other: FractionOperand): boolean {
    const b = toFraction(other);
    if (b.numerator === 0n) return false;
    return (this.numerator * b.denominator) % (b.numerator * this.denominator) === 0n;
  }

  /**
   * The multiple of `|multiple|` nearest to this value (mathjs / fraction.js `roundTo`). A tie
   * rounds away from zero, so `roundTo` is symmetric in the sign: `(-1/2).roundTo(1)` is `-1`.
   * That is the rule of fraction.js `roundTo`; `round()` sends a tie toward +Infinity instead.
   * @param multiple - a Fraction, a bigint, a number or a string (read by the constructor)
   * @throws Error `Division by zero` when the multiple is zero
   */
  roundTo(multiple: FractionOperand): Fraction {
    const m = toFraction(multiple);
    if (m.numerator === 0n) throw new Error('Division by zero');
    const step = m.numerator < 0n ? -m.numerator : m.numerator;
    const negative = this.numerator < 0n;
    // |this| / (step / m.d) = n / d; k = round-half-up(n / d) on the magnitude.
    const n = (negative ? -this.numerator : this.numerator) * m.denominator;
    const d = this.denominator * step;
    let k = n / d;
    const r = n % d;
    if (r + r >= d) k++;
    return new Fraction(negative ? -k * step : k * step, m.denominator);
  }

  /**
   * The logarithm of this value to `base` as an exact Fraction, when it is rational (mathjs /
   * fraction.js `log`): `(27/8).log(9/4)` is `3/2`, `(1).log(b)` is `0`.
   *
   * Returns `null` when the logarithm is not a rational number (`(3).log(2)`) and where the real
   * logarithm is undefined: this value or the base is zero or negative, or the base is 1. The
   * integers are not factored: a pairwise coprime base of the four numerators and denominators
   * gives the exponent vectors, and the logarithm is rational exactly when they are proportional.
   * @param base - a Fraction, a bigint, a number or a string (read by the constructor)
   */
  log(base: FractionOperand): Fraction | null {
    const b = toFraction(base);
    if (this.numerator <= 0n || b.numerator <= 0n) return null;
    const elements = coprimeBase([this.numerator, this.denominator, b.numerator, b.denominator]);
    const ofThis = elements.map(
      (e) => valuation(this.numerator, e) - valuation(this.denominator, e)
    );
    const ofBase = elements.map((e) => valuation(b.numerator, e) - valuation(b.denominator, e));
    const pivot = ofBase.findIndex((v) => v !== 0n);
    if (pivot < 0) return null; // base 1
    const num = ofThis[pivot];
    const den = ofBase[pivot];
    for (let i = 0; i < elements.length; i++) {
      if (ofThis[i] * den !== ofBase[i] * num) return null;
    }
    return new Fraction(num, den);
  }

  /**
   * Mediant of two fractions: (a+c)/(b+d)
   * Used in Stern-Brocot tree and Farey sequences
   */
  mediant(other: Fraction): Fraction {
    return new Fraction(this.numerator + other.numerator, this.denominator + other.denominator);
  }
}

/** An operand as a Fraction: a Fraction is used as it is, anything else goes through the constructor. */
function toFraction(x: FractionOperand): Fraction {
  return isFraction(x) ? x : new Fraction(x);
}

// Prototype markers: the brand that `isFraction` reads, and the mathjs marker.
defineTypeMarkers(Fraction.prototype, FRACTION_BRAND, 'isFraction');

/**
 * Common fraction constants
 */
export const FRACTION_ZERO = new Fraction(0n, 1n);
export const FRACTION_ONE = new Fraction(1n, 1n);
export const FRACTION_NEG_ONE = new Fraction(-1n, 1n);
export const FRACTION_HALF = new Fraction(1n, 2n);
export const FRACTION_THIRD = new Fraction(1n, 3n);
export const FRACTION_QUARTER = new Fraction(1n, 4n);
