/**
 * Shared internal helpers for power-basis polynomial arrays, root finding,
 * multivariate evaluation, and fitting.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { fftCoreFloat64, fftRealCoreFloat64 } from '@danielsimonjr/mathts-signal/internal';
import {
  numberVector,
  type VectorMatrix,
  vectorMatrixEntries,
} from '@danielsimonjr/mathts-matrix/internal';
import { matrixVector } from '../../shared/vector-transform.js';
import { assertAllocSize } from '../../shared/limits.js';
import {
  assertFiniteNumber,
  assertNumber,
  isNumericTypedArray,
  type NumericTypedArray,
} from '../array-creation/helpers.js';

/** Power-order convention for polynomial coefficient arrays. */
export type PolynomialOrder = 'ascending' | 'descending';

/** A real or complex scalar value accepted by complex-capable polynomial APIs. */
export type PolynomialScalar = number | Complex;

/** Plain real vector input accepted across polynomial array APIs. */
export type RealVectorInput = readonly number[] | Float64Array | VectorMatrix;

/** Real or complex vector input accepted by root / polynomial-from-root APIs. */
export type ScalarVectorInput = readonly PolynomialScalar[] | Float64Array | VectorMatrix;

/** Internal mutable real/imaginary pair (avoids Complex allocation in inner loops). */
export interface ComplexPair {
  re: number;
  im: number;
}

/** Normalize `-0` to `0` so canonical outputs never emit negative zero. */
export function cleanZero(x: number): number {
  return x === 0 ? 0 : x;
}

/** Validate that an options object contains only keys from `allowed`. */
export function assertAllowedOptions(
  fn: string,
  options: Record<string, unknown>,
  allowed: ReadonlySet<string>
): void {
  for (const key of Object.keys(options)) {
    if (!allowed.has(key)) {
      throw new TypeError(`${fn}: unknown option "${key}"`);
    }
  }
}

/** Check whether `value` is a plain (non-null, non-array, non-TypedArray, non-Complex) options record. */
export function isPlainOptionsObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  if (Array.isArray(value) || ArrayBuffer.isView(value) || isComplex(value)) return false;
  if (matrixVector(value)) return false;
  return true;
}

/** Validate `order` option ('ascending' | 'descending'). */
export function parseOrder(
  fn: string,
  order: unknown,
  defaultOrder: PolynomialOrder
): PolynomialOrder {
  if (order === undefined) return defaultOrder;
  if (order === 'ascending' || order === 'descending') return order;
  throw new TypeError(
    `${fn}: order must be 'ascending' or 'descending' (got ${JSON.stringify(order)})`
  );
}

/** Validate that a parameter is a finite non-negative safe integer. */
export function assertNonNegativeInt(fn: string, param: string, value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new TypeError(`${fn}: ${param} must be a non-negative integer`);
  }
  return value;
}

export { assertFiniteNumber, assertNumber, isNumericTypedArray, type NumericTypedArray };

/** Read a 1D real vector from an Array, Float64Array, or VectorMatrix; rejects non-numeric elements. */
export function readRealVector(fn: string, input: unknown): number[] {
  if (matrixVector(input)) {
    return numberVector(fn, vectorMatrixEntries(fn, input));
  }
  if (isNumericTypedArray(input)) {
    return Array.from(input);
  }
  if (Array.isArray(input)) {
    const out = new Array<number>(input.length);
    for (let i = 0; i < input.length; i++) {
      const v: unknown = input[i];
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: expected numeric vector element at index ${i}`);
      }
      out[i] = v;
    }
    return out;
  }
  throw new TypeError(`${fn}: expected an array, typed array, or vector Matrix`);
}

/** Check whether every entry in `values` is finite; throws RangeError otherwise. */
export function assertAllFinite(fn: string, values: readonly number[]): void {
  for (let i = 0; i < values.length; i++) {
    if (!Number.isFinite(values[i])) {
      throw new RangeError(`${fn}: input must not contain NaN or Infinity (at index ${i})`);
    }
  }
}

/** Check whether a value is a `Complex` instance or `{ re, im }` complex record. */
export function toComplexPair(value: unknown): ComplexPair | null {
  if (typeof value === 'number') {
    return { re: value, im: 0 };
  }
  if (isComplex(value)) {
    return { re: value.re, im: value.im };
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    're' in value &&
    'im' in value &&
    typeof value.re === 'number' &&
    typeof value.im === 'number'
  ) {
    return { re: value.re, im: value.im };
  }
  return null;
}

/** Read a 1D vector of real or complex scalars. */
export function readScalarVector(
  fn: string,
  input: unknown
): { values: ComplexPair[]; allReal: boolean } {
  if (matrixVector(input)) {
    const entries = vectorMatrixEntries(fn, input);
    const values: ComplexPair[] = new Array(entries.length);
    let allReal = true;
    for (let i = 0; i < entries.length; i++) {
      const pair = toComplexPair(entries[i]);
      if (!pair) {
        throw new TypeError(`${fn}: expected real or complex element at index ${i}`);
      }
      if (pair.im !== 0) allReal = false;
      values[i] = pair;
    }
    return { values, allReal };
  }
  if (isNumericTypedArray(input)) {
    const values: ComplexPair[] = new Array(input.length);
    for (let i = 0; i < input.length; i++) {
      values[i] = { re: input[i], im: 0 };
    }
    return { values, allReal: true };
  }
  if (Array.isArray(input)) {
    const values: ComplexPair[] = new Array(input.length);
    let allReal = true;
    for (let i = 0; i < input.length; i++) {
      const pair = toComplexPair(input[i]);
      if (!pair) {
        throw new TypeError(`${fn}: expected real or complex element at index ${i}`);
      }
      if (pair.im !== 0) allReal = false;
      values[i] = pair;
    }
    return { values, allReal };
  }
  throw new TypeError(`${fn}: expected an array, typed array, or vector Matrix`);
}

/** Check whether every complex pair has finite real and imaginary parts. */
export function assertAllComplexFinite(fn: string, values: readonly ComplexPair[]): void {
  for (let i = 0; i < values.length; i++) {
    if (!Number.isFinite(values[i].re) || !Number.isFinite(values[i].im)) {
      throw new RangeError(`${fn}: input must not contain NaN or Infinity (at index ${i})`);
    }
  }
}

/**
 * Strip trailing coefficients with `|c[i]| <= tol` from an ascending polynomial,
 * keeping at least `[0]`. Matches `numpy.polynomial.polynomial.polytrim`.
 */
export function trimAscending(coeffs: readonly number[], tol = 0): number[] {
  if (coeffs.length === 0) return [0];
  let end = coeffs.length - 1;
  while (end >= 0 && Math.abs(coeffs[end]) <= tol) {
    end--;
  }
  if (end < 0) return [0];
  return coeffs.slice(0, end + 1);
}

/**
 * Strip leading coefficients with `|c[i]| <= tol` from a descending polynomial,
 * keeping at least `[0]`.
 */
export function trimDescending(coeffs: readonly number[], tol = 0): number[] {
  if (coeffs.length === 0) return [0];
  let start = 0;
  while (start < coeffs.length && Math.abs(coeffs[start]) <= tol) {
    start++;
  }
  if (start >= coeffs.length) return [0];
  return coeffs.slice(start);
}

/** Evaluate an ascending real polynomial `c[0] + c[1]*x + ...` at real scalar `x` via Horner's rule. */
export function evalAscendingScalar(coeffs: readonly number[], x: number): number {
  if (coeffs.length === 0) return 0;
  let acc = coeffs[coeffs.length - 1];
  for (let i = coeffs.length - 2; i >= 0; i--) {
    acc = acc * x + coeffs[i];
  }
  return acc;
}

/** Evaluate an ascending real or complex polynomial and its derivative at `z = zr + i*zi`. */
export function evalAscendingComplex(
  coeffs: readonly ComplexPair[],
  zr: number,
  zi: number
): { valRe: number; valIm: number; derRe: number; derIm: number; scale: number } {
  const mod = Math.hypot(zr, zi);
  let valRe = 0;
  let valIm = 0;
  let derRe = 0;
  let derIm = 0;
  let scale = 0;
  for (let i = coeffs.length - 1; i >= 0; i--) {
    const nextDerRe = derRe * zr - derIm * zi + valRe;
    const nextDerIm = derRe * zi + derIm * zr + valIm;
    derRe = nextDerRe;
    derIm = nextDerIm;
    const nextValRe = valRe * zr - valIm * zi + coeffs[i].re;
    const nextValIm = valRe * zi + valIm * zr + coeffs[i].im;
    valRe = nextValRe;
    valIm = nextValIm;
    scale = scale * mod + Math.hypot(coeffs[i].re, coeffs[i].im);
  }
  return { valRe, valIm, derRe, derIm, scale };
}

/** FFT threshold for `convolveReal`: below this, direct summation is faster and 0-ULP exact. */
const CONV_FFT_MIN_SIDE = 32;
const CONV_FFT_MIN_WORK = 4096;
/** A global FFT error can swamp small coefficients when the signal spans many orders of magnitude. */
function wellScaledSignal(data: readonly number[]): boolean {
  let lo = Infinity;
  let hi = 0;
  for (const value of data) {
    const magnitude = Math.abs(value);
    if (!Number.isFinite(magnitude)) return false;
    if (magnitude > 0 && magnitude < lo) lo = magnitude;
    if (magnitude > hi) hi = magnitude;
  }
  return hi <= 1e140 && lo >= 1e-140 && hi <= lo * 1e6;
}

/** Real linear convolution with a packed real FFT for large, well-scaled signals. */
export function convolveReal(fn: string, a: readonly number[], b: readonly number[]): number[] {
  const na = a.length;
  const nb = b.length;
  if (na === 0 || nb === 0) return [];
  const outLen = na + nb - 1;
  assertAllocSize(fn, [outLen]);

  // Polynomial operations rely on exact zero coefficients and on preserving the
  // leading term. Only signal convolution opts into the approximate FFT path.
  if (
    fn === 'conv' &&
    na >= CONV_FFT_MIN_SIDE &&
    nb >= CONV_FFT_MIN_SIDE &&
    na * nb >= CONV_FFT_MIN_WORK &&
    wellScaledSignal(a) &&
    wellScaledSignal(b)
  ) {
    let fftLen = 1;
    while (fftLen < outLen) fftLen *= 2;
    assertAllocSize(fn, [fftLen]);
    const padA = new Float64Array(fftLen);
    const padB = new Float64Array(fftLen);
    padA.set(a);
    padB.set(b);
    const specA = fftRealCoreFloat64(padA);
    const specB = fftRealCoreFloat64(padB);
    const aRe = specA.real;
    const aIm = specA.imag;
    const bRe = specB.real;
    const bIm = specB.imag;
    for (let i = 0; i < fftLen; i++) {
      const ar = aRe[i];
      const ai = aIm[i];
      const br = bRe[i];
      const bi = bIm[i];
      aRe[i] = ar * br - ai * bi;
      aIm[i] = ar * bi + ai * br;
    }
    const inv = fftCoreFloat64(aRe, aIm, true);
    const realOut = inv.real;
    const out = new Array<number>(outLen);
    for (let i = 0; i < outLen; i++) out[i] = realOut[i];
    return out;
  }

  const out = new Array<number>(outLen).fill(0);
  for (let i = 0; i < na; i++) {
    const ai = a[i];
    for (let j = 0; j < nb; j++) {
      out[i + j] += ai * b[j];
    }
  }
  return out;
}

/** Direct complex convolution of two complex coefficient arrays. */
export function convolveComplex(
  fn: string,
  a: readonly ComplexPair[],
  b: readonly ComplexPair[]
): ComplexPair[] {
  const na = a.length;
  const nb = b.length;
  if (na === 0 || nb === 0) return [];
  const outLen = na + nb - 1;
  assertAllocSize(fn, [outLen]);
  const out: ComplexPair[] = Array.from({ length: outLen }, () => ({ re: 0, im: 0 }));
  for (let i = 0; i < na; i++) {
    const ar = a[i].re;
    const ai = a[i].im;
    for (let j = 0; j < nb; j++) {
      const br = b[j].re;
      const bi = b[j].im;
      out[i + j].re += ar * br - ai * bi;
      out[i + j].im += ar * bi + ai * br;
    }
  }
  return out;
}

/** Complex division `(ar + i*ai) / (br + i*bi)` using Smith's overflow-safe formula. */
export function complexDiv(ar: number, ai: number, br: number, bi: number): ComplexPair {
  if (Math.abs(br) >= Math.abs(bi)) {
    const r = bi / br;
    const d = br + bi * r;
    return { re: (ar + ai * r) / d, im: (ai - ar * r) / d };
  }
  const r = br / bi;
  const d = bi + br * r;
  return { re: (ar * r + ai) / d, im: (ai * r - ar) / d };
}

/** Build a `Complex` instance with `-0` normalized to `0`. */
export function makeComplex(re: number, im: number): Complex {
  return new Complex(cleanZero(re), cleanZero(im));
}
