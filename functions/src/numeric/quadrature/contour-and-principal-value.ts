/**
 * Integrals of a complex function along a contour (Wolfram `NContourIntegrate`) and Cauchy principal
 * values of singular real integrals (Wolfram `PrincipalValue`) (#1631).
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { assertAllowedKeys } from '../differentiation/nd-array-utils.js';
import { quadVec } from './quad-vec.js';

/** A complex function of a complex variable. */
export type ComplexIntegrand = (z: Complex) => Complex | number;

/** A circle, traversed once counterclockwise. */
export interface CircleContour {
  center: Complex | number;
  radius: number;
}

/** The segments between consecutive points; `closed` adds the segment back to the first point. */
export interface PolylineContour {
  points: readonly (Complex | number)[];
  closed?: boolean;
}

/** A parametric curve `z(t)` for `t` from `from` to `to`, with its derivative `dz/dt`. */
export interface ParametricContour {
  z: (t: number) => Complex | number;
  dz: (t: number) => Complex | number;
  from: number;
  to: number;
}

/** A contour of {@link NContourIntegrate}. An array of points is an open polyline. */
export type Contour =
  CircleContour | PolylineContour | ParametricContour | readonly (Complex | number)[];

/** Options of {@link NContourIntegrate} and {@link principalValue}. */
export interface SingularIntegralOptions {
  /** Absolute error tolerance (default `1e-12`). */
  epsabs?: number;
  /** Relative error tolerance (default `1e-10`). */
  epsrel?: number;
  /** Largest number of subintervals of each piece (default 2000). */
  limit?: number;
}

/** Result of {@link NContourIntegrate}. */
export interface ContourIntegralResult {
  value: Complex;
  /** Estimated absolute error. */
  error: number;
  /** True when every piece met its tolerance. */
  converged: boolean;
}

/** Result of {@link principalValue}. */
export interface PrincipalValueResult {
  value: number;
  /** Estimated absolute error. */
  error: number;
  /** True when every piece met its tolerance. An even-order pole gives `false`. */
  converged: boolean;
}

const OPTION_KEYS: ReadonlySet<string> = new Set(['epsabs', 'epsrel', 'limit']);

function readOptions(
  fn: string,
  options: SingularIntegralOptions
): Required<SingularIntegralOptions> {
  assertAllowedKeys(fn, options, OPTION_KEYS);
  const { epsabs = 1e-12, epsrel = 1e-10, limit = 2000 } = options;
  for (const [label, v] of Object.entries({ epsabs, epsrel })) {
    if (typeof v !== 'number') throw new TypeError(`${fn}: ${label} must be a number`);
    if (!(v >= 0)) throw new RangeError(`${fn}: ${label} must be >= 0, got ${v}`);
  }
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError(`${fn}: limit must be a positive integer, got ${limit}`);
  }
  return { epsabs, epsrel, limit };
}

function readPoint(fn: string, label: string, v: unknown): Complex {
  const z = typeof v === 'number' ? new Complex(v, 0) : v;
  if (!isComplex(z)) {
    throw new TypeError(
      `${fn}: ${label} must be a number or Complex, got ${v === null ? 'null' : typeof v}`
    );
  }
  if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) {
    throw new RangeError(`${fn}: ${label} must be finite`);
  }
  return z;
}

/** One smooth piece of a contour: the point and the derivative at a parameter in `[from, to]`. */
interface Piece {
  at: (t: number) => { z: Complex; dz: Complex };
  from: number;
  to: number;
}

function segments(fn: string, points: readonly unknown[], closed: boolean): Piece[] {
  const nodes = points.map((p, i) => readPoint(fn, `point ${i}`, p));
  if (nodes.length < 2) throw new RangeError(`${fn}: a polyline needs at least 2 points`);
  if (closed) nodes.push(nodes[0]);
  const pieces: Piece[] = [];
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i - 1];
    const dz = new Complex(nodes[i].re - a.re, nodes[i].im - a.im);
    if (dz.re === 0 && dz.im === 0) continue;
    pieces.push({
      at: (t) => ({ z: new Complex(a.re + t * dz.re, a.im + t * dz.im), dz }),
      from: 0,
      to: 1,
    });
  }
  return pieces;
}

function contourPieces(fn: string, contour: Contour): Piece[] {
  if (Array.isArray(contour)) return segments(fn, contour, false);
  if (typeof contour !== 'object' || contour === null) {
    throw new TypeError(`${fn}: contour must be a circle, a polyline or a parametric curve`);
  }
  if ('radius' in contour) {
    const c = readPoint(fn, 'center', contour.center);
    const r = contour.radius;
    if (typeof r !== 'number') throw new TypeError(`${fn}: radius must be a number`);
    if (!(r > 0) || r === Infinity)
      throw new RangeError(`${fn}: radius must be finite and > 0, got ${r}`);
    const at: Piece['at'] = (t) => {
      const x = r * Math.cos(t);
      const y = r * Math.sin(t);
      return { z: new Complex(c.re + x, c.im + y), dz: new Complex(-y, x) };
    };
    // Four arcs, so that a pole near the circle is found by the first error estimates.
    return [-2, -1, 0, 1].map((k) => ({
      at,
      from: (k * Math.PI) / 2,
      to: ((k + 1) * Math.PI) / 2,
    }));
  }
  if ('points' in contour) return segments(fn, contour.points, contour.closed ?? false);
  if ('z' in contour) {
    const { z, dz, from, to } = contour;
    if (typeof z !== 'function' || typeof dz !== 'function') {
      throw new TypeError(`${fn}: z and dz must be functions`);
    }
    if (typeof from !== 'number' || typeof to !== 'number') {
      throw new TypeError(`${fn}: from and to must be numbers`);
    }
    return [
      {
        at: (t) => ({ z: readPoint(fn, 'z(t)', z(t)), dz: readPoint(fn, 'dz(t)', dz(t)) }),
        from,
        to,
      },
    ];
  }
  throw new TypeError(`${fn}: contour must be a circle, a polyline or a parametric curve`);
}

/**
 * Numeric integral `∫_C f(z) dz` of a complex function along a contour (Wolfram `NContourIntegrate`),
 * by adaptive Gauss–Kronrod quadrature on every smooth piece.
 *
 * @param f - The integrand, a function of a `Complex` argument
 * @param contour - A circle `{ center, radius }` (counterclockwise), a polyline (an array of points or
 *   `{ points, closed }`) or a parametric curve `{ z, dz, from, to }`
 * @param options - Tolerances and the subdivision limit
 *
 * @example
 * // 2πi: the residue of 1/z at 0 is 1
 * NContourIntegrate((z) => new Complex(1, 0).divide(z), { center: 0, radius: 1 }).value
 */
export function NContourIntegrate(
  f: ComplexIntegrand,
  contour: Contour,
  options: SingularIntegralOptions = {}
): ContourIntegralResult {
  const fn = 'NContourIntegrate';
  if (typeof f !== 'function') throw new TypeError(`${fn}: f must be a function`);
  const settings = readOptions(fn, options);
  let re = 0;
  let im = 0;
  let error = 0;
  let converged = true;
  for (const piece of contourPieces(fn, contour)) {
    const result = quadVec(
      (t: number): number[] => {
        const { z, dz } = piece.at(t);
        const v = f(z);
        const w = typeof v === 'number' ? new Complex(v, 0) : v;
        if (!isComplex(w)) {
          throw new TypeError(`${fn}: f must return a number or Complex, got ${typeof v}`);
        }
        return [w.re * dz.re - w.im * dz.im, w.re * dz.im + w.im * dz.re];
      },
      piece.from,
      piece.to,
      settings
    );
    const [x, y] = result.value as number[];
    re += x;
    im += y;
    error += result.error;
    converged &&= result.converged;
  }
  return { value: new Complex(re, im), error, converged };
}

/**
 * Cauchy principal value of `∫_a^b f(x) dx` for an integrand with odd-order poles at given interior
 * points (Wolfram `PrincipalValue`).
 *
 * Around each pole `c` the integral runs over `f(c+t) + f(c-t)`, in which the pole cancels, up to the
 * midpoint towards the next pole or limit. When both limits are infinite, the two tails are paired in the
 * same way, so the result is the symmetric limit of `∫_{-T}^{T}`.
 *
 * @param f - Real integrand
 * @param a - Lower limit (may be `-Infinity`)
 * @param b - Upper limit, `b > a` (may be `Infinity`)
 * @param poles - The poles inside `(a, b)`, one number or a list
 * @param options - Tolerances and the subdivision limit
 *
 * @example
 * principalValue((x) => 1 / x, -1, 2, 0).value // 0.6931471805599453
 */
export function principalValue(
  f: (x: number) => number,
  a: number,
  b: number,
  poles: number | readonly number[],
  options: SingularIntegralOptions = {}
): PrincipalValueResult {
  const fn = 'principalValue';
  if (typeof f !== 'function') throw new TypeError(`${fn}: f must be a function`);
  const list = typeof poles === 'number' ? [poles] : poles;
  if (!Array.isArray(list))
    throw new TypeError(`${fn}: poles must be a number or an array of numbers`);
  for (const [label, v] of [['a', a], ['b', b], ...list.map((p) => ['pole', p])] as [
    string,
    unknown,
  ][]) {
    if (typeof v !== 'number')
      throw new TypeError(`${fn}: ${label} must be a number, got ${typeof v}`);
  }
  if (!(b > a)) throw new RangeError(`${fn}: b must be greater than a, got a = ${a} and b = ${b}`);
  const centres = [...new Set(list as number[])].sort((x, y) => x - y);
  for (const c of centres) {
    if (!(c > a && c < b))
      throw new RangeError(`${fn}: every pole must lie inside (a, b), got ${c}`);
  }
  const settings = readOptions(fn, options);
  let value = 0;
  let error = 0;
  let converged = true;
  const add = (g: (x: number) => number, from: number, to: number): void => {
    if (!(to > from)) return;
    const r = quadVec(g, from, to, settings);
    value += r.value;
    error += r.error;
    converged &&= r.converged;
  };
  let low = a;
  let high = b;
  if (a === -Infinity && b === Infinity) {
    const edge = centres.reduce((m, c) => Math.max(m, Math.abs(c)), 0) + 1;
    add((x) => f(x) + f(-x), edge, Infinity);
    low = -edge;
    high = edge;
  }
  let from = low;
  centres.forEach((c, i) => {
    const left = i === 0 ? c - low : (c - centres[i - 1]) / 2;
    const right = i === centres.length - 1 ? high - c : (centres[i + 1] - c) / 2;
    let h = Math.min(left, right);
    if (h === Infinity) h = Math.max(1, Math.abs(c));
    add(f, from, c - h);
    add((t) => f(c + t) + f(c - t), 0, h);
    from = c + h;
  });
  add(f, from, high);
  return { value, error, converged };
}
