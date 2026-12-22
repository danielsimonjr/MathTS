/**
 * Special trigonometric variants and angle-format conversions.
 *
 * Implements Mathematica and Mathcad trigonometric variants:
 * - `gudermannian` and `inverseGudermannian`
 * - `haversineFn` (`sin(z/2)^2`) and `inverseHaversine` (distinct from geodesic `haversine`)
 * - `dmsList` and `fromDMS` (degrees-minutes-seconds conversions)
 * - `sincUnnormalized` (`sin(x)/x`, distinct from normalized `sinc`)
 *
 * @packageDocumentation
 */

import { Complex, mathTyped, type Fraction } from '@danielsimonjr/mathts-core';
import { cxDiv, cxIsFinite, cxIsNaN, cxSin } from '@danielsimonjr/mathts-core/special';
import type { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  f64Unary,
  fractionAsNumberRow,
  unaryCollection,
  vectorMatrixEntries,
  type ElementwiseLeaf,
  type NumberTypedArray,
} from '@danielsimonjr/mathts-matrix/internal';

import { isTrigMatrix, type TrigMatrix } from './collection-map.js';

const HALF_PI = Math.PI / 2;

/** Real-valued unary special trigonometric variant callable. */
export interface RealVariantCallable {
  (x: number): number;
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

/** Real- and complex-valued unary callable for `sincUnnormalized`. */
export interface SincUnnormalizedCallable extends RealVariantCallable {
  (x: Complex): Complex;
}

/** Degrees-minutes-seconds triple `[degrees, minutes, seconds]` returned by `dmsList`. */
export type DMSTriple = [number, number, number];

/** Accepted input forms for `fromDMS`: decimal scalar, DMS tuple/array/vector, or DMS string. */
export type DMSInput = number | readonly number[] | Float64Array | TrigMatrix | string;

// =============================================================================
// Scalar Kernels
// =============================================================================

/**
 * Gudermannian function `gd(x) = atan(sinh(x))` without overflow for large `|x|`.
 *
 * For `|x| >= 40`, `pi/2 - gd(|x|) < 8.5e-18 < 0.04 ulp(pi/2)`, so returning `±pi/2`
 * is exact in IEEE-754 double precision and avoids `sinh` overflow.
 */
function gudermannianScalar(x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (Math.abs(x) >= 40) return x > 0 ? HALF_PI : -HALF_PI;
  return Math.atan(Math.sinh(x));
}

/**
 * Inverse Gudermannian function `gd^{-1}(x) = asinh(tan(x))` on `[-pi/2, pi/2]`.
 *
 * Returns `±Infinity` at `±pi/2` and `NaN` for `|x| > pi/2` or non-finite input.
 */
function inverseGudermannianScalar(x: number): number {
  if (Number.isNaN(x)) return NaN;
  const ax = Math.abs(x);
  if (ax === HALF_PI) return x > 0 ? Infinity : -Infinity;
  if (ax > HALF_PI) return NaN;
  return Math.asinh(Math.tan(x));
}

/**
 * Haversine function `hav(z) = sin(z / 2)^2`, accurate near `z = 0` without cancellation.
 */
function haversineFnScalar(z: number): number {
  const s = Math.sin(z / 2);
  return s * s;
}

/**
 * Inverse haversine function `hav^{-1}(y) = 2 * asin(sqrt(y))` on `[0, 1]`.
 *
 * Uses `2 * acos(sqrt(1 - y))` for `y > 0.5` to preserve full precision near `y = 1`.
 */
function inverseHaversineScalar(y: number): number {
  if (Number.isNaN(y) || y < 0 || y > 1) return NaN;
  if (y === 0) return 0;
  if (y === 1) return Math.PI;
  if (y > 0.5) return 2 * Math.acos(Math.sqrt(1 - y));
  return 2 * Math.asin(Math.sqrt(y));
}

/**
 * Unnormalized sinc function `sin(x) / x` with `sincUnnormalized(0) = 1` and limit `0` at `±Infinity`.
 */
function sincUnnormalizedScalar(x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x === 0) return 1;
  if (!Number.isFinite(x)) return 0;
  if (Math.abs(x) < 1e-4) {
    const x2 = x * x;
    return 1 - x2 / 6 + (x2 * x2) / 120;
  }
  return Math.sin(x) / x;
}

/**
 * Complex unnormalized sinc function `sin(z) / z` with `sincUnnormalized(0) = 1`.
 */
function sincUnnormalizedComplex(z: Complex): Complex {
  const c = { re: z.re, im: z.im };
  if (cxIsNaN(c)) return new Complex(NaN, NaN);
  if (c.re === 0 && c.im === 0) return new Complex(1, 0);
  if (!cxIsFinite(c)) {
    if (c.im === 0) return new Complex(0, 0);
    return new Complex(NaN, NaN);
  }
  const r = cxDiv(cxSin(c), c);
  return new Complex(r.re, r.im);
}

// =============================================================================
// Public Variant Functions
// =============================================================================

/**
 * Gudermannian function `gd(x) = 2 * atan(tanh(x / 2)) = atan(sinh(x))`
 * (Mathematica `Gudermannian`).
 *
 * Maps `(-Infinity, Infinity)` onto `(-pi/2, pi/2)` without overflow for large `|x|`,
 * with `gudermannian(±Infinity) = ±pi/2`.
 *
 * @param x - Real input value(s) (`number`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns `gd(x)` in radians
 */
export const gudermannian: RealVariantCallable = /* @__PURE__ */ mathTyped('gudermannian', {
  ...fractionAsNumberRow(),
  number: gudermannianScalar,
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, gudermannianScalar),
  'Array | Matrix': unaryCollection({ real: gudermannianScalar }),
}) as RealVariantCallable;

/**
 * Inverse Gudermannian function `gd^{-1}(x) = asinh(tan(x))`
 * (Mathematica `InverseGudermannian`).
 *
 * Maps `(-pi/2, pi/2)` onto `(-Infinity, Infinity)`, returning `±Infinity` at `±pi/2`
 * and `NaN` for `|x| > pi/2`.
 *
 * @param x - Real angle(s) in radians in `[-pi/2, pi/2]`
 * @returns `gd^{-1}(x)`
 */
export const inverseGudermannian: RealVariantCallable = /* @__PURE__ */ mathTyped(
  'inverseGudermannian',
  {
    ...fractionAsNumberRow(),
    number: inverseGudermannianScalar,
    Float64Array: (a: Float64Array): Float64Array => f64Unary(a, inverseGudermannianScalar),
    'Array | Matrix': unaryCollection({ real: inverseGudermannianScalar }),
  }
) as RealVariantCallable;

/**
 * Trigonometric haversine function `hav(z) = sin(z / 2)^2` (Mathematica `Haversine`).
 *
 * Named `haversineFn` to leave the existing geodesic great-circle distance function
 * `haversine(lat1, lon1, lat2, lon2, radius?)` untouched.
 *
 * @param z - Angle(s) in radians (`number`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns `sin(z / 2)^2` in `[0, 1]`
 */
export const haversineFn: RealVariantCallable = /* @__PURE__ */ mathTyped('haversineFn', {
  ...fractionAsNumberRow(),
  number: haversineFnScalar,
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, haversineFnScalar),
  'Array | Matrix': unaryCollection({ real: haversineFnScalar }),
}) as RealVariantCallable;

/**
 * Inverse trigonometric haversine function `hav^{-1}(y) = 2 * asin(sqrt(y))`
 * (Mathematica `InverseHaversine`).
 *
 * Maps `[0, 1]` onto `[0, pi]` with full double precision near both `0` and `1`,
 * returning `NaN` outside `[0, 1]`.
 *
 * @param y - Haversine value(s) in `[0, 1]` (`number`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns Angle(s) in radians in `[0, pi]`
 */
export const inverseHaversine: RealVariantCallable = /* @__PURE__ */ mathTyped('inverseHaversine', {
  ...fractionAsNumberRow(),
  number: inverseHaversineScalar,
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, inverseHaversineScalar),
  'Array | Matrix': unaryCollection({ real: inverseHaversineScalar }),
}) as RealVariantCallable;

/**
 * Unnormalized cardinal sine function `sin(x) / x` with `sincUnnormalized(0) = 1`
 * (Mathcad `sinc` / Mathematica `Sinc[x]` convention).
 *
 * Named `sincUnnormalized` to leave the existing normalized NumPy-convention `sinc(x) = sin(pi*x)/(pi*x)`
 * untouched. Supports real numbers, `Complex`, `Fraction`, `Float64Array`, `Array`, and `Matrix`,
 * and returns `0` at `±Infinity`.
 *
 * @param x - Input value(s) in radians (`number`, `Complex`, `Fraction`, `Float64Array`, `Array`, or `Matrix`)
 * @returns `sin(x) / x`
 */
export const sincUnnormalized: SincUnnormalizedCallable = /* @__PURE__ */ mathTyped(
  'sincUnnormalized',
  {
    ...fractionAsNumberRow(),
    number: sincUnnormalizedScalar,
    Complex: sincUnnormalizedComplex,
    Float64Array: (a: Float64Array): Float64Array => f64Unary(a, sincUnnormalizedScalar),
    'Array | Matrix': unaryCollection({ real: sincUnnormalizedScalar }),
  }
) as SincUnnormalizedCallable;

// =============================================================================
// Degrees-Minutes-Seconds (Mathematica DMSList / FromDMS)
// =============================================================================

/**
 * Parse a DMS string such as `"40° 26' 46\""`, `"-12° 20' 42.5\""`, `"40°26'46\"W"`,
 * `"40d 26m 46s"`, or `"40:26:46"` into decimal degrees.
 */
function parseDMSString(raw: string): number {
  const trimmed = raw.trim().replace(/\u2212/g, '-');
  if (trimmed.length === 0) {
    throw new RangeError('fromDMS: empty DMS string');
  }

  let sign = 1;
  let body = trimmed;

  // Optional trailing compass direction (N/E positive, S/W negative).
  // Require S/s to follow whitespace or a degree/minute/second symbol so "46s"/"46S" parses as seconds.
  const dirMatch = /(?:(?<=[^a-zA-Z])([NEWnew])|(?<=[\s°'"\u2032\u2033])([Ss]))\s*$/.exec(body);
  if (dirMatch !== null) {
    const dir = (dirMatch[1] ?? dirMatch[2]).toUpperCase();
    if (dir === 'S' || dir === 'W') sign = -sign;
    body = body.slice(0, dirMatch.index).trim();
  }

  // Optional leading sign
  if (body.startsWith('-')) {
    sign = -sign;
    body = body.slice(1).trim();
  } else if (body.startsWith('+')) {
    body = body.slice(1).trim();
  }

  // Colon-separated form: D:M or D:M:S
  const colonMatch = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)(?::(\d+(?:\.\d+)?))?$/.exec(body);
  if (colonMatch !== null) {
    const d = Number(colonMatch[1]);
    const m = Number(colonMatch[2]);
    const s = colonMatch[3] !== undefined ? Number(colonMatch[3]) : 0;
    return sign * (d + m / 60 + s / 3600);
  }

  // Symbol-delimited form: D° M' S" or Dd Mm Ss (minutes and seconds optional)
  const symMatch =
    /^(\d+(?:\.\d+)?)\s*(?:°|[dD])?(?:\s*(\d+(?:\.\d+)?)\s*(?:['\u2032]|[mM])?)?(?:\s*(\d+(?:\.\d+)?)\s*(?:["\u2033]|[sS])?)?$/.exec(
      body
    );
  if (symMatch !== null && symMatch[1] !== undefined) {
    const d = Number(symMatch[1]);
    const m = symMatch[2] !== undefined ? Number(symMatch[2]) : 0;
    const s = symMatch[3] !== undefined ? Number(symMatch[3]) : 0;
    return sign * (d + m / 60 + s / 3600);
  }

  throw new RangeError(`fromDMS: invalid DMS string "${raw}"`);
}

/**
 * Convert an angle in decimal degrees (or a DMS string) to a `[degrees, minutes, seconds]`
 * triple following the Mathematica `DMSList` convention.
 *
 * For negative angles, the negative sign is placed on the first non-zero component:
 * - `dmsList(-12.345)` -> `[-12, 20, 42]`
 * - `dmsList(-0.5)` -> `[0, -30, 0]`
 * - `dmsList(-0.001)` -> `[0, 0, -3.6]`
 *
 * Non-finite numeric inputs return `[NaN, NaN, NaN]`.
 *
 * @param angle - Angle in decimal degrees or a DMS-formatted string
 * @returns `[degrees, minutes, seconds]` triple
 * @throws TypeError when `angle` is neither a `number` nor a `string`
 * @throws RangeError when a string input cannot be parsed as a DMS angle
 */
export function dmsList(angle: number | string): DMSTriple {
  const deg =
    typeof angle === 'number' ? angle : typeof angle === 'string' ? parseDMSString(angle) : null;
  if (deg === null) {
    throw new TypeError(`dmsList: expected a number or DMS string (got ${typeof angle})`);
  }
  if (!Number.isFinite(deg)) return [NaN, NaN, NaN];
  if (deg === 0) return [0, 0, 0];

  const neg = deg < 0;
  const abs = Math.abs(deg);
  let d = Math.floor(abs);
  const remMin = (abs - d) * 60;
  let m = Math.floor(remMin);
  let s = (remMin - m) * 60;

  if (s >= 60) {
    s = 0;
    m += 1;
  }
  if (s === 0) s = 0;

  if (neg) {
    if (d !== 0) d = -d;
    else if (m !== 0) m = -m;
    else if (s !== 0) s = -s;
  }

  return [d, m, s];
}

/**
 * Convert a degrees-minutes-seconds representation back to decimal degrees
 * following the Mathematica `FromDMS` convention.
 *
 * Accepts:
 * - A 1-, 2-, or 3-element numeric list `[d]`, `[d, m]`, or `[d, m, s]` (also `Float64Array` or vector `Matrix`)
 * - A numeric scalar (returned unchanged)
 * - A DMS string (e.g. `"40° 26' 46\""`, `"-12° 20' 42\""`, `"40°26'46.5\"W"`, `"40:26:46"`)
 *
 * Sign convention matches `dmsList`: when the first non-zero component is negative and the
 * following components are non-negative (e.g. `[-12, 20, 42]` or `[0, -30, 18]`), the entire
 * angle is negative (`-12.345`, `-0.505`).
 *
 * @param dms - DMS triple/list, vector Matrix, numeric scalar, or DMS string
 * @returns Angle in decimal degrees
 * @throws TypeError when `dms` or its elements have an invalid type
 * @throws RangeError when a DMS list does not have 1 to 3 entries or a string is malformed
 */
export function fromDMS(dms: DMSInput): number {
  if (typeof dms === 'number') return dms;
  if (typeof dms === 'string') return parseDMSString(dms);

  let entries: readonly unknown[];
  if (Array.isArray(dms)) {
    entries = dms;
  } else if (dms instanceof Float64Array) {
    const copy = new Array<number>(dms.length);
    for (let i = 0; i < dms.length; i++) copy[i] = dms[i];
    entries = copy;
  } else if (isTrigMatrix(dms)) {
    entries = vectorMatrixEntries('fromDMS', dms);
  } else {
    throw new TypeError(
      `fromDMS: expected a number, DMS list [d, m, s], vector Matrix, or DMS string (got ${typeof dms})`
    );
  }

  if (entries.length === 0 || entries.length > 3) {
    throw new RangeError(
      `fromDMS: expected a 1-, 2-, or 3-element DMS list (got length ${entries.length})`
    );
  }

  const nums: number[] = new Array<number>(entries.length);
  for (let i = 0; i < entries.length; i++) {
    const v = entries[i];
    if (typeof v !== 'number') {
      throw new TypeError(`fromDMS: DMS entry at index ${i} must be a number (got ${typeof v})`);
    }
    nums[i] = v;
  }

  const d = nums[0];
  const m = nums[1] ?? 0;
  const s = nums[2] ?? 0;
  if (Number.isNaN(d) || Number.isNaN(m) || Number.isNaN(s)) return NaN;

  if (d < 0 && m >= 0 && s >= 0) {
    return d - m / 60 - s / 3600;
  }
  if (d === 0 && m < 0 && s >= 0) {
    return (m - s / 60) / 60;
  }
  return d + m / 60 + s / 3600;
}
