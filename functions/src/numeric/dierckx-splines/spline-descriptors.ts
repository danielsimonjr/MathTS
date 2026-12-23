/**
 * B-spline curve through control points (`BSplineFunction`) and the accessors
 * `SplineClosed`, `SplineDegree`, `SplineKnots` and `SplineWeights`, which carry
 * the names of the Wolfram Language spline options.
 */

import { BSpline } from '../splines-and-interpolation/bspline-ops.js';
import {
  assertFiniteArray,
  assertNonDecreasing,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from '../splines-and-interpolation/helpers.js';
import { evalBSplineBasisOrder } from '../splines-and-interpolation/knots.js';
import { BSplineSurface } from '../splines-and-interpolation/surfaces-and-smoothing.js';
import { BSplineCurve } from './smoothing-curves.js';

/** Options for {@link BSplineFunction}. */
export interface BSplineFunctionOptions {
  /** Degree (default `3`, or the number of control points minus one when that is smaller). */
  splineDegree?: number;
  /** `'clamped'` (default), `'unclamped'` uniform knots, or an explicit knot vector. */
  splineKnots?: 'clamped' | 'unclamped' | SplineVectorInput;
  /** Positive weights of the control points (default: all equal). */
  splineWeights?: SplineVectorInput;
  /** Close the curve smoothly (default `false`); the knots are then uniform. */
  splineClosed?: boolean;
}

/**
 * B-spline or NURBS curve for given control points (Wolfram `BSplineFunction`).
 *
 * The parameter runs from 0 to 1 unless explicit knots give another base
 * interval. The control points are not interpolated, except for the first and
 * the last one of a clamped curve.
 *
 * @example
 * const f = new BSplineFunction([[0, 0], [1, 2], [2, 0]], { splineDegree: 2 });
 * f.evaluate(0.5); // [1, 1]
 */
export class BSplineFunction {
  /** Control points; for a closed curve the first ones are repeated at the end. */
  public readonly controlPoints: readonly (readonly number[])[];
  /** Full knot vector. */
  public readonly knots: readonly number[];
  /** Degree. */
  public readonly degree: number;
  /** Weights of `controlPoints`, or `null` for a polynomial spline. */
  public readonly weights: readonly number[] | null;
  /** The curve is closed. */
  public readonly closed: boolean;

  /**
   * Create the curve or surface from its control points.
   *
   * @param points - Control points `[n][dim]`
   * @param options - `splineDegree`, `splineKnots`, `splineWeights`, `splineClosed`
   */
  public constructor(points: readonly (readonly number[])[], options: BSplineFunctionOptions = {}) {
    const fnName = 'BSplineFunction';
    const pts = toNumericMatrix(fnName, points, 'points');
    if (pts.length < 2 || pts[0].length === 0) {
      throw new RangeError(`${fnName}: need at least 2 control points`);
    }
    for (const p of pts) {
      if (p.length !== pts[0].length) {
        throw new RangeError(`${fnName}: all control points must have the same dimension`);
      }
      assertFiniteArray(fnName, p, 'points');
    }
    const given = pts.length;
    const degree = options.splineDegree ?? Math.min(3, given - 1);
    if (!Number.isInteger(degree) || degree < 1 || degree >= given) {
      throw new RangeError(`${fnName}: splineDegree must be an integer in [1, ${given - 1}]`);
    }
    const weights =
      options.splineWeights === undefined
        ? null
        : toNumericArray(fnName, options.splineWeights, 'splineWeights');
    if (weights !== null && (weights.length !== given || !weights.every((v) => v > 0))) {
      throw new RangeError(`${fnName}: splineWeights must hold ${given} positive numbers`);
    }
    if (weights !== null) assertFiniteArray(fnName, weights, 'splineWeights');
    const closed = options.splineClosed ?? false;
    if (closed) {
      for (let i = 0; i < degree; i++) {
        pts.push([...pts[i]]);
        weights?.push(weights[i]);
      }
    }
    const count = pts.length;
    const choice = options.splineKnots ?? 'clamped';
    const spans = count - degree;
    let knots: number[];
    if (typeof choice === 'string') {
      if (choice !== 'clamped' && choice !== 'unclamped') {
        throw new RangeError(`${fnName}: splineKnots must be 'clamped', 'unclamped' or an array`);
      }
      knots = Array.from({ length: count + degree + 1 }, (_, i) => (i - degree) / spans);
      if (choice === 'clamped' && !closed) {
        knots = knots.map((v) => Math.min(1, Math.max(0, v)));
      }
    } else {
      knots = toNumericArray(fnName, choice, 'splineKnots');
      if (knots.length !== count + degree + 1) {
        throw new RangeError(`${fnName}: splineKnots must have ${count + degree + 1} entries`);
      }
      assertNonDecreasing(fnName, knots, 2 * degree + 2, 'splineKnots');
      if (!(knots[degree] < knots[count])) {
        throw new RangeError(`${fnName}: the base interval of splineKnots is empty`);
      }
      if (closed && !periodicSpacing(knots, degree)) {
        throw new RangeError(`${fnName}: the knots of a closed curve must repeat periodically`);
      }
    }
    this.controlPoints = pts;
    this.knots = knots;
    this.degree = degree;
    this.weights = weights;
    this.closed = closed;
  }

  /**
   * Points of the curve.
   *
   * @param u - Parameter or parameters; outside the base interval the outer pieces continue
   * @returns One point, or one point per parameter
   */
  public evaluate(u: number): number[];
  public evaluate(u: SplineVectorInput): number[][];
  public evaluate(u: number | SplineVectorInput): number[] | number[][] {
    if (typeof u !== 'number') {
      return toNumericArray('BSplineFunction', u, 'u').map((v) => this.evaluate(v));
    }
    const dim = this.controlPoints[0].length;
    if (Number.isNaN(u)) return new Array<number>(dim).fill(NaN);
    const { span, values } = evalBSplineBasisOrder([...this.knots], this.degree + 1, u);
    const out = new Array<number>(dim).fill(0);
    let total = 0;
    values.forEach((b, r) => {
      const at = span - this.degree + r;
      const w = this.weights === null ? b : b * this.weights[at];
      total += w;
      this.controlPoints[at].forEach((v, d) => {
        out[d] += w * v;
      });
    });
    return this.weights === null ? out : out.map((v) => v / total);
  }
}

/** The knot spacing repeats after one period, on the whole knot vector. */
function periodicSpacing(t: readonly number[], k: number): boolean {
  const n = t.length - k - 1;
  const shift = n - k;
  const period = t[n] - t[k];
  for (let i = 0; i + shift < t.length; i++) {
    if (Math.abs(t[i + shift] - t[i] - period) > 1e-12 * Math.abs(period)) return false;
  }
  return true;
}

function closedAlong(
  t: readonly number[],
  k: number,
  same: (i: number, j: number) => boolean
): boolean {
  const shift = t.length - 2 * k - 1;
  if (!periodicSpacing(t, k)) return false;
  for (let i = 0; i < k; i++) if (!same(i, i + shift)) return false;
  return true;
}

const sameRow = (a: readonly number[], b: readonly number[]): boolean =>
  a.every((v, d) => Math.abs(v - b[d]) <= 1e-12 * Math.max(1, Math.abs(v)));

/** Spline objects with a descriptor. */
export type DescribedSpline = BSpline | BSplineCurve | BSplineFunction | BSplineSurface;

function unknownSpline(fnName: string): never {
  throw new TypeError(
    `${fnName}: expected a BSpline, BSplineCurve, BSplineFunction or BSplineSurface`
  );
}

/**
 * Whether a spline is closed: its knots and coefficients repeat after one period
 * (Wolfram option `SplineClosed`).
 *
 * @param spline - Spline object
 * @returns `true` or `false`; a pair `[u, v]` for a surface
 *
 * @example
 * SplineClosed(new BSplineFunction(points, { splineClosed: true })); // true
 */
export function SplineClosed(spline: BSplineSurface): [boolean, boolean];
export function SplineClosed(spline: BSpline | BSplineCurve | BSplineFunction): boolean;
export function SplineClosed(spline: DescribedSpline): boolean | [boolean, boolean] {
  if (spline instanceof BSplineFunction) return spline.closed;
  if (spline instanceof BSpline) {
    return closedAlong(spline.t, spline.k, (i, j) => sameRow([spline.c[i]], [spline.c[j]]));
  }
  if (spline instanceof BSplineCurve) {
    const { c, k, t } = spline;
    return closedAlong(t, k, (i, j) => c.every((col) => sameRow([col[i]], [col[j]])));
  }
  if (spline instanceof BSplineSurface) {
    const { controlPoints: p, degree, knots, weights: w } = spline;
    const alongU = (i: number, j: number): boolean =>
      p[i].every((v, q) => sameRow(v, p[j][q])) && (w === null || sameRow(w[i], w[j]));
    const alongV = (i: number, j: number): boolean =>
      p.every((row) => sameRow(row[i], row[j])) &&
      (w === null || w.every((row) => sameRow([row[i]], [row[j]])));
    return [closedAlong(knots[0], degree[0], alongU), closedAlong(knots[1], degree[1], alongV)];
  }
  return unknownSpline('SplineClosed');
}

/**
 * Degree of a spline (Wolfram option `SplineDegree`).
 *
 * @param spline - Spline object
 * @returns The degree; a pair `[ku, kv]` for a surface
 *
 * @example
 * SplineDegree(new BSplineFunction([[0, 0], [1, 1], [2, 0]])); // 2
 */
export function SplineDegree(spline: BSplineSurface): [number, number];
export function SplineDegree(spline: BSpline | BSplineCurve | BSplineFunction): number;
export function SplineDegree(spline: DescribedSpline): number | [number, number] {
  if (spline instanceof BSpline || spline instanceof BSplineCurve) return spline.k;
  if (spline instanceof BSplineFunction) return spline.degree;
  if (spline instanceof BSplineSurface) return [...spline.degree];
  return unknownSpline('SplineDegree');
}

/**
 * Knot vector of a spline (Wolfram option `SplineKnots`).
 *
 * @param spline - Spline object
 * @returns A copy of the full knot vector; a pair for a surface
 *
 * @example
 * SplineKnots(new BSplineFunction([[0, 0], [1, 1], [2, 0]])); // [0, 0, 0, 1, 1, 1]
 */
export function SplineKnots(spline: BSplineSurface): [number[], number[]];
export function SplineKnots(spline: BSpline | BSplineCurve | BSplineFunction): number[];
export function SplineKnots(spline: DescribedSpline): number[] | [number[], number[]] {
  if (spline instanceof BSpline || spline instanceof BSplineCurve) return [...spline.t];
  if (spline instanceof BSplineFunction) return [...spline.knots];
  if (spline instanceof BSplineSurface) return [[...spline.knots[0]], [...spline.knots[1]]];
  return unknownSpline('SplineKnots');
}

/**
 * Weights of the control points of a spline (Wolfram option `SplineWeights`).
 *
 * @param spline - Spline object
 * @returns One weight per control point (a matrix for a surface); a polynomial spline has ones
 *
 * @example
 * SplineWeights(new BSplineFunction([[1, 0], [1, 1], [0, 1]], { splineWeights: [1, 0.7, 1] }));
 * // [1, 0.7, 1]
 */
export function SplineWeights(spline: BSplineSurface): number[][];
export function SplineWeights(spline: BSpline | BSplineCurve | BSplineFunction): number[];
export function SplineWeights(spline: DescribedSpline): number[] | number[][] {
  if (spline instanceof BSpline) return spline.c.map(() => 1);
  if (spline instanceof BSplineCurve) return spline.c[0].map(() => 1);
  if (spline instanceof BSplineFunction) {
    return spline.weights === null ? spline.controlPoints.map(() => 1) : [...spline.weights];
  }
  if (spline instanceof BSplineSurface) {
    return spline.weights === null
      ? spline.controlPoints.map((row) => row.map(() => 1))
      : spline.weights.map((row) => [...row]);
  }
  return unknownSpline('SplineWeights');
}
