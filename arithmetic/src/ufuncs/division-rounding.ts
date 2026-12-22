/**
 * Elementwise division, remainder, and rounding ufuncs:
 * `fmod`, `rem`, `divmod`, `idivide`, `quotient`, `rint`, `around`, `trunc`,
 * `roundTo`, `floorTo`, `ceilTo`, `truncTo`, `integerPart`, `fractionalPart`,
 * `mixedFractionParts`.
 *
 * @packageDocumentation
 */

import {
  mathTyped,
  BigNumber,
  Complex,
  Fraction,
  Unit as CoreUnit,
  type UnitInstance as Unit,
} from '@danielsimonjr/mathts-core';
import { DimensionError } from '@danielsimonjr/mathts-core/internal';
import { f64Unary, unaryCollection } from '@danielsimonjr/mathts-matrix/internal';
import { type f64, type i64, type ScalarOp } from '../arith-dispatch/arithmetic-helpers.js';
import {
  broadcastBinaryPair,
  buildBinaryCollectionRows,
  deepMapArray,
  f64BinaryLeft,
  f64BinaryRight,
  mapMatrixLeaves,
  type UfuncMatrixLike,
} from './helpers.js';

const REAL_SCALARS = ['number', 'bigint', 'Fraction', 'BigNumber'] as const;
const TWO_POW_52 = 4503599627370496;

// =============================================================================
// fmod & rem (truncated remainder — sign of dividend)
// =============================================================================

function fmodNumber(a: f64, b: f64): f64 {
  return a % b;
}

function remNumber(a: f64, b: f64): f64 {
  const r = a % b;
  return Object.is(r, -0) ? 0 : r;
}

function fmodBigInt(a: i64, b: i64, name: string): i64 {
  if (b === 0n) throw new RangeError(`${name}: division by zero`);
  return a % b;
}

function fmodFraction(a: Fraction, b: Fraction, name: string): Fraction {
  if (b.isZero()) throw new RangeError(`${name}: division by zero`);
  const q = a.divide(b).trunc();
  return a.subtract(q.multiply(b));
}

function fmodBigNumber(a: BigNumber, b: BigNumber): BigNumber {
  if (a.isNaN() || b.isNaN() || b.isZero() || !a.isFinite()) return BigNumber.fromNumber(NaN);
  if (!b.isFinite()) return a;
  const q = a.div(b).trunc();
  return a.minus(q.mul(b));
}

function createTruncatedRem(name: 'fmod' | 'rem', numberKernel: (a: f64, b: f64) => f64) {
  const holder: { fn?: ScalarOp } = {};
  const fn = mathTyped(name, {
    'number, number': (a: f64, b: f64): f64 => numberKernel(a, b),
    'bigint, bigint': (a: i64, b: i64): i64 => fmodBigInt(a, b, name),
    'Fraction, Fraction': (a: Fraction, b: Fraction): Fraction => fmodFraction(a, b, name),
    'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber => fmodBigNumber(a, b),
    ...buildBinaryCollectionRows(holder, numberKernel, REAL_SCALARS),
  });
  holder.fn = fn as ScalarOp;
  return fn;
}

/**
 * Element-wise remainder of division toward zero (NumPy `fmod`).
 *
 * The result has the same sign as the dividend `x1`: `x1 - trunc(x1 / x2) * x2`.
 *
 * @param x1 - Dividend operand(s).
 * @param x2 - Divisor operand(s).
 * @returns Remainder(s) with sign of `x1`.
 */
export const fmod = createTruncatedRem('fmod', fmodNumber);

/**
 * Remainder after division toward zero (MATLAB `rem`).
 *
 * The result has the same sign as the dividend `a`: `a - trunc(a / b) * b`.
 *
 * @param a - Dividend operand(s).
 * @param b - Divisor operand(s).
 * @returns Remainder(s) with sign of `a`.
 */
export const rem = createTruncatedRem('rem', remNumber);

// =============================================================================
// divmod (NumPy floored quotient + remainder)
// =============================================================================

function divmodNumber(a: f64, b: f64): [f64, f64] {
  if (Number.isNaN(a) || Number.isNaN(b)) return [NaN, NaN];
  if (b === 0) return [a === 0 ? NaN : a / b, NaN];
  if (!Number.isFinite(a)) return [NaN, NaN];
  if (!Number.isFinite(b)) {
    if (a === 0) return [a / b, b < 0 ? -0 : 0];
    return a > 0 === b > 0 ? [0, a] : [-1, b];
  }
  let r = a % b;
  let q = Math.round((a - r) / b);
  if (r !== 0 && r < 0 !== b < 0) {
    r += b;
    q -= 1;
  }
  if (r === 0) r = b < 0 ? -0 : 0;
  return [q, r];
}

function divmodBigInt(a: i64, b: i64): [i64, i64] {
  if (b === 0n) throw new RangeError('divmod: division by zero');
  let q = a / b;
  let r = a % b;
  if (r !== 0n && r < 0n !== b < 0n) {
    q -= 1n;
    r += b;
  }
  return [q, r];
}

function divmodFraction(a: Fraction, b: Fraction): [Fraction, Fraction] {
  if (b.isZero()) throw new RangeError('divmod: division by zero');
  const q = a.divide(b).floor();
  return [q, a.subtract(q.multiply(b))];
}

function divmodBigNumber(a: BigNumber, b: BigNumber): [BigNumber, BigNumber] {
  if (a.isNaN() || b.isNaN() || b.isZero() || !a.isFinite()) {
    const q = b.isZero() && !a.isNaN() && !a.isZero() ? a.div(b) : BigNumber.fromNumber(NaN);
    return [q, BigNumber.fromNumber(NaN)];
  }
  const q = a.div(b).floor();
  return [q, a.minus(q.mul(b))];
}

function divmodScalarDispatch(a: unknown, b: unknown): [unknown, unknown] {
  return divmod(a as f64, b as f64) as [unknown, unknown];
}

function divmodFloat64(a: Float64Array, b: Float64Array): [Float64Array, Float64Array] {
  if (a.length !== b.length) {
    throw new RangeError(`Dimension mismatch (${a.length} != ${b.length}) in divmod`);
  }
  const qs = new Float64Array(a.length);
  const rs = new Float64Array(a.length);
  for (let i = 0; i < a.length; i++) {
    const [q, r] = divmodNumber(a[i], b[i]);
    qs[i] = q;
    rs[i] = r;
  }
  return [qs, rs];
}

/**
 * Return element-wise floored quotient and remainder simultaneously (NumPy `divmod`).
 *
 * Satisfies `a = q * b + r` where `r` has the sign of `b`.
 *
 * @param x1 - Dividend operand(s).
 * @param x2 - Divisor operand(s).
 * @returns Tuple `[quotient, remainder]` matching the broadcast shape.
 */
export const divmod = mathTyped('divmod', {
  'number, number': (a: f64, b: f64): [f64, f64] => divmodNumber(a, b),
  'bigint, bigint': (a: i64, b: i64): [i64, i64] => divmodBigInt(a, b),
  'Fraction, Fraction': (a: Fraction, b: Fraction): [Fraction, Fraction] => divmodFraction(a, b),
  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): [BigNumber, BigNumber] =>
    divmodBigNumber(a, b),
  'Float64Array, Float64Array': (a: Float64Array, b: Float64Array): [Float64Array, Float64Array] =>
    divmodFloat64(a, b),
  'Float64Array, number': (a: Float64Array, b: f64): [Float64Array, Float64Array] => {
    const qs = new Float64Array(a.length);
    const rs = new Float64Array(a.length);
    for (let i = 0; i < a.length; i++) {
      const [q, r] = divmodNumber(a[i], b);
      qs[i] = q;
      rs[i] = r;
    }
    return [qs, rs];
  },
  'number, Float64Array': (a: f64, b: Float64Array): [Float64Array, Float64Array] => {
    const qs = new Float64Array(b.length);
    const rs = new Float64Array(b.length);
    for (let i = 0; i < b.length; i++) {
      const [q, r] = divmodNumber(a, b[i]);
      qs[i] = q;
      rs[i] = r;
    }
    return [qs, rs];
  },
  'Array | Matrix, Array | Matrix': (a: unknown, b: unknown): [unknown, unknown] =>
    broadcastBinaryPair(a, b, divmodScalarDispatch),
  'Array | Matrix, number | bigint | Fraction | BigNumber': (
    a: unknown,
    b: unknown
  ): [unknown, unknown] => broadcastBinaryPair(a, b, divmodScalarDispatch),
  'number | bigint | Fraction | BigNumber, Array | Matrix': (
    a: unknown,
    b: unknown
  ): [unknown, unknown] => broadcastBinaryPair(a, b, divmodScalarDispatch),
});

// =============================================================================
// idivide (MATLAB integer division with rounding mode)
// =============================================================================

/** Rounding mode accepted by {@link idivide} (MATLAB `idivide`). */
export type IDivideRoundingMode = 'fix' | 'floor' | 'ceil' | 'round';

function parseIDivideMode(opt: string): IDivideRoundingMode {
  if (opt === 'fix' || opt === 'floor' || opt === 'ceil' || opt === 'round') return opt;
  throw new RangeError(
    `idivide: invalid rounding option "${opt}" (expected 'fix', 'floor', 'ceil', or 'round')`
  );
}

function roundHalfAwayNumber(x: f64): f64 {
  if (!Number.isFinite(x) || x === 0) return x;
  return x > 0 ? Math.floor(x + 0.5) : -Math.floor(-x + 0.5);
}

function idivideNumber(a: f64, b: f64, mode: IDivideRoundingMode): f64 {
  const q = a / b;
  if (mode === 'fix') return Math.trunc(q);
  if (mode === 'floor') return Math.floor(q);
  if (mode === 'ceil') return Math.ceil(q);
  return roundHalfAwayNumber(q);
}

function idivideBigInt(a: i64, b: i64, mode: IDivideRoundingMode): i64 {
  if (b === 0n) throw new RangeError('idivide: division by zero');
  const q = a / b;
  const r = a % b;
  if (r === 0n) return q;
  const positive = a > 0n === b > 0n;
  if (mode === 'fix') return q;
  if (mode === 'floor') return positive ? q : q - 1n;
  if (mode === 'ceil') return positive ? q + 1n : q;
  // Half away from zero: compare 2*|r| >= |b|
  const absR2 = (r < 0n ? -r : r) * 2n;
  const absB = b < 0n ? -b : b;
  if (absR2 >= absB) return positive ? q + 1n : q - 1n;
  return q;
}

function idivideFraction(a: Fraction, b: Fraction, mode: IDivideRoundingMode): Fraction {
  if (b.isZero()) throw new RangeError('idivide: division by zero');
  const q = a.divide(b);
  if (mode === 'fix') return q.trunc();
  if (mode === 'floor') return q.floor();
  if (mode === 'ceil') return q.ceil();
  // MATLAB round: half away from zero
  const absQ = q.abs();
  const roundedAbs = absQ.add(new Fraction(1, 2)).floor();
  return q.isNegative() ? roundedAbs.neg() : roundedAbs;
}

function idivideBigNumber(a: BigNumber, b: BigNumber, mode: IDivideRoundingMode): BigNumber {
  const q = a.div(b);
  if (!q.isFinite()) return q;
  if (mode === 'fix') return q.trunc();
  if (mode === 'floor') return q.floor();
  if (mode === 'ceil') return q.ceil();
  return q.round(0, 'halfUp');
}

function broadcastIDivide(a: unknown, b: unknown, mode: IDivideRoundingMode): unknown {
  const [first] = broadcastBinaryPair(a, b, (x, y) => [idivide(x as f64, y as f64, mode), 0]);
  return first;
}

/**
 * Integer division with explicit rounding option (MATLAB `idivide`).
 *
 * Supported options:
 * - `'fix'` (default): round toward zero
 * - `'floor'`: round toward `-Infinity`
 * - `'ceil'`: round toward `+Infinity`
 * - `'round'`: round to nearest integer, ties away from zero
 *
 * @param a - Dividend operand(s).
 * @param b - Divisor operand(s).
 * @param opt - Rounding mode (`'fix'`, `'floor'`, `'ceil'`, or `'round'`).
 * @returns Rounded quotient(s).
 * @throws RangeError on invalid rounding option or bigint/Fraction division by zero.
 */
export const idivide = mathTyped('idivide', {
  'number, number': (a: f64, b: f64): f64 => idivideNumber(a, b, 'fix'),
  'number, number, string': (a: f64, b: f64, opt: string): f64 =>
    idivideNumber(a, b, parseIDivideMode(opt)),
  'bigint, bigint': (a: i64, b: i64): i64 => idivideBigInt(a, b, 'fix'),
  'bigint, bigint, string': (a: i64, b: i64, opt: string): i64 =>
    idivideBigInt(a, b, parseIDivideMode(opt)),
  'Fraction, Fraction': (a: Fraction, b: Fraction): Fraction => idivideFraction(a, b, 'fix'),
  'Fraction, Fraction, string': (a: Fraction, b: Fraction, opt: string): Fraction =>
    idivideFraction(a, b, parseIDivideMode(opt)),
  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber => idivideBigNumber(a, b, 'fix'),
  'BigNumber, BigNumber, string': (a: BigNumber, b: BigNumber, opt: string): BigNumber =>
    idivideBigNumber(a, b, parseIDivideMode(opt)),
  'Float64Array, Float64Array': (a: Float64Array, b: Float64Array): Float64Array =>
    f64BinaryMode(a, b, 'fix'),
  'Float64Array, Float64Array, string': (
    a: Float64Array,
    b: Float64Array,
    opt: string
  ): Float64Array => f64BinaryMode(a, b, parseIDivideMode(opt)),
  'Float64Array, number': (a: Float64Array, b: f64): Float64Array =>
    f64BinaryRight(a, b, (x, y) => idivideNumber(x, y, 'fix')),
  'Float64Array, number, string': (a: Float64Array, b: f64, opt: string): Float64Array => {
    const m = parseIDivideMode(opt);
    return f64BinaryRight(a, b, (x, y) => idivideNumber(x, y, m));
  },
  'number, Float64Array': (a: f64, b: Float64Array): Float64Array =>
    f64BinaryLeft(a, b, (x, y) => idivideNumber(x, y, 'fix')),
  'number, Float64Array, string': (a: f64, b: Float64Array, opt: string): Float64Array => {
    const m = parseIDivideMode(opt);
    return f64BinaryLeft(a, b, (x, y) => idivideNumber(x, y, m));
  },
  'Array | Matrix, Array | Matrix': (a: unknown, b: unknown): unknown =>
    broadcastIDivide(a, b, 'fix'),
  'Array | Matrix, Array | Matrix, string': (a: unknown, b: unknown, opt: string): unknown =>
    broadcastIDivide(a, b, parseIDivideMode(opt)),
  'Array | Matrix, number | bigint | Fraction | BigNumber': (a: unknown, b: unknown): unknown =>
    broadcastIDivide(a, b, 'fix'),
  'Array | Matrix, number | bigint | Fraction | BigNumber, string': (
    a: unknown,
    b: unknown,
    opt: string
  ): unknown => broadcastIDivide(a, b, parseIDivideMode(opt)),
  'number | bigint | Fraction | BigNumber, Array | Matrix': (a: unknown, b: unknown): unknown =>
    broadcastIDivide(a, b, 'fix'),
  'number | bigint | Fraction | BigNumber, Array | Matrix, string': (
    a: unknown,
    b: unknown,
    opt: string
  ): unknown => broadcastIDivide(a, b, parseIDivideMode(opt)),
});

function f64BinaryMode(a: Float64Array, b: Float64Array, mode: IDivideRoundingMode): Float64Array {
  if (a.length !== b.length) {
    throw new RangeError(`Dimension mismatch (${a.length} != ${b.length}) in idivide`);
  }
  const out = new Float64Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = idivideNumber(a[i], b[i], mode);
  return out;
}

// =============================================================================
// quotient (Mathematica Quotient[m, n, d = 0] = floor((m - d) / n))
// =============================================================================

function quotientNumber(m: f64, n: f64, d: f64 = 0): f64 {
  return Math.floor((m - d) / n);
}

function quotientBigInt(m: i64, n: i64, d: i64 = 0n): i64 {
  if (n === 0n) throw new RangeError('quotient: division by zero');
  const diff = m - d;
  const q = diff / n;
  return diff % n !== 0n && diff < 0n !== n < 0n ? q - 1n : q;
}

const quotientHolder: { fn?: ScalarOp } = {};

/**
 * Integer quotient `floor((m - d) / n)` with optional offset `d` (Mathematica `Quotient`).
 *
 * @param m - Dividend operand(s).
 * @param n - Divisor operand(s).
 * @param d - Optional offset (default `0`).
 * @returns Floored integer quotient(s).
 */
export const quotient = mathTyped('quotient', {
  'number, number': (m: f64, n: f64): f64 => quotientNumber(m, n, 0),
  'number, number, number': (m: f64, n: f64, d: f64): f64 => quotientNumber(m, n, d),
  'bigint, bigint': (m: i64, n: i64): i64 => quotientBigInt(m, n, 0n),
  'bigint, bigint, bigint': (m: i64, n: i64, d: i64): i64 => quotientBigInt(m, n, d),
  'Fraction, Fraction': (m: Fraction, n: Fraction): Fraction => m.divide(n).floor(),
  'Fraction, Fraction, Fraction': (m: Fraction, n: Fraction, d: Fraction): Fraction =>
    m.subtract(d).divide(n).floor(),
  'BigNumber, BigNumber': (m: BigNumber, n: BigNumber): BigNumber => m.div(n).floor(),
  'BigNumber, BigNumber, BigNumber': (m: BigNumber, n: BigNumber, d: BigNumber): BigNumber =>
    m.minus(d).div(n).floor(),
  ...buildBinaryCollectionRows(quotientHolder, (m, n) => quotientNumber(m, n, 0), REAL_SCALARS),
});
quotientHolder.fn = quotient as ScalarOp;

// =============================================================================
// rint & around (IEEE-754 half-to-even / banker's rounding — NumPy rint / around)
// =============================================================================

/**
 * Scalar IEEE-754 round-to-nearest-even (ties to even), preserving `-0`.
 */
function rintNumber(x: f64): f64 {
  if (!Number.isFinite(x) || x === 0 || Math.abs(x) >= TWO_POW_52) return x;
  const f = Math.floor(x);
  const diff = x - f;
  if (diff > 0.5) {
    const up = f + 1;
    return up === 0 && x < 0 ? -0 : up;
  }
  if (diff < 0.5) return f === 0 && x < 0 ? -0 : f;
  const even = f % 2 === 0 ? f : f + 1;
  return even === 0 && x < 0 ? -0 : even;
}

function rintFraction(x: Fraction): Fraction {
  const f = x.floor();
  const remFrac = x.subtract(f);
  const half = new Fraction(1, 2);
  const cmp = remFrac.compare(half);
  if (cmp < 0) return f;
  if (cmp > 0) return f.add(new Fraction(1));
  // Tie: pick even integer (f.numerator is the signed integer value when f is integer)
  return f.numerator % 2n === 0n ? f : f.add(new Fraction(1));
}

/**
 * Round elements to the nearest integer using round-half-to-even (NumPy `rint`).
 *
 * Preserves `-0` for values in `[-0.5, -0]` (matching IEEE-754 and NumPy `np.rint`).
 *
 * @param x - Number, bigint, BigNumber, Fraction, Complex, Float64Array, Array, or Matrix.
 * @returns Rounded value(s).
 *
 * @example
 * rint([0.5, 1.5, 2.5, 3.5]) // [0, 2, 2, 4]
 */
export const rint = mathTyped('rint', {
  number: (x: f64): f64 => rintNumber(x),
  bigint: (x: i64): i64 => x,
  BigNumber: (x: BigNumber): BigNumber => x.round(0, 'halfEven'),
  Fraction: (x: Fraction): Fraction => rintFraction(x),
  Complex: (z: Complex): Complex => new Complex(rintNumber(z.re), rintNumber(z.im)),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, rintNumber),
  'Array | Matrix': unaryCollection({ real: rintNumber }),
});

function aroundNumber(x: f64, decimals: f64): f64 {
  if (Number.isNaN(x) || Number.isNaN(decimals)) return NaN;
  if (!Number.isInteger(decimals)) {
    throw new TypeError(`around: decimals must be an integer (got ${decimals})`);
  }
  if (!Number.isFinite(x) || x === 0) return x;
  if (decimals === 0) return rintNumber(x);
  if (decimals > 0) {
    if (decimals > 308) return x;
    const scale = 10 ** decimals;
    if (!Number.isFinite(scale) || Math.abs(x) >= TWO_POW_52 / scale) return x;
    const res = rintNumber(x * scale) / scale;
    return res === 0 && x < 0 ? -0 : res;
  }
  if (decimals < -308) return x < 0 ? -0 : 0;
  const scale = 10 ** -decimals;
  if (!Number.isFinite(scale)) return x < 0 ? -0 : 0;
  const res = rintNumber(x / scale) * scale;
  return res === 0 && x < 0 ? -0 : res;
}

function aroundFraction(x: Fraction, decimals: f64): Fraction {
  if (!Number.isInteger(decimals)) {
    throw new TypeError(`around: decimals must be an integer (got ${decimals})`);
  }
  if (decimals === 0) return rintFraction(x);
  if (decimals > 0) {
    const scale = new Fraction(10n ** BigInt(decimals), 1n);
    return rintFraction(x.multiply(scale)).divide(scale);
  }
  const scale = new Fraction(10n ** BigInt(-decimals), 1n);
  return rintFraction(x.divide(scale)).multiply(scale);
}

function aroundBigNumber(x: BigNumber, decimals: f64): BigNumber {
  if (Number.isNaN(decimals)) return BigNumber.fromNumber(NaN);
  if (!Number.isInteger(decimals)) {
    throw new TypeError(`around: decimals must be an integer (got ${decimals})`);
  }
  if (decimals >= 0) return x.round(decimals, 'halfEven');
  const scale = new BigNumber(10).pow(-decimals);
  return x.div(scale).round(0, 'halfEven').mul(scale);
}

/**
 * Evenly round to the given number of decimals using round-half-to-even (NumPy `around`).
 *
 * Negative `decimals` rounds to tens, hundreds, etc. (`around(125, -1) === 120`).
 *
 * @param x - Value or collection to round.
 * @param decimals - Integer number of decimal places (default `0`).
 * @returns Rounded value(s).
 * @throws TypeError when `decimals` is not an integer.
 */
export const around = mathTyped('around', {
  number: (x: f64): f64 => rintNumber(x),
  'number, number': (x: f64, decimals: f64): f64 => aroundNumber(x, decimals),
  bigint: (x: i64): i64 => x,
  'bigint, number': (x: i64, decimals: f64): i64 => {
    if (!Number.isInteger(decimals)) {
      throw new TypeError(`around: decimals must be an integer (got ${decimals})`);
    }
    if (decimals >= 0) return x;
    const scale = 10n ** BigInt(-decimals);
    const f = new Fraction(x, scale);
    return rintFraction(f).numerator * scale;
  },
  BigNumber: (x: BigNumber): BigNumber => x.round(0, 'halfEven'),
  'BigNumber, number': (x: BigNumber, decimals: f64): BigNumber => aroundBigNumber(x, decimals),
  Fraction: (x: Fraction): Fraction => rintFraction(x),
  'Fraction, number': (x: Fraction, decimals: f64): Fraction => aroundFraction(x, decimals),
  Complex: (z: Complex): Complex => new Complex(rintNumber(z.re), rintNumber(z.im)),
  'Complex, number': (z: Complex, decimals: f64): Complex =>
    new Complex(aroundNumber(z.re, decimals), aroundNumber(z.im, decimals)),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, rintNumber),
  'Float64Array, number': (a: Float64Array, decimals: f64): Float64Array =>
    f64Unary(a, (v) => aroundNumber(v, decimals)),
  'Array | Matrix': unaryCollection({ real: rintNumber }),
  'Array, number': (a: unknown[], decimals: f64): unknown[] =>
    deepMapArray(a, (item) => around(item as f64, decimals)),
  'DenseMatrix | SparseMatrix, number': (m: UfuncMatrixLike, decimals: f64): unknown =>
    mapMatrixLeaves(m, (item) => around(item as f64, decimals)),
});

// =============================================================================
// trunc (elementwise truncation toward zero)
// =============================================================================

/**
 * Truncate values toward zero, element-wise (NumPy / Mathcad `trunc`).
 *
 * @param x - Number, bigint, BigNumber, Fraction, Complex, Float64Array, Array, or Matrix.
 * @returns Truncated value(s).
 */
export const trunc = mathTyped('trunc', {
  number: (x: f64): f64 => Math.trunc(x),
  bigint: (x: i64): i64 => x,
  BigNumber: (x: BigNumber): BigNumber => x.trunc(),
  Fraction: (x: Fraction): Fraction => x.trunc(),
  Complex: (z: Complex): Complex => new Complex(Math.trunc(z.re), Math.trunc(z.im)),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, Math.trunc),
  'Array | Matrix': unaryCollection({ real: Math.trunc }),
});

// =============================================================================
// Step rounding: roundTo, floorTo, ceilTo, truncTo (Mathcad Round/Floor/Ceil/Trunc)
// =============================================================================

type StepKind = 'round' | 'floor' | 'ceil' | 'trunc';

function stepNumber(x: f64, step: f64, kind: StepKind): f64 {
  if (Number.isNaN(x) || Number.isNaN(step)) return NaN;
  const s = Math.abs(step);
  if (s === 0) return NaN;
  if (!Number.isFinite(x)) return x;
  if (!Number.isFinite(s)) {
    if (kind === 'floor') return x < 0 ? -Infinity : 0;
    if (kind === 'ceil') return x > 0 ? Infinity : 0;
    return 0;
  }
  const q = x / s;
  let k: f64;
  if (kind === 'floor') k = Math.floor(q);
  else if (kind === 'ceil') k = Math.ceil(q);
  else if (kind === 'trunc') k = Math.trunc(q);
  else k = roundHalfAwayNumber(q);
  const res = k * s;
  return res === 0 && x < 0 ? -0 : res;
}

function stepBigNumber(x: BigNumber, step: BigNumber, kind: StepKind): BigNumber {
  if (x.isNaN() || step.isNaN() || step.isZero()) return BigNumber.fromNumber(NaN);
  const s = step.abs();
  const q = x.div(s);
  const k =
    kind === 'floor'
      ? q.floor()
      : kind === 'ceil'
        ? q.ceil()
        : kind === 'trunc'
          ? q.trunc()
          : q.round(0, 'halfUp');
  return k.mul(s);
}

function stepFraction(x: Fraction, step: Fraction, kind: StepKind): Fraction {
  if (step.isZero()) throw new RangeError(`${kind}To: step cannot be zero`);
  const s = step.abs();
  const q = x.divide(s);
  let k: Fraction;
  if (kind === 'floor') k = q.floor();
  else if (kind === 'ceil') k = q.ceil();
  else if (kind === 'trunc') k = q.trunc();
  else {
    const absQ = q.abs();
    const rounded = absQ.add(new Fraction(1, 2)).floor();
    k = q.isNegative() ? rounded.neg() : rounded;
  }
  return k.multiply(s);
}

function unitValuelessCopy(u: Unit): Unit {
  const copy = u.clone();
  copy.value = null;
  copy.clearExactSI();
  return copy;
}

function stepUnitSingle(u: Unit, step: f64, kind: StepKind): Unit {
  if (u.value === null || u.value === undefined) {
    throw new TypeError(`${kind}To: cannot round a valueless unit (${u.toString()})`);
  }
  const base = unitValuelessCopy(u);
  const num = Number(u.toNumeric(base));
  const rounded = stepNumber(num, step, kind);
  return new CoreUnit(rounded, base);
}

function stepUnitWithUnit(u: Unit, stepUnit: Unit, kind: StepKind): Unit {
  if (u.value === null || u.value === undefined) {
    throw new TypeError(`${kind}To: cannot round a valueless unit (${u.toString()})`);
  }
  if (!u.equalBase(stepUnit)) {
    throw new DimensionError(
      `${kind}To: incompatible units (${u.formatUnits()} vs ${stepUnit.formatUnits()})`
    );
  }
  const base = unitValuelessCopy(stepUnit);
  const stepVal =
    stepUnit.value === null || stepUnit.value === undefined ? 1 : Number(stepUnit.toNumeric(base));
  const num = Number(u.toNumeric(base));
  const rounded = stepNumber(num, stepVal, kind);
  return new CoreUnit(rounded, base);
}

function createStepRounder(kind: StepKind) {
  const name = `${kind}To`;
  const holder: { fn?: ScalarOp } = {};
  const fn = mathTyped(name, {
    number: (x: f64): f64 => stepNumber(x, 1, kind),
    'number, number': (x: f64, step: f64): f64 => stepNumber(x, step, kind),
    BigNumber: (x: BigNumber): BigNumber => stepBigNumber(x, new BigNumber(1), kind),
    'BigNumber, BigNumber': (x: BigNumber, step: BigNumber): BigNumber =>
      stepBigNumber(x, step, kind),
    Fraction: (x: Fraction): Fraction => stepFraction(x, new Fraction(1), kind),
    'Fraction, Fraction': (x: Fraction, step: Fraction): Fraction => stepFraction(x, step, kind),
    Unit: (u: Unit): Unit => stepUnitSingle(u, 1, kind),
    'Unit, number': (u: Unit, step: f64): Unit => stepUnitSingle(u, step, kind),
    'Unit, Unit': (u: Unit, step: Unit): Unit => stepUnitWithUnit(u, step, kind),
    Float64Array: (a: Float64Array): Float64Array => f64Unary(a, (v) => stepNumber(v, 1, kind)),
    'Array | Matrix': unaryCollection({ real: (v) => stepNumber(v, 1, kind) }),
    ...buildBinaryCollectionRows(holder, (x, y) => stepNumber(x, y, kind), [
      'number',
      'BigNumber',
      'Fraction',
      'Unit',
    ]),
  });
  holder.fn = fn as ScalarOp;
  return fn;
}

/**
 * Round `x` to the nearest multiple of `step` (Mathcad `Round(x, y)`), half away from zero.
 *
 * Accepts a 1-argument `Unit` (`roundTo(unit('5.7 m'))` -> `6 m`) as well as a step `Unit`
 * (`roundTo(unit('5.7 m'), unit('0.5 m'))` -> `5.5 m`).
 *
 * @param x - Value, Unit, or collection.
 * @param step - Optional rounding step (default `1`).
 * @returns Value(s) rounded to nearest multiple of `step`.
 */
export const roundTo = createStepRounder('round');

/**
 * Round `x` down to the largest multiple of `step` `<= x` (Mathcad `Floor(x, y)`).
 *
 * Accepts a 1-argument `Unit` (`floorTo(unit('5.7 m'))` -> `5 m`) as well as a step `Unit`.
 *
 * @param x - Value, Unit, or collection.
 * @param step - Optional rounding step (default `1`).
 * @returns Value(s) floored to a multiple of `step`.
 */
export const floorTo = createStepRounder('floor');

/**
 * Round `x` up to the smallest multiple of `step` `>= x` (Mathcad `Ceil(x, y)`).
 *
 * Accepts a 1-argument `Unit` (`ceilTo(unit('5.7 m'))` -> `6 m`) as well as a step `Unit`.
 *
 * @param x - Value, Unit, or collection.
 * @param step - Optional rounding step (default `1`).
 * @returns Value(s) ceiled to a multiple of `step`.
 */
export const ceilTo = createStepRounder('ceil');

/**
 * Truncate `x` toward zero to a multiple of `step` (Mathcad `Trunc(x, y)`).
 *
 * Accepts a 1-argument `Unit` (`truncTo(unit('-5.7 m'))` -> `-5 m`) as well as a step `Unit`.
 *
 * @param x - Value, Unit, or collection.
 * @param step - Optional rounding step (default `1`).
 * @returns Value(s) truncated toward zero to a multiple of `step`.
 */
export const truncTo = createStepRounder('trunc');

// =============================================================================
// integerPart, fractionalPart, mixedFractionParts (Mathematica)
// =============================================================================

function fractionalPartNumber(x: f64): f64 {
  if (Number.isNaN(x)) return NaN;
  if (!Number.isFinite(x)) return 0;
  return x - Math.trunc(x);
}

/**
 * Integer part of `x` (truncation toward zero; Mathematica `IntegerPart`).
 *
 * For `Complex` values, applies to real and imaginary parts independently.
 *
 * @param x - Number, bigint, BigNumber, Fraction, Complex, Float64Array, Array, or Matrix.
 * @returns Integer part(s).
 */
export const integerPart = mathTyped('integerPart', {
  number: (x: f64): f64 => Math.trunc(x),
  bigint: (x: i64): i64 => x,
  BigNumber: (x: BigNumber): BigNumber => x.trunc(),
  Fraction: (x: Fraction): Fraction => x.trunc(),
  Complex: (z: Complex): Complex => new Complex(Math.trunc(z.re), Math.trunc(z.im)),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, Math.trunc),
  'Array | Matrix': unaryCollection({ real: Math.trunc }),
});

/**
 * Fractional part of `x`: `x - integerPart(x)` (Mathematica `FractionalPart`).
 *
 * Preserves the sign of `x` (`fractionalPart(-2.4) === -0.4`). For `Complex`, applies to both parts.
 *
 * @param x - Number, bigint, BigNumber, Fraction, Complex, Float64Array, Array, or Matrix.
 * @returns Fractional part(s).
 */
export const fractionalPart = mathTyped('fractionalPart', {
  number: (x: f64): f64 => fractionalPartNumber(x),
  bigint: (_x: i64): i64 => 0n,
  BigNumber: (x: BigNumber): BigNumber => x.minus(x.trunc()),
  Fraction: (x: Fraction): Fraction => x.subtract(x.trunc()),
  Complex: (z: Complex): Complex =>
    new Complex(fractionalPartNumber(z.re), fractionalPartNumber(z.im)),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, fractionalPartNumber),
  'Array | Matrix': unaryCollection({ real: fractionalPartNumber }),
});

/**
 * Split `x` into `[integerPart(x), fractionalPart(x)]` (Mathematica `MixedFractionParts`).
 *
 * Note the order `[integerPart, fractionalPart]` (Mathematica convention, opposite to NumPy `modf`).
 *
 * @param x - Number, bigint, BigNumber, Fraction, Complex, Array, or Matrix.
 * @returns Pair `[integerPart, fractionalPart]`, mapped element-wise for collections.
 */
export const mixedFractionParts = mathTyped('mixedFractionParts', {
  number: (x: f64): [f64, f64] => [Math.trunc(x), fractionalPartNumber(x)],
  bigint: (x: i64): [i64, i64] => [x, 0n],
  BigNumber: (x: BigNumber): [BigNumber, BigNumber] => {
    const ip = x.trunc();
    return [ip, x.minus(ip)];
  },
  Fraction: (x: Fraction): [Fraction, Fraction] => {
    const ip = x.trunc();
    return [ip, x.subtract(ip)];
  },
  Complex: (z: Complex): [Complex, Complex] => {
    const ip = new Complex(Math.trunc(z.re), Math.trunc(z.im));
    return [ip, new Complex(fractionalPartNumber(z.re), fractionalPartNumber(z.im))];
  },
  Array: (a: unknown[]): unknown[] => deepMapArray(a, (item) => mixedFractionParts(item as f64)),
  'DenseMatrix | SparseMatrix': (m: UfuncMatrixLike): unknown =>
    mapMatrixLeaves(m, (item) => mixedFractionParts(item as f64)),
});
