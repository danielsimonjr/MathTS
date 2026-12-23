/**
 * Calculus on spline tuples with the FITPACK names of SciPy: `splder`,
 * `splantider`, `splint`, `sproot`, `spalde` and knot insertion
 * (`splinsert`, SciPy `insert`), and the fixed-knot and interpolating
 * univariate spline classes.
 */

import {
  BSpline,
  UnivariateSpline,
  type TckInput,
  type UnivariateSplineOptions,
} from '../splines-and-interpolation/bspline-ops.js';
import {
  assertNonDecreasing,
  assertStrictIncreasing,
  isNestedSequence,
  isNumericSequence,
  toNumericArray,
  type SplineVectorInput,
} from '../splines-and-interpolation/helpers.js';
import { periodicKnots } from './smoothing-core.js';
import { BSplineCurve, make_lsq_spline, type CurveTckInput } from './smoothing-curves.js';

/** Spline tuple of a scalar function. */
export interface ScalarTck {
  /** Full knot vector. */
  t: number[];
  /** Coefficients, `t.length - k - 1` entries. */
  c: number[];
  /** Degree. */
  k: number;
}

/** Spline tuple of a curve: one coefficient array per coordinate. */
export interface CurveTck {
  /** Full knot vector. */
  t: number[];
  /** One coefficient array per coordinate. */
  c: number[][];
  /** Degree. */
  k: number;
}

interface Parsed {
  t: number[];
  c: number[][];
  k: number;
  scalar: boolean;
}

/** Read any accepted tuple form; trailing padding of the coefficients is dropped. */
function readTck(fnName: string, tck: CurveTckInput): Parsed {
  if (tck === null || typeof tck !== 'object') {
    throw new TypeError(`${fnName}: tck must be a spline object, { t, c, k } or [t, c, k]`);
  }
  if (tck instanceof BSpline) return { t: [...tck.t], c: [[...tck.c]], k: tck.k, scalar: true };
  if (tck instanceof BSplineCurve) return { t: tck.t, c: tck.c, k: tck.k, scalar: false };
  const parts = Array.isArray(tck)
    ? { t: tck[0] as unknown, c: tck[1] as unknown, k: tck[2] as unknown }
    : (tck as { t?: unknown; c?: unknown; k?: unknown });
  const { k } = parts;
  if (typeof k !== 'number' || !Number.isInteger(k) || k < 0) {
    throw new TypeError(`${fnName}: the degree k must be a non-negative integer`);
  }
  if (!isNumericSequence(parts.t)) {
    throw new TypeError(`${fnName}: the knots t must be an array of numbers`);
  }
  const t = toNumericArray(fnName, parts.t as SplineVectorInput, 't');
  assertNonDecreasing(fnName, t, 2 * k + 2, 't');
  const scalar = !isNestedSequence(parts.c);
  if (parts.c === null || typeof parts.c !== 'object') {
    throw new TypeError(`${fnName}: the coefficients c must be an array`);
  }
  const lists = scalar ? [parts.c as SplineVectorInput] : (parts.c as SplineVectorInput[]);
  const n = t.length - k - 1;
  const c = lists.map((v) => {
    const arr = toNumericArray(fnName, v, 'c');
    if (arr.length < n) throw new RangeError(`${fnName}: need at least ${n} coefficients`);
    return arr.slice(0, n);
  });
  return { t, c, k, scalar };
}

/**
 * Representation of the `n`-th derivative of a spline (SciPy `splder`).
 *
 * SciPy pads the coefficient array with zeros to the length of `t`; this
 * function returns the `t.length - k - 1` meaningful coefficients.
 *
 * @param tck - Spline `{ t, c, k }`, `[t, c, k]` or {@link BSpline}; a curve gives a curve
 * @param n - Order; a negative order gives the antiderivative
 * @returns Spline tuple of degree `k - n`
 * @throws RangeError when `n > k`, or when an interior knot is repeated so often that the
 *   derivative does not exist
 *
 * @example
 * // B-spline form of x^2 on [0, 1]
 * splder({ t: [0, 0, 0, 1, 1, 1], c: [0, 0, 1], k: 2 }); // { t: [0,0,1,1], c: [0,2], k: 1 }
 */
export function splder(tck: TckInput, n?: number): ScalarTck;
export function splder(tck: CurveTckInput, n?: number): ScalarTck | CurveTck;
export function splder(tck: CurveTckInput, n = 1): ScalarTck | CurveTck {
  const fnName = 'splder';
  if (!Number.isInteger(n)) throw new RangeError(`${fnName}: n must be an integer`);
  if (n < 0) return splantider(tck, -n);
  const read = readTck(fnName, tck);
  let { t, c, k } = read;
  if (n > k) throw new RangeError(`${fnName}: order n = ${n} must be <= the degree k = ${k}`);
  for (let step = 0; step < n; step++) {
    const count = c[0].length;
    const dt: number[] = [];
    for (let i = 0; i < count - 1; i++) {
      const d = t[i + k + 1] - t[i + 1];
      if (d === 0) {
        throw new RangeError(
          `${fnName}: the spline has internal repeated knots and is not differentiable ${n} times`
        );
      }
      dt.push(d);
    }
    const degree = k;
    c = c.map((col) => dt.map((d, i) => ((col[i + 1] - col[i]) * degree) / d));
    t = t.slice(1, -1);
    k--;
  }
  return read.scalar ? { t, c: c[0], k } : { t, c, k };
}

/**
 * Representation of the `n`-th antiderivative of a spline (SciPy `splantider`).
 *
 * The first coefficient is zero, so with `k + 1` equal knots at the start the
 * antiderivative vanishes at the left end of the base interval.
 *
 * @param tck - Spline `{ t, c, k }`, `[t, c, k]` or {@link BSpline}; a curve gives a curve
 * @param n - Order; a negative order gives the derivative
 * @returns Spline tuple of degree `k + n`
 *
 * @example
 * splantider({ t: [0, 1], c: [2], k: 0 }); // { t: [0,0,1,1], c: [0,2], k: 1 }, the function 2 x
 */
export function splantider(tck: TckInput, n?: number): ScalarTck;
export function splantider(tck: CurveTckInput, n?: number): ScalarTck | CurveTck;
export function splantider(tck: CurveTckInput, n = 1): ScalarTck | CurveTck {
  const fnName = 'splantider';
  if (!Number.isInteger(n)) throw new RangeError(`${fnName}: n must be an integer`);
  if (n < 0) return splder(tck, -n);
  const read = readTck(fnName, tck);
  let { t, c, k } = read;
  for (let step = 0; step < n; step++) {
    const knots = t;
    const degree = k;
    c = c.map((col) => {
      const out = [0];
      col.forEach((v, i) => {
        out.push(out[i] + (v * (knots[i + degree + 1] - knots[i])) / (degree + 1));
      });
      return out;
    });
    t = [t[0], ...t, t[t.length - 1]];
    k++;
  }
  return read.scalar ? { t, c: c[0], k } : { t, c, k };
}

/**
 * Definite integral of a spline between two points (SciPy `splint`).
 *
 * The spline counts as zero outside its base interval `[t[k], t[n]]`.
 *
 * @param a - Lower limit
 * @param b - Upper limit
 * @param tck - Spline; a curve gives one integral per coordinate
 * @returns The integral, or an array for a curve
 *
 * @example
 * splint(0, 1, { t: [0, 0, 0, 1, 1, 1], c: [0, 0, 1], k: 2 }); // 1/3
 */
export function splint(a: number, b: number, tck: TckInput): number;
export function splint(a: number, b: number, tck: CurveTckInput): number | number[];
export function splint(a: number, b: number, tck: CurveTckInput): number | number[] {
  const fnName = 'splint';
  if (typeof a !== 'number' || typeof b !== 'number') {
    throw new TypeError(`${fnName}: the limits must be numbers`);
  }
  const { t, c, k, scalar } = readTck(fnName, tck);
  const lo = t[k];
  const hi = t[c[0].length];
  const clip = (v: number): number => Math.min(hi, Math.max(lo, v));
  const out = c.map((col) => {
    if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
    return new BSpline(t, col, k, true).integrate(clip(a), clip(b));
  });
  return scalar ? out[0] : out;
}

/**
 * Zeros of a cubic spline inside its base interval (SciPy `sproot`).
 *
 * @param tck - Cubic spline with at least 8 knots; a curve gives one list per coordinate
 * @param mest - Largest number of zeros to accept (default: no limit). SciPy cuts the list at
 *   `mest = 10` with a warning; here a larger number of zeros is an error.
 * @returns Zeros in increasing order. An interval where the spline is identically zero has none.
 *
 * @example
 * const { t, c, k } = splrep(x, x.map(Math.cos));
 * sproot({ t, c, k }); // close to pi/2, 3 pi/2, ...
 */
export function sproot(tck: TckInput, mest?: number): number[];
export function sproot(tck: CurveTckInput, mest?: number): number[] | number[][];
export function sproot(tck: CurveTckInput, mest?: number): number[] | number[][] {
  const fnName = 'sproot';
  const { t, c, k, scalar } = readTck(fnName, tck);
  if (k !== 3) throw new RangeError(`${fnName}: only cubic splines (k = 3) are supported`);
  if (t.length < 8) throw new RangeError(`${fnName}: need at least 8 knots`);
  if (mest !== undefined && !(Number.isInteger(mest) && mest > 0)) {
    throw new RangeError(`${fnName}: mest must be a positive integer`);
  }
  const out = c.map((col) => {
    const zeros = new BSpline(t, col, k, false).toPPoly().roots(false, false);
    if (mest !== undefined && zeros.length > mest) {
      throw new RangeError(`${fnName}: the number of zeros (${zeros.length}) exceeds mest`);
    }
    return zeros;
  });
  return scalar ? out[0] : out;
}

/**
 * All derivatives of a spline at one or more points (SciPy `spalde`).
 *
 * @param x - Point or points inside the base interval `[t[k], t[n]]`
 * @param tck - Spline; a curve gives one result per coordinate
 * @returns `[S(x), S'(x), ..., S^(k)(x)]`, one such list per point when `x` is an array
 *
 * @example
 * spalde(0.5, { t: [0, 0, 0, 1, 1, 1], c: [0, 0, 1], k: 2 }); // [0.25, 1, 2]
 */
export function spalde(x: number, tck: TckInput): number[];
export function spalde(x: SplineVectorInput, tck: TckInput): number[][];
export function spalde(
  x: number | SplineVectorInput,
  tck: CurveTckInput
): number[] | number[][] | number[][][];
export function spalde(
  x: number | SplineVectorInput,
  tck: CurveTckInput
): number[] | number[][] | number[][][] {
  const fnName = 'spalde';
  const { t, c, k, scalar } = readTck(fnName, tck);
  const single = typeof x === 'number';
  const pts = single ? [x] : toNumericArray(fnName, x, 'x');
  const lo = t[k];
  const hi = t[c[0].length];
  for (const v of pts) {
    if (!(v >= lo && v <= hi)) {
      throw new RangeError(`${fnName}: x = ${v} is outside the base interval [${lo}, ${hi}]`);
    }
  }
  const perCoordinate = c.map((col) => {
    let d = new BSpline(t, col, k, true);
    const orders = [d.evaluate(pts)];
    for (let r = 1; r <= k; r++) {
      d = d.derivative(1);
      orders.push(d.evaluate(pts));
    }
    return pts.map((_, i) => orders.map((values) => values[i]));
  });
  if (scalar) return single ? perCoordinate[0][0] : perCoordinate[0];
  return single ? perCoordinate.map((v) => v[0]) : perCoordinate;
}

/** Options for {@link splinsert}. */
export interface SplinsertOptions {
  /** Treat the spline as periodic (default `false`). */
  per?: boolean;
}

/**
 * Insert a knot `m` times without a change of the spline (SciPy `insert`; the
 * name `insert` belongs to the array function of this package).
 *
 * @param x - Position in the base interval `[t[k], t[n]]`
 * @param tck - Spline; a curve gives a curve
 * @param m - Number of insertions (default `1`)
 * @param options - `per`: keep the periodic structure of the outer knots and coefficients
 * @returns Refined spline tuple
 *
 * @example
 * splinsert(0.5, { t: [0, 0, 1, 1], c: [0, 1], k: 1 }); // { t: [0,0,0.5,1,1], c: [0,0.5,1], k: 1 }
 */
export function splinsert(
  x: number,
  tck: TckInput,
  m?: number,
  options?: SplinsertOptions
): ScalarTck;
export function splinsert(
  x: number,
  tck: CurveTckInput,
  m?: number,
  options?: SplinsertOptions
): ScalarTck | CurveTck;
export function splinsert(
  x: number,
  tck: CurveTckInput,
  m = 1,
  options: SplinsertOptions = {}
): ScalarTck | CurveTck {
  const fnName = 'splinsert';
  const { t, c, k, scalar } = readTck(fnName, tck);
  if (!Number.isInteger(m) || m < 0) {
    throw new RangeError(`${fnName}: m must be a non-negative integer`);
  }
  const n = c[0].length;
  if (typeof x !== 'number') throw new TypeError(`${fnName}: x must be a number`);
  if (!(x >= t[k] && x <= t[n])) {
    throw new RangeError(`${fnName}: x must be in the base interval [${t[k]}, ${t[n]}]`);
  }
  const refined = c.map((col) =>
    options.per === true ? insertPeriodic(t, col, k, x, m) : new BSpline(t, col, k).insertKnot(x, m)
  );
  const knots = [...refined[0].t];
  const coefs = refined.map((s) => [...s.c]);
  return scalar ? { t: knots, c: coefs[0], k } : { t: knots, c: coefs, k };
}

/**
 * Periodic knot insertion: unroll enough periods, insert the knot into each of
 * them, and cut one period out of the middle.
 */
function insertPeriodic(
  t: readonly number[],
  c: readonly number[],
  k: number,
  x: number,
  m: number
): { t: number[]; c: number[] } {
  const n = c.length;
  const cycle = n - k; // knots per period
  const period = t[n] - t[k];
  const copies = Math.ceil((k + 1) / cycle) + 1;
  const total = 2 * copies + 1;
  const knots: number[] = [];
  const coefs: number[] = [];
  for (let p = 0; p < total; p++) {
    for (let i = 0; i < cycle; i++) {
      knots.push(t[k + i] + (p - copies) * period);
      // Coefficient i of the tuple belongs to the knot t[i], which is k knots before t[k + i].
      coefs.push(c[(i + k) % cycle]);
    }
  }
  const usable = knots.length - k - 1;
  let spline = new BSpline(knots, coefs.slice(0, usable), k, true);
  const left = spline.t[k];
  const right = spline.t[spline.c.length];
  for (let p = 0; p < total; p++) {
    const at = x + (p - copies) * period;
    if (at > left && at < right) spline = spline.insertKnot(at, m);
  }
  const base = spline.t.indexOf(t[k]);
  const inner = spline.t.slice(base + 1, base + cycle + m);
  return {
    t: periodicKnots(inner, t[k], t[n], k),
    c: spline.c.slice(base - k, base + cycle + m),
  };
}

/** Options for {@link InterpolatedUnivariateSpline}. */
export type InterpolatedUnivariateSplineOptions = Omit<UnivariateSplineOptions, 's'>;

/**
 * Interpolating spline through all points (SciPy `InterpolatedUnivariateSpline`):
 * {@link UnivariateSpline} with `s = 0`.
 *
 * @example
 * const x = [0, 1, 2, 3, 4];
 * new InterpolatedUnivariateSpline(x, x.map((v) => v ** 3)).evaluate(1.5); // 3.375
 */
export class InterpolatedUnivariateSpline extends UnivariateSpline {
  /**
   * Interpolate the data.
   *
   * @param x - Strictly increasing data sites
   * @param y - Data values
   * @param options - `w` (checked, without influence on an interpolant), `bbox`, `k`, `ext`
   */
  public constructor(
    x: SplineVectorInput,
    y: SplineVectorInput,
    options: InterpolatedUnivariateSplineOptions = {}
  ) {
    super(x, y, { ...options, s: 0 });
  }
}

/** Options for {@link LSQUnivariateSpline}. */
export type LSQUnivariateSplineOptions = Omit<UnivariateSplineOptions, 's'>;

/**
 * Weighted least-squares spline on given interior knots (SciPy `LSQUnivariateSpline`).
 *
 * @example
 * const f = new LSQUnivariateSpline(x, y, [2, 5]);
 * f.getResidual(); // sum of (w * (y - f(x)))^2
 */
export class LSQUnivariateSpline extends UnivariateSpline {
  /**
   * Fit the spline to the given interior knots.
   *
   * @param x - Non-decreasing data sites
   * @param y - Data values
   * @param t - Interior knots, strictly increasing inside `bbox`, with a data point in the
   *   support of every basis function (Schoenberg-Whitney)
   * @param options - `w`, `bbox`, `k`, `ext`
   */
  public constructor(
    x: SplineVectorInput,
    y: SplineVectorInput,
    t: SplineVectorInput,
    options: LSQUnivariateSplineOptions = {}
  ) {
    const fnName = 'LSQUnivariateSpline';
    // The largest bound selects the polynomial, which the fit on the given knots replaces.
    super(x, y, { ...options, s: Number.MAX_VALUE });
    const xs = toNumericArray(fnName, x, 'x');
    const k = options.k ?? 3;
    const [xb, xe] = options.bbox ?? [xs[0], xs[xs.length - 1]];
    const inner = toNumericArray(fnName, t, 't');
    if (inner.length > 0) assertStrictIncreasing(fnName, inner, 1, 't');
    if (inner.some((v) => !(v > xb && v < xe))) {
      throw new RangeError(`${fnName}: the knots t must lie inside the base interval`);
    }
    const ends = (v: number): number[] => new Array<number>(k + 1).fill(v);
    this.spl = make_lsq_spline(xs, y, [...ends(xb), ...inner, ...ends(xe)], k, options.w);
  }

  /** The knots of this class are fixed, so there is no smoothing factor. */
  public override setSmoothingFactor(): never {
    throw new RangeError('LSQUnivariateSpline: the knots are fixed; there is no smoothing factor');
  }
}
