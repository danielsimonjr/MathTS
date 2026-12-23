/**
 * Least-squares spline whose number of intervals is chosen by a Durbin-Watson
 * test on the residuals: Mathcad `Spline2` and `DWS`.
 */

import { betaCDF, durbinWatson } from '@danielsimonjr/mathts-statistics/internal/analysis';
import type { BinterpResult } from '../splines-and-interpolation/bspline-ops.js';
import {
  assertFiniteArray,
  assertStrictIncreasing,
  toNumericArray,
  type SplineVectorInput,
} from '../splines-and-interpolation/helpers.js';
import { evalBSplineBasisOrder } from '../splines-and-interpolation/knots.js';
import { clampedKnots } from './smoothing-core.js';
import { checkSplineKnots } from './knot-checks.js';
import { make_lsq_spline } from './smoothing-curves.js';

/** Options for {@link Spline2}. */
export interface Spline2Options {
  /** Standard deviations of the data (default all equal). */
  vw?: SplineVectorInput;
  /** Break points of the intervals, from `vx[0]` to the last `vx`; turns the selection off. */
  u?: SplineVectorInput;
  /** Rejection level of the Durbin-Watson test in `(0, 1)` (default `0.05`). */
  level?: number;
}

/** Result of {@link Spline2}. It is accepted by {@link DWS} and `Binterp(x, b)`. */
export interface Spline2Result extends BinterpResult {
  /** Degree of the spline. */
  readonly degree: number;
  /** Number of intervals. */
  readonly intervals: number;
  /** Break points of the intervals. */
  readonly breaks: number[];
  /** Probability of a smaller Durbin-Watson statistic for uncorrelated normal errors. */
  readonly pValue: number;
  /** The test accepts the residuals as uncorrelated (`pValue >= level`). */
  readonly accepted: boolean;
  /** Mathcad layout: degree, number of intervals, break points, coefficients, DW statistic. */
  readonly vector: number[];
}

/**
 * Probability of a Durbin-Watson statistic below `d` for a regression with the
 * given design rows and independent normal errors.
 *
 * `d / 4` is approximated by the beta distribution with the exact mean and
 * variance of the statistic (Durbin and Watson, Biometrika 38 (1951) 159-178).
 *
 * @internal
 */
export function durbinWatsonProbability(design: readonly (readonly number[])[], d: number): number {
  const n = design.length;
  const basis: Float64Array[] = [];
  for (let j = 0; j < design[0].length; j++) {
    const v = Float64Array.from(design, (row) => row[j]);
    // Two passes of Gram-Schmidt keep the basis orthogonal to rounding level.
    for (let pass = 0; pass < 2; pass++) {
      for (const q of basis) {
        let s = 0;
        for (let i = 0; i < n; i++) s += q[i] * v[i];
        for (let i = 0; i < n; i++) v[i] -= s * q[i];
      }
    }
    let norm = 0;
    for (const x of v) norm += x * x;
    norm = Math.sqrt(norm);
    for (let i = 0; i < n; i++) v[i] /= norm;
    basis.push(v);
  }
  // A is the matrix of sum (e[i] - e[i-1])^2.
  const applyA = (q: Float64Array): Float64Array =>
    q.map((v, i) => (i > 0 ? v - q[i - 1] : 0) + (i < n - 1 ? v - q[i + 1] : 0));
  const images = basis.map(applyA);
  let first = 2 * n - 2;
  let second = 6 * n - 8;
  images.forEach((image, a) => {
    for (let i = 0; i < n; i++) {
      first -= image[i] * basis[a][i];
      second -= 2 * image[i] * image[i];
    }
    for (const q of basis) {
      let s = 0;
      for (let i = 0; i < n; i++) s += image[i] * q[i];
      second += s * s;
    }
  });
  const dof = n - basis.length;
  const mean = first / dof;
  const variance = (2 * (second - first * mean)) / (dof * (dof + 2));
  const m = mean / 4;
  const total = (m * (1 - m) * 16) / variance - 1;
  return betaCDF(Math.min(1, Math.max(0, d / 4)), m * total, (1 - m) * total);
}

/**
 * Least-squares spline with automatic number of intervals (Mathcad `Spline2`).
 *
 * The search starts with one interval and adds intervals with equal numbers of
 * data points until the Durbin-Watson test no longer rejects the hypothesis of
 * uncorrelated residuals. A higher `level` rejects more easily and gives more
 * intervals. When no number of intervals passes, the fit with the largest
 * probability is returned and `accepted` is `false`.
 *
 * Reference for the principle: B. J. Thijsse, M. A. Hollanders, J. Hendrikse,
 * Computers in Physics 12 (1998) 393-399. Mathcad does not publish its search
 * order, so its break points can differ.
 *
 * @param vx - Strictly increasing abscissae
 * @param vy - Values
 * @param n - Degree of the spline: 1, 2 or 3
 * @param options - `vw`, `u`, `level`
 * @returns Spline, break points and test statistic
 *
 * @example
 * const b = Spline2(vx, vy, 3);
 * b.evaluate(1.5);
 * DWS(b); // close to 2 for a good fit
 */
export function Spline2(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  n: 1 | 2 | 3 = 3,
  options: Spline2Options = {}
): Spline2Result {
  const fnName = 'Spline2';
  const x = toNumericArray(fnName, vx, 'vx');
  const y = toNumericArray(fnName, vy, 'vy');
  if (n !== 1 && n !== 2 && n !== 3) throw new RangeError(`${fnName}: n must be 1, 2 or 3`);
  const m = x.length;
  assertStrictIncreasing(fnName, x, n + 3, 'vx');
  assertFiniteArray(fnName, x, 'vx');
  assertFiniteArray(fnName, y, 'vy');
  if (y.length !== m) throw new RangeError(`${fnName}: vx and vy must have the same length`);
  const sigma = options.vw === undefined ? null : toNumericArray(fnName, options.vw, 'vw');
  if (sigma !== null && (sigma.length !== m || sigma.some((v) => !(v > 0 && v < Infinity)))) {
    throw new RangeError(`${fnName}: vw must hold ${m} positive numbers`);
  }
  const level = options.level ?? 0.05;
  if (!(level > 0 && level < 1)) throw new RangeError(`${fnName}: level must be in (0, 1)`);
  const w = sigma === null ? new Array<number>(m).fill(1) : sigma.map((v) => 1 / v);
  const size = y.reduce((acc, v, i) => acc + (w[i] * v) ** 2, 0);

  const fit = (inner: readonly number[]): Spline2Result => {
    const t = clampedKnots(inner, x[0], x[m - 1], n);
    const spline = make_lsq_spline(x, y, t, n, w);
    const residuals = spline.evaluate(x).map((v, i) => w[i] * (y[i] - v));
    const rss = residuals.reduce((acc, v) => acc + v * v, 0);
    // Residuals of pure rounding error carry no information; 2 is the uncorrelated value.
    const exact = rss <= 1e-26 * size;
    const dw = exact ? 2 : durbinWatson(residuals);
    const count = spline.c.length;
    const design = x.map((v, i) => {
      const b = evalBSplineBasisOrder(t, n + 1, v);
      const row = new Array<number>(count).fill(0);
      b.values.forEach((value, q) => {
        row[b.span - n + q] = w[i] * value;
      });
      return row;
    });
    const pValue = exact ? 1 : durbinWatsonProbability(design, dw);
    const breaks = [x[0], ...inner, x[m - 1]];
    return {
      spline,
      knots: [...spline.t],
      tck: spline.tck,
      dw,
      evaluate: spline.evaluate.bind(spline),
      degree: n,
      intervals: breaks.length - 1,
      breaks,
      pValue,
      accepted: pValue >= level,
      vector: [n, breaks.length - 1, ...breaks, ...spline.c, dw],
    };
  };

  if (options.u !== undefined) {
    const u = toNumericArray(fnName, options.u, 'u');
    assertStrictIncreasing(fnName, u, 2, 'u');
    if (u[0] !== x[0] || u[u.length - 1] !== x[m - 1]) {
      throw new RangeError(`${fnName}: u must start at the first and end at the last vx`);
    }
    if (u.length - 1 + n > m - 2) {
      throw new RangeError(`${fnName}: too many intervals for ${m} data points`);
    }
    checkSplineKnots(fnName, x, clampedKnots(u.slice(1, -1), u[0], u[u.length - 1], n), n);
    return fit(u.slice(1, -1));
  }
  let best = fit([]);
  for (let intervals = 2; !best.accepted && intervals + n <= m - 2; intervals++) {
    const inner = Array.from({ length: intervals - 1 }, (_, j) => {
      const at = ((j + 1) * (m - 1)) / intervals;
      const i = Math.min(m - 2, Math.floor(at));
      return x[i] + (at - i) * (x[i + 1] - x[i]);
    });
    const next = fit(inner);
    if (next.pValue > best.pValue) best = next;
  }
  return best;
}

/**
 * Durbin-Watson statistic of a {@link Spline2} fit (Mathcad `DWS`).
 *
 * @param b - Result of `Spline2` or `Binterp`, or the `vector` of a `Spline2` result
 * @returns Statistic in `[0, 4]`; about `2` means uncorrelated residuals
 *
 * @example
 * DWS(Spline2(vx, vy, 3));
 */
export function DWS(b: BinterpResult | SplineVectorInput): number {
  if (b !== null && typeof b === 'object' && 'dw' in b && typeof b.dw === 'number') return b.dw;
  const v = toNumericArray('DWS', b as SplineVectorInput, 'b');
  const [degree, intervals] = v;
  if (v.length < 6 || v.length !== 2 + (intervals + 1) + (intervals + degree) + 1) {
    throw new RangeError('DWS: b is not the vector of a Spline2 result');
  }
  return v[v.length - 1];
}
