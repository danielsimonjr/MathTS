/**
 * Parametric tensor-product surfaces, test functions, data smoothing, summary statistics,
 * and background estimation:
 * - {@link BezierSurface} (Mathematica tensor-product Bézier / rational Bézier surface)
 * - {@link BSplineSurface} (Mathematica tensor-product B-spline / NURBS surface)
 * - {@link franke} (MATLAB Franke's bivariate test function)
 * - {@link smooth} (MATLAB `'moving'`, `'lowess'`, `'loess'`, `'sgolay'`, `'rlowess'`, `'rloess'`)
 * - {@link datastats} (MATLAB data statistics summary)
 * - {@link EstimatedBackground} (Mathematica SNIP / ALS peak-clipping background estimator)
 *
 * @packageDocumentation
 */

import {
  assertFiniteArray,
  assertFiniteScalar,
  assertNonDecreasing,
  solveBandedPivoted,
  solveLeastSquaresQR,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from './helpers.js';
import { evalBSplineBasisOrder } from './knots.js';

/** Options for {@link BezierSurface}. */
export interface BezierSurfaceOptions {
  /** Optional positive weights grid `[mu + 1, mv + 1]` for rational Bézier surfaces. */
  weights?: readonly (readonly number[])[];
}

/** Options for {@link BSplineSurface}. */
export interface BSplineSurfaceOptions {
  /** Spline degree(s) `(ku, kv)` (default `3`, clamped to `gridDim - 1`). */
  splineDegree?: number | readonly [number, number];
  /** Explicit knot vectors `[knotsU, knotsV]` (defaults to clamped uniform knots on `[0, 1]`). */
  splineKnots?: readonly [SplineVectorInput, SplineVectorInput];
  /** Optional positive weights grid `[nu, nv]` for NURBS surfaces. */
  splineWeights?: readonly (readonly number[])[];
  /** Whether the surface is closed (periodic) along `[u, v]` (default `[false, false]`). */
  splineClosed?: boolean | readonly [boolean, boolean];
}

/** Supported smoothing methods for MATLAB {@link smooth}. */
export type SmoothMethod = 'moving' | 'lowess' | 'loess' | 'sgolay' | 'rlowess' | 'rloess';

/** Summary statistics structure returned by MATLAB {@link datastats}. */
export interface DataStatsSummary {
  /** Number of observations. */
  num: number;
  /** Minimum value. */
  min: number;
  /** Maximum value. */
  max: number;
  /** Arithmetic mean. */
  mean: number;
  /** Median value. */
  median: number;
  /** Smallest most-frequent value (MATLAB `mode` convention). */
  mode: number;
  /** Data range (`max - min`). */
  range: number;
  /** Sample standard deviation (`N - 1` denominator; `0` for `N === 1`). */
  std: number;
}

/** Paired summary returned by `datastats(x, y)`. */
export interface DataStatsPair {
  /** Summary statistics for `x`. */
  xdata: DataStatsSummary;
  /** Summary statistics for `y`. */
  ydata: DataStatsSummary;
}

/** Options for {@link EstimatedBackground}. */
export interface EstimatedBackgroundOptions {
  /** Algorithm: `'snip'` (default, Mathematica SNIP peak clipping) or `'als'` (asymmetric least squares). */
  method?: 'snip' | 'als';
  /** Apply LLS (log-log-sqrt) variance-stabilizing transform during SNIP (default `false`). */
  lls?: boolean;
  /** Smoothness penalty `lambda` for `'als'` method (default `1e5`). */
  lambda?: number;
  /** Asymmetry weight `p` in `(0, 1)` for `'als'` method (default `0.01`). */
  asymmetry?: number;
}

/** Evaluate 1-D de Casteljau algorithm on an array of `d`-dimensional points at parameter `t`. */
function deCasteljauPoints(pts: readonly (readonly number[])[], t: number): number[] {
  const n = pts.length;
  const dim = pts[0].length;
  const work: number[][] = pts.map((p) => [...p]);
  const s = 1 - t;
  for (let r = 1; r < n; r++) {
    for (let i = 0; i < n - r; i++) {
      for (let d = 0; d < dim; d++) {
        work[i][d] = s * work[i][d] + t * work[i + 1][d];
      }
    }
  }
  return work[0];
}

/** Validate a 3-D control-point grid `[nu][nv][dim]`. */
function parseControlGrid(
  fnName: string,
  grid: readonly (readonly (readonly number[])[])[]
): { pts: number[][][]; nu: number; nv: number; dim: number } {
  if (!Array.isArray(grid) || grid.length < 2) {
    throw new RangeError(`${fnName}: control point grid must have at least 2 rows`);
  }
  const nu = grid.length;
  const nv = Array.isArray(grid[0]) ? grid[0].length : 0;
  if (nv < 2) {
    throw new RangeError(`${fnName}: control point grid must have at least 2 columns`);
  }
  const firstPt = grid[0][0];
  if (!Array.isArray(firstPt) || firstPt.length < 1) {
    throw new TypeError(`${fnName}: each control point must be a non-empty numeric vector`);
  }
  const dim = firstPt.length;
  const pts: number[][][] = Array.from({ length: nu }, (_, i) => {
    const row = grid[i];
    if (!Array.isArray(row) || row.length !== nv) {
      throw new RangeError(`${fnName}: control point grid must be rectangular`);
    }
    return Array.from({ length: nv }, (__, j) => {
      const p = toNumericArray(fnName, row[j], `controlPoints[${i}][${j}]`);
      if (p.length !== dim) {
        throw new RangeError(`${fnName}: all control points must have dimension ${dim}`);
      }
      assertFiniteArray(fnName, p, `controlPoints[${i}][${j}]`);
      return p;
    });
  });
  return { pts, nu, nv, dim };
}

/**
 * Tensor-product Bézier (or rational Bézier) surface (Mathematica `BezierSurface` parity).
 *
 * Represents `S(u, v) = sum_{i=0}^{m} sum_{j=0}^{n} B_{i,m}(u) B_{j,n}(v) P_{i,j}` over
 * `(u, v) in [0, 1] x [0, 1]` via exact separable de Casteljau evaluation.
 *
 * @example
 * const surf = new BezierSurface([[[0,0,0],[0,1,0]], [[1,0,0],[1,1,1]]]);
 * surf.evaluate(0.5, 0.5); // [0.5, 0.5, 0.25]
 */
export class BezierSurface {
  /** Control-point grid `[nu][nv][dim]`. */
  public readonly controlPoints: number[][][];
  /** Optional positive weights `[nu][nv]` for rational Bézier surfaces. */
  public readonly weights: number[][] | null;
  /** Surface degrees `[m, n] = [nu - 1, nv - 1]`. */
  public readonly degree: [number, number];
  /** Target point dimension. */
  public readonly dim: number;

  /**
   * Construct a `BezierSurface`.
   *
   * @param controlPoints - Rectangular grid of control points `[nu][nv][dim]`
   * @param options - Optional `{ weights }` for rational Bézier surfaces
   */
  public constructor(
    controlPoints: readonly (readonly (readonly number[])[])[],
    options: BezierSurfaceOptions = {}
  ) {
    const { pts, nu, nv, dim } = parseControlGrid('BezierSurface', controlPoints);
    this.controlPoints = pts;
    this.degree = [nu - 1, nv - 1];
    this.dim = dim;

    if (options.weights !== undefined) {
      const wMat = toNumericMatrix('BezierSurface', options.weights, 'weights');
      if (wMat.length !== nu || wMat[0]?.length !== nv) {
        throw new RangeError(`BezierSurface: weights shape must be [${nu}, ${nv}]`);
      }
      for (let i = 0; i < nu; i++) {
        assertFiniteArray('BezierSurface', wMat[i], `weights[${i}]`);
        for (let j = 0; j < nv; j++) {
          if (!(wMat[i][j] > 0)) {
            throw new RangeError('BezierSurface: weights must be strictly positive');
          }
        }
      }
      this.weights = wMat;
    } else {
      this.weights = null;
    }
  }

  /**
   * Evaluate the Bézier surface at parameter pair `(u, v)` in `[0, 1] x [0, 1]`.
   *
   * @param u - First surface parameter
   * @param v - Second surface parameter
   * @returns Point on the surface (array of length `this.dim`)
   */
  public evaluate(u: number, v: number): number[] {
    if (typeof u !== 'number' || typeof v !== 'number') {
      throw new TypeError('BezierSurface.evaluate: u and v must be numbers');
    }
    if (Number.isNaN(u) || Number.isNaN(v)) {
      return new Array<number>(this.dim).fill(NaN);
    }
    if (this.weights === null) {
      const uPts = this.controlPoints.map((row) => deCasteljauPoints(row, v));
      return deCasteljauPoints(uPts, u);
    }
    // Rational Bézier surface via homogeneous coordinates [w*P, w]
    const homGrid = this.controlPoints.map((row, i) =>
      row.map((pt, j) => {
        const w = this.weights![i][j];
        return [...pt.map((c) => c * w), w];
      })
    );
    const uHom = homGrid.map((row) => deCasteljauPoints(row, v));
    const res = deCasteljauPoints(uHom, u);
    const wOut = res[this.dim];
    return res.slice(0, this.dim).map((c) => c / wOut);
  }

  /**
   * Evaluate the exact partial derivative `dS/du` at `(u, v)` (non-rational Bézier surface;
   * central quotient rule for rational surfaces).
   *
   * @param u - First surface parameter
   * @param v - Second surface parameter
   * @returns Tangent vector `dS/du`
   */
  public partialU(u: number, v: number): number[] {
    const m = this.degree[0];
    if (this.weights === null) {
      const vCurve = this.controlPoints.map((row) => deCasteljauPoints(row, v));
      const diffPts: number[][] = [];
      for (let i = 0; i < m; i++) {
        diffPts.push(vCurve[i + 1].map((val, d) => m * (val - vCurve[i][d])));
      }
      return deCasteljauPoints(diffPts, u);
    }
    // Quotient rule on homogeneous coordinates H = [N, W]: (N/W)' = (N' W - N W') / W^2
    const homGrid = this.controlPoints.map((row, i) =>
      row.map((pt, j) => {
        const w = this.weights![i][j];
        return [...pt.map((c) => c * w), w];
      })
    );
    const vHom = homGrid.map((row) => deCasteljauPoints(row, v));
    const H = deCasteljauPoints(vHom, u);
    const diffHom: number[][] = [];
    for (let i = 0; i < m; i++) {
      diffHom.push(vHom[i + 1].map((val, d) => m * (val - vHom[i][d])));
    }
    const dH = deCasteljauPoints(diffHom, u);
    const W = H[this.dim];
    const dW = dH[this.dim];
    return Array.from({ length: this.dim }, (_, d) => (dH[d] * W - H[d] * dW) / (W * W));
  }

  /**
   * Evaluate the exact partial derivative `dS/dv` at `(u, v)`.
   *
   * @param u - First surface parameter
   * @param v - Second surface parameter
   * @returns Tangent vector `dS/dv`
   */
  public partialV(u: number, v: number): number[] {
    const n = this.degree[1];
    if (this.weights === null) {
      const cols = this.controlPoints[0].length;
      const uCurve = Array.from({ length: cols }, (_, j) =>
        deCasteljauPoints(
          this.controlPoints.map((row) => row[j]),
          u
        )
      );
      const diffPts: number[][] = [];
      for (let j = 0; j < n; j++) {
        diffPts.push(uCurve[j + 1].map((val, d) => n * (val - uCurve[j][d])));
      }
      return deCasteljauPoints(diffPts, v);
    }
    const cols = this.controlPoints[0].length;
    const homCols = Array.from({ length: cols }, (_, j) =>
      deCasteljauPoints(
        this.controlPoints.map((row, i) => {
          const w = this.weights![i][j];
          return [...row[j].map((c) => c * w), w];
        }),
        u
      )
    );
    const H = deCasteljauPoints(homCols, v);
    const diffHom: number[][] = [];
    for (let j = 0; j < n; j++) {
      diffHom.push(homCols[j + 1].map((val, d) => n * (val - homCols[j][d])));
    }
    const dH = deCasteljauPoints(diffHom, v);
    const W = H[this.dim];
    const dW = dH[this.dim];
    return Array.from({ length: this.dim }, (_, d) => (dH[d] * W - H[d] * dW) / (W * W));
  }

  /**
   * Sample the Bézier surface on a regular `nu x nv` parameter grid over `[0, 1] x [0, 1]`.
   *
   * @param nu - Number of samples along `u` (`>= 2`)
   * @param nv - Number of samples along `v` (`>= 2`)
   * @returns 3-D array of points `[nu][nv][dim]`
   */
  public sample(nu: number, nv: number): number[][][] {
    if (!Number.isInteger(nu) || nu < 2 || !Number.isInteger(nv) || nv < 2) {
      throw new RangeError('BezierSurface.sample: nu and nv must be integers >= 2');
    }
    return Array.from({ length: nu }, (_, i) => {
      const u = i / (nu - 1);
      return Array.from({ length: nv }, (__, j) => this.evaluate(u, j / (nv - 1)));
    });
  }
}

/** Build a clamped uniform knot vector on `[0, 1]` for `n` control points of degree `k`. */
function uniformClampedSurfaceKnots(n: number, k: number): number[] {
  const m = n + k + 1;
  const t = new Array<number>(m);
  const nInterior = n - k - 1;
  for (let i = 0; i <= k; i++) t[i] = 0;
  for (let i = 1; i <= nInterior; i++) t[k + i] = i / (nInterior + 1);
  for (let i = 0; i <= k; i++) t[m - 1 - i] = 1;
  return t;
}

/**
 * Tensor-product B-spline / NURBS surface (Mathematica `BSplineSurface` parity).
 *
 * Represents `S(u, v) = (sum_{i,j} w_{i,j} N_{i,ku}(u) N_{j,kv}(v) P_{i,j}) / (sum_{i,j} w_{i,j} N_{i,ku}(u) N_{j,kv}(v))`
 * with clamped uniform knots on `[0, 1]` by default, custom knot vectors, optional NURBS
 * weights, and optional periodic closure along either axis.
 *
 * @example
 * const surf = new BSplineSurface(controlGrid, { splineDegree: [2, 2] });
 * surf.evaluate(0.5, 0.5);
 */
export class BSplineSurface {
  /** Control-point grid (expanded if closed) of shape `[nu][nv][dim]`. */
  public readonly controlPoints: number[][][];
  /** Knot vectors `[knotsU, knotsV]`. */
  public readonly knots: [number[], number[]];
  /** Spline degrees `[ku, kv]`. */
  public readonly degree: [number, number];
  /** Optional positive NURBS weights `[nu][nv]`. */
  public readonly weights: number[][] | null;
  /** Target point dimension. */
  public readonly dim: number;

  /**
   * Construct a `BSplineSurface`.
   *
   * @param controlPoints - Rectangular grid of control points `[nu][nv][dim]`
   * @param options - Optional `{ splineDegree, splineKnots, splineWeights, splineClosed }`
   */
  public constructor(
    controlPoints: readonly (readonly (readonly number[])[])[],
    options: BSplineSurfaceOptions = {}
  ) {
    const parsed = parseControlGrid('BSplineSurface', controlPoints);
    let pts = parsed.pts;
    let nu = parsed.nu;
    let nv = parsed.nv;
    const dim = parsed.dim;

    const closedRaw = options.splineClosed ?? [false, false];
    const closedU = Array.isArray(closedRaw) ? Boolean(closedRaw[0]) : Boolean(closedRaw);
    const closedV = Array.isArray(closedRaw) ? Boolean(closedRaw[1]) : Boolean(closedRaw);

    const degRaw = options.splineDegree;
    const ku =
      degRaw === undefined ? Math.min(3, nu - 1) : Array.isArray(degRaw) ? degRaw[0] : degRaw;
    const kv =
      degRaw === undefined ? Math.min(3, nv - 1) : Array.isArray(degRaw) ? degRaw[1] : degRaw;

    if (!Number.isInteger(ku) || ku < 1 || !Number.isInteger(kv) || kv < 1) {
      throw new RangeError('BSplineSurface: splineDegree must be positive integer(s)');
    }

    let weights: number[][] | null = null;
    if (options.splineWeights !== undefined) {
      const wMat = toNumericMatrix('BSplineSurface', options.splineWeights, 'splineWeights');
      if (wMat.length !== nu || wMat[0]?.length !== nv) {
        throw new RangeError(`BSplineSurface: splineWeights shape must be [${nu}, ${nv}]`);
      }
      for (let i = 0; i < nu; i++) {
        assertFiniteArray('BSplineSurface', wMat[i], `splineWeights[${i}]`);
        for (let j = 0; j < nv; j++) {
          if (!(wMat[i][j] > 0)) {
            throw new RangeError('BSplineSurface: splineWeights must be strictly positive');
          }
        }
      }
      weights = wMat;
    }

    // Wrap control points and weights for closed axes (periodic uniform knots)
    if (closedU) {
      for (let i = 0; i < ku; i++) {
        pts.push(pts[i % nu].map((p) => [...p]));
        if (weights) weights.push([...weights[i % nu]]);
      }
      nu = pts.length;
    }
    if (closedV) {
      for (let i = 0; i < nu; i++) {
        for (let j = 0; j < kv; j++) {
          pts[i].push([...pts[i][j % nv]]);
          if (weights) weights[i].push(weights[i][j % nv]);
        }
      }
      nv = pts[0].length;
    }

    if (nu <= ku || nv <= kv) {
      throw new RangeError(
        `BSplineSurface: grid size (${nu}x${nv}) must exceed splineDegree (${ku}, ${kv})`
      );
    }

    let knotsU: number[];
    let knotsV: number[];
    if (options.splineKnots !== undefined) {
      knotsU = toNumericArray('BSplineSurface', options.splineKnots[0], 'splineKnots[0]');
      knotsV = toNumericArray('BSplineSurface', options.splineKnots[1], 'splineKnots[1]');
      assertNonDecreasing('BSplineSurface', knotsU, nu + ku + 1, 'splineKnots[0]');
      assertNonDecreasing('BSplineSurface', knotsV, nv + kv + 1, 'splineKnots[1]');
      if (knotsU.length !== nu + ku + 1 || knotsV.length !== nv + kv + 1) {
        throw new RangeError(
          `BSplineSurface: knot lengths (${knotsU.length}, ${knotsV.length}) must equal (${nu + ku + 1}, ${nv + kv + 1})`
        );
      }
    } else {
      if (closedU) {
        const mU = nu + ku + 1;
        const origN = nu - ku;
        knotsU = Array.from({ length: mU }, (_, i) => (i - ku) / origN);
      } else {
        knotsU = uniformClampedSurfaceKnots(nu, ku);
      }
      if (closedV) {
        const mV = nv + kv + 1;
        const origM = nv - kv;
        knotsV = Array.from({ length: mV }, (_, j) => (j - kv) / origM);
      } else {
        knotsV = uniformClampedSurfaceKnots(nv, kv);
      }
    }

    this.controlPoints = pts;
    this.knots = [knotsU, knotsV];
    this.degree = [ku, kv];
    this.weights = weights;
    this.dim = dim;
  }

  /**
   * Evaluate the B-spline / NURBS surface at `(u, v)`.
   *
   * @param u - Parameter along axis 0 (in `[knots[0][ku], knots[0][nu]]`)
   * @param v - Parameter along axis 1 (in `[knots[1][kv], knots[1][nv]]`)
   * @returns Point on the surface (array of length `this.dim`)
   */
  public evaluate(u: number, v: number): number[] {
    if (typeof u !== 'number' || typeof v !== 'number') {
      throw new TypeError('BSplineSurface.evaluate: u and v must be numbers');
    }
    if (Number.isNaN(u) || Number.isNaN(v)) {
      return new Array<number>(this.dim).fill(NaN);
    }
    const [ku, kv] = this.degree;
    const [tU, tV] = this.knots;
    const nu = this.controlPoints.length;
    const nv = this.controlPoints[0].length;

    const bu = evalBSplineBasisOrder(tU, ku + 1, u);
    const bv = evalBSplineBasisOrder(tV, kv + 1, v);

    const out = new Array<number>(this.dim).fill(0);
    let wSum = 0;

    for (let i = 0; i <= ku; i++) {
      const ci = bu.span - ku + i;
      if (ci < 0 || ci >= nu || bu.values[i] === 0) continue;
      for (let j = 0; j <= kv; j++) {
        const cj = bv.span - kv + j;
        if (cj < 0 || cj >= nv || bv.values[j] === 0) continue;
        const basis = bu.values[i] * bv.values[j];
        const w = this.weights ? basis * this.weights[ci][cj] : basis;
        wSum += w;
        const pt = this.controlPoints[ci][cj];
        for (let d = 0; d < this.dim; d++) {
          out[d] += w * pt[d];
        }
      }
    }

    if (this.weights && wSum !== 0) {
      for (let d = 0; d < this.dim; d++) out[d] /= wSum;
    }
    return out;
  }

  /**
   * Sample the B-spline surface on a regular `nu x nv` grid over its parameter domain.
   *
   * @param nu - Number of samples along `u` (`>= 2`)
   * @param nv - Number of samples along `v` (`>= 2`)
   * @returns 3-D array of points `[nu][nv][dim]`
   */
  public sample(nu: number, nv: number): number[][][] {
    if (!Number.isInteger(nu) || nu < 2 || !Number.isInteger(nv) || nv < 2) {
      throw new RangeError('BSplineSurface.sample: nu and nv must be integers >= 2');
    }
    const [ku, kv] = this.degree;
    const u0 = this.knots[0][ku];
    const u1 = this.knots[0][this.controlPoints.length];
    const v0 = this.knots[1][kv];
    const v1 = this.knots[1][this.controlPoints[0].length];
    return Array.from({ length: nu }, (_, i) => {
      const u = u0 + ((u1 - u0) * i) / (nu - 1);
      return Array.from({ length: nv }, (__, j) => {
        const v = v0 + ((v1 - v0) * j) / (nv - 1);
        return this.evaluate(u, v);
      });
    });
  }
}

/** Evaluate Franke's bivariate test function at a single `(x, y)` pair. */
function frankeScalar(x: number, y: number): number {
  if (Number.isNaN(x) || Number.isNaN(y)) return NaN;
  const x9 = 9 * x;
  const y9 = 9 * y;
  const t1 = 0.75 * Math.exp(-((x9 - 2) * (x9 - 2)) / 4 - ((y9 - 2) * (y9 - 2)) / 4);
  const t2 = 0.75 * Math.exp(-((x9 + 1) * (x9 + 1)) / 49 - (y9 + 1) / 10);
  const t3 = 0.5 * Math.exp(-((x9 - 7) * (x9 - 7)) / 4 - ((y9 - 3) * (y9 - 3)) / 4);
  const t4 = -0.2 * Math.exp(-(x9 - 4) * (x9 - 4) - (y9 - 7) * (y9 - 7));
  return t1 + t2 + t3 + t4;
}

/**
 * Franke's bivariate test function (`franke`), matching MATLAB Curve Fitting Toolbox `franke(x, y)`.
 *
 * Commonly used as a standard smooth surface benchmark on `[0, 1] x [0, 1]` with two
 * Gaussian peaks and one Gaussian dip.
 *
 * @param x - Scalar, 1-D vector, or 2-D matrix of x-coordinates
 * @param y - Matching scalar, 1-D vector, or 2-D matrix of y-coordinates
 * @returns Evaluated value(s) matching the shape of `x` and `y`
 *
 * @example
 * franke(0.5, 0.5);
 */
export function franke(x: number, y: number): number;
export function franke(x: SplineVectorInput, y: SplineVectorInput): number[];
export function franke(
  x: readonly (readonly number[])[],
  y: readonly (readonly number[])[]
): number[][];
export function franke(
  x: number | SplineVectorInput | readonly (readonly number[])[],
  y: number | SplineVectorInput | readonly (readonly number[])[]
): number | number[] | number[][] {
  if (typeof x === 'number' && typeof y === 'number') {
    return frankeScalar(x, y);
  }
  if (
    Array.isArray(x) &&
    x.length > 0 &&
    Array.isArray(x[0]) &&
    Array.isArray(y) &&
    y.length > 0 &&
    Array.isArray(y[0])
  ) {
    const xm = toNumericMatrix('franke', x, 'x');
    const ym = toNumericMatrix('franke', y, 'y');
    if (xm.length !== ym.length || xm[0].length !== ym[0].length) {
      throw new RangeError('franke: x and y matrices must have identical shapes');
    }
    return xm.map((row, i) => row.map((xv, j) => frankeScalar(xv, ym[i][j])));
  }
  const xs = toNumericArray('franke', x, 'x');
  const ys = toNumericArray('franke', y, 'y');
  if (xs.length !== ys.length) {
    throw new RangeError('franke: x and y must have the same length');
  }
  return xs.map((xv, i) => frankeScalar(xv, ys[i]));
}

/** Median of a finite numeric array. */
function medianOf(vals: readonly number[]): number {
  const n = vals.length;
  if (n === 0) return NaN;
  const sorted = [...vals].sort((a, b) => a - b);
  const mid = n >> 1;
  return n % 2 === 1 ? sorted[mid] : 0.5 * (sorted[mid - 1] + sorted[mid]);
}

/**
 * Locally weighted polynomial regression (Cleveland LOWESS/LOESS) with optional
 * bisquare robustness iterations (`rlowess` / `rloess`).
 */
function smoothLocalRegression(
  xs: readonly number[],
  ys: readonly number[],
  span: number,
  degree: 1 | 2,
  robust: boolean
): number[] {
  const n = xs.length;
  if (n === 0) return [];
  if (n <= degree) return [...ys];

  const k = Math.min(n, Math.max(degree + 1, span < 1 ? Math.ceil(span * n) : Math.floor(span)));
  let robustW = new Array<number>(n).fill(1);
  let fitted = new Array<number>(n).fill(0);
  const nIter = robust ? 6 : 1;

  for (let iter = 0; iter < nIter; iter++) {
    for (let i = 0; i < n; i++) {
      const xi = xs[i];
      // Select k nearest neighbors by |x_j - x_i|
      const dists = Array.from({ length: n }, (_, j) => ({ j, d: Math.abs(xs[j] - xi) }));
      dists.sort((a, b) => a.d - b.d);
      const maxD = dists[k - 1].d;
      const radius = maxD > 0 ? maxD * (1 + 1e-7) : 1;

      const A: number[][] = [];
      const b: number[] = [];
      let wSum = 0;
      let wySum = 0;
      for (let m = 0; m < k; m++) {
        const { j, d } = dists[m];
        const u = d / radius;
        const tricube = u < 1 ? Math.pow(1 - u * u * u, 3) : 0;
        const w = tricube * robustW[j];
        if (w <= 0) continue;
        wSum += w;
        wySum += w * ys[j];
        const sw = Math.sqrt(w);
        const dx = xs[j] - xi;
        if (degree === 1) {
          A.push([sw, sw * dx]);
        } else {
          A.push([sw, sw * dx, sw * dx * dx]);
        }
        b.push(sw * ys[j]);
      }

      if (A.length <= degree) {
        fitted[i] = wSum > 0 ? wySum / wSum : ys[i];
      } else {
        try {
          // Since we centered at dx = xs[j] - xi, fitted value at xi is literally beta[0]!
          const beta = solveLeastSquaresQR(A, b, 'smooth');
          fitted[i] = Number.isFinite(beta[0]) ? beta[0] : wySum / wSum;
        } catch {
          fitted[i] = wSum > 0 ? wySum / wSum : ys[i];
        }
      }
    }

    if (robust && iter < nIter - 1) {
      const absRes = ys.map((y, i) => Math.abs(y - fitted[i]));
      const maxRes = Math.max(...absRes);
      if (!(maxRes > 1e-12)) break;
      const mad = medianOf(absRes);
      const s = 6 * mad;
      if (s <= 1e-12 * maxRes) {
        // More than half of observations lie exactly on the fit; downweight non-zero outliers directly
        robustW = absRes.map((r) => (r <= 1e-6 * maxRes ? 1 : 0));
      } else {
        robustW = absRes.map((r) => {
          const u = r / s;
          if (u >= 1) return 0;
          const t = 1 - u * u;
          return t * t;
        });
      }
    }
  }

  return fitted;
}

/**
 * Smooth response data (`smooth`), matching MATLAB Curve Fitting Toolbox `smooth`.
 *
 * Call signatures:
 * - `smooth(y, span?, method?, degree?)` (uniform `x = [1, 2, ..., y.length]`)
 * - `smooth(x, y, span?, method?, degree?)` (arbitrary x-coordinates)
 *
 * Supported methods:
 * - `'moving'` (default): centered moving average with shrinking symmetric endpoint windows
 * - `'lowess'`: locally weighted linear regression (tricube kernel)
 * - `'loess'`: locally weighted quadratic regression (tricube kernel)
 * - `'sgolay'`: Savitzky-Golay polynomial smoothing filter
 * - `'rlowess'`: robust `'lowess'` (bisquare outlier downweighting)
 * - `'rloess'`: robust `'loess'` (bisquare outlier downweighting)
 *
 * @param first - Data vector `y`, OR coordinate vector `x` when `second` is `y`
 * @param second - Optional `y` vector, `span`, or `method`
 * @param third - Optional `span` or `method`
 * @param fourth - Optional `method` or `degree`
 * @param fifth - Optional `degree` (for `'sgolay'`, default `2`)
 * @returns Smoothed vector of length `y.length`
 *
 * @example
 * smooth([1, 2, 3, 4, 5], 3, 'moving'); // [1, 2, 3, 4, 5]
 */
export function smooth(
  first: SplineVectorInput,
  second?: SplineVectorInput | number | SmoothMethod,
  third?: number | SmoothMethod,
  fourth?: SmoothMethod | number,
  fifth?: number
): number[] {
  let xs: number[];
  let ys: number[];
  let spanArg: number | undefined;
  let method: SmoothMethod = 'moving';
  let degree = 2;

  const isVectorArg = (v: unknown): v is SplineVectorInput =>
    Array.isArray(v) ||
    v instanceof Float64Array ||
    (v !== null && typeof v === 'object' && 'toArray' in v);

  if (isVectorArg(second)) {
    xs = toNumericArray('smooth', first, 'x');
    ys = toNumericArray('smooth', second, 'y');
    if (typeof third === 'number') {
      spanArg = third;
      if (typeof fourth === 'string') method = fourth;
      if (typeof fifth === 'number') degree = fifth;
    } else if (typeof third === 'string') {
      method = third;
      if (typeof fourth === 'number') degree = fourth;
    }
  } else {
    ys = toNumericArray('smooth', first, 'y');
    xs = Array.from({ length: ys.length }, (_, i) => i + 1);
    if (typeof second === 'number') {
      spanArg = second;
      if (typeof third === 'string') method = third;
      if (typeof fourth === 'number') degree = fourth;
    } else if (typeof second === 'string') {
      method = second;
      if (typeof third === 'number') degree = third;
    }
  }

  const n = ys.length;
  if (xs.length !== n) {
    throw new RangeError('smooth: x and y must have the same length');
  }
  if (n === 0) return [];
  assertFiniteArray('smooth', xs, 'x');
  assertFiniteArray('smooth', ys, 'y');

  const validMethods: readonly SmoothMethod[] = [
    'moving',
    'lowess',
    'loess',
    'sgolay',
    'rlowess',
    'rloess',
  ];
  if (!validMethods.includes(method)) {
    throw new RangeError(`smooth: unsupported method '${String(method)}'`);
  }

  if (method === 'moving') {
    const rawSpan = spanArg ?? 5;
    assertFiniteScalar('smooth', rawSpan, 'span');
    let span = rawSpan < 1 ? Math.ceil(rawSpan * n) : Math.floor(rawSpan);
    span = Math.max(1, Math.min(n, span));
    if (span % 2 === 0) span = Math.max(1, span - 1);
    const half = (span - 1) >> 1;
    const out = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      const r = Math.min(half, i, n - 1 - i);
      let sum = 0;
      for (let j = i - r; j <= i + r; j++) sum += ys[j];
      out[i] = sum / (2 * r + 1);
    }
    return out;
  }

  if (method === 'sgolay') {
    if (!Number.isInteger(degree) || degree < 0) {
      throw new RangeError('smooth(sgolay): degree must be a non-negative integer');
    }
    const rawSpan = spanArg ?? 5;
    assertFiniteScalar('smooth', rawSpan, 'span');
    let span = rawSpan < 1 ? Math.ceil(rawSpan * n) : Math.floor(rawSpan);
    span = Math.max(degree + 1, Math.min(n, span));
    if (span % 2 === 0 && span < n) span += 1;
    if (span % 2 === 0) span -= 1;
    const deg = Math.min(degree, span - 1);
    const half = (span - 1) >> 1;
    const out = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      let lo = i - half;
      let hi = i + half;
      if (lo < 0) {
        hi = Math.min(n - 1, hi - lo);
        lo = 0;
      }
      if (hi >= n) {
        lo = Math.max(0, lo - (hi - (n - 1)));
        hi = n - 1;
      }
      const xi = xs[i];
      const A: number[][] = [];
      const b: number[] = [];
      for (let j = lo; j <= hi; j++) {
        const dx = xs[j] - xi;
        const row = new Array<number>(deg + 1);
        let p = 1;
        for (let d = 0; d <= deg; d++) {
          row[d] = p;
          p *= dx;
        }
        A.push(row);
        b.push(ys[j]);
      }
      const beta = solveLeastSquaresQR(A, b, 'smooth(sgolay)');
      out[i] = beta[0];
    }
    return out;
  }

  const defaultSpan = spanArg ?? 0.1;
  assertFiniteScalar('smooth', defaultSpan, 'span');
  if (defaultSpan <= 0) {
    throw new RangeError('smooth: span must be positive');
  }
  const regDeg: 1 | 2 = method === 'lowess' || method === 'rlowess' ? 1 : 2;
  const robust = method === 'rlowess' || method === 'rloess';
  return smoothLocalRegression(xs, ys, defaultSpan, regDeg, robust);
}

/** Compute MATLAB `datastats` summary on one finite numeric array. */
function computeDataStatsSummary(arr: readonly number[]): DataStatsSummary {
  const n = arr.length;
  if (n === 0) {
    throw new RangeError('datastats: input vector must be non-empty');
  }
  assertFiniteArray('datastats', arr, 'x');
  const sorted = [...arr].sort((a, b) => a - b);
  const minVal = sorted[0];
  const maxVal = sorted[n - 1];
  let sum = 0;
  for (let i = 0; i < n; i++) sum += sorted[i];
  const meanVal = sum / n;

  const mid = n >> 1;
  const medianVal = n % 2 === 1 ? sorted[mid] : 0.5 * (sorted[mid - 1] + sorted[mid]);

  // Mode: smallest value with highest occurrence count (MATLAB `mode` rule)
  let bestMode = sorted[0];
  let bestCount = 1;
  let runVal = sorted[0];
  let runCount = 1;
  for (let i = 1; i < n; i++) {
    if (sorted[i] === runVal) {
      runCount++;
    } else {
      if (runCount > bestCount) {
        bestCount = runCount;
        bestMode = runVal;
      }
      runVal = sorted[i];
      runCount = 1;
    }
  }
  if (runCount > bestCount) {
    bestMode = runVal;
  }

  // Sample standard deviation (N - 1 denominator; 0 when n === 1)
  let stdVal = 0;
  if (n > 1) {
    let ss = 0;
    for (let i = 0; i < n; i++) {
      const diff = sorted[i] - meanVal;
      ss += diff * diff;
    }
    stdVal = Math.sqrt(ss / (n - 1));
  }

  return {
    num: n,
    min: minVal,
    max: maxVal,
    mean: meanVal,
    median: medianVal,
    mode: bestMode,
    range: maxVal - minVal,
    std: stdVal,
  };
}

/**
 * Compute MATLAB-compatible summary statistics (`datastats`).
 *
 * - `datastats(x)` returns `{ num, min, max, mean, median, mode, range, std }`
 * - `datastats(x, y)` returns `{ xdata, ydata }`
 *
 * @param x - Data vector
 * @param y - Optional second data vector
 * @returns A {@link DataStatsSummary} or {@link DataStatsPair}
 *
 * @example
 * datastats([1, 2, 2, 3, 7]);
 */
export function datastats(x: SplineVectorInput): DataStatsSummary;
export function datastats(x: SplineVectorInput, y: SplineVectorInput): DataStatsPair;
export function datastats(
  x: SplineVectorInput,
  y?: SplineVectorInput
): DataStatsSummary | DataStatsPair {
  const xStats = computeDataStatsSummary(toNumericArray('datastats', x, 'x'));
  if (y === undefined) return xStats;
  const yStats = computeDataStatsSummary(toNumericArray('datastats', y, 'y'));
  return { xdata: xStats, ydata: yStats };
}

/**
 * Estimate the smooth underlying background of 1-D data (`EstimatedBackground`),
 * matching Mathematica `EstimatedBackground[data, scale]`.
 *
 * Uses the Sensitive Nonlinear Iterative Peak (SNIP) clipping algorithm in decreasing
 * window order (`p = m, m - 1, ..., 1`, Morháč 1997) by default, preserving smooth
 * polynomial baselines while stripping narrower positive peaks. Optionally supports
 * `'als'` (Eilers & Boelens 2005 asymmetric least-squares baseline estimation).
 *
 * @param data - 1-D numeric signal vector
 * @param scale - Peak half-width scale in samples (default `max(2, floor(data.length / 10))`)
 * @param options - Optional `{ method: 'snip' | 'als', lls, lambda, asymmetry }`
 * @returns Estimated background vector of length `data.length`
 *
 * @example
 * const bg = EstimatedBackground([1, 1, 1, 10, 1, 1, 1], 2);
 */
export function EstimatedBackground(
  data: SplineVectorInput,
  scale?: number,
  options: EstimatedBackgroundOptions = {}
): number[] {
  const ys = toNumericArray('EstimatedBackground', data, 'data');
  const n = ys.length;
  if (n === 0) return [];
  assertFiniteArray('EstimatedBackground', ys, 'data');
  if (n <= 2) return [...ys];

  const method = options.method ?? 'snip';
  if (method !== 'snip' && method !== 'als') {
    throw new RangeError(`EstimatedBackground: unsupported method '${String(method)}'`);
  }

  if (method === 'als') {
    const lam = options.lambda ?? 1e5;
    const pAsym = options.asymmetry ?? 0.01;
    assertFiniteScalar('EstimatedBackground', lam, 'lambda');
    assertFiniteScalar('EstimatedBackground', pAsym, 'asymmetry');
    if (!(lam > 0) || !(pAsym > 0 && pAsym < 1)) {
      throw new RangeError('EstimatedBackground(als): requires lambda > 0 and 0 < asymmetry < 1');
    }

    // Penalized Whittaker baseline: (diag(w) + lam * D2^T D2) z = w .* y (pentadiagonal!)
    const w = new Array<number>(n).fill(1);
    let z = [...ys];
    for (let iter = 0; iter < 15; iter++) {
      const A: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
      const rhs = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        A[i][i] = w[i];
        rhs[i] = w[i] * ys[i];
      }
      // Add lam * D2^T D2 where (D2 z)_k = z_k - 2 z_{k+1} + z_{k+2}
      for (let k = 0; k < n - 2; k++) {
        A[k][k] += lam;
        A[k][k + 1] -= 2 * lam;
        A[k][k + 2] += lam;
        A[k + 1][k] -= 2 * lam;
        A[k + 1][k + 1] += 4 * lam;
        A[k + 1][k + 2] -= 2 * lam;
        A[k + 2][k] += lam;
        A[k + 2][k + 1] -= 2 * lam;
        A[k + 2][k + 2] += lam;
      }
      z = solveBandedPivoted(n, 2, 2, (r, c) => A[r][c], rhs, 'EstimatedBackground(als)');
      let changed = false;
      for (let i = 0; i < n; i++) {
        const wNew = ys[i] > z[i] ? pAsym : 1 - pAsym;
        if (wNew !== w[i]) {
          w[i] = wNew;
          changed = true;
        }
      }
      if (!changed) break;
    }
    return z;
  }

  // SNIP peak-clipping algorithm (Morháč decreasing-window order)
  const rawScale = scale ?? Math.max(2, Math.floor(n / 10));
  assertFiniteScalar('EstimatedBackground', rawScale, 'scale');
  if (rawScale < 0) {
    throw new RangeError('EstimatedBackground: scale must be non-negative');
  }
  const m = Math.min(Math.floor(n / 2), Math.max(1, Math.round(rawScale)));
  const useLls = options.lls ?? false;

  // Optional LLS transform for non-negative spectra: v = log(log(sqrt(y + 1) + 1) + 1)
  const minY = Math.min(...ys);
  const shift = useLls && minY < 0 ? -minY : 0;
  let v = useLls ? ys.map((y) => Math.log(Math.log(Math.sqrt(y + shift + 1) + 1) + 1)) : [...ys];

  const next = new Array<number>(n);
  for (let p = m; p >= 1; p--) {
    for (let i = 0; i < n; i++) {
      const r = Math.min(p, i, n - 1 - i);
      if (r === 0) {
        next[i] = v[i];
      } else {
        next[i] = Math.min(v[i], 0.5 * (v[i - r] + v[i + r]));
      }
    }
    const tmp = v;
    v = next.slice();
    for (let i = 0; i < n; i++) next[i] = tmp[i];
  }

  if (useLls) {
    return v.map((val) => {
      const t = Math.exp(Math.exp(val) - 1) - 1;
      return t * t - 1 - shift;
    });
  }
  return v;
}
