/**
 * Degree-based and pi-scaled trigonometric functions.
 *
 * Implements the MATLAB / Mathematica degree-based trigonometric family
 * (`sind`, `cosd`, `tand`, `cotd`, `secd`, `cscd`, `asind`, `acosd`, `atand`,
 * `acotd`, `asecd`, `acscd`, `atan2d`) with exact argument reduction modulo 360°,
 * and the pi-scaled functions (`sinpi`, `cospi`) backed by exact reduction kernels
 * from `@danielsimonjr/mathts-core/special`.
 *
 * @packageDocumentation
 */

import { Complex, mathTyped, type Fraction } from '@danielsimonjr/mathts-core';
import { cosPiScalar, sinPiScalar } from '@danielsimonjr/mathts-core/special';
import type { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  f64Unary,
  fractionAsNumberRow,
  unaryCollection,
  type ElementwiseLeaf,
  type NumberTypedArray,
} from '@danielsimonjr/mathts-matrix/internal';

import {
  acscReal,
  asecReal,
  staysRealAbsAtLeastOne,
  staysRealUnitInterval,
} from './complex-promotion.js';
import { mapBinaryScalarOp, type TrigMatrix } from './collection-map.js';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/** Real-valued unary trigonometric callable supporting scalars, typed arrays, arrays, and matrices. */
export interface RealTrigCallable {
  (x: number): number;
  (x: Complex): Complex;
  (x: Fraction): number;
  (x: NumberTypedArray): Float64Array;
  (x: number[]): number[];
  (x: number[][]): number[][];
  (x: readonly ElementwiseLeaf[]): unknown[];
  (x: DenseMatrix): DenseMatrix;
  (x: SparseMatrix): SparseMatrix;
  (x: TrigMatrix): TrigMatrix;
  (x: unknown): unknown;
  readonly name: string;
  readonly signatures: Readonly<Record<string, (...args: readonly unknown[]) => unknown>>;
}

/** Inverse trigonometric callable that promotes real out-of-domain inputs to Complex unless predictable. */
export interface InverseRealTrigCallable {
  (x: number): number | Complex;
  (x: Complex): Complex;
  (x: Fraction): number | Complex;
  (x: NumberTypedArray): Float64Array;
  (x: number[]): (number | Complex)[];
  (x: number[][]): (number | Complex)[][];
  (x: readonly ElementwiseLeaf[]): unknown[];
  (x: DenseMatrix): DenseMatrix | (number | Complex)[][];
  (x: SparseMatrix): SparseMatrix | (number | Complex)[][];
  (x: TrigMatrix): unknown;
  (x: unknown): unknown;
  readonly name: string;
  readonly signatures: Readonly<Record<string, (...args: readonly unknown[]) => unknown>>;
}

/** Two-argument four-quadrant arctangent in degrees callable. */
export interface Atan2dCallable {
  (y: number, x: number): number;
  (y: Float64Array, x: Float64Array | number): Float64Array;
  (y: number, x: Float64Array): Float64Array;
  (y: number[], x: number[] | number): number[];
  (y: number, x: number[]): number[];
  (y: number[][], x: number[][] | number): number[][];
  (y: number, x: number[][]): number[][];
  (y: DenseMatrix, x: DenseMatrix | number): DenseMatrix;
  (y: number, x: DenseMatrix): DenseMatrix;
  (y: SparseMatrix, x: SparseMatrix | number): SparseMatrix;
  (y: number, x: SparseMatrix): SparseMatrix;
  (y: unknown, x: unknown): unknown;
  readonly name: string;
  readonly signatures: Readonly<Record<string, (...args: readonly unknown[]) => unknown>>;
}

// =============================================================================
// Exact Scalar Kernels (Modulo 360° / Exact Pi-Scaling)
// =============================================================================

/**
 * Exact sine of an angle in degrees.
 *
 * Uses IEEE-754 exact `x % 360` and Sterbenz-exact quadrant shifts before scaling
 * to radians, guaranteeing exact values at all multiples of 30°, 45°, 90°, 180°, 270°, 360°.
 */
function sindScalar(x: number): number {
  if (!Number.isFinite(x)) return NaN;
  if (x === 0) return x;
  let r = x % 360;
  if (r > 180) r -= 360;
  else if (r <= -180) r += 360;
  if (r === 0 || r === 180) return 0;
  const sign = r < 0 ? -1 : 1;
  let a = Math.abs(r);
  if (a > 90) a = 180 - a;
  if (a === 30) return sign * 0.5;
  if (a === 45) return sign * Math.SQRT1_2;
  if (a === 90) return sign;
  return a < 45 ? sign * Math.sin(a * DEG2RAD) : sign * Math.cos((90 - a) * DEG2RAD);
}

/**
 * Exact cosine of an angle in degrees.
 *
 * Uses IEEE-754 exact `|x % 360|` and Sterbenz-exact quadrant shifts, guaranteeing
 * exact `0` at odd multiples of 90°, exact `±0.5` at 60°/120°/240°/300°, and exact `±1` at 0°/180°.
 */
function cosdScalar(x: number): number {
  if (!Number.isFinite(x)) return NaN;
  let a = Math.abs(x % 360);
  if (a > 180) a = 360 - a;
  if (a === 0) return 1;
  if (a === 45) return Math.SQRT1_2;
  if (a === 60) return 0.5;
  if (a === 90) return 0;
  if (a === 120) return -0.5;
  if (a === 135) return -Math.SQRT1_2;
  if (a === 180) return -1;
  if (a < 45) return Math.cos(a * DEG2RAD);
  if (a < 90) return Math.sin((90 - a) * DEG2RAD);
  if (a < 135) return -Math.sin((a - 90) * DEG2RAD);
  return -Math.cos((180 - a) * DEG2RAD);
}

/**
 * Exact tangent of an angle in degrees (MATLAB convention).
 *
 * Returns exact `0` at multiples of 180°, exact `±1` at odd multiples of 45°,
 * `+Infinity` at `90 + 360k`, and `-Infinity` at `-90 + 360k` (e.g. `-90`, `270`).
 */
function tandScalar(x: number): number {
  if (!Number.isFinite(x)) return NaN;
  if (x === 0) return x;
  let r = x % 360;
  if (r > 180) r -= 360;
  else if (r <= -180) r += 360;
  if (r === 0 || r === 180) return 0;
  if (r === 90) return Infinity;
  if (r === -90) return -Infinity;
  if (r > 90) r -= 180;
  else if (r < -90) r += 180;
  const sign = r < 0 ? -1 : 1;
  const a = Math.abs(r);
  if (a === 45) return sign;
  return a < 45 ? sign * Math.tan(a * DEG2RAD) : sign / Math.tan((90 - a) * DEG2RAD);
}

/**
 * Exact cotangent of an angle in degrees (MATLAB convention).
 *
 * Returns exact `0` at odd multiples of 90°, exact `±1` at odd multiples of 45°,
 * `+Infinity` at `0 + 360k` (`-Infinity` at `-0`), and `-Infinity` at `180 + 360k`.
 */
function cotdScalar(x: number): number {
  if (!Number.isFinite(x)) return NaN;
  if (x === 0) return Object.is(x, -0) ? -Infinity : Infinity;
  let r = x % 360;
  if (r > 180) r -= 360;
  else if (r <= -180) r += 360;
  if (r === 0) return Infinity;
  if (r === 180) return -Infinity;
  if (r === 90 || r === -90) return 0;
  if (r > 90) r -= 180;
  else if (r < -90) r += 180;
  const sign = r < 0 ? -1 : 1;
  const a = Math.abs(r);
  if (a === 45) return sign;
  return a < 45 ? sign / Math.tan(a * DEG2RAD) : sign * Math.tan((90 - a) * DEG2RAD);
}

/** Exact secant of an angle in degrees: `1 / cosd(x)`. */
function secdScalar(x: number): number {
  return 1 / cosdScalar(x);
}

/** Exact cosecant of an angle in degrees: `1 / sind(x)`. */
function cscdScalar(x: number): number {
  return 1 / sindScalar(x);
}

/** Real inverse sine in degrees, exact at `0`, `±0.5`, `±1`. */
function asindReal(x: number): number {
  if (x === 0) return x;
  if (x === 0.5) return 30;
  if (x === -0.5) return -30;
  if (x === 1) return 90;
  if (x === -1) return -90;
  return Math.asin(x) * RAD2DEG;
}

/** Real inverse cosine in degrees, exact at `0`, `±0.5`, `±1`. */
function acosdReal(x: number): number {
  if (x === 1) return 0;
  if (x === 0.5) return 60;
  if (x === 0) return 90;
  if (x === -0.5) return 120;
  if (x === -1) return 180;
  return Math.acos(x) * RAD2DEG;
}

/** Real inverse tangent in degrees, exact at `0`, `±1`, `±Infinity`. */
function atandReal(x: number): number {
  if (x === 0) return x;
  if (x === 1) return 45;
  if (x === -1) return -45;
  if (x === Infinity) return 90;
  if (x === -Infinity) return -90;
  return Math.atan(x) * RAD2DEG;
}

/** Real inverse cotangent in degrees (`(-90, 90]`, MATLAB / Mathematica convention). */
function acotdReal(x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x === 0) return Object.is(x, -0) ? -90 : 90;
  if (x === 1) return 45;
  if (x === -1) return -45;
  if (!Number.isFinite(x)) return 0;
  return Math.atan(1 / x) * RAD2DEG;
}

/** Real inverse secant in degrees (`[0, 180]`), exact at `±1`, `±2`, `±Infinity`. */
function asecdReal(x: number): number {
  if (x === 1) return 0;
  if (x === 2) return 60;
  if (x === -2) return 120;
  if (x === -1) return 180;
  if (x === Infinity || x === -Infinity) return 90;
  return Math.acos(1 / x) * RAD2DEG;
}

/** Real inverse cosecant in degrees (`[-90, 90]`), exact at `±1`, `±2`, `±Infinity`. */
function acscdReal(x: number): number {
  if (x === 1) return 90;
  if (x === 2) return 30;
  if (x === -2) return -30;
  if (x === -1) return -90;
  if (x === Infinity || x === -Infinity) return 0;
  return Math.asin(1 / x) * RAD2DEG;
}

/**
 * Exact four-quadrant inverse tangent in degrees (`[-180, 180]`).
 *
 * Guarantees exact axis and diagonal values: `atan2d(1, 1) === 45`, `atan2d(0, -1) === 180`,
 * `atan2d(-0, -1) === -180`, `atan2d(1, 0) === 90`, `atan2d(-1, 0) === -90`.
 */
function atan2dScalar(y: number, x: number): number {
  if (Number.isNaN(y) || Number.isNaN(x)) return NaN;
  if (y === 0) {
    const negY = Object.is(y, -0);
    const negX = x < 0 || Object.is(x, -0);
    if (negX) return negY ? -180 : 180;
    return negY ? -0 : 0;
  }
  if (x === 0) return y > 0 ? 90 : -90;
  if (!Number.isFinite(y)) {
    if (x === Infinity) return y > 0 ? 45 : -45;
    if (x === -Infinity) return y > 0 ? 135 : -135;
    return y > 0 ? 90 : -90;
  }
  if (!Number.isFinite(x)) {
    if (x === Infinity) return y > 0 ? 0 : -0;
    return y > 0 ? 180 : -180;
  }
  if (Math.abs(y) === Math.abs(x)) {
    if (x > 0) return y > 0 ? 45 : -45;
    return y > 0 ? 135 : -135;
  }
  return Math.atan2(y, x) * RAD2DEG;
}

/** Exact `sin(pi * x)` preserving `-0` at `-0`. */
function sinpiReal(x: number): number {
  if (x === 0) return x;
  return sinPiScalar(x);
}

/** Complex `sin(pi * z)` using exact real reduction on the real part. */
function sinpiComplex(z: Complex): Complex {
  const s = sinpiReal(z.re);
  if (z.im === 0) return new Complex(s, 0);
  const c = cosPiScalar(z.re);
  const py = Math.PI * z.im;
  return new Complex(s * Math.cosh(py), c * Math.sinh(py));
}

/** Complex `cos(pi * z)` using exact real reduction on the real part. */
function cospiComplex(z: Complex): Complex {
  const c = cosPiScalar(z.re);
  if (z.im === 0) return new Complex(c, 0);
  const s = sinpiReal(z.re);
  const py = Math.PI * z.im;
  return new Complex(c * Math.cosh(py), -s * Math.sinh(py));
}

/** Complex degree forward helpers using exact reduction on the real part. */
function sindComplex(z: Complex): Complex {
  const s = sindScalar(z.re);
  if (z.im === 0) return new Complex(s, 0);
  const c = cosdScalar(z.re);
  const yr = z.im * DEG2RAD;
  return new Complex(s * Math.cosh(yr), c * Math.sinh(yr));
}

function cosdComplex(z: Complex): Complex {
  const c = cosdScalar(z.re);
  if (z.im === 0) return new Complex(c, 0);
  const s = sindScalar(z.re);
  const yr = z.im * DEG2RAD;
  return new Complex(c * Math.cosh(yr), -s * Math.sinh(yr));
}

/** Scale a Complex value by a real constant `k`. */
function scaleComplex(z: Complex, k: number): Complex {
  return new Complex(z.re * k, z.im * k);
}

// =============================================================================
// Public Degree-Based Forward Trigonometric Functions
// =============================================================================

/**
 * Sine of an angle in degrees (MATLAB `sind` / Mathematica `SinDegrees`).
 *
 * Reduces the argument modulo 360° in exact floating-point arithmetic before
 * converting to radians, giving exact values at `0`, `30`, `90`, `180`, `270`, `360`.
 *
 * @param x - Angle(s) in degrees (`number`, `Complex`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns Sine of `x`
 */
export const sind: RealTrigCallable = /* @__PURE__ */ mathTyped('sind', {
  ...fractionAsNumberRow(),
  number: sindScalar,
  Complex: sindComplex,
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, sindScalar),
  'Array | Matrix': unaryCollection({ real: sindScalar }),
}) as RealTrigCallable;

/**
 * Cosine of an angle in degrees (MATLAB `cosd` / Mathematica `CosDegrees`).
 *
 * Reduces the argument modulo 360° in exact floating-point arithmetic, giving
 * exact values at `0`, `60`, `90`, `120`, `180`, `270`, `360`.
 *
 * @param x - Angle(s) in degrees (`number`, `Complex`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns Cosine of `x`
 */
export const cosd: RealTrigCallable = /* @__PURE__ */ mathTyped('cosd', {
  ...fractionAsNumberRow(),
  number: cosdScalar,
  Complex: cosdComplex,
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, cosdScalar),
  'Array | Matrix': unaryCollection({ real: cosdScalar }),
}) as RealTrigCallable;

/**
 * Tangent of an angle in degrees (MATLAB `tand` / Mathematica `TanDegrees`).
 *
 * Returns exact `0` at multiples of 180°, exact `±1` at odd multiples of 45°,
 * `+Infinity` at `90 + 360k`, and `-Infinity` at `-90 + 360k`.
 *
 * @param x - Angle(s) in degrees (`number`, `Complex`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns Tangent of `x`
 */
export const tand: RealTrigCallable = /* @__PURE__ */ mathTyped('tand', {
  ...fractionAsNumberRow(),
  number: tandScalar,
  Complex: (z: Complex): Complex => sindComplex(z).divide(cosdComplex(z)),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, tandScalar),
  'Array | Matrix': unaryCollection({ real: tandScalar }),
}) as RealTrigCallable;

/**
 * Cotangent of an angle in degrees (MATLAB `cotd` / Mathematica `CotDegrees`).
 *
 * Returns exact `0` at odd multiples of 90°, exact `±1` at odd multiples of 45°,
 * `+Infinity` at `0 + 360k`, and `-Infinity` at `180 + 360k`.
 *
 * @param x - Angle(s) in degrees (`number`, `Complex`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns Cotangent of `x`
 */
export const cotd: RealTrigCallable = /* @__PURE__ */ mathTyped('cotd', {
  ...fractionAsNumberRow(),
  number: cotdScalar,
  Complex: (z: Complex): Complex => cosdComplex(z).divide(sindComplex(z)),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, cotdScalar),
  'Array | Matrix': unaryCollection({ real: cotdScalar }),
}) as RealTrigCallable;

/**
 * Secant of an angle in degrees (MATLAB `secd` / Mathematica `SecDegrees`).
 *
 * Computed as `1 / cosd(x)`, returning exact `2` at `60°`, `Infinity` at `90°` and `270°`,
 * and `-1` at `180°`.
 *
 * @param x - Angle(s) in degrees (`number`, `Complex`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns Secant of `x`
 */
export const secd: RealTrigCallable = /* @__PURE__ */ mathTyped('secd', {
  ...fractionAsNumberRow(),
  number: secdScalar,
  Complex: (z: Complex): Complex => cosdComplex(z).inverse(),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, secdScalar),
  'Array | Matrix': unaryCollection({ real: secdScalar }),
}) as RealTrigCallable;

/**
 * Cosecant of an angle in degrees (MATLAB `cscd` / Mathematica `CscDegrees`).
 *
 * Computed as `1 / sind(x)`, returning exact `2` at `30°`, `1` at `90°`,
 * `Infinity` at `0°` and `180°`, and `-1` at `270°`.
 *
 * @param x - Angle(s) in degrees (`number`, `Complex`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns Cosecant of `x`
 */
export const cscd: RealTrigCallable = /* @__PURE__ */ mathTyped('cscd', {
  ...fractionAsNumberRow(),
  number: cscdScalar,
  Complex: (z: Complex): Complex => sindComplex(z).inverse(),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, cscdScalar),
  'Array | Matrix': unaryCollection({ real: cscdScalar }),
}) as RealTrigCallable;

// =============================================================================
// Public Degree-Based Inverse Trigonometric Functions
// =============================================================================

/**
 * Inverse sine in degrees (MATLAB `asind` / Mathematica `ArcSinDegrees`).
 *
 * Real inputs in `[-1, 1]` return values in `[-90, 90]` with exact results at `0`, `±0.5`, `±1`.
 * Real inputs with `|x| > 1` promote to `Complex` unless `predictable` config is enabled;
 * `Float64Array` inputs return `NaN` outside `[-1, 1]`.
 *
 * @param x - Sine value(s) (`number`, `Complex`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns Angle(s) in degrees
 */
export const asind: InverseRealTrigCallable = /* @__PURE__ */ mathTyped('asind', {
  ...fractionAsNumberRow(),
  number: (a: number): number | Complex => {
    if (staysRealUnitInterval(a)) return asindReal(a);
    return scaleComplex(new Complex(a, a > 1 && a !== Infinity ? -0 : 0).asin(), RAD2DEG);
  },
  Complex: (z: Complex): Complex => scaleComplex(z.asin(), RAD2DEG),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, asindReal),
  'Array | Matrix': unaryCollection({ real: asindReal, inRealDomain: staysRealUnitInterval }),
}) as InverseRealTrigCallable;

/**
 * Inverse cosine in degrees (MATLAB `acosd` / Mathematica `ArcCosDegrees`).
 *
 * Real inputs in `[-1, 1]` return values in `[0, 180]` with exact results at `0`, `±0.5`, `±1`.
 * Real inputs with `|x| > 1` promote to `Complex` unless `predictable` config is enabled;
 * `Float64Array` inputs return `NaN` outside `[-1, 1]`.
 *
 * @param x - Cosine value(s) (`number`, `Complex`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns Angle(s) in degrees
 */
export const acosd: InverseRealTrigCallable = /* @__PURE__ */ mathTyped('acosd', {
  ...fractionAsNumberRow(),
  number: (a: number): number | Complex => {
    if (staysRealUnitInterval(a)) return acosdReal(a);
    return scaleComplex(new Complex(a, a > 1 && a !== Infinity ? -0 : 0).acos(), RAD2DEG);
  },
  Complex: (z: Complex): Complex => scaleComplex(z.acos(), RAD2DEG),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, acosdReal),
  'Array | Matrix': unaryCollection({ real: acosdReal, inRealDomain: staysRealUnitInterval }),
}) as InverseRealTrigCallable;

/**
 * Inverse tangent in degrees (MATLAB `atand` / Mathematica `ArcTanDegrees`).
 *
 * Real inputs return values in `[-90, 90]` with exact results at `0`, `±1`, and `±Infinity`.
 *
 * @param x - Tangent value(s) (`number`, `Complex`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns Angle(s) in degrees
 */
export const atand: RealTrigCallable = /* @__PURE__ */ mathTyped('atand', {
  ...fractionAsNumberRow(),
  number: atandReal,
  Complex: (z: Complex): Complex => scaleComplex(z.atan(), RAD2DEG),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, atandReal),
  'Array | Matrix': unaryCollection({ real: atandReal }),
}) as RealTrigCallable;

/**
 * Inverse cotangent in degrees (MATLAB `acotd` / Mathematica `ArcCotDegrees`).
 *
 * Real inputs return values in `[-90, 90]` with `acotd(0) = 90`, `acotd(±1) = ±45`,
 * and `acotd(±Infinity) = 0`.
 *
 * @param x - Cotangent value(s) (`number`, `Complex`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns Angle(s) in degrees
 */
export const acotd: RealTrigCallable = /* @__PURE__ */ mathTyped('acotd', {
  ...fractionAsNumberRow(),
  number: acotdReal,
  Complex: (z: Complex): Complex => scaleComplex(z.inverse().atan(), RAD2DEG),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, acotdReal),
  'Array | Matrix': unaryCollection({ real: acotdReal }),
}) as RealTrigCallable;

/**
 * Inverse secant in degrees (MATLAB `asecd` / Mathematica `ArcSecDegrees`).
 *
 * Real inputs with `|x| >= 1` return values in `[0, 180]` with exact results at `±1`, `±2`, `±Infinity`.
 * Real inputs with `|x| < 1` promote to `Complex` unless `predictable` config is enabled;
 * `Float64Array` inputs return `NaN` for `|x| < 1`.
 *
 * @param x - Secant value(s) (`number`, `Complex`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns Angle(s) in degrees
 */
export const asecd: InverseRealTrigCallable = /* @__PURE__ */ mathTyped('asecd', {
  ...fractionAsNumberRow(),
  number: (a: number): number | Complex => {
    if (staysRealAbsAtLeastOne(a)) return asecdReal(a);
    const c = asecReal(a);
    return c instanceof Complex ? scaleComplex(c, RAD2DEG) : c * RAD2DEG;
  },
  Complex: (z: Complex): Complex =>
    scaleComplex(z.re === 0 && z.im === 0 ? z.inverse().acos() : z.asec(), RAD2DEG),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, asecdReal),
  'Array | Matrix': unaryCollection({ real: asecdReal, inRealDomain: staysRealAbsAtLeastOne }),
}) as InverseRealTrigCallable;

/**
 * Inverse cosecant in degrees (MATLAB `acscd` / Mathematica `ArcCscDegrees`).
 *
 * Real inputs with `|x| >= 1` return values in `[-90, 90]` with exact results at `±1`, `±2`, `±Infinity`.
 * Real inputs with `|x| < 1` promote to `Complex` unless `predictable` config is enabled;
 * `Float64Array` inputs return `NaN` for `|x| < 1`.
 *
 * @param x - Cosecant value(s) (`number`, `Complex`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns Angle(s) in degrees
 */
export const acscd: InverseRealTrigCallable = /* @__PURE__ */ mathTyped('acscd', {
  ...fractionAsNumberRow(),
  number: (a: number): number | Complex => {
    if (staysRealAbsAtLeastOne(a)) return acscdReal(a);
    const c = acscReal(a);
    return c instanceof Complex ? scaleComplex(c, RAD2DEG) : c * RAD2DEG;
  },
  Complex: (z: Complex): Complex =>
    scaleComplex(z.re === 0 && z.im === 0 ? z.inverse().asin() : z.acsc(), RAD2DEG),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, acscdReal),
  'Array | Matrix': unaryCollection({ real: acscdReal, inRealDomain: staysRealAbsAtLeastOne }),
}) as InverseRealTrigCallable;

/**
 * Four-quadrant inverse tangent in degrees (MATLAB `atan2d`).
 *
 * Returns the angle in `[-180, 180]` between the positive x-axis and the point `(x, y)`,
 * with exact values on the coordinate axes and diagonals (`atan2d(1, 1) === 45`,
 * `atan2d(0, -1) === 180`, `atan2d(-0, -1) === -180`). Supports scalar broadcasting
 * across `Array`, `Float64Array`, and `Matrix` inputs.
 *
 * @param y - Vertical coordinate(s)
 * @param x - Horizontal coordinate(s)
 * @returns Angle(s) in degrees in `[-180, 180]`
 */
export const atan2d: Atan2dCallable = /* @__PURE__ */ mathTyped('atan2d', {
  'number, number': atan2dScalar,
  'Float64Array, Float64Array | number': (y: Float64Array, x: Float64Array | number) =>
    mapBinaryScalarOp('atan2d', y, x, atan2dScalar),
  'number, Float64Array': (y: number, x: Float64Array) =>
    mapBinaryScalarOp('atan2d', y, x, atan2dScalar),
  'Array | Matrix, Array | Matrix | number': (y: unknown, x: unknown) =>
    mapBinaryScalarOp('atan2d', y, x, atan2dScalar),
  'number, Array | Matrix': (y: number, x: unknown) =>
    mapBinaryScalarOp('atan2d', y, x, atan2dScalar),
}) as Atan2dCallable;

// =============================================================================
// Pi-Scaled Trigonometric Functions
// =============================================================================

/**
 * Computes `sin(pi * x)` accurately without rounding error near integers (MATLAB `sinpi`).
 *
 * Reuses the exact reduction kernel `sinPiScalar` from `@danielsimonjr/mathts-core/special`:
 * exact `0` at every integer (`-0` at `-0`) and exact `±1` at every half-integer.
 *
 * @param x - Input value(s) (`number`, `Complex`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns `sin(pi * x)`
 */
export const sinpi: RealTrigCallable = /* @__PURE__ */ mathTyped('sinpi', {
  ...fractionAsNumberRow(),
  number: sinpiReal,
  Complex: sinpiComplex,
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, sinpiReal),
  'Array | Matrix': unaryCollection({ real: sinpiReal }),
}) as RealTrigCallable;

/**
 * Computes `cos(pi * x)` accurately without rounding error near half-integers (MATLAB `cospi`).
 *
 * Reuses the exact reduction kernel `cosPiScalar` from `@danielsimonjr/mathts-core/special`:
 * exact `0` at every half-integer and exact `±1` at every integer.
 *
 * @param x - Input value(s) (`number`, `Complex`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns `cos(pi * x)`
 */
export const cospi: RealTrigCallable = /* @__PURE__ */ mathTyped('cospi', {
  ...fractionAsNumberRow(),
  number: cosPiScalar,
  Complex: cospiComplex,
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, cosPiScalar),
  'Array | Matrix': unaryCollection({ real: cosPiScalar }),
}) as RealTrigCallable;
