import type { PredictorInput } from '../../numeric/regression-fits/fit-kernel.js';
import { LoessModel, type LoessOptions } from '../../numeric/regression-fits/local-regression.js';
import type { SplineVectorInput } from '../../numeric/splines-and-interpolation/helpers.js';
import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { type ScientificVector, vectorCoordinates } from '@danielsimonjr/mathts-matrix/internal';
import { matrixResult, matrixVector, type OutputMatrix } from '../../shared/vector-transform.js';
type f64 = number;
type i32 = number;
import { linsolve } from './root-finding.js';
import { pchipEvaluate } from './pchip-end-slope.js';
import {
  buildCubicSplinePPoly,
  type CubicSplineBC,
} from '../../numeric/splines-and-interpolation/cubic-splines.js';
import {
  interp1d,
  type Interp1dKind,
  type Interp1dOptions,
  type UnitInterp1dOptions,
} from '../../numeric/splines-and-interpolation/interp1d.js';
import {
  fillOptionInYUnit,
  readUnitSamples,
  unitInterpolant,
  type NumericOrUnit,
  type NumericOrUnitVector,
} from '../../numeric/splines-and-interpolation/unit-samples.js';
import {
  griddata2DMethod,
  type Griddata2DMethod,
} from '../../numeric/splines-and-interpolation/scattered-nd.js';

// =============================================================================
// Interpolation
// =============================================================================

/**
 * Index of the interval `[xs[i], xs[i + 1]]` containing `x`, for nodes `xs[0..last]`.
 * `x` at or left of `xs[0]` gives 0 and `x` at or right of `xs[last]` gives `last - 1`;
 * an `x` that no interval contains (NaN) gives `last`, as the inline searches did.
 */
function bracket(xs: readonly number[], x: number, last: number): number {
  if (x <= xs[0]) return 0;
  if (x >= xs[last]) return last - 1;
  for (let i = 0; i < last; i++) {
    if (x >= xs[i] && x <= xs[i + 1]) return i;
  }
  return last;
}

/** Method names of {@link interpolate}. */
type InterpolateMethod =
  | 'linear'
  | 'lagrange'
  | 'spline'
  | 'nearest'
  | 'previous'
  | 'next'
  | 'pchip'
  | 'makima'
  | 'akima'
  | 'cubic'
  | 'quadratic';

/**
 * Unified interpolation API.
 *
 * The samples may be Units: the returned function then takes queries with the dimension of `xs` and
 * returns values in the unit of `ys`, and a numeric fill value of `options` is a Unit of `ys`.
 *
 * @param xs - Sorted x-coordinates
 * @param ys - Corresponding y-values
 * @param method - 'linear' | 'lagrange' | 'spline' | ... (default 'linear')
 * @returns Interpolation function
 */
export const interpolate = /* @__PURE__ */ mathTyped('interpolate', {
  'any, any': interpolateValue,
  'any, any, string': interpolateValue,
  'any, any, string, any': interpolateValue,
}) as InterpolateFn;

/** Samples of an interpolation: numbers, or numbers and Units. */
type SampleVector = ScientificVector | NumericOrUnitVector;

/** `Plain` when both sample vectors hold numbers only, `WithUnits` otherwise. */
type ForSamples<X, Y, Plain, WithUnits> = [X, Y] extends [ScientificVector, ScientificVector]
  ? Plain
  : WithUnits;

/** The interpolant of plain samples takes and returns numbers; that of Unit samples, Units. */
type InterpolantOf<X, Y> = ForSamples<X, Y, (x: f64) => f64, (x: NumericOrUnit) => NumericOrUnit>;

/**
 * Call signature of {@link interpolate}. It and {@link CsplineFn} are single signatures with the
 * same type parameters, so that a value that is one or the other stays callable.
 */
type InterpolateFn = <X extends SampleVector, Y extends SampleVector>(
  xs: X,
  ys: Y,
  method?: InterpolateMethod,
  options?: ForSamples<X, Y, Interp1dOptions, UnitInterp1dOptions>
) => InterpolantOf<X, Y>;

function interpolateValue(
  xData: ScientificVector | NumericOrUnitVector,
  yData: ScientificVector | NumericOrUnitVector,
  method: InterpolateMethod = 'linear',
  options?: Interp1dOptions | UnitInterp1dOptions
): ((x: f64) => f64) | ((x: NumericOrUnit) => NumericOrUnit) {
  const samples = readUnitSamples('interpolate', xData, yData);
  if (samples === null) {
    return interpolateNumbers(
      xData as ScientificVector,
      yData as ScientificVector,
      method,
      options as Interp1dOptions | undefined
    );
  }
  const numeric =
    options === undefined
      ? undefined
      : {
          ...options,
          fill_value: undefined,
          fillValue: fillOptionInYUnit(
            'interpolate',
            options.fillValue ?? options.fill_value,
            samples
          ),
        };
  return unitInterpolant(
    'interpolate',
    samples,
    interpolateNumbers(samples.xs, samples.ys, method, numeric)
  );
}

/** {@link interpolate} of plain numbers. */
function interpolateNumbers(
  xData: ScientificVector,
  yData: ScientificVector,
  method: InterpolateMethod,
  options?: Interp1dOptions
): (x: f64) => f64 {
  const xs = vectorCoordinates('interpolate', xData);
  const ys = vectorCoordinates('interpolate', yData);
  if (xs.length !== ys.length || xs.length < 2) {
    throw new Error('interpolate: need at least 2 matching data points');
  }

  switch (method) {
    case 'lagrange':
      return (x: f64) => {
        let result = 0;
        for (let i = 0; i < xs.length; i++) {
          let basis = 1;
          for (let j = 0; j < xs.length; j++) {
            if (i !== j) basis *= (x - xs[j]) / (xs[i] - xs[j]);
          }
          result += ys[i] * basis;
        }
        return result;
      };

    case 'spline': {
      // Natural cubic spline via shared builder (preserves exact backward-compatible values)
      const pp = buildCubicSplinePPoly(xs, ys, 'natural', true, 'interpolate');
      return (x: f64) => pp.evaluate(x);
    }

    case 'nearest':
    case 'previous':
    case 'next':
    case 'pchip':
    case 'makima':
    case 'akima':
    case 'cubic':
    case 'quadratic': {
      const fn = interp1d(xs, ys, {
        kind: method as Interp1dKind,
        boundsError: options?.boundsError ?? options?.bounds_error ?? false,
        fillValue: options?.fillValue ?? options?.fill_value ?? 'extrapolate',
        assumeSorted: options?.assumeSorted ?? options?.assume_sorted,
      });
      return (x: f64) => fn(x);
    }

    case 'linear':
    default:
      if (options !== undefined) {
        const fn = interp1d(xs, ys, { ...options, kind: 'linear' });
        return (x: f64) => fn(x);
      }
      return (x: f64) => {
        const i = bracket(xs, x, xs.length - 1);
        const t = (x - xs[i]) / (xs[i + 1] - xs[i]);
        return ys[i] + t * (ys[i + 1] - ys[i]);
      };
  }
}

/**
 * Cubic spline interpolation (defaults to natural boundary conditions for backward
 * compatibility; accepts an optional `bcType` such as `'cubic'` / `'not-a-knot'`,
 * `'parabolic'`, `'clamped'`, `'periodic'`, or `'natural'`). The samples may be Units, as for
 * {@link interpolate}.
 */
export const cspline = /* @__PURE__ */ mathTyped('cspline', {
  'any, any': (xs: ScientificVector, ys: ScientificVector) => interpolateValue(xs, ys, 'spline'),
  'any, any, any': (xs: ScientificVector, ys: ScientificVector, bcType: CubicSplineBC) => {
    const samples = readUnitSamples('cspline', xs, ys);
    if (samples !== null) {
      const unitPp = buildCubicSplinePPoly(samples.xs, samples.ys, bcType, undefined, 'cspline');
      return unitInterpolant('cspline', samples, (x) => unitPp.evaluate(x));
    }
    const xArr = vectorCoordinates('cspline', xs);
    const yArr = vectorCoordinates('cspline', ys);
    const pp = buildCubicSplinePPoly(xArr, yArr, bcType, undefined, 'cspline');
    return (x: f64) => pp.evaluate(x);
  },
}) as CsplineFn;

/** Call signature of {@link cspline}. */
type CsplineFn = <X extends SampleVector, Y extends SampleVector>(
  xs: X,
  ys: Y,
  bcType?: CubicSplineBC
) => InterpolantOf<X, Y>;

/**
 * PCHIP interpolation (delegates to the shared Fritsch-Carlson `pchipEvaluate` kernel).
 * The samples may be Units: `x` then has the dimension of the x-coordinates, and the result has the
 * unit of the y-values.
 */
export const pchip = /* @__PURE__ */ mathTyped('pchip', {
  'any, any, number | Unit': pchipValue,
}) as typeof pchipValue;

function pchipValue(xData: ScientificVector, yData: ScientificVector, x: f64): f64;
function pchipValue(
  xData: NumericOrUnitVector,
  yData: NumericOrUnitVector,
  x: NumericOrUnit
): NumericOrUnit;
function pchipValue(
  xData: NumericOrUnitVector,
  yData: NumericOrUnitVector,
  x: NumericOrUnit
): NumericOrUnit {
  const samples = readUnitSamples('pchip', xData, yData);
  if (samples !== null) {
    return unitInterpolant('pchip', samples, (q) => pchipNumbers(samples.xs, samples.ys, q))(x);
  }
  if (typeof x !== 'number') {
    throw new TypeError('pchip: x is a Unit but the samples are plain numbers');
  }
  return pchipNumbers(xData as ScientificVector, yData as ScientificVector, x);
}

function pchipNumbers(xData: ScientificVector, yData: ScientificVector, x: f64): f64 {
  const xs = vectorCoordinates('pchip', xData);
  const ys = vectorCoordinates('pchip', yData);
  if (xs.length < 2) throw new Error('pchip: need at least 2 points');
  return pchipEvaluate(xs, ys, x);
}

/**
 * Evaluate a Bezier curve at parameter t.
 *
 * @param controlPointsInput - Array of control points (each a number[])
 * @param t - Parameter in [0, 1]
 * @returns Point on curve
 */
export function bezierCurve(controlPointsInput: NativeMatrixInput<number[][]>, t: f64): number[] {
  const controlPoints: number[][] = nativeMatrixRows(controlPointsInput);
  if (controlPoints.length === 0) throw new Error('bezierCurve: need at least 1 control point');

  // De Casteljau's algorithm
  let points = controlPoints.map((p) => p.slice());
  while (points.length > 1) {
    points = points.slice(0, -1).map((p, i) => p.map((v, d) => (1 - t) * v + t * points[i + 1][d]));
  }
  return points[0];
}

/**
 * Evaluate a B-spline at parameter t.
 *
 * @param controlPointsInput - Array of control points
 * @param degree - Spline degree (must be < number of control points)
 * @param t - Parameter in [0, 1]
 * @returns Point on B-spline
 */
export function bspline(
  controlPointsInput: NativeMatrixInput<number[][]>,
  degree: i32,
  t: f64
): number[] {
  const controlPoints: number[][] = nativeMatrixRows(controlPointsInput);
  const n = controlPoints.length;
  const p = degree;

  if (n <= p) throw new Error('bspline: need more control points than degree');

  // Uniform clamped knot vector
  const m = n + p + 1;
  const knots = Array.from({ length: m }, (_, i) =>
    i <= p ? 0 : i >= m - p - 1 ? 1 : (i - p) / (n - p)
  );

  // Clamp t
  const tClamped = Math.max(0, Math.min(1 - 1e-15, t));

  // De Boor's algorithm
  // Find knot span
  let k = p;
  for (let i = p; i < n; i++) {
    if (tClamped >= knots[i] && tClamped < knots[i + 1]) {
      k = i;
      break;
    }
  }

  const dim = controlPoints[0].length;
  const d: number[][] = [];
  for (let j = 0; j <= p; j++) {
    d[j] = controlPoints[k - p + j].slice();
  }

  for (let r = 1; r <= p; r++) {
    for (let j = p; j >= r; j--) {
      const idx = k - p + j;
      const alpha = (tClamped - knots[idx]) / (knots[idx + p - r + 1] - knots[idx]);
      for (let dd = 0; dd < dim; dd++) {
        d[j][dd] = (1 - alpha) * d[j - 1][dd] + alpha * d[j][dd];
      }
    }
  }

  return d[p];
}

/**
 * LOESS/LOWESS locally weighted regression: a straight line fitted to the `k` nearest
 * samples of `x`, weighted by the tricube kernel `(1 − u³)³` of the distance scaled by
 * the neighbourhood radius.
 *
 * `k = min(n, max(2, ceil(bandwidth · n)))`, clamped to the `n` samples. The radius is
 * the distance of the `k`-th neighbour widened by a factor `1 + 1e-7`, as Cleveland's
 * lowess does, so neighbours exactly at that distance keep a tiny positive weight
 * instead of weight 0. When only two neighbours are selected, the farther one has a
 * weight near 0, so both get weight 1 and the fit is the straight line through them;
 * with two samples `loess` is linear interpolation. When the selected samples share one
 * `x`, the result is their mean.
 *
 * With an options object instead of `x`, `loess` returns a {@link LoessModel} (Mathcad
 * `loess(vx, vy, span)`): local quadratic or linear regression for one or more variables.
 *
 * @param xs - x-coordinates
 * @param ys - y-values
 * @param x - Point or points to evaluate, or the options `{ span, degree }`
 * @param bandwidth - Fraction of data to use (default 0.3); values above 1 use every sample
 * @returns Smoothed value at x, one value per point, or a model with `evaluate`
 *
 * @example
 * const model = loess(vx, vy, { span: 0.75 });
 * model.evaluate([1.5, 2.5]);
 */
export function loess(xs: number[], ys: number[], x: f64, bandwidth?: f64): f64;
export function loess(xs: number[], ys: number[], x: readonly f64[], bandwidth?: f64): f64[];
export function loess(xs: PredictorInput, ys: SplineVectorInput, x: LoessOptions): LoessModel;
export function loess(
  xs: PredictorInput,
  ys: SplineVectorInput,
  x: f64 | readonly f64[] | LoessOptions,
  bandwidth: f64 = 0.3
): f64 | f64[] | LoessModel {
  if (typeof x === 'object' && x !== null && !Array.isArray(x)) {
    return new LoessModel(xs, ys, x as LoessOptions);
  }
  if (Array.isArray(x)) {
    return x.map((v: f64) => loessAt(xs as number[], ys as number[], v, bandwidth));
  }
  return loessAt(xs as number[], ys as number[], x as f64, bandwidth);
}

function loessAt(xs: number[], ys: number[], x: f64, bandwidth: f64): f64 {
  const n = xs.length;
  const k = Math.min(n, Math.max(2, Math.ceil(bandwidth * n) || 2));

  // Find k nearest neighbors
  const dists = xs.map((xi, i) => ({ dist: Math.abs(xi - x), i }));
  dists.sort((a, b) => a.dist - b.dist);
  const neighbors = dists.slice(0, k);
  const maxDist = neighbors[k - 1].dist || 1;
  // Widen the radius slightly past the k-th distance so a neighbour at that distance
  // keeps a tiny positive weight (every selected neighbour would otherwise have u = 1
  // and weight 0 when all of them are equally far, and the fit would divide 0 by 0).
  const radius = maxDist * (1 + 1e-7);

  // Tricube kernel weights. With two selected neighbours the farther one sits at the edge
  // of the radius with a weight near 0, which would collapse the fit to the nearest value,
  // so both neighbours get weight 1 and the fit is the straight line through them.

  // Weighted linear regression
  let sw = 0,
    swx = 0,
    swy = 0,
    swxx = 0,
    swxy = 0;
  for (let j = 0; j < k; j++) {
    const { i, dist } = neighbors[j];
    const u = dist / radius;
    const w = k === 2 ? 1 : u < 1 ? Math.pow(1 - u * u * u, 3) : 0;
    sw += w;
    swx += w * xs[i];
    swy += w * ys[i];
    swxx += w * xs[i] * xs[i];
    swxy += w * xs[i] * ys[i];
  }

  // Scale-free singularity test (det is a product of two weight sums): the selected
  // samples share one x, up to rounding, so the result is their weighted mean.
  const det = sw * swxx - swx * swx;
  if (!(det > 1e-12 * sw * swxx)) return swy / sw;

  const a = (swxx * swy - swx * swxy) / det;
  const b = (sw * swxy - swx * swy) / det;
  return a + b * x;
}

/**
 * Scattered data gridding (`griddata`).
 *
 * Defaults to inverse-distance weighting (`'idw'`, power 2) for backward compatibility.
 * Also supports MATLAB/SciPy methods `'linear'` (Delaunay), `'nearest'`, `'cubic'`
 * (Clough-Tocher), `'natural'` (Sibson natural neighbor), and `'v4'` (biharmonic spline).
 *
 * @param pointsInput - Array of `[x, y]` data locations
 * @param values - Corresponding values
 * @param xi - x-coordinates of grid
 * @param yi - y-coordinates of grid
 * @param method - `'idw'` (default), `'linear'`, `'nearest'`, `'cubic'`, `'natural'`, or `'v4'`
 * @returns 2D array of interpolated values `[yi.length][xi.length]`
 */
export const griddata = /* @__PURE__ */ mathTyped('griddata', {
  'any, any, any, any': griddataValue,
  'any, any, any, any, string': griddataValue,
}) as typeof griddataValue;

function griddataValue(
  points: number[][],
  values: number[],
  xi: number[],
  yi: number[],
  method?: Griddata2DMethod
): number[][];
function griddataValue(
  points: NativeMatrixInput<number[][]>,
  values: ScientificVector,
  xi: ScientificVector,
  yi: ScientificVector,
  method?: Griddata2DMethod
): number[][] | OutputMatrix;
function griddataValue(
  pointsInput: NativeMatrixInput<number[][]>,
  valuesInput: ScientificVector,
  xGrid: ScientificVector,
  yGrid: ScientificVector,
  method: Griddata2DMethod = 'idw'
): number[][] | OutputMatrix {
  const points: number[][] = nativeMatrixRows(pointsInput);
  const values = vectorCoordinates('griddata', valuesInput);
  const xi = vectorCoordinates('griddata', xGrid);
  const yi = vectorCoordinates('griddata', yGrid);

  let result: number[][];
  if (method !== 'idw') {
    if (
      method !== 'linear' &&
      method !== 'nearest' &&
      method !== 'cubic' &&
      method !== 'natural' &&
      method !== 'v4'
    ) {
      throw new RangeError(`griddata: unsupported method '${String(method)}'`);
    }
    result = griddata2DMethod(points, values, xi, yi, method);
  } else {
    result = [];
    const p = 2; // IDW power

    for (let j = 0; j < yi.length; j++) {
      const row: number[] = [];
      for (let i = 0; i < xi.length; i++) {
        let sumW = 0;
        let sumWV = 0;
        let exact = false;
        let exactVal = 0;

        for (let k = 0; k < points.length; k++) {
          const dx = xi[i] - points[k][0];
          const dy = yi[j] - points[k][1];
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 1e-15) {
            exact = true;
            exactVal = values[k];
            break;
          }
          const w = 1 / Math.pow(d, p);
          sumW += w;
          sumWV += w * values[k];
        }

        row.push(exact ? exactVal : sumWV / sumW);
      }
      result.push(row);
    }
  }

  const matrix = [pointsInput, valuesInput, xGrid, yGrid].find(matrixVector);
  return matrix ? matrixResult(matrix, result, [yi.length, xi.length]) : result;
}

/** Options for polynomial tail and regularization in {@link rbfInterpolate}. */
export interface RbfInterpolateOptions {
  /** Polynomial tail degree (`-1` none [default], `0` constant, `1` affine, `2` quadratic). */
  degree?: number;
  /** Non-negative diagonal smoothing regularization parameter (default `0`). */
  smoothing?: number;
  /** Optional explicit shape parameter `epsilon` (defaults to inverse average pairwise distance). */
  epsilon?: number;
}

/** Build monomial basis vector of total degree `<= degree` for a point `pt` in `R^d`. */
function rbfPolyTerms(pt: readonly number[], degree: number): number[] {
  if (degree < 0) return [];
  const terms: number[] = [1];
  if (degree >= 1) {
    for (let k = 0; k < pt.length; k++) terms.push(pt[k]);
  }
  if (degree >= 2) {
    for (let i = 0; i < pt.length; i++) {
      for (let j = i; j < pt.length; j++) {
        terms.push(pt[i] * pt[j]);
      }
    }
  }
  return terms;
}

/**
 * Radial basis function interpolation.
 *
 * @param pointsInput - Data point locations (array of number[])
 * @param values - Data values
 * @param xiInput - Query points
 * @param kernel - RBF kernel: 'gaussian' | 'multiquadric' | 'thinplate' (default 'gaussian')
 * @param options - Optional `{ degree, smoothing, epsilon }` for polynomial tail and smoothing
 * @returns Interpolated values at xi
 */
export function rbfInterpolate(
  pointsInput: NativeMatrixInput<number[][]>,
  values: number[],
  xiInput: NativeMatrixInput<number[][]>,
  kernel: 'gaussian' | 'multiquadric' | 'thinplate' = 'gaussian',
  options?: RbfInterpolateOptions
): number[] {
  const xi: number[][] = nativeMatrixRows(xiInput);
  const points: number[][] = nativeMatrixRows(pointsInput);
  const n = points.length;
  const dim = points[0].length;

  function dist(a: number[], b: number[]): f64 {
    let s = 0;
    for (let k = 0; k < dim; k++) {
      const dk = a[k] - b[k];
      s += dk * dk;
    }
    return Math.sqrt(s);
  }

  let eps: number;
  if (options?.epsilon !== undefined) {
    eps = options.epsilon;
  } else {
    // Compute average distance for epsilon
    let sumDist = 0;
    let count = 0;
    for (let i = 0; i < Math.min(n, 50); i++) {
      for (let j = i + 1; j < Math.min(n, 50); j++) {
        sumDist += dist(points[i], points[j]);
        count++;
      }
    }
    eps = count > 0 ? 1 / (sumDist / count) : 1;
  }

  // RBF kernel function
  function phi(r: f64): f64 {
    switch (kernel) {
      case 'multiquadric':
        return Math.sqrt(1 + Math.pow(eps * r, 2));
      case 'thinplate':
        return r === 0 ? 0 : r * r * Math.log(r);
      case 'gaussian':
      default:
        return Math.exp(-Math.pow(eps * r, 2));
    }
  }

  const degree = options?.degree ?? -1;
  const smoothing = options?.smoothing ?? 0;

  if (degree < 0) {
    // Original pure-RBF path (100% backward compatible)
    const A: number[][] = [];
    for (let i = 0; i < n; i++) {
      const row: number[] = [];
      for (let j = 0; j < n; j++) {
        row.push(phi(dist(points[i], points[j])) + (i === j ? smoothing : 0));
      }
      A.push(row);
    }

    const weights = linsolve(A, values);

    return xi.map((q) => {
      let s = 0;
      for (let j = 0; j < n; j++) {
        s += weights[j] * phi(dist(q, points[j]));
      }
      return s;
    });
  }

  // Augmented saddle-point system with polynomial tail of degree `degree`
  const P = points.map((pt) => rbfPolyTerms(pt, degree));
  const m = P[0].length;
  const total = n + m;
  const A: number[][] = Array.from({ length: total }, () => new Array<number>(total).fill(0));
  const rhs = new Array<number>(total).fill(0);
  for (let i = 0; i < n; i++) {
    rhs[i] = values[i];
    for (let j = 0; j < n; j++) {
      A[i][j] = phi(dist(points[i], points[j])) + (i === j ? smoothing : 0);
    }
    for (let k = 0; k < m; k++) {
      A[i][n + k] = P[i][k];
      A[n + k][i] = P[i][k];
    }
  }

  const sol = linsolve(A, rhs);

  return xi.map((q) => {
    let s = 0;
    for (let j = 0; j < n; j++) {
      s += sol[j] * phi(dist(q, points[j]));
    }
    const pq = rbfPolyTerms(q, degree);
    for (let k = 0; k < m; k++) {
      s += sol[n + k] * pq[k];
    }
    return s;
  });
}
