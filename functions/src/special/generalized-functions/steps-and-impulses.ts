/**
 * Generalised functions at a number: impulses, steps, ramps and pulses (#1622).
 *
 * The symbolic transforms read the same names as distributions. Here each function is the
 * pointwise value: an impulse is `Infinity` at its point and 0 elsewhere, so it has no use inside
 * a numerical integral.
 *
 * @packageDocumentation
 */

import { mathTyped } from '@danielsimonjr/mathts-core';
import { f64Unary, mapEachLeaf, mapEachLeafOfSecond } from '@danielsimonjr/mathts-matrix/internal';

/** The signatures of a function of one real variable: a number, or each entry of a collection. */
function elementwise(f: (x: number) => number) {
  return {
    number: f,
    Float64Array: (a: Float64Array): Float64Array => f64Unary(a, f),
    'Array | Matrix': mapEachLeaf((self, x) => self(x)),
  };
}

/** Map each entry of an array or a matrix with a function. */
const eachLeaf = /* @__PURE__ */ (() =>
  mathTyped('eachLeaf', {
    'any, Array | Matrix': mapEachLeafOfSecond((_self, f, x) => (f as (y: unknown) => unknown)(x)),
  }))();

/** The step at 0 with the value `middle` there. */
function step(x: number, middle: number): number {
  if (Number.isNaN(x)) return NaN;
  return x > 0 ? 1 : x < 0 ? 0 : middle;
}

const impulse = (x: number): number => (Number.isNaN(x) ? NaN : x === 0 ? Infinity : 0);

/** The value of the derivative of an impulse, with the signs that MATLAB gives at 0. */
function impulseDerivative(n: number, x: number): number {
  if (Number.isNaN(n) || Number.isNaN(x)) return NaN;
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`dirac: the order must be a non-negative integer, got ${n}`);
  }
  const value = impulse(x);
  return value === Infinity && n % 2 === 1 ? -Infinity : value;
}

/**
 * The Dirac delta: `Infinity` at 0 and 0 elsewhere, as the `dirac` of MATLAB.
 *
 * `dirac(n, x)` is the derivative of order `n`: 0 away from 0, and `(-1)^n * Infinity` at 0.
 * The symbolic transforms read `dirac(t - a)` as an impulse.
 *
 * @param x - a number, an array or a matrix; with two arguments, the order comes first
 * @returns the value, or the values in the form of the input
 *
 * @example
 * dirac(0) // Infinity
 * dirac([-1, 0, 1]) // [0, Infinity, 0]
 * dirac(1, 0) // -Infinity
 */
export const dirac = /* @__PURE__ */ (() =>
  mathTyped('dirac', {
    ...elementwise(impulse),
    'number, number': impulseDerivative,
    'number, Float64Array': (n: number, a: Float64Array): Float64Array =>
      f64Unary(a, (x) => impulseDerivative(n, x)),
    'number, Array | Matrix': mapEachLeafOfSecond((self, n, x) => self(n, x)),
  }))();

/** Signatures of a function that is a product over several variables. */
function separable(f: (x: number) => number) {
  return {
    ...elementwise(f),
    'number, number': (x: number, y: number): number => f(x) * f(y),
    'number, number, ...number': (x: number, y: number, rest: number[]): number =>
      [x, y, ...rest].reduce((p, v) => p * f(v), 1),
  };
}

/**
 * The Dirac delta of the Wolfram Language: `Infinity` when every argument is 0, and 0 elsewhere.
 *
 * @param x - a number, an array or a matrix, or several numbers
 * @returns the value, or the values in the form of the input
 *
 * @example
 * diracDelta(2) // 0
 * diracDelta(0, 0) // Infinity
 */
export const diracDelta = /* @__PURE__ */ (() =>
  mathTyped('diracDelta', {
    ...elementwise(impulse),
    'number, number': (x: number, y: number): number => impulse(Math.hypot(x, y)),
    'number, number, ...number': (x: number, y: number, rest: number[]): number =>
      impulse(Math.hypot(x, y, ...rest)),
  }))();

/**
 * The step `HeavisideTheta` of the Wolfram Language: 0 below 0, 1 above 0 and 1/2 at 0. With
 * several arguments, the product of the steps.
 *
 * @param x - a number, an array or a matrix, or several numbers
 * @returns the value, or the values in the form of the input
 */
export const heavisideTheta = /* @__PURE__ */ (() =>
  mathTyped(
    'heavisideTheta',
    separable((x) => step(x, 0.5))
  ))();

/**
 * The step `UnitStep` of the Wolfram Language: 0 below 0, and 1 at 0 and above. With several
 * arguments, 1 when none of them is negative.
 *
 * @param x - a number, an array or a matrix, or several numbers
 * @returns the value, or the values in the form of the input
 */
export const unitStep = /* @__PURE__ */ (() =>
  mathTyped(
    'unitStep',
    separable((x) => step(x, 1))
  ))();

/**
 * The ramp: `x` above 0, and 0 below.
 *
 * @param x - a number, an array or a matrix
 * @returns the value, or the values in the form of the input
 */
export const ramp = /* @__PURE__ */ (() =>
  mathTyped(
    'ramp',
    elementwise((x) => (x > 0 ? x : Number.isNaN(x) ? NaN : 0))
  ))();

/**
 * A train of impulses: `Infinity` at each integer and 0 elsewhere.
 *
 * @param x - a number, an array or a matrix
 * @returns the value, or the values in the form of the input
 */
export const diracComb = /* @__PURE__ */ (() =>
  mathTyped(
    'diracComb',
    elementwise((x) => (Number.isFinite(x) ? (Number.isInteger(x) ? Infinity : 0) : NaN))
  ))();

/** The pulse on `[a, b]` with the value 1/2 at the two edges. */
function pulse(a: number, b: number, x: number): number {
  if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(x)) return NaN;
  if (a > b) return -pulse(b, a, x);
  if (a === b) return 0;
  return step(x - a, 0.5) - (x === Infinity && b === Infinity ? 0 : step(x - b, 0.5));
}

/** The triangle that rises on `[a, b]` and falls on `[b, c]`, with the height 1 at `b`. */
function triangle(a: number, b: number, c: number, x: number): number {
  if ([a, b, c, x].some(Number.isNaN)) return NaN;
  if (!(a <= b && b <= c)) {
    throw new RangeError(`triangularPulse: a <= b <= c is necessary, got ${a}, ${b}, ${c}`);
  }
  if (x < a || x > c) return 0;
  if (x === b) return a === b && b === c ? 0 : a === b || b === c ? 0.5 : 1;
  return x < b ? (x - a) / (b - a) : (c - x) / (c - b);
}

/**
 * The rectangular pulse of MATLAB: 1 inside `(a, b)`, 1/2 at the edges and 0 outside.
 *
 * `rectangularPulse(x)` is the pulse on `(-1/2, 1/2)`.
 *
 * @param a - the rising edge; leave out the two edges for the unit pulse
 * @param b - the falling edge
 * @param x - a number, an array or a matrix
 * @returns the value, or the values in the form of `x`
 *
 * @example
 * rectangularPulse(1, 3, 2) // 1
 * rectangularPulse(0.5) // 0.5
 */
export const rectangularPulse = /* @__PURE__ */ (() =>
  mathTyped('rectangularPulse', {
    ...elementwise((x) => pulse(-0.5, 0.5, x)),
    'number, number, number': pulse,
    'number, number, Float64Array': (a: number, b: number, xs: Float64Array): Float64Array =>
      f64Unary(xs, (x) => pulse(a, b, x)),
    'number, number, Array | Matrix': mathTyped.referToSelf(
      (self) =>
        (a: number, b: number, xs: unknown): unknown =>
          eachLeaf((x: unknown) => self(a, b, x), xs)
    ),
  }))();

/**
 * The triangular pulse of MATLAB: it rises from `a` to the height 1 at `b` and falls to `c`.
 *
 * `triangularPulse(a, c, x)` has its top in the middle, and `triangularPulse(x)` is the pulse on
 * `(-1, 1)`. A side with no width gives the value 1/2 at its edge.
 *
 * @param a - the start
 * @param b - the top
 * @param c - the end
 * @param x - a number, an array or a matrix
 * @returns the value, or the values in the form of `x`
 *
 * @example
 * triangularPulse(0, 1, 3, 2) // 0.5
 * triangularPulse(0.25) // 0.75
 */
export const triangularPulse = /* @__PURE__ */ (() =>
  mathTyped('triangularPulse', {
    ...elementwise((x) => triangle(-1, 0, 1, x)),
    'number, number, number': (a: number, c: number, x: number): number =>
      triangle(a, (a + c) / 2, c, x),
    'number, number, Array | Matrix': mathTyped.referToSelf(
      (self) =>
        (a: number, c: number, xs: unknown): unknown =>
          eachLeaf((x: unknown) => self(a, c, x), xs)
    ),
    'number, number, number, number': triangle,
    'number, number, number, Array | Matrix': mathTyped.referToSelf(
      (self) =>
        (a: number, b: number, c: number, xs: unknown): unknown =>
          eachLeaf((x: unknown) => self(a, b, c, x), xs)
    ),
  }))();

/**
 * The box `UnitBox` of the Wolfram Language: 1 for `abs(x) <= 1/2`, edges included, and 0
 * elsewhere. With several arguments, the product.
 *
 * @param x - a number, an array or a matrix, or several numbers
 * @returns the value, or the values in the form of the input
 */
export const unitBox = /* @__PURE__ */ (() =>
  mathTyped(
    'unitBox',
    separable((x) => (Number.isNaN(x) ? NaN : Math.abs(x) <= 0.5 ? 1 : 0))
  ))();

/**
 * The triangle `UnitTriangle` of the Wolfram Language: `1 - abs(x)` for `abs(x) <= 1`, and 0
 * elsewhere. With several arguments, the product.
 *
 * @param x - a number, an array or a matrix, or several numbers
 * @returns the value, or the values in the form of the input
 */
export const unitTriangle = /* @__PURE__ */ (() =>
  mathTyped(
    'unitTriangle',
    separable((x) => triangle(-1, 0, 1, x))
  ))();

/**
 * The box `HeavisidePi` of the Wolfram Language: the distribution form of {@link unitBox}, with
 * the value 1/2 at the edges. With several arguments, the product.
 *
 * @param x - a number, an array or a matrix, or several numbers
 * @returns the value, or the values in the form of the input
 */
export const heavisidePi = /* @__PURE__ */ (() =>
  mathTyped(
    'heavisidePi',
    separable((x) => pulse(-0.5, 0.5, x))
  ))();

/**
 * The triangle `HeavisideLambda` of the Wolfram Language: the convolution of two
 * {@link heavisidePi}, so `1 - abs(x)` for `abs(x) <= 1`. With several arguments, the product.
 *
 * @param x - a number, an array or a matrix, or several numbers
 * @returns the value, or the values in the form of the input
 */
export const heavisideLambda = /* @__PURE__ */ (() =>
  mathTyped(
    'heavisideLambda',
    separable((x) => triangle(-1, 0, 1, x))
  ))();

/**
 * The indicator of one point in a finite set: 1 when `x` is `at`, and 0 when `x` is another entry
 * of `domain`.
 *
 * @param x - the point
 * @param at - the point with the value 1
 * @param domain - the set; `x` and `at` must be entries of it
 * @returns 1 or 0
 * @throws {RangeError} when `x` or `at` is not in the set
 *
 * @example
 * discreteIndicator(2, 2, [1, 2, 3]) // 1
 * discreteIndicator(3, 2, [1, 2, 3]) // 0
 */
export function discreteIndicator(
  x: number | bigint | string | boolean,
  at: number | bigint | string | boolean,
  domain: readonly (number | bigint | string | boolean)[]
): number {
  if (!Array.isArray(domain)) throw new TypeError('discreteIndicator: domain must be an array');
  for (const v of [x, at]) {
    if (!['number', 'bigint', 'string', 'boolean'].includes(typeof v)) {
      throw new TypeError(`discreteIndicator: unsupported point of type ${typeof v}`);
    }
    if (!domain.includes(v)) {
      throw new RangeError(`discreteIndicator: ${String(v)} is not in the domain`);
    }
  }
  return x === at ? 1 : 0;
}
