/**
 * Scattered-data and spherical smoothing splines with SciPy names:
 * `SmoothBivariateSpline`, `LSQBivariateSpline`, `SmoothSphereBivariateSpline`,
 * `LSQSphereBivariateSpline` and `RectSphereBivariateSpline`.
 */

import { BivariateSpline } from '../splines-and-interpolation/bivariate-splines.js';
import {
  assertFiniteArray,
  assertStrictIncreasing,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from '../splines-and-interpolation/helpers.js';
import type { SurfaceStatus } from './scattered-core.js';
import { fitSphere, type SphereFit } from './sphere-core.js';
import { fitSphereGrid, type PoleCondition, type SphereGridFit } from './sphere-grid-core.js';
import { fitTensorSurface, type SurfaceAxis, type SurfaceFit } from './surface-core.js';

const TWO_PI = 2 * Math.PI;

/** Options for {@link SmoothBivariateSpline}. */
export interface SmoothBivariateSplineOptions {
  /** Non-negative weights (default all `1`). */
  w?: SplineVectorInput;
  /** Base rectangle `[xb, xe, yb, ye]` (default the range of the data). */
  bbox?: readonly [number | null, number | null, number | null, number | null];
  /** Degree in x, `1` to `5` (default `3`). */
  kx?: number;
  /** Degree in y, `1` to `5` (default `3`). */
  ky?: number;
  /** Bound on the weighted sum of squared residuals (default the number of points). */
  s?: number;
  /** Threshold of the rank test, in `(0, 1)` (default `1e-16`). */
  eps?: number;
}

/** Options for {@link LSQBivariateSpline}. */
export type LSQBivariateSplineOptions = Omit<SmoothBivariateSplineOptions, 's'>;

/** Options for {@link SmoothSphereBivariateSpline}. */
export interface SmoothSphereBivariateSplineOptions {
  /** Non-negative weights (default all `1`). */
  w?: SplineVectorInput;
  /** Bound on the weighted sum of squared residuals (default `0`). */
  s?: number;
  /** Threshold of the rank test, in `(0, 1)` (default `1e-16`). */
  eps?: number;
}

/** Options for {@link LSQSphereBivariateSpline}. */
export type LSQSphereBivariateSplineOptions = Omit<SmoothSphereBivariateSplineOptions, 's'>;

/** One value for both poles, or one value for `[u = 0, u = pi]`. */
export type PolePair<T> = T | readonly [T, T];

/** Options for {@link RectSphereBivariateSpline}. */
export interface RectSphereBivariateSplineOptions {
  /** Bound on the sum of squared residuals (default `0`: interpolation). */
  s?: number;
  /** Require a continuous gradient at the poles (default `false`). */
  pole_continuity?: PolePair<boolean>;
  /** Data values at the poles (default none). */
  pole_values?: PolePair<number | null>;
  /** The spline takes `pole_values` exactly instead of approximately (default `false`). */
  pole_exact?: PolePair<boolean>;
  /** The gradient at the poles is zero; needs `pole_continuity` (default `false`). */
  pole_flat?: PolePair<boolean>;
}

/** Weights, default all ones. */
function surfaceWeights(fnName: string, w: SplineVectorInput | undefined, m: number): number[] {
  if (w === undefined) return new Array<number>(m).fill(1);
  const ws = toNumericArray(fnName, w, 'w');
  if (ws.length !== m) throw new RangeError(`${fnName}: w must have the length of the data`);
  if (ws.some((v) => !Number.isFinite(v) || v < 0)) {
    throw new RangeError(`${fnName}: weights must be finite and non-negative`);
  }
  if (ws.every((v) => v === 0)) throw new RangeError(`${fnName}: all weights are zero`);
  return ws;
}

function rankThreshold(fnName: string, eps: number | undefined): number {
  const value = eps ?? 1e-16;
  if (!(value > 0 && value < 1)) throw new RangeError(`${fnName}: eps must be in (0, 1)`);
  return value;
}

/** Three equally long arrays of finite numbers. */
function readPoints(
  fnName: string,
  a: SplineVectorInput,
  b: SplineVectorInput,
  z: SplineVectorInput,
  names: readonly [string, string, string]
): [number[], number[], number[]] {
  const out = [a, b, z].map((v, i) => {
    const arr = toNumericArray(fnName, v, names[i]);
    assertFiniteArray(fnName, arr, names[i]);
    return arr;
  });
  if (out[0].length !== out[1].length || out[0].length !== out[2].length) {
    throw new RangeError(`${fnName}: ${names.join(', ')} must have the same length`);
  }
  return [out[0], out[1], out[2]];
}

function planarFit(
  fnName: string,
  x: SplineVectorInput,
  y: SplineVectorInput,
  z: SplineVectorInput,
  knots: readonly [SplineVectorInput, SplineVectorInput] | null,
  o: SmoothBivariateSplineOptions
): SurfaceFit & { kx: number; ky: number } {
  const [xs, ys, zs] = readPoints(fnName, x, y, z, ['x', 'y', 'z']);
  const kx = o.kx ?? 3;
  const ky = o.ky ?? 3;
  for (const k of [kx, ky]) {
    if (!Number.isInteger(k) || k < 1 || k > 5) {
      throw new RangeError(`${fnName}: kx and ky must be integers in [1, 5]`);
    }
  }
  const m = xs.length;
  if (m < (kx + 1) * (ky + 1)) {
    throw new RangeError(`${fnName}: need at least ${(kx + 1) * (ky + 1)} data points`);
  }
  if (o.bbox !== undefined && o.bbox.length !== 4) {
    throw new RangeError(`${fnName}: bbox must have 4 entries`);
  }
  const s = knots === null ? (o.s ?? m) : null;
  if (s !== null && !(Number.isFinite(s) && s >= 0)) {
    throw new RangeError(`${fnName}: s must be a finite non-negative number`);
  }
  const axis = (data: number[], k: number, at: 0 | 1): SurfaceAxis => {
    const name = at === 0 ? 'tx' : 'ty';
    const inner = knots === null ? [] : toNumericArray(fnName, knots[at], name);
    if (inner.length > 0) assertStrictIncreasing(fnName, inner, 1, name);
    let min = Infinity;
    let max = -Infinity;
    for (const v of data) {
      min = Math.min(min, v);
      max = Math.max(max, v);
    }
    for (const v of inner) {
      if (!(v > (o.bbox?.[2 * at] ?? min) && v < (o.bbox?.[2 * at + 1] ?? max))) {
        throw new RangeError(
          `${fnName}: the interior knots ${name} must lie inside the base rectangle`
        );
      }
    }
    const lo = o.bbox?.[2 * at] ?? min;
    const hi = o.bbox?.[2 * at + 1] ?? max;
    if (!(lo <= min && hi >= max && lo < hi)) {
      throw new RangeError(`${fnName}: the base rectangle must contain the data`);
    }
    const nest = Math.max(k + 1 + Math.floor(Math.sqrt(m / 2)), 2 * (k + 1));
    return { data, lo, hi, k, inner, nest };
  };
  const fit = fitTensorSurface(
    axis(xs, kx, 0),
    axis(ys, ky, 1),
    zs,
    surfaceWeights(fnName, o.w, m),
    s,
    rankThreshold(fnName, o.eps),
    fnName
  );
  return { ...fit, kx, ky };
}

/**
 * Smoothing bivariate spline for scattered data (SciPy `SmoothBivariateSpline`).
 *
 * The knots are found automatically. The result has the smallest jumps of its
 * highest derivatives under `sum((w * (z - g(x, y)))^2) <= s`. The property
 * {@link SmoothBivariateSpline.ier} tells how the search ended; a value above
 * zero means that the bound was not reached. Evaluation outside the base
 * rectangle continues the outer polynomial pieces.
 *
 * @example
 * // z = x * y at 25 scattered points, no smoothing needed for a bilinear function
 * const f = new SmoothBivariateSpline(xs, ys, zs, { s: 0.01 });
 * f.ev(0.5, 0.5);
 */
export class SmoothBivariateSpline extends BivariateSpline {
  /**
   * FITPACK status: `0` residual equal to `s`, `-1` interpolating, `-2` a
   * polynomial satisfies the condition, `1` more knots needed than allowed,
   * `2` or `3` no convergence, `4` more coefficients than data points, `5` no
   * admissible knot position left. For `1` to `5` try a larger `s`.
   */
  public readonly ier: SurfaceStatus;
  /** Numerical rank of the system; below the number of coefficients the minimum-norm solution is used. */
  public readonly rank: number;

  /**
   * Fit the smoothing surface.
   *
   * @param x - x coordinates of the points, in any order
   * @param y - y coordinates
   * @param z - Values
   * @param options - `w`, `bbox`, `kx`, `ky`, `s`, `eps`
   */
  public constructor(
    x: SplineVectorInput,
    y: SplineVectorInput,
    z: SplineVectorInput,
    options: SmoothBivariateSplineOptions = {}
  ) {
    const fit = planarFit('SmoothBivariateSpline', x, y, z, null, options);
    super(fit.tx, fit.ty, fit.c, fit.kx, fit.ky, fit.fp);
    this.ier = fit.ier;
    this.rank = fit.rank;
  }
}

/**
 * Weighted least-squares bivariate spline on given knots (SciPy `LSQBivariateSpline`).
 *
 * The default base rectangle is the range of the data. When the data leaves
 * some coefficients undetermined, the minimum-norm solution is returned and
 * {@link LSQBivariateSpline.rank} is smaller than the number of coefficients.
 *
 * @example
 * const f = new LSQBivariateSpline(xs, ys, zs, [0.5], [0.5]);
 * f.getResidual();
 */
export class LSQBivariateSpline extends BivariateSpline {
  /** Numerical rank of the least-squares system. */
  public readonly rank: number;

  /**
   * Fit the surface to the given knots.
   *
   * @param x - x coordinates of the points, in any order
   * @param y - y coordinates
   * @param z - Values
   * @param tx - Interior knots in x, strictly increasing
   * @param ty - Interior knots in y, strictly increasing
   * @param options - `w`, `bbox`, `kx`, `ky`, `eps`
   */
  public constructor(
    x: SplineVectorInput,
    y: SplineVectorInput,
    z: SplineVectorInput,
    tx: SplineVectorInput,
    ty: SplineVectorInput,
    options: LSQBivariateSplineOptions = {}
  ) {
    const fit = planarFit('LSQBivariateSpline', x, y, z, [tx, ty], options);
    super(fit.tx, fit.ty, fit.c, fit.kx, fit.ky, fit.fp);
    this.rank = fit.rank;
  }
}

/** Bicubic spline on the sphere with range checks of the angles. */
class SphereSpline extends BivariateSpline {
  private readonly phiRange: readonly [number, number] | null;

  protected constructor(
    fit: { t: number[]; p: number[]; c: number[]; fp: number },
    phiRange: readonly [number, number] | null
  ) {
    super(fit.t, fit.p, fit.c, 3, 3, fit.fp);
    this.phiRange = phiRange;
  }

  private checkAngles(
    fnName: string,
    theta: number | SplineVectorInput,
    phi: number | SplineVectorInput
  ): void {
    const list = (v: number | SplineVectorInput, name: string): number[] =>
      typeof v === 'number' ? [v] : toNumericArray(fnName, v, name);
    if (list(theta, 'theta').some((v) => v < 0 || v > Math.PI)) {
      throw new RangeError(`${fnName}: theta must be in [0, pi]`);
    }
    const range = this.phiRange;
    if (range !== null && list(phi, 'phi').some((v) => v < range[0] || v > range[1])) {
      throw new RangeError(`${fnName}: phi must be in [0, 2 pi]`);
    }
  }

  /** Wrap longitudes into the base period when the class accepts any longitude. */
  private wrapPhi(phi: number | SplineVectorInput): number | number[] {
    const lo = this.ty[3];
    const wrap = (v: number): number => {
      if (this.phiRange !== null || (v >= lo && v <= lo + TWO_PI)) return v;
      const r = (v - lo) % TWO_PI;
      return lo + (r < 0 ? r + TWO_PI : r);
    };
    return typeof phi === 'number'
      ? wrap(phi)
      : toNumericArray('SphereSpline', phi, 'phi').map(wrap);
  }

  /**
   * Values at the points `(theta[i], phi[i])`.
   *
   * @param theta - Colatitudes in `[0, pi]`
   * @param phi - Longitudes
   * @param dtheta - Derivative order in `theta`
   * @param dphi - Derivative order in `phi`
   */
  public override ev(theta: number, phi: number, dtheta?: number, dphi?: number): number;
  public override ev(
    theta: SplineVectorInput,
    phi: SplineVectorInput,
    dtheta?: number,
    dphi?: number
  ): number[];
  public override ev(
    theta: number | SplineVectorInput,
    phi: number | SplineVectorInput,
    dtheta = 0,
    dphi = 0
  ): number | number[] {
    this.checkAngles('ev', theta, phi);
    const wrapped = this.wrapPhi(phi);
    if (typeof theta === 'number' && typeof wrapped === 'number') {
      return super.ev(theta, wrapped, dtheta, dphi);
    }
    return super.ev(
      toNumericArray('ev', theta, 'theta'),
      toNumericArray('ev', wrapped, 'phi'),
      dtheta,
      dphi
    );
  }

  /**
   * Values on the grid `theta x phi` (`grid = true`, default) or at pairs.
   *
   * @param theta - Colatitudes in `[0, pi]`
   * @param phi - Longitudes
   * @param dtheta - Derivative order in `theta`
   * @param dphi - Derivative order in `phi`
   * @param grid - Evaluate on the outer grid
   */
  public override evaluate(
    theta: number | SplineVectorInput,
    phi: number | SplineVectorInput,
    dtheta = 0,
    dphi = 0,
    grid = true
  ): number | number[] | number[][] {
    this.checkAngles('evaluate', theta, phi);
    return super.evaluate(theta, this.wrapPhi(phi), dtheta, dphi, grid);
  }
}

function sphereFit(
  fnName: string,
  theta: SplineVectorInput,
  phi: SplineVectorInput,
  r: SplineVectorInput,
  knots: readonly [SplineVectorInput, SplineVectorInput] | null,
  o: SmoothSphereBivariateSplineOptions
): SphereFit {
  const [ts, ps, rs] = readPoints(fnName, theta, phi, r, ['theta', 'phi', 'r']);
  if (ts.length < 2) throw new RangeError(`${fnName}: need at least 2 data points`);
  if (ts.some((v) => v < 0 || v > Math.PI)) {
    throw new RangeError(`${fnName}: theta must be in [0, pi]`);
  }
  if (ps.some((v) => v < 0 || v > TWO_PI)) {
    throw new RangeError(`${fnName}: phi must be in [0, 2 pi]`);
  }
  const s = knots === null ? (o.s ?? 0) : null;
  if (s !== null && !(Number.isFinite(s) && s >= 0)) {
    throw new RangeError(`${fnName}: s must be a finite non-negative number`);
  }
  const inner = { theta: [] as number[], phi: [] as number[] };
  if (knots !== null) {
    inner.theta = toNumericArray(fnName, knots[0], 'tt');
    inner.phi = toNumericArray(fnName, knots[1], 'tp');
    if (inner.theta.length > 0) assertStrictIncreasing(fnName, inner.theta, 1, 'tt');
    assertStrictIncreasing(fnName, inner.phi, 3, 'tp');
    if (inner.theta.some((v) => !(v > 0 && v < Math.PI))) {
      throw new RangeError(`${fnName}: the knots tt must be in (0, pi)`);
    }
    if (inner.phi.some((v) => !(v > 0 && v < TWO_PI))) {
      throw new RangeError(`${fnName}: the knots tp must be in (0, 2 pi)`);
    }
  }
  return fitSphere(
    ts,
    ps,
    rs,
    surfaceWeights(fnName, o.w, ts.length),
    s,
    inner,
    rankThreshold(fnName, o.eps),
    fnName
  );
}

const SPHERE_FAILURES: Readonly<Record<number, string>> = {
  1: 'the fit needs more knots than FITPACK allows for this number of points; s is too small',
  2: 'the iteration for the smoothing parameter failed; s is too small',
  3: 'the iteration for the smoothing parameter did not converge; s is too small',
  4: 'the fit needs more coefficients than there are data points; s or the weights are too small',
  5: 'no admissible knot position is left; s is too small or an outlier has a large weight',
};

/**
 * Smoothing bicubic spline for scattered data on the sphere
 * (SciPy `SmoothSphereBivariateSpline`).
 *
 * `theta` is the colatitude in `[0, pi]`, `phi` the longitude in `[0, 2 pi]`.
 * The spline is periodic in `phi` and has a continuous gradient at the poles.
 *
 * @throws RangeError when the residual bound `s` cannot be reached
 *
 * @example
 * const f = new SmoothSphereBivariateSpline(theta, phi, r, { s: 3.5 });
 * f.ev(Math.PI / 4, 1);
 */
export class SmoothSphereBivariateSpline extends SphereSpline {
  /** `0` residual equal to `s`, `-1` interpolating, `-2` a function of `theta` alone suffices. */
  public readonly ier: SurfaceStatus;

  /**
   * Fit the smoothing spline on the sphere.
   *
   * @param theta - Colatitudes in `[0, pi]`
   * @param phi - Longitudes in `[0, 2 pi]`
   * @param r - Values
   * @param options - `w`, `s`, `eps`
   */
  public constructor(
    theta: SplineVectorInput,
    phi: SplineVectorInput,
    r: SplineVectorInput,
    options: SmoothSphereBivariateSplineOptions = {}
  ) {
    const fnName = 'SmoothSphereBivariateSpline';
    const fit = sphereFit(fnName, theta, phi, r, null, options);
    if (fit.ier > 0) throw new RangeError(`${fnName}: ${SPHERE_FAILURES[fit.ier]}`);
    super({ t: fit.tt, p: fit.tp, c: fit.c, fp: fit.fp }, [0, TWO_PI]);
    this.ier = fit.ier;
  }
}

/**
 * Weighted least-squares bicubic spline on the sphere with given knots
 * (SciPy `LSQSphereBivariateSpline`).
 *
 * The knots `tp` need at least three entries: a periodic cubic spline cannot
 * represent `cos(phi)` at the poles with fewer.
 *
 * @example
 * const f = new LSQSphereBivariateSpline(theta, phi, r, [1, 2], [1.5, 3, 4.5]);
 * f.evaluate([0.5, 1], [0, 1, 2]);
 */
export class LSQSphereBivariateSpline extends SphereSpline {
  /** Numerical rank of the least-squares system. */
  public readonly rank: number;

  /**
   * Fit the spline on the sphere to the given knots.
   *
   * @param theta - Colatitudes in `[0, pi]`
   * @param phi - Longitudes in `[0, 2 pi]`
   * @param r - Values
   * @param tt - Interior knots in `(0, pi)`
   * @param tp - Interior knots in `(0, 2 pi)`
   * @param options - `w`, `eps`
   */
  public constructor(
    theta: SplineVectorInput,
    phi: SplineVectorInput,
    r: SplineVectorInput,
    tt: SplineVectorInput,
    tp: SplineVectorInput,
    options: LSQSphereBivariateSplineOptions = {}
  ) {
    const fit = sphereFit('LSQSphereBivariateSpline', theta, phi, r, [tt, tp], options);
    super({ t: fit.tt, p: fit.tp, c: fit.c, fp: fit.fp }, [0, TWO_PI]);
    this.rank = fit.rank;
  }
}

function gridFit(
  u: SplineVectorInput,
  v: SplineVectorInput,
  r: readonly (readonly number[])[],
  o: RectSphereBivariateSplineOptions
): SphereGridFit {
  const fnName = 'RectSphereBivariateSpline';
  const us = toNumericArray(fnName, u, 'u');
  const vs = toNumericArray(fnName, v, 'v');
  const rs = toNumericMatrix(fnName, r, 'r');
  assertStrictIncreasing(fnName, us, 1, 'u');
  assertStrictIncreasing(fnName, vs, 4, 'v');
  if (!(us[0] > 0 && us[us.length - 1] < Math.PI)) {
    throw new RangeError(`${fnName}: u must be in (0, pi)`);
  }
  if (!(vs[0] >= -Math.PI && vs[0] < Math.PI)) {
    throw new RangeError(`${fnName}: v[0] must be in [-pi, pi)`);
  }
  if (!(vs[vs.length - 1] < vs[0] + TWO_PI)) {
    throw new RangeError(`${fnName}: v must span less than 2 pi`);
  }
  if (rs.length !== us.length || rs.some((row) => row.length !== vs.length)) {
    throw new RangeError(`${fnName}: r must have the shape [u.length, v.length]`);
  }
  rs.forEach((row, i) => assertFiniteArray(fnName, row, `r[${i}]`));
  const s = o.s ?? 0;
  if (!(Number.isFinite(s) && s >= 0)) {
    throw new RangeError(`${fnName}: s must be a finite non-negative number`);
  }
  const at = <T>(pair: PolePair<T> | undefined, q: 0 | 1, fallback: T): T => {
    if (pair === undefined) return fallback;
    return Array.isArray(pair) ? (pair as readonly T[])[q] : (pair as T);
  };
  const pole = (q: 0 | 1): PoleCondition => {
    const value = at<number | null>(o.pole_values, q, null);
    if (value !== null && !(typeof value === 'number' && Number.isFinite(value))) {
      throw new TypeError(`${fnName}: pole_values must be finite numbers or null`);
    }
    const condition = {
      smooth: at(o.pole_continuity, q, false),
      value,
      exact: at(o.pole_exact, q, false),
      flat: at(o.pole_flat, q, false),
    };
    if (condition.flat && !condition.smooth) {
      throw new RangeError(`${fnName}: pole_flat needs pole_continuity`);
    }
    return condition;
  };
  const north = pole(0);
  const south = pole(1);
  let least = 4;
  for (const p of [north, south]) {
    if (p.value !== null) least--;
    if (p.smooth && p.flat) least--;
  }
  if (us.length < Math.max(1, least)) {
    throw new RangeError(`${fnName}: need at least ${Math.max(1, least)} colatitudes`);
  }
  return fitSphereGrid(us, vs, rs, s, north, south, fnName);
}

/**
 * Bicubic spline for data on a latitude-longitude grid of the sphere
 * (SciPy `RectSphereBivariateSpline`).
 *
 * `u` is the colatitude in `(0, pi)`, `v` the longitude. The spline is
 * periodic in `v`, takes one value at each pole, and with `pole_continuity`
 * also has a continuous gradient there. Longitudes outside the base period
 * are wrapped.
 *
 * With `s = 0` the grid values do not determine a pole value or gradient that
 * the caller leaves open. As in FITPACK these come from a least-squares spline
 * with a knot at every second colatitude.
 *
 * @example
 * const f = new RectSphereBivariateSpline(lats, lons, r, { pole_continuity: true });
 * f.ev(0, 0); // the value at the north pole
 */
export class RectSphereBivariateSpline extends SphereSpline {
  /** `0` residual equal to `s`, `-1` interpolating, `-2` no interior knots, `2` or `3` no convergence. */
  public readonly ier: SurfaceStatus;

  /**
   * Fit the spline to a grid on the sphere.
   *
   * @param u - Colatitudes, strictly increasing in `(0, pi)`
   * @param v - Longitudes, strictly increasing, `v[0]` in `[-pi, pi)`, less than one turn
   * @param r - Values `r[i][j]` at `(u[i], v[j])`
   * @param options - `s`, `pole_continuity`, `pole_values`, `pole_exact`, `pole_flat`
   */
  public constructor(
    u: SplineVectorInput,
    v: SplineVectorInput,
    r: readonly (readonly number[])[],
    options: RectSphereBivariateSplineOptions = {}
  ) {
    const fit = gridFit(u, v, r, options);
    super({ t: fit.tu, p: fit.tv, c: fit.c, fp: fit.fp }, null);
    this.ier = fit.ier;
  }
}
