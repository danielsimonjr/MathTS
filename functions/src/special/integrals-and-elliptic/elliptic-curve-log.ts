/**
 * Elliptic logarithm and exponential of the curve `y^2 = x^3 + a x^2 + b x` (Mathematica
 * `EllipticLog`, `EllipticExp`, `EllipticExpPrime`).
 *
 * `u = 1/2 integral_inf^x dt / sqrt(t^3 + a t^2 + b t)`, so `dx/du = 2 y`, and near `u = 0`
 * `x ~ u^-2`, `y ~ -u^-3`.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxDiv,
  cxInv,
  cxMul,
  cxScale,
  cxSqrt,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { cxArgument, fromCx, isFiniteCx } from '../scalar-or-complex.js';
import { carlsonRFCx } from './carlson-complex.js';

/** A number or a Complex. */
type Scalar = number | Complex;

/** Two arguments of the public functions as complex numbers. */
function pairOf(name: string, label: string, value: unknown): { pair: [Cx, Cx]; real: boolean } {
  if (!Array.isArray(value)) {
    throw new TypeError(`${name}: ${label} must be a pair of numbers`);
  }
  if (value.length !== 2) {
    throw new RangeError(`${name}: ${label} must have 2 entries, got ${value.length}`);
  }
  const pair: [Cx, Cx] = [
    cxArgument(name, `${label}[0]`, value[0]),
    cxArgument(name, `${label}[1]`, value[1]),
  ];
  if (!pair.every(isFiniteCx)) throw new RangeError(`${name}: ${label} must be finite`);
  return { pair, real: value.every((v) => typeof v === 'number') };
}

/** `x^2 + a x + b`. */
function quadratic(x: Cx, a: Cx, b: Cx): Cx {
  return cxAdd(cxMul(cxAdd(x, a), x), b);
}

/** The point `[x, y]` for the parameter `u != 0`. */
function exponential(u: Cx, a: Cx, b: Cx): [Cx, Cx] {
  // Halve u until the Laurent series of the Weierstrass function converges fast.
  const scale = Math.max(Math.sqrt(cxAbs(a)), Math.pow(cxAbs(b), 0.25));
  const halvings = Math.max(0, Math.ceil(Math.log2((cxAbs(u) * scale) / 0.4)));
  if (halvings > 60) throw new RangeError('EllipticExp: u is too large');
  const v = cxScale(u, Math.pow(2, -halvings));
  // x = P(v) - a / 3 with g2 = 4 (a^2 / 3 - b) and g3 = 4 (a b / 3 - 2 a^3 / 27).
  const a2 = cxMul(a, a);
  const g2 = cxScale(cxSub(cxScale(a2, 1 / 3), b), 4);
  const g3 = cxScale(cxMul(a, cxSub(cxScale(b, 1 / 3), cxScale(a2, 2 / 27))), 4);
  const c: Cx[] = [{ re: 0, im: 0 }, { re: 0, im: 0 }, cxScale(g2, 1 / 20), cxScale(g3, 1 / 28)];
  for (let k = 4; k <= 16; k++) {
    let sum: Cx = { re: 0, im: 0 };
    for (let m = 2; m <= k - 2; m++) sum = cxAdd(sum, cxMul(c[m], c[k - m]));
    c.push(cxScale(sum, 3 / ((2 * k + 1) * (k - 3))));
  }
  const v2 = cxMul(v, v);
  let p: Cx = { re: 0, im: 0 };
  let slope: Cx = { re: 0, im: 0 };
  for (let k = 16; k >= 2; k--) {
    p = cxAdd(cxMul(p, v2), c[k]);
    slope = cxAdd(cxMul(slope, v2), cxScale(c[k], 2 * k - 2));
  }
  const inverse = cxInv(v2);
  let x = cxSub(cxAdd(inverse, cxMul(p, v2)), cxScale(a, 1 / 3));
  // y = P'(v) / 2
  let y = cxScale(cxSub(cxMul(slope, v), cxScale(cxDiv(inverse, v), 2)), 0.5);
  for (let i = 0; i < halvings; i++) {
    // Doubling: x' = ((x^2 - b) / (2 y))^2, and y' from the tangent.
    const x2 = cxMul(x, x);
    const half = cxDiv(cxSub(x2, b), cxScale(y, 2));
    const nextX = cxMul(half, half);
    // x^4 + 2 a x^3 + 6 b x^2 + 2 a b x + b^2 = (x^2 + b)(x^2 + 2 a x + b) + 4 b x^2
    const quartic = cxAdd(
      cxMul(cxAdd(x2, b), cxAdd(cxAdd(x2, cxScale(cxMul(a, x), 2)), b)),
      cxScale(cxMul(b, x2), 4)
    );
    y = cxDiv(cxMul(half, quartic), cxScale(cxMul(y, y), 4));
    x = nextX;
  }
  return [x, y];
}

function curveArguments(
  name: string,
  u: unknown,
  ab: unknown
): { x: Cx; y: Cx; a: Cx; b: Cx; real: boolean } {
  const z = cxArgument(name, 'u', u);
  const { pair, real } = pairOf(name, 'the coefficients', ab);
  if (!isFiniteCx(z)) throw new RangeError(`${name}: u must be finite`);
  if (z.re === 0 && z.im === 0) {
    throw new RangeError(`${name}: u = 0 is the point at infinity of the curve`);
  }
  const [a, b] = pair;
  const [x, y] = exponential(z, a, b);
  return { x, y, a, b, real: real && typeof u === 'number' };
}

/**
 * Elliptic exponential: the point `[x, y]` of `y^2 = x^3 + a x^2 + b x` with the elliptic
 * logarithm `u` (Mathematica `EllipticExp[u, {a, b}]`).
 *
 * @param u - Number or Complex, not 0 (which is the point at infinity)
 * @param coefficients - The pair `[a, b]`
 * @returns `[x, y]`: numbers for real arguments, else Complex
 *
 * @example
 * EllipticExp(-0.5, [1, 2]) // [x, y] with y^2 = x^3 + x^2 + 2 x
 */
export function EllipticExp(u: number, coefficients: readonly [number, number]): [number, number];
export function EllipticExp(u: Scalar, coefficients: readonly [Scalar, Scalar]): [Scalar, Scalar];
export function EllipticExp(u: Scalar, coefficients: readonly [Scalar, Scalar]): [Scalar, Scalar] {
  const { x, y, real } = curveArguments('EllipticExp', u, coefficients);
  return [fromCx(x, real), fromCx(y, real)];
}

/**
 * Derivative of {@link EllipticExp} with respect to `u` (Mathematica
 * `EllipticExpPrime[u, {a, b}]`): `[2 y, 3 x^2 + 2 a x + b]`.
 *
 * @param u - Number or Complex, not 0
 * @param coefficients - The pair `[a, b]`
 *
 * @example
 * EllipticExpPrime(-0.5, [1, 2]) // [dx/du, dy/du]
 */
export function EllipticExpPrime(
  u: number,
  coefficients: readonly [number, number]
): [number, number];
export function EllipticExpPrime(
  u: Scalar,
  coefficients: readonly [Scalar, Scalar]
): [Scalar, Scalar];
export function EllipticExpPrime(
  u: Scalar,
  coefficients: readonly [Scalar, Scalar]
): [Scalar, Scalar] {
  const { x, y, a, b, real } = curveArguments('EllipticExpPrime', u, coefficients);
  const slope = cxAdd(cxMul(cxAdd(cxScale(x, 3), cxScale(a, 2)), x), b);
  return [fromCx(cxScale(y, 2), real), fromCx(slope, real)];
}

/**
 * Elliptic logarithm of the point `[x, y]` of `y^2 = x^3 + a x^2 + b x` (Mathematica
 * `EllipticLog[{x, y}, {a, b}]`): the `u` with `EllipticExp(u, [a, b]) = [x, y]`, and
 * `u = 1/2 integral_inf^x dt / sqrt(t^3 + a t^2 + b t)` for `y > 0`.
 *
 * `u` is defined up to a period of the curve; the result is the one of the principal value of
 * Carlson's `RF`. It is a number for a real point of the unbounded component of a real curve, and
 * a Complex for the other points (a point of the oval has `Im u` equal to a half period).
 *
 * @param point - The pair `[x, y]`
 * @param coefficients - The pair `[a, b]`
 * @throws RangeError when the point is not on the curve (relative residual above 1e-8)
 *
 * @example
 * EllipticLog([1, 2], [1, 2]) // the u < 0 with EllipticExp(u, [1, 2]) = [1, 2]
 */
export function EllipticLog(
  point: readonly [Scalar, Scalar],
  coefficients: readonly [Scalar, Scalar]
): Scalar {
  const { pair: p, real: realPoint } = pairOf('EllipticLog', 'the point', point);
  const { pair: ab, real: realCurve } = pairOf('EllipticLog', 'the coefficients', coefficients);
  const [x, y] = p;
  const [a, b] = ab;
  const y2 = cxMul(y, y);
  const cubic = cxMul(x, quadratic(x, a, b));
  const ax = cxAbs(x);
  const size = cxAbs(y2) + ax * (ax * ax + cxAbs(a) * ax + cxAbs(b));
  if (cxAbs(cxSub(y2, cubic)) > 1e-8 * size) {
    throw new RangeError('EllipticLog: the point is not on the curve y^2 = x^3 + a x^2 + b x');
  }
  // RF(x, x - e1, x - e2) with the roots e1, e2 of t^2 + a t + b.
  const root = cxSqrt(cxSub(cxMul(a, a), cxScale(b, 4)));
  const e1 = cxScale(cxAdd(a, root), -0.5);
  const e2 = cxScale(cxSub(a, root), -0.5);
  const factors = [x, cxSub(x, e1), cxSub(x, e2)];
  const u = carlsonRFCx(factors[0], factors[1], factors[2]);
  const real = realPoint && realCurve;
  if (real && (root.im !== 0 || factors.every((f) => f.re >= 0))) {
    // One real root, or a point to the right of the three roots.
    if (y.re === 0) return -u.re;
    return y.re > 0 ? -u.re : u.re;
  }
  // The branch of the square roots decides the sign: compare y with the point of +u.
  const [, back] = exponential(u, a, b);
  const same = cxAbs(cxSub(back, y)) <= cxAbs(cxAdd(back, y));
  return new Complex(same ? u.re : -u.re, same ? u.im : -u.im);
}
