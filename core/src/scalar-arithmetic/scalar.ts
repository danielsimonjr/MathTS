/**
 * Polymorphic scalar arithmetic over core's numeric primitives.
 *
 * This module is the load-bearing dependency for relocating the feature-complete
 * `Unit` class into `core` (see `docs/archive/plans/2026-07-03-unit-merge.md`).
 * The Unit factory is closed over injected `addScalar`/`subtractScalar`/… helpers
 * that must operate uniformly over `number | bigint | Complex | Fraction |
 * BigNumber`. Core already owns those numeric types; this module gives it the
 * type-agnostic scalar operations to go with them, built ONLY on core primitives
 * (no typed-function dispatch, no functions-package plumbing).
 *
 * ## Dispatch strategy
 *
 * When at least one operand is a "rich" type (Complex/Fraction/BigNumber), both
 * operands are promoted to the richest common domain (Complex ≻ BigNumber ≻
 * Fraction) and a single same-type method is invoked (`a.add(b)`). Because operand
 * order is preserved in `a.op(b)`, commutative and non-commutative operations use
 * the identical code path — `subtractScalar(3, i)` promotes `3 → 3+0i` first, then
 * computes `(3+0i) − i` in the right order. Same-type operands (the only case the
 * Unit's internal arithmetic actually produces) stay exact.
 */
import { DEFAULT_CONFIG } from '../config/config.js';
import { nearlyEqual, roundNumberWide } from '../numeric/number.js';
import { ROUND_DECIMALS_NOT_INTEGER, roundBigNumberDecimals } from './round-bignumber.js';
import { BigNumber, isBigNumber } from '../types/bignumber/bignumber.js';
import { Complex, isComplex } from '../types/complex/complex.js';
import { Fraction, isFraction, rationalPow } from '../types/fraction/fraction.js';

/** Any scalar core can do arithmetic on. */
export type NumericScalar = number | bigint | Complex | Fraction | BigNumber;

function formatUnexpectedScalarType(value: unknown): string {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'object') return Object.prototype.toString.call(value);
  return typeof value;
}

function unexpectedScalarType(fn: string, value: unknown): never {
  throw new TypeError(`${fn}: unexpected type ${formatUnexpectedScalarType(value)}`);
}

function assertNumericScalar(value: unknown, fn: string): asserts value is NumericScalar {
  if (value == null) unexpectedScalarType(fn, value);
  if (
    typeof value === 'number' ||
    typeof value === 'bigint' ||
    isComplex(value) ||
    isFraction(value) ||
    isBigNumber(value)
  ) {
    return;
  }
  unexpectedScalarType(fn, value);
}

function isPrimitive(v: NumericScalar): v is number | bigint {
  return typeof v === 'number' || typeof v === 'bigint';
}

// --- promotion: lift any scalar into a specific rich domain --------------------

function asComplex(v: NumericScalar): Complex {
  if (v == null) unexpectedScalarType('asComplex', v);
  return isComplex(v) ? v : new Complex(number(v), 0);
}

function asBigNumber(v: NumericScalar): BigNumber {
  if (isBigNumber(v)) return v;
  if (typeof v === 'bigint') return BigNumber.fromBigInt(v);
  return BigNumber.fromNumber(number(v));
}

function asFraction(v: NumericScalar): Fraction {
  if (v == null) unexpectedScalarType('asFraction', v);
  if (isFraction(v)) return v;
  if (typeof v === 'number' || typeof v === 'bigint') return new Fraction(v);
  return new Fraction(number(v));
}

// --- binary operations ---------------------------------------------------------

/**
 * Add two scalar values, `x + y`.
 *
 * `null`, `undefined`, and values outside {@link NumericScalar} throw `TypeError`
 * (`addScalar: unexpected type …`). Two numbers return `x + y` before that check.
 */
export function addScalar(x: NumericScalar, y: NumericScalar): NumericScalar {
  if (typeof x === 'number' && typeof y === 'number') return x + y;
  if (typeof x === 'bigint' && typeof y === 'bigint') return x + y;
  assertNumericScalar(x, 'addScalar');
  assertNumericScalar(y, 'addScalar');
  if (isPrimitive(x) && isPrimitive(y)) return Number(x) + Number(y);
  if (isComplex(x) || isComplex(y)) return asComplex(x).add(asComplex(y));
  if (isBigNumber(x) || isBigNumber(y)) return asBigNumber(x).add(asBigNumber(y));
  return asFraction(x).add(asFraction(y));
}

/** Subtract two scalar values, `x − y` (order preserved through promotion). Invalid operands throw `TypeError`. */
export function subtractScalar(x: NumericScalar, y: NumericScalar): NumericScalar {
  if (typeof x === 'number' && typeof y === 'number') return x - y;
  if (typeof x === 'bigint' && typeof y === 'bigint') return x - y;
  assertNumericScalar(x, 'subtractScalar');
  assertNumericScalar(y, 'subtractScalar');
  if (isPrimitive(x) && isPrimitive(y)) return Number(x) - Number(y);
  if (isComplex(x) || isComplex(y)) return asComplex(x).subtract(asComplex(y));
  if (isBigNumber(x) || isBigNumber(y)) return asBigNumber(x).subtract(asBigNumber(y));
  return asFraction(x).subtract(asFraction(y));
}

/** Multiply two scalar values, `x · y`. Invalid operands throw `TypeError`. */
export function multiplyScalar(x: NumericScalar, y: NumericScalar): NumericScalar {
  if (typeof x === 'number' && typeof y === 'number') return x * y;
  if (typeof x === 'bigint' && typeof y === 'bigint') return x * y;
  assertNumericScalar(x, 'multiplyScalar');
  assertNumericScalar(y, 'multiplyScalar');
  if (isPrimitive(x) && isPrimitive(y)) return Number(x) * Number(y);
  if (isComplex(x) || isComplex(y)) return asComplex(x).multiply(asComplex(y));
  if (isBigNumber(x) || isBigNumber(y)) return asBigNumber(x).multiply(asBigNumber(y));
  return asFraction(x).multiply(asFraction(y));
}

/** Divide two scalar values, `x ÷ y` (order preserved through promotion). Invalid operands throw `TypeError`. */
export function divideScalar(x: NumericScalar, y: NumericScalar): NumericScalar {
  if (typeof x === 'number' && typeof y === 'number') return x / y;
  if (typeof x === 'bigint' && typeof y === 'bigint') return x / y;
  assertNumericScalar(x, 'divideScalar');
  assertNumericScalar(y, 'divideScalar');
  if (isPrimitive(x) && isPrimitive(y)) return Number(x) / Number(y);
  if (isComplex(x) || isComplex(y)) return asComplex(x).divide(asComplex(y));
  if (isBigNumber(x) || isBigNumber(y)) return asBigNumber(x).divide(asBigNumber(y));
  return asFraction(x).divide(asFraction(y));
}

/**
 * Raise `base` to the power `exp`, treating `exp` as a real exponent.
 *
 * The exact `.pow()` of an exact type (Fraction/BigNumber) only supports INTEGER
 * exponents. A non-integer exponent of an exact base is generally irrational, so
 * it cannot stay exact — those cases fall back to double-precision `Math.pow`,
 * returning a plain `number`. (Without this guard, `BigNumber.pow(0.5)` silently
 * returned 1 and `Fraction.pow(0.5)` threw `BigInt(0.5)`.)
 */
export function pow(base: NumericScalar, exp: NumericScalar): NumericScalar {
  if (typeof base === 'number' && typeof exp === 'number') return Math.pow(base, exp);
  assertNumericScalar(base, 'pow');
  assertNumericScalar(exp, 'pow');
  if (isComplex(base)) return base.pow(isComplex(exp) ? exp : number(exp));
  if (isFraction(base) && isFraction(exp)) {
    const exact = rationalPow(base, exp);
    if (exact != null) return exact;
    const x = number(base);
    const y = number(exp);
    if (x < 0 && !Number.isInteger(y)) return new Complex(x, 0).pow(y);
    return Math.pow(x, y);
  }
  if (isBigNumber(base) || isFraction(base)) {
    const n = typeof exp === 'bigint' ? exp : number(exp);
    if (typeof n === 'bigint' || Number.isInteger(n)) return base.pow(n);
    return Math.pow(number(base), n);
  }
  if (typeof base === 'bigint' && typeof exp === 'bigint') return base ** exp;
  return Math.pow(number(base), number(exp));
}

// --- unary operations ----------------------------------------------------------

/** Absolute value. `abs(Complex)` returns the magnitude (a real number). */
export function abs(x: NumericScalar): NumericScalar {
  if (typeof x === 'number') return Math.abs(x);
  if (typeof x === 'bigint') return x < 0n ? -x : x;
  assertNumericScalar(x, 'abs');
  return x.abs();
}

/** Round toward zero (truncate). Complex components are truncated independently. */
export function fix(x: NumericScalar): NumericScalar {
  if (typeof x === 'number') return Math.trunc(x);
  if (typeof x === 'bigint') return x;
  assertNumericScalar(x, 'fix');
  if (isComplex(x)) return new Complex(Math.trunc(x.re), Math.trunc(x.im));
  return x.sign() >= 0 ? x.floor() : x.ceil();
}

/**
 * Round to `decimals` decimal places (default 0), with the rule of mathjs 15.2.0 for each type:
 * | Type | Tie |
 * | --- | --- |
 * | number | Away from zero, after a snap to `relTol` (`round(-2.5)` is -3, `round(1.005, 2)` is 1.01). |
 * | BigNumber | Away from zero, after a snap to `relTol` (`round(-2.5)` is -3). |
 * | Fraction | Toward +Infinity (`round(-5/2)` is -2). |
 * | Complex | Toward +Infinity in each part (`round(-2.5 + 2.5i)` is -2 + 3i). |
 *
 * A number takes the live `relTol` and `absTol` of `DEFAULT_CONFIG`. A `decimals` that is not an
 * integer throws a TypeError for a BigNumber, a Fraction and a Complex; a number takes it as an
 * extension (it scales by 10^decimals). A bigint is returned as it is.
 * @param x - the value to round
 * @param decimals - the number of decimal places; a negative count rounds to tens, hundreds, and so on
 * @returns the rounded value, of the type of `x`
 */
export function round(x: NumericScalar, decimals: number = 0): NumericScalar {
  if (typeof x === 'number') {
    return roundNumberWide(x, decimals, DEFAULT_CONFIG.relTol, DEFAULT_CONFIG.absTol);
  }
  if (typeof x === 'bigint') return x;
  assertNumericScalar(x, 'round');
  if (!Number.isInteger(decimals)) {
    throw new TypeError(ROUND_DECIMALS_NOT_INTEGER);
  }
  if (isComplex(x)) return x.round(decimals);
  if (isBigNumber(x)) {
    const { relTol, absTol } = DEFAULT_CONFIG;
    return roundBigNumberDecimals(x, decimals, relTol, absTol, 'halfUp');
  }
  return x.round(decimals);
}

// --- comparison + predicates ---------------------------------------------------

/**
 * Equality. Floating-point operands compare with the configured tolerance
 * (`relTol`/`absTol`); exact types (Fraction, BigNumber) compare exactly —
 * tolerance is meaningless for an exact rational/decimal.
 */
export function equal(
  x: NumericScalar,
  y: NumericScalar,
  relTol: number = DEFAULT_CONFIG.relTol,
  absTol: number = DEFAULT_CONFIG.absTol
): boolean {
  if (typeof x === 'number' && typeof y === 'number') return nearlyEqual(x, y, relTol, absTol);
  if (typeof x === 'bigint' && typeof y === 'bigint') return x === y;
  assertNumericScalar(x, 'equal');
  assertNumericScalar(y, 'equal');
  if (isPrimitive(x) && isPrimitive(y)) return nearlyEqual(Number(x), Number(y), relTol, absTol);
  if (isComplex(x) || isComplex(y)) return asComplex(x).equals(asComplex(y));
  if (isFraction(x) && isFraction(y)) return x.equals(y);
  if (isBigNumber(x) && isBigNumber(y)) return x.equals(y);
  // mixed exact/primitive (e.g. Fraction vs number) — compare as reals w/ tolerance
  return nearlyEqual(number(x), number(y), relTol, absTol);
}

/**
 * True for values math treats as real-numeric: `number`, `bigint`, `boolean`,
 * `Fraction`, `BigNumber`. Mirrors mathjs semantics — `boolean` counts (it
 * coerces to 0/1), while `Complex` is intentionally NOT numeric (callers test it
 * separately), so `isNumeric(complex)` is `false`. The relocated Unit uses this as
 * its value-type gate (`isNumeric(value) || isComplex(value)`), and mathjs accepts
 * `new Unit(true)` — so booleans must pass.
 */
export function isNumeric(x: unknown): boolean {
  return (
    typeof x === 'number' ||
    typeof x === 'bigint' ||
    typeof x === 'boolean' ||
    isFraction(x) ||
    isBigNumber(x)
  );
}

/**
 * Convert any scalar to a plain JS `number`. A non-real `Complex` (nonzero
 * imaginary part) has no real-number value and throws. `null`, `undefined`, and
 * values outside {@link NumericScalar} throw `TypeError` with the runtime type —
 * never a property access on null.
 */
export function number(x: NumericScalar): number {
  if (typeof x === 'number') return x;
  assertNumericScalar(x, 'number');
  if (typeof x === 'bigint') return Number(x);
  if (isFraction(x)) return x.toNumber();
  if (isBigNumber(x)) return x.toNumber();
  if (isComplex(x)) {
    if (x.im !== 0) {
      throw new TypeError(`Cannot convert ${x.toString()} to a number: imaginary part is nonzero`);
    }
    return x.re;
  }
  return unexpectedScalarType('number', x);
}
