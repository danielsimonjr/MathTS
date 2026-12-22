/**
 * IEEE 754 floating-point bit-level ufuncs:
 * `copysign`, `signbit`, `ldexp`, `frexp`, `modf`, `nextafter`, `spacing`.
 *
 * Uses a single shared `Float64Array` / `BigUint64Array` buffer pair for zero-allocation
 * IEEE-754 bit manipulation with zero external dependencies.
 *
 * @packageDocumentation
 */

import { mathTyped, BigNumber, Fraction } from '@danielsimonjr/mathts-core';
import { copysign as coreCopysign } from '@danielsimonjr/mathts-core/internal';
import { f64Unary, unaryCollection } from '@danielsimonjr/mathts-matrix/internal';
import { type f64, type i64, type ScalarOp } from '../arith-dispatch/arithmetic-helpers.js';
import {
  buildBinaryCollectionRows,
  deepMapArray,
  deepMapUnaryPair,
  mapMatrixLeaves,
  wrapMatrixResult,
  type UfuncMatrixLike,
} from './helpers.js';

// Shared 8-byte scratch view for IEEE-754 binary64 bit inspection.
const F64_VIEW = new Float64Array(1);
const U64_VIEW = new BigUint64Array(F64_VIEW.buffer);

const SIGN_MASK = 0x8000000000000000n;
const EXP_MASK = 0x7ff0000000000000n;
const FRAC_MASK = 0x000fffffffffffffn;
const TWO_POW_54 = 18014398509481984; // 2^54

/** Read the raw IEEE-754 binary64 bit pattern of `x`. */
function floatToBits(x: f64): bigint {
  F64_VIEW[0] = x;
  return U64_VIEW[0];
}

/** Reinterpret a 64-bit unsigned pattern as an IEEE-754 binary64 number. */
function bitsToFloat(bits: bigint): f64 {
  U64_VIEW[0] = bits;
  return F64_VIEW[0];
}

// =============================================================================
// signbit
// =============================================================================

/**
 * Scalar IEEE-754 sign bit check (`true` when the sign bit is 1, including `-0` and `-Infinity`).
 */
function signbitScalar(x: f64): boolean {
  return (floatToBits(x) & SIGN_MASK) !== 0n;
}

/**
 * Return `true` where the IEEE-754 sign bit is set (negative numbers, `-0`, `-Infinity`).
 *
 * @param x - Number, bigint, BigNumber, Fraction, Float64Array, Array, or Matrix.
 * @returns Boolean or boolean collection of the same shape.
 *
 * @example
 * signbit(-0)   // true
 * signbit(0)    // false
 * signbit(-3.5) // true
 */
export const signbit = mathTyped('signbit', {
  number: (x: f64): boolean => signbitScalar(x),
  bigint: (x: i64): boolean => x < 0n,
  BigNumber: (x: BigNumber): boolean => x.isNegative(),
  Fraction: (x: Fraction): boolean => x.isNegative(),
  Float64Array: (a: Float64Array): boolean[] => {
    const out = new Array<boolean>(a.length);
    for (let i = 0; i < a.length; i++) out[i] = signbitScalar(a[i]);
    return out;
  },
  Array: (a: unknown[]): unknown[] => deepMapArray(a, (item) => signbit(item as f64)),
  'DenseMatrix | SparseMatrix': (m: UfuncMatrixLike): unknown =>
    mapMatrixLeaves(m, (item) => signbit(item as f64)),
});

// =============================================================================
// copysign
// =============================================================================

/**
 * Scalar IEEE-754 `copysign(x, y)`: magnitude of `x` with the sign bit of `y`.
 * Delegates to core's `copysign` for non-NaN inputs and reads the raw sign bit for NaN.
 */
function copysignScalar(x: f64, y: f64): f64 {
  if (!Number.isNaN(x) && !Number.isNaN(y)) return coreCopysign(x, y);
  const xb = floatToBits(x) & ~SIGN_MASK;
  const yb = floatToBits(y) & SIGN_MASK;
  return bitsToFloat(xb | yb);
}

const copysignHolder: { fn?: ScalarOp } = {};
const REAL_SCALARS = ['number', 'bigint', 'Fraction', 'BigNumber'] as const;

/**
 * Change the sign of `x1` to that of `x2`, element-wise (NumPy `copysign`).
 *
 * Preserves signed zero and follows IEEE-754 sign-bit semantics even for `NaN`.
 *
 * @param x1 - Magnitude operand(s).
 * @param x2 - Sign operand(s).
 * @returns Value(s) with magnitude of `x1` and sign of `x2`.
 *
 * @example
 * copysign(1, -0)  // -1
 * copysign(-3, 2)  // 3
 */
export const copysign = mathTyped('copysign', {
  'number, number': (x: f64, y: f64): f64 => copysignScalar(x, y),
  'bigint, bigint': (x: i64, y: i64): i64 => {
    const mag = x < 0n ? -x : x;
    return y < 0n ? -mag : mag;
  },
  'BigNumber, BigNumber': (x: BigNumber, y: BigNumber): BigNumber => {
    const mag = x.abs();
    return y.isNegative() ? mag.neg() : mag;
  },
  'Fraction, Fraction': (x: Fraction, y: Fraction): Fraction => {
    const mag = x.abs();
    return y.isNegative() ? mag.neg() : mag;
  },
  ...buildBinaryCollectionRows(copysignHolder, copysignScalar, REAL_SCALARS),
});
copysignHolder.fn = copysign as ScalarOp;

// =============================================================================
// ldexp
// =============================================================================

/**
 * Exact IEEE-754 `x * 2^e` across the full normal and subnormal range (including `5e-324 * 2^2097`).
 */
function ldexpScalar(x: f64, e: f64): f64 {
  if (Number.isNaN(x) || Number.isNaN(e)) return NaN;
  if (!Number.isInteger(e)) {
    throw new RangeError(`ldexp: exponent must be an integer (got ${e})`);
  }
  if (x === 0 || !Number.isFinite(x) || e === 0) return x;
  // Clamp extreme exponents so scaling completes in at most 3 multiplications without overflow.
  if (e > 2100) return x > 0 ? Infinity : -Infinity;
  if (e < -2100) return x > 0 ? 0 : -0;
  let val = x;
  let rem = e;
  while (rem > 1023) {
    val *= 2 ** 1023;
    rem -= 1023;
  }
  while (rem < -1022) {
    val *= 2 ** -1022;
    rem += 1022;
  }
  return val * 2 ** rem;
}

const ldexpHolder: { fn?: ScalarOp } = {};

/**
 * Return `x * 2^i`, element-wise (NumPy `ldexp`, inverse of `frexp`).
 *
 * Scales in steps so extreme exponents spanning subnormal-to-max double range do not
 * prematurely overflow or underflow intermediate powers of two.
 *
 * @param x - Mantissa / significand value(s).
 * @param i - Integer power-of-two exponent(s).
 * @returns `x * 2^i`.
 * @throws RangeError when a finite exponent is not an integer.
 *
 * @example
 * ldexp(0.5, 4) // 8
 */
export const ldexp = mathTyped('ldexp', {
  'number, number': (x: f64, e: f64): f64 => ldexpScalar(x, e),
  'number, bigint': (x: f64, e: i64): f64 => ldexpScalar(x, Number(e)),
  ...buildBinaryCollectionRows(ldexpHolder, ldexpScalar, ['number', 'bigint']),
});
ldexpHolder.fn = ldexp as ScalarOp;

// =============================================================================
// frexp
// =============================================================================

/**
 * Decompose a binary64 float into `[mantissa, exponent]` with `x = mantissa * 2^exponent`
 * and `0.5 <= |mantissa| < 1` for nonzero finite `x`.
 */
function frexpScalar(x: f64): [f64, number] {
  if (x === 0 || !Number.isFinite(x)) return [x, 0];
  let v = x;
  let expOffset = 0;
  let bits = floatToBits(v);
  let expBits = Number((bits & EXP_MASK) >> 52n);
  if (expBits === 0) {
    // Subnormal: normalize by multiplying by 2^54.
    v *= TWO_POW_54;
    expOffset = -54;
    bits = floatToBits(v);
    expBits = Number((bits & EXP_MASK) >> 52n);
  }
  const exponent = expBits - 1022 + expOffset;
  // Set biased exponent to 1022 (so value lies in [0.5, 1) with original sign and fraction).
  const mantissaBits = (bits & (SIGN_MASK | FRAC_MASK)) | (1022n << 52n);
  return [bitsToFloat(mantissaBits), exponent];
}

/**
 * Decompose the elements of `x` into mantissa and twos exponent (NumPy `frexp`, MATLAB `[f, e] = log2(x)`).
 *
 * Satisfies `x = mantissa * 2^exponent` with `0.5 <= |mantissa| < 1` for nonzero finite values.
 *
 * @param x - Number, Float64Array, Array, or Matrix.
 * @returns Tuple `[mantissa, exponent]` with the same container shape as `x`.
 *
 * @example
 * frexp(8) // [0.5, 4]
 */
export const frexp = mathTyped('frexp', {
  number: (x: f64): [f64, number] => frexpScalar(x),
  Float64Array: (a: Float64Array): [Float64Array, Int32Array] => {
    const mantissas = new Float64Array(a.length);
    const exponents = new Int32Array(a.length);
    for (let i = 0; i < a.length; i++) {
      const [m, e] = frexpScalar(a[i]);
      mantissas[i] = m;
      exponents[i] = e;
    }
    return [mantissas, exponents];
  },
  Array: (a: unknown[]): [unknown[], unknown[]] =>
    deepMapUnaryPair(a, (item) => {
      if (typeof item !== 'number') throw new TypeError('frexp: expected numeric elements');
      return frexpScalar(item);
    }),
  'DenseMatrix | SparseMatrix': (m: UfuncMatrixLike): [unknown, unknown] => {
    const [ms, es] = deepMapUnaryPair(m.toArray() as unknown[], (item) => {
      if (typeof item !== 'number') throw new TypeError('frexp: expected numeric elements');
      return frexpScalar(item);
    });
    return [wrapMatrixResult(m, ms), wrapMatrixResult(m, es)];
  },
});

// =============================================================================
// modf
// =============================================================================

/**
 * Split a binary64 float into `[fractionalPart, integralPart]` preserving sign bit (NumPy `modf`).
 */
function modfScalar(x: f64): [f64, f64] {
  if (Number.isNaN(x)) return [NaN, NaN];
  if (!Number.isFinite(x)) return [x < 0 ? -0 : 0, x];
  const integral = Math.trunc(x);
  const fractional = x - integral;
  if (fractional === 0) return [signbitScalar(x) ? -0 : 0, integral];
  return [fractional, integral];
}

/**
 * Return the fractional and integral parts of `x`, element-wise (NumPy `modf`).
 *
 * Both parts carry the sign of `x`, matching C/NumPy order `[fractional, integral]`.
 *
 * @param x - Number, Float64Array, Array, or Matrix.
 * @returns Tuple `[fractional, integral]` with the same container shape as `x`.
 *
 * @example
 * modf(2.5)  // [0.5, 2]
 * modf(-2.5) // [-0.5, -2]
 */
export const modf = mathTyped('modf', {
  number: (x: f64): [f64, f64] => modfScalar(x),
  Float64Array: (a: Float64Array): [Float64Array, Float64Array] => {
    const fracs = new Float64Array(a.length);
    const ints = new Float64Array(a.length);
    for (let i = 0; i < a.length; i++) {
      const [fr, ip] = modfScalar(a[i]);
      fracs[i] = fr;
      ints[i] = ip;
    }
    return [fracs, ints];
  },
  Array: (a: unknown[]): [unknown[], unknown[]] =>
    deepMapUnaryPair(a, (item) => {
      if (typeof item !== 'number') throw new TypeError('modf: expected numeric elements');
      return modfScalar(item);
    }),
  'DenseMatrix | SparseMatrix': (m: UfuncMatrixLike): [unknown, unknown] => {
    const [fs, is] = deepMapUnaryPair(m.toArray() as unknown[], (item) => {
      if (typeof item !== 'number') throw new TypeError('modf: expected numeric elements');
      return modfScalar(item);
    });
    return [wrapMatrixResult(m, fs), wrapMatrixResult(m, is)];
  },
});

// =============================================================================
// nextafter & spacing
// =============================================================================

/**
 * Next representable IEEE-754 binary64 floating-point value after `x1` towards `x2`.
 */
function nextafterScalar(x1: f64, x2: f64): f64 {
  if (Number.isNaN(x1) || Number.isNaN(x2)) return NaN;
  if (x1 === x2) return x2;
  if (x1 === 0) return x2 > 0 ? Number.MIN_VALUE : -Number.MIN_VALUE;
  const bits = floatToBits(x1);
  const awayFromZero = x1 > 0 === x2 > x1;
  return bitsToFloat(awayFromZero ? bits + 1n : bits - 1n);
}

const nextafterHolder: { fn?: ScalarOp } = {};

/**
 * Return the next representable floating-point value after `x1` towards `x2`, element-wise (NumPy `nextafter`).
 *
 * @param x1 - Starting value(s).
 * @param x2 - Direction target(s).
 * @returns Adjacent IEEE-754 float64 value(s) toward `x2`.
 *
 * @example
 * nextafter(1, 2) - 1 // Number.EPSILON (2.220446049250313e-16)
 */
export const nextafter = mathTyped('nextafter', {
  'number, number': (x1: f64, x2: f64): f64 => nextafterScalar(x1, x2),
  ...buildBinaryCollectionRows(nextafterHolder, nextafterScalar, ['number']),
});
nextafterHolder.fn = nextafter as ScalarOp;

/**
 * Distance between `x` and the nearest adjacent float64 away from zero, signed like NumPy `spacing`.
 */
function spacingScalar(x: f64): f64 {
  if (!Number.isFinite(x)) return NaN;
  if (x === 0) return Number.MIN_VALUE;
  return nextafterScalar(x, x > 0 ? Infinity : -Infinity) - x;
}

/**
 * Return the distance between `x` and the nearest adjacent number (NumPy `spacing`).
 *
 * Matches NumPy's signed convention: positive for `x >= 0` (including `-0`), negative for `x < 0`,
 * `NaN` for `±Infinity` and `NaN`, and `±Infinity` at `±Number.MAX_VALUE`.
 *
 * @param x - Number, Float64Array, Array, or Matrix.
 * @returns Signed ULP spacing at `x`.
 *
 * @example
 * spacing(1)  // 2.220446049250313e-16
 * spacing(-1) // -2.220446049250313e-16
 */
export const spacing = mathTyped('spacing', {
  number: (x: f64): f64 => spacingScalar(x),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, spacingScalar),
  'Array | Matrix': unaryCollection({ real: spacingScalar }),
});
