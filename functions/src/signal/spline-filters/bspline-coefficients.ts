/**
 * B-spline coefficients and smoothing splines on a regular grid (`scipy.signal.cspline1d`,
 * `qspline1d`, `cspline2d`, `qspline2d`, `spline_filter`, `gauss_spline`).
 *
 * @packageDocumentation
 */
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { sepfir2d } from '../correlation/correlate-2d.js';
import { symiirorder1, symiirorder2 } from '../filters/smoothing-extra.js';
import { finiteSignal, integerInRange, type SignalInput } from '../spectral/spectral-options.js';
import { nativeMatrixRows } from '../../matrix-functions/acceleration/native-matrix-rows.js';

/** Real 2-D samples. */
export type SplineImage = readonly (readonly number[])[];

function smoothing(fn: string, lamb: unknown): number {
  if (typeof lamb !== 'number') throw new TypeError(`${fn}: lamb must be a number`);
  if (!(lamb >= 0) || lamb === Infinity) {
    throw new RangeError(`${fn}: lamb must be non-negative and finite (got ${lamb})`);
  }
  return lamb;
}

/** Pole radius and angle of the smoothing filter for `lamb > 1 / 144`. */
function smoothingPoles(lamb: number): { rho: number; omega: number } {
  const xi = 1 - 96 * lamb + 24 * lamb * Math.sqrt(3 + 144 * lamb);
  const omega = Math.atan2(Math.sqrt(144 * lamb - 1), Math.sqrt(xi));
  const rho =
    ((24 * lamb - 1 - Math.sqrt(xi)) / (24 * lamb)) *
    Math.sqrt((48 * lamb + 24 * lamb * Math.sqrt(3 + 144 * lamb)) / xi);
  // Below 1 / 24 the formula gives the reciprocal pole, outside the unit circle.
  return { rho: Math.abs(rho) > 1 ? 1 / rho : rho, omega };
}

/** `gain / ((1 - z1 z^-1)(1 - z1 z))` with the mirror-symmetric start values of SciPy. */
function interpolatingCoefficients(x: readonly number[], z1: number, gain: number): number[] {
  const n = x.length;
  let power = 1;
  let start = 0;
  for (let k = 0; k < n; k++) {
    start += power * x[k];
    power *= z1;
  }
  const forward = new Array<number>(n);
  forward[0] = x[0] + z1 * start;
  for (let k = 1; k < n; k++) forward[k] = x[k] + z1 * forward[k - 1];
  const out = new Array<number>(n);
  out[n - 1] = (z1 / (z1 - 1)) * forward[n - 1];
  for (let k = n - 2; k >= 0; k--) out[k] = z1 * (out[k + 1] - forward[k]);
  return out.map((v) => gain * v);
}

/**
 * Coefficients of a cubic B-spline through equidistant samples, matching
 * `scipy.signal.cspline1d(signal, lamb)`. With `lamb > 0` the spline smooths the samples, which are
 * mirrored at both ends. (SciPy 1.18.1 approximates the start values there, so its coefficients
 * near the ends of a short signal are not exact, and it has unstable poles for `lamb < 1 / 24`.)
 *
 * @param signal - Samples
 * @param lamb - Smoothing: 0 (default) interpolates; otherwise more than `1 / 144`
 * @returns Coefficients for {@link cspline1dEval}
 */
export function cspline1d(signal: SignalInput, lamb = 0): number[] {
  const fn = 'cspline1d';
  const l = smoothing(fn, lamb);
  if (l === 0)
    return interpolatingCoefficients(finiteSignal(fn, signal, 'signal'), Math.sqrt(3) - 2, 6);
  if (!(l > 1 / 144)) {
    throw new RangeError(`${fn}: lamb must be 0 or greater than 1/144 (got ${l})`);
  }
  const { rho, omega } = smoothingPoles(l);
  return symiirorder2(finiteSignal(fn, signal, 'signal'), rho, omega, 1e-16);
}

/**
 * Coefficients of a quadratic B-spline through equidistant samples, matching
 * `scipy.signal.qspline1d(signal)`.
 *
 * @param signal - Samples
 * @param lamb - Must be 0; smoothing quadratic splines do not exist in SciPy either
 * @returns Coefficients for {@link qspline1dEval}
 */
export function qspline1d(signal: SignalInput, lamb = 0): number[] {
  const fn = 'qspline1d';
  if (smoothing(fn, lamb) !== 0) {
    throw new RangeError(`${fn}: a quadratic spline has no smoothing form (lamb must be 0)`);
  }
  return interpolatingCoefficients(finiteSignal(fn, signal, 'signal'), 2 * Math.sqrt(2) - 3, 8);
}

/** Cubic B-spline of unit spacing. */
function cubic(x: number): number {
  const t = Math.abs(x);
  if (t < 1) return 2 / 3 - 0.5 * t * t * (2 - t);
  return t < 2 ? (2 - t) ** 3 / 6 : 0;
}

/** Quadratic B-spline of unit spacing. */
function quadratic(x: number): number {
  const t = Math.abs(x);
  if (t < 0.5) return 0.75 - t * t;
  return t < 1.5 ? (t - 1.5) ** 2 / 2 : 0;
}

function evaluateSpline(
  fn: string,
  cj: SignalInput,
  newx: SignalInput,
  dx: number,
  x0: number,
  basis: (x: number) => number,
  reach: number
): number[] {
  const c = finiteSignal(fn, cj, 'cj');
  if (typeof dx !== 'number' || typeof x0 !== 'number') {
    throw new TypeError(`${fn}: dx and x0 must be numbers`);
  }
  if (dx === 0 || !Number.isFinite(dx) || !Number.isFinite(x0)) {
    throw new RangeError(`${fn}: dx must be finite and not 0, and x0 must be finite`);
  }
  const last = c.length - 1;
  return numberVector(fn, newx).map((v) => {
    let t = (v - x0) / dx;
    if (!Number.isFinite(t)) return NaN;
    // Mirror symmetry about the first and the last sample.
    if (last === 0) t = 0;
    else {
      t = Math.abs(t) % (2 * last);
      if (t > last) t = 2 * last - t;
    }
    const first = Math.floor(t - reach) + 1;
    let sum = 0;
    for (let j = first; j < first + 2 * reach; j++) {
      sum += c[Math.min(Math.max(j, 0), last)] * basis(t - j);
    }
    return sum;
  });
}

/**
 * Values of a cubic spline from its coefficients, matching
 * `scipy.signal.cspline1d_eval(cj, newx, dx, x0)`. Outside the samples the spline goes on by mirror
 * symmetry.
 *
 * @param cj - Coefficients of {@link cspline1d}
 * @param newx - Points
 * @param dx - Distance of the samples (default 1)
 * @param x0 - Position of the first sample (default 0)
 * @returns Values; `NaN` for a point that is not finite
 */
export function cspline1dEval(cj: SignalInput, newx: SignalInput, dx = 1, x0 = 0): number[] {
  return evaluateSpline('cspline1dEval', cj, newx, dx, x0, cubic, 2);
}

/**
 * Values of a quadratic spline from its coefficients, matching
 * `scipy.signal.qspline1d_eval(cj, newx, dx, x0)`.
 *
 * @param cj - Coefficients of {@link qspline1d}
 * @param newx - Points
 * @param dx - Distance of the samples (default 1)
 * @param x0 - Position of the first sample (default 0)
 * @returns Values; `NaN` for a point that is not finite
 */
export function qspline1dEval(cj: SignalInput, newx: SignalInput, dx = 1, x0 = 0): number[] {
  return evaluateSpline('qspline1dEval', cj, newx, dx, x0, quadratic, 1.5);
}

function readImage(fn: string, signal: unknown): number[][] {
  const rows = nativeMatrixRows(signal as number[][]);
  if (!Array.isArray(rows) || rows.length === 0) throw new TypeError(`${fn}: expected a 2-D array`);
  const image = rows.map((row) => finiteSignal(fn, row, 'row'));
  if (image.some((row) => row.length !== image[0].length)) {
    throw new RangeError(`${fn}: all rows must have the same length`);
  }
  return image;
}

const transpose = (m: number[][]): number[][] => m[0].map((_, j) => m.map((row) => row[j]));

/** Filter along the rows, then along the columns. */
function separable(image: number[][], filter: (m: number[][]) => number[][]): number[][] {
  return transpose(filter(transpose(filter(image))));
}

/** SciPy takes `1e-6` for a precision outside `[0, 1)`. */
function boundaryPrecision(precision: number): number {
  return precision >= 0 && precision < 1 ? precision : 1e-6;
}

/**
 * Coefficients of a cubic B-spline surface through samples on a regular grid, matching
 * `scipy.signal.cspline2d(signal, lamb, precision)`.
 *
 * @param signal - Samples, an array of rows
 * @param lamb - Smoothing: up to `1 / 144` the surface interpolates (default 0)
 * @param precision - Where the sum for the mirror-symmetric start value stops, in `[0, 1)`
 *   (default `1e-6`)
 */
export function cspline2d(signal: SplineImage, lamb = 0, precision = -1): number[][] {
  const fn = 'cspline2d';
  const image = readImage(fn, signal);
  const l = smoothing(fn, lamb);
  const p = boundaryPrecision(precision);
  if (l <= 1 / 144) {
    const r = Math.sqrt(3) - 2;
    return separable(image, (m) => symiirorder1(m, -6 * r, r, p));
  }
  const { rho, omega } = smoothingPoles(l);
  return separable(image, (m) => symiirorder2(m, rho, omega, p));
}

/**
 * Coefficients of a quadratic B-spline surface through samples on a regular grid, matching
 * `scipy.signal.qspline2d(signal, lamb, precision)`.
 *
 * @param signal - Samples, an array of rows
 * @param lamb - Must be 0; a quadratic spline has no smoothing form
 * @param precision - As for {@link cspline2d}
 */
export function qspline2d(signal: SplineImage, lamb = 0, precision = -1): number[][] {
  const fn = 'qspline2d';
  if (smoothing(fn, lamb) !== 0) {
    throw new RangeError(`${fn}: a quadratic spline has no smoothing form (lamb must be 0)`);
  }
  const r = 2 * Math.sqrt(2) - 3;
  const p = boundaryPrecision(precision);
  return separable(readImage(fn, signal), (m) => symiirorder1(m, -8 * r, r, p));
}

/**
 * Smooth a 2-D array with a cubic smoothing spline, matching
 * `scipy.signal.spline_filter(Iin, lmbda)`. ({@link splineFilter} is the interpolation prefilter of
 * `scipy.ndimage`.)
 *
 * @param signal - Samples, an array of rows
 * @param lamb - Smoothing (default 5)
 */
export function smoothingSplineFilter(signal: SplineImage, lamb = 5): number[][] {
  readImage('smoothingSplineFilter', signal);
  const kernel = [1 / 6, 4 / 6, 1 / 6];
  return sepfir2d(
    cspline2d(signal, smoothing('smoothingSplineFilter', lamb), 1e-16),
    kernel,
    kernel
  );
}

/**
 * Gaussian approximation of the B-spline basis function of order `n`, matching
 * `scipy.signal.gauss_spline(x, n)`: the normal density with the variance `(n + 1) / 12`.
 *
 * @param x - Point or points
 * @param n - Order of the spline, a non-negative integer
 */
export function gaussSpline(x: number, n: number): number;
export function gaussSpline(x: SignalInput, n: number): number[];
export function gaussSpline(x: number | SignalInput, n: number): number | number[] {
  const scalar = typeof x === 'number';
  if (scalar && Number.isNaN(n)) return NaN;
  integerInRange('gaussSpline', 'n', n, 0);
  const variance = (n + 1) / 12;
  const value = (v: number): number =>
    Math.exp((-v * v) / (2 * variance)) / Math.sqrt(2 * Math.PI * variance);
  return scalar ? value(x) : numberVector('gaussSpline', x).map(value);
}
