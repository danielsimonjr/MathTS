/**
 * Shape-preserving piecewise cubic Hermite interpolators:
 * - {@link PchipInterpolator} (SciPy `scipy.interpolate.PchipInterpolator`, Fritsch-Carlson)
 * - {@link Akima1DInterpolator} (SciPy `scipy.interpolate.Akima1DInterpolator`, `'akima'` and `'makima'`)
 * - {@link makima} (MATLAB Modified Akima piecewise cubic Hermite interpolation)
 *
 * @packageDocumentation
 */

import {
  assertFiniteArray,
  assertStrictIncreasing,
  computePchipSlopes,
  toNumericArray,
  type SplineVectorInput,
} from './helpers.js';
import { PPoly, type ExtrapolateMode, type PPForm } from './ppoly.js';

/** Convert knot coordinates, values, and slopes to a cubic Hermite `PPoly`. */
function hermiteSlopesToPPoly(
  xs: readonly number[],
  ys: readonly number[],
  slopes: readonly number[],
  extrapolate: ExtrapolateMode
): PPoly {
  const m = xs.length - 1;
  const c0 = new Array<number>(m);
  const c1 = new Array<number>(m);
  const c2 = new Array<number>(m);
  const c3 = new Array<number>(m);
  for (let i = 0; i < m; i++) {
    const h = xs[i + 1] - xs[i];
    const delta = (ys[i + 1] - ys[i]) / h;
    const s0 = slopes[i];
    const s1 = slopes[i + 1];
    c3[i] = ys[i];
    c2[i] = s0;
    c1[i] = (3 * delta - 2 * s0 - s1) / h;
    c0[i] = (s0 + s1 - 2 * delta) / (h * h);
  }
  return new PPoly([c0, c1, c2, c3], xs, extrapolate);
}

/**
 * Compute Akima (1970) or Modified Akima (`makima`) slopes at all knots, matching
 * SciPy 1.18.1 `Akima1DInterpolator` and MATLAB `makima` to machine precision.
 *
 * @param xs - Strictly increasing x-coordinates (length >= 2)
 * @param ys - Corresponding y-values
 * @param method - `'akima'` (default) or `'makima'`
 * @returns Slopes array of length `xs.length`
 */
export function computeAkimaSlopes(
  xs: readonly number[],
  ys: readonly number[],
  method: 'akima' | 'makima' = 'akima'
): number[] {
  const n = xs.length;
  if (n === 2) {
    const mk = (ys[1] - ys[0]) / (xs[1] - xs[0]);
    return [mk, mk];
  }

  // m has length n + 3: indices 2 .. n hold the n - 1 secant slopes
  const m = new Array<number>(n + 3);
  for (let i = 0; i < n - 1; i++) {
    m[i + 2] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  }
  // Ghost slopes on left and right
  m[1] = 2 * m[2] - m[3];
  m[0] = 2 * m[1] - m[2];
  m[n + 1] = 2 * m[n] - m[n - 1];
  m[n + 2] = 2 * m[n + 1] - m[n];

  const dm = new Array<number>(n + 2);
  const pm = new Array<number>(n + 2);
  for (let i = 0; i < n + 2; i++) {
    dm[i] = Math.abs(m[i + 1] - m[i]);
    pm[i] = Math.abs(m[i + 1] + m[i]);
  }

  const f1 = new Array<number>(n);
  const f2 = new Array<number>(n);
  const f12 = new Array<number>(n);
  let mmax = -Infinity;
  for (let i = 0; i < n; i++) {
    if (method === 'makima') {
      f1[i] = dm[i + 2] + 0.5 * pm[i + 2];
      f2[i] = dm[i] + 0.5 * pm[i];
    } else {
      f1[i] = dm[i + 2];
      f2[i] = dm[i];
    }
    f12[i] = f1[i] + f2[i];
    if (f12[i] > mmax) mmax = f12[i];
  }

  const cutoff = 1e-9 * mmax;
  const t = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    if (f12[i] > cutoff) {
      t[i] = m[i + 1] + (f2[i] / f12[i]) * (m[i + 2] - m[i + 1]);
    } else {
      t[i] = 0.5 * (m[i + 3] + m[i]);
    }
  }
  return t;
}

/**
 * Piecewise Cubic Hermite Interpolating Polynomial (SciPy `scipy.interpolate.PchipInterpolator`).
 *
 * Monotonicity-preserving Fritsch-Carlson cubic Hermite interpolant with SciPy/MATLAB
 * three-point one-sided endpoint derivatives. Extends {@link PPoly}, inheriting
 * `evaluate`, `derivative`, `antiderivative`, `integrate`, `roots`, and `toPPForm`.
 *
 * @example
 * const p = new PchipInterpolator([0, 1, 2, 4, 7], [0, 2, 3, 3.5, 9]);
 * p.evaluate(0.5); // 1.1458333333333333
 */
export class PchipInterpolator extends PPoly {
  /**
   * Construct a PCHIP interpolator.
   *
   * @param x - Strictly increasing x-coordinates (length >= 2)
   * @param y - Corresponding y-values
   * @param extrapolate - Extrapolate out-of-bounds queries (default `true`, matching SciPy)
   */
  public constructor(
    x: SplineVectorInput,
    y: SplineVectorInput,
    extrapolate: ExtrapolateMode = true
  ) {
    const xs = toNumericArray('PchipInterpolator', x, 'x');
    const ys = toNumericArray('PchipInterpolator', y, 'y');
    if (xs.length !== ys.length) {
      throw new RangeError('PchipInterpolator: x and y must have the same length');
    }
    assertStrictIncreasing('PchipInterpolator', xs, 2, 'x');
    assertFiniteArray('PchipInterpolator', ys, 'y');
    const slopes = computePchipSlopes(xs, ys);
    const pp = hermiteSlopesToPPoly(xs, ys, slopes, extrapolate);
    super(pp.c, pp.x, pp.extrapolate);
  }
}

/** Options for {@link Akima1DInterpolator}. */
export interface Akima1DOptions {
  /** Akima variant: `'akima'` (default, original Akima 1970) or `'makima'` (modified Akima). */
  method?: 'akima' | 'makima';
  /** Extrapolation behavior (default `false`, matching SciPy `Akima1DInterpolator`). */
  extrapolate?: ExtrapolateMode;
}

/**
 * Akima 1-D piecewise cubic Hermite interpolator (SciPy `scipy.interpolate.Akima1DInterpolator`).
 *
 * Supports both classic `'akima'` and modified `'makima'` weighting schemes.
 * Defaults to `extrapolate = false` (returns `NaN` outside `[x[0], x[n - 1]]`),
 * matching SciPy 1.18.1.
 *
 * @example
 * const ak = new Akima1DInterpolator([0, 1, 2, 4, 7, 8], [0, 2, 3, 3.5, 9, 8]);
 * ak.evaluate(3.0);
 */
export class Akima1DInterpolator extends PPoly {
  /** Akima method used (`'akima'` or `'makima'`). */
  public readonly method: 'akima' | 'makima';

  /**
   * Construct an Akima or Modified Akima 1-D interpolator.
   *
   * @param x - Strictly increasing x-coordinates (length >= 2)
   * @param y - Corresponding y-values
   * @param options - Method (`'akima'` | `'makima'`) and extrapolation flag (default `false`)
   */
  public constructor(
    x: SplineVectorInput,
    y: SplineVectorInput,
    options: Akima1DOptions | 'akima' | 'makima' = {}
  ) {
    const opts: Akima1DOptions = typeof options === 'string' ? { method: options } : options;
    const method = opts.method ?? 'akima';
    if (method !== 'akima' && method !== 'makima') {
      throw new RangeError(`Akima1DInterpolator: unsupported method '${String(method)}'`);
    }
    const extrap = opts.extrapolate ?? false;
    const xs = toNumericArray('Akima1DInterpolator', x, 'x');
    const ys = toNumericArray('Akima1DInterpolator', y, 'y');
    if (xs.length !== ys.length) {
      throw new RangeError('Akima1DInterpolator: x and y must have the same length');
    }
    assertStrictIncreasing('Akima1DInterpolator', xs, 2, 'x');
    assertFiniteArray('Akima1DInterpolator', ys, 'y');
    const slopes = computeAkimaSlopes(xs, ys, method);
    const pp = hermiteSlopesToPPoly(xs, ys, slopes, extrap);
    super(pp.c, pp.x, pp.extrapolate);
    this.method = method;
  }
}

/**
 * MATLAB Modified Akima piecewise cubic Hermite interpolation (`makima`).
 *
 * Unlike SciPy `Akima1DInterpolator`, MATLAB `makima` extrapolates outside the data
 * range by default.
 *
 * - When `xq` is omitted, returns a MATLAB {@link PPForm}.
 * - When `xq` is a scalar number, returns a number.
 * - When `xq` is a vector, returns `number[]`.
 *
 * @param x - Strictly increasing x-coordinates (length >= 2)
 * @param y - Corresponding y-values
 * @param xq - Optional query point(s)
 * @returns A {@link PPForm} when `xq` omitted, or interpolated value(s)
 */
export function makima(x: SplineVectorInput, y: SplineVectorInput): PPForm;
export function makima(x: SplineVectorInput, y: SplineVectorInput, xq: number): number;
export function makima(x: SplineVectorInput, y: SplineVectorInput, xq: SplineVectorInput): number[];
export function makima(
  x: SplineVectorInput,
  y: SplineVectorInput,
  xq?: number | SplineVectorInput
): PPForm | number | number[] {
  const ak = new Akima1DInterpolator(x, y, { method: 'makima', extrapolate: true });
  if (xq === undefined) return ak.toPPForm();
  return typeof xq === 'number' ? ak.evaluate(xq) : ak.evaluate(xq);
}
