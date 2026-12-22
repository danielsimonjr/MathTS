/**
 * Elementwise exponential, logarithmic, real-domain, power, complex-angle, and Bessel ufuncs:
 * `exp2`, `logaddexp`, `logaddexp2`, `reciprocal`, `reallog`, `realpow`, `realsqrt`, `ln0`,
 * `fabs`, `realAbs`, `realSign`, `floatPower`, `hypotElementwise`, `i0`, `absArg`, `angle`,
 * `realIfClose`.
 *
 * @packageDocumentation
 */

import {
  mathTyped,
  BigNumber,
  Complex,
  Dual,
  Fraction,
  isComplex,
} from '@danielsimonjr/mathts-core';
import { besselIScalar } from '@danielsimonjr/mathts-core/special';
import {
  f64Unary,
  fractionAsNumberRow,
  unaryCollection,
} from '@danielsimonjr/mathts-matrix/internal';
import { type f64, type i64, type ScalarOp } from '../arith-dispatch/arithmetic-helpers.js';
import {
  buildBinaryCollectionRows,
  deepMapArray,
  mapMatrixLeaves,
  type UfuncMatrixLike,
} from './helpers.js';

const REAL_NO_BIGINT = ['number', 'Fraction', 'BigNumber'] as const;
const REAL_ALL = ['number', 'bigint', 'Fraction', 'BigNumber'] as const;

// =============================================================================
// exp2
// =============================================================================

function exp2Number(x: f64): f64 {
  return 2 ** x;
}

/**
 * Compute `2^x` element-wise (NumPy `exp2`).
 *
 * @param x - Number, BigNumber, Fraction, Complex, Dual, Float64Array, Array, or Matrix.
 * @returns `2^x` element-wise.
 */
export const exp2 = mathTyped('exp2', {
  ...fractionAsNumberRow(),
  number: (x: f64): f64 => exp2Number(x),
  Complex: (z: Complex): Complex => z.multiply(Complex.fromNumber(Math.LN2)).exp(),
  BigNumber: (x: BigNumber): BigNumber => new BigNumber(2).pow(x),
  Dual: (x: Dual): Dual => {
    const val = 2 ** x.value;
    return new Dual(val, val * Math.LN2 * x.deriv);
  },
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, exp2Number),
  'Array | Matrix': unaryCollection({ real: exp2Number }),
});

// =============================================================================
// logaddexp & logaddexp2
// =============================================================================

function logaddexpNumber(x1: f64, x2: f64): f64 {
  if (Number.isNaN(x1) || Number.isNaN(x2)) return NaN;
  if (x1 === x2) {
    if (!Number.isFinite(x1)) return x1;
    return x1 + Math.LN2;
  }
  const hi = x1 > x2 ? x1 : x2;
  const lo = x1 > x2 ? x2 : x1;
  return hi + Math.log1p(Math.exp(lo - hi));
}

function logaddexpBigNumber(x1: BigNumber, x2: BigNumber): BigNumber {
  if (x1.isNaN() || x2.isNaN()) return BigNumber.fromNumber(NaN);
  if (x1.cmp(x2) === 0) {
    if (!x1.isFinite()) return x1;
    return x1.plus(new BigNumber(2).ln());
  }
  const hi = x1.cmp(x2) >= 0 ? x1 : x2;
  const lo = x1.cmp(x2) >= 0 ? x2 : x1;
  if (!hi.isFinite()) return hi;
  if (!lo.isFinite()) return hi;
  return hi.plus(lo.minus(hi).exp().plus(1).ln());
}

const logaddexpHolder: { fn?: ScalarOp } = {};

/**
 * Logarithm of the sum of exponentiations: `ln(exp(x1) + exp(x2))` (NumPy `logaddexp`).
 *
 * Computed via `max(x1, x2) + log1p(exp(-|x1 - x2|))` to prevent overflow and underflow.
 *
 * @param x1 - First operand(s).
 * @param x2 - Second operand(s).
 * @returns `ln(exp(x1) + exp(x2))` element-wise with NumPy broadcasting.
 */
export const logaddexp = mathTyped('logaddexp', {
  'number, number': (x1: f64, x2: f64): f64 => logaddexpNumber(x1, x2),
  'BigNumber, BigNumber': (x1: BigNumber, x2: BigNumber): BigNumber => logaddexpBigNumber(x1, x2),
  ...buildBinaryCollectionRows(logaddexpHolder, logaddexpNumber, ['number', 'BigNumber']),
});
logaddexpHolder.fn = logaddexp as ScalarOp;

function logaddexp2Number(x1: f64, x2: f64): f64 {
  if (Number.isNaN(x1) || Number.isNaN(x2)) return NaN;
  if (x1 === x2) {
    if (!Number.isFinite(x1)) return x1;
    return x1 + 1;
  }
  const hi = x1 > x2 ? x1 : x2;
  const lo = x1 > x2 ? x2 : x1;
  return hi + Math.log1p(2 ** (lo - hi)) / Math.LN2;
}

function logaddexp2BigNumber(x1: BigNumber, x2: BigNumber): BigNumber {
  if (x1.isNaN() || x2.isNaN()) return BigNumber.fromNumber(NaN);
  if (x1.cmp(x2) === 0) {
    if (!x1.isFinite()) return x1;
    return x1.plus(1);
  }
  const hi = x1.cmp(x2) >= 0 ? x1 : x2;
  const lo = x1.cmp(x2) >= 0 ? x2 : x1;
  if (!hi.isFinite()) return hi;
  if (!lo.isFinite()) return hi;
  return hi.plus(new BigNumber(2).pow(lo.minus(hi)).plus(1).log(2));
}

const logaddexp2Holder: { fn?: ScalarOp } = {};

/**
 * Base-2 logarithm of the sum of base-2 exponentiations: `log2(2^x1 + 2^x2)` (NumPy `logaddexp2`).
 *
 * @param x1 - First operand(s).
 * @param x2 - Second operand(s).
 * @returns `log2(2^x1 + 2^x2)` element-wise with NumPy broadcasting.
 */
export const logaddexp2 = mathTyped('logaddexp2', {
  'number, number': (x1: f64, x2: f64): f64 => logaddexp2Number(x1, x2),
  'BigNumber, BigNumber': (x1: BigNumber, x2: BigNumber): BigNumber => logaddexp2BigNumber(x1, x2),
  ...buildBinaryCollectionRows(logaddexp2Holder, logaddexp2Number, ['number', 'BigNumber']),
});
logaddexp2Holder.fn = logaddexp2 as ScalarOp;

// =============================================================================
// reciprocal
// =============================================================================

function reciprocalNumber(x: f64): f64 {
  return 1 / x;
}

/**
 * Return the element-wise reciprocal `1 / x` (NumPy `reciprocal`).
 *
 * @param x - Number, BigNumber, Fraction, Complex, Dual, Float64Array, Array, or Matrix.
 * @returns Element-wise multiplicative inverse `1 / x`.
 */
export const reciprocal = mathTyped('reciprocal', {
  number: (x: f64): f64 => reciprocalNumber(x),
  Complex: (z: Complex): Complex => z.inverse(),
  Fraction: (x: Fraction): Fraction => x.inverse(),
  BigNumber: (x: BigNumber): BigNumber => new BigNumber(1).div(x),
  Dual: (x: Dual): Dual => new Dual(1 / x.value, -x.deriv / (x.value * x.value)),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, reciprocalNumber),
  'Array | Matrix': unaryCollection({ real: reciprocalNumber }),
});

// =============================================================================
// reallog, realsqrt, realpow (MATLAB real-only domain-checked operations)
// =============================================================================

function reallogNumber(x: f64): f64 {
  if (x < 0) throw new RangeError(`reallog: input must be non-negative (got ${x})`);
  return Math.log(x);
}

/**
 * Natural logarithm for non-negative real inputs (MATLAB `reallog`).
 *
 * Throws `RangeError` if any input element is strictly negative instead of returning a `Complex`.
 *
 * @param x - Non-negative real value(s).
 * @returns Natural logarithm(s).
 * @throws RangeError when an input is negative.
 */
export const reallog = mathTyped('reallog', {
  number: (x: f64): f64 => reallogNumber(x),
  Fraction: (x: Fraction): f64 => reallogNumber(x.valueOf()),
  BigNumber: (x: BigNumber): BigNumber => {
    if (x.isNegative())
      throw new RangeError(`reallog: input must be non-negative (got ${x.toString()})`);
    return x.ln();
  },
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, reallogNumber),
  'Array | Matrix': unaryCollection({ real: reallogNumber }),
});

function realsqrtNumber(x: f64): f64 {
  if (x < 0) throw new RangeError(`realsqrt: input must be non-negative (got ${x})`);
  return Math.sqrt(x);
}

/**
 * Square root for non-negative real inputs (MATLAB `realsqrt`).
 *
 * Throws `RangeError` if any input element is strictly negative instead of returning a `Complex`.
 *
 * @param x - Non-negative real value(s).
 * @returns Non-negative square root(s).
 * @throws RangeError when an input is negative.
 */
export const realsqrt = mathTyped('realsqrt', {
  number: (x: f64): f64 => realsqrtNumber(x),
  Fraction: (x: Fraction): f64 => realsqrtNumber(x.valueOf()),
  BigNumber: (x: BigNumber): BigNumber => {
    if (x.isNegative())
      throw new RangeError(`realsqrt: input must be non-negative (got ${x.toString()})`);
    return x.sqrt();
  },
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, realsqrtNumber),
  'Array | Matrix': unaryCollection({ real: realsqrtNumber }),
});

function realpowNumber(x: f64, y: f64): f64 {
  if (Number.isNaN(x) || Number.isNaN(y)) return NaN;
  if (x < 0 && Number.isFinite(y) && !Number.isInteger(y)) {
    throw new RangeError(
      `realpow: negative base (${x}) with non-integer exponent (${y}) produces a complex result`
    );
  }
  return x ** y;
}

const realpowHolder: { fn?: ScalarOp } = {};

/**
 * Element-wise real power `x^y` that throws if the result would be complex (MATLAB `realpow`).
 *
 * @param x - Base operand(s).
 * @param y - Exponent operand(s).
 * @returns Real power `x^y` element-wise with broadcasting.
 * @throws RangeError when a negative base is raised to a non-integer exponent.
 */
export const realpow = mathTyped('realpow', {
  'number, number': (x: f64, y: f64): f64 => realpowNumber(x, y),
  'Fraction, Fraction': (x: Fraction, y: Fraction): f64 => realpowNumber(x.valueOf(), y.valueOf()),
  'BigNumber, BigNumber': (x: BigNumber, y: BigNumber): BigNumber => {
    if (x.isNaN() || y.isNaN()) return BigNumber.fromNumber(NaN);
    if (x.isNegative() && y.isFinite() && !y.isInteger()) {
      throw new RangeError(
        `realpow: negative base (${x.toString()}) with non-integer exponent (${y.toString()}) produces a complex result`
      );
    }
    return x.pow(y);
  },
  ...buildBinaryCollectionRows(realpowHolder, realpowNumber, REAL_NO_BIGINT),
});
realpowHolder.fn = realpow as ScalarOp;

// =============================================================================
// ln0 (Mathcad natural log with ln0(0) = 0)
// =============================================================================

function ln0Number(x: f64): f64 {
  if (x === 0) return 0;
  return Math.log(x);
}

/**
 * Natural logarithm returning `0` at `x = 0` instead of `-Infinity` (Mathcad `ln0`).
 *
 * @param x - Number, BigNumber, Fraction, Complex, Float64Array, Array, or Matrix.
 * @returns `0` when `x === 0`, otherwise `ln(x)`.
 */
export const ln0 = mathTyped('ln0', {
  number: (x: f64): f64 => ln0Number(x),
  Fraction: (x: Fraction): f64 => ln0Number(x.valueOf()),
  BigNumber: (x: BigNumber): BigNumber => (x.isZero() ? new BigNumber(0) : x.ln()),
  Complex: (z: Complex): Complex => (z.re === 0 && z.im === 0 ? new Complex(0, 0) : z.log()),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, ln0Number),
  'Array | Matrix': unaryCollection({ real: ln0Number }),
});

// =============================================================================
// fabs, realAbs, realSign (real-only magnitude / sign)
// =============================================================================

/**
 * Real-only floating-point absolute value (NumPy `fabs`).
 *
 * Rejects `Complex` inputs with `TypeError` (unlike `abs`).
 *
 * @param x - Real scalar or collection.
 * @returns Non-negative absolute value(s).
 */
export const fabs = mathTyped('fabs', {
  number: (x: f64): f64 => Math.abs(x),
  bigint: (x: i64): f64 => Math.abs(Number(x)),
  Fraction: (x: Fraction): Fraction => x.abs(),
  BigNumber: (x: BigNumber): BigNumber => x.abs(),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, Math.abs),
  'Array | Matrix': unaryCollection({ real: Math.abs }),
});

/**
 * Real-only absolute value (Mathematica `RealAbs`).
 *
 * Accepts real numbers (and real-valued `Complex` with `im === 0`); throws `RangeError` for non-real `Complex`.
 *
 * @param x - Real scalar or collection.
 * @returns Non-negative real magnitude(s).
 * @throws RangeError when given a `Complex` with a non-zero imaginary part.
 */
export const realAbs = mathTyped('realAbs', {
  number: (x: f64): f64 => Math.abs(x),
  bigint: (x: i64): i64 => (x < 0n ? -x : x),
  Fraction: (x: Fraction): Fraction => x.abs(),
  BigNumber: (x: BigNumber): BigNumber => x.abs(),
  Complex: (z: Complex): f64 => {
    if (z.im !== 0) throw new RangeError(`realAbs: expected a real number (got ${z.toString()})`);
    return Math.abs(z.re);
  },
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, Math.abs),
  'Array | Matrix': unaryCollection({ real: Math.abs }),
});

function realSignNumber(x: f64): f64 {
  if (Number.isNaN(x)) return NaN;
  return x > 0 ? 1 : x < 0 ? -1 : 0;
}

/**
 * Real-only sign function returning `-1`, `0`, or `1` (Mathematica `RealSign`).
 *
 * Throws `RangeError` when given a `Complex` with a non-zero imaginary part.
 *
 * @param x - Real scalar or collection.
 * @returns Sign value(s) in `{-1, 0, 1}` (or `NaN` for `NaN`).
 * @throws RangeError when given a `Complex` with a non-zero imaginary part.
 */
export const realSign = mathTyped('realSign', {
  number: (x: f64): f64 => realSignNumber(x),
  bigint: (x: i64): i64 => (x > 0n ? 1n : x < 0n ? -1n : 0n),
  Fraction: (x: Fraction): Fraction => new Fraction(x.isZero() ? 0 : x.isNegative() ? -1 : 1),
  BigNumber: (x: BigNumber): BigNumber =>
    x.isNaN() ? BigNumber.fromNumber(NaN) : new BigNumber(x.isZero() ? 0 : x.isNegative() ? -1 : 1),
  Complex: (z: Complex): f64 => {
    if (z.im !== 0) throw new RangeError(`realSign: expected a real number (got ${z.toString()})`);
    return realSignNumber(z.re);
  },
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, realSignNumber),
  'Array | Matrix': unaryCollection({ real: realSignNumber }),
});

// =============================================================================
// floatPower (NumPy float_power — IEEE float64 elementwise power)
// =============================================================================

function floatPowerNumber(x: f64, y: f64): f64 {
  return x ** y;
}

const floatPowerHolder: { fn?: ScalarOp } = {};

/**
 * Element-wise power evaluated in IEEE-754 float64 (or Complex for complex inputs; NumPy `float_power`).
 *
 * Unlike `pow`, real negative bases raised to non-integer exponents yield `NaN` rather than promoting to `Complex`.
 *
 * @param x1 - Base operand(s).
 * @param x2 - Exponent operand(s).
 * @returns Element-wise `x1 ** x2` with NumPy broadcasting.
 */
export const floatPower = mathTyped('floatPower', {
  'number, number': (x: f64, y: f64): f64 => floatPowerNumber(x, y),
  'bigint, bigint': (x: i64, y: i64): f64 => Number(x) ** Number(y),
  'Fraction, Fraction': (x: Fraction, y: Fraction): f64 => x.valueOf() ** y.valueOf(),
  'BigNumber, BigNumber': (x: BigNumber, y: BigNumber): f64 => x.toNumber() ** y.toNumber(),
  'Complex, Complex': (x: Complex, y: Complex): Complex => x.pow(y),
  'Complex, number': (x: Complex, y: f64): Complex => x.pow(Complex.fromNumber(y)),
  'number, Complex': (x: f64, y: Complex): Complex => Complex.fromNumber(x).pow(y),
  ...buildBinaryCollectionRows(floatPowerHolder, floatPowerNumber, [...REAL_ALL, 'Complex']),
});
floatPowerHolder.fn = floatPower as ScalarOp;

// =============================================================================
// hypotElementwise (NumPy pairwise elementwise hypot)
// =============================================================================

function hypotNumber(a: f64, b: f64): f64 {
  return Math.hypot(a, b);
}

function hypotBigNumber(a: BigNumber, b: BigNumber): BigNumber {
  if (a.isNaN() || b.isNaN()) {
    if (!a.isNaN() && !a.isFinite()) return BigNumber.fromNumber(Infinity);
    if (!b.isNaN() && !b.isFinite()) return BigNumber.fromNumber(Infinity);
    return BigNumber.fromNumber(NaN);
  }
  const aa = a.abs();
  const ab = b.abs();
  if (!aa.isFinite() || !ab.isFinite()) return BigNumber.fromNumber(Infinity);
  const hi = aa.cmp(ab) >= 0 ? aa : ab;
  const lo = aa.cmp(ab) >= 0 ? ab : aa;
  if (hi.isZero()) return new BigNumber(0);
  const r = lo.div(hi);
  return hi.mul(r.mul(r).plus(1).sqrt());
}

const hypotElHolder: { fn?: ScalarOp } = {};

/**
 * Element-wise Euclidean hypotenuse `sqrt(x1^2 + x2^2)` without overflow (NumPy `hypot`).
 *
 * Distinct from mathjs-compatible `hypot([a, b])` which computes the vector norm of a single array.
 *
 * @param x1 - First leg operand(s).
 * @param x2 - Second leg operand(s).
 * @returns Element-wise `hypot(x1, x2)` with NumPy broadcasting.
 */
export const hypotElementwise = mathTyped('hypotElementwise', {
  'number, number': (a: f64, b: f64): f64 => hypotNumber(a, b),
  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber => hypotBigNumber(a, b),
  ...buildBinaryCollectionRows(hypotElHolder, hypotNumber, ['number', 'BigNumber']),
});
hypotElHolder.fn = hypotElementwise as ScalarOp;

// =============================================================================
// i0 (NumPy modified Bessel function of the first kind, order 0)
// =============================================================================

function i0Number(x: f64): f64 {
  return besselIScalar(0, x);
}

/**
 * Modified Bessel function of the first kind, order 0 (`I_0(x)`; NumPy `i0`).
 *
 * @param x - Real scalar, BigNumber, Fraction, Float64Array, Array, or Matrix.
 * @returns `I_0(x)` element-wise.
 */
export const i0 = mathTyped('i0', {
  number: (x: f64): f64 => i0Number(x),
  Fraction: (x: Fraction): f64 => i0Number(x.valueOf()),
  BigNumber: (x: BigNumber): f64 => i0Number(x.toNumber()),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, i0Number),
  'Array | Matrix': unaryCollection({ real: i0Number }),
});

// =============================================================================
// absArg (Mathematica AbsArg[z] -> [|z|, arg(z)])
// =============================================================================

function absArgNumber(x: f64): [f64, f64] {
  if (Number.isNaN(x)) return [NaN, NaN];
  return [Math.abs(x), x < 0 ? Math.PI : 0];
}

/**
 * Return `[|z|, arg(z)]`, the modulus and principal argument in `(-pi, pi]` (Mathematica `AbsArg`).
 *
 * @param z - Real or Complex scalar, Array, or Matrix.
 * @returns Tuple `[modulus, argument]` (mapped element-wise for collections).
 */
export const absArg = mathTyped('absArg', {
  number: (x: f64): [f64, f64] => absArgNumber(x),
  bigint: (x: i64): [f64, f64] => [Math.abs(Number(x)), x < 0n ? Math.PI : 0],
  Fraction: (x: Fraction): [f64, f64] => [x.abs().valueOf(), x.isNegative() ? Math.PI : 0],
  BigNumber: (x: BigNumber): [f64, f64] => absArgNumber(x.toNumber()),
  Complex: (z: Complex): [f64, f64] => [z.abs(), z.arg()],
  Array: (a: unknown[]): unknown[] => deepMapArray(a, (item) => absArg(item as f64)),
  'DenseMatrix | SparseMatrix': (m: UfuncMatrixLike): unknown =>
    mapMatrixLeaves(m, (item) => absArg(item as f64)),
});

// =============================================================================
// angle (NumPy angle(z, deg?) AND Mathcad angle(x, y) in [0, 2*pi))
// =============================================================================

const RAD_TO_DEG = 180 / Math.PI;

function phaseNumber(x: f64, deg: boolean): f64 {
  if (Number.isNaN(x)) return NaN;
  const rad = Math.atan2(0, x);
  return deg ? rad * RAD_TO_DEG : rad;
}

function phaseComplex(z: Complex, deg: boolean): f64 {
  const rad = z.arg();
  return deg ? rad * RAD_TO_DEG : rad;
}

function mathcadAngle2D(x: f64, y: f64): f64 {
  if (Number.isNaN(x) || Number.isNaN(y)) return NaN;
  if (x === 0 && y === 0) return NaN;
  const rad = Math.atan2(y, x);
  return rad < 0 ? rad + 2 * Math.PI : rad === 0 ? 0 : rad;
}

/**
 * Compute phase angle of complex/real values (NumPy `angle(z, deg=false)`) or the
 * counter-clockwise angle in `[0, 2*pi)` of a 2-D point `(x, y)` (Mathcad `angle(x, y)`).
 *
 * - `angle(z)` / `angle(z, deg)`: phase angle in `(-pi, pi]` (or `(-180, 180]` when `deg === true`).
 * - `angle(x, y)`: angle from the positive x-axis to `(x, y)` in `[0, 2*pi)`.
 *
 * @param a - Complex/real value or collection (NumPy mode), or x-coordinate (Mathcad 2-arg mode).
 * @param b - Optional `deg` boolean (or `{ deg?: boolean }`), or y-coordinate (Mathcad 2-arg mode).
 * @returns Angle(s) in radians (or degrees when `deg` is `true`).
 */
export const angle = mathTyped('angle', {
  number: (x: f64): f64 => phaseNumber(x, false),
  'number, boolean': (x: f64, deg: boolean): f64 => phaseNumber(x, deg),
  'number, number': (x: f64, y: f64): f64 => mathcadAngle2D(x, y),
  Complex: (z: Complex): f64 => phaseComplex(z, false),
  'Complex, boolean': (z: Complex, deg: boolean): f64 => phaseComplex(z, deg),
  BigNumber: (x: BigNumber): f64 => phaseNumber(x.toNumber(), false),
  'BigNumber, boolean': (x: BigNumber, deg: boolean): f64 => phaseNumber(x.toNumber(), deg),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, (v) => phaseNumber(v, false)),
  'Float64Array, boolean': (a: Float64Array, deg: boolean): Float64Array =>
    f64Unary(a, (v) => phaseNumber(v, deg)),
  Array: (a: unknown[]): unknown[] => deepMapArray(a, (item) => angle(item as f64, false)),
  'Array, boolean': (a: unknown[], deg: boolean): unknown[] =>
    deepMapArray(a, (item) => angle(item as f64, deg)),
  'DenseMatrix | SparseMatrix': (m: UfuncMatrixLike): unknown =>
    mapMatrixLeaves(m, (item) => angle(item as f64, false)),
  'DenseMatrix | SparseMatrix, boolean': (m: UfuncMatrixLike, deg: boolean): unknown =>
    mapMatrixLeaves(m, (item) => angle(item as f64, deg)),
  'number | Complex | BigNumber | Array | Matrix, Object': (
    input: unknown,
    opts: Record<string, unknown>
  ): unknown => {
    const deg = Boolean(opts.deg);
    return angle(input as f64, deg);
  },
});

// =============================================================================
// realIfClose (NumPy real_if_close)
// =============================================================================

function resolveRealIfCloseTol(tol: f64): f64 {
  if (Number.isNaN(tol)) return NaN;
  return tol > 1 ? tol * Number.EPSILON : tol;
}

function allImagClose(input: unknown, threshold: f64): boolean {
  if (Array.isArray(input)) return input.every((item) => allImagClose(item, threshold));
  if (isComplex(input)) return Math.abs(input.im) < threshold;
  return true;
}

function extractRealLeaves(input: unknown): unknown {
  if (Array.isArray(input)) return input.map(extractRealLeaves);
  if (isComplex(input)) return input.re;
  return input;
}

function realIfCloseImpl(input: Complex | unknown[] | UfuncMatrixLike, tol: f64): unknown {
  const threshold = resolveRealIfCloseTol(tol);
  if (Number.isNaN(threshold)) {
    return isComplex(input) ? new Complex(NaN, NaN) : input;
  }
  if (isComplex(input)) return Math.abs(input.im) < threshold ? input.re : input;
  if (Array.isArray(input)) {
    return allImagClose(input, threshold) ? extractRealLeaves(input) : input;
  }
  const raw = input.toArray() as unknown[];
  if (!allImagClose(raw, threshold)) return input;
  return mapMatrixLeaves(input, (item) => (isComplex(item) ? item.re : item));
}

/**
 * If input is complex with all imaginary parts close to zero, return real parts (NumPy `real_if_close`).
 *
 * Following NumPy: when `tol > 1` (default `100`), the threshold is `tol * Number.EPSILON`;
 * when `tol <= 1`, `tol` is used directly as an absolute tolerance.
 *
 * @param a - Number, Complex, Array, or Matrix.
 * @param tol - Tolerance (default `100`, interpreted in machine-epsilon units when `> 1`).
 * @returns Real value(s) if all imaginary parts are strictly below the tolerance, otherwise `a` unchanged.
 */
export const realIfClose = mathTyped('realIfClose', {
  number: (x: f64): f64 => x,
  'number, number': (x: f64, tol: f64): f64 => (Number.isNaN(tol) ? NaN : x),
  Complex: (z: Complex): f64 | Complex => realIfCloseImpl(z, 100) as f64 | Complex,
  'Complex, number': (z: Complex, tol: f64): f64 | Complex =>
    realIfCloseImpl(z, tol) as f64 | Complex,
  Array: (a: unknown[]): unknown => realIfCloseImpl(a, 100),
  'Array, number': (a: unknown[], tol: f64): unknown => realIfCloseImpl(a, tol),
  'DenseMatrix | SparseMatrix': (m: UfuncMatrixLike): unknown => realIfCloseImpl(m, 100),
  'DenseMatrix | SparseMatrix, number': (m: UfuncMatrixLike, tol: f64): unknown =>
    realIfCloseImpl(m, tol),
});
