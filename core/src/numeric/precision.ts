/**
 * Numeric precision, machine-limit constants, precision/accuracy queries & setters,
 * numeric predicates, real exponent, rational decomposition, and numerical chopping.
 *
 * Implements the Wolfram Language / MATLAB numeric precision utilities (`#1607`,
 * plus `chop` from `#1605`) on top of MathTS's core numeric types (`number`,
 * `bigint`, `Fraction`, `BigNumber`, `Complex`).
 *
 * @module @danielsimonjr/mathts-core/numeric/precision
 */

import { DEFAULT_CONFIG } from '../config/config.js';
import {
  BigNumber,
  BIGNUMBER_DEFAULT_EXPONENT_BOUND,
  BIGNUMBER_GUARD_DIGITS,
  BIGNUMBER_MAX_PRECISION,
  BIGNUMBER_MIN_PRECISION,
  isBigNumber,
} from '../types/bignumber/bignumber.js';
import { Complex, isComplex } from '../types/complex/complex.js';
import { Fraction, FRACTION_ZERO, isFraction } from '../types/fraction/fraction.js';
import { isMatrix } from '../type-guards/is.js';

// =============================================================================
// Public Types
// =============================================================================

/** Scalar numeric types supported by precision, accuracy, and real-exponent helpers. */
export type PrecisionScalar = number | bigint | Fraction | BigNumber | Complex;

/** Rational-convertible scalar types accepted by {@link numeratorDenominator}. */
export type RationalInput = number | bigint | Fraction | BigNumber;

/** Structural matrix shape accepted by {@link precision}, {@link accuracy}, {@link setPrecision}, {@link setAccuracy}, and {@link chop}. */
export interface MappableMatrix<T = unknown> {
  /** Matrix type marker. */
  readonly isMatrix?: boolean;
  /** Optional MathTS type name. */
  readonly type?: string;
  /** Materialize the matrix entries as a nested JavaScript array. */
  toArray(): unknown;
  /** Apply a scalar callback to every entry, returning a matrix of the same kind. */
  map(callback: (value: T) => T): MappableMatrix<T>;
}

/** Input accepted by {@link precision}, {@link accuracy}, {@link setPrecision}, and {@link setAccuracy}. */
export type PrecisionInput =
  | PrecisionScalar
  | Float64Array
  | Float32Array
  | MappableMatrix<number>
  | MappableMatrix<unknown>
  | readonly PrecisionInput[];

/** Scalar or collection value returned by {@link setPrecision} / {@link setAccuracy}. */
export type PrecisionResult =
  number | Fraction | BigNumber | Complex | MappableMatrix<unknown> | PrecisionResult[];

/** Input accepted by {@link chop}. */
export type ChopInput =
  | PrecisionScalar
  | Float64Array
  | Float32Array
  | MappableMatrix<number>
  | MappableMatrix<unknown>
  | readonly ChopInput[];

// =============================================================================
// Machine & Arbitrary-Precision Constants
// =============================================================================

/**
 * IEEE-754 binary64 machine epsilon: `2^-52` (`2.220446049250313e-16`), the gap
 * between `1` and the next larger representable double-precision floating-point number.
 *
 * Matches Wolfram Language `$MachineEpsilon` and MATLAB `eps`.
 */
export const MACHINE_EPSILON: number = Number.EPSILON;

/**
 * CamelCase alias for {@link MACHINE_EPSILON} (`Number.EPSILON`, `2^-52`).
 *
 * Matches Wolfram Language `$MachineEpsilon` and MATLAB `eps`.
 */
export const machineEpsilon: number = MACHINE_EPSILON;

/**
 * Decimal digits of precision in an IEEE-754 binary64 number:
 * `53 * log10(2) ≈ 15.954589770191003`.
 *
 * Matches Wolfram Language `$MachinePrecision` / `MachinePrecision`.
 */
export const machinePrecision: number = 53 * Math.LOG10E * Math.LN2;

/**
 * Largest finite IEEE-754 binary64 number (`Number.MAX_VALUE`,
 * `(2 - 2^-52) * 2^1023 ≈ 1.7976931348623157e+308`).
 *
 * Matches Wolfram Language `$MaxMachineNumber` and MATLAB `realmax`.
 */
export const maxMachineNumber: number = Number.MAX_VALUE;

/**
 * Smallest positive *normal* IEEE-754 binary64 number: `2^-1022`
 * (`2.2250738585072014e-308`).
 *
 * Matches Wolfram Language `$MinMachineNumber`, MATLAB `realmin`, and C `DBL_MIN`.
 * Note that JavaScript's `Number.MIN_VALUE` (`5e-324`, `2^-1074`) is the smallest
 * positive *subnormal* double, not the smallest positive normal double.
 */
export const minMachineNumber: number = 2 ** -1022;

/**
 * Largest positive finite {@link BigNumber} under the default exponent bound
 * (`maxExponent = 9.007e15`) at the default 64-digit precision.
 *
 * Matches Wolfram Language `$MaxNumber` semantics for arbitrary-precision decimals.
 */
export const maxNumber: BigNumber = /* @__PURE__ */ BigNumber.parse(
  `9.${'9'.repeat(63)}e+${String(BIGNUMBER_DEFAULT_EXPONENT_BOUND)}`
);

/**
 * Smallest positive finite {@link BigNumber} under the default exponent bound
 * (`minExponent = -9.007e15`): `1e-9007000000000000`.
 *
 * Matches Wolfram Language `$MinNumber` semantics for arbitrary-precision decimals.
 */
export const minNumber: BigNumber = /* @__PURE__ */ BigNumber.parse(
  `1e-${String(BIGNUMBER_DEFAULT_EXPONENT_BOUND)}`
);

/**
 * Minimum significant-digit precision accepted by {@link BigNumber} configuration (`1`).
 *
 * Analogous to Wolfram Language `$MinPrecision`.
 */
export const minPrecision: number = BIGNUMBER_MIN_PRECISION;

/**
 * Maximum significant-digit precision accepted by {@link BigNumber} configuration (`1e9`).
 *
 * Analogous to Wolfram Language `$MaxPrecision`.
 */
export const maxPrecision: number = BIGNUMBER_MAX_PRECISION;

/**
 * Number of extra guard digits used internally by {@link BigNumber} transcendental
 * and constant evaluations (`10`).
 *
 * Analogous to Wolfram Language `$MaxExtraPrecision`.
 */
export const maxExtraPrecision: number = BIGNUMBER_GUARD_DIGITS;

// =============================================================================
// Internal Precision Metadata & Helpers
// =============================================================================

/**
 * Accuracy of machine-precision `0.0`: `-log10(minMachineNumber) = 1022 * log10(2) ≈ 307.65265556858875`,
 * matching Wolfram Language `Accuracy[0.]`.
 */
const MACHINE_ZERO_ACCURACY = 1022 * Math.LOG10E * Math.LN2;

interface TrackedPrecision {
  readonly precision?: number;
  readonly accuracy?: number;
}

/** Per-value precision/accuracy tags attached by `setPrecision` and `setAccuracy`. */
const bigNumberMeta = new WeakMap<BigNumber, TrackedPrecision>();
const complexMeta = new WeakMap<Complex, TrackedPrecision>();

/** Shared scratch buffers for IEEE-754 binary64 bit inspection. */
const float64View = new Float64Array(1);
const uint64View = new BigUint64Array(float64View.buffer);

const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

interface RuntimeMatrix {
  toArray(): unknown[];
  map(callback: (value: unknown) => unknown): unknown;
}

function isRuntimeMatrix(value: unknown): value is RuntimeMatrix {
  if (typeof value !== 'object' || value === null) return false;
  const boxed = isMatrix(value);
  const native =
    'rows' in value &&
    'cols' in value &&
    'get' in value &&
    'type' in value &&
    typeof value.type === 'string';
  if (!boxed && !native) return false;
  return (
    'toArray' in value &&
    typeof value.toArray === 'function' &&
    'map' in value &&
    typeof value.map === 'function'
  );
}

/** Map a scalar callback over a verified runtime matrix without intersecting numeric-only matrix types. */
function mapRuntimeMatrix(
  value: unknown,
  callback: (entry: unknown) => unknown
): MappableMatrix<unknown> {
  if (!isRuntimeMatrix(value)) {
    throw new TypeError('Expected a matrix with map()');
  }
  return value.map(callback) as MappableMatrix<unknown>;
}

/**
 * Convert a finite IEEE-754 binary64 number to its exact dyadic rational {@link Fraction}.
 * Matches Wolfram Language `SetPrecision[x, Infinity]` and Python `float.as_integer_ratio()`.
 */
function exactFloatToFraction(x: number): Fraction {
  if (!Number.isFinite(x)) {
    throw new RangeError('Cannot convert non-finite number to an exact Fraction');
  }
  if (x === 0) return FRACTION_ZERO;
  if (Number.isInteger(x)) return new Fraction(BigInt(x), 1n);

  float64View[0] = x;
  const bits = uint64View[0]!;
  const sign = bits >> 63n === 1n ? -1n : 1n;
  const biasedExp = Number((bits >> 52n) & 0x7ffn);
  const rawMantissa = bits & 0x000f_ffff_ffff_ffffn;

  let mantissa: bigint;
  let exp2: number;
  if (biasedExp === 0) {
    mantissa = rawMantissa;
    exp2 = -1074;
  } else {
    mantissa = (1n << 52n) | rawMantissa;
    exp2 = biasedExp - 1075;
  }

  while ((mantissa & 1n) === 0n) {
    mantissa >>= 1n;
    exp2 += 1;
  }

  if (exp2 >= 0) {
    return new Fraction(sign * (mantissa << BigInt(exp2)), 1n);
  }
  return new Fraction(sign * mantissa, 1n << BigInt(-exp2));
}

/** Validate the logarithm base of {@link realExponent}. */
function validateBase(base: number): void {
  if (typeof base !== 'number') {
    throw new TypeError('realExponent: base must be a number');
  }
  if (!Number.isFinite(base) || base <= 0 || base === 1) {
    throw new RangeError('realExponent: base must be a positive finite number not equal to 1');
  }
}

/** Compute `log_base(|x|)` for a plain JS `number`. */
function realExponentNumber(x: number, base: number): number {
  if (Number.isNaN(x)) return NaN;
  const ax = Math.abs(x);
  if (ax === 0) return -Infinity;
  if (!Number.isFinite(ax)) return Infinity;
  if (ax === 1) return 0;
  if (base === 10) return Math.log10(ax);
  if (base === 2) return Math.log2(ax);
  return Math.log(ax) / Math.log(base);
}

/** Compute `log_base(n)` for a strictly positive `bigint` without overflowing `Number`. */
function logBasePositiveBigInt(n: bigint, base: number): number {
  if (n === 1n) return 0;
  if (n <= MAX_SAFE_BIGINT) {
    const num = Number(n);
    if (base === 10) return Math.log10(num);
    if (base === 2) return Math.log2(num);
    return Math.log(num) / Math.log(base);
  }
  if (base === 10) {
    const str = n.toString();
    const exp10 = str.length - 1;
    const lead = Number(`${str[0]}.${str.slice(1, 18)}`);
    return exp10 + Math.log10(lead);
  }
  const bits = n.toString(2).length;
  if ((n & (n - 1n)) === 0n) {
    const log2Val = bits - 1;
    return base === 2 ? log2Val : log2Val / Math.log2(base);
  }
  const shift = Math.max(0, bits - 54);
  const top = Number(n >> BigInt(shift));
  const log2Val = shift + Math.log2(top);
  if (base === 2) return log2Val;
  return log2Val / Math.log2(base);
}

/** Compute `log_base(|x|)` for a `BigNumber` without overflowing `Number`. */
function realExponentBigNumber(x: BigNumber, base: number): number {
  if (x.isNaN()) return NaN;
  if (x.isInfinite()) return Infinity;
  if (x.isZero()) return -Infinity;

  const exp10 = x.e;
  if (base !== 10 && exp10 >= -300 && exp10 <= 300) {
    return realExponentNumber(x.toNumber(), base);
  }
  const expStr = x.abs().toExponential(17);
  const eIdx = expStr.indexOf('e');
  const mantissa = Number(eIdx >= 0 ? expStr.slice(0, eIdx) : expStr);
  if (exp10 === 0 && mantissa === 1) return 0;
  if (base === 10) {
    return exp10 + Math.log10(mantissa);
  }
  return (exp10 * Math.LN10 + Math.log(mantissa)) / Math.log(base);
}

/** Compute `log_base(|z|)` for a `Complex` number with overflow scaling. */
function realExponentComplex(z: Complex, base: number): number {
  if (Number.isNaN(z.re) || Number.isNaN(z.im)) return NaN;
  if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) return Infinity;
  const mag = Math.hypot(z.re, z.im);
  if (mag === 0) return -Infinity;
  if (Number.isFinite(mag)) {
    return realExponentNumber(mag, base);
  }
  // Both parts near MAX_VALUE: scale down by 2^-512 so hypot stays finite.
  const scaled = Math.hypot(z.re * 2 ** -512, z.im * 2 ** -512);
  const log2Mag = Math.log2(scaled) + 512;
  if (base === 2) return log2Mag;
  if (base === 10) return log2Mag * Math.LOG10E * Math.LN2;
  return (log2Mag * Math.LN2) / Math.log(base);
}

/** Build a `BigNumber` from `num / den` at a working precision of at least `targetDigits`. */
function bigNumberFromFractionAt(num: bigint, den: bigint, targetDigits: number): BigNumber {
  const workPrec = Math.min(maxPrecision, Math.max(targetDigits + 4, BigNumber.precision));
  const prev = BigNumber.precision;
  if (workPrec !== prev) BigNumber.config({ precision: workPrec });
  try {
    return BigNumber.fromFraction({ numerator: num, denominator: den });
  } finally {
    if (workPrec !== prev) BigNumber.config({ precision: prev });
  }
}

/** Convert a finite `BigNumber`, `Fraction`, `bigint`, or `number` into a fresh `BigNumber` holding at least `neededDigits`. */
function toBigNumberAt(x: number | bigint | Fraction | BigNumber, neededDigits: number): BigNumber {
  if (isBigNumber(x)) {
    return x.clone();
  }
  if (typeof x === 'bigint') {
    return BigNumber.fromBigInt(x);
  }
  if (isFraction(x)) {
    return bigNumberFromFractionAt(x.numerator, x.denominator, neededDigits);
  }
  if (!Number.isFinite(x)) {
    return BigNumber.fromNumber(x);
  }
  if (x === 0) {
    return BigNumber.fromNumber(0);
  }
  const exact = exactFloatToFraction(x);
  return bigNumberFromFractionAt(exact.numerator, exact.denominator, neededDigits);
}

/** Round a plain finite number to `decimalPlaces` decimal places via BigNumber. */
function roundNumberToDecimalPlaces(x: number, decimalPlaces: number): number {
  if (!Number.isFinite(x) || x === 0) return x;
  const exact = exactFloatToFraction(x);
  const exp10 = Math.floor(Math.log10(Math.abs(x)));
  const needed = Math.max(1, decimalPlaces + exp10 + 4);
  if (decimalPlaces + exp10 < -1) return 0;
  const bn = bigNumberFromFractionAt(exact.numerator, exact.denominator, needed);
  return bn.round(decimalPlaces).toNumber();
}

/** Validate the precision target passed to {@link setPrecision}. */
function validatePrecisionTarget(p: number): void {
  if (typeof p !== 'number') {
    throw new TypeError('setPrecision: precision must be a number');
  }
  if (Number.isNaN(p) || p < 0 || (Number.isFinite(p) && p > maxPrecision)) {
    throw new RangeError(
      `setPrecision: precision must be Infinity or in [0, ${String(maxPrecision)}]`
    );
  }
}

/** Validate the accuracy target passed to {@link setAccuracy}. */
function validateAccuracyTarget(a: number): void {
  if (typeof a !== 'number') {
    throw new TypeError('setAccuracy: accuracy must be a number');
  }
  if (Number.isNaN(a) || a === -Infinity || (Number.isFinite(a) && Math.abs(a) > maxPrecision)) {
    throw new RangeError(
      `setAccuracy: accuracy must be Infinity or in [-${String(maxPrecision)}, ${String(maxPrecision)}]`
    );
  }
}

/** Validate the threshold passed to {@link chop}. */
function validateChopDelta(delta: number): void {
  if (typeof delta !== 'number') {
    throw new TypeError('chop: delta must be a non-negative number');
  }
  if (Number.isNaN(delta) || delta < 0) {
    throw new RangeError('chop: delta must be a non-negative number');
  }
}

// =============================================================================
// Numeric Predicates & Real Exponent
// =============================================================================

/**
 * Determine whether `x` is an inexact (floating-point) numeric value.
 *
 * Returns `true` for finite JavaScript `number` values, finite {@link BigNumber}
 * values, and finite {@link Complex} values; returns `false` for exact values
 * (`bigint`, {@link Fraction}), non-finite values (`NaN`, `±Infinity`), and
 * non-numeric values. Never throws.
 *
 * Matches Wolfram Language `InexactNumberQ[x]`.
 *
 * @param x - Value to test
 * @returns `true` if `x` is a finite inexact number, otherwise `false`
 */
export function inexactNumberQ(x: unknown): boolean {
  if (typeof x === 'number') {
    return Number.isFinite(x);
  }
  if (isBigNumber(x)) {
    return x.isFinite();
  }
  if (isComplex(x)) {
    return Number.isFinite(x.re) && Number.isFinite(x.im);
  }
  return false;
}

/**
 * Determine whether `x` is an explicit finite real number.
 *
 * Returns `true` for finite `number`, `bigint`, {@link Fraction}, finite
 * {@link BigNumber}, and finite {@link Complex} values with exact zero imaginary
 * part (`im === 0`). Returns `false` for non-zero imaginary `Complex`, `NaN`,
 * `±Infinity`, and non-numeric values. Never throws.
 *
 * Matches Wolfram Language `RealValuedNumberQ[x]`.
 *
 * @param x - Value to test
 * @returns `true` if `x` is an explicit finite real number, otherwise `false`
 */
export function realValuedNumberQ(x: unknown): boolean {
  if (typeof x === 'number') {
    return Number.isFinite(x);
  }
  if (typeof x === 'bigint') {
    return true;
  }
  if (isFraction(x)) {
    return true;
  }
  if (isBigNumber(x)) {
    return x.isFinite();
  }
  if (isComplex(x)) {
    return Number.isFinite(x.re) && x.im === 0;
  }
  return false;
}

/**
 * Compute the real-valued exponent `log_base(|x|)` without rounding or flooring.
 *
 * Returns exact `0` when `|x| === 1`, `-Infinity` when `x === 0`, `Infinity`
 * when `x` is infinite, and `NaN` when `x` is `NaN`. Handles arbitrarily large
 * `bigint`, {@link Fraction}, and {@link BigNumber} values without overflowing
 * intermediate doubles.
 *
 * Matches Wolfram Language `RealExponent[x, b]`.
 *
 * @param x - Numeric value (`number`, `bigint`, `Fraction`, `BigNumber`, or `Complex`)
 * @param base - Logarithm base (default `10`; must be finite, positive, and not `1`)
 * @returns `log_base(|x|)`
 * @throws `TypeError` if `x` is not a supported numeric type or `base` is not a number
 * @throws `RangeError` if `base <= 0`, `base === 1`, or `base` is not finite
 */
export function realExponent(x: PrecisionScalar, base: number = 10): number {
  validateBase(base);

  if (typeof x === 'number') {
    return realExponentNumber(x, base);
  }
  if (typeof x === 'bigint') {
    if (x === 0n) return -Infinity;
    const absX = x < 0n ? -x : x;
    return logBasePositiveBigInt(absX, base);
  }
  if (isFraction(x)) {
    if (x.numerator === 0n) return -Infinity;
    const absNum = x.numerator < 0n ? -x.numerator : x.numerator;
    if (absNum === x.denominator) return 0;
    if (absNum <= MAX_SAFE_BIGINT && x.denominator <= MAX_SAFE_BIGINT) {
      return realExponentNumber(Number(absNum) / Number(x.denominator), base);
    }
    return logBasePositiveBigInt(absNum, base) - logBasePositiveBigInt(x.denominator, base);
  }
  if (isBigNumber(x)) {
    return realExponentBigNumber(x, base);
  }
  if (isComplex(x)) {
    return realExponentComplex(x, base);
  }
  throw new TypeError(
    'realExponent: expected a number, bigint, Fraction, BigNumber, or Complex value'
  );
}

/**
 * Decompose a rational or finite numeric value into its reduced `[numerator, denominator]`
 * pair of `bigint`s with strictly positive denominator.
 *
 * - {@link Fraction}: returns exact `[x.numerator, x.denominator]`.
 * - `bigint`: returns exact `[x, 1n]`.
 * - {@link BigNumber}: returns the exact decimal rational `[num, den]` in lowest terms.
 * - Finite `number`: returns `[BigInt(x), 1n]` for integers, or the exact IEEE-754
 *   binary64 dyadic rational `[num, den]` for non-integers (matching Python
 *   `float.as_integer_ratio()` and SymPy `Rational(x)`).
 *
 * Matches Wolfram Language `NumeratorDenominator[x]`.
 *
 * @param x - Finite numeric value (`Fraction`, `bigint`, `BigNumber`, or `number`)
 * @returns Reduced `[numerator, denominator]` tuple with `denominator > 0n`
 * @throws `TypeError` if `x` is not a supported numeric type
 * @throws `RangeError` if `x` is `NaN` or `±Infinity`
 */
export function numeratorDenominator(x: RationalInput): [bigint, bigint] {
  if (isFraction(x)) {
    return [x.numerator, x.denominator];
  }
  if (typeof x === 'bigint') {
    return [x, 1n];
  }
  if (typeof x === 'number') {
    if (!Number.isFinite(x)) {
      throw new RangeError('numeratorDenominator: input must be a finite number');
    }
    const f = exactFloatToFraction(x);
    return [f.numerator, f.denominator];
  }
  if (isBigNumber(x)) {
    if (!x.isFinite()) {
      throw new RangeError('numeratorDenominator: input must be a finite BigNumber');
    }
    const f = new Fraction(x);
    return [f.numerator, f.denominator];
  }
  throw new TypeError('numeratorDenominator: expected a Fraction, bigint, BigNumber, or number');
}

// =============================================================================
// Precision & Accuracy Queries / Setters
// =============================================================================

/**
 * Return the effective number of significant decimal digits of `x`.
 *
 * - Exact types (`bigint`, {@link Fraction}): `Infinity`.
 * - Finite `number`: {@link machinePrecision} (`53 * log10(2) ≈ 15.954589770191003`).
 * - {@link BigNumber}: the per-value precision tracked by {@link setPrecision} /
 *   {@link setAccuracy} if present, otherwise `0` for `0` and
 *   `x.significantDigits(true)` for nonzero values.
 * - {@link Complex}: tracked precision if present, otherwise {@link machinePrecision}
 *   for finite complex values.
 * - Arrays, typed arrays, and matrices: minimum precision across all elements
 *   (`Infinity` for empty collections; `NaN` if any element is `NaN`).
 * - Non-finite values: `NaN` for `NaN`, `Infinity` for `±Infinity`.
 *
 * Matches Wolfram Language `Precision[x]`.
 *
 * @param x - Scalar numeric value, array, typed array, or matrix
 * @returns Effective significant decimal digits
 * @throws `TypeError` if `x` is not a supported numeric value or collection
 */
export function precision(x: PrecisionInput): number {
  if (typeof x === 'bigint' || isFraction(x)) {
    return Infinity;
  }
  if (typeof x === 'number') {
    if (Number.isNaN(x)) return NaN;
    if (!Number.isFinite(x)) return Infinity;
    return machinePrecision;
  }
  if (isBigNumber(x)) {
    if (x.isNaN()) return NaN;
    if (x.isInfinite()) return Infinity;
    const meta = bigNumberMeta.get(x);
    if (meta?.precision !== undefined) return meta.precision;
    if (meta?.accuracy !== undefined) {
      return x.isZero() ? 0 : Math.max(0, meta.accuracy + realExponentBigNumber(x, 10));
    }
    return x.isZero() ? 0 : x.significantDigits(true);
  }
  if (isComplex(x)) {
    if (Number.isNaN(x.re) || Number.isNaN(x.im)) return NaN;
    if (!Number.isFinite(x.re) || !Number.isFinite(x.im)) return Infinity;
    const meta = complexMeta.get(x);
    if (meta?.precision !== undefined) return meta.precision;
    if (meta?.accuracy !== undefined) {
      const exp10 = realExponentComplex(x, 10);
      return exp10 === -Infinity ? 0 : Math.max(0, meta.accuracy + exp10);
    }
    return machinePrecision;
  }
  if (x instanceof Float64Array || x instanceof Float32Array) {
    let minPrec = Infinity;
    for (let i = 0; i < x.length; i++) {
      const v = x[i]!;
      if (Number.isNaN(v)) return NaN;
      if (Number.isFinite(v) && machinePrecision < minPrec) {
        minPrec = machinePrecision;
      }
    }
    return minPrec;
  }
  if (Array.isArray(x)) {
    let minPrec = Infinity;
    for (let i = 0; i < x.length; i++) {
      const p = precision(x[i] as PrecisionInput);
      if (Number.isNaN(p)) return NaN;
      if (p < minPrec) minPrec = p;
    }
    return minPrec;
  }
  if (isRuntimeMatrix(x)) {
    return precision(x.toArray() as PrecisionInput);
  }
  throw new TypeError('precision: expected a numeric value, array, typed array, or matrix');
}

/**
 * Return the effective number of digits to the right of the decimal point of `x`.
 *
 * Satisfies Wolfram Language's identity `accuracy(x) === precision(x) - log10(|x|)`
 * for every nonzero finite number:
 * - Exact types (`bigint`, {@link Fraction}): `Infinity`.
 * - Finite `number`: `machinePrecision - log10(|x|)` for nonzero `x`, or
 *   `-log10(minMachineNumber) ≈ 307.65265556858875` for `0` (Wolfram `Accuracy[0.]`).
 * - {@link BigNumber}: tracked accuracy if set by {@link setAccuracy} /
 *   {@link setPrecision}, otherwise `0` for `0` and
 *   `precision(x) - realExponent(x, 10)` for nonzero values.
 * - {@link Complex}: tracked accuracy if set, otherwise
 *   `precision(x) - log10(|x|)` (or `Accuracy[0.]` for `0 + 0i`).
 * - Arrays, typed arrays, and matrices: minimum accuracy across all elements
 *   (`Infinity` for empty collections; `NaN` if any element is `NaN`).
 * - Non-finite values: `NaN` for `NaN`, `Infinity` for `±Infinity`.
 *
 * Matches Wolfram Language `Accuracy[x]`.
 *
 * @param x - Scalar numeric value, array, typed array, or matrix
 * @returns Effective digits right of the decimal point
 * @throws `TypeError` if `x` is not a supported numeric value or collection
 */
export function accuracy(x: PrecisionInput): number {
  if (typeof x === 'bigint' || isFraction(x)) {
    return Infinity;
  }
  if (typeof x === 'number') {
    if (Number.isNaN(x)) return NaN;
    if (!Number.isFinite(x)) return Infinity;
    if (x === 0) return MACHINE_ZERO_ACCURACY;
    return machinePrecision - Math.log10(Math.abs(x));
  }
  if (isBigNumber(x)) {
    if (x.isNaN()) return NaN;
    if (x.isInfinite()) return Infinity;
    const meta = bigNumberMeta.get(x);
    if (meta?.accuracy !== undefined) return meta.accuracy;
    if (meta?.precision !== undefined) {
      return x.isZero() ? meta.precision : meta.precision - realExponentBigNumber(x, 10);
    }
    return x.isZero() ? 0 : x.significantDigits(true) - realExponentBigNumber(x, 10);
  }
  if (isComplex(x)) {
    if (Number.isNaN(x.re) || Number.isNaN(x.im)) return NaN;
    if (!Number.isFinite(x.re) || !Number.isFinite(x.im)) return Infinity;
    const meta = complexMeta.get(x);
    if (meta?.accuracy !== undefined) return meta.accuracy;
    const exp10 = realExponentComplex(x, 10);
    if (meta?.precision !== undefined) {
      return exp10 === -Infinity ? meta.precision : meta.precision - exp10;
    }
    return exp10 === -Infinity ? MACHINE_ZERO_ACCURACY : machinePrecision - exp10;
  }
  if (x instanceof Float64Array || x instanceof Float32Array) {
    let minAcc = Infinity;
    for (let i = 0; i < x.length; i++) {
      const a = accuracy(x[i]!);
      if (Number.isNaN(a)) return NaN;
      if (a < minAcc) minAcc = a;
    }
    return minAcc;
  }
  if (Array.isArray(x)) {
    let minAcc = Infinity;
    for (let i = 0; i < x.length; i++) {
      const a = accuracy(x[i] as PrecisionInput);
      if (Number.isNaN(a)) return NaN;
      if (a < minAcc) minAcc = a;
    }
    return minAcc;
  }
  if (isRuntimeMatrix(x)) {
    return accuracy(x.toArray() as PrecisionInput);
  }
  throw new TypeError('accuracy: expected a numeric value, array, typed array, or matrix');
}

/**
 * Return a representation of `x` with significant-digit precision set to `p`.
 *
 * - `p === Infinity`: exactifies real scalars into a reduced {@link Fraction}
 *   (exact dyadic conversion for IEEE-754 `number`, exact decimal conversion for
 *   {@link BigNumber}, identity for {@link Fraction} / `bigint`).
 * - `p === machinePrecision`: converts real scalars to a double-precision `number`
 *   (and `Complex` to an untracked double-precision `Complex`).
 * - Finite `p` in `[0, maxPrecision]`: converts real scalars to a {@link BigNumber}
 *   rounded/padded to `ceil(p)` significant digits with per-value precision `p`
 *   recorded so `precision(setPrecision(x, p)) === p` (or `0` when `x === 0`, with
 *   `accuracy === p`). For {@link Complex} values (which store float64 parts),
 *   values with `p <= machinePrecision` round both components to shared accuracy
 *   `p - log10(|z|)` and record `p`; values with `p > machinePrecision` preserve
 *   float64 parts without overstating precision.
 * - Arrays, typed arrays, and matrices are transformed element-wise.
 *
 * Matches Wolfram Language `SetPrecision[x, p]`.
 *
 * @param x - Scalar numeric value, array, typed array, or matrix
 * @param p - Target precision (`Infinity`, {@link machinePrecision}, or a number in `[0, maxPrecision]`)
 * @returns Value with adjusted precision
 * @throws `TypeError` if `x` is not supported or `p` is not a number
 * @throws `RangeError` if `p` is `NaN`, negative, or exceeds {@link maxPrecision}
 */
export function setPrecision(x: PrecisionInput, p: number): PrecisionResult {
  validatePrecisionTarget(p);

  if (x instanceof Float64Array || x instanceof Float32Array) {
    const out: PrecisionResult[] = new Array(x.length);
    for (let i = 0; i < x.length; i++) {
      out[i] = setPrecision(x[i]!, p);
    }
    return out;
  }
  if (Array.isArray(x)) {
    return x.map((el) => setPrecision(el as PrecisionInput, p));
  }
  if (isRuntimeMatrix(x)) {
    if (p === machinePrecision || '_data' in x || '_values' in x) {
      return mapRuntimeMatrix(x, (el) => setPrecision(el as PrecisionInput, p));
    }
    return setPrecision(x.toArray() as PrecisionInput, p);
  }

  if (isComplex(x)) {
    if (
      Number.isNaN(x.re) ||
      Number.isNaN(x.im) ||
      !Number.isFinite(x.re) ||
      !Number.isFinite(x.im)
    ) {
      return new Complex(x.re, x.im);
    }
    if (p >= machinePrecision) {
      return new Complex(x.re, x.im);
    }
    const exp10 = realExponentComplex(x, 10);
    if (p === 0) {
      const zero = new Complex(0, 0);
      complexMeta.set(zero, { precision: 0, accuracy: exp10 === -Infinity ? 0 : -exp10 });
      return zero;
    }
    if (exp10 === -Infinity) {
      const zero = new Complex(0, 0);
      complexMeta.set(zero, { precision: 0, accuracy: p });
      return zero;
    }
    const dp = Math.ceil(p) - 1 - Math.floor(exp10);
    const result = new Complex(
      roundNumberToDecimalPlaces(x.re, dp),
      roundNumberToDecimalPlaces(x.im, dp)
    );
    complexMeta.set(result, { precision: p });
    return result;
  }

  if (typeof x !== 'number' && typeof x !== 'bigint' && !isFraction(x) && !isBigNumber(x)) {
    throw new TypeError('setPrecision: expected a numeric value, array, typed array, or matrix');
  }

  if (p === Infinity) {
    if (isFraction(x)) return x;
    if (typeof x === 'bigint') return new Fraction(x, 1n);
    if (typeof x === 'number') {
      if (!Number.isFinite(x)) return x;
      return exactFloatToFraction(x);
    }
    if (!x.isFinite()) return x.clone();
    return new Fraction(x);
  }

  if (p === machinePrecision) {
    if (typeof x === 'number') return x;
    if (typeof x === 'bigint') return Number(x);
    if (isFraction(x)) return x.toNumber();
    return x.toNumber();
  }

  // Finite arbitrary precision p in [0, maxPrecision]
  if (typeof x === 'number' && !Number.isFinite(x)) {
    return BigNumber.fromNumber(x);
  }
  if (isBigNumber(x) && !x.isFinite()) {
    return x.clone();
  }

  const isZeroVal =
    x === 0 || x === 0n || (isFraction(x) && x.numerator === 0n) || (isBigNumber(x) && x.isZero());
  if (isZeroVal) {
    const zero = BigNumber.fromNumber(0);
    bigNumberMeta.set(zero, { precision: 0, accuracy: p });
    return zero;
  }

  if (p === 0) {
    const exp10 = realExponent(x, 10);
    const zero = BigNumber.fromNumber(0);
    bigNumberMeta.set(zero, { precision: 0, accuracy: -exp10 });
    return zero;
  }

  const sigDigits = Math.max(1, Math.ceil(p));
  const bn = toBigNumberAt(x, sigDigits);
  const rounded = bn.roundToPrecision(sigDigits);
  const fresh = rounded === bn ? bn.clone() : rounded;
  bigNumberMeta.set(fresh, { precision: p });
  return fresh;
}

/**
 * Return a representation of `x` with decimal-place accuracy set to `a`.
 *
 * - `a === Infinity`: exactifies real scalars into a reduced {@link Fraction}.
 * - Finite `a` in `[-maxPrecision, maxPrecision]`: converts real scalars to a
 *   {@link BigNumber} rounded to `ceil(a)` decimal places with per-value accuracy
 *   `a` recorded so `accuracy(setAccuracy(x, a)) === a`. If `a + log10(|x|) <= 0`
 *   (requested accuracy is coarser than the magnitude of `x`), returns an
 *   arbitrary-precision zero with `accuracy === a` and `precision === 0` (matching
 *   Wolfram Language `SetAccuracy`).
 * - Arrays, typed arrays, and matrices are transformed element-wise.
 *
 * Matches Wolfram Language `SetAccuracy[x, a]`.
 *
 * @param x - Scalar numeric value, array, typed array, or matrix
 * @param a - Target accuracy (`Infinity`, or a finite number in `[-maxPrecision, maxPrecision]`)
 * @returns Value with adjusted accuracy
 * @throws `TypeError` if `x` is not supported or `a` is not a number
 * @throws `RangeError` if `a` is `NaN`, `-Infinity`, or outside `[-maxPrecision, maxPrecision]`
 */
export function setAccuracy(x: PrecisionInput, a: number): PrecisionResult {
  validateAccuracyTarget(a);

  if (x instanceof Float64Array || x instanceof Float32Array) {
    const out: PrecisionResult[] = new Array(x.length);
    for (let i = 0; i < x.length; i++) {
      out[i] = setAccuracy(x[i]!, a);
    }
    return out;
  }
  if (Array.isArray(x)) {
    return x.map((el) => setAccuracy(el as PrecisionInput, a));
  }
  if (isRuntimeMatrix(x)) {
    if ('_data' in x || '_values' in x) {
      return mapRuntimeMatrix(x, (el) => setAccuracy(el as PrecisionInput, a));
    }
    return setAccuracy(x.toArray() as PrecisionInput, a);
  }

  if (isComplex(x)) {
    if (
      Number.isNaN(x.re) ||
      Number.isNaN(x.im) ||
      !Number.isFinite(x.re) ||
      !Number.isFinite(x.im)
    ) {
      return new Complex(x.re, x.im);
    }
    if (a === Infinity) {
      return new Complex(x.re, x.im);
    }
    const exp10 = realExponentComplex(x, 10);
    if (exp10 === -Infinity || a + exp10 <= 0) {
      const zero = new Complex(0, 0);
      complexMeta.set(zero, { precision: 0, accuracy: a });
      return zero;
    }
    if (a + exp10 > machinePrecision) {
      return new Complex(x.re, x.im);
    }
    const dp = Math.ceil(a);
    const result = new Complex(
      roundNumberToDecimalPlaces(x.re, dp),
      roundNumberToDecimalPlaces(x.im, dp)
    );
    complexMeta.set(result, { accuracy: a });
    return result;
  }

  if (typeof x !== 'number' && typeof x !== 'bigint' && !isFraction(x) && !isBigNumber(x)) {
    throw new TypeError('setAccuracy: expected a numeric value, array, typed array, or matrix');
  }

  if (a === Infinity) {
    return setPrecision(x, Infinity);
  }

  if (typeof x === 'number' && !Number.isFinite(x)) {
    return BigNumber.fromNumber(x);
  }
  if (isBigNumber(x) && !x.isFinite()) {
    return x.clone();
  }

  const isZeroVal =
    x === 0 || x === 0n || (isFraction(x) && x.numerator === 0n) || (isBigNumber(x) && x.isZero());
  if (isZeroVal) {
    const zero = BigNumber.fromNumber(0);
    bigNumberMeta.set(zero, { precision: 0, accuracy: a });
    return zero;
  }

  const exp10 = realExponent(x, 10);
  const impliedPrec = a + exp10;
  if (impliedPrec <= 0) {
    const zero = BigNumber.fromNumber(0);
    bigNumberMeta.set(zero, { precision: 0, accuracy: a });
    return zero;
  }

  const neededSigDigits = Math.min(maxPrecision, Math.max(1, Math.ceil(impliedPrec) + 2));
  const bn = toBigNumberAt(x, neededSigDigits);
  const dp = Math.ceil(a);
  const rounded = bn.round(dp);
  const fresh = rounded === bn ? bn.clone() : rounded;
  bigNumberMeta.set(fresh, { accuracy: a });
  return fresh;
}

/**
 * Query or update the global arbitrary-precision decimal digit count used by
 * {@link BigNumber} arithmetic and MathTS default configuration.
 *
 * - `digits()` returns the current `BigNumber` working precision (default `64`).
 * - `digits(n)` updates both `BigNumber.config({ precision: n })` and the core
 *   default configuration precision, returning the **previous** precision so
 *   callers can restore it cleanly (`const prev = digits(50); ... digits(prev)`).
 *
 * Matches MATLAB Symbolic Math Toolbox `digits` / `old = digits(new)`.
 *
 * @param n - Optional new significant-digit precision (integer in `[minPrecision, maxPrecision]`)
 * @returns Current precision when called with no argument, or previous precision when updating
 * @throws `TypeError` if `n` is provided and not a number
 * @throws `RangeError` if `n` is not an integer in `[minPrecision, maxPrecision]`
 */
export function digits(n?: number): number {
  const prev = BigNumber.precision;
  if (n === undefined) {
    return prev;
  }
  if (typeof n !== 'number') {
    throw new TypeError('digits: precision must be a positive integer');
  }
  if (!Number.isInteger(n) || n < minPrecision || n > maxPrecision) {
    throw new RangeError(
      `digits: precision must be an integer between ${String(minPrecision)} and ${String(maxPrecision)}`
    );
  }
  BigNumber.config({ precision: n });
  DEFAULT_CONFIG.precision = n;
  return prev;
}

// =============================================================================
// Numerical Chopping (Wolfram `Chop`)
// =============================================================================

/**
 * Replace approximate (inexact) numbers with magnitude strictly less than `delta`
 * by `0`, leaving exact types (`bigint`, {@link Fraction}) and values at or above
 * `delta` unchanged.
 *
 * Operates recursively on {@link Complex} (chopping real and imaginary parts
 * independently), {@link BigNumber}, `Float64Array`, `Float32Array`, nested arrays,
 * and matrices. `NaN` and `±Infinity` are preserved (`NaN` is never `< delta`).
 *
 * Matches Wolfram Language `Chop[expr, delta]` (default `delta = 1e-10`).
 *
 * @param x - Scalar value, array, typed array, or matrix to chop
 * @param delta - Non-negative threshold (default `1e-10`)
 * @returns Value with sub-threshold inexact components replaced by `0`
 * @throws `TypeError` if `x` is not a supported type or `delta` is not a number
 * @throws `RangeError` if `delta < 0` or `delta` is `NaN`
 */
export function chop(x: number, delta?: number): number;
export function chop(x: Complex, delta?: number): Complex;
export function chop(x: BigNumber, delta?: number): BigNumber;
export function chop(x: bigint, delta?: number): bigint;
export function chop(x: Fraction, delta?: number): Fraction;
export function chop(x: Float64Array, delta?: number): Float64Array;
export function chop(x: Float32Array, delta?: number): Float32Array;
export function chop<M extends MappableMatrix<number>>(x: M, delta?: number): M;
export function chop<M extends MappableMatrix<unknown>>(x: M, delta?: number): M;
export function chop<T extends ChopInput>(x: readonly T[], delta?: number): T[];
export function chop(x: ChopInput, delta?: number): ChopInput;
export function chop(x: ChopInput, delta: number = 1e-10): ChopInput {
  validateChopDelta(delta);
  return chopInner(x, delta);
}

function chopInner(x: ChopInput, delta: number): ChopInput {
  if (typeof x === 'number') {
    if (Number.isNaN(x)) return NaN;
    return Math.abs(x) < delta ? 0 : x;
  }
  if (typeof x === 'bigint' || isFraction(x)) {
    return x;
  }
  if (isComplex(x)) {
    const re = Number.isNaN(x.re) ? NaN : Math.abs(x.re) < delta ? 0 : x.re;
    const im = Number.isNaN(x.im) ? NaN : Math.abs(x.im) < delta ? 0 : x.im;
    return new Complex(re, im);
  }
  if (isBigNumber(x)) {
    if (x.isNaN() || x.isInfinite()) return x;
    if (delta === 0) return x;
    if (delta === Infinity) return BigNumber.fromNumber(0);
    return x.abs().compareTo(BigNumber.fromNumber(delta)) < 0 ? BigNumber.fromNumber(0) : x;
  }
  if (x instanceof Float64Array) {
    const out = new Float64Array(x.length);
    for (let i = 0; i < x.length; i++) {
      const v = x[i]!;
      out[i] = Number.isNaN(v) ? NaN : Math.abs(v) < delta ? 0 : v;
    }
    return out;
  }
  if (x instanceof Float32Array) {
    const out = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) {
      const v = x[i]!;
      out[i] = Number.isNaN(v) ? NaN : Math.abs(v) < delta ? 0 : v;
    }
    return out;
  }
  if (Array.isArray(x)) {
    return x.map((el) => chopInner(el as ChopInput, delta));
  }
  if (isRuntimeMatrix(x)) {
    return mapRuntimeMatrix(x, (el) => chopInner(el as ChopInput, delta));
  }
  throw new TypeError('chop: expected a numeric value, array, typed array, or matrix');
}
