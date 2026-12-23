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

  const parsed = readDmsBody(body);
  if (parsed !== null) return sign * parsed;

  throw new RangeError(`fromDMS: invalid DMS string "${raw}"`);
}

function isAsciiDigit(text: string, i: number): boolean {
  const c = text.charCodeAt(i);
  return c >= 48 && c <= 57;
}

function isDmsSpace(ch: string): boolean {
  return /\s/.test(ch);
}

function isDegreeMark(ch: string | undefined): boolean {
  return ch === '°' || ch === 'd' || ch === 'D';
}

function isMinuteMark(ch: string | undefined): boolean {
  return ch === "'" || ch === '\u2032' || ch === 'm' || ch === 'M';
}

function isSecondMark(ch: string | undefined): boolean {
  return ch === '"' || ch === '\u2033' || ch === 's' || ch === 'S';
}

interface DmsIndex {
  readonly nextNonSpace: Int32Array;
  readonly numberEnd: Int32Array;
  /** End of the leading digit run at `i`, or `-1` when `i` is not a digit. */
  readonly integerEnd: Int32Array;
  /** Largest index `<= i` at which a minutes field can end and the rest of the string still matches. */
  readonly prevMinuteEnd: Int32Array;
  readonly secStartAt: Int32Array;
  readonly secEndAt: Int32Array;
}

/**
 * Precompute the pieces the previous symbol pattern matched by backtracking.
 *
 * - `nextNonSpace[i]` is the first index `>= i` that is not DMS whitespace, which is the `\s*`
 *   the pattern allowed before a mark or the next field.
 * - `numberEnd[i]` is the end of `\d+(?:\.\d+)?` starting at `i`, or `-1` when `i` is not a digit.
 *   That is one captured degrees, minutes, or seconds field.
 * - `integerEnd[i]` is the end of the leading digit run, so a degree field can stop before the
 *   fraction and leave those digits for the next field, matching the pattern's backtracking.
 * - `secStartAt[i]` / `secEndAt[i]` are the seconds field that can finish the string from `i`:
 *   a number, then an optional seconds mark, then the end.
 * - `prevMinuteEnd[i]` is the latest index `<= i` where a minutes field may end because the rest
 *   of the string is either empty, a seconds field, or a minute mark followed by one of those.
 *
 * The colon pattern does not use these tables. `readDmsBody` reads its three fields from
 * `numberEnd` directly.
 */
function indexDms(body: string): DmsIndex {
  const n = body.length;
  const nextNonSpace = new Int32Array(n + 1);
  nextNonSpace[n] = n;
  for (let i = n - 1; i >= 0; i--) {
    nextNonSpace[i] = isDmsSpace(body[i]!) ? nextNonSpace[i + 1]! : i;
  }
  const numberEnd = new Int32Array(n);
  const integerEnd = new Int32Array(n);
  numberEnd.fill(-1);
  integerEnd.fill(-1);
  for (let i = n - 1; i >= 0; i--) {
    if (!isAsciiDigit(body, i)) continue;
    integerEnd[i] = i + 1 < n && isAsciiDigit(body, i + 1) ? integerEnd[i + 1]! : i + 1;
    // A later digit of the same number already knows where that number ends.
    if (i + 1 < n && isAsciiDigit(body, i + 1)) {
      numberEnd[i] = numberEnd[i + 1]!;
      continue;
    }
    const intEnd = integerEnd[i]!;
    if (body.charCodeAt(intEnd) === 46 && isAsciiDigit(body, intEnd + 1)) {
      let j = intEnd + 2;
      while (j < n && isAsciiDigit(body, j)) j++;
      numberEnd[i] = j;
    } else {
      numberEnd[i] = intEnd;
    }
  }
  const secStartAt = new Int32Array(n + 1);
  const secEndAt = new Int32Array(n + 1);
  secStartAt.fill(-1);
  secEndAt.fill(-1);
  for (let i = 0; i <= n; i++) {
    const start = nextNonSpace[i]!;
    if (start >= n) continue;
    const end = numberEnd[start] ?? -1;
    if (end < 0) continue;
    const after = nextNonSpace[end]!;
    if (after === n || (isSecondMark(body[after]) && nextNonSpace[after + 1] === n)) {
      secStartAt[i] = start;
      secEndAt[i] = end;
    }
  }
  const minuteEndOk = new Uint8Array(n + 1);
  for (let end = 1; end <= n; end++) {
    const after = nextNonSpace[end]!;
    const markFinishes =
      isMinuteMark(body[after]) && (secStartAt[after + 1]! >= 0 || after + 1 === n);
    if (markFinishes || secStartAt[after]! >= 0 || after === n) minuteEndOk[end] = 1;
  }
  const prevMinuteEnd = new Int32Array(n + 1);
  let prev = -1;
  for (let i = 0; i <= n; i++) {
    if (minuteEndOk[i] === 1) prev = i;
    prevMinuteEnd[i] = prev;
  }
  return { nextNonSpace, numberEnd, integerEnd, prevMinuteEnd, secStartAt, secEndAt };
}

/** Longest valid `\d+(?:\.\d+)?` end at `start` that is `<= limit` and accepted by `prevOk`. */
function longestAcceptedEnd(index: DmsIndex, start: number, prevOk: Int32Array): number {
  const maxEnd = index.numberEnd[start] ?? -1;
  if (maxEnd < 0) return -1;
  const intEnd = index.integerEnd[start]!;
  if (maxEnd > intEnd) {
    const frac = prevOk[maxEnd]!;
    if (frac >= intEnd + 2) return frac;
  }
  const whole = prevOk[intEnd]!;
  return whole > start ? whole : -1;
}

/** Seconds field through the end of `body`. The number is never shortened: leftover digits cannot finish the string. */
function secondsToEnd(index: DmsIndex, i: number): { start: number; end: number } | null {
  const start = index.secStartAt[i]!;
  if (start < 0) return null;
  return { start, end: index.secEndAt[i]! };
}

interface DmsTail {
  readonly minStart: number;
  readonly minEnd: number;
  readonly secStart: number;
  readonly secEnd: number;
}

/**
 * Optional minutes and seconds from `i` through the end, in the same order as the
 * previous pattern: minutes first, then seconds, then either field alone.
 */
function matchDmsTail(body: string, index: DmsIndex, i: number): DmsTail | null {
  const minStart = index.nextNonSpace[i]!;
  if (minStart < body.length && (index.numberEnd[minStart] ?? -1) >= 0) {
    const minEnd = longestAcceptedEnd(index, minStart, index.prevMinuteEnd);
    if (minEnd > minStart) {
      const afterMin = index.nextNonSpace[minEnd]!;
      const finish = (rest: number): DmsTail | null => {
        const sec = secondsToEnd(index, rest);
        if (sec !== null) return { minStart, minEnd, secStart: sec.start, secEnd: sec.end };
        if (rest === body.length) return { minStart, minEnd, secStart: -1, secEnd: -1 };
        return null;
      };
      if (isMinuteMark(body[afterMin])) {
        const withMark = finish(afterMin + 1);
        if (withMark !== null) return withMark;
      }
      const withoutMark = finish(afterMin);
      if (withoutMark !== null) return withoutMark;
    }
  }

  const sec = secondsToEnd(index, i);
  if (sec !== null) return { minStart: -1, minEnd: -1, secStart: sec.start, secEnd: sec.end };
  if (i === body.length) return { minStart: -1, minEnd: -1, secStart: -1, secEnd: -1 };
  return null;
}

function dmsValue(body: string, degEnd: number, tail: DmsTail): number {
  const deg = Number(body.slice(0, degEnd));
  const min = tail.minStart < 0 ? 0 : Number(body.slice(tail.minStart, tail.minEnd));
  const sec = tail.secStart < 0 ? 0 : Number(body.slice(tail.secStart, tail.secEnd));
  return deg + min / 60 + sec / 3600;
}

/**
 * Colon form `D:M` / `D:M:S`, otherwise the symbol form `D° M' S"` / `Dd Mm Ss`.
 * Each field is optional after the degrees, matching the previous patterns.
 */
function readDmsBody(body: string): number | null {
  const index = indexDms(body);
  const degMax = index.numberEnd[0] ?? -1;
  if (degMax < 0) return null;

  if (body.charCodeAt(degMax) === 58) {
    const minStart = degMax + 1;
    const minEnd = index.numberEnd[minStart] ?? -1;
    if (minEnd < 0) return null;
    let sec = 0;
    let next = minEnd;
    if (body.charCodeAt(next) === 58) {
      const secStart = next + 1;
      const secEnd = index.numberEnd[secStart] ?? -1;
      if (secEnd < 0) return null;
      sec = Number(body.slice(secStart, secEnd));
      next = secEnd;
    }
    if (next !== body.length) return null;
    return Number(body.slice(0, degMax)) + Number(body.slice(minStart, minEnd)) / 60 + sec / 3600;
  }

  // Degree length is tried longest first, and for each length the degree mark is tried before it is dropped.
  let matched: number | null = null;
  const maxEnd = index.numberEnd[0]!;
  const intEnd = index.integerEnd[0]!;
  const tryDeg = (degEnd: number): boolean => {
    const afterDeg = index.nextNonSpace[degEnd]!;
    if (isDegreeMark(body[afterDeg])) {
      const tail = matchDmsTail(body, index, afterDeg + 1);
      if (tail !== null) {
        matched = dmsValue(body, degEnd, tail);
        return true;
      }
    }
    const tail = matchDmsTail(body, index, afterDeg);
    if (tail !== null) {
      matched = dmsValue(body, degEnd, tail);
      return true;
    }
    return false;
  };
  if (maxEnd > intEnd) {
    for (let end = maxEnd; end > intEnd + 1; end--) {
      if (tryDeg(end)) return matched;
    }
  }
  for (let end = intEnd; end > 0; end--) {
    if (tryDeg(end)) return matched;
  }
  return null;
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
