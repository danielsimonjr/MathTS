/**
 * Typed Trigonometric Functions
 *
 * Polymorphic trigonometric operations using typed-function.
 * Supports Complex, BigNumber, and Float64Array types.
 *
 * Every Float64Array signature in this file is synchronous and returns a new Float64Array.
 * One shared `Array | Matrix` signature (`unaryCollection`) re-enters this function per leaf.
 * The host may install an optional WASM bridge for sin, cos, tan, csc, sec, cot, atan and atanh.
 *
 * @packageDocumentation
 */

import { factoryAtan2 } from '../trig-factories/inverse-circular/factory-atan2.js';
import { mathTyped, Complex, BigNumber, Dual, isFraction } from '@danielsimonjr/mathts-core';
import type { UnitInstance } from '@danielsimonjr/mathts-core';

import {
  acscReal,
  asecReal,
  staysRealAbsAtLeastOne,
  staysRealAcosh,
  staysRealUnitInterval,
} from './complex-promotion.js';
import {
  bigHypot as scaledBigHypot,
  hypotList,
} from '@danielsimonjr/mathts-core/factory-substrate';
import {
  f64Unary,
  f64UnaryDispatched,
  unaryCollection,
  binaryRows,
  fractionAsNumberRow,
} from '@danielsimonjr/mathts-matrix/internal';
import type {
  PublicCos,
  PublicSin,
  PublicTan,
  PublicCsc,
  PublicSec,
  PublicCot,
  PublicAsin,
  PublicAcos,
  PublicAtan,
  PublicAcsc,
  PublicAsec,
  PublicAcot,
  PublicAsinh,
  PublicAcosh,
  PublicAtanh,
} from '../overloads.generated.js';

import { trigFromAngleUnit } from './trig-angle-unit.js';
import {
  sind,
  cosd,
  tand,
  cotd,
  secd,
  cscd,
  asind,
  acosd,
  atand,
  acotd,
  asecd,
  acscd,
  atan2d,
  sinpi,
  cospi,
} from './degree-trig.js';
import { cart2pol, pol2cart, cart2sph, sph2cart } from './coordinates.js';
import {
  gudermannian,
  inverseGudermannian,
  haversineFn,
  inverseHaversine,
  dmsList,
  fromDMS,
  sincUnnormalized,
  type RealVariantCallable,
} from './trig-variants.js';

// =============================================================================
// AssemblyScript-Compatible Type Aliases
// =============================================================================

/** 64-bit float (default for decimals) */
type f64 = number;

// =============================================================================
// Basic Trigonometric Functions
// =============================================================================

/**
 * Sine function
 */
export const sin = mathTyped('sin', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: f64): f64 => Math.sin(a),
  Complex: (a: Complex): Complex => a.sin(),
  BigNumber: (a: BigNumber): BigNumber => a.sin(),
  Dual: (a: Dual): Dual => a.sin(),
  Unit: (a: UnitInstance) =>
    trigFromAngleUnit(
      a,
      'sin',
      Math.sin,
      (z) => z.sin(),
      (x) => x.sin()
    ),

  Float64Array: (a: Float64Array): Float64Array => f64UnaryDispatched(a, 'sin', Math.sin),
  'Array | Matrix': unaryCollection({ real: Math.sin, wasmKernel: 'sin' }),
}) as PublicSin;

/**
 * Cosine function
 */
export const cos = mathTyped('cos', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: f64): f64 => Math.cos(a),
  Complex: (a: Complex): Complex => a.cos(),
  BigNumber: (a: BigNumber): BigNumber => a.cos(),
  Dual: (a: Dual): Dual => a.cos(),
  Unit: (a: UnitInstance) =>
    trigFromAngleUnit(
      a,
      'cos',
      Math.cos,
      (z) => z.cos(),
      (x) => x.cos()
    ),

  Float64Array: (a: Float64Array): Float64Array => f64UnaryDispatched(a, 'cos', Math.cos),
  'Array | Matrix': unaryCollection({ real: Math.cos, wasmKernel: 'cos' }),
}) as PublicCos;

/**
 * Tangent function
 */
export const tan = mathTyped('tan', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: f64): f64 => Math.tan(a),
  Complex: (a: Complex): Complex => a.tan(),
  BigNumber: (a: BigNumber): BigNumber => a.tan(),
  Dual: (a: Dual): Dual => a.tan(),
  Unit: (a: UnitInstance) =>
    trigFromAngleUnit(
      a,
      'tan',
      Math.tan,
      (z) => z.tan(),
      (x) => x.tan()
    ),

  Float64Array: (a: Float64Array): Float64Array => f64UnaryDispatched(a, 'tan', Math.tan),
  'Array | Matrix': unaryCollection({ real: Math.tan, wasmKernel: 'tan' }),
}) as PublicTan;

/**
 * Cosecant function (1/sin)
 */
export const csc = mathTyped('csc', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: number): number => 1 / Math.sin(a),
  Complex: (a: Complex): Complex => a.sin().inverse(),
  BigNumber: (a: BigNumber): BigNumber => new BigNumber(1).divide(a.sin()),
  Unit: (a: UnitInstance): number | Complex | BigNumber =>
    trigFromAngleUnit(
      a,
      'csc',
      (x) => 1 / Math.sin(x),
      (z) => z.sin().inverse(),
      (x) => new BigNumber(1).divide(x.sin())
    ),

  Float64Array: (a: Float64Array): Float64Array =>
    f64UnaryDispatched(a, 'csc', (x) => 1 / Math.sin(x)),
  'Array | Matrix': unaryCollection({ real: (x) => 1 / Math.sin(x), wasmKernel: 'csc' }),
}) as PublicCsc;

/**
 * Secant function (1/cos)
 */
export const sec = mathTyped('sec', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: number): number => 1 / Math.cos(a),
  Complex: (a: Complex): Complex => a.cos().inverse(),
  BigNumber: (a: BigNumber): BigNumber => new BigNumber(1).divide(a.cos()),
  Unit: (a: UnitInstance): number | Complex | BigNumber =>
    trigFromAngleUnit(
      a,
      'sec',
      (x) => 1 / Math.cos(x),
      (z) => z.cos().inverse(),
      (x) => new BigNumber(1).divide(x.cos())
    ),

  Float64Array: (a: Float64Array): Float64Array =>
    f64UnaryDispatched(a, 'sec', (x) => 1 / Math.cos(x)),
  'Array | Matrix': unaryCollection({ real: (x) => 1 / Math.cos(x), wasmKernel: 'sec' }),
}) as PublicSec;

/**
 * Cotangent function (1/tan)
 */
export const cot = mathTyped('cot', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: number): number => 1 / Math.tan(a),
  Complex: (a: Complex): Complex => a.tan().inverse(),
  BigNumber: (a: BigNumber): BigNumber => new BigNumber(1).divide(a.tan()),
  Unit: (a: UnitInstance): number | Complex | BigNumber =>
    trigFromAngleUnit(
      a,
      'cot',
      (x) => 1 / Math.tan(x),
      (z) => z.tan().inverse(),
      (x) => new BigNumber(1).divide(x.tan())
    ),

  Float64Array: (a: Float64Array): Float64Array =>
    f64UnaryDispatched(a, 'cot', (x) => 1 / Math.tan(x)),
  'Array | Matrix': unaryCollection({ real: (x) => 1 / Math.tan(x), wasmKernel: 'cot' }),
}) as PublicCot;

// =============================================================================
// Inverse Trigonometric Functions
// =============================================================================

/**
 * Arc sine (inverse sine)
 */
export const asin = mathTyped('asin', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: number): number | Complex => {
    if (staysRealUnitInterval(a)) return Math.asin(a);
    // A real argument past the cut x > 1 takes the side below the axis (imaginary part -0), the
    // convention of mathjs and of the previous native result; a Complex argument picks its side by
    // the sign of its zero imaginary part (C99 Annex G).
    return new Complex(a, a > 1 && a !== Infinity ? -0 : 0).asin();
  },
  Complex: (a: Complex): Complex => a.asin(),
  BigNumber: (a: BigNumber): BigNumber => a.asin(),

  // Values outside the real domain give NaN, as Math.asin does, on Float64Array.
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, Math.asin),
  'Array | Matrix': unaryCollection({ real: Math.asin, inRealDomain: staysRealUnitInterval }),
}) as PublicAsin;

/**
 * Arc cosine (inverse cosine)
 */
export const acos = mathTyped('acos', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: number): number | Complex => {
    if (staysRealUnitInterval(a)) return Math.acos(a);
    return new Complex(a, a > 1 && a !== Infinity ? -0 : 0).acos();
  },
  Complex: (a: Complex): Complex => a.acos(),
  BigNumber: (a: BigNumber): BigNumber => a.acos(),

  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, Math.acos),
  'Array | Matrix': unaryCollection({ real: Math.acos, inRealDomain: staysRealUnitInterval }),
}) as PublicAcos;

/**
 * Arc tangent (inverse tangent)
 */
export const atan = mathTyped('atan', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: number): number => Math.atan(a),
  Complex: (a: Complex): Complex => a.atan(),
  BigNumber: (a: BigNumber): BigNumber => a.atan(),

  Float64Array: (a: Float64Array): Float64Array => f64UnaryDispatched(a, 'atan', Math.atan),
  'Array | Matrix': unaryCollection({ real: Math.atan, wasmKernel: 'atan' }),
}) as PublicAtan;

/**
 * Arc tangent with two arguments (atan2)
 */
export const atan2 = mathTyped('atan2', {
  ...binaryRows(factoryAtan2),
  'number, number': (y: number, x: number) => Math.atan2(y, x),
  'BigNumber, BigNumber': (y: BigNumber, x: BigNumber): BigNumber => y.atan2(x),
});

/**
 * Arc cosecant
 */
export const acsc = mathTyped('acsc', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: number): number | Complex => acscReal(a),
  // At 0, asin(1/0) = asin(∞ + ∞i); elsewhere `acsc` stays finite where 1/a overflows.
  Complex: (a: Complex): Complex => (a.re === 0 && a.im === 0 ? a.inverse().asin() : a.acsc()),
  // BigNumber: acsc(a) = asin(1/a) — matches the forward csc's BigNumber path.
  BigNumber: (a: BigNumber): BigNumber => new BigNumber(1).divide(a).asin(),
  'Array | Matrix': unaryCollection({
    real: (x) => Math.asin(1 / x),
    inRealDomain: staysRealAbsAtLeastOne,
  }),
}) as PublicAcsc;

/**
 * Arc secant
 */
export const asec = mathTyped('asec', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: number): number | Complex => asecReal(a),
  Complex: (a: Complex): Complex => (a.re === 0 && a.im === 0 ? a.inverse().acos() : a.asec()),
  // BigNumber: asec(a) = acos(1/a).
  BigNumber: (a: BigNumber): BigNumber => new BigNumber(1).divide(a).acos(),
  'Array | Matrix': unaryCollection({
    real: (x) => Math.acos(1 / x),
    inRealDomain: staysRealAbsAtLeastOne,
  }),
}) as PublicAsec;

/**
 * Arc cotangent
 */
export const acot = mathTyped('acot', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: number): number => Math.atan(1 / a),
  Complex: (a: Complex): Complex => a.inverse().atan(),
  // BigNumber: acot(a) = atan(1/a).
  BigNumber: (a: BigNumber): BigNumber => new BigNumber(1).divide(a).atan(),
  'Array | Matrix': unaryCollection({ real: (x) => Math.atan(1 / x) }),
}) as PublicAcot;

// =============================================================================
// Inverse Hyperbolic Functions
// =============================================================================

/**
 * Inverse hyperbolic sine
 */
export const asinh = mathTyped('asinh', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: number): number => Math.asinh(a),
  Complex: (a: Complex): Complex => a.asinh(),
  BigNumber: (a: BigNumber): BigNumber => a.asinh(),

  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, Math.asinh),
  'Array | Matrix': unaryCollection({ real: Math.asinh }),
}) as PublicAsinh;

/**
 * Inverse hyperbolic cosine
 */
export const acosh = mathTyped('acosh', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: number): number | Complex => {
    if (staysRealAcosh(a)) return Math.acosh(a);
    // acosh(x + 0i) = acosh|x| + iπ for x ≤ −1, without the overflow of `x² − 1` (Hull et al.).
    return new Complex(a, 0).acosh();
  },
  Complex: (a: Complex): Complex => a.acosh(),
  BigNumber: (a: BigNumber): BigNumber => a.acosh(),

  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, Math.acosh),
  'Array | Matrix': unaryCollection({ real: Math.acosh, inRealDomain: staysRealAcosh }),
}) as PublicAcosh;

/**
 * Inverse hyperbolic tangent
 */
export const atanh = mathTyped('atanh', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: number): number | Complex => {
    if (staysRealUnitInterval(a)) return Math.atanh(a);
    return new Complex(a, a > 1 && a !== Infinity ? -0 : 0).atanh();
  },
  Complex: (a: Complex): Complex => a.atanh(),
  BigNumber: (a: BigNumber): BigNumber => a.atanh(),

  Float64Array: (a: Float64Array): Float64Array => f64UnaryDispatched(a, 'atanh', Math.atanh),
  'Array | Matrix': unaryCollection({
    real: Math.atanh,
    wasmKernel: 'atanh',
    inRealDomain: staysRealUnitInterval,
  }),
}) as PublicAtanh;

// =============================================================================
// Utility Functions
// =============================================================================

const toRadiansScalar = (deg: number): number => (deg * Math.PI) / 180;
const toDegreesScalar = (rad: number): number => (rad * 180) / Math.PI;

/**
 * Convert degrees to radians.
 *
 * Supports `number`, `Fraction`, `Float64Array`, nested `Array`, and `Matrix` inputs.
 */
export const toRadians: RealVariantCallable = /* @__PURE__ */ mathTyped('toRadians', {
  ...fractionAsNumberRow(),
  number: toRadiansScalar,
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, toRadiansScalar),
  'Array | Matrix': unaryCollection({ real: toRadiansScalar }),
}) as RealVariantCallable;

/**
 * Convert radians to degrees.
 *
 * Supports `number`, `Fraction`, `Float64Array`, nested `Array`, and `Matrix` inputs.
 */
export const toDegrees: RealVariantCallable = /* @__PURE__ */ mathTyped('toDegrees', {
  ...fractionAsNumberRow(),
  number: toDegreesScalar,
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, toDegreesScalar),
  'Array | Matrix': unaryCollection({ real: toDegreesScalar }),
}) as RealVariantCallable;

/**
 * Hypotenuse (sqrt(a^2 + b^2)) without intermediate overflow
 */
export const hypot = mathTyped('hypot', {
  number: (a: number) => Math.abs(a),
  BigNumber: (a: BigNumber) => a.abs(),
  // One row per arity takes every mix of numbers and BigNumbers, so a BigNumber in any position
  // keeps a BigNumber result at the configured precision (#1043, #1259). Separate rows per type
  // let dispatch convert a BigNumber to a number for three or more arguments.
  'number | BigNumber, number | BigNumber': (a: number | BigNumber, b: number | BigNumber) =>
    typeof a === 'number' && typeof b === 'number' ? Math.hypot(a, b) : bigHypot([a, b]),
  'number | BigNumber, number | BigNumber, ...number | BigNumber': (
    a: number | BigNumber,
    b: number | BigNumber,
    rest: (number | BigNumber)[]
  ) => {
    const xs = [a, b, ...rest];
    return xs.every((x) => typeof x === 'number') ? hypotList(xs as number[]) : bigHypot(xs);
  },
  // An array or a matrix counts all of its entries, as in mathjs.
  'Array | Matrix': (input: unknown[] | { toArray(): unknown }) => {
    const arr = (Array.isArray(input) ? input : (input.toArray() as unknown[])).flat(Infinity);
    return arr.every((x) => typeof x === 'number') ? hypotList(arr as number[]) : bigHypot(arr);
  },
});

/** `sqrt(Σ x²)` over BigNumber (or number) values, at the configured precision (scaled, #1255). */
function bigHypot(xs: readonly unknown[]): BigNumber {
  return scaledBigHypot(checkedRealList(xs));
}

function checkedRealList(xs: readonly unknown[]): (number | BigNumber)[] {
  // A bigint or a Fraction entry is read as the BigNumber it equals, as the scalar rows do
  // through the conversion (`hypot(3n, 4n, 5n)` is a BigNumber): a bigint array threw (#1878).
  return xs.map((x) => {
    if (typeof x === 'number' || x instanceof BigNumber) return x;
    if (typeof x === 'bigint') return new BigNumber(x);
    if (isFraction(x)) return BigNumber.fromFraction(x);
    throw new TypeError('hypot: expects number, BigNumber, bigint or Fraction values');
  });
}

// =============================================================================
// Export all functions
// =============================================================================

export const typedTrigonometry = {
  // Basic
  sin,
  cos,
  tan,
  csc,
  sec,
  cot,

  // Degree-based forward
  sind,
  cosd,
  tand,
  cotd,
  secd,
  cscd,

  // Pi-scaled
  sinpi,
  cospi,

  // Inverse
  asin,
  acos,
  atan,
  atan2,
  acsc,
  asec,
  acot,

  // Degree-based inverse
  asind,
  acosd,
  atand,
  acotd,
  asecd,
  acscd,
  atan2d,

  // Inverse hyperbolic
  asinh,
  acosh,
  atanh,

  // Coordinate conversions
  cart2pol,
  pol2cart,
  cart2sph,
  sph2cart,

  // Special variants & angle formats
  gudermannian,
  inverseGudermannian,
  haversineFn,
  inverseHaversine,
  dmsList,
  fromDMS,
  sincUnnormalized,

  // Utility
  toRadians,
  toDegrees,
  hypot,
};
