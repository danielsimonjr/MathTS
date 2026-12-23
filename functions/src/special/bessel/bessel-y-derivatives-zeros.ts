/**
 * Derived functions of the Bessel functions (#1632): spherical Hankel functions, derivatives and
 * zeros of `Y_v`, and Wright's generalized Bessel function.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  _lgamma,
  besselJCx,
  besselYCx,
  besselYScalar,
  cxAdd,
  cxDiv,
  cxExp,
  cxIsFinite,
  cxIsNaN,
  cxMul,
  cxScale,
  cxSqrt,
  cxSub,
  rgammaScalar,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { assertAllocSize, assertLoopOrder } from '../../shared/limits.js';
import {
  boxComplex,
  broadcastKernel,
  complexArgument,
  integerArgument,
  realArgument,
  type BroadcastArg,
  type BroadcastFunction,
} from '../broadcast-kernel.js';
import { BesselYZero } from './bessel-y-zero.js';
import { sphericalBesselJ, sphericalBesselY } from './spherical-bessel.js';

// =============================================================================
// Spherical Hankel functions
// =============================================================================

/** Largest integer order for a complex argument (the recurrence takes one step per order). */
const MAX_HANKEL_ORDER = 1_000_000;

/** Size at which the recurrence is rescaled. */
const HANKEL_RESCALE = 1e250;

/**
 * `h_n^(1)(z)` for `sign = 1`, `h_n^(2)(z)` for `sign = -1`, by upward recurrence from the
 * elementary functions of order 0 and -1. It is stable for the kind that decays with `|Im z|`
 * (`sign * Im z > 0`), which grows with the order.
 */
function sphericalHankelUpward(n: number, z: Cx, sign: 1 | -1): Cx {
  // h_{-1} = exp(+-iz)/z and h_0 = -+i h_{-1}.
  let previous = cxDiv(cxExp({ re: -sign * z.im, im: sign * z.re }), z);
  let current: Cx = { re: sign * previous.im, im: -sign * previous.re };
  const inverse = cxDiv({ re: 1, im: 0 }, z);
  let rescales = 0;
  for (let k = 0; k < n; k++) {
    const next = cxSub(cxScale(cxMul(inverse, current), 2 * k + 1), previous);
    previous = current;
    current = next;
    if (Math.abs(current.re) + Math.abs(current.im) > HANKEL_RESCALE) {
      current = cxScale(current, 1 / HANKEL_RESCALE);
      previous = cxScale(previous, 1 / HANKEL_RESCALE);
      rescales++;
    }
  }
  if (rescales === 0) return current;
  const scale = Math.pow(HANKEL_RESCALE, rescales);
  const grow = (v: number): number => (v === 0 ? 0 : v * scale);
  return { re: grow(current.re), im: grow(current.im) };
}

/** `sqrt(pi / (2z))`, the factor from a cylinder function of order `n + 1/2` to a spherical one. */
function halfOrderFactor(z: Cx): Cx {
  return cxSqrt(cxDiv({ re: Math.PI / 2, im: 0 }, z));
}

/** Spherical Hankel function of integer order and complex argument, `Re z >= 0`. */
function sphericalHankelRight(n: number, z: Cx, sign: 1 | -1): Cx {
  if (sign * z.im > 0) return sphericalHankelUpward(n, z, sign);
  // h^(1) + h^(2) = 2 j_n.
  const other = sphericalHankelUpward(n, z, sign === 1 ? -1 : 1);
  const j = cxMul(halfOrderFactor(z), besselJCx({ re: n + 0.5, im: 0 }, z));
  return cxSub(cxScale(j, 2), other);
}

function sphericalHankel(name: string, n: number, z: number | Complex, sign: 1 | -1): Complex {
  const order = realArgument(name, 'n', n);
  const point = complexArgument(name, 'z', z);
  if (!Number.isFinite(order) || cxIsNaN(point)) return new Complex(NaN, NaN);
  if (!cxIsFinite(point)) {
    // h_n(x) -> 0 for real x -> +-infinity.
    const limit = point.im === 0 ? 0 : NaN;
    return new Complex(limit, limit);
  }
  if (Number.isInteger(order) && order >= 0) {
    if (point.im === 0 && point.re !== 0) {
      return new Complex(
        sphericalBesselJ(order, point.re),
        sign * sphericalBesselY(order, point.re)
      );
    }
    if (point.im !== 0) {
      assertLoopOrder(name, 'n', order, MAX_HANKEL_ORDER);
      if (point.re >= 0) return boxComplex(sphericalHankelRight(order, point, sign));
      // h_n^(1)(-z) = (-1)^n h_n^(2)(z).
      const mirrored = sphericalHankelRight(order, cxScale(point, -1), sign === 1 ? -1 : 1);
      return boxComplex(cxScale(mirrored, order % 2 === 0 ? 1 : -1));
    }
  }
  if (point.re === 0 && point.im === 0) return new Complex(NaN, NaN);
  // sqrt(pi / (2z)) (J + -+ i Y) of order n + 1/2; cylinder functions with complex support.
  const nu: Cx = { re: order + 0.5, im: 0 };
  const j = besselJCx(nu, point);
  const y = besselYCx(nu, point);
  const h: Cx = { re: j.re - sign * y.im, im: j.im + sign * y.re };
  return boxComplex(cxMul(halfOrderFactor(point), h));
}

/**
 * Spherical Hankel function of the first kind `h_n^(1)(z) = j_n(z) + i y_n(z)` (Wolfram
 * `SphericalHankelH1[n, z]`).
 *
 * An integer order `n >= 0` uses `sphericalBesselJ` and `sphericalBesselY` for a real `z` and the
 * upward recurrence of the decaying kind for a complex one. Another real order uses
 * `sqrt(pi / (2z)) H^(1)_{n+1/2}(z)`. At `z = 0` the function has a pole; the result is NaN there.
 *
 * @param n - Real order
 * @param z - Real or complex argument
 * @returns `h_n^(1)(z)`
 * @throws TypeError if `n` is not a number or `z` is not a number or `Complex`
 *
 * @example
 * SphericalHankelH1(0, 1) // 0.8414709848078965 - 0.5403023058681398i
 */
export function SphericalHankelH1(n: number, z: number | Complex): Complex {
  return sphericalHankel('SphericalHankelH1', n, z, 1);
}

/**
 * Spherical Hankel function of the second kind `h_n^(2)(z) = j_n(z) - i y_n(z)` (Wolfram
 * `SphericalHankelH2[n, z]`). The domain and the method are those of {@link SphericalHankelH1}.
 *
 * @param n - Real order
 * @param z - Real or complex argument
 * @returns `h_n^(2)(z)`
 * @throws TypeError if `n` is not a number or `z` is not a number or `Complex`
 *
 * @example
 * SphericalHankelH2(0, 1) // 0.8414709848078965 + 0.5403023058681398i
 */
export function SphericalHankelH2(n: number, z: number | Complex): Complex {
  return sphericalHankel('SphericalHankelH2', n, z, -1);
}

// =============================================================================
// Derivatives of Y_v
// =============================================================================

/** The binomial weights `(-1)^k C(n, k) / 2^n` of the n-th derivative. */
function derivativeWeights(n: number): number[] {
  const out = [Math.pow(2, -n)];
  for (let k = 1; k <= n; k++) out.push((-out[k - 1] * (n - k + 1)) / k);
  return out;
}

const MAX_DERIVATIVE_ORDER = 1000;

function checkDerivative(n: number): number {
  const order = integerArgument('yvp', 'n', n, 0);
  if (order > MAX_DERIVATIVE_ORDER) {
    throw new RangeError(`yvp: n must be <= ${MAX_DERIVATIVE_ORDER}, got ${order}`);
  }
  return order;
}

/** `n`-th derivative of `Y_v` at a real point: `2^-n sum_k (-1)^k C(n,k) Y_{v-n+2k}(x)`. */
function yvpScalar(v: number, x: number, n: number): number {
  const order = checkDerivative(n);
  if (Number.isNaN(v) || Number.isNaN(x)) return NaN;
  if (x === 0 && v >= 0) return order % 2 === 0 ? -Infinity : Infinity;
  return derivativeWeights(order).reduce(
    (sum, weight, k) => sum + weight * besselYScalar(v - order + 2 * k, x),
    0
  );
}

const yvpReal = /* @__PURE__ */ broadcastKernel('yvp', yvpScalar);

/**
 * The `n`-th derivative with respect to `z` of the Bessel function of the second kind `Y_v(z)`
 * (`scipy.special.yvp`), from `2^-n sum_k (-1)^k C(n, k) Y_{v-n+2k}(z)`; `n = 0` is `Y_v(z)`.
 *
 * `z` may be a number, a `Complex` or a flat vector. At `z = 0` with `v >= 0` the result is the
 * one-sided limit from the right (`+-Infinity`; SciPy gives NaN). A real `z < 0` gives NaN, as
 * `besselY` does.
 *
 * @param v - Real order
 * @param z - Argument
 * @param n - Order of the derivative, an integer in `[0, 1000]` (default 1)
 * @returns The derivative
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if `n` is not an integer in `[0, 1000]`
 *
 * @example
 * yvp(0, 1) // 0.7812128213002887 (= -Y_1(1))
 */
export function yvp(v: number, z: number, n?: number): number;
export function yvp(v: number, z: Complex, n?: number): Complex;
export function yvp(v: number | Float64Array, z: number | Float64Array, n?: number): Float64Array;
export function yvp(v: BroadcastArg, z: BroadcastArg, n?: number): number[];
export function yvp(
  v: BroadcastArg,
  z: BroadcastArg | Complex,
  n = 1
): number | number[] | Float64Array | Complex {
  if (!isComplex(z)) return yvpReal(v, z, n);
  const order = checkDerivative(n);
  const nu = realArgument('yvp', 'v', v);
  if (Number.isNaN(nu)) return new Complex(NaN, NaN);
  let sum: Cx = { re: 0, im: 0 };
  derivativeWeights(order).forEach((weight, k) => {
    const y = besselYCx({ re: nu - order + 2 * k, im: 0 }, { re: z.re, im: z.im });
    sum = cxAdd(sum, cxScale(y, weight));
  });
  return boxComplex(sum);
}

// =============================================================================
// Zeros of Y_n and Y_n'
// =============================================================================

/** The zeros of a function and the values that SciPy returns with them. */
export interface BesselZeroTable<T extends number | Complex> {
  /** The first `nt` zeros in order of increasing modulus of the real part. */
  zeros: T[];
  /** The companion value at each zero; the function that returns the table defines it. */
  values: T[];
}

/** Options of {@link y0Zeros}, {@link y1Zeros} and {@link y1pZeros}. */
export interface BesselYZerosOptions {
  /** `true` returns the complex zeros with a positive imaginary part instead of the real ones. */
  complex?: boolean;
}

/** Upper bound of `nt`: each zero costs a few function evaluations. */
const MAX_ZERO_COUNT = 1_000_000;

function checkZeroCount(name: string, nt: number): number {
  const count = integerArgument(name, 'nt', nt, 1);
  assertLoopOrder(name, 'nt', count, MAX_ZERO_COUNT);
  assertAllocSize(name, [count, 2]);
  return count;
}

/** The second derivative of `Y_n` at a point, from Bessel's equation. */
function besselSecondDerivative(n: number, x: number, y: number, dy: number): number {
  return -dy / x - (1 - (n * n) / (x * x)) * y;
}

/**
 * The `k`-th positive zero of `Y_n'`. The zeros interlace: exactly one lies between two
 * neighbouring zeros of `Y_n`. Newton steps are kept inside that bracket.
 */
function yPrimeZero(n: number, k: number): number {
  let lo = BesselYZero(n, k);
  let hi = BesselYZero(n, k + 1);
  const slopeLow = Math.sign(yvpScalar(n, lo, 1));
  let x = (lo + hi) / 2;
  for (let i = 0; i < 200; i++) {
    const dy = yvpScalar(n, x, 1);
    if (dy === 0) break;
    if (Math.sign(dy) === slopeLow) lo = x;
    else hi = x;
    let next = x - dy / besselSecondDerivative(n, x, besselYScalar(n, x), dy);
    if (!(next > lo && next < hi)) next = (lo + hi) / 2;
    const step = Math.abs(next - x);
    x = next;
    if (step <= 4e-16 * x) break;
  }
  return x;
}

/** Complex value and first derivative of `Y_n` at `z`. */
function yPair(n: number, z: Cx): { y: Cx; dy: Cx } {
  const y = besselYCx({ re: n, im: 0 }, z);
  const below = besselYCx({ re: n - 1, im: 0 }, z);
  const above = besselYCx({ re: n + 1, im: 0 }, z);
  return { y, dy: cxScale(cxSub(below, above), 0.5) };
}

/** Newton iteration on `Y_n` (or on `Y_n'`) in the complex plane. */
function refineComplexZero(n: number, start: Cx, derivative: boolean): Cx {
  let z = start;
  for (let i = 0; i < 100; i++) {
    const { y, dy } = yPair(n, z);
    let f = y;
    let df = dy;
    if (derivative) {
      // Y'' = -Y'/z - (1 - n^2/z^2) Y
      const factor = cxSub({ re: 1, im: 0 }, cxDiv({ re: n * n, im: 0 }, cxMul(z, z)));
      f = dy;
      df = cxScale(cxAdd(cxDiv(dy, z), cxMul(factor, y)), -1);
    }
    const step = cxDiv(f, df);
    z = cxSub(z, step);
    if (Math.hypot(step.re, step.im) <= 1e-15 * Math.hypot(z.re, z.im)) break;
  }
  return z;
}

/**
 * The complex zeros above the negative real axis. There `Y_n(w exp(i pi))` is a multiple of
 * `Y_n(w) + 2i J_n(w)`, whose large zeros `w` have the phase `(k - 1/2) pi - i atanh(1/2)`, so
 * `z = -w` starts the iteration near `-(k + n/2 - 1/4) pi + i ln(3)/2` (a quarter turn less for
 * `Y_n'`). The exceptional first zeros of `Y_1` and `Y_1'` have their own start values.
 */
function complexZeros(n: number, count: number, derivative: boolean): Cx[] {
  const out: Cx[] = [];
  if (n === 1) {
    const start = derivative ? { re: 0.58, im: 0.9 } : { re: -0.5, im: 0.79 };
    out.push(refineComplexZero(n, start, derivative));
  }
  const mu = 4 * n * n;
  for (let k = 1; out.length < count; k++) {
    const w: Cx = {
      re: (k + n / 2 - 0.25 - (derivative ? 0.5 : 0)) * Math.PI,
      im: -Math.log(3) / 2,
    };
    // First correction of McMahon's expansion: -(mu - 1)/(8w) for Y, -(mu + 3)/(8w) for Y'.
    const shift = cxDiv({ re: (mu + (derivative ? 3 : -1)) / 8, im: 0 }, w);
    out.push(refineComplexZero(n, { re: shift.re - w.re, im: shift.im - w.im }, derivative));
  }
  return out.slice(0, count);
}

function wantsComplex(name: string, options: BesselYZerosOptions): boolean {
  if (typeof options !== 'object' || options === null) {
    throw new TypeError(`${name}: options must be an object`);
  }
  const flag: unknown = options.complex ?? false;
  if (typeof flag !== 'boolean') throw new TypeError(`${name}: options.complex must be a boolean`);
  return flag;
}

/** The table of one family: zeros of `Y_n` or `Y_n'` with a companion function at each zero. */
function zeroTable(
  name: string,
  nt: number,
  options: BesselYZerosOptions,
  family: {
    order: number;
    derivative: boolean;
    companion: { order: number; sign: number };
  }
): BesselZeroTable<number> | BesselZeroTable<Complex> {
  const count = checkZeroCount(name, nt);
  const { order, derivative, companion } = family;
  if (wantsComplex(name, options)) {
    const zeros = complexZeros(order, count, derivative);
    return {
      zeros: zeros.map(boxComplex),
      values: zeros.map((z) =>
        boxComplex(cxScale(besselYCx({ re: companion.order, im: 0 }, z), companion.sign))
      ),
    };
  }
  const zeros = Array.from({ length: count }, (_, i) =>
    derivative ? yPrimeZero(order, i + 1) : BesselYZero(order, i + 1)
  );
  return { zeros, values: zeros.map((x) => companion.sign * besselYScalar(companion.order, x)) };
}

/**
 * The first `nt` zeros of `Y_0(z)` and the value of `Y_0'(z)` at each (`scipy.special.y0_zeros`).
 *
 * The default is the positive real zeros, as numbers. `{ complex: true }` gives the complex zeros
 * with a positive imaginary part, which lie above the negative real axis; their conjugates are
 * zeros on the other side of the branch cut. SciPy returns the tuple `(zeros, values)`,
 * and its values have the opposite sign: it documents `Y_0'(z)` but computes `Y_1(z)`.
 *
 * @param nt - Number of zeros, a positive integer
 * @param options - `{ complex }`
 * @returns `{ zeros, values }`
 * @throws TypeError if `nt` is not a number or `options` is malformed
 * @throws RangeError if `nt` is not a positive integer
 *
 * @example
 * y0Zeros(2).zeros // [0.8935769662791675, 3.957678419314858]
 */
export function y0Zeros(nt: number, options?: { complex?: false }): BesselZeroTable<number>;
export function y0Zeros(nt: number, options: { complex: true }): BesselZeroTable<Complex>;
export function y0Zeros(
  nt: number,
  options: BesselYZerosOptions = {}
): BesselZeroTable<number> | BesselZeroTable<Complex> {
  return zeroTable('y0Zeros', nt, options, {
    order: 0,
    derivative: false,
    companion: { order: 1, sign: -1 },
  });
}

/**
 * The first `nt` zeros of `Y_1(z)` and the value of `Y_1'(z)` at each (`scipy.special.y1_zeros`).
 * The options and the result are those of {@link y0Zeros}.
 *
 * @param nt - Number of zeros, a positive integer
 * @param options - `{ complex }`
 * @returns `{ zeros, values }`
 * @throws TypeError if `nt` is not a number or `options` is malformed
 * @throws RangeError if `nt` is not a positive integer
 *
 * @example
 * y1Zeros(1).zeros // [2.197141326031017]
 */
export function y1Zeros(nt: number, options?: { complex?: false }): BesselZeroTable<number>;
export function y1Zeros(nt: number, options: { complex: true }): BesselZeroTable<Complex>;
export function y1Zeros(
  nt: number,
  options: BesselYZerosOptions = {}
): BesselZeroTable<number> | BesselZeroTable<Complex> {
  return zeroTable('y1Zeros', nt, options, {
    order: 1,
    derivative: false,
    companion: { order: 0, sign: 1 },
  });
}

/**
 * The first `nt` zeros of the derivative `Y_1'(z)` and the value of `Y_1(z)` at each
 * (`scipy.special.y1p_zeros`). The options and the result are those of {@link y0Zeros}.
 *
 * @param nt - Number of zeros, a positive integer
 * @param options - `{ complex }`
 * @returns `{ zeros, values }`
 * @throws TypeError if `nt` is not a number or `options` is malformed
 * @throws RangeError if `nt` is not a positive integer
 *
 * @example
 * y1pZeros(1).zeros // [3.6830228565851773]
 */
export function y1pZeros(nt: number, options?: { complex?: false }): BesselZeroTable<number>;
export function y1pZeros(nt: number, options: { complex: true }): BesselZeroTable<Complex>;
export function y1pZeros(
  nt: number,
  options: BesselYZerosOptions = {}
): BesselZeroTable<number> | BesselZeroTable<Complex> {
  return zeroTable('y1pZeros', nt, options, {
    order: 1,
    derivative: true,
    companion: { order: 1, sign: 1 },
  });
}

/**
 * The first `nt` positive zeros of `Y_n(x)` (`scipy.special.yn_zeros`), in ascending order.
 * {@link BesselYZero} gives one zero, also for a real order.
 *
 * @param n - Order, a non-negative integer
 * @param nt - Number of zeros, a positive integer
 * @returns The zeros
 * @throws TypeError if an argument is not a number
 * @throws RangeError if `n` is not a non-negative integer or `nt` is not a positive integer
 *
 * @example
 * ynZeros(3, 2) // [4.527024661..., 8.097553762...]
 */
export function ynZeros(n: number, nt: number): number[] {
  const order = integerArgument('ynZeros', 'n', n, 0);
  const count = checkZeroCount('ynZeros', nt);
  return Array.from({ length: count }, (_, i) => BesselYZero(order, i + 1));
}

/**
 * The first `nt` positive zeros of the derivative `Y_n'(x)` (`scipy.special.ynp_zeros`), in
 * ascending order.
 *
 * @param n - Order, a non-negative integer
 * @param nt - Number of zeros, a positive integer
 * @returns The zeros
 * @throws TypeError if an argument is not a number
 * @throws RangeError if `n` is not a non-negative integer or `nt` is not a positive integer
 *
 * @example
 * ynpZeros(0, 1) // [2.197141326031017], the first zero of Y_1
 */
export function ynpZeros(n: number, nt: number): number[] {
  const order = integerArgument('ynpZeros', 'n', n, 0);
  const count = checkZeroCount('ynpZeros', nt);
  return Array.from({ length: count }, (_, i) => yPrimeZero(order, i + 1));
}

// =============================================================================
// Wright's generalized Bessel function
// =============================================================================

/**
 * `sum_k x^k / (k! Gamma(a k + b))`. All terms are non-negative, so the sum is well conditioned.
 * It starts at the largest term, found by bisection on the ratio of neighbouring terms, and runs
 * outwards in both directions.
 */
function wrightBesselScalar(a: number, b: number, x: number): number {
  if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(x)) return NaN;
  if (a < 0 || b < 0 || x < 0 || a === Infinity || b === Infinity) return NaN;
  if (x === 0) return rgammaScalar(b);
  if (a === 0) return Math.exp(x) * rgammaScalar(b);
  if (x === Infinity) return Infinity;
  const logX = Math.log(x);
  const logTerm = (k: number): number => {
    const g = a * k + b;
    return g === 0 ? -Infinity : k * logX - _lgamma(k + 1) - _lgamma(g);
  };
  // The terms rise as long as x > (k+1) Gamma(a(k+1)+b) / Gamma(ak+b), which increases with k.
  const rises = (k: number): boolean => logTerm(k + 1) > logTerm(k);
  let hi = 1;
  while (rises(hi)) {
    hi *= 2;
    // The largest term is above exp(k) when the terms still rise at k.
    if (hi > 1500) return Infinity;
  }
  let lo = 0;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (rises(mid)) lo = mid + 1;
    else hi = mid;
  }
  let sum = 0;
  for (let k = lo; k >= 0; k--) {
    const term = Math.exp(logTerm(k));
    sum += term;
    if (term <= 1e-18 * sum) break;
  }
  for (let k = lo + 1; ; k++) {
    const term = Math.exp(logTerm(k));
    sum += term;
    if (term <= 1e-18 * sum) break;
  }
  return sum;
}

/**
 * Wright's generalized Bessel function `Phi(a, b; x) = sum_k x^k / (k! Gamma(a k + b))`
 * (`scipy.special.wright_bessel`), for real `a >= 0`, `b >= 0` and `x >= 0`.
 *
 * A negative argument gives NaN, as in SciPy. The result is `Infinity` when the value exceeds the
 * largest double. `Phi(1, v + 1; x^2 / 4) = (2 / x)^v I_v(x)`. Each argument may be a flat vector.
 *
 * @param a - First parameter, `>= 0`
 * @param b - Second parameter, `>= 0`
 * @param x - Argument, `>= 0`
 * @returns `Phi(a, b; x)`
 * @throws TypeError if an argument is not a number or a flat numeric vector
 *
 * @example
 * wrightBessel(1, 1, 1) // I_0(2) = 2.279585302336067
 */
export const wrightBessel: BroadcastFunction<[a: number, b: number, x: number]> =
  /* @__PURE__ */ broadcastKernel('wrightBessel', wrightBesselScalar);
