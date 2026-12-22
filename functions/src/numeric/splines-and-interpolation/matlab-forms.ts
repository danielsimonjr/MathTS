/**
 * MATLAB Curve Fitting Toolbox spline forms and constructors:
 * - {@link csaps} — cubic smoothing spline (Reinsch / de Boor pentadiagonal formulation)
 * - {@link cscvn} — centripetal natural/periodic cubic spline curve
 * - {@link rpmak} — rational piecewise polynomial (`rp`-form)
 * - {@link rsmak} — rational B-spline (`rB`-form) with standard geometric primitives
 * - {@link rscvn} — piecewise circular-arc (`C^1` biarc) rational quadratic Hermite curve
 *
 * @packageDocumentation
 */

import {
  assertFiniteArray,
  assertFiniteScalar,
  assertNonDecreasing,
  assertStrictIncreasing,
  solveBandedPivoted,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from './helpers.js';
import { PPoly, mkpp, ppval, type PPForm, type PPForm2D } from './ppoly.js';
import { buildCubicSplinePPoly } from './cubic-splines.js';
import type { BForm, BForm2D, BSpline } from './bspline-ops.js';
import type { BPoly } from './bpoly.js';
import type { STForm } from './tpaps-rbf.js';

/**
 * MATLAB-compatible rational piecewise polynomial (`rp`-form).
 *
 * Represents `R(x) = N(x) / D(x)` where `coefs` stores `[dim + 1]` homogeneous
 * components per piece (`dim` numerator rows followed by `1` denominator row),
 * identical to `pp`-form with `dim + 1` rows per piece.
 */
export interface RPForm {
  /** Discriminant identifying MATLAB rational pp-form. */
  readonly form: 'rp';
  /** Strictly increasing breakpoints of length `pieces + 1`. */
  readonly breaks: number[];
  /** Homogeneous coefficient matrix of shape `[(dim + 1) * pieces, order]`. */
  readonly coefs: number[][];
  /** Number of pieces (`breaks.length - 1`). */
  readonly pieces: number;
  /** Polynomial order (`degree + 1`). */
  readonly order: number;
  /** Target value dimension (`coefs.length / pieces - 1`). */
  readonly dim: number;
}

/**
 * MATLAB-compatible rational B-spline (`rB`-form).
 *
 * Represents `R(x) = N(x) / D(x)` where `coefs` has shape `[dim + 1, number]`:
 * the first `dim` rows are weighted numerator coefficients `w_j * P_j`, and the
 * last row is the denominator weight sequence `w_j`.
 */
export interface RBForm {
  /** Discriminant identifying MATLAB rational B-form. */
  readonly form: 'rB';
  /** Non-decreasing knot sequence of length `number + order`. */
  readonly knots: number[];
  /** Homogeneous control coefficients of shape `[dim + 1, number]`. */
  readonly coefs: number[][];
  /** Number of B-spline basis functions (`knots.length - order`). */
  readonly number: number;
  /** Spline order (`degree + 1`). */
  readonly order: number;
  /** Target value dimension (`coefs.length - 1`). */
  readonly dim: number;
}

/** Extended `PPForm` returned by {@link csaps} carrying the used smoothing parameter `p`. */
export interface CsapsPPForm extends PPForm {
  /** Smoothing parameter `p` in `[0, 1]` used to construct this spline. */
  readonly smoothing: number;
}

/** Unified type accepted by the MATLAB `fn*` spline manipulation functions. */
export type SplineForm =
  PPForm | PPForm2D | BForm | BForm2D | RPForm | RBForm | STForm | PPoly | BSpline | BPoly;

/**
 * Cubic smoothing spline (`csaps`), matching MATLAB Curve Fitting Toolbox `csaps(x, y, p, xx, w)`.
 *
 * Minimizes `p * sum_i w_i * (y_i - f(x_i))^2 + (1 - p) * integral (f''(t))^2 dt` using the
 * exact Reinsch / de Boor symmetric pentadiagonal system `(p * R + (1 - p) * Q^T W^{-1} Q) u = p * Q^T y`.
 *
 * - `p = 1`: exact natural cubic spline interpolant
 * - `p = 0`: weighted least-squares straight line
 * - `p` omitted or `< 0`: automatic smoothing parameter `p = 1 / (1 + h^3 / 6)` scaled by average spacing
 *
 * When `xx` is omitted, returns the fitted {@link CsapsPPForm} (with `.smoothing` recording `p`).
 * When `xx` is provided, evaluates the smoothing spline at `xx`.
 *
 * @param x - Strictly increasing data sites (length `>= 2`)
 * @param y - Corresponding data values (length `x.length`)
 * @param p - Optional smoothing parameter in `[0, 1]` (or negative / omitted for automatic selection)
 * @param xx - Optional evaluation point or vector of points
 * @param w - Optional positive observation weights (default: all `1`)
 * @returns Fitted {@link CsapsPPForm} when `xx` is omitted, or evaluated scalar / array
 *
 * @example
 * const pp = csaps([0, 1, 2, 3, 4], [0, 1, 4, 9, 16], 1);
 * ppval(pp, 2.5);
 */
export function csaps(x: SplineVectorInput, y: SplineVectorInput, p?: number): CsapsPPForm;
export function csaps(
  x: SplineVectorInput,
  y: SplineVectorInput,
  p: number | undefined,
  xx: number,
  w?: SplineVectorInput
): number;
export function csaps(
  x: SplineVectorInput,
  y: SplineVectorInput,
  p: number | undefined,
  xx: SplineVectorInput,
  w?: SplineVectorInput
): number[];
export function csaps(
  x: SplineVectorInput,
  y: SplineVectorInput,
  p?: number,
  xx?: number | SplineVectorInput,
  w?: SplineVectorInput
): CsapsPPForm | number | number[] {
  const xs = toNumericArray('csaps', x, 'x');
  const ys = toNumericArray('csaps', y, 'y');
  if (xs.length !== ys.length) {
    throw new RangeError('csaps: x and y must have the same length');
  }
  assertStrictIncreasing('csaps', xs, 2, 'x');
  assertFiniteArray('csaps', ys, 'y');

  const n = xs.length;
  let weights: number[];
  if (w !== undefined) {
    weights = toNumericArray('csaps', w, 'w');
    if (weights.length !== n) {
      throw new RangeError('csaps: weights w must have the same length as x');
    }
    assertFiniteArray('csaps', weights, 'w');
    for (let i = 0; i < n; i++) {
      if (!(weights[i] > 0)) {
        throw new RangeError('csaps: weights w must be strictly positive');
      }
    }
  } else {
    weights = new Array<number>(n).fill(1);
  }

  const m = n - 1;
  const h = new Array<number>(m);
  for (let i = 0; i < m; i++) h[i] = xs[i + 1] - xs[i];

  // Determine smoothing parameter p in [0, 1]
  let pVal: number;
  if (p === undefined || p < 0) {
    const hMean = (xs[n - 1] - xs[0]) / m;
    pVal = 1 / (1 + (hMean * hMean * hMean) / 6);
  } else {
    pVal = assertFiniteScalar('csaps', p, 'p');
    if (pVal > 1) {
      throw new RangeError('csaps: smoothing parameter p must be <= 1');
    }
  }

  let pp: PPForm;
  if (n === 2 || pVal === 0) {
    // Weighted linear regression fit: f(x) = slope * x + intercept
    let sw = 0;
    let swx = 0;
    let swy = 0;
    let swxx = 0;
    let swxy = 0;
    for (let i = 0; i < n; i++) {
      const wi = weights[i];
      sw += wi;
      swx += wi * xs[i];
      swy += wi * ys[i];
      swxx += wi * xs[i] * xs[i];
      swxy += wi * xs[i] * ys[i];
    }
    const denom = sw * swxx - swx * swx;
    const slope = denom === 0 ? 0 : (sw * swxy - swx * swy) / denom;
    const intercept = (swy - slope * swx) / sw;
    const coefs: number[][] = Array.from({ length: m }, (_, i) => [
      0,
      0,
      slope,
      slope * xs[i] + intercept,
    ]);
    pp = mkpp(xs, coefs, 1);
  } else if (pVal === 1) {
    // Exact natural cubic spline
    pp = buildCubicSplinePPoly(xs, ys, 'natural', true, 'csaps').toPPForm();
  } else {
    // Interior count k = n - 2
    const k = n - 2;
    const invH = h.map((hi) => 1 / hi);
    const invW = weights.map((wi) => 1 / wi);

    // Q^T is k x n: row i has nonzeros at i, i+1, i+2:
    //   q0[i] = 1/h[i], q1[i] = -(1/h[i] + 1/h[i+1]), q2[i] = 1/h[i+1]
    const q0 = new Array<number>(k);
    const q1 = new Array<number>(k);
    const q2 = new Array<number>(k);
    const qty = new Array<number>(k);
    for (let i = 0; i < k; i++) {
      q0[i] = invH[i];
      q1[i] = -(invH[i] + invH[i + 1]);
      q2[i] = invH[i + 1];
      qty[i] = q0[i] * ys[i] + q1[i] * ys[i + 1] + q2[i] * ys[i + 2];
    }

    // Build banded matrix A = p * R + (1 - p) * Q^T W^{-1} Q (bandwidth kl = 2, ku = 2)
    // R[i, i] = (h[i] + h[i+1]) / 3, R[i, i+1] = h[i+1] / 6
    const oneMinusP = 1 - pVal;
    const A: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
    const rhs = new Array<number>(k);
    for (let i = 0; i < k; i++) {
      const rDiag = (h[i] + h[i + 1]) / 3;
      const qtqDiag =
        q0[i] * q0[i] * invW[i] + q1[i] * q1[i] * invW[i + 1] + q2[i] * q2[i] * invW[i + 2];
      A[i][i] = pVal * rDiag + oneMinusP * qtqDiag;
      rhs[i] = pVal * qty[i];

      if (i + 1 < k) {
        const rOff1 = h[i + 1] / 6;
        const qtqOff1 = q1[i] * q0[i + 1] * invW[i + 1] + q2[i] * q1[i + 1] * invW[i + 2];
        const v1 = pVal * rOff1 + oneMinusP * qtqOff1;
        A[i][i + 1] = v1;
        A[i + 1][i] = v1;
      }
      if (i + 2 < k) {
        const qtqOff2 = q2[i] * q0[i + 2] * invW[i + 2];
        const v2 = oneMinusP * qtqOff2;
        A[i][i + 2] = v2;
        A[i + 2][i] = v2;
      }
    }

    const uInner = solveBandedPivoted(k, 2, 2, (r, c) => A[r][c], rhs, 'csaps');
    const M = new Array<number>(n).fill(0);
    for (let i = 0; i < k; i++) M[i + 1] = uInner[i];

    // Recover smoothed nodal values a = y - ((1 - p) / p) * W^{-1} * Q * uInner
    const qu = new Array<number>(n).fill(0);
    for (let i = 0; i < k; i++) {
      const ui = uInner[i];
      qu[i] += q0[i] * ui;
      qu[i + 1] += q1[i] * ui;
      qu[i + 2] += q2[i] * ui;
    }
    const factor = oneMinusP / pVal;
    const a = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      a[i] = ys[i] - factor * invW[i] * qu[i];
    }

    // Build cubic piece coefficients in descending local power order [d, c, b, a]
    const coefs: number[][] = Array.from({ length: m }, (_, i) => {
      const hi = h[i];
      const mi = M[i];
      const mip1 = M[i + 1];
      const d3 = (mip1 - mi) / (6 * hi);
      const c2 = mi / 2;
      const b1 = (a[i + 1] - a[i]) / hi - (hi * (2 * mi + mip1)) / 6;
      return [d3, c2, b1, a[i]];
    });
    pp = mkpp(xs, coefs, 1);
  }

  const resultPP: CsapsPPForm = { ...pp, smoothing: pVal };
  if (xx === undefined) {
    return resultPP;
  }
  if (typeof xx === 'number') {
    return ppval(resultPP, xx) as number;
  }
  return ppval(resultPP, xx) as number[];
}

/**
 * Natural or periodic interpolating cubic spline curve (`cscvn`), matching MATLAB `cscvn(points)`.
 *
 * Uses centripetal (square-root chord-length) parameterization `t_{i+1} = t_i + sqrt(||P_{i+1} - P_i||)`
 * through consecutive distinct points `points[0..n-1]`. When the first and last points coincide
 * (within `1e-12`), fits a periodic cubic spline curve; otherwise fits a natural (or clamped for 2 points)
 * cubic spline curve.
 *
 * @param points - Sequence of points `[n, d]` (each row is a point in `R^d`, `n >= 2`)
 * @returns Vector-valued {@link PPForm} with `dim = d` and parameter breaks `t`
 *
 * @example
 * const curve = cscvn([[0, 0], [1, 1], [2, 0]]);
 * fnval(curve, curve.breaks[1]); // [1, 1]
 */
export function cscvn(points: readonly (readonly number[])[]): PPForm {
  const rawPts = toNumericMatrix('cscvn', points, 'points');
  if (rawPts.length < 2) {
    throw new RangeError('cscvn: requires at least 2 points');
  }
  const dim = rawPts[0].length;
  if (dim < 1) {
    throw new RangeError('cscvn: points must have at least 1 coordinate');
  }
  for (let i = 0; i < rawPts.length; i++) {
    if (rawPts[i].length !== dim) {
      throw new RangeError('cscvn: all points must have the same dimension');
    }
    assertFiniteArray('cscvn', rawPts[i], `points[${i}]`);
  }

  // Drop consecutive coincident points (MATLAB cscvn behavior)
  const pts: number[][] = [rawPts[0]];
  for (let i = 1; i < rawPts.length; i++) {
    let dist2 = 0;
    for (let d = 0; d < dim; d++) {
      const diff = rawPts[i][d] - pts[pts.length - 1][d];
      dist2 += diff * diff;
    }
    if (dist2 > 0) pts.push(rawPts[i]);
  }
  if (pts.length < 2) {
    throw new RangeError('cscvn: requires at least 2 distinct points');
  }

  // Centripetal parameterization: dt_i = sqrt(||P_{i+1} - P_i||)
  const n = pts.length;
  const t = new Array<number>(n);
  t[0] = 0;
  for (let i = 0; i < n - 1; i++) {
    let dist2 = 0;
    for (let d = 0; d < dim; d++) {
      const diff = pts[i + 1][d] - pts[i][d];
      dist2 += diff * diff;
    }
    t[i + 1] = t[i] + Math.sqrt(Math.sqrt(dist2));
  }

  // Check if closed curve (first point == last point)
  let endDist2 = 0;
  for (let d = 0; d < dim; d++) {
    const diff = pts[n - 1][d] - pts[0][d];
    endDist2 += diff * diff;
  }
  const isClosed = n >= 3 && Math.sqrt(endDist2) <= 1e-12 * Math.max(1, t[n - 1]);

  const bcType = isClosed ? 'periodic' : 'natural';
  const pieceCount = n - 1;
  const compPPs: PPForm[] = [];
  for (let d = 0; d < dim; d++) {
    const coords = pts.map((p) => p[d]);
    if (isClosed) coords[n - 1] = coords[0];
    const poly = buildCubicSplinePPoly(t, coords, bcType, isClosed ? 'periodic' : true, 'cscvn');
    compPPs.push(poly.toPPForm());
  }

  // Pack into MATLAB vector-valued PPForm: row `i * dim + r` holds piece `i`, component `r`
  const order = compPPs[0].order;
  const coefs: number[][] = [];
  for (let i = 0; i < pieceCount; i++) {
    for (let d = 0; d < dim; d++) {
      coefs.push([...compPPs[d].coefs[i]]);
    }
  }

  return {
    form: 'pp',
    breaks: t,
    coefs,
    pieces: pieceCount,
    order,
    dim,
    extrapolate: isClosed ? 'periodic' : true,
  };
}

/**
 * Construct a MATLAB-compatible rational piecewise polynomial in `rp`-form (`rpmak`).
 *
 * Matches MATLAB `rpmak(breaks, coefs, d)`. `coefs` has `[(d + 1) * pieces, order]` rows:
 * for each piece `i`, rows `i*(d+1) .. i*(d+1)+d-1` hold the numerator polynomial(s) and
 * row `i*(d+1)+d` holds the denominator polynomial.
 *
 * @param breaks - Strictly increasing breakpoints of length `pieces + 1`
 * @param coefs - Homogeneous coefficient matrix of shape `[(d + 1) * pieces, order]`
 * @param d - Optional value dimension (inferred as `coefs.length / pieces - 1` when omitted)
 * @returns An {@link RPForm} structure
 *
 * @example
 * // Rational function x / (1 + x) on [0, 1]
 * const rp = rpmak([0, 1], [[1, 0], [1, 1]], 1);
 */
export function rpmak(
  breaks: SplineVectorInput,
  coefs: readonly (readonly number[])[],
  d?: number
): RPForm {
  const brk = toNumericArray('rpmak', breaks, 'breaks');
  assertStrictIncreasing('rpmak', brk, 2, 'breaks');
  const mat = toNumericMatrix('rpmak', coefs, 'coefs');
  const pieces = brk.length - 1;
  if (mat.length === 0 || mat[0].length === 0) {
    throw new RangeError('rpmak: coefs must be non-empty');
  }
  const order = mat[0].length;
  for (let i = 0; i < mat.length; i++) {
    if (mat[i].length !== order) {
      throw new RangeError('rpmak: all coefficient rows must have equal order');
    }
    assertFiniteArray('rpmak', mat[i], `coefs[${i}]`);
  }
  if (mat.length % pieces !== 0) {
    throw new RangeError(
      `rpmak: coefs rows (${mat.length}) must be a multiple of pieces (${pieces})`
    );
  }
  const homDim = mat.length / pieces;
  if (homDim < 2) {
    throw new RangeError(
      'rpmak: homogeneous dimension must be at least 2 (numerator + denominator)'
    );
  }
  const dim = d ?? homDim - 1;
  if (!Number.isInteger(dim) || dim < 1 || dim + 1 !== homDim) {
    throw new RangeError(`rpmak: dimension d=${dim} inconsistent with coefs rows ${mat.length}`);
  }
  return {
    form: 'rp',
    breaks: brk,
    coefs: mat,
    pieces,
    order,
    dim,
  };
}

/** Named geometric primitives supported by {@link rsmak}. */
export type RsmakShape = 'circle' | 'arc';

/**
 * Construct a MATLAB-compatible rational B-spline in `rB`-form (`rsmak`).
 *
 * Matches MATLAB `rsmak(knots, coefs)` as well as geometric shorthands
 * `rsmak('circle', radius?, center?)` and `rsmak('arc', radius?, center?, angles?)`.
 *
 * In `rsmak(knots, coefs)`, `coefs` has shape `[dim + 1, number]` where the last row
 * stores the positive B-spline weights and the first `dim` rows store weighted control
 * coordinates `w_j * P_j`.
 *
 * @param knotsOrShape - Non-decreasing knot vector OR shape name (`'circle'` | `'arc'`)
 * @param coefsOrRadius - Homogeneous coefficient matrix `[dim + 1, number]` OR radius for shapes
 * @param center - Optional `[cx, cy]` center for `'circle'` / `'arc'` (default `[0, 0]`)
 * @param angles - Optional `[startAngle, endAngle]` in radians for `'arc'` (default `[0, pi/2]`)
 * @returns An {@link RBForm} structure
 *
 * @example
 * const unitCircle = rsmak('circle', 1, [0, 0]);
 */
export function rsmak(knots: SplineVectorInput, coefs: readonly (readonly number[])[]): RBForm;
export function rsmak(
  shape: RsmakShape,
  radius?: number,
  center?: readonly [number, number],
  angles?: readonly [number, number]
): RBForm;
export function rsmak(
  knotsOrShape: SplineVectorInput | RsmakShape,
  coefsOrRadius?: readonly (readonly number[])[] | number,
  center: readonly [number, number] = [0, 0],
  angles: readonly [number, number] = [0, Math.PI / 2]
): RBForm {
  if (typeof knotsOrShape === 'string') {
    const radius =
      coefsOrRadius === undefined ? 1 : assertFiniteScalar('rsmak', coefsOrRadius, 'radius');
    if (!(radius > 0)) {
      throw new RangeError('rsmak: radius must be positive');
    }
    const cx = assertFiniteScalar('rsmak', center[0], 'center[0]');
    const cy = assertFiniteScalar('rsmak', center[1], 'center[1]');

    if (knotsOrShape === 'circle') {
      // Exact rational quadratic NURBS circle (4 quarter-circle arcs, 9 control points)
      const w = Math.SQRT1_2;
      const knots = [0, 0, 0, 0.25, 0.25, 0.5, 0.5, 0.75, 0.75, 1, 1, 1];
      const pts: [number, number, number][] = [
        [cx + radius, cy, 1],
        [cx + radius, cy + radius, w],
        [cx, cy + radius, 1],
        [cx - radius, cy + radius, w],
        [cx - radius, cy, 1],
        [cx - radius, cy - radius, w],
        [cx, cy - radius, 1],
        [cx + radius, cy - radius, w],
        [cx + radius, cy, 1],
      ];
      const xs = pts.map(([px, , wi]) => px * wi);
      const ys = pts.map(([, py, wi]) => py * wi);
      const ws = pts.map(([, , wi]) => wi);
      return {
        form: 'rB',
        knots,
        coefs: [xs, ys, ws],
        number: 9,
        order: 3,
        dim: 2,
      };
    }

    if (knotsOrShape === 'arc') {
      const a0 = assertFiniteScalar('rsmak', angles[0], 'angles[0]');
      const a1 = assertFiniteScalar('rsmak', angles[1], 'angles[1]');
      const sweep = a1 - a0;
      const nArcs = Math.max(1, Math.ceil(Math.abs(sweep) / (Math.PI / 2)));
      const dTheta = sweep / nArcs;
      const wMid = Math.cos(dTheta / 2);

      const knots: number[] = [0, 0, 0];
      const xs: number[] = [];
      const ys: number[] = [];
      const ws: number[] = [];

      const p0x = cx + radius * Math.cos(a0);
      const p0y = cy + radius * Math.sin(a0);
      xs.push(p0x);
      ys.push(p0y);
      ws.push(1);

      for (let i = 0; i < nArcs; i++) {
        const tStart = a0 + i * dTheta;
        const tMid = tStart + dTheta / 2;
        const tEnd = tStart + dTheta;
        const rMid = radius / wMid;
        const mx = cx + rMid * Math.cos(tMid);
        const my = cy + rMid * Math.sin(tMid);
        const ex = cx + radius * Math.cos(tEnd);
        const ey = cy + radius * Math.sin(tEnd);

        xs.push(mx * wMid, ex);
        ys.push(my * wMid, ey);
        ws.push(wMid, 1);

        const u = (i + 1) / nArcs;
        if (i < nArcs - 1) {
          knots.push(u, u);
        } else {
          knots.push(1, 1, 1);
        }
      }
      return {
        form: 'rB',
        knots,
        coefs: [xs, ys, ws],
        number: ws.length,
        order: 3,
        dim: 2,
      };
    }

    throw new RangeError(`rsmak: unsupported shape '${String(knotsOrShape)}'`);
  }

  const knots = toNumericArray('rsmak', knotsOrShape, 'knots');
  assertNonDecreasing('rsmak', knots, 2, 'knots');
  const mat = toNumericMatrix('rsmak', coefsOrRadius, 'coefs');
  if (mat.length < 2 || mat[0].length === 0) {
    throw new RangeError('rsmak: coefs must have at least 2 rows (numerator + weights)');
  }
  const num = mat[0].length;
  for (let r = 0; r < mat.length; r++) {
    if (mat[r].length !== num) {
      throw new RangeError('rsmak: all coefficient rows must have equal length');
    }
    assertFiniteArray('rsmak', mat[r], `coefs[${r}]`);
  }
  const order = knots.length - num;
  if (order < 1) {
    throw new RangeError('rsmak: knots.length must exceed coefs column count');
  }
  return {
    form: 'rB',
    knots,
    coefs: mat,
    number: num,
    order,
    dim: mat.length - 1,
  };
}

/**
 * Piecewise biarc (circular-arc) rational quadratic Hermite spline curve (`rscvn`),
 * matching MATLAB Curve Fitting Toolbox `rscvn(p, u)`.
 *
 * Constructs a `C^1` piecewise rational quadratic spline in `rB`-form (`order = 3`)
 * interpolating the 2-D points `p[0..n-1]` with prescribed tangent directions `u[0..n-1]`.
 * Each segment between consecutive points is joined by two tangent-matched circular arcs
 * (biarc construction), yielding exact circular geometry wherever possible.
 *
 * @param points - Sequence of 2-D points `[n, 2]` (`n >= 2`)
 * @param tangents - Optional 2-D tangent vectors `[n, 2]` (computed automatically if omitted)
 * @returns Rational quadratic B-spline curve ({@link RBForm})
 *
 * @example
 * const curve = rscvn([[0, 0], [1, 1]], [[1, 0], [0, 1]]);
 */
export function rscvn(
  points: readonly (readonly number[])[],
  tangents?: readonly (readonly number[])[]
): RBForm {
  const pts = toNumericMatrix('rscvn', points, 'p');
  const n = pts.length;
  if (n < 2) {
    throw new RangeError('rscvn: requires at least 2 points');
  }
  for (let i = 0; i < n; i++) {
    if (pts[i].length !== 2) {
      throw new RangeError('rscvn: points must be 2-D [x, y]');
    }
    assertFiniteArray('rscvn', pts[i], `p[${i}]`);
  }

  let unitT: [number, number][];
  if (tangents !== undefined) {
    const rawU = toNumericMatrix('rscvn', tangents, 'u');
    if (rawU.length !== n) {
      throw new RangeError('rscvn: tangents u must have the same count as points p');
    }
    unitT = rawU.map((v, i) => {
      if (v.length !== 2) {
        throw new RangeError('rscvn: tangent vectors must be 2-D');
      }
      assertFiniteArray('rscvn', v, `u[${i}]`);
      const len = Math.hypot(v[0], v[1]);
      if (len === 0) {
        throw new RangeError(`rscvn: tangent vector u[${i}] must be non-zero`);
      }
      return [v[0] / len, v[1] / len];
    });
  } else {
    // Estimate unit tangents from adjacent chords
    unitT = new Array<[number, number]>(n);
    for (let i = 0; i < n; i++) {
      const i0 = Math.max(0, i - 1);
      const i1 = Math.min(n - 1, i + 1);
      const dx = pts[i1][0] - pts[i0][0];
      const dy = pts[i1][1] - pts[i0][1];
      const len = Math.hypot(dx, dy);
      unitT[i] = len > 0 ? [dx / len, dy / len] : [1, 0];
    }
  }

  const knots: number[] = [0, 0, 0];
  const xs: number[] = [pts[0][0]];
  const ys: number[] = [pts[0][1]];
  const ws: number[] = [1];

  const totalArcs = 2 * (n - 1);
  let arcIdx = 0;

  const pushQuadArc = (
    _p0: [number, number],
    q: [number, number],
    p1: [number, number],
    wMid: number
  ): void => {
    const wSafe = Math.max(1e-6, wMid);
    xs.push(q[0] * wSafe, p1[0]);
    ys.push(q[1] * wSafe, p1[1]);
    ws.push(wSafe, 1);
    arcIdx++;
    const u = arcIdx / totalArcs;
    if (arcIdx < totalArcs) {
      knots.push(u, u);
    } else {
      knots.push(1, 1, 1);
    }
  };

  for (let i = 0; i < n - 1; i++) {
    const p0: [number, number] = [pts[i][0], pts[i][1]];
    const p1: [number, number] = [pts[i + 1][0], pts[i + 1][1]];
    const t0 = unitT[i];
    const t1 = unitT[i + 1];

    const vx = p1[0] - p0[0];
    const vy = p1[1] - p0[1];
    const L2 = vx * vx + vy * vy;
    const L = Math.sqrt(L2);
    if (L === 0) {
      pushQuadArc(p0, p0, p1, 1);
      pushQuadArc(p0, p1, p1, 1);
      continue;
    }

    const tx = t0[0] + t1[0];
    const ty = t0[1] + t1[1];
    const tDot = t0[0] * t1[0] + t0[1] * t1[1];
    const vDotT = vx * tx + vy * ty;
    const aCoef = 2 * (1 - tDot);

    let d: number;
    if (aCoef < 1e-12) {
      // Parallel tangents
      if (Math.abs(vDotT) > 1e-12) {
        d = L2 / (2 * vDotT);
      } else {
        // Perpendicular to chord: use two quarter-circle/semicircle arcs
        const mid: [number, number] = [0.5 * (p0[0] + p1[0]), 0.5 * (p0[1] + p1[1])];
        const q1: [number, number] = [p0[0] + 0.5 * L * t0[0], p0[1] + 0.5 * L * t0[1]];
        const q2: [number, number] = [p1[0] - 0.5 * L * t1[0], p1[1] - 0.5 * L * t1[1]];
        pushQuadArc(p0, q1, mid, Math.SQRT1_2);
        pushQuadArc(mid, q2, p1, Math.SQRT1_2);
        continue;
      }
    } else {
      const disc = vDotT * vDotT + aCoef * L2;
      d = (-vDotT + Math.sqrt(Math.max(0, disc))) / aCoef;
    }

    const q1: [number, number] = [p0[0] + d * t0[0], p0[1] + d * t0[1]];
    const q2: [number, number] = [p1[0] - d * t1[0], p1[1] - d * t1[1]];
    const mid: [number, number] = [0.5 * (q1[0] + q2[0]), 0.5 * (q1[1] + q2[1])];

    const c1x = mid[0] - p0[0];
    const c1y = mid[1] - p0[1];
    const c1Len = Math.hypot(c1x, c1y);
    const w1 = c1Len > 0 ? Math.abs((t0[0] * c1x + t0[1] * c1y) / c1Len) : 1;

    const c2x = p1[0] - mid[0];
    const c2y = p1[1] - mid[1];
    const c2Len = Math.hypot(c2x, c2y);
    const w2 = c2Len > 0 ? Math.abs((t1[0] * c2x + t1[1] * c2y) / c2Len) : 1;

    pushQuadArc(p0, q1, mid, w1);
    pushQuadArc(mid, q2, p1, w2);
  }

  return {
    form: 'rB',
    knots,
    coefs: [xs, ys, ws],
    number: ws.length,
    order: 3,
    dim: 2,
  };
}
