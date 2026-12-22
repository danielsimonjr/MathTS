/**
 * Scattered-data N-D interpolation (`LinearNDInterpolator`, `CloughTocher2DInterpolator`,
 * `griddatan`, `scatteredInterpolant`, and multi-method 2-D `griddata` backend).
 *
 * Reuses `@danielsimonjr/mathts-geometry`'s 2-D `delaunay` triangulation and adds
 * general N-D Bowyer-Watson Delaunay triangulation, exact barycentric simplicial
 * interpolation, true `C^1` Clough-Tocher cubic macro-element interpolation,
 * Sibson natural-neighbor interpolation, and nearest-neighbor lookup.
 *
 * @packageDocumentation
 */

import { delaunay } from '@danielsimonjr/mathts-geometry';
import {
  assertFiniteArray,
  assertFiniteScalar,
  solveDenseLinear,
  solveLeastSquaresQR,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from './helpers.js';
import { biharmonicV4Interpolate } from './tpaps-rbf.js';

/** Options for {@link LinearNDInterpolator}. */
export interface LinearNDInterpolatorOptions {
  /** Value returned for query points outside the convex hull (SciPy snake_case; default `NaN`). */
  fill_value?: number;
  /** Value returned for query points outside the convex hull (camelCase alias; default `NaN`). */
  fillValue?: number;
  /** Rescale points to unit cube before triangulation (default `false`). */
  rescale?: boolean;
}

/** Options for {@link CloughTocher2DInterpolator}. */
export interface CloughTocher2DOptions {
  /** Value returned outside the convex hull (SciPy snake_case; default `NaN`). */
  fill_value?: number;
  /** Value returned outside the convex hull (camelCase alias; default `NaN`). */
  fillValue?: number;
  /** Convergence tolerance for gradient estimation (default `1e-6`). */
  tol?: number;
  /** Maximum iterations for gradient estimation (default `400`). */
  maxiter?: number;
  /** Rescale points to unit square before triangulation (default `false`). */
  rescale?: boolean;
}

/** Methods supported by MATLAB {@link scatteredInterpolant}. */
export type ScatteredMethod = 'linear' | 'nearest' | 'natural';

/** Extrapolation methods supported by MATLAB {@link scatteredInterpolant}. */
export type ScatteredExtrapolationMethod = 'linear' | 'nearest' | 'none';

/** Methods supported by MATLAB {@link griddatan}. */
export type GriddatanMethod = 'linear' | 'nearest';

/** Methods supported by upgraded `griddata`. */
export type Griddata2DMethod = 'idw' | 'linear' | 'nearest' | 'cubic' | 'natural' | 'v4';

/** Precomputed simplex with cached bounding box and inverse affine transform for fast barycentric lookup. */
interface CachedSimplex {
  vertices: number[];
  bboxMin: number[];
  bboxMax: number[];
  /** Base vertex coordinates `points[vertices[0]]`. */
  origin: number[];
  /** `d x d` inverse of `[v_1 - v_0, ..., v_d - v_0]` (row-major). */
  invT: number[][];
}

/** Compute `d x d` matrix inverse via pivoted dense solves, returning `null` if singular. */
function invertSmallMatrix(M: number[][]): number[][] | null {
  const d = M.length;
  const inv: number[][] = Array.from({ length: d }, () => new Array<number>(d));
  for (let col = 0; col < d; col++) {
    const e = new Array<number>(d).fill(0);
    e[col] = 1;
    try {
      const x = solveDenseLinear(
        M.map((r) => [...r]),
        e,
        'invertSmallMatrix'
      );
      for (let row = 0; row < d; row++) inv[row][col] = x[row];
    } catch {
      return null;
    }
  }
  return inv;
}

/** Compute circumsphere `(center, radius2)` of a `d`-simplex (`d + 1` points in `R^d`). */
function simplexCircumsphere(
  pts: readonly (readonly number[])[],
  verts: readonly number[],
  d: number
): { center: number[]; radius2: number } | null {
  const p0 = pts[verts[0]];
  const A: number[][] = Array.from({ length: d }, () => new Array<number>(d));
  const b = new Array<number>(d);
  for (let k = 0; k < d; k++) {
    const pk = pts[verts[k + 1]];
    let norm2 = 0;
    for (let j = 0; j < d; j++) {
      const diff = pk[j] - p0[j];
      A[k][j] = 2 * diff;
      norm2 += diff * diff;
    }
    b[k] = norm2;
  }
  try {
    const delta = solveDenseLinear(A, b, 'simplexCircumsphere');
    const center = new Array<number>(d);
    let radius2 = 0;
    for (let j = 0; j < d; j++) {
      center[j] = p0[j] + delta[j];
      radius2 += delta[j] * delta[j];
    }
    return { center, radius2 };
  } catch {
    return null;
  }
}

/**
 * General N-D Delaunay triangulation:
 * - `d === 1`: sorted consecutive intervals
 * - `d === 2`: delegates to `@danielsimonjr/mathts-geometry` `delaunay`
 * - `d >= 3`: Bowyer-Watson algorithm in `R^d`
 */
function triangulateND(points: readonly (readonly number[])[]): number[][] {
  const n = points.length;
  const d = points[0].length;
  if (n < d + 1) {
    throw new RangeError(`triangulateND: need at least ${d + 1} points in ${d}D, got ${n}`);
  }

  if (d === 1) {
    const order = Array.from({ length: n }, (_, i) => i).sort(
      (a, b) => points[a][0] - points[b][0]
    );
    const simplices: number[][] = [];
    for (let i = 0; i < n - 1; i++) {
      if (points[order[i + 1]][0] > points[order[i]][0]) {
        simplices.push([order[i], order[i + 1]]);
      }
    }
    return simplices;
  }

  if (d === 2) {
    return delaunay(points.map((p) => [...p])).simplices;
  }

  // General d >= 3 Bowyer-Watson triangulation
  const minC = new Array<number>(d).fill(Infinity);
  const maxC = new Array<number>(d).fill(-Infinity);
  for (const p of points) {
    for (let j = 0; j < d; j++) {
      if (p[j] < minC[j]) minC[j] = p[j];
      if (p[j] > maxC[j]) maxC[j] = p[j];
    }
  }
  const center = minC.map((lo, j) => 0.5 * (lo + maxC[j]));
  let span = 0;
  for (let j = 0; j < d; j++) span = Math.max(span, maxC[j] - minC[j]);
  const R = Math.max(1, span) * 10 * d;

  // Build super-simplex enclosing all points with d + 1 vertices at indices n .. n + d
  const allPts: number[][] = points.map((p) => [...p]);
  const v0 = center.map((c) => c - R);
  allPts.push(v0);
  for (let j = 0; j < d; j++) {
    const vj = [...v0];
    vj[j] += (d + 2) * R;
    allPts.push(vj);
  }

  interface BWSimplex {
    verts: number[];
    center: number[];
    radius2: number;
  }

  const initVerts = Array.from({ length: d + 1 }, (_, k) => n + k);
  const initSphere = simplexCircumsphere(allPts, initVerts, d);
  if (!initSphere) {
    throw new RangeError('triangulateND: failed to construct enclosing super-simplex');
  }
  let active: BWSimplex[] = [
    { verts: initVerts, center: initSphere.center, radius2: initSphere.radius2 },
  ];

  for (let pi = 0; pi < n; pi++) {
    const p = allPts[pi];
    const bad: BWSimplex[] = [];
    const good: BWSimplex[] = [];
    for (const s of active) {
      let dist2 = 0;
      for (let j = 0; j < d; j++) {
        const diff = p[j] - s.center[j];
        dist2 += diff * diff;
      }
      if (dist2 < s.radius2 * (1 + 1e-11)) {
        bad.push(s);
      } else {
        good.push(s);
      }
    }

    // Collect boundary facets (facets appearing in exactly 1 bad simplex)
    const facetCount = new Map<string, { verts: number[]; count: number }>();
    for (const s of bad) {
      for (let omit = 0; omit <= d; omit++) {
        const facet: number[] = [];
        for (let k = 0; k <= d; k++) {
          if (k !== omit) facet.push(s.verts[k]);
        }
        facet.sort((a, b) => a - b);
        const key = facet.join(',');
        const entry = facetCount.get(key);
        if (entry) {
          entry.count++;
        } else {
          facetCount.set(key, { verts: facet, count: 1 });
        }
      }
    }

    for (const { verts, count } of facetCount.values()) {
      if (count !== 1) continue;
      const newVerts = [...verts, pi];
      const sphere = simplexCircumsphere(allPts, newVerts, d);
      if (sphere) {
        good.push({ verts: newVerts, center: sphere.center, radius2: sphere.radius2 });
      }
    }
    active = good;
  }

  return active.filter((s) => s.verts.every((v) => v < n)).map((s) => s.verts);
}

/** Build cached inverse-transform simplex structures for fast barycentric lookup. */
function buildCachedSimplices(
  points: readonly (readonly number[])[],
  simplices: readonly (readonly number[])[]
): CachedSimplex[] {
  const d = points[0].length;
  const cached: CachedSimplex[] = [];
  for (const verts of simplices) {
    const origin = [...points[verts[0]]];
    const bboxMin = [...origin];
    const bboxMax = [...origin];
    const M: number[][] = Array.from({ length: d }, () => new Array<number>(d));
    for (let k = 0; k < d; k++) {
      const pk = points[verts[k + 1]];
      for (let j = 0; j < d; j++) {
        M[j][k] = pk[j] - origin[j];
        if (pk[j] < bboxMin[j]) bboxMin[j] = pk[j];
        if (pk[j] > bboxMax[j]) bboxMax[j] = pk[j];
      }
    }
    const invT = invertSmallMatrix(M);
    if (!invT) continue;
    cached.push({ vertices: [...verts], bboxMin, bboxMax, origin, invT });
  }
  return cached;
}

/** Compute barycentric coordinates `[w_0, w_1, ..., w_d]` of `q` in simplex `s`. */
function barycentricCoords(s: CachedSimplex, q: readonly number[]): number[] {
  const d = s.origin.length;
  const diff = new Array<number>(d);
  for (let j = 0; j < d; j++) diff[j] = q[j] - s.origin[j];
  const w = new Array<number>(d + 1);
  let sum = 0;
  for (let k = 0; k < d; k++) {
    let val = 0;
    const row = s.invT[k];
    for (let j = 0; j < d; j++) val += row[j] * diff[j];
    w[k + 1] = val;
    sum += val;
  }
  w[0] = 1 - sum;
  return w;
}

/** Find containing simplex and barycentric weights for `q`, or `null` if outside convex hull. */
function locateSimplex(
  simplices: readonly CachedSimplex[],
  q: readonly number[],
  tol = 1e-11
): { simplex: CachedSimplex; weights: number[] } | null {
  const d = q.length;
  let best: { simplex: CachedSimplex; weights: number[]; minW: number } | null = null;
  for (let i = 0; i < simplices.length; i++) {
    const s = simplices[i];
    let inBox = true;
    for (let j = 0; j < d; j++) {
      const pad = tol * Math.max(1, s.bboxMax[j] - s.bboxMin[j]);
      if (q[j] < s.bboxMin[j] - pad || q[j] > s.bboxMax[j] + pad) {
        inBox = false;
        break;
      }
    }
    if (!inBox) continue;
    const w = barycentricCoords(s, q);
    let minW = w[0];
    for (let k = 1; k <= d; k++) {
      if (w[k] < minW) minW = w[k];
    }
    if (minW >= -tol) {
      if (minW >= 0) return { simplex: s, weights: w };
      if (!best || minW > best.minW) {
        best = { simplex: s, weights: w, minW };
      }
    }
  }
  return best ? { simplex: best.simplex, weights: best.weights } : null;
}

/** Find nearest simplex (maximizing minimum barycentric weight) for linear extrapolation. */
function locateNearestSimplex(
  simplices: readonly CachedSimplex[],
  q: readonly number[]
): { simplex: CachedSimplex; weights: number[] } {
  let bestIdx = 0;
  let bestW = barycentricCoords(simplices[0], q);
  let bestScore = Math.min(...bestW);
  for (let i = 1; i < simplices.length; i++) {
    const w = barycentricCoords(simplices[i], q);
    const score = Math.min(...w);
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
      bestW = w;
    }
  }
  return { simplex: simplices[bestIdx], weights: bestW };
}

/** Optional rescaling transform mapping `points` to `[0, 1]^d`. */
interface RescaleTransform {
  offset: number[];
  scale: number[];
}

function computeRescale(points: readonly (readonly number[])[]): RescaleTransform {
  const d = points[0].length;
  const minC = new Array<number>(d).fill(Infinity);
  const maxC = new Array<number>(d).fill(-Infinity);
  for (const p of points) {
    for (let j = 0; j < d; j++) {
      if (p[j] < minC[j]) minC[j] = p[j];
      if (p[j] > maxC[j]) maxC[j] = p[j];
    }
  }
  const scale = maxC.map((hi, j) => {
    const span = hi - minC[j];
    return span > 0 ? span : 1;
  });
  return { offset: minC, scale };
}

function applyRescale(pt: readonly number[], tr: RescaleTransform | null): number[] {
  if (!tr) return [...pt];
  return pt.map((v, j) => (v - tr.offset[j]) / tr.scale[j]);
}

/**
 * Piecewise linear barycentric interpolator on an N-D Delaunay triangulation
 * (SciPy `scipy.interpolate.LinearNDInterpolator` parity).
 *
 * Triangulates scattered `points` in `R^d`, locates the enclosing simplex for each
 * query point, and computes exact barycentric linear interpolation. Points outside the
 * convex hull return `fillValue` (default `NaN`).
 *
 * @example
 * const interp = new LinearNDInterpolator([[0, 0], [1, 0], [0, 1], [1, 1]], [0, 1, 2, 3]);
 * interp.evaluate([[0.5, 0.5]]); // [1.5]
 */
export class LinearNDInterpolator {
  /** Scattered input coordinates `[n, d]`. */
  public readonly points: number[][];
  /** Corresponding sample values `[n]`. */
  public readonly values: number[];
  /** Fill value returned outside the convex hull (default `NaN`). */
  public readonly fillValue: number;
  /** Delaunay simplices (each a `(d + 1)`-tuple of point indices). */
  public readonly simplices: number[][];

  private readonly cached: CachedSimplex[];
  private readonly rescaleTransform: RescaleTransform | null;

  /**
   * Construct a `LinearNDInterpolator`.
   *
   * @param points - Scattered point locations `[n, d]` (at least `d + 1` points)
   * @param values - Function values of length `n`
   * @param options - Optional `{ fillValue / fill_value, rescale }`
   */
  public constructor(
    points: readonly (readonly number[])[],
    values: SplineVectorInput,
    options: LinearNDInterpolatorOptions = {}
  ) {
    const pts = toNumericMatrix('LinearNDInterpolator', points, 'points');
    const vals = toNumericArray('LinearNDInterpolator', values, 'values');
    if (pts.length === 0) {
      throw new RangeError('LinearNDInterpolator: points must be non-empty');
    }
    const d = pts[0].length;
    if (d < 1) {
      throw new RangeError('LinearNDInterpolator: points must have at least 1 coordinate');
    }
    if (pts.length !== vals.length) {
      throw new RangeError(
        `LinearNDInterpolator: points (${pts.length}) and values (${vals.length}) length mismatch`
      );
    }
    for (let i = 0; i < pts.length; i++) {
      if (pts[i].length !== d) {
        throw new RangeError('LinearNDInterpolator: all points must have equal dimension');
      }
      assertFiniteArray('LinearNDInterpolator', pts[i], `points[${i}]`);
    }
    assertFiniteArray('LinearNDInterpolator', vals, 'values');

    this.points = pts;
    this.values = vals;
    this.fillValue =
      options.fillValue !== undefined
        ? options.fillValue
        : options.fill_value !== undefined
          ? options.fill_value
          : NaN;

    this.rescaleTransform = options.rescale ? computeRescale(pts) : null;
    const workPts = this.rescaleTransform
      ? pts.map((p) => applyRescale(p, this.rescaleTransform))
      : pts;
    this.simplices = triangulateND(workPts);
    this.cached = buildCachedSimplices(workPts, this.simplices);
  }

  /**
   * Evaluate the piecewise linear interpolant at a single point or array of points.
   *
   * @param xi - Single point `[x_0, ..., x_{d-1}]` or list of points `[m, d]`
   * @returns Scalar or array of interpolated values (`fillValue` outside convex hull)
   */
  public evaluate(xi: SplineVectorInput): number;
  public evaluate(xi: readonly (readonly number[])[]): number[];
  public evaluate(xi: SplineVectorInput | readonly (readonly number[])[]): number | number[] {
    const d = this.points[0].length;
    const evalOne = (pt: readonly number[]): number => {
      if (pt.length !== d) {
        throw new RangeError(
          `LinearNDInterpolator.evaluate: expected ${d} coordinates, got ${pt.length}`
        );
      }
      for (let j = 0; j < d; j++) {
        if (Number.isNaN(pt[j])) return NaN;
      }
      const q = applyRescale(pt, this.rescaleTransform);
      const hit = locateSimplex(this.cached, q);
      if (!hit) return this.fillValue;
      let acc = 0;
      for (let k = 0; k <= d; k++) {
        acc += hit.weights[k] * this.values[hit.simplex.vertices[k]];
      }
      return acc;
    };

    if (Array.isArray(xi) && xi.length > 0 && typeof xi[0] === 'number') {
      const vec = toNumericArray('LinearNDInterpolator.evaluate', xi, 'xi');
      if (d === 1 && vec.length !== 1) return vec.map((v) => evalOne([v]));
      return evalOne(vec);
    }
    if (xi instanceof Float64Array) {
      const vec = Array.from(xi);
      if (d === 1 && vec.length !== 1) return vec.map((v) => evalOne([v]));
      return evalOne(vec);
    }
    const pts = toNumericMatrix('LinearNDInterpolator.evaluate', xi, 'xi');
    return pts.map(evalOne);
  }
}

/** Precomputed Clough-Tocher cubic Bézier control points for a single 2-D triangle. */
interface CloughTocherPatch {
  simplex: CachedSimplex;
  p0: [number, number];
  p1: [number, number];
  p2: [number, number];
  p3: [number, number];
  // 19 Bézier ordinates of the 3-subtriangle Clough-Tocher split
  c3000: number;
  c0300: number;
  c0030: number;
  c2100: number;
  c1200: number;
  c2010: number;
  c1020: number;
  c0210: number;
  c0120: number;
  c2001: number;
  c0201: number;
  c0021: number;
  c1101: number;
  c1011: number;
  c0111: number;
  c1002: number;
  c0102: number;
  c0012: number;
  c0003: number;
}

/** Compute Clough-Tocher interior edge ordinate `c111` enforcing linear normal derivative on `(Pa, Pb)`. */
function cloughTocherEdgeInterior(
  pa: readonly [number, number],
  pb: readonly [number, number],
  p0: readonly [number, number],
  c300: number,
  c030: number,
  c210: number,
  c120: number,
  c201: number,
  c021: number
): number {
  const ex = pb[0] - pa[0];
  const ey = pb[1] - pa[1];
  const eLen2 = ex * ex + ey * ey;
  const mx = 0.5 * (pa[0] + pb[0]);
  const my = 0.5 * (pa[1] + pb[1]);
  const alpha = eLen2 > 0 ? ((p0[0] - mx) * ex + (p0[1] - my) * ey) / eLen2 : 0;
  const du = -0.5 + alpha;
  const dv = -0.5 - alpha;
  const q2 = du * c300 + dv * c210 + c201;
  const q0 = du * c120 + dv * c030 + c021;
  return 0.5 * (q2 + q0) - (du * c210 + dv * c120);
}

/** Build the 19-ordinate Clough-Tocher Bézier macro-element for one triangle. */
function buildCloughTocherPatch(
  simplex: CachedSimplex,
  points: readonly (readonly number[])[],
  values: readonly number[],
  grads: readonly [number, number][]
): CloughTocherPatch {
  const [i1, i2, i3] = simplex.vertices;
  const p1: [number, number] = [points[i1][0], points[i1][1]];
  const p2: [number, number] = [points[i2][0], points[i2][1]];
  const p3: [number, number] = [points[i3][0], points[i3][1]];
  const p0: [number, number] = [(p1[0] + p2[0] + p3[0]) / 3, (p1[1] + p2[1] + p3[1]) / 3];

  const f1 = values[i1];
  const f2 = values[i2];
  const f3 = values[i3];
  const g1 = grads[i1];
  const g2 = grads[i2];
  const g3 = grads[i3];

  const c3000 = f1;
  const c0300 = f2;
  const c0030 = f3;

  const c2100 = f1 + ((p2[0] - p1[0]) * g1[0] + (p2[1] - p1[1]) * g1[1]) / 3;
  const c1200 = f2 + ((p1[0] - p2[0]) * g2[0] + (p1[1] - p2[1]) * g2[1]) / 3;
  const c2010 = f1 + ((p3[0] - p1[0]) * g1[0] + (p3[1] - p1[1]) * g1[1]) / 3;
  const c1020 = f3 + ((p1[0] - p3[0]) * g3[0] + (p1[1] - p3[1]) * g3[1]) / 3;
  const c0210 = f2 + ((p3[0] - p2[0]) * g2[0] + (p3[1] - p2[1]) * g2[1]) / 3;
  const c0120 = f3 + ((p2[0] - p3[0]) * g3[0] + (p2[1] - p3[1]) * g3[1]) / 3;

  const c2001 = (c3000 + c2100 + c2010) / 3;
  const c0201 = (c0300 + c1200 + c0210) / 3;
  const c0021 = (c0030 + c1020 + c0120) / 3;

  const c1101 = cloughTocherEdgeInterior(p1, p2, p0, c3000, c0300, c2100, c1200, c2001, c0201);
  const c1011 = cloughTocherEdgeInterior(p1, p3, p0, c3000, c0030, c2010, c1020, c2001, c0021);
  const c0111 = cloughTocherEdgeInterior(p2, p3, p0, c0300, c0030, c0210, c0120, c0201, c0021);

  const c1002 = (c2001 + c1101 + c1011) / 3;
  const c0102 = (c0201 + c1101 + c0111) / 3;
  const c0012 = (c0021 + c1011 + c0111) / 3;
  const c0003 = (c1002 + c0102 + c0012) / 3;

  return {
    simplex,
    p0,
    p1,
    p2,
    p3,
    c3000,
    c0300,
    c0030,
    c2100,
    c1200,
    c2010,
    c1020,
    c0210,
    c0120,
    c2001,
    c0201,
    c0021,
    c1101,
    c1011,
    c0111,
    c1002,
    c0102,
    c0012,
    c0003,
  };
}

/** Evaluate a cubic Bézier triangle patch at barycentric coordinates `(u, v, w)`. */
function evalCubicBezierTriangle(
  u: number,
  v: number,
  w: number,
  c300: number,
  c030: number,
  c003: number,
  c210: number,
  c120: number,
  c201: number,
  c021: number,
  c102: number,
  c012: number,
  c111: number
): number {
  const u2 = u * u;
  const v2 = v * v;
  const w2 = w * w;
  return (
    c300 * u2 * u +
    c030 * v2 * v +
    c003 * w2 * w +
    3 *
      (c210 * u2 * v +
        c120 * u * v2 +
        c201 * u2 * w +
        c021 * v2 * w +
        c102 * u * w2 +
        c012 * v * w2) +
    6 * c111 * u * v * w
  );
}

/** Evaluate a Clough-Tocher macro-element at barycentric coordinates `[b1, b2, b3]` of `(P1, P2, P3)`. */
function evalCloughTocherPatch(patch: CloughTocherPatch, b: readonly number[]): number {
  const [b1, b2, b3] = b;
  // Identify which of the 3 centroid sub-triangles contains (b1, b2, b3):
  // Sub-triangle opposite P3 (vertices P1, P2, P0): b3 <= b1 && b3 <= b2
  // Barycentric coordinates in (P1, P2, P0) are (u, v, w) = (b1 - b3, b2 - b3, 3 * b3)
  if (b3 <= b1 && b3 <= b2) {
    return evalCubicBezierTriangle(
      b1 - b3,
      b2 - b3,
      3 * b3,
      patch.c3000,
      patch.c0300,
      patch.c0003,
      patch.c2100,
      patch.c1200,
      patch.c2001,
      patch.c0201,
      patch.c1002,
      patch.c0102,
      patch.c1101
    );
  }
  // Sub-triangle opposite P2 (vertices P1, P3, P0): b2 <= b1 && b2 <= b3
  if (b2 <= b1 && b2 <= b3) {
    return evalCubicBezierTriangle(
      b1 - b2,
      b3 - b2,
      3 * b2,
      patch.c3000,
      patch.c0030,
      patch.c0003,
      patch.c2010,
      patch.c1020,
      patch.c2001,
      patch.c0021,
      patch.c1002,
      patch.c0012,
      patch.c1011
    );
  }
  // Sub-triangle opposite P1 (vertices P2, P3, P0): b1 <= b2 && b1 <= b3
  return evalCubicBezierTriangle(
    b2 - b1,
    b3 - b1,
    3 * b1,
    patch.c0300,
    patch.c0030,
    patch.c0003,
    patch.c0210,
    patch.c0120,
    patch.c0201,
    patch.c0021,
    patch.c0102,
    patch.c0012,
    patch.c0111
  );
}

/**
 * Estimate 2-D vertex gradients via distance-weighted local quadratic least-squares fit
 * (exact for every quadratic polynomial when `n >= 6`, and exact for every linear function when `n >= 3`).
 */
function estimateGradients2D(
  points: readonly (readonly number[])[],
  values: readonly number[]
): [number, number][] {
  const n = points.length;
  const grads: [number, number][] = new Array(n);

  for (let i = 0; i < n; i++) {
    const xi = points[i][0];
    const yi = points[i][1];
    const fi = values[i];

    // Sort other points by distance to point i
    const others: { idx: number; dist: number; dx: number; dy: number }[] = [];
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const dx = points[j][0] - xi;
      const dy = points[j][1] - yi;
      others.push({ idx: j, dist: Math.hypot(dx, dy), dx, dy });
    }
    others.sort((a, b) => a.dist - b.dist);

    // Try local quadratic fit if >= 5 non-degenerate neighbors exist; fallback to linear
    const kQuad = Math.min(others.length, Math.max(8, Math.min(12, others.length)));
    if (kQuad >= 5) {
      const rMax = others[kQuad - 1].dist * 1.15 + 1e-12;
      const A: number[][] = [];
      const b: number[] = [];
      for (let m = 0; m < kQuad; m++) {
        const { idx, dist, dx, dy } = others[m];
        const w = Math.max(1e-4, 1 - dist / rMax);
        A.push([w * dx, w * dy, w * 0.5 * dx * dx, w * dx * dy, w * 0.5 * dy * dy]);
        b.push(w * (values[idx] - fi));
      }
      try {
        const sol = solveLeastSquaresQR(A, b, 'CloughTocher2DInterpolator');
        if (Number.isFinite(sol[0]) && Number.isFinite(sol[1])) {
          grads[i] = [sol[0], sol[1]];
          continue;
        }
      } catch {
        // Fall through to linear gradient fit
      }
    }

    // Linear fit on nearest neighbors
    const kLin = Math.min(others.length, 6);
    const rMax = others[kLin - 1].dist * 1.2 + 1e-12;
    const A: number[][] = [];
    const b: number[] = [];
    for (let m = 0; m < kLin; m++) {
      const { idx, dist, dx, dy } = others[m];
      const w = Math.max(1e-4, 1 - dist / rMax);
      A.push([w * dx, w * dy]);
      b.push(w * (values[idx] - fi));
    }
    try {
      const sol = solveLeastSquaresQR(A, b, 'CloughTocher2DInterpolator');
      grads[i] = [Number.isFinite(sol[0]) ? sol[0] : 0, Number.isFinite(sol[1]) ? sol[1] : 0];
    } catch {
      grads[i] = [0, 0];
    }
  }
  return grads;
}

/**
 * Piecewise cubic, `C^1`-smooth 2-D interpolator on a Delaunay triangulation
 * (SciPy `scipy.interpolate.CloughTocher2DInterpolator` parity).
 *
 * Splits each Delaunay triangle into three cubic Bézier sub-triangles meeting at the
 * triangle centroid with linear normal derivatives across shared edges, guaranteeing
 * exact interpolation at all nodes, global `C^1` smoothness, and exact reproduction
 * of quadratic surfaces on sufficiently sampled point sets.
 *
 * @example
 * const ct = new CloughTocher2DInterpolator(points, values);
 * ct.evaluate([[0.4, 0.4]]);
 */
export class CloughTocher2DInterpolator {
  /** Scattered 2-D data coordinates `[n, 2]`. */
  public readonly points: number[][];
  /** Data values `[n]`. */
  public readonly values: number[];
  /** Fill value outside the convex hull (default `NaN`). */
  public readonly fillValue: number;
  /** Delaunay triangles `[t, 3]`. */
  public readonly simplices: number[][];
  /** Estimated vertex gradients `[fx, fy]` at each point. */
  public readonly gradients: [number, number][];

  private readonly patches: CloughTocherPatch[];
  private readonly rescaleTransform: RescaleTransform | null;

  /**
   * Construct a `CloughTocher2DInterpolator`.
   *
   * @param points - Scattered 2-D points `[n, 2]` (`n >= 3`)
   * @param values - Function values of length `n`
   * @param options - Optional `{ fillValue / fill_value, tol, maxiter, rescale }`
   */
  public constructor(
    points: readonly (readonly number[])[],
    values: SplineVectorInput,
    options: CloughTocher2DOptions = {}
  ) {
    const pts = toNumericMatrix('CloughTocher2DInterpolator', points, 'points');
    const vals = toNumericArray('CloughTocher2DInterpolator', values, 'values');
    if (pts.length < 3) {
      throw new RangeError('CloughTocher2DInterpolator: requires at least 3 2-D points');
    }
    if (pts.length !== vals.length) {
      throw new RangeError('CloughTocher2DInterpolator: points and values length mismatch');
    }
    for (let i = 0; i < pts.length; i++) {
      if (pts[i].length !== 2) {
        throw new RangeError('CloughTocher2DInterpolator: points must be 2-D [x, y]');
      }
      assertFiniteArray('CloughTocher2DInterpolator', pts[i], `points[${i}]`);
    }
    assertFiniteArray('CloughTocher2DInterpolator', vals, 'values');

    this.points = pts;
    this.values = vals;
    this.fillValue =
      options.fillValue !== undefined
        ? options.fillValue
        : options.fill_value !== undefined
          ? options.fill_value
          : NaN;
    this.rescaleTransform = options.rescale ? computeRescale(pts) : null;
    const workPts = this.rescaleTransform
      ? pts.map((p) => applyRescale(p, this.rescaleTransform))
      : pts;

    this.simplices = triangulateND(workPts);
    const cached = buildCachedSimplices(workPts, this.simplices);
    const workGrads = estimateGradients2D(workPts, vals);
    this.gradients = this.rescaleTransform
      ? workGrads.map(([gx, gy]) => [
          gx / this.rescaleTransform!.scale[0],
          gy / this.rescaleTransform!.scale[1],
        ])
      : workGrads;
    this.patches = cached.map((s) => buildCloughTocherPatch(s, workPts, vals, workGrads));
  }

  /**
   * Evaluate the `C^1` Clough-Tocher interpolant at a single `[x, y]` point or array of points.
   *
   * @param xi - Single 2-D point `[x, y]` or array of points `[m, 2]`
   * @returns Scalar or array of interpolated values (`fillValue` outside convex hull)
   */
  public evaluate(xi: SplineVectorInput): number;
  public evaluate(xi: readonly (readonly number[])[]): number[];
  public evaluate(xi: SplineVectorInput | readonly (readonly number[])[]): number | number[] {
    const evalOne = (pt: readonly number[]): number => {
      if (pt.length !== 2) {
        throw new RangeError('CloughTocher2DInterpolator.evaluate: query points must be 2-D');
      }
      if (Number.isNaN(pt[0]) || Number.isNaN(pt[1])) return NaN;
      const q = applyRescale(pt, this.rescaleTransform);
      const tol = 1e-11;
      for (let i = 0; i < this.patches.length; i++) {
        const patch = this.patches[i];
        const s = patch.simplex;
        const padX = tol * Math.max(1, s.bboxMax[0] - s.bboxMin[0]);
        const padY = tol * Math.max(1, s.bboxMax[1] - s.bboxMin[1]);
        if (
          q[0] < s.bboxMin[0] - padX ||
          q[0] > s.bboxMax[0] + padX ||
          q[1] < s.bboxMin[1] - padY ||
          q[1] > s.bboxMax[1] + padY
        ) {
          continue;
        }
        const b = barycentricCoords(s, q);
        if (b[0] >= -tol && b[1] >= -tol && b[2] >= -tol) {
          return evalCloughTocherPatch(patch, b);
        }
      }
      return this.fillValue;
    };

    if (Array.isArray(xi) && xi.length > 0 && typeof xi[0] === 'number') {
      return evalOne(toNumericArray('CloughTocher2DInterpolator.evaluate', xi, 'xi'));
    }
    if (xi instanceof Float64Array) {
      return evalOne(Array.from(xi));
    }
    const pts = toNumericMatrix('CloughTocher2DInterpolator.evaluate', xi, 'xi');
    return pts.map(evalOne);
  }
}

/** 2-D triangle circumcenter helper for Sibson natural-neighbor interpolation. */
function circumcircle2D(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number
): { ox: number; oy: number; r2: number } | null {
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  if (Math.abs(d) < 1e-14) return null;
  const a2 = ax * ax + ay * ay;
  const b2 = bx * bx + by * by;
  const c2 = cx * cx + cy * cy;
  const ox = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
  const oy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
  const r2 = (ax - ox) * (ax - ox) + (ay - oy) * (ay - oy);
  return { ox, oy, r2 };
}

/**
 * Evaluate 2-D Sibson natural-neighbor interpolation at query point `q = [qx, qy]`
 * inside the Delaunay triangulation (`null` if `q` lies outside the convex hull).
 */
function evalSibsonNatural2D(
  points: readonly (readonly number[])[],
  values: readonly number[],
  simplices: readonly (readonly number[])[],
  cached: readonly CachedSimplex[],
  q: readonly number[]
): number | null {
  // Exact vertex hit check
  for (let i = 0; i < points.length; i++) {
    const dx = q[0] - points[i][0];
    const dy = q[1] - points[i][1];
    if (dx * dx + dy * dy <= 1e-26) return values[i];
  }
  const hit = locateSimplex(cached, q);
  if (!hit) return null;

  // Find Bowyer-Watson cavity: all triangles whose circumcircle contains q
  interface CavTri {
    verts: readonly number[];
    ox: number;
    oy: number;
  }
  const cavity: CavTri[] = [];
  for (const tri of simplices) {
    const p0 = points[tri[0]];
    const p1 = points[tri[1]];
    const p2 = points[tri[2]];
    const cc = circumcircle2D(p0[0], p0[1], p1[0], p1[1], p2[0], p2[1]);
    if (!cc) continue;
    const dist2 = (q[0] - cc.ox) * (q[0] - cc.ox) + (q[1] - cc.oy) * (q[1] - cc.oy);
    if (dist2 <= cc.r2 * (1 + 1e-11)) {
      cavity.push({ verts: tri, ox: cc.ox, oy: cc.oy });
    }
  }
  if (cavity.length === 0) {
    // Fallback to barycentric linear inside hit triangle
    return (
      hit.weights[0] * values[hit.simplex.vertices[0]] +
      hit.weights[1] * values[hit.simplex.vertices[1]] +
      hit.weights[2] * values[hit.simplex.vertices[2]]
    );
  }

  // Collect boundary edges (undirected edges appearing once in cavity) and per-vertex stolen Voronoi vertices
  const edgeMap = new Map<string, { u: number; v: number; count: number }>();
  const stolenVerts = new Map<number, [number, number][]>();

  const addVert = (idx: number, pt: [number, number]): void => {
    let arr = stolenVerts.get(idx);
    if (!arr) {
      arr = [];
      stolenVerts.set(idx, arr);
    }
    arr.push(pt);
  };

  for (const ct of cavity) {
    const [a, b, c] = ct.verts;
    addVert(a, [ct.ox, ct.oy]);
    addVert(b, [ct.ox, ct.oy]);
    addVert(c, [ct.ox, ct.oy]);
    const edges: [number, number][] = [
      [a, b],
      [b, c],
      [c, a],
    ];
    for (const [u, v] of edges) {
      const key = u < v ? `${u},${v}` : `${v},${u}`;
      const e = edgeMap.get(key);
      if (e) e.count++;
      else edgeMap.set(key, { u, v, count: 1 });
    }
  }

  // Add circumcenters of new triangles (q, u, v) for each cavity boundary edge
  for (const e of edgeMap.values()) {
    if (e.count !== 1) continue;
    const pu = points[e.u];
    const pv = points[e.v];
    const cc = circumcircle2D(q[0], q[1], pu[0], pu[1], pv[0], pv[1]);
    if (!cc) continue;
    addVert(e.u, [cc.ox, cc.oy]);
    addVert(e.v, [cc.ox, cc.oy]);
  }

  // Compute area of each neighbor's stolen Voronoi cell (convex polygon ordered by angle around its centroid)
  let totalArea = 0;
  let weightedSum = 0;
  for (const [vIdx, poly] of stolenVerts.entries()) {
    if (poly.length < 3) continue;
    let cx = 0;
    let cy = 0;
    for (const [px, py] of poly) {
      cx += px;
      cy += py;
    }
    cx /= poly.length;
    cy /= poly.length;
    poly.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
    let area2 = 0;
    for (let i = 0; i < poly.length; i++) {
      const [x0, y0] = poly[i];
      const [x1, y1] = poly[(i + 1) % poly.length];
      area2 += x0 * y1 - x1 * y0;
    }
    const area = 0.5 * Math.abs(area2);
    if (area > 0) {
      totalArea += area;
      weightedSum += area * values[vIdx];
    }
  }

  if (!(totalArea > 0)) {
    return (
      hit.weights[0] * values[hit.simplex.vertices[0]] +
      hit.weights[1] * values[hit.simplex.vertices[1]] +
      hit.weights[2] * values[hit.simplex.vertices[2]]
    );
  }
  return weightedSum / totalArea;
}

/** Find index of nearest point in `points` to query `q`. */
function nearestPointIndex(points: readonly (readonly number[])[], q: readonly number[]): number {
  let bestIdx = 0;
  let bestDist2 = Infinity;
  const d = q.length;
  for (let i = 0; i < points.length; i++) {
    let dist2 = 0;
    const p = points[i];
    for (let j = 0; j < d; j++) {
      const diff = q[j] - p[j];
      dist2 += diff * diff;
    }
    if (dist2 < bestDist2) {
      bestDist2 = dist2;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/**
 * Reusable scattered-data interpolator (MATLAB `scatteredInterpolant` parity).
 *
 * Supports `'linear'` (Delaunay barycentric), `'nearest'`, and `'natural'` (2-D Sibson
 * natural-neighbor) interpolation, with configurable `extrapolationMethod` (`'linear'`,
 * `'nearest'`, or `'none'`).
 *
 * @example
 * const F = new scatteredInterpolant([[0, 0], [1, 0], [0, 1], [1, 1]], [0, 1, 1, 2], 'natural');
 * F.evaluate([[0.5, 0.5]]); // [1]
 */
export class scatteredInterpolant {
  /** Scattered data point locations `[n, d]`. */
  public readonly points: number[][];
  /** Data values `[n]`. */
  public readonly values: number[];
  /** Interpolation method inside the convex hull. */
  public method: ScatteredMethod;
  /** Extrapolation method outside the convex hull. */
  public extrapolationMethod: ScatteredExtrapolationMethod;

  private readonly simplices: number[][];
  private readonly cached: CachedSimplex[];

  /**
   * Construct a MATLAB-compatible `scatteredInterpolant`.
   *
   * @param points - Scattered point locations `[n, d]`
   * @param values - Function values of length `n`
   * @param method - `'linear'` (default), `'nearest'`, or `'natural'`
   * @param extrapolationMethod - `'linear'` (default for linear/natural), `'nearest'` (default for nearest), or `'none'`
   */
  public constructor(
    points: readonly (readonly number[])[],
    values: SplineVectorInput,
    method: ScatteredMethod = 'linear',
    extrapolationMethod?: ScatteredExtrapolationMethod
  ) {
    const pts = toNumericMatrix('scatteredInterpolant', points, 'points');
    const vals = toNumericArray('scatteredInterpolant', values, 'values');
    if (pts.length === 0 || pts.length !== vals.length) {
      throw new RangeError(
        'scatteredInterpolant: points and values must be non-empty with equal length'
      );
    }
    const d = pts[0].length;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i].length !== d) {
        throw new RangeError('scatteredInterpolant: all points must have the same dimension');
      }
      assertFiniteArray('scatteredInterpolant', pts[i], `points[${i}]`);
    }
    assertFiniteArray('scatteredInterpolant', vals, 'values');
    if (method !== 'linear' && method !== 'nearest' && method !== 'natural') {
      throw new RangeError(`scatteredInterpolant: unsupported method '${String(method)}'`);
    }
    const extrap: ScatteredExtrapolationMethod =
      extrapolationMethod ?? (method === 'nearest' ? 'nearest' : 'linear');
    if (extrap !== 'linear' && extrap !== 'nearest' && extrap !== 'none') {
      throw new RangeError(
        `scatteredInterpolant: unsupported extrapolationMethod '${String(extrap)}'`
      );
    }

    this.points = pts;
    this.values = vals;
    this.method = method;
    this.extrapolationMethod = extrap;

    if (pts.length >= d + 1) {
      this.simplices = triangulateND(pts);
      this.cached = buildCachedSimplices(pts, this.simplices);
    } else {
      this.simplices = [];
      this.cached = [];
    }
  }

  /**
   * Evaluate the scattered interpolant at a single point or array of points.
   *
   * @param query - Single point `[x_0, ..., x_{d-1}]` or list of points `[m, d]`
   * @returns Scalar or array of interpolated values
   */
  public evaluate(query: SplineVectorInput): number;
  public evaluate(query: readonly (readonly number[])[]): number[];
  public evaluate(query: SplineVectorInput | readonly (readonly number[])[]): number | number[] {
    const d = this.points[0].length;
    const evalOne = (q: readonly number[]): number => {
      if (q.length !== d) {
        throw new RangeError(
          `scatteredInterpolant.evaluate: expected ${d} coordinates, got ${q.length}`
        );
      }
      for (let j = 0; j < d; j++) {
        if (Number.isNaN(q[j])) return NaN;
      }

      const hit = this.cached.length > 0 ? locateSimplex(this.cached, q) : null;
      if (hit !== null) {
        if (this.method === 'nearest') {
          return this.values[nearestPointIndex(this.points, q)];
        }
        if (this.method === 'natural' && d === 2) {
          const val = evalSibsonNatural2D(this.points, this.values, this.simplices, this.cached, q);
          if (val !== null) return val;
        }
        let acc = 0;
        for (let k = 0; k <= d; k++) {
          acc += hit.weights[k] * this.values[hit.simplex.vertices[k]];
        }
        return acc;
      }

      // Outside convex hull -> extrapolationMethod
      if (this.extrapolationMethod === 'none') return NaN;
      if (this.extrapolationMethod === 'nearest' || this.cached.length === 0) {
        return this.values[nearestPointIndex(this.points, q)];
      }
      const near = locateNearestSimplex(this.cached, q);
      let acc = 0;
      for (let k = 0; k <= d; k++) {
        acc += near.weights[k] * this.values[near.simplex.vertices[k]];
      }
      return acc;
    };

    if (Array.isArray(query) && query.length > 0 && typeof query[0] === 'number') {
      return evalOne(toNumericArray('scatteredInterpolant.evaluate', query, 'query'));
    }
    if (query instanceof Float64Array) {
      return evalOne(Array.from(query));
    }
    const pts = toNumericMatrix('scatteredInterpolant.evaluate', query, 'query');
    return pts.map(evalOne);
  }
}

/**
 * N-D scattered data interpolation (`griddatan`), matching MATLAB `griddatan(X, v, Xq, method)`.
 *
 * Supports `'linear'` (Delaunay simplicial barycentric interpolation, `NaN` outside convex hull)
 * and `'nearest'` (Euclidean nearest neighbor).
 *
 * @param x - Scattered N-D data locations `[n, d]`
 * @param v - Sample values of length `n`
 * @param xq - Query point(s) `[m, d]` (or single point `[d]`)
 * @param method - `'linear'` (default) or `'nearest'`
 * @returns Interpolated values at `xq`
 *
 * @example
 * griddatan([[0,0,0],[1,0,0],[0,1,0],[0,0,1]], [0,1,2,3], [[0.25,0.25,0.25]]); // [1.5]
 */
export function griddatan(
  x: readonly (readonly number[])[],
  v: SplineVectorInput,
  xq: readonly (readonly number[])[],
  method?: GriddatanMethod
): number[];
export function griddatan(
  x: readonly (readonly number[])[],
  v: SplineVectorInput,
  xq: SplineVectorInput,
  method?: GriddatanMethod
): number;
export function griddatan(
  x: readonly (readonly number[])[],
  v: SplineVectorInput,
  xq: readonly (readonly number[])[] | SplineVectorInput,
  method: GriddatanMethod = 'linear'
): number | number[] {
  if (method !== 'linear' && method !== 'nearest') {
    throw new RangeError(`griddatan: unsupported method '${String(method)}'`);
  }
  const pts = toNumericMatrix('griddatan', x, 'X');
  const vals = toNumericArray('griddatan', v, 'v');
  if (pts.length === 0 || pts.length !== vals.length) {
    throw new RangeError('griddatan: X and v must be non-empty with equal length');
  }
  const d = pts[0].length;
  for (let i = 0; i < pts.length; i++) {
    if (pts[i].length !== d) {
      throw new RangeError('griddatan: all points in X must have the same dimension');
    }
    assertFiniteArray('griddatan', pts[i], `X[${i}]`);
  }
  assertFiniteArray('griddatan', vals, 'v');

  const isSingle =
    (Array.isArray(xq) && xq.length > 0 && typeof xq[0] === 'number') || xq instanceof Float64Array;
  const queries: number[][] = isSingle
    ? [toNumericArray('griddatan', xq, 'Xq')]
    : toNumericMatrix('griddatan', xq, 'Xq');

  if (method === 'nearest') {
    const out = queries.map((q) => {
      if (q.length !== d) throw new RangeError(`griddatan: expected ${d}-D query point`);
      for (let j = 0; j < d; j++) if (Number.isNaN(q[j])) return NaN;
      return vals[nearestPointIndex(pts, q)];
    });
    return isSingle ? out[0] : out;
  }

  const lin = new LinearNDInterpolator(pts, vals, { fillValue: NaN });
  const out = lin.evaluate(queries);
  return isSingle ? out[0] : out;
}

/**
 * Multi-method 2-D scattered grid interpolation engine backing upgraded `griddata`.
 *
 * Returns `result[yi.length][xi.length]` matching MathTS's `griddata` grid layout.
 *
 * @param points - Scattered 2-D points `[n, 2]`
 * @param values - Function values of length `n`
 * @param xi - Grid x-coordinates
 * @param yi - Grid y-coordinates
 * @param method - `'linear'`, `'nearest'`, `'cubic'`, `'natural'`, or `'v4'`
 * @returns 2-D array `[yi.length][xi.length]`
 */
export function griddata2DMethod(
  points: readonly (readonly number[])[],
  values: readonly number[],
  xi: readonly number[],
  yi: readonly number[],
  method: Exclude<Griddata2DMethod, 'idw'>
): number[][] {
  const queries: [number, number][] = [];
  for (let j = 0; j < yi.length; j++) {
    for (let i = 0; i < xi.length; i++) {
      queries.push([xi[i], yi[j]]);
    }
  }

  let flatVals: number[];
  if (method === 'nearest') {
    flatVals = queries.map((q) =>
      Number.isNaN(q[0]) || Number.isNaN(q[1]) ? NaN : values[nearestPointIndex(points, q)]
    );
  } else if (method === 'linear') {
    const interp = new LinearNDInterpolator(points, values, { fillValue: NaN });
    flatVals = interp.evaluate(queries);
  } else if (method === 'cubic') {
    const interp = new CloughTocher2DInterpolator(points, values, { fillValue: NaN });
    flatVals = interp.evaluate(queries);
  } else if (method === 'natural') {
    const interp = new scatteredInterpolant(points, values, 'natural', 'none');
    flatVals = interp.evaluate(queries);
  } else {
    flatVals = biharmonicV4Interpolate(points, values, queries);
  }

  const out: number[][] = [];
  let pos = 0;
  for (let j = 0; j < yi.length; j++) {
    const row = new Array<number>(xi.length);
    for (let i = 0; i < xi.length; i++) {
      row[i] = flatVals[pos++];
    }
    out.push(row);
  }
  return out;
}

/** Validate finite scalar helper re-exported internally if needed. */
export { assertFiniteScalar };
