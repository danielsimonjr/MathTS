/**
 * Classical triangles, circumcircles, circumspheres, inspheres, collinearity/coplanarity
 * predicates, crossing counts/polygons, polygon kernels, polygon canonicalization, and
 * 12-convention Euler angle extraction for #1656 (Mathematica parity).
 *
 * @packageDocumentation
 */

import { circumcircle } from '../polygons-predicates/circumcircle.js';
import {
  orient2D,
  orient3D,
  pointInTriangle,
  polygonIsConvex,
} from '../polygons-predicates/predicates.js';
import { quaternionToRotationMatrix } from '../transforms/quaternion.js';
import {
  type BallRegion,
  type CircleRegion,
  type PlanarPolygonRegionObject,
  type GeometricRegionSpec,
  type SphereRegion,
  type TriangleRegion,
  assertRegionFiniteScalar,
  cross3,
  isPolygonRegion,
  isRegion,
  orthonormalBasis,
  regionPolygonSignedArea,
  solveRegionLinearSystem,
  toPoint,
  toPoints,
  regionUnitBallVolume,
  unitSphereArea,
  vecDist,
  vecDot,
  vecNorm,
} from './region-types.js';

/** Euler axis specification: 3-tuple of 1-based axes `[a, b, c]` or 3-letter string (`'ZXZ'`, `'ZYX'`, ...). */
export type EulerOrderSpec =
  | readonly [1 | 2 | 3, 1 | 2 | 3, 1 | 2 | 3]
  | 'ZXZ'
  | 'ZYZ'
  | 'XYX'
  | 'XZX'
  | 'YXY'
  | 'YZY'
  | 'XYZ'
  | 'XZY'
  | 'YXZ'
  | 'YZX'
  | 'ZXY'
  | 'ZYX';

/** Options for {@link crossingCount}. */
export interface CrossingCountOptions {
  /** `'crossing'` (default ray crossing count) or `'winding'` (signed winding number). */
  mode?: 'crossing' | 'winding';
}

// =============================================================================
// Triangle Constructors (AASTriangle, ASATriangle)
// =============================================================================

function buildTriangleRegion(
  alpha: number,
  beta: number,
  gamma: number,
  a: number,
  b: number,
  c: number
): TriangleRegion {
  const A: [number, number] = [0, 0];
  const B: [number, number] = [c, 0];
  const C: [number, number] = [b * Math.cos(alpha), b * Math.sin(alpha)];
  const area = 0.5 * c * C[1];
  const perimeter = a + b + c;
  const xMin = Math.min(A[0], B[0], C[0]);
  const xMax = Math.max(A[0], B[0], C[0]);
  const yMin = Math.min(A[1], B[1], C[1]);
  const yMax = Math.max(A[1], B[1], C[1]);

  return {
    _type: 'Region',
    kind: 'triangle',
    embeddingDimension: 2,
    regionDimension: 2,
    bounded: true,
    convex: true,
    constant: true,
    vertices: [A, B, C],
    sides: [a, b, c],
    angles: [alpha, beta, gamma],
    perimeter,
    contains(pt: readonly number[]): boolean {
      if (pt.length !== 2 || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) return false;
      return pointInTriangle(pt, A, B, C);
    },
    bounds(): [number, number][] {
      return [
        [xMin, xMax],
        [yMin, yMax],
      ];
    },
    measure(): number {
      return area;
    },
  };
}

/**
 * Construct a triangle specified by angles `alpha`, `beta` (in radians) and
 * non-included side `a` opposite `alpha`, matching Mathematica
 * `AASTriangle[alpha, beta, a]`.
 *
 * Places vertex `A = [0, 0]`, `B = [c, 0]`, `C = [b * cos(alpha), b * sin(alpha)]`.
 *
 * @param alpha - Angle at vertex `A` in radians (`0 < alpha < pi`)
 * @param beta - Angle at vertex `B` in radians (`0 < beta`, `alpha + beta < pi`)
 * @param a - Side length opposite `alpha` (`> 0`)
 * @returns Resulting {@link TriangleRegion}
 */
export function aasTriangle(alpha: number, beta: number, a: number): TriangleRegion {
  assertRegionFiniteScalar('aasTriangle', 'alpha', alpha);
  assertRegionFiniteScalar('aasTriangle', 'beta', beta);
  assertRegionFiniteScalar('aasTriangle', 'a', a);
  if (!(alpha > 0) || !(beta > 0) || !(alpha + beta < Math.PI)) {
    throw new RangeError('aasTriangle: angles must satisfy alpha > 0, beta > 0, alpha + beta < pi');
  }
  if (!(a > 0)) throw new RangeError(`aasTriangle: side length a must be > 0, got ${a}`);
  const gamma = Math.PI - alpha - beta;
  const sinA = Math.sin(alpha);
  const b = (a * Math.sin(beta)) / sinA;
  const c = (a * Math.sin(gamma)) / sinA;
  return buildTriangleRegion(alpha, beta, gamma, a, b, c);
}

/**
 * Construct a triangle specified by angles `alpha`, `beta` (in radians) and
 * included side `c` between them, matching Mathematica `ASATriangle[alpha, c, beta]`.
 *
 * @param alpha - Angle at vertex `A` in radians (`0 < alpha < pi`)
 * @param c - Included side length between `A` and `B` (`> 0`)
 * @param beta - Angle at vertex `B` in radians (`0 < beta`, `alpha + beta < pi`)
 * @returns Resulting {@link TriangleRegion}
 */
export function asaTriangle(alpha: number, c: number, beta: number): TriangleRegion {
  assertRegionFiniteScalar('asaTriangle', 'alpha', alpha);
  assertRegionFiniteScalar('asaTriangle', 'c', c);
  assertRegionFiniteScalar('asaTriangle', 'beta', beta);
  if (!(alpha > 0) || !(beta > 0) || !(alpha + beta < Math.PI)) {
    throw new RangeError('asaTriangle: angles must satisfy alpha > 0, beta > 0, alpha + beta < pi');
  }
  if (!(c > 0)) throw new RangeError(`asaTriangle: side length c must be > 0, got ${c}`);
  const gamma = Math.PI - alpha - beta;
  const sinG = Math.sin(gamma);
  const a = (c * Math.sin(alpha)) / sinG;
  const b = (c * Math.sin(beta)) / sinG;
  return buildTriangleRegion(alpha, beta, gamma, a, b, c);
}

// =============================================================================
// CircleThrough, CircumscribedBall, Circumsphere, InscribedBall, Insphere
// =============================================================================

/** Build a circle region (`Circle[{cx, cy}, radius]`). */
export function makeCircleRegion(cx: number, cy: number, radius: number): CircleRegion {
  return {
    _type: 'Region',
    kind: 'circle',
    embeddingDimension: 2,
    regionDimension: 1,
    bounded: true,
    convex: radius === 0,
    constant: true,
    center: [cx, cy],
    radius,
    contains(pt: readonly number[]): boolean {
      if (pt.length !== 2 || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) return false;
      const d = Math.hypot(pt[0] - cx, pt[1] - cy);
      return Math.abs(d - radius) <= 1e-10 * Math.max(1, radius);
    },
    bounds(): [number, number][] {
      return [
        [cx - radius, cx + radius],
        [cy - radius, cy + radius],
      ];
    },
    measure(): number {
      return 2 * Math.PI * radius;
    },
  };
}

/** Build a closed `d`-dimensional ball region (`Ball[center, radius]`). */
export function makeBallRegion(center: readonly number[], radius: number): BallRegion {
  const c = center.slice();
  const d = c.length;
  return {
    _type: 'Region',
    kind: 'ball',
    embeddingDimension: d,
    regionDimension: d,
    bounded: true,
    convex: true,
    constant: true,
    center: c,
    radius,
    contains(pt: readonly number[]): boolean {
      if (pt.length !== d) return false;
      for (let i = 0; i < d; i++) {
        if (!Number.isFinite(pt[i])) return false;
      }
      return vecDist(pt, c) <= radius + 1e-11 * Math.max(1, radius);
    },
    bounds(): [number, number][] {
      return c.map((v) => [v - radius, v + radius]);
    },
    measure(): number {
      return regionUnitBallVolume(d) * Math.pow(radius, d);
    },
  };
}

/** Build a `(d - 1)`-dimensional sphere boundary region (`Sphere[center, radius]`). */
export function makeSphereRegion(center: readonly number[], radius: number): SphereRegion {
  const c = center.slice();
  const d = c.length;
  return {
    _type: 'Region',
    kind: 'sphere',
    embeddingDimension: d,
    regionDimension: Math.max(0, d - 1),
    bounded: true,
    convex: radius === 0,
    constant: true,
    center: c,
    radius,
    contains(pt: readonly number[]): boolean {
      if (pt.length !== d) return false;
      for (let i = 0; i < d; i++) {
        if (!Number.isFinite(pt[i])) return false;
      }
      return Math.abs(vecDist(pt, c) - radius) <= 1e-10 * Math.max(1, radius);
    },
    bounds(): [number, number][] {
      return c.map((v) => [v - radius, v + radius]);
    },
    measure(): number {
      return unitSphereArea(d) * Math.pow(radius, d - 1);
    },
  };
}

/**
 * Find the circle passing through 1, 2, or 3 planar points, matching Mathematica
 * `CircleThrough[{p1, ...}]` and `CircleThrough[{p1, ...}, centerHint]`.
 *
 * Reuses the internal {@link circumcircle} solver for 3-point circles and appends
 * the exact radius `hypot(p1 - center)`.
 *
 * @param points - Array of 1, 2, or 3 2-D points
 * @param centerHint - Optional center point `[cx, cy]` (for 1 or 2 points equidistant from `centerHint`)
 * @returns Resulting {@link CircleRegion} with `{ center, radius }`
 */
export function circleThrough(
  points: readonly (readonly number[])[],
  centerHint?: readonly number[]
): CircleRegion {
  const pts = toPoints('circleThrough', points, 2);
  if (pts.length === 0) {
    throw new RangeError('circleThrough: at least one 2-D point is required');
  }
  if (centerHint !== undefined) {
    const c = toPoint('circleThrough', centerHint, 2);
    const r = Math.hypot(pts[0][0] - c[0], pts[0][1] - c[1]);
    for (let i = 1; i < pts.length; i++) {
      const ri = Math.hypot(pts[i][0] - c[0], pts[i][1] - c[1]);
      if (Math.abs(ri - r) > 1e-9 * Math.max(1, r)) {
        throw new RangeError('circleThrough: points are not equidistant from centerHint');
      }
    }
    return makeCircleRegion(c[0], c[1], r);
  }

  if (pts.length === 1) {
    return makeCircleRegion(pts[0][0], pts[0][1], 0);
  }
  if (pts.length === 2) {
    const cx = 0.5 * (pts[0][0] + pts[1][0]);
    const cy = 0.5 * (pts[0][1] + pts[1][1]);
    const r = 0.5 * Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
    return makeCircleRegion(cx, cy, r);
  }
  if (pts.length === 3) {
    const cc = circumcircle(pts[0], pts[1], pts[2]);
    if (cc === null) {
      throw new RangeError('circleThrough: points are collinear; no unique finite circle exists');
    }
    const r = Math.hypot(pts[0][0] - cc.ux, pts[0][1] - cc.uy);
    return makeCircleRegion(cc.ux, cc.uy, r);
  }
  // More than 3 points: fit from first 3 non-collinear and verify cocircularity
  let cc: { ux: number; uy: number } | null = null;
  for (let i = 0; i < pts.length - 2 && cc === null; i++) {
    for (let j = i + 1; j < pts.length - 1 && cc === null; j++) {
      for (let k = j + 1; k < pts.length && cc === null; k++) {
        cc = circumcircle(pts[i], pts[j], pts[k]);
      }
    }
  }
  if (cc === null) {
    throw new RangeError('circleThrough: points are collinear; no unique finite circle exists');
  }
  const r = Math.hypot(pts[0][0] - cc.ux, pts[0][1] - cc.uy);
  for (let i = 1; i < pts.length; i++) {
    const ri = Math.hypot(pts[i][0] - cc.ux, pts[i][1] - cc.uy);
    if (Math.abs(ri - r) > 1e-8 * Math.max(1, r)) {
      throw new RangeError('circleThrough: points are not cocircular');
    }
  }
  return makeCircleRegion(cc.ux, cc.uy, r);
}

/** Exact circumsphere of `k <= d + 1` affinely independent points in `R^d` (smallest sphere through all `k` points). */
function simplexCircumsphere(
  pts: readonly (readonly number[])[]
): { center: number[]; radius: number } | null {
  const k = pts.length;
  if (k === 0) return null;
  const d = pts[0].length;
  if (k === 1) return { center: pts[0].slice(), radius: 0 };
  if (k === 2) {
    const c = pts[0].map((v, j) => 0.5 * (v + pts[1][j]));
    return { center: c, radius: vecDist(c, pts[0]) };
  }
  // Express c - p0 = sum_{i=1}^{k-1} t_i * u_i where u_i = p_i - p_0.
  // Condition 2 * u_j · (c - p0) = ||u_j||^2  =>  (2 * U U^T) t = [||u_j||^2].
  const m = k - 1;
  const U: number[][] = [];
  for (let i = 1; i < k; i++) {
    U.push(pts[i].map((v, j) => v - pts[0][j]));
  }
  const G: number[][] = Array.from({ length: m }, (_, r) =>
    Array.from({ length: m }, (_, c) => 2 * vecDot(U[r], U[c]))
  );
  const rhs = U.map((u) => vecDot(u, u));
  const t = solveRegionLinearSystem(G, rhs);
  if (t === null) return null;
  const center = pts[0].slice();
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < d; j++) {
      center[j] += t[i] * U[i][j];
    }
  }
  return { center, radius: vecDist(center, pts[0]) };
}

/** Exact minimum enclosing ball in `R^d` using deterministic Welzl recursion with explicit stack/boundary support. */
function minEnclosingBallND(points: readonly (readonly number[])[]): {
  center: number[];
  radius: number;
} {
  const d = points[0].length;
  // Deterministic permutation (stride coprime to n) to avoid adversarial sorted input blowups
  const n = points.length;
  const order = new Array<number>(n);
  for (let i = 0; i < n; i++) order[i] = i;
  // Fisher-Yates with fixed deterministic LCG seed
  let state = 0x9e3779b9;
  for (let i = n - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }

  function ballFromBoundary(R: readonly (readonly number[])[]): {
    center: number[];
    radius: number;
  } {
    if (R.length === 0) return { center: new Array<number>(d).fill(0), radius: -1 };
    const s = simplexCircumsphere(R);
    if (s !== null) return s;
    // Fallback when boundary points are nearly affinely dependent: max-diameter pair
    let bestC = R[0].slice();
    let bestR = 0;
    for (let i = 0; i < R.length; i++) {
      for (let j = i + 1; j < R.length; j++) {
        const dist = vecDist(R[i], R[j]);
        if (dist * 0.5 > bestR) {
          bestR = dist * 0.5;
          bestC = R[i].map((v, k) => 0.5 * (v + R[j][k]));
        }
      }
    }
    return { center: bestC, radius: bestR };
  }

  function welzl(idx: number, R: (readonly number[])[]): { center: number[]; radius: number } {
    if (idx === 0 || R.length === d + 1) {
      return ballFromBoundary(R);
    }
    const p = points[order[idx - 1]];
    const ball = welzl(idx - 1, R);
    if (
      ball.radius >= 0 &&
      vecDist(p, ball.center) <= ball.radius + 1e-11 * Math.max(1, ball.radius)
    ) {
      return ball;
    }
    R.push(p);
    const updated = welzl(idx - 1, R);
    R.pop();
    return updated;
  }

  return welzl(n, []);
}

function extractPointsFromRegionOrList(fn: string, input: unknown): number[][] {
  if (Array.isArray(input)) {
    const pts = toPoints(fn, input);
    if (pts.length === 0) throw new RangeError(`${fn}: point list must not be empty`);
    return pts;
  }
  if (isRegion(input)) {
    if ('vertices' in input && Array.isArray((input as { vertices: unknown }).vertices)) {
      const verts = (input as { vertices: readonly (readonly number[])[] }).vertices;
      if (verts.length > 0) return toPoints(fn, verts);
    }
    if (input.kind === 'cuboid') {
      const b = input.bounds();
      const d = b.length;
      const count = 1 << d;
      const corners: number[][] = [];
      for (let mask = 0; mask < count; mask++) {
        const pt = new Array<number>(d);
        for (let k = 0; k < d; k++) pt[k] = (mask & (1 << k)) !== 0 ? b[k][1] : b[k][0];
        corners.push(pt);
      }
      return corners;
    }
    throw new RangeError(
      `${fn}: cannot extract finite vertices from region of kind '${input.kind}'`
    );
  }
  throw new TypeError(`${fn}: expected a point list or bounded region`);
}

function computeCircumBallCore(
  fn: string,
  input: readonly (readonly number[])[] | GeometricRegionSpec
): { center: number[]; radius: number } {
  if (isRegion(input)) {
    if (input.kind === 'ball' || input.kind === 'sphere' || input.kind === 'circle') {
      const rObj = input as BallRegion | SphereRegion | CircleRegion;
      return { center: rObj.center.slice(), radius: rObj.radius };
    }
  }
  const pts = extractPointsFromRegionOrList(fn, input);
  const d = pts[0].length;
  // For an exact d-simplex (d + 1 affinely independent points, e.g. 2-D triangle or 3-D tetrahedron),
  // Wolfram CircumscribedBall / Circumsphere returns the exact sphere passing through all d + 1 vertices.
  if (pts.length === d + 1) {
    const exact = simplexCircumsphere(pts);
    if (exact !== null) return exact;
  }
  return minEnclosingBallND(pts);
}

/**
 * Closed ball circumscribing a simplex (`d + 1` affinely independent points in `R^d`)
 * or minimum bounding ball of a point set / region, matching Mathematica
 * `CircumscribedBall[pts]`.
 *
 * @param input - Point list `number[][]` or bounded {@link Region}
 * @returns Closed {@link BallRegion}
 */
export function circumscribedBall(
  input: readonly (readonly number[])[] | GeometricRegionSpec
): BallRegion {
  const { center, radius } = computeCircumBallCore('circumscribedBall', input);
  return makeBallRegion(center, radius);
}

/**
 * Boundary sphere circumscribing a simplex (`d + 1` points in `R^d`, e.g. 4-point
 * 3-D tetrahedron) or bounding a point set / region, matching Mathematica
 * `Circumsphere[pts]`.
 *
 * @param input - Point list `number[][]` or bounded {@link Region}
 * @returns Boundary {@link SphereRegion}
 */
export function circumsphere(
  input: readonly (readonly number[])[] | GeometricRegionSpec
): SphereRegion {
  const { center, radius } = computeCircumBallCore('circumsphere', input);
  return makeSphereRegion(center, radius);
}

/** Compute the Chebyshev center (largest inscribed ball) of half-spaces `A x <= b` with unit row normals `A`. */
function chebyshevCenter(
  normals: readonly (readonly number[])[],
  rhs: readonly number[]
): {
  center: number[];
  radius: number;
} {
  const m = normals.length;
  const d = normals[0].length;
  // Exact closed form for d-simplex (m === d + 1):
  // n_i · c + r = b_i  (for unit outward normals n_i, i = 0..d)
  if (m === d + 1) {
    const M: number[][] = normals.map((n) => [...n, 1]);
    const sol = solveRegionLinearSystem(M, rhs);
    if (sol !== null && sol[d] >= -1e-12) {
      return { center: sol.slice(0, d), radius: Math.max(0, sol[d]) };
    }
  }

  // General convex polytope: active-set / vertex enumeration over (d + 1)-subsets of half-spaces
  // For typical polygons/polyhedra (m <= 40), check all valid (d+1) combinations or subgradient ascent.
  let bestC = new Array<number>(d).fill(0);
  let bestR = -Infinity;

  if (m <= 36 && d <= 3) {
    // Enumerate (d+1)-tuples of constraints to find the exact LP optimum vertex
    const combo = new Array<number>(d + 1);
    const search = (start: number, depth: number): void => {
      if (depth === d + 1) {
        const M: number[][] = combo.map((idx) => [...normals[idx], 1]);
        const bVec = combo.map((idx) => rhs[idx]);
        const sol = solveRegionLinearSystem(M, bVec);
        if (sol === null) return;
        const r = sol[d];
        if (r <= bestR) return;
        const c = sol.slice(0, d);
        for (let i = 0; i < m; i++) {
          if (vecDot(normals[i], c) + r > rhs[i] + 1e-9) return;
        }
        bestR = r;
        bestC = c;
        return;
      }
      for (let i = start; i <= m - (d + 1 - depth); i++) {
        combo[depth] = i;
        search(i + 1, depth + 1);
      }
    };
    search(0, 0);
    if (bestR >= 0) return { center: bestC, radius: bestR };
  }

  // Smooth barrier / subgradient maximization of min_i (rhs_i - n_i · c)
  const c = new Array<number>(d).fill(0);
  let step = 1;
  for (let iter = 0; iter < 2000; iter++) {
    let minMargin = Infinity;
    let worst = 0;
    for (let i = 0; i < m; i++) {
      const margin = rhs[i] - vecDot(normals[i], c);
      if (margin < minMargin) {
        minMargin = margin;
        worst = i;
      }
    }
    if (minMargin > bestR) {
      bestR = minMargin;
      bestC = c.slice();
    }
    for (let k = 0; k < d; k++) c[k] -= step * normals[worst][k];
    step *= 0.995;
  }
  return { center: bestC, radius: Math.max(0, bestR) };
}

function computeInscribedBallCore(
  fn: string,
  input: readonly (readonly number[])[] | GeometricRegionSpec
): { center: number[]; radius: number } {
  if (isRegion(input)) {
    if (input.kind === 'ball' || input.kind === 'sphere' || input.kind === 'circle') {
      const rObj = input as BallRegion | SphereRegion | CircleRegion;
      return { center: rObj.center.slice(), radius: rObj.radius };
    }
    if (input.kind === 'cuboid') {
      const b = input.bounds();
      const center = b.map(([lo, hi]) => 0.5 * (lo + hi));
      let minHalf = Infinity;
      for (const [lo, hi] of b) minHalf = Math.min(minHalf, 0.5 * (hi - lo));
      return { center, radius: Math.max(0, minHalf) };
    }
    if (input.kind === 'triangle') {
      const tri = input as TriangleRegion;
      const [A, B, C] = tri.vertices;
      const [a, b, c] = tri.sides;
      const p = a + b + c;
      const cx = (a * A[0] + b * B[0] + c * C[0]) / p;
      const cy = (a * A[1] + b * B[1] + c * C[1]) / p;
      const r = (2 * tri.measure()) / p;
      return { center: [cx, cy], radius: r };
    }
    if (isPolygonRegion(input)) {
      return computeInscribedBallCore(fn, input.vertices);
    }
  }

  const pts = toPoints(fn, input);
  if (pts.length === 0) throw new RangeError(`${fn}: empty point set`);
  const d = pts[0].length;

  // 2-D triangle: exact formula
  if (d === 2 && pts.length === 3) {
    const [A, B, C] = pts;
    const a = vecDist(B, C);
    const b = vecDist(A, C);
    const c = vecDist(A, B);
    const p = a + b + c;
    const area = Math.abs(regionPolygonSignedArea(pts));
    if (p === 0 || area < 1e-14) {
      throw new RangeError(`${fn}: degenerate triangle`);
    }
    return {
      center: [(a * A[0] + b * B[0] + c * C[0]) / p, (a * A[1] + b * B[1] + c * C[1]) / p],
      radius: (2 * area) / p,
    };
  }

  // 3-D tetrahedron: exact face-area-weighted incenter & inradius r = 3V / sum(A_i)
  if (d === 3 && pts.length === 4) {
    const [A, B, C, D] = pts;
    const faceArea = (p: readonly number[], q: readonly number[], r: readonly number[]): number => {
      const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
      const v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
      return 0.5 * vecNorm(cross3(u, v));
    };
    const areaA = faceArea(B, C, D);
    const areaB = faceArea(A, C, D);
    const areaC = faceArea(A, B, D);
    const areaD = faceArea(A, B, C);
    const totalArea = areaA + areaB + areaC + areaD;
    const ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
    const ac = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const ad = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
    const vol = Math.abs(vecDot(ab, cross3(ac, ad))) / 6;
    if (vol < 1e-14 || totalArea === 0) {
      throw new RangeError(`${fn}: degenerate (coplanar) tetrahedron`);
    }
    const center = [
      (areaA * A[0] + areaB * B[0] + areaC * C[0] + areaD * D[0]) / totalArea,
      (areaA * A[1] + areaB * B[1] + areaC * C[1] + areaD * D[1]) / totalArea,
      (areaA * A[2] + areaB * B[2] + areaC * C[2] + areaD * D[2]) / totalArea,
    ];
    return { center, radius: (3 * vol) / totalArea };
  }

  // General 2-D convex polygon via Chebyshev center of edge half-planes
  if (d === 2 && pts.length >= 3) {
    const sArea = regionPolygonSignedArea(pts);
    const ring = sArea >= 0 ? pts : pts.slice().reverse();
    const normals: number[][] = [];
    const rhs: number[] = [];
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i];
      const q = ring[(i + 1) % ring.length];
      const ex = q[0] - p[0];
      const ey = q[1] - p[1];
      const len = Math.hypot(ex, ey);
      if (len < 1e-14) continue;
      // Outward normal for CCW polygon is (ey, -ex) / len
      const nx = ey / len;
      const ny = -ex / len;
      normals.push([nx, ny]);
      rhs.push(nx * p[0] + ny * p[1]);
    }
    return chebyshevCenter(normals, rhs);
  }

  throw new RangeError(`${fn}: unsupported dimension ${d} with ${pts.length} points`);
}

/**
 * Largest closed ball inscribed in a triangle, tetrahedron, cuboid, or convex polygon,
 * matching Mathematica `InscribedBall[reg]`.
 *
 * @param input - Simplex vertices, polygon vertices, or bounded convex {@link Region}
 * @returns Closed {@link BallRegion}
 */
export function inscribedBall(
  input: readonly (readonly number[])[] | GeometricRegionSpec
): BallRegion {
  const { center, radius } = computeInscribedBallCore('inscribedBall', input);
  return makeBallRegion(center, radius);
}

/**
 * Boundary sphere of the largest inscribed ball, matching Mathematica `Insphere[reg]`.
 *
 * @param input - Simplex vertices, polygon vertices, or bounded convex {@link Region}
 * @returns Boundary {@link SphereRegion}
 */
export function insphere(
  input: readonly (readonly number[])[] | GeometricRegionSpec
): SphereRegion {
  const { center, radius } = computeInscribedBallCore('insphere', input);
  return makeSphereRegion(center, radius);
}

// =============================================================================
// CollinearPoints & CoplanarPoints
// =============================================================================

/**
 * Test whether a list of points in `R^d` lie on a single line, matching
 * Mathematica `CollinearPoints[{p1, p2, ...}]`.
 *
 * Reuses {@link orient2D} in 2-D when `tol === 0`; uses scale-invariant orthogonal
 * residual norm against the longest direction vector for general `d >= 1`.
 *
 * @param points - List of `d`-D points
 * @param tol - Relative collinearity tolerance (default `1e-12`)
 * @returns `true` if all points are collinear within `tol`
 */
export function collinearPoints(
  points: readonly (readonly number[])[],
  tol: number = 1e-12
): boolean {
  assertRegionFiniteScalar('collinearPoints', 'tol', tol);
  if (tol < 0) throw new RangeError(`collinearPoints: tol must be >= 0, got ${tol}`);
  const pts = toPoints('collinearPoints', points);
  if (pts.length <= 2) return true;
  const d = pts[0].length;
  if (d === 1) return true;

  if (d === 2 && tol === 0) {
    const p0 = pts[0];
    let p1Idx = -1;
    for (let i = 1; i < pts.length; i++) {
      if (pts[i][0] !== p0[0] || pts[i][1] !== p0[1]) {
        p1Idx = i;
        break;
      }
    }
    if (p1Idx === -1) return true;
    for (let i = p1Idx + 1; i < pts.length; i++) {
      if (orient2D(p0, pts[p1Idx], pts[i]) !== 0) return false;
    }
    return true;
  }

  // Pick the point farthest from pts[0] to maximize numerical stability
  const p0 = pts[0];
  let bestDist = 0;
  let farIdx = 0;
  for (let i = 1; i < pts.length; i++) {
    const dist = vecDist(pts[i], p0);
    if (dist > bestDist) {
      bestDist = dist;
      farIdx = i;
    }
  }
  if (bestDist <= tol) return true;
  const dir = pts[farIdx].map((v, k) => (v - p0[k]) / bestDist);

  for (let i = 1; i < pts.length; i++) {
    if (i === farIdx) continue;
    const diff = pts[i].map((v, k) => v - p0[k]);
    const proj = vecDot(diff, dir);
    let perpSq = 0;
    for (let k = 0; k < d; k++) {
      const r = diff[k] - proj * dir[k];
      perpSq += r * r;
    }
    if (Math.sqrt(perpSq) > tol * Math.max(1, bestDist)) return false;
  }
  return true;
}

/**
 * Test whether a list of points in `R^d` lie in a common 2-D plane, matching
 * Mathematica `CoplanarPoints[{p1, p2, ...}]`.
 *
 * Reuses {@link orient3D} in 3-D when `tol === 0`; tests affine rank `<= 2` via
 * modified Gram-Schmidt orthonormalization for general `d >= 2`.
 *
 * @param points - List of `d`-D points
 * @param tol - Relative coplanarity tolerance (default `1e-12`)
 * @returns `true` if all points lie on a single plane within `tol`
 */
export function coplanarPoints(
  points: readonly (readonly number[])[],
  tol: number = 1e-12
): boolean {
  assertRegionFiniteScalar('coplanarPoints', 'tol', tol);
  if (tol < 0) throw new RangeError(`coplanarPoints: tol must be >= 0, got ${tol}`);
  const pts = toPoints('coplanarPoints', points);
  if (pts.length <= 3) return true;
  const d = pts[0].length;
  if (d <= 2) return true;

  if (d === 3 && tol === 0) {
    // Find 3 non-collinear points
    const p0 = pts[0];
    let p1 = -1;
    let p2 = -1;
    for (let i = 1; i < pts.length; i++) {
      if (vecDist(pts[i], p0) > 0) {
        p1 = i;
        break;
      }
    }
    if (p1 === -1) return true;
    const u = [pts[p1][0] - p0[0], pts[p1][1] - p0[1], pts[p1][2] - p0[2]];
    for (let i = p1 + 1; i < pts.length; i++) {
      const v = [pts[i][0] - p0[0], pts[i][1] - p0[1], pts[i][2] - p0[2]];
      if (vecNorm(cross3(u, v)) > 0) {
        p2 = i;
        break;
      }
    }
    if (p2 === -1) return true;
    for (let i = 1; i < pts.length; i++) {
      if (i === p1 || i === p2) continue;
      if (orient3D(p0, pts[p1], pts[p2], pts[i]) !== 0) return false;
    }
    return true;
  }

  const p0 = pts[0];
  const diffs = pts.slice(1).map((p) => p.map((v, k) => v - p0[k]));
  const basis = orthonormalBasis(diffs, tol);
  return basis.length <= 2;
}

// =============================================================================
// CrossingCount, CrossingPolygon, InnerPolygon, CanonicalizePolygon
// =============================================================================

function extractRing(
  fn: string,
  poly: readonly (readonly number[])[] | PlanarPolygonRegionObject
): number[][] {
  if (isPolygonRegion(poly)) return poly.vertices.map((p) => p.slice());
  return toPoints(fn, poly, 2);
}

/**
 * Count the number of times a horizontal ray from `point` to `+Infinity` crosses
 * the edges of a 2-D polygon, matching Mathematica `CrossingCount[poly, pt]`.
 *
 * Pass `{ mode: 'winding' }` for the signed winding number instead of the
 * unsigned crossing count.
 *
 * @param poly - 2-D polygon vertex ring or {@link PolygonRegion}
 * @param point - Query 2-D point `[x, y]`
 * @param opts - Optional `{ mode?: 'crossing' | 'winding' }`
 * @returns Crossing count (non-negative integer) or signed winding number
 */
export function crossingCount(
  poly: readonly (readonly number[])[] | PlanarPolygonRegionObject,
  point: readonly number[],
  opts?: CrossingCountOptions
): number {
  const ring = extractRing('crossingCount', poly);
  const pt = toPoint('crossingCount', point, 2);
  const mode = opts?.mode ?? 'crossing';
  if (mode !== 'crossing' && mode !== 'winding') {
    throw new RangeError(`crossingCount: mode must be 'crossing' or 'winding'`);
  }
  const n = ring.length;
  if (n < 2) return 0;
  const px = pt[0];
  const py = pt[1];
  let count = 0;
  let winding = 0;
  for (let i = 0; i < n; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % n];
    const ay = a[1];
    const by = b[1];
    // Standard half-open vertical span rule so vertices are counted consistently once
    if (ay <= py && by > py) {
      const xCross = a[0] + ((py - ay) * (b[0] - a[0])) / (by - ay);
      if (xCross > px) {
        count++;
        winding++;
      }
    } else if (by <= py && ay > py) {
      const xCross = a[0] + ((py - ay) * (b[0] - a[0])) / (by - ay);
      if (xCross > px) {
        count++;
        winding--;
      }
    }
  }
  return mode === 'winding' ? winding : count;
}

/** Build a {@link PolygonRegion} from outer ring and optional holes. */
export function makePolygonRegion(
  vertices: readonly (readonly number[])[],
  holes: readonly (readonly (readonly number[])[])[] = [],
  fillRule: 'nonzero' | 'evenodd' = 'nonzero'
): PlanarPolygonRegionObject {
  const ring = vertices.map((p) => [p[0], p[1]]);
  const holeRings = holes.map((h) => h.map((p) => [p[0], p[1]]));
  let xMin = Infinity;
  let xMax = -Infinity;
  let yMin = Infinity;
  let yMax = -Infinity;
  for (const p of ring) {
    if (p[0] < xMin) xMin = p[0];
    if (p[0] > xMax) xMax = p[0];
    if (p[1] < yMin) yMin = p[1];
    if (p[1] > yMax) yMax = p[1];
  }
  const isEmpty = ring.length < 3;
  const convex = !isEmpty && holeRings.length === 0 && polygonIsConvex(ring);

  const containsPt = (pt: readonly number[]): boolean => {
    if (isEmpty || pt.length !== 2 || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) {
      return false;
    }
    // Check boundary segments first
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) continue;
      const t = ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / lenSq;
      if (t >= -1e-12 && t <= 1 + 1e-12) {
        const px = a[0] + Math.max(0, Math.min(1, t)) * dx;
        const py = a[1] + Math.max(0, Math.min(1, t)) * dy;
        if (Math.hypot(pt[0] - px, pt[1] - py) <= 1e-11) return true;
      }
    }
    const insideOuter =
      fillRule === 'evenodd'
        ? crossingCount(ring, pt, { mode: 'crossing' }) % 2 === 1
        : crossingCount(ring, pt, { mode: 'winding' }) !== 0;
    if (!insideOuter) return false;
    for (const h of holeRings) {
      if (crossingCount(h, pt, { mode: 'crossing' }) % 2 === 1) return false;
    }
    return true;
  };

  // Area: exact Shoelace for simple polygons; exact scanline trapezoidal integration for self-intersecting even-odd polygons
  const computeArea = (): number => {
    if (isEmpty) return 0;
    if (fillRule === 'nonzero') {
      let a = Math.abs(regionPolygonSignedArea(ring));
      for (const h of holeRings) a -= Math.abs(regionPolygonSignedArea(h));
      return Math.max(0, a);
    }
    // Exact sweep-line area of an even-odd polygon: collect all edge y-coordinates + pairwise intersection y's
    const ys = new Set<number>();
    const n = ring.length;
    for (let i = 0; i < n; i++) ys.add(ring[i][1]);
    for (let i = 0; i < n; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % n];
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        const c = ring[j];
        const d = ring[(j + 1) % n];
        const denom = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
        if (Math.abs(denom) < 1e-14) continue;
        const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / denom;
        const u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / denom;
        if (t > 0 && t < 1 && u > 0 && u < 1) {
          ys.add(a[1] + t * (b[1] - a[1]));
        }
      }
    }
    const sortedY = Array.from(ys).sort((u, v) => u - v);
    let area = 0;
    for (let k = 0; k < sortedY.length - 1; k++) {
      const y0 = sortedY[k];
      const y1 = sortedY[k + 1];
      const dy = y1 - y0;
      if (dy <= 1e-14) continue;
      const ym = 0.5 * (y0 + y1);
      const xs: number[] = [];
      for (let i = 0; i < n; i++) {
        const a = ring[i];
        const b = ring[(i + 1) % n];
        if ((a[1] <= ym && b[1] > ym) || (b[1] <= ym && a[1] > ym)) {
          xs.push(a[0] + ((ym - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
        }
      }
      xs.sort((u, v) => u - v);
      for (let m = 0; m + 1 < xs.length; m += 2) {
        area += (xs[m + 1] - xs[m]) * dy;
      }
    }
    return area;
  };

  return {
    _type: 'Region',
    kind: 'polygon',
    embeddingDimension: 2,
    regionDimension: isEmpty ? -Infinity : 2,
    bounded: true,
    convex,
    constant: true,
    vertices: ring,
    holes: holeRings,
    fillRule,
    contains: containsPt,
    bounds(): [number, number][] {
      return isEmpty
        ? []
        : [
            [xMin, xMax],
            [yMin, yMax],
          ];
    },
    measure: computeArea,
  };
}

/**
 * Construct a 2-D polygon region evaluated with the even-odd (crossing) fill rule,
 * matching Mathematica `CrossingPolygon[poly]`.
 *
 * Correctly computes membership and exact area even for self-intersecting polygons
 * such as a pentagram (5-pointed star) or figure-eight.
 *
 * @param poly - 2-D vertex list or {@link PolygonRegion}
 * @returns Resulting {@link PolygonRegion} with `fillRule: 'evenodd'`
 */
export function crossingPolygon(
  poly: readonly (readonly number[])[] | PlanarPolygonRegionObject
): PlanarPolygonRegionObject {
  const ring = extractRing('crossingPolygon', poly);
  return makePolygonRegion(ring, [], 'evenodd');
}

/** Clip a convex 2-D polygon by a directed half-plane `(b - a) × (p - a) >= 0`. */
function clipConvexByHalfPlane(
  subject: readonly (readonly number[])[],
  a: readonly number[],
  b: readonly number[]
): number[][] {
  const n = subject.length;
  if (n === 0) return [];
  const ex = b[0] - a[0];
  const ey = b[1] - a[1];
  const side = (p: readonly number[]): number => ex * (p[1] - a[1]) - ey * (p[0] - a[0]);

  const out: number[][] = [];
  for (let i = 0; i < n; i++) {
    const cur = subject[i];
    const nxt = subject[(i + 1) % n];
    const sc = side(cur);
    const sn = side(nxt);
    const curIn = sc >= -1e-12;
    const nxtIn = sn >= -1e-12;
    if (curIn) out.push([cur[0], cur[1]]);
    if (curIn !== nxtIn) {
      const denom = sc - sn;
      if (Math.abs(denom) > 1e-15) {
        const t = sc / denom;
        out.push([cur[0] + t * (nxt[0] - cur[0]), cur[1] + t * (nxt[1] - cur[1])]);
      }
    }
  }
  return out;
}

/**
 * Compute the kernel (inner visibility polygon) of a simple 2-D polygon, matching
 * Mathematica `InnerPolygon[poly]`.
 *
 * The kernel is the convex set of all points inside `poly` from which every point
 * of the boundary is visible (intersection of all inward edge half-planes).
 * Returns an empty {@link PolygonRegion} when the polygon is not star-shaped.
 *
 * @param poly - 2-D vertex list or {@link PolygonRegion}
 * @returns Convex kernel {@link PolygonRegion}
 */
export function innerPolygon(
  poly: readonly (readonly number[])[] | PlanarPolygonRegionObject
): PlanarPolygonRegionObject {
  const raw = extractRing('innerPolygon', poly);
  if (raw.length < 3) return makePolygonRegion([]);
  const sArea = regionPolygonSignedArea(raw);
  const ring = sArea >= 0 ? raw : raw.slice().reverse();

  // Start with bounding box enlarged slightly
  let xMin = Infinity;
  let xMax = -Infinity;
  let yMin = Infinity;
  let yMax = -Infinity;
  for (const p of ring) {
    if (p[0] < xMin) xMin = p[0];
    if (p[0] > xMax) xMax = p[0];
    if (p[1] < yMin) yMin = p[1];
    if (p[1] > yMax) yMax = p[1];
  }
  const pad = Math.max(1, xMax - xMin, yMax - yMin);
  let kernel: number[][] = [
    [xMin - pad, yMin - pad],
    [xMax + pad, yMin - pad],
    [xMax + pad, yMax + pad],
    [xMin - pad, yMax + pad],
  ];

  for (let i = 0; i < ring.length && kernel.length >= 3; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-14) continue;
    kernel = clipConvexByHalfPlane(kernel, a, b);
  }
  if (kernel.length < 3 || Math.abs(regionPolygonSignedArea(kernel)) < 1e-14) {
    return makePolygonRegion([]);
  }
  return canonicalizePolygon(kernel);
}

/**
 * Put a 2-D polygon into canonical form matching Mathematica `CanonicalizePolygon[poly]`.
 *
 * Removes consecutive duplicate vertices and redundant collinear vertices, orients
 * the outer boundary counter-clockwise (positive signed area) and any holes clockwise,
 * and rotates each ring to begin at its lexicographically smallest vertex.
 *
 * @param poly - 2-D vertex list or {@link PolygonRegion}
 * @param tol - Geometric deduplication/collinearity tolerance (default `1e-12`)
 * @returns Canonical {@link PolygonRegion}
 */
export function canonicalizePolygon(
  poly: readonly (readonly number[])[] | PlanarPolygonRegionObject,
  tol: number = 1e-12
): PlanarPolygonRegionObject {
  assertRegionFiniteScalar('canonicalizePolygon', 'tol', tol);
  if (tol < 0) throw new RangeError(`canonicalizePolygon: tol must be >= 0, got ${tol}`);

  const cleanRing = (pts: readonly (readonly number[])[], wantCCW: boolean): number[][] => {
    // 1. Deduplicate consecutive vertices
    const dedup: number[][] = [];
    for (const p of pts) {
      if (dedup.length === 0 || vecDist(p, dedup[dedup.length - 1]) > tol) {
        dedup.push([p[0], p[1]]);
      }
    }
    if (dedup.length > 1 && vecDist(dedup[0], dedup[dedup.length - 1]) <= tol) {
      dedup.pop();
    }
    if (dedup.length < 3) return [];

    // 2. Remove redundant collinear vertices
    let cur = dedup;
    let changed = true;
    while (changed && cur.length >= 3) {
      changed = false;
      const next: number[][] = [];
      const m = cur.length;
      for (let i = 0; i < m; i++) {
        const prev = cur[(i + m - 1) % m];
        const p = cur[i];
        const nxt = cur[(i + 1) % m];
        const ux = p[0] - prev[0];
        const uy = p[1] - prev[1];
        const vx = nxt[0] - p[0];
        const vy = nxt[1] - p[1];
        const cross = Math.abs(ux * vy - uy * vx);
        const scale = Math.max(1, Math.hypot(ux, uy) * Math.hypot(vx, vy));
        // Collinear continuing in the same direction
        if (cross <= tol * scale && ux * vx + uy * vy >= 0) {
          changed = true;
        } else {
          next.push(p);
        }
      }
      cur = next;
    }
    if (cur.length < 3) return [];

    // 3. Enforce orientation
    const area = regionPolygonSignedArea(cur);
    if ((wantCCW && area < 0) || (!wantCCW && area > 0)) {
      cur.reverse();
    }

    // 4. Rotate so lexicographically smallest vertex is first
    let best = 0;
    for (let i = 1; i < cur.length; i++) {
      if (
        cur[i][0] < cur[best][0] - tol ||
        (Math.abs(cur[i][0] - cur[best][0]) <= tol && cur[i][1] < cur[best][1])
      ) {
        best = i;
      }
    }
    return [...cur.slice(best), ...cur.slice(0, best)];
  };

  if (isPolygonRegion(poly)) {
    const outer = cleanRing(poly.vertices, true);
    const holes = poly.holes.map((h) => cleanRing(h, false)).filter((h) => h.length >= 3);
    return makePolygonRegion(outer, holes, poly.fillRule);
  }
  const raw = toPoints('canonicalizePolygon', poly, 2);
  return makePolygonRegion(cleanRing(raw, true), [], 'nonzero');
}

// =============================================================================
// EulerAngles (All 12 Intrinsic Sequences, Mathematica Default {3, 1, 3} ZXZ)
// =============================================================================

function parseEulerOrder(order: EulerOrderSpec): [1 | 2 | 3, 1 | 2 | 3, 1 | 2 | 3] {
  if (typeof order === 'string') {
    const map: Record<string, 1 | 2 | 3> = { X: 1, Y: 2, Z: 3 };
    if (order.length !== 3) {
      throw new RangeError(`eulerAngles: invalid Euler order string '${order}'`);
    }
    const a = map[order[0].toUpperCase()];
    const b = map[order[1].toUpperCase()];
    const c = map[order[2].toUpperCase()];
    if (!a || !b || !c || a === b || b === c) {
      throw new RangeError(`eulerAngles: invalid Euler order string '${order}'`);
    }
    return [a, b, c];
  }
  if (!Array.isArray(order) || order.length !== 3) {
    throw new TypeError('eulerAngles: order must be a 3-element axis tuple or 3-letter string');
  }
  const [a, b, c] = order;
  if (
    (a !== 1 && a !== 2 && a !== 3) ||
    (b !== 1 && b !== 2 && b !== 3) ||
    (c !== 1 && c !== 2 && c !== 3)
  ) {
    throw new RangeError('eulerAngles: axis entries must be 1, 2, or 3');
  }
  if (a === b || b === c) {
    throw new RangeError('eulerAngles: consecutive Euler axes must differ');
  }
  return [a, b, c];
}

/**
 * Extract intrinsic Euler angles `[alpha, beta, gamma]` in radians from a 3×3
 * rotation matrix or unit quaternion `[w, x, y, z]`, matching Mathematica
 * `EulerAngles[R, {a, b, c}]`.
 *
 * Defaults to Mathematica's canonical `{3, 1, 3}` (`'ZXZ'`) sequence so that
 * `R = R_a(alpha) * R_b(beta) * R_c(gamma)`. Supports all 12 proper Euler and
 * Tait-Bryan sequences (both `[a, b, c]` 1-based tuples and 3-letter strings).
 *
 * @param rotMatrixOrQuat - 3×3 orthogonal rotation matrix `number[][]` or quaternion `[w, x, y, z]`
 * @param order - Axis sequence (default `[3, 1, 3]` / `'ZXZ'`)
 * @returns `[alpha, beta, gamma]` in radians
 */
export function eulerAngles(
  rotMatrixOrQuat: readonly (readonly number[])[] | readonly number[],
  order: EulerOrderSpec = [3, 1, 3]
): [number, number, number] {
  const [a1, a2, a3] = parseEulerOrder(order);
  let R: number[][];

  if (
    Array.isArray(rotMatrixOrQuat) &&
    rotMatrixOrQuat.length === 4 &&
    typeof rotMatrixOrQuat[0] === 'number'
  ) {
    const q = toPoint('eulerAngles', rotMatrixOrQuat, 4);
    R = quaternionToRotationMatrix(q) as number[][];
  } else if (Array.isArray(rotMatrixOrQuat) && rotMatrixOrQuat.length === 3) {
    R = toPoints('eulerAngles', rotMatrixOrQuat, 3);
  } else {
    throw new TypeError('eulerAngles: expected a 3×3 rotation matrix or length-4 quaternion');
  }

  // Convert 1-based axes to 0-based indices i, j, k.
  // For intrinsic R = R_i(alpha) R_j(beta) R_k(gamma):
  // Let e_1, e_2, e_3 be the basis. Define parity s = +1 if (i, j, h) is an even permutation of (0,1,2), else -1.
  const i = a1 - 1;
  const j = a2 - 1;
  const isProper = a1 === a3;
  const k = isProper ? 3 - i - j : a3 - 1; // third distinct axis
  // Parity of (i, j, k): cyclic (0,1,2),(1,2,0),(2,0,1) => +1, anticyclic => -1
  const eps = (j - i + 3) % 3 === 1 ? 1 : -1;

  if (isProper) {
    // Proper Euler (i, j, i):
    // R[i][i] = cos(beta)
    // R[j][i] = sin(beta) * sin(alpha),  R[k][i] = -eps * sin(beta) * cos(alpha)
    // R[i][j] = sin(beta) * sin(gamma),  R[i][k] =  eps * sin(beta) * cos(gamma)
    const cosB = Math.max(-1, Math.min(1, R[i][i]));
    const sinB = Math.sqrt(Math.max(0, 1 - cosB * cosB));
    const beta = Math.atan2(sinB, cosB);
    if (sinB > 1e-12) {
      const alpha = Math.atan2(R[j][i], -eps * R[k][i]);
      const gamma = Math.atan2(R[i][j], eps * R[i][k]);
      return [alpha, beta, gamma];
    }
    // Gimbal lock (sinB ~ 0): set gamma = 0
    // When cosB > 0: R[j][j] = cos(alpha + gamma), R[k][j] = eps * sin(alpha + gamma)
    // When cosB < 0: R[j][j] = cos(alpha - gamma), R[k][j] = eps * sin(alpha - gamma)
    const alpha = Math.atan2(eps * R[k][j], R[j][j]);
    return [alpha, beta, 0];
  }

  // Tait-Bryan (i, j, k) with i, j, k all distinct:
  // R[i][k] = eps * sin(beta)
  // R[j][k] = -eps * cos(beta) * sin(alpha),  R[k][k] = cos(beta) * cos(alpha)
  // R[i][j] = -eps * cos(beta) * sin(gamma),  R[i][i] = cos(beta) * cos(gamma)
  const sinB = Math.max(-1, Math.min(1, eps * R[i][k]));
  const cosB = Math.sqrt(Math.max(0, 1 - sinB * sinB));
  const beta = Math.atan2(sinB, cosB);
  if (cosB > 1e-12) {
    const alpha = Math.atan2(-eps * R[j][k], R[k][k]);
    const gamma = Math.atan2(-eps * R[i][j], R[i][i]);
    return [alpha, beta, gamma];
  }
  // Gimbal lock (cosB ~ 0): set gamma = 0
  // R[j][i] = eps * sin(alpha) (for sinB = +1) or ... verify directly:
  // For gamma = 0: R = R_i(alpha) * R_j(±pi/2):
  //   R[j][j] = cos(alpha), R[k][j] = eps * sin(alpha)
  const alpha = Math.atan2(eps * R[k][j], R[j][j]);
  return [alpha, beta, 0];
}
