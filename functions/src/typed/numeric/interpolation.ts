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

// =============================================================================
// Interpolation
// =============================================================================

/**
 * Unified interpolation API.
 *
 * @param xs - Sorted x-coordinates
 * @param ys - Corresponding y-values
 * @param method - 'linear' | 'lagrange' | 'spline' (default 'linear')
 * @returns Interpolation function
 */
export const interpolate = /* @__PURE__ */ mathTyped('interpolate', {
  'any, any': interpolateValue,
  'any, any, string': interpolateValue,
}) as typeof interpolateValue;

function interpolateValue(
  xData: ScientificVector,
  yData: ScientificVector,
  method: 'linear' | 'lagrange' | 'spline' = 'linear'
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
      // Natural cubic spline
      const n = xs.length - 1;
      const h: number[] = [];
      for (let i = 0; i < n; i++) h[i] = xs[i + 1] - xs[i];

      const alpha: number[] = [0];
      for (let i = 1; i < n; i++) {
        alpha[i] = (3 / h[i]) * (ys[i + 1] - ys[i]) - (3 / h[i - 1]) * (ys[i] - ys[i - 1]);
      }
      const l: number[] = [1];
      const mu: number[] = [0];
      const z: number[] = [0];
      for (let i = 1; i < n; i++) {
        l[i] = 2 * (xs[i + 1] - xs[i - 1]) - h[i - 1] * mu[i - 1];
        mu[i] = h[i] / l[i];
        z[i] = (alpha[i] - h[i - 1] * z[i - 1]) / l[i];
      }
      const c = new Array(n + 1).fill(0);
      const bArr = new Array(n);
      const d = new Array(n);
      for (let j = n - 1; j >= 0; j--) {
        c[j] = z[j] - mu[j] * c[j + 1];
        bArr[j] = (ys[j + 1] - ys[j]) / h[j] - (h[j] * (c[j + 1] + 2 * c[j])) / 3;
        d[j] = (c[j + 1] - c[j]) / (3 * h[j]);
      }
      const aArr = ys.slice(0, n);

      return (x: f64) => {
        let j: i32;
        if (x <= xs[0]) j = 0;
        else if (x >= xs[n]) j = n - 1;
        else {
          for (j = 0; j < n; j++) {
            if (x >= xs[j] && x <= xs[j + 1]) break;
          }
        }
        const dx = x - xs[j];
        return aArr[j] + bArr[j] * dx + c[j] * dx * dx + d[j] * dx * dx * dx;
      };
    }

    case 'linear':
    default:
      return (x: f64) => {
        let i: number;
        if (x <= xs[0]) i = 0;
        else if (x >= xs[xs.length - 1]) i = xs.length - 2;
        else {
          for (i = 0; i < xs.length - 1; i++) {
            if (x >= xs[i] && x <= xs[i + 1]) break;
          }
        }
        const t = (x - xs[i]) / (xs[i + 1] - xs[i]);
        return ys[i] + t * (ys[i + 1] - ys[i]);
      };
  }
}

/**
 * Cubic spline interpolation (alias).
 */
export const cspline = /* @__PURE__ */ mathTyped('cspline', {
  'any, any': (xs: ScientificVector, ys: ScientificVector) => interpolateValue(xs, ys, 'spline'),
}) as (xs: ScientificVector, ys: ScientificVector) => (x: f64) => f64;

/**
 * PCHIP interpolation (alias wrapping the value-returning function).
 */
export const pchip = /* @__PURE__ */ mathTyped('pchip', {
  'any, any, number': pchipValue,
}) as typeof pchipValue;

function pchipValue(xData: ScientificVector, yData: ScientificVector, x: f64): f64 {
  const xs = vectorCoordinates('pchip', xData);
  const ys = vectorCoordinates('pchip', yData);
  // Re-implement inline to avoid circular import
  const n = xs.length;
  if (n < 2) throw new Error('pchip: need at least 2 points');

  const delta: number[] = [];
  for (let i = 0; i < n - 1; i++) delta[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);

  const m: number[] = new Array(n);
  if (n === 2) {
    m[0] = delta[0];
    m[1] = delta[0];
  } else {
    for (let i = 1; i < n - 1; i++) {
      if (delta[i - 1] * delta[i] <= 0) {
        m[i] = 0;
        continue;
      }
      const h1 = xs[i] - xs[i - 1];
      const h2 = xs[i + 1] - xs[i];
      const w1 = 2 * h2 + h1;
      const w2 = h2 + 2 * h1;
      m[i] = (w1 + w2) / (w1 / delta[i - 1] + w2 / delta[i]);
    }
    m[0] = delta[0];
    m[n - 1] = delta[n - 2];
  }

  let idx: number;
  if (x <= xs[0]) idx = 0;
  else if (x >= xs[n - 1]) idx = n - 2;
  else {
    for (idx = 0; idx < n - 1; idx++) {
      if (x >= xs[idx] && x <= xs[idx + 1]) break;
    }
  }

  const h = xs[idx + 1] - xs[idx];
  const t = (x - xs[idx]) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * ys[idx] +
    (t3 - 2 * t2 + t) * h * m[idx] +
    (-2 * t3 + 3 * t2) * ys[idx + 1] +
    (t3 - t2) * h * m[idx + 1]
  );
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
    const next: number[][] = [];
    for (let i = 0; i < points.length - 1; i++) {
      const p: number[] = [];
      for (let d = 0; d < points[i].length; d++) {
        p.push((1 - t) * points[i][d] + t * points[i + 1][d]);
      }
      next.push(p);
    }
    points = next;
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
  const knots: number[] = new Array(m);
  for (let i = 0; i <= p; i++) knots[i] = 0;
  for (let i = p + 1; i < m - p - 1; i++) knots[i] = (i - p) / (n - p);
  for (let i = m - p - 1; i < m; i++) knots[i] = 1;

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
 * @param xs - x-coordinates
 * @param ys - y-values
 * @param x - Point to evaluate
 * @param bandwidth - Fraction of data to use (default 0.3); values above 1 use every sample
 * @returns Smoothed value at x
 */
export function loess(xs: number[], ys: number[], x: f64, bandwidth: f64 = 0.3): f64 {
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
  const weights =
    k === 2
      ? [1, 1]
      : neighbors.map((nb) => {
          const u = nb.dist / radius;
          return u < 1 ? Math.pow(1 - u * u * u, 3) : 0;
        });

  // Weighted linear regression
  let sw = 0,
    swx = 0,
    swy = 0,
    swxx = 0,
    swxy = 0;
  for (let j = 0; j < k; j++) {
    const i = neighbors[j].i;
    const w = weights[j];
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
 * Scattered data gridding using inverse distance weighting.
 *
 * @param pointsInput - Array of [x, y] data locations
 * @param values - Corresponding values
 * @param xi - x-coordinates of grid
 * @param yi - y-coordinates of grid
 * @returns 2D array of interpolated values [yi.length][xi.length]
 */
export const griddata = /* @__PURE__ */ mathTyped('griddata', {
  'any, any, any, any': griddataValue,
}) as typeof griddataValue;

function griddataValue(
  points: number[][],
  values: number[],
  xi: number[],
  yi: number[]
): number[][];
function griddataValue(
  points: NativeMatrixInput<number[][]>,
  values: ScientificVector,
  xi: ScientificVector,
  yi: ScientificVector
): number[][] | OutputMatrix;
function griddataValue(
  pointsInput: NativeMatrixInput<number[][]>,
  valuesInput: ScientificVector,
  xGrid: ScientificVector,
  yGrid: ScientificVector
): number[][] | OutputMatrix {
  const points: number[][] = nativeMatrixRows(pointsInput);
  const values = vectorCoordinates('griddata', valuesInput);
  const xi = vectorCoordinates('griddata', xGrid);
  const yi = vectorCoordinates('griddata', yGrid);
  const result: number[][] = [];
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

  const matrix = [pointsInput, valuesInput, xGrid, yGrid].find(matrixVector);
  return matrix ? matrixResult(matrix, result, [yi.length, xi.length]) : result;
}

/**
 * Radial basis function interpolation.
 *
 * @param pointsInput - Data point locations (array of number[])
 * @param values - Data values
 * @param xiInput - Query points
 * @param kernel - RBF kernel: 'gaussian' | 'multiquadric' | 'thinplate' (default 'gaussian')
 * @returns Interpolated values at xi
 */
export function rbfInterpolate(
  pointsInput: NativeMatrixInput<number[][]>,
  values: number[],
  xiInput: NativeMatrixInput<number[][]>,
  kernel: 'gaussian' | 'multiquadric' | 'thinplate' = 'gaussian'
): number[] {
  const xi: number[][] = nativeMatrixRows(xiInput);
  const points: number[][] = nativeMatrixRows(pointsInput);
  const n = points.length;
  const dim = points[0].length;

  // Compute average distance for epsilon
  let sumDist = 0;
  let count = 0;
  for (let i = 0; i < Math.min(n, 50); i++) {
    for (let j = i + 1; j < Math.min(n, 50); j++) {
      let d = 0;
      for (let k = 0; k < dim; k++) {
        const dk = points[i][k] - points[j][k];
        d += dk * dk;
      }
      sumDist += Math.sqrt(d);
      count++;
    }
  }
  const eps = count > 0 ? 1 / (sumDist / count) : 1;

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

  function dist(a: number[], b: number[]): f64 {
    let s = 0;
    for (let k = 0; k < dim; k++) {
      const dk = a[k] - b[k];
      s += dk * dk;
    }
    return Math.sqrt(s);
  }

  // Build interpolation matrix and solve
  const A: number[][] = [];
  for (let i = 0; i < n; i++) {
    const row: number[] = [];
    for (let j = 0; j < n; j++) {
      row.push(phi(dist(points[i], points[j])));
    }
    A.push(row);
  }

  const weights = linsolve(A, values);

  // Evaluate at query points
  return xi.map((q) => {
    let s = 0;
    for (let j = 0; j < n; j++) {
      s += weights[j] * phi(dist(q, points[j]));
    }
    return s;
  });
}
