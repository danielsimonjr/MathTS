/**
 * Ellipsoidal harmonic functions (Lame functions) of both kinds and their normalization constants
 * (`scipy.special.ellip_harm`, `ellip_harm_2`, `ellip_normal`).
 *
 * The function `E` solves
 * `(s^2 - h^2)(s^2 - k^2) E'' + s (2 s^2 - h^2 - k^2) E' + (a - n (n + 1) s^2) E = 0`. It is one of
 * the prefactors `s^i |s^2 - h^2|^(j/2) |s^2 - k^2|^(l/2)` with a polynomial in `s^2`, whose
 * coefficients are an eigenvector of a tridiagonal matrix (Dassios, "Ellipsoidal Harmonics",
 * 2012; Bardhan and Knepley, 2012).
 *
 * @packageDocumentation
 */
import {
  symTridiagEigenvalue,
  symTridiagEigenvector,
} from '../../numeric/matrix-numerics/tridiagonal-eigen.js';
import { rootsLegendre } from '../../numeric/quadrature/gauss-nodes.js';
import { realArgument } from '../broadcast-kernel.js';

/** Largest degree; the recurrence coefficients stay far inside the double range. */
const MAX_DEGREE = 1000;

/** One harmonic: the powers of its prefactor and the polynomial in `1 - s^2 / h^2`. */
interface LameFunction {
  /** Exponent of `s`: 0 or 1. */
  odd: number;
  /** 1 when the prefactor holds `sqrt|s^2 - h^2|`. */
  rootH: number;
  /** 1 when the prefactor holds `sqrt|s^2 - k^2|`. */
  rootK: number;
  /** Ascending coefficients in `1 - s^2 / h^2`; the function has the leading term `s^n`. */
  poly: Float64Array;
}

/** Check the parameters; `false` when one of them is NaN, and then the result is NaN. */
function checkIndices(name: string, h2: unknown, k2: unknown, n: unknown, p: unknown): boolean {
  const h = realArgument(name, 'h2', h2);
  const k = realArgument(name, 'k2', k2);
  const degree = realArgument(name, 'n', n);
  const order = realArgument(name, 'p', p);
  if ([h, k, degree, order].some(Number.isNaN)) return false;
  if (!(h > 0) || !(k > h) || !Number.isFinite(k)) {
    throw new RangeError(`${name}: h2 and k2 must satisfy 0 < h2 < k2, got ${h} and ${k}`);
  }
  if (!Number.isInteger(degree) || degree < 0 || degree > MAX_DEGREE) {
    throw new RangeError(`${name}: n must be an integer from 0 to ${MAX_DEGREE}, got ${degree}`);
  }
  if (!Number.isInteger(order) || order < 1 || order > 2 * degree + 1) {
    throw new RangeError(`${name}: p must be an integer from 1 to ${2 * degree + 1}, got ${order}`);
  }
  return true;
}

/** The harmonic of degree `n` and order `p`, in the order of SciPy: classes K, L, M, N. */
function lameFunction(h2: number, k2: number, n: number, p: number): LameFunction {
  const r = Math.floor(n / 2);
  const parity = n - 2 * r;
  let index = p - 1;
  let odd = parity;
  let rootH = 0;
  let rootK = 0;
  let size = r + 1;
  if (index >= size) {
    index -= size;
    size = n - r;
    odd = 1 - parity;
    if (index < size) rootH = 1;
    else if (index < 2 * size) {
      index -= size;
      rootK = 1;
    } else {
      index -= 2 * size;
      size = r;
      odd = parity;
      rootH = 1;
      rootK = 1;
    }
  }
  // Coefficients of the operator on t^j with t = 1 - s^2 / h^2 and e = the degree of the prefactor.
  const e = odd + rootH + rootK;
  const diag = new Float64Array(size);
  const off = new Float64Array(size - 1);
  // ratio[j] turns the symmetric eigenvector into the polynomial coefficients.
  const ratio = new Float64Array(size).fill(1);
  const w = h2 / k2;
  for (let j = 0; j < size; j++) {
    const byH =
      8 * j * j +
      4 * j * (odd + 2 * rootH + rootK) +
      (odd + rootH) ** 2 +
      (rootH + rootK) ** 2 -
      n * (n + 1);
    const byK = -((2 * j + odd + rootH) ** 2);
    diag[j] = -(w * byH + byK);
    if (j + 1 < size) {
      const up = w * (n - 2 * j - e) * (2 * j + n + 1 + e);
      const down = 2 * (j + 1) * (1 - w) * (2 * j + 1 + 2 * rootH);
      off[j] = -Math.sqrt(up * down);
      ratio[j + 1] = ratio[j] * Math.sqrt(up / down);
    }
  }
  const eigenvalue = symTridiagEigenvalue(diag, off, index);
  const vector = symTridiagEigenvector(diag, off, eigenvalue);
  const poly = vector.map((v, j) => v * ratio[j]);
  // The leading term of the polynomial in s is (-1 / h^2)^(size-1) times the last coefficient.
  const lead = poly[size - 1] * Math.pow(-1 / h2, size - 1);
  return { odd, rootH, rootK, poly: poly.map((v) => v / lead) };
}

function polynomialAt(f: LameFunction, t: number): number {
  let sum = 0;
  for (let j = f.poly.length - 1; j >= 0; j--) sum = sum * t + f.poly[j];
  return sum;
}

/** `E(s)` with the signs of the two square roots. */
function lameValue(
  f: LameFunction,
  h2: number,
  k2: number,
  s: number,
  signm: number,
  signn: number
): number {
  let value = polynomialAt(f, (1 - s / Math.sqrt(h2)) * (1 + s / Math.sqrt(h2)));
  if (f.odd) value *= s;
  if (f.rootH) value *= signm * Math.sqrt(Math.abs(s * s - h2));
  if (f.rootK) value *= signn * Math.sqrt(Math.abs(s * s - k2));
  return value;
}

/**
 * Ellipsoidal harmonic function of the first kind `E^p_n(s)` (Lame function,
 * `scipy.special.ellip_harm(h2, k2, n, p, s, signm = 1, signn = 1)`), scaled so that its leading
 * term is `s^n`.
 *
 * @param h2 - `h^2`, with `0 < h2 < k2`
 * @param k2 - `k^2`
 * @param n - Degree, an integer `>= 0`
 * @param p - Order, an integer from 1 to `2 n + 1`
 * @param s - Coordinate
 * @param signm - Sign of the factor `sqrt|s^2 - h^2|`, 1 or -1 (default 1)
 * @param signn - Sign of the factor `sqrt|s^2 - k^2|`, 1 or -1 (default 1)
 *
 * @example
 * ellipHarm(5, 8, 1, 1, 2.5) // 2.5
 */
export function ellipHarm(
  h2: number,
  k2: number,
  n: number,
  p: number,
  s: number,
  signm = 1,
  signn = 1
): number {
  const defined = checkIndices('ellipHarm', h2, k2, n, p);
  realArgument('ellipHarm', 's', s);
  if (!defined || Number.isNaN(signm) || Number.isNaN(signn)) return NaN;
  for (const sign of [signm, signn]) {
    if (sign !== 1 && sign !== -1) throw new RangeError('ellipHarm: a sign must be 1 or -1');
  }
  if (!Number.isFinite(s)) return n === 0 && !Number.isNaN(s) ? 1 : NaN;
  return lameValue(lameFunction(h2, k2, n, p), h2, k2, s, signm, signn);
}

const GAUSS_POINTS = 24;

/**
 * Ellipsoidal harmonic function of the second kind `F^p_n(s)` (`scipy.special.ellip_harm_2`):
 * `(2 n + 1) E(s) integral_0^(1/s) dt / (E(1/t)^2 sqrt((1 - k^2 t^2)(1 - h^2 t^2)))`.
 *
 * @param h2 - `h^2`, with `0 < h2 < k2`
 * @param k2 - `k^2`
 * @param n - Degree, an integer `>= 0`
 * @param p - Order, an integer from 1 to `2 n + 1`
 * @param s - Coordinate, `s > k`
 *
 * @example
 * ellipHarm2(5, 8, 2, 1, 10) // 0.0010805699...
 */
export function ellipHarm2(h2: number, k2: number, n: number, p: number, s: number): number {
  const defined = checkIndices('ellipHarm2', h2, k2, n, p);
  if (Number.isNaN(realArgument('ellipHarm2', 's', s)) || !defined) return NaN;
  const k = Math.sqrt(k2);
  if (!(s > k)) throw new RangeError(`ellipHarm2: s must be above k = ${k}, got ${s}`);
  if (s === Infinity) return 0;
  const f = lameFunction(h2, k2, n, p);
  const w = h2 / k2;
  const { nodes, weights } = rootsLegendre(GAUSS_POINTS);
  // With t = sin(x) / k: E(1/t) = t^-n g(x) for a function g without a pole at t = 0.
  const integrand = (x: number, toEnd: number): number => {
    const t = Math.sin(x) / k;
    const cos = Math.sin(toEnd);
    const rootH2 = 1 - w * Math.sin(x) ** 2;
    let g = 0;
    // sum p_j (1 - 1/(h^2 t^2))^j t^(2 (size - 1))
    const u = t * t - 1 / h2;
    let power = 1;
    for (let j = f.poly.length - 1; j >= 0; j--) {
      g = g * u + f.poly[j] * power;
      power *= t * t;
    }
    let square = g * g;
    if (f.rootH) square *= rootH2;
    if (f.rootK) square *= cos * cos;
    return Math.pow(t, 2 * n) / (square * Math.sqrt(rootH2) * k);
  };
  // Panels that shrink towards pi / 2, where the factor cos(x)^-2 has its pole.
  const gap = Math.atan2(Math.sqrt((s - k) * (s + k)), k);
  let sum = 0;
  let left = Math.PI / 2;
  while (left > gap) {
    const right = left > 1.5 * gap ? Math.max(gap, left * 0.7) : gap;
    const mid = (left + right) / 2;
    const half = (left - right) / 2;
    for (let i = 0; i < GAUSS_POINTS; i++) {
      const toEnd = mid + half * nodes[i];
      sum += weights[i] * half * integrand(Math.PI / 2 - toEnd, toEnd);
    }
    left = right;
  }
  return (2 * n + 1) * lameValue(f, h2, k2, s, 1, 1) * sum;
}

/** Mean of a smooth function with period pi / 2 by the trapezoidal rule, doubled until stable. */
function periodicIntegrals(f: (x: number) => readonly [number, number]): [number, number] {
  let points = 16;
  let previous: [number, number] = [NaN, NaN];
  for (;;) {
    let first = 0;
    let second = 0;
    // Midpoints, so that neither end of the interval is used.
    for (let i = 0; i < points; i++) {
      const [a, b] = f(((i + 0.5) * Math.PI) / (2 * points));
      first += a;
      second += b;
    }
    const scale = Math.PI / (2 * points);
    const current: [number, number] = [first * scale, second * scale];
    const stable = current.every((v, i) => Math.abs(v - previous[i]) <= 1e-14 * Math.abs(v));
    if (stable || points >= 1 << 20) return current;
    previous = current;
    points *= 2;
  }
}

/**
 * Normalization constant of the ellipsoidal harmonic `E^p_n` (`scipy.special.ellip_normal`):
 * `8 integral_0^h dx integral_h^k dy (y^2 - x^2) E(y)^2 E(x)^2
 *  / sqrt((k^2 - y^2)(y^2 - h^2)(h^2 - x^2)(k^2 - x^2))`.
 *
 * @param h2 - `h^2`, with `0 < h2 < k2`
 * @param k2 - `k^2`
 * @param n - Degree, an integer `>= 0`
 * @param p - Order, an integer from 1 to `2 n + 1`
 *
 * @example
 * ellipNormal(5, 8, 0, 1) // 4 pi
 */
export function ellipNormal(h2: number, k2: number, n: number, p: number): number {
  if (!checkIndices('ellipNormal', h2, k2, n, p)) return NaN;
  const f = lameFunction(h2, k2, n, p);
  const square = (s: number): number => lameValue(f, h2, k2, s, 1, 1) ** 2;
  // x = h sin(t): dx / sqrt(h^2 - x^2) = dt
  const [inner0, inner2] = periodicIntegrals((t) => {
    const x2 = h2 * Math.sin(t) ** 2;
    const value = square(Math.sqrt(x2)) / Math.sqrt(k2 - x2);
    return [value, value * x2];
  });
  // y^2 = h^2 cos(t)^2 + k^2 sin(t)^2: dy / sqrt((k^2 - y^2)(y^2 - h^2)) = dt / y
  const [outer0, outer2] = periodicIntegrals((t) => {
    const y2 = h2 + (k2 - h2) * Math.sin(t) ** 2;
    const y = Math.sqrt(y2);
    const value = square(y) / y;
    return [value, value * y2];
  });
  return 8 * (outer2 * inner0 - outer0 * inner2);
}
