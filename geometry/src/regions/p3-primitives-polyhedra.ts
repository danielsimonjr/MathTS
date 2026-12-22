/**
 * Geometric primitives, polygon/polyhedron predicates & decompositions,
 * seeded random polygons/polyhedra, and fractal space-filling curves/meshes
 * (parity issue #1657, part 3/4).
 *
 * @packageDocumentation
 */

import { createSeededRng } from '@danielsimonjr/mathts-core';
import { convexHull } from '../hulls-tessellation/hull.js';
import { earClipping } from '../polygons-predicates/polygon-ops.js';
import { orient2D } from '../polygons-predicates/predicates.js';
import {
  p3AssertFiniteNumber,
  p3AssertNonNegativeInt,
  p3AssertPoint,
  p3AssertPointList,
  p3AssertPositiveFinite,
  p3AssertRegion,
  p3BuildMeshObject,
  p3ClosestPointOnSegment,
  p3ClosestPointOnTriangle,
  p3ComputePointsBounds,
  p3ComputePolyhedronVolumeAndArea,
  p3DetN,
  p3ExtractHullMesh,
  p3IsObjectRecord,
  isP3RegionObject,
  p3PointInPolygon2D,
  p3PointInPolyhedron3D,
  p3PolygonAreaND,
  p3PolygonSignedArea2D,
  p3SegmentsIntersect2D,
  p3SolveLinearSystem,
  p3TetrahedronSignedVolume,
  p3VecAdd,
  p3VecCross3,
  p3VecDist,
  p3VecDot,
  p3VecNorm,
  p3VecNormSq,
  p3VecScale,
  p3VecSub,
  type P3MeshObject,
  type P3PolygonObject,
  type P3PolyhedronObject,
  type P3RegionObject,
} from './p3-shared.js';

/**
 * Axis-aligned N-D hyperrectangle compatible with both SciPy `scipy.spatial.Rectangle`
 * and Wolfram `Rectangle` region semantics.
 */
export interface P3RectangleRegion extends P3RegionObject {
  readonly kind: 'Rectangle';
  readonly mins: number[];
  readonly maxes: number[];
  readonly m: number;
  readonly volume: () => number;
  readonly split: (d: number, splitVal: number) => [P3RectangleRegion, P3RectangleRegion];
  readonly minDistancePoint: (x: readonly number[], p?: number) => number;
  readonly maxDistancePoint: (x: readonly number[], p?: number) => number;
  readonly minDistanceRectangle: (other: P3RectangleRegion, p?: number) => number;
  readonly maxDistanceRectangle: (other: P3RectangleRegion, p?: number) => number;
  readonly min_distance_point: (x: readonly number[], p?: number) => number;
  readonly max_distance_point: (x: readonly number[], p?: number) => number;
  readonly min_distance_rectangle: (other: P3RectangleRegion, p?: number) => number;
  readonly max_distance_rectangle: (other: P3RectangleRegion, p?: number) => number;
}

/** Parallelogram region in 2-D or N-D space. */
export interface P3ParallelogramRegion extends P3RegionObject {
  readonly kind: 'Parallelogram';
  readonly origin: number[];
  readonly directions: [number[], number[]];
  readonly vertices: number[][];
}

/** Parallelepiped region in 3-D or N-D space. */
export interface P3ParallelepipedRegion extends P3RegionObject {
  readonly kind: 'Parallelepiped';
  readonly origin: number[];
  readonly directions: number[][];
  readonly vertices: number[][];
  readonly faces: number[][];
}

/** Perpendicular bisector line (2-D) or plane (3-D) region. */
export interface P3BisectorRegion extends P3RegionObject {
  readonly kind: 'PerpendicularBisector';
  readonly point: number[];
  readonly normal: number[];
  readonly direction?: number[];
  readonly offset: number;
}

/** Parametric region defined by `f(u)` on a box domain. */
export interface P3ParametricRegionObject extends P3RegionObject {
  readonly kind: 'ParametricRegion';
  readonly parameterDimension: number;
  readonly domain: [number, number][];
}

/** Options for {@link parametricRegion}. */
export interface P3ParametricRegionOptions {
  readonly condition?: (params: readonly number[]) => boolean;
  readonly samplesPerAxis?: number;
  readonly tolerance?: number;
}

/** Options for {@link randomPolygon}. */
export interface P3RandomPolygonOptions {
  readonly seed?: number | string;
  readonly radius?: number;
  readonly center?: readonly [number, number];
}

/** Options for {@link randomPolyhedron}. */
export interface P3RandomPolyhedronOptions {
  readonly seed?: number | string;
  readonly radius?: number;
  readonly center?: readonly [number, number, number];
}

/** Curve result returned by {@link peanoCurve} and {@link sierpinskiCurve}. */
export interface P3SpaceFillingCurveResult {
  readonly kind: 'PeanoCurve' | 'SierpinskiCurve';
  readonly order: number;
  readonly points: number[][];
  readonly closed: boolean;
  readonly length: number;
  readonly bounds: [number, number][];
}

function minkowskiNorm(delta: readonly number[], p: number): number {
  if (typeof p !== 'number' || Number.isNaN(p) || p <= 0) {
    throw new RangeError('Minkowski exponent p must be positive (or Infinity)');
  }
  if (p === Infinity) {
    let m = 0;
    for (const v of delta) {
      const a = Math.abs(v);
      if (a > m) m = a;
    }
    return m;
  }
  if (p === 1) {
    let s = 0;
    for (const v of delta) s += Math.abs(v);
    return s;
  }
  if (p === 2) {
    return Math.hypot(...delta);
  }
  let s = 0;
  for (const v of delta) s += Math.pow(Math.abs(v), p);
  return Math.pow(s, 1 / p);
}

/**
 * Construct an axis-aligned N-D hyperrectangle compatible with SciPy `scipy.spatial.Rectangle`
 * and Wolfram `Rectangle`.
 *
 * Accepts `(cornerA, cornerB)` in either `(mins, maxes)` or `(maxes, mins)` order —
 * coordinate-wise minimum and maximum are normalized automatically, matching SciPy.
 * With no arguments, returns the unit square `[0, 1]^2`.
 *
 * @param cornerA - First corner (default `[0, 0]`).
 * @param cornerB - Opposite corner (default `cornerA + 1` in each axis, or `[1, 1]`).
 * @returns A {@link P3RectangleRegion} supporting SciPy distance/split/volume methods and Region predicates.
 */
export function rectangle(
  cornerA?: readonly number[],
  cornerB?: readonly number[]
): P3RectangleRegion {
  const a = cornerA === undefined ? [0, 0] : p3AssertPoint(cornerA, 'cornerA');
  const b =
    cornerB === undefined ? a.map((v) => v + 1) : p3AssertPoint(cornerB, 'cornerB', a.length);
  const d = a.length;
  const mins = new Array<number>(d);
  const maxes = new Array<number>(d);
  const bounds: [number, number][] = [];
  let vol = 1;
  let regionDim = 0;
  for (let i = 0; i < d; i++) {
    const lo = Math.min(a[i]!, b[i]!);
    const hi = Math.max(a[i]!, b[i]!);
    mins[i] = lo;
    maxes[i] = hi;
    bounds.push([lo, hi]);
    const span = hi - lo;
    vol *= span;
    if (span > 0) regionDim++;
  }

  const volume = (): number => vol;

  const minDistancePoint = (x: readonly number[], p = 2): number => {
    const pt = p3AssertPoint(x, 'x', d);
    const delta = new Array<number>(d);
    for (let i = 0; i < d; i++) {
      delta[i] = Math.max(0, Math.max(mins[i]! - pt[i]!, pt[i]! - maxes[i]!));
    }
    return minkowskiNorm(delta, p);
  };

  const maxDistancePoint = (x: readonly number[], p = 2): number => {
    const pt = p3AssertPoint(x, 'x', d);
    const delta = new Array<number>(d);
    for (let i = 0; i < d; i++) {
      delta[i] = Math.max(maxes[i]! - pt[i]!, pt[i]! - mins[i]!);
    }
    return minkowskiNorm(delta, p);
  };

  const assertRect = (other: unknown): { mins: number[]; maxes: number[] } => {
    if (
      !p3IsObjectRecord(other) ||
      other['kind'] !== 'Rectangle' ||
      !Array.isArray(other['mins']) ||
      !Array.isArray(other['maxes'])
    ) {
      throw new TypeError('other must be a Rectangle region');
    }
    const oMins = p3AssertPoint(other['mins'], 'other.mins', d);
    const oMaxes = p3AssertPoint(other['maxes'], 'other.maxes', d);
    return { mins: oMins, maxes: oMaxes };
  };

  const minDistanceRectangle = (other: P3RectangleRegion, p = 2): number => {
    const o = assertRect(other);
    const delta = new Array<number>(d);
    for (let i = 0; i < d; i++) {
      delta[i] = Math.max(0, Math.max(mins[i]! - o.maxes[i]!, o.mins[i]! - maxes[i]!));
    }
    return minkowskiNorm(delta, p);
  };

  const maxDistanceRectangle = (other: P3RectangleRegion, p = 2): number => {
    const o = assertRect(other);
    const delta = new Array<number>(d);
    for (let i = 0; i < d; i++) {
      delta[i] = Math.max(maxes[i]! - o.mins[i]!, o.maxes[i]! - mins[i]!);
    }
    return minkowskiNorm(delta, p);
  };

  const split = (axis: number, splitVal: number): [P3RectangleRegion, P3RectangleRegion] => {
    if (!Number.isInteger(axis) || axis < 0 || axis >= d) {
      throw new RangeError(`split axis must be an integer in [0, ${d - 1}]`);
    }
    const sv = p3AssertFiniteNumber(splitVal, 'splitVal');
    const lessMax = maxes.slice();
    lessMax[axis] = sv;
    const greaterMin = mins.slice();
    greaterMin[axis] = sv;
    return [rectangle(mins, lessMax), rectangle(greaterMin, maxes)];
  };

  const nearestPoint = (pt: readonly number[]): number[] => {
    const p = p3AssertPoint(pt, 'point', d);
    return p.map((c, i) => Math.max(mins[i]!, Math.min(maxes[i]!, c)));
  };

  const contains = (pt: readonly number[]): boolean => {
    if (pt.length !== d) return false;
    for (let i = 0; i < d; i++) {
      const c = pt[i]!;
      if (c < mins[i]! - 1e-12 || c > maxes[i]! + 1e-12) return false;
    }
    return true;
  };

  const vertices: number[][] | undefined =
    d === 2
      ? [
          [mins[0]!, mins[1]!],
          [maxes[0]!, mins[1]!],
          [maxes[0]!, maxes[1]!],
          [mins[0]!, maxes[1]!],
        ]
      : undefined;

  return {
    _type: 'Region',
    kind: 'Rectangle',
    embeddingDimension: d,
    regionDimension: regionDim,
    bounded: true,
    convex: true,
    constant: true,
    contains,
    bounds,
    measure: vol,
    mins: mins.slice(),
    maxes: maxes.slice(),
    m: d,
    ...(vertices ? { vertices } : {}),
    volume,
    split,
    minDistancePoint,
    maxDistancePoint,
    minDistanceRectangle,
    maxDistanceRectangle,
    min_distance_point: minDistancePoint,
    max_distance_point: maxDistancePoint,
    min_distance_rectangle: minDistanceRectangle,
    max_distance_rectangle: maxDistanceRectangle,
    distanceTo: (pt: readonly number[]) => minDistancePoint(pt, 2),
    nearestPoint,
  };
}

/**
 * Construct a parallelogram region `{ origin + s*v1 + t*v2 : 0 <= s, t <= 1 }` in 2-D or N-D.
 *
 * @param origin - Corner origin point.
 * @param directions - Pair of edge vectors `[v1, v2]`.
 * @returns A {@link P3ParallelogramRegion}.
 */
export function parallelogram(
  origin: readonly number[],
  directions: readonly [readonly number[], readonly number[]]
): P3ParallelogramRegion {
  const p0 = p3AssertPoint(origin, 'origin');
  const d = p0.length;
  if (!Array.isArray(directions) || directions.length !== 2) {
    throw new TypeError('directions must be a pair [v1, v2] of vectors');
  }
  const v1 = p3AssertPoint(directions[0], 'directions[0]', d);
  const v2 = p3AssertPoint(directions[1], 'directions[1]', d);
  const verts = [p0.slice(), p3VecAdd(p0, v1), p3VecAdd(p3VecAdd(p0, v1), v2), p3VecAdd(p0, v2)];
  const g11 = p3VecDot(v1, v1);
  const g22 = p3VecDot(v2, v2);
  const g12 = p3VecDot(v1, v2);
  const gramDet = Math.max(0, g11 * g22 - g12 * g12);
  const area = Math.sqrt(gramDet);
  const bounds = p3ComputePointsBounds(verts);

  const contains = (pt: readonly number[]): boolean => {
    if (pt.length !== d) return false;
    const rel = p3VecSub(pt, p0);
    if (gramDet <= 1e-24) {
      return p3ClosestPointOnSegment(pt, p0, p3VecAdd(p0, v1)).distance <= 1e-10;
    }
    const r1 = p3VecDot(rel, v1);
    const r2 = p3VecDot(rel, v2);
    const s = (g22 * r1 - g12 * r2) / gramDet;
    const t = (g11 * r2 - g12 * r1) / gramDet;
    if (s < -1e-10 || s > 1 + 1e-10 || t < -1e-10 || t > 1 + 1e-10) return false;
    const proj = p3VecAdd(p0, p3VecAdd(p3VecScale(v1, s), p3VecScale(v2, t)));
    return p3VecDist(pt, proj) <= 1e-10;
  };

  return {
    _type: 'Region',
    kind: 'Parallelogram',
    embeddingDimension: d,
    regionDimension: area > 1e-14 ? 2 : 1,
    bounded: true,
    convex: true,
    constant: true,
    contains,
    bounds,
    measure: area,
    origin: p0,
    directions: [v1, v2],
    vertices: verts,
  };
}

/**
 * Construct a parallelepiped region `{ origin + sum(t_i * v_i) : 0 <= t_i <= 1 }` in 3-D (or N-D).
 *
 * @param origin - Corner origin point.
 * @param directions - Edge vectors `[v1, v2, v3]` (or `k` vectors in `d`-D).
 * @returns A {@link P3ParallelepipedRegion}.
 */
export function parallelepiped(
  origin: readonly number[],
  directions: readonly (readonly number[])[]
): P3ParallelepipedRegion {
  const p0 = p3AssertPoint(origin, 'origin');
  const d = p0.length;
  const dirs = p3AssertPointList(directions, 'directions', 1, d);
  const k = dirs.length;

  // Gram matrix G = V^T V
  const gram: number[][] = Array.from({ length: k }, (_, i) =>
    Array.from({ length: k }, (_, j) => p3VecDot(dirs[i]!, dirs[j]!))
  );
  const gramDet = Math.max(0, p3DetN(gram));
  const measure = Math.sqrt(gramDet);

  // Generate 2^k vertices for k <= 6
  const verts: number[][] = [];
  const count = 1 << Math.min(k, 6);
  for (let mask = 0; mask < count; mask++) {
    let pt = p0.slice();
    for (let i = 0; i < Math.min(k, 6); i++) {
      if ((mask & (1 << i)) !== 0) pt = p3VecAdd(pt, dirs[i]!);
    }
    verts.push(pt);
  }
  const bounds = p3ComputePointsBounds(verts);

  // Standard 6 quad faces for 3-D parallelepiped (oriented outward when det > 0)
  let faces: number[][] = [];
  if (d === 3 && k === 3) {
    const orientSign = p3VecDot(dirs[0]!, p3VecCross3(dirs[1]!, dirs[2]!));
    faces = [
      [0, 2, 6, 4], // v2=0? mask bit0=v1, bit1=v2, bit2=v3 -> (0,1,3,2) is v3=0
      [1, 3, 7, 5],
      [0, 1, 3, 2],
      [4, 6, 7, 5],
      [0, 4, 5, 1],
      [2, 3, 7, 6],
    ];
    // Ensure consistent outward orientation via signed volume
    const stats = p3ComputePolyhedronVolumeAndArea(verts, faces);
    if (stats.signedVolume < 0 || (Math.abs(stats.signedVolume) < 1e-15 && orientSign < 0)) {
      faces = faces.map((f) => f.slice().reverse());
    }
    // Check each face individually against centroid
    const centroid = p3VecAdd(
      p0,
      p3VecScale(p3VecAdd(p3VecAdd(dirs[0]!, dirs[1]!), dirs[2]!), 0.5)
    );
    faces = faces.map((f) => {
      const a = verts[f[0]!]!;
      const b = verts[f[1]!]!;
      const c = verts[f[2]!]!;
      const n = p3VecCross3(p3VecSub(b, a), p3VecSub(c, a));
      const fc = p3VecScale(p3VecAdd(p3VecAdd(a, b), p3VecAdd(c, verts[f[3]!]!)), 0.25);
      return p3VecDot(n, p3VecSub(fc, centroid)) < 0 ? f.slice().reverse() : f;
    });
  }

  const contains = (pt: readonly number[]): boolean => {
    if (pt.length !== d) return false;
    const rel = p3VecSub(pt, p0);
    const rhs = dirs.map((v) => p3VecDot(rel, v));
    const coords = p3SolveLinearSystem(gram, rhs);
    if (!coords) return false;
    let proj = p0.slice();
    for (let i = 0; i < k; i++) {
      const c = coords[i]!;
      if (c < -1e-10 || c > 1 + 1e-10) return false;
      proj = p3VecAdd(proj, p3VecScale(dirs[i]!, c));
    }
    return p3VecDist(pt, proj) <= 1e-10;
  };

  return {
    _type: 'Region',
    kind: 'Parallelepiped',
    embeddingDimension: d,
    regionDimension: measure > 1e-14 ? k : Math.max(0, k - 1),
    bounded: true,
    convex: true,
    constant: true,
    contains,
    bounds,
    measure,
    origin: p0,
    directions: dirs,
    vertices: verts,
    faces,
  };
}

/**
 * Construct a regular octahedron polyhedron region in 3-D.
 *
 * Matches Wolfram `Octahedron[]` (unit edge length `l = 1`, circumradius `1/sqrt(2)`,
 * volume `sqrt(2)/3`, surface area `2*sqrt(3)`). Accepts `octahedron(edgeLength)` or
 * `octahedron(center, edgeLength)`.
 *
 * @param centerOrEdgeLength - Optional center `[x, y, z]` or scalar edge length (default `1`).
 * @param edgeLength - Optional edge length when `centerOrEdgeLength` is a 3-D center point.
 * @returns A {@link P3PolyhedronObject} representing the regular octahedron.
 */
export function octahedron(
  centerOrEdgeLength?: number | readonly number[],
  edgeLength?: number
): P3PolyhedronObject {
  let center: [number, number, number] = [0, 0, 0];
  let edge = 1;
  if (typeof centerOrEdgeLength === 'number') {
    edge = p3AssertPositiveFinite(centerOrEdgeLength, 'edgeLength');
  } else if (centerOrEdgeLength !== undefined) {
    const c = p3AssertPoint(centerOrEdgeLength, 'center', 3);
    center = [c[0]!, c[1]!, c[2]!];
    if (edgeLength !== undefined) {
      edge = p3AssertPositiveFinite(edgeLength, 'edgeLength');
    }
  }
  const r = edge / Math.SQRT2;
  const cx = center[0];
  const cy = center[1];
  const cz = center[2];
  const vertices: number[][] = [
    [cx + r, cy, cz],
    [cx - r, cy, cz],
    [cx, cy + r, cz],
    [cx, cy - r, cz],
    [cx, cy, cz + r],
    [cx, cy, cz - r],
  ];
  const faces: number[][] = [
    [0, 2, 4],
    [2, 1, 4],
    [1, 3, 4],
    [3, 0, 4],
    [2, 0, 5],
    [1, 2, 5],
    [3, 1, 5],
    [0, 3, 5],
  ];
  const volume = (Math.SQRT2 / 3) * edge * edge * edge;
  const bounds = p3ComputePointsBounds(vertices);
  const contains = (pt: readonly number[]): boolean => {
    if (pt.length !== 3) return false;
    return Math.abs(pt[0]! - cx) + Math.abs(pt[1]! - cy) + Math.abs(pt[2]! - cz) <= r + 1e-10;
  };

  return {
    _type: 'Region',
    kind: 'Octahedron',
    embeddingDimension: 3,
    regionDimension: 3,
    bounded: true,
    convex: true,
    constant: true,
    contains,
    bounds,
    measure: volume,
    center,
    vertices,
    faces,
  };
}

/**
 * Construct a 3-D prism polyhedron region from `2n` vertices (`[bottom_0..bottom_{n-1}, top_0..top_{n-1}]`,
 * with `n >= 3`; 6 vertices for a triangular prism matching Wolfram `Prism[{p1,p2,p3,q1,q2,q3}]`).
 *
 * @param vertices - Even-length array of `2n >= 6` 3-D vertices.
 * @returns A {@link P3PolyhedronObject} representing the prism.
 */
export function prism(vertices: readonly (readonly number[])[]): P3PolyhedronObject {
  const pts = p3AssertPointList(vertices, 'vertices', 6, 3);
  if (pts.length % 2 !== 0) {
    throw new RangeError(`prism requires an even number of vertices (2n >= 6), got ${pts.length}`);
  }
  const n = pts.length / 2;
  const bottom = Array.from({ length: n }, (_, i) => i);
  const top = Array.from({ length: n }, (_, i) => n + i);

  // Orient bottom outward (opposite to top - bottom direction)
  const b0 = pts[0]!;
  const b1 = pts[1]!;
  const b2 = pts[2]!;
  const bn = p3VecCross3(p3VecSub(b1, b0), p3VecSub(b2, b0));
  const up = p3VecSub(pts[n]!, b0);
  const bottomFace = p3VecDot(bn, up) > 0 ? bottom.slice().reverse() : bottom;
  const topFace = p3VecDot(bn, up) > 0 ? top.slice() : top.slice().reverse();

  // Side faces oriented outward
  const faces: number[][] = [bottomFace, topFace];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const quad = p3VecDot(bn, up) > 0 ? [i, j, n + j, n + i] : [j, i, n + i, n + j];
    faces.push(quad);
  }
  const stats = p3ComputePolyhedronVolumeAndArea(pts, faces);
  const bounds = p3ComputePointsBounds(pts);
  const contains = (pt: readonly number[]): boolean => {
    if (pt.length !== 3) return false;
    return p3PointInPolyhedron3D(pt, pts, faces);
  };

  return {
    _type: 'Region',
    kind: 'Prism',
    embeddingDimension: 3,
    regionDimension: 3,
    bounded: true,
    convex: n === 3,
    constant: true,
    contains,
    bounds,
    measure: stats.volume,
    vertices: pts,
    faces,
  };
}

/**
 * Construct a 3-D pyramid polyhedron region from `n + 1` vertices (`[base_0..base_{n-1}, apex]`,
 * with `n >= 3`; 5 vertices for a square pyramid matching Wolfram `Pyramid[{p1,p2,p3,p4,p5}]`).
 *
 * @param vertices - Array of `n + 1 >= 4` 3-D vertices with the apex last.
 * @returns A {@link P3PolyhedronObject} representing the pyramid.
 */
export function pyramid(vertices: readonly (readonly number[])[]): P3PolyhedronObject {
  const pts = p3AssertPointList(vertices, 'vertices', 4, 3);
  const n = pts.length - 1;
  const apexIdx = n;
  const apex = pts[apexIdx]!;
  const baseIndices = Array.from({ length: n }, (_, i) => i);

  const b0 = pts[0]!;
  const b1 = pts[1]!;
  const b2 = pts[2]!;
  const bn = p3VecCross3(p3VecSub(b1, b0), p3VecSub(b2, b0));
  const toApex = p3VecSub(apex, b0);
  const flipBase = p3VecDot(bn, toApex) > 0;
  const baseFace = flipBase ? baseIndices.slice().reverse() : baseIndices;

  const faces: number[][] = [baseFace];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    faces.push(flipBase ? [i, j, apexIdx] : [j, i, apexIdx]);
  }
  const stats = p3ComputePolyhedronVolumeAndArea(pts, faces);
  const bounds = p3ComputePointsBounds(pts);
  const contains = (pt: readonly number[]): boolean => {
    if (pt.length !== 3) return false;
    return p3PointInPolyhedron3D(pt, pts, faces);
  };

  return {
    _type: 'Region',
    kind: 'Pyramid',
    embeddingDimension: 3,
    regionDimension: 3,
    bounded: true,
    convex: n === 3,
    constant: true,
    contains,
    bounds,
    measure: stats.volume,
    vertices: pts,
    faces,
  };
}

/**
 * Create a shell region around the boundary of an existing region.
 *
 * When `thickness` is `0` or omitted, represents the thin boundary hypersurface (`regionDimension - 1`).
 * When `thickness > 0`, represents the thickened shell of points within distance `thickness / 2`
 * of the region boundary (or `[r - t/2, r + t/2]` for balls/disks).
 *
 * @param region - Base region object.
 * @param thickness - Non-negative shell thickness (default `0`).
 * @returns A {@link P3RegionObject} representing the shell.
 */
export function shellRegion(region: P3RegionObject, thickness = 0): P3RegionObject {
  const reg = p3AssertRegion(region, 'region');
  const t = p3AssertFiniteNumber(thickness, 'thickness');
  if (t < 0) {
    throw new RangeError('thickness must be non-negative');
  }
  const half = 0.5 * t;
  const embDim = reg.embeddingDimension;
  const bounds: [number, number][] = reg.bounds.map(([lo, hi]) => [lo - half, hi + half]);

  // Exact analytical fast paths for Ball / Disk / Sphere / Rectangle
  if (!reg.vertices && !reg.faces && reg.center && typeof reg.radius === 'number') {
    const c = reg.center;
    const r = reg.radius;
    const rIn = Math.max(0, r - half);
    const rOut = r + half;
    let measure: number;
    if (t === 0) {
      measure = embDim === 2 ? 2 * Math.PI * r : embDim === 3 ? 4 * Math.PI * r * r : 0;
    } else if (embDim === 2) {
      measure = Math.PI * (rOut * rOut - rIn * rIn);
    } else if (embDim === 3) {
      measure = (4 / 3) * Math.PI * (rOut * rOut * rOut - rIn * rIn * rIn);
    } else {
      measure = 0;
    }
    const tol = t === 0 ? 1e-9 : 1e-11;
    return {
      _type: 'Region',
      kind: 'ShellRegion',
      embeddingDimension: embDim,
      regionDimension: t === 0 ? Math.max(0, embDim - 1) : embDim,
      bounded: true,
      convex: false,
      constant: true,
      contains: (pt: readonly number[]) => {
        if (pt.length !== embDim) return false;
        const d = p3VecDist(pt, c);
        return d >= rIn - tol && d <= rOut + tol;
      },
      bounds,
      measure,
      center: c.slice(),
      innerRadius: rIn,
      outerRadius: rOut,
    };
  }

  if (reg.kind === 'Rectangle' && reg.mins && reg.maxes) {
    const mins = reg.mins;
    const maxes = reg.maxes;
    const tol = t === 0 ? 1e-9 : 1e-11;
    let measure = 0;
    if (t === 0) {
      if (embDim === 2) {
        measure = 2 * (maxes[0]! - mins[0]! + (maxes[1]! - mins[1]!));
      } else if (embDim === 3) {
        const dx = maxes[0]! - mins[0]!;
        const dy = maxes[1]! - mins[1]!;
        const dz = maxes[2]! - mins[2]!;
        measure = 2 * (dx * dy + dy * dz + dz * dx);
      }
    } else {
      let outerVol = 1;
      let innerVol = 1;
      for (let i = 0; i < embDim; i++) {
        const span = maxes[i]! - mins[i]!;
        outerVol *= span + 2 * half;
        innerVol *= Math.max(0, span - 2 * half);
      }
      measure = outerVol - innerVol;
    }
    return {
      _type: 'Region',
      kind: 'ShellRegion',
      embeddingDimension: embDim,
      regionDimension: t === 0 ? Math.max(0, embDim - 1) : embDim,
      bounded: true,
      convex: false,
      constant: true,
      contains: (pt: readonly number[]) => {
        if (pt.length !== embDim) return false;
        let outsideDistSq = 0;
        let insideMinMargin = Infinity;
        let inside = true;
        for (let i = 0; i < embDim; i++) {
          const x = pt[i]!;
          if (x < mins[i]!) {
            inside = false;
            const d = mins[i]! - x;
            outsideDistSq += d * d;
          } else if (x > maxes[i]!) {
            inside = false;
            const d = x - maxes[i]!;
            outsideDistSq += d * d;
          } else {
            insideMinMargin = Math.min(insideMinMargin, x - mins[i]!, maxes[i]! - x);
          }
        }
        const boundaryDist = inside ? insideMinMargin : Math.sqrt(outsideDistSq);
        return boundaryDist <= half + tol;
      },
      bounds,
      measure,
    };
  }

  // Polyhedron / mesh boundary shell
  const boundaryFaces = reg.faces ?? reg.cells?.[2];
  const verts = reg.vertices;
  if (verts && boundaryFaces && boundaryFaces.length > 0) {
    let surfArea = 0;
    for (const f of boundaryFaces) {
      surfArea += p3PolygonAreaND(f.map((idx) => verts[idx]!));
    }
    const tol = t === 0 ? 1e-8 : 1e-10;
    return {
      _type: 'Region',
      kind: 'ShellRegion',
      embeddingDimension: embDim,
      regionDimension: t === 0 ? Math.max(0, embDim - 1) : embDim,
      bounded: true,
      convex: false,
      constant: true,
      contains: (pt: readonly number[]) => {
        if (pt.length !== embDim) return false;
        for (const f of boundaryFaces) {
          if (f.length < 3) continue;
          const v0 = verts[f[0]!]!;
          for (let i = 1; i < f.length - 1; i++) {
            if (
              p3ClosestPointOnTriangle(pt, v0, verts[f[i]!]!, verts[f[i + 1]!]!).distance <=
              half + tol
            ) {
              return true;
            }
          }
        }
        return false;
      },
      bounds,
      measure: t === 0 ? surfArea : surfArea * t,
      vertices: verts.map((v) => v.slice()),
      faces: boundaryFaces.map((f) => f.slice()),
    };
  }

  // General region fallback using finite-difference boundary band
  const probeStep = Math.max(half, 1e-4);
  return {
    _type: 'Region',
    kind: 'ShellRegion',
    embeddingDimension: embDim,
    regionDimension: t === 0 ? Math.max(0, embDim - 1) : embDim,
    bounded: reg.bounded,
    convex: false,
    constant: reg.constant,
    contains: (pt: readonly number[]) => {
      if (pt.length !== embDim) return false;
      const c0 = reg.contains(pt);
      for (let k = 0; k < embDim; k++) {
        const plus = pt.slice();
        const minus = pt.slice();
        plus[k] = plus[k]! + probeStep;
        minus[k] = minus[k]! - probeStep;
        if (reg.contains(plus) !== c0 || reg.contains(minus) !== c0) return true;
      }
      return false;
    },
    bounds,
    measure: 0,
  };
}

// 8-point Gauss-Legendre nodes and weights on [-1, 1]
const GL8_NODES: readonly number[] = [
  -0.9602898564975363, -0.7966664774136267, -0.525532409916329, -0.1834346424956498,
  0.1834346424956498, 0.525532409916329, 0.7966664774136267, 0.9602898564975363,
];
const GL8_WEIGHTS: readonly number[] = [
  0.10122853629037626, 0.22238103445337448, 0.3137066458778873, 0.362683783378362,
  0.362683783378362, 0.3137066458778873, 0.22238103445337448, 0.10122853629037626,
];

function parametricJacobianElement(
  fn: (u: readonly number[]) => number[],
  u: readonly number[],
  bounds: readonly (readonly [number, number])[]
): number {
  const pDim = u.length;
  const cols: number[][] = [];
  for (let k = 0; k < pDim; k++) {
    const [lo, hi] = bounds[k]!;
    const h = Math.max(1e-7, 1e-6 * (hi - lo));
    const uPlus = u.slice();
    const uMinus = u.slice();
    const stepPlus = Math.min(hi, u[k]! + h) - u[k]!;
    const stepMinus = u[k]! - Math.max(lo, u[k]! - h);
    uPlus[k] = u[k]! + stepPlus;
    uMinus[k] = u[k]! - stepMinus;
    const fPlus = fn(uPlus);
    const fMinus = fn(uMinus);
    const denom = stepPlus + stepMinus;
    cols.push(fPlus.map((v, idx) => (v - fMinus[idx]!) / denom));
  }
  const gram: number[][] = Array.from({ length: pDim }, (_, i) =>
    Array.from({ length: pDim }, (_, j) => p3VecDot(cols[i]!, cols[j]!))
  );
  return Math.sqrt(Math.max(0, p3DetN(gram)));
}

/**
 * Construct a parametric geometric region `f(u)` over a parameter box `domain`.
 *
 * Computes accurate numerical bounds and measure (arc length for 1-D curves, surface area
 * for 2-D surfaces, volume for 3-D parameterizations via composite Gauss-Legendre quadrature).
 * `contains` checks distance to the sampled parametric manifold within `options.tolerance`.
 *
 * @param fn - Map `(u: readonly number[]) => number[]` from parameter vector to embedding space.
 * @param domain - Parameter intervals `[[a_0, b_0], ...]`.
 * @param options - Optional {@link P3ParametricRegionOptions}.
 * @returns A {@link P3ParametricRegionObject}.
 */
export function parametricRegion(
  fn: (params: readonly number[]) => number[],
  domain: readonly (readonly [number, number])[],
  options?: P3ParametricRegionOptions
): P3ParametricRegionObject {
  if (typeof fn !== 'function') {
    throw new TypeError('fn must be a function mapping parameter vector to coordinates');
  }
  if (!Array.isArray(domain) || domain.length === 0 || domain.length > 3) {
    throw new RangeError('domain must contain 1, 2, or 3 parameter intervals [min, max]');
  }
  const dom: [number, number][] = domain.map((iv, i) => {
    if (!Array.isArray(iv) || iv.length !== 2) {
      throw new TypeError(`domain[${i}] must be a [min, max] pair`);
    }
    const lo = p3AssertFiniteNumber(iv[0], `domain[${i}][0]`);
    const hi = p3AssertFiniteNumber(iv[1], `domain[${i}][1]`);
    if (lo > hi) {
      throw new RangeError(`domain[${i}] min (${lo}) must not exceed max (${hi})`);
    }
    return [lo, hi];
  });
  const pDim = dom.length;
  const cond = options?.condition;
  const midParam = dom.map(([a, b]) => 0.5 * (a + b));
  const sample0 = p3AssertPoint(fn(midParam), 'fn(mid)');
  const embDim = sample0.length;

  // Sample parameter grid for bounds and nearest-point containment
  const gridN = options?.samplesPerAxis ?? (pDim === 1 ? 64 : pDim === 2 ? 20 : 8);
  const sampledPoints: number[][] = [];
  const sampledParams: number[][] = [];

  const recurseSample = (axis: number, current: number[]): void => {
    if (axis === pDim) {
      if (!cond || cond(current)) {
        sampledParams.push(current.slice());
        sampledPoints.push(p3AssertPoint(fn(current), 'fn(u)', embDim));
      }
      return;
    }
    const [lo, hi] = dom[axis]!;
    for (let i = 0; i <= gridN; i++) {
      const t = gridN === 0 ? 0.5 : i / gridN;
      current[axis] = lo + (hi - lo) * t;
      recurseSample(axis + 1, current);
    }
  };
  recurseSample(0, new Array<number>(pDim).fill(0));

  const bounds =
    sampledPoints.length > 0
      ? p3ComputePointsBounds(sampledPoints)
      : Array.from({ length: embDim }, (): [number, number] => [0, 0]);

  // Composite Gauss-Legendre integration of sqrt(det(J^T J))
  const panels = pDim === 1 ? 8 : pDim === 2 ? 3 : 2;
  let measure = 0;
  const integrateAxis = (axis: number, current: number[], weight: number): void => {
    if (axis === pDim) {
      if (!cond || cond(current)) {
        measure += weight * parametricJacobianElement(fn, current, dom);
      }
      return;
    }
    const [lo, hi] = dom[axis]!;
    const step = (hi - lo) / panels;
    if (step === 0) return;
    for (let p = 0; p < panels; p++) {
      const a = lo + p * step;
      const b = a + step;
      const half = 0.5 * (b - a);
      const mid = 0.5 * (a + b);
      for (let g = 0; g < GL8_NODES.length; g++) {
        current[axis] = mid + half * GL8_NODES[g]!;
        integrateAxis(axis + 1, current, weight * half * GL8_WEIGHTS[g]!);
      }
    }
  };
  integrateAxis(0, new Array<number>(pDim).fill(0), 1);

  const tol = options?.tolerance ?? 1e-4;
  const nearestPoint = (pt: readonly number[]): number[] => {
    const target = p3AssertPoint(pt, 'point', embDim);
    if (sampledPoints.length === 0) return sample0.slice();
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < sampledPoints.length; i++) {
      const d = p3VecDist(target, sampledPoints[i]!);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    // Local coordinate-descent refinement in parameter space
    const u = sampledParams[bestIdx]!.slice();
    let bestPt = sampledPoints[bestIdx]!.slice();
    for (let stepScale = 0.5 / gridN; stepScale >= 1e-7; stepScale *= 0.25) {
      let improved = true;
      for (let iter = 0; iter < 6 && improved; iter++) {
        improved = false;
        for (let axis = 0; axis < pDim; axis++) {
          const [lo, hi] = dom[axis]!;
          const delta = (hi - lo) * stepScale;
          for (const dir of [-1, 1]) {
            const candU = u.slice();
            candU[axis] = Math.max(lo, Math.min(hi, u[axis]! + dir * delta));
            if (cond && !cond(candU)) continue;
            const candPt = fn(candU);
            const d = p3VecDist(target, candPt);
            if (d < bestDist) {
              bestDist = d;
              bestPt = candPt;
              u[axis] = candU[axis]!;
              improved = true;
            }
          }
        }
      }
    }
    return bestPt;
  };

  return {
    _type: 'Region',
    kind: 'ParametricRegion',
    embeddingDimension: embDim,
    regionDimension: pDim,
    bounded: true,
    convex: false,
    constant: true,
    contains: (pt: readonly number[]) => {
      if (pt.length !== embDim) return false;
      const np = nearestPoint(pt);
      return p3VecDist(pt, np) <= tol;
    },
    bounds,
    measure,
    parameterDimension: pDim,
    domain: dom,
    parametric: {
      evaluate: fn,
      domain: dom,
      ...(cond ? { condition: cond } : {}),
    },
    nearestPoint,
    distanceTo: (pt: readonly number[]) => p3VecDist(pt, nearestPoint(pt)),
    sampleBoundary: (count: number) => {
      const n = Math.max(4, count);
      if (sampledPoints.length <= n) return sampledPoints.map((p) => p.slice());
      const out: number[][] = [];
      const stride = sampledPoints.length / n;
      for (let i = 0; i < n; i++) {
        out.push(sampledPoints[Math.floor(i * stride)]!.slice());
      }
      return out;
    },
  };
}

/**
 * Compute the midpoint of two N-D points `p1` and `p2` (or a segment pair `[p1, p2]`).
 *
 * @param p1OrSegment - First endpoint `number[]`, or a `[p1, p2]` pair when `p2` is omitted.
 * @param p2 - Second endpoint `number[]`.
 * @returns Midpoint vector `0.5 * (p1 + p2)`.
 */
export function midpoint(
  p1OrSegment: readonly number[] | readonly [readonly number[], readonly number[]],
  p2?: readonly number[]
): number[] {
  let a: number[];
  let b: number[];
  if (p2 === undefined) {
    if (!Array.isArray(p1OrSegment) || p1OrSegment.length !== 2 || !Array.isArray(p1OrSegment[0])) {
      throw new TypeError('midpoint expects (p1, p2) or ([p1, p2])');
    }
    a = p3AssertPoint(p1OrSegment[0], 'p1');
    b = p3AssertPoint(p1OrSegment[1], 'p2', a.length);
  } else {
    a = p3AssertPoint(p1OrSegment, 'p1');
    b = p3AssertPoint(p2, 'p2', a.length);
  }
  return a.map((v, i) => 0.5 * (v + b[i]!));
}

/**
 * Construct the perpendicular bisector of two distinct points: an infinite line in 2-D
 * or an infinite plane in 3-D (and in general the hyperplane `{ x : n · x = n · mid }` in `d`-D).
 *
 * @param p1 - First point.
 * @param p2 - Second point (must be distinct from `p1`).
 * @returns A {@link P3BisectorRegion} object with exact `contains`, `distanceTo`, and `nearestPoint`.
 */
export function perpendicularBisector(
  p1: readonly number[],
  p2: readonly number[]
): P3BisectorRegion {
  const a = p3AssertPoint(p1, 'p1');
  const b = p3AssertPoint(p2, 'p2', a.length);
  const d = a.length;
  const diff = p3VecSub(b, a);
  const norm = p3VecNorm(diff);
  if (norm <= 1e-15) {
    throw new RangeError('perpendicularBisector requires two distinct points');
  }
  const mid = a.map((v, i) => 0.5 * (v + b[i]!));
  const normal = p3VecScale(diff, 1 / norm);
  const offset = p3VecDot(normal, mid);
  const direction = d === 2 ? [-normal[1]!, normal[0]!] : undefined;

  const distanceTo = (pt: readonly number[]): number => {
    const p = p3AssertPoint(pt, 'point', d);
    return Math.abs(p3VecDot(normal, p) - offset);
  };
  const nearestPoint = (pt: readonly number[]): number[] => {
    const p = p3AssertPoint(pt, 'point', d);
    const signed = p3VecDot(normal, p) - offset;
    return p3VecSub(p, p3VecScale(normal, signed));
  };

  return {
    _type: 'Region',
    kind: 'PerpendicularBisector',
    embeddingDimension: d,
    regionDimension: d - 1,
    bounded: false,
    convex: true,
    constant: true,
    contains: (pt: readonly number[]) => pt.length === d && distanceTo(pt) <= 1e-10,
    bounds: Array.from({ length: d }, (): [number, number] => [-Infinity, Infinity]),
    measure: Infinity,
    point: mid,
    normal,
    ...(direction ? { direction } : {}),
    offset,
    distanceTo,
    nearestPoint,
  };
}

function orientationDeterminant(points: readonly (readonly number[])[]): number {
  const pts = p3AssertPointList(points, 'points', 2);
  const d = pts[0]!.length;
  if (pts.length !== d + 1) {
    throw new RangeError(
      `Orientation test in ${d}-D requires exactly ${d + 1} points, got ${pts.length}`
    );
  }
  if (d === 2) {
    return orient2D(pts[0]!, pts[1]!, pts[2]!);
  }
  const p0 = pts[0]!;
  const mat: number[][] = [];
  for (let i = 1; i <= d; i++) {
    mat.push(p3VecSub(pts[i]!, p0));
  }
  return p3DetN(mat);
}

/**
 * Test whether `d + 1` points in `R^d` are positively oriented (`det([p_1 - p_0, ..., p_d - p_0]) > 0`).
 *
 * In 2-D, `positivelyOrientedPoints([a, b, c])` is `true` for a counter-clockwise triple.
 *
 * @param points - Array of `d + 1` points in `d`-D space.
 * @returns `true` if positively oriented, `false` otherwise.
 */
export function positivelyOrientedPoints(points: readonly (readonly number[])[]): boolean {
  return orientationDeterminant(points) > 1e-14;
}

/**
 * Test whether `d + 1` points in `R^d` are negatively oriented (`det([p_1 - p_0, ..., p_d - p_0]) < 0`).
 *
 * In 2-D, `negativelyOrientedPoints([a, b, c])` is `true` for a clockwise triple.
 *
 * @param points - Array of `d + 1` points in `d`-D space.
 * @returns `true` if negatively oriented, `false` otherwise.
 */
export function negativelyOrientedPoints(points: readonly (readonly number[])[]): boolean {
  return orientationDeterminant(points) < -1e-14;
}

/**
 * Extract the vertex coordinates from a polygon region, polygon-like object, or raw vertex list.
 *
 * @param polygon - Polygon object `{ vertices }` or array of points.
 * @returns Deep copy of the polygon vertex coordinates `number[][]`.
 */
export function polygonCoordinates(
  polygon:
    | P3PolygonObject
    | P3RegionObject
    | { readonly vertices: readonly (readonly number[])[] }
    | readonly (readonly number[])[]
): number[][] {
  if (Array.isArray(polygon)) {
    return p3AssertPointList(polygon, 'polygon', 3);
  }
  if (p3IsObjectRecord(polygon) && Array.isArray(polygon['vertices'])) {
    return p3AssertPointList(polygon['vertices'], 'polygon.vertices', 3);
  }
  throw new TypeError('polygon must be a Polygon region/object or array of vertex coordinates');
}

/**
 * Extract the vertex coordinates from a polyhedron region, mesh, or object with `vertices`.
 *
 * @param polyhedron - Polyhedron/mesh object with `vertices` or array of 3-D points.
 * @returns Deep copy of the polyhedron vertex coordinates `number[][]`.
 */
export function polyhedronCoordinates(
  polyhedron:
    | P3PolyhedronObject
    | P3MeshObject
    | P3RegionObject
    | { readonly vertices: readonly (readonly number[])[] }
    | readonly (readonly number[])[]
): number[][] {
  if (Array.isArray(polyhedron)) {
    return p3AssertPointList(polyhedron, 'polyhedron', 4, 3);
  }
  if (p3IsObjectRecord(polyhedron) && Array.isArray(polyhedron['vertices'])) {
    return p3AssertPointList(polyhedron['vertices'], 'polyhedron.vertices', 1);
  }
  throw new TypeError('polyhedron must be a Polyhedron/Mesh object or array of 3-D coordinates');
}

/**
 * Return the outer boundary polygon of a polygon (or polygon with holes), stripping interior holes.
 *
 * @param polygon - Polygon region/object (optionally with `holes`) or array of 2-D vertices.
 * @returns A {@link P3PolygonObject} representing the outer boundary polygon.
 */
export function outerPolygon(
  polygon:
    | P3PolygonObject
    | P3RegionObject
    | {
        readonly vertices: readonly (readonly number[])[];
        readonly holes?: readonly (readonly (readonly number[])[])[];
      }
    | readonly (readonly number[])[]
): P3PolygonObject {
  const verts = polygonCoordinates(polygon);
  if (verts[0]!.length !== 2) {
    throw new RangeError('outerPolygon requires 2-D polygon coordinates');
  }
  // Ensure counter-clockwise outer boundary
  const outer = p3PolygonSignedArea2D(verts) < 0 ? verts.slice().reverse() : verts.slice();
  const area = Math.abs(p3PolygonSignedArea2D(outer));
  const bounds = p3ComputePointsBounds(outer);

  return {
    _type: 'Region',
    kind: 'Polygon',
    embeddingDimension: 2,
    regionDimension: 2,
    bounded: true,
    convex: false,
    constant: true,
    contains: (pt: readonly number[]) => pt.length === 2 && p3PointInPolygon2D(pt, outer),
    bounds,
    measure: area,
    vertices: outer,
  };
}

/**
 * Return the outer boundary shell polyhedron, stripping interior cavities if present or
 * keeping the largest-volume connected closed surface component.
 *
 * @param polyhedron - Polyhedron or mesh object.
 * @returns A {@link P3PolyhedronObject} representing the outer shell.
 */
export function outerPolyhedron(
  polyhedron:
    | P3PolyhedronObject
    | P3MeshObject
    | {
        readonly vertices: readonly (readonly number[])[];
        readonly faces: readonly (readonly number[])[];
      }
): P3PolyhedronObject {
  if (!p3IsObjectRecord(polyhedron) || !Array.isArray(polyhedron['vertices'])) {
    throw new TypeError('polyhedron must be an object with vertices and faces');
  }
  const verts = p3AssertPointList(polyhedron['vertices'], 'polyhedron.vertices', 4, 3);
  const rawFaces = Array.isArray(polyhedron['faces'])
    ? polyhedron['faces']
    : 'cells' in polyhedron &&
        p3IsObjectRecord(polyhedron.cells) &&
        Array.isArray(polyhedron.cells['2'])
      ? polyhedron.cells['2']
      : null;
  if (!rawFaces || rawFaces.length < 4) {
    throw new TypeError('polyhedron must have at least 4 faces');
  }
  const faces: number[][] = rawFaces.map((f: unknown, i: number) => {
    if (!Array.isArray(f) || f.length < 3) {
      throw new TypeError(`polyhedron.faces[${i}] must have at least 3 vertex indices`);
    }
    return f.map((idx) => p3AssertNonNegativeInt(idx, `faces[${i}]`));
  });

  // Find connected face components via shared vertices and pick the one with largest volume
  const vertToFaces = new Map<number, number[]>();
  for (let fi = 0; fi < faces.length; fi++) {
    for (const v of faces[fi]!) {
      const list = vertToFaces.get(v);
      if (list) list.push(fi);
      else vertToFaces.set(v, [fi]);
    }
  }
  const visited = new Uint8Array(faces.length);
  let bestFaces = faces;
  let bestVol = -1;
  for (let start = 0; start < faces.length; start++) {
    if (visited[start]) continue;
    visited[start] = 1;
    const queue = [start];
    const comp: number[][] = [];
    let head = 0;
    while (head < queue.length) {
      const fi = queue[head++]!;
      comp.push(faces[fi]!);
      for (const v of faces[fi]!) {
        for (const nb of vertToFaces.get(v) ?? []) {
          if (!visited[nb]) {
            visited[nb] = 1;
            queue.push(nb);
          }
        }
      }
    }
    const stats = p3ComputePolyhedronVolumeAndArea(verts, comp);
    if (stats.volume > bestVol) {
      bestVol = stats.volume;
      bestFaces = comp;
    }
  }

  // Compact vertices referenced by bestFaces
  const used = new Map<number, number>();
  const outVerts: number[][] = [];
  const outFaces = bestFaces.map((f) =>
    f.map((v) => {
      const mapped = used.get(v);
      if (mapped !== undefined) return mapped;
      const next = outVerts.length;
      used.set(v, next);
      outVerts.push(verts[v]!.slice());
      return next;
    })
  );
  const stats = p3ComputePolyhedronVolumeAndArea(outVerts, outFaces);
  const orientedFaces =
    stats.signedVolume < 0 ? outFaces.map((f) => f.slice().reverse()) : outFaces;
  const bounds = p3ComputePointsBounds(outVerts);

  return {
    _type: 'Region',
    kind: 'Polyhedron',
    embeddingDimension: 3,
    regionDimension: 3,
    bounded: true,
    convex: false,
    constant: true,
    contains: (pt: readonly number[]) =>
      pt.length === 3 && p3PointInPolyhedron3D(pt, outVerts, orientedFaces),
    bounds,
    measure: stats.volume,
    vertices: outVerts,
    faces: orientedFaces,
  };
}

/**
 * Decompose a 3-D polyhedron into convex parts or tetrahedra whose signed volumes sum to the
 * original polyhedron volume.
 *
 * @param polyhedron - Closed 3-D polyhedron object.
 * @param method - `'Tetrahedral'` (default, decomposes into tetrahedra) or `'Convex'`.
 * @returns Array of convex {@link P3PolyhedronObject} components.
 */
export function polyhedronDecomposition(
  polyhedron:
    | P3PolyhedronObject
    | P3MeshObject
    | {
        readonly vertices: readonly (readonly number[])[];
        readonly faces: readonly (readonly number[])[];
      },
  method: 'Tetrahedral' | 'Convex' = 'Tetrahedral'
): P3PolyhedronObject[] {
  if (method !== 'Tetrahedral' && method !== 'Convex') {
    throw new RangeError('method must be "Tetrahedral" or "Convex"');
  }
  const outer = outerPolyhedron(polyhedron);
  const verts = outer.vertices;
  const faces = outer.faces;

  // Compute interior apex (centroid of vertices)
  const apex = [0, 0, 0];
  for (const v of verts) {
    apex[0] = apex[0]! + v[0]!;
    apex[1] = apex[1]! + v[1]!;
    apex[2] = apex[2]! + v[2]!;
  }
  apex[0] = apex[0]! / verts.length;
  apex[1] = apex[1]! / verts.length;
  apex[2] = apex[2]! / verts.length;

  // For 'Convex' on an already convex polyhedron, return [outer] directly
  if (method === 'Convex') {
    const hull = convexHull(verts);
    if (Math.abs(hull.volume - outer.measure) <= 1e-7 * Math.max(1, outer.measure)) {
      return [{ ...outer, convex: true }];
    }
  }

  // Decompose into tetrahedra from apex to each triangulated face
  const tets: P3PolyhedronObject[] = [];
  for (const face of faces) {
    if (face.length < 3) continue;
    const v0 = verts[face[0]!]!;
    for (let i = 1; i < face.length - 1; i++) {
      const v1 = verts[face[i]!]!;
      const v2 = verts[face[i + 1]!]!;
      const vol = Math.abs(p3TetrahedronSignedVolume(apex, v0, v1, v2));
      if (vol <= 1e-14) continue;
      const tetVerts = [apex.slice(), v0.slice(), v1.slice(), v2.slice()];
      const signed = p3TetrahedronSignedVolume(
        tetVerts[0]!,
        tetVerts[1]!,
        tetVerts[2]!,
        tetVerts[3]!
      );
      const tetFaces: number[][] =
        signed >= 0
          ? [
              [0, 2, 1],
              [0, 1, 3],
              [0, 3, 2],
              [1, 2, 3],
            ]
          : [
              [0, 1, 2],
              [0, 3, 1],
              [0, 2, 3],
              [1, 3, 2],
            ];
      tets.push({
        _type: 'Region',
        kind: 'Tetrahedron',
        embeddingDimension: 3,
        regionDimension: 3,
        bounded: true,
        convex: true,
        constant: true,
        contains: (pt: readonly number[]) =>
          pt.length === 3 && p3PointInPolyhedron3D(pt, tetVerts, tetFaces),
        bounds: p3ComputePointsBounds(tetVerts),
        measure: vol,
        vertices: tetVerts,
        faces: tetFaces,
      });
    }
  }
  return tets;
}

/**
 * Compute the topological genus `g` of a closed orientable polyhedron or boundary surface mesh:
 * `g = C - (V - E + F) / 2`, where `C` is the number of connected surface components.
 *
 * Returns `0` for sphere-topologies (Platonic/Archimedean solids, cubes, pyramids, prisms),
 * `1` for a torus, `2` for a double torus, etc.
 *
 * @param polyhedron - Closed orientable polyhedron or surface mesh.
 * @returns Exact integer topological genus `g >= 0`.
 */
export function polyhedronGenus(
  polyhedron:
    | P3PolyhedronObject
    | P3MeshObject
    | {
        readonly vertices: readonly (readonly number[])[];
        readonly faces: readonly (readonly number[])[];
      }
): number {
  if (!p3IsObjectRecord(polyhedron) || !Array.isArray(polyhedron['vertices'])) {
    throw new TypeError('polyhedron must be an object with vertices and faces');
  }
  const verts = p3AssertPointList(polyhedron['vertices'], 'polyhedron.vertices', 3);
  const rawFaces = Array.isArray(polyhedron['faces'])
    ? polyhedron['faces']
    : 'cells' in polyhedron &&
        p3IsObjectRecord(polyhedron.cells) &&
        Array.isArray(polyhedron.cells['2'])
      ? polyhedron.cells['2']
      : null;
  if (!rawFaces || rawFaces.length === 0) {
    throw new RangeError('polyhedron must have at least one face');
  }
  const faces: number[][] = rawFaces.map((f: unknown, i: number) => {
    if (!Array.isArray(f) || f.length < 3) {
      throw new TypeError(`polyhedron.faces[${i}] must have at least 3 indices`);
    }
    return f.map((idx) => p3AssertNonNegativeInt(idx, `faces[${i}]`));
  });

  const usedVerts = new Set<number>();
  const edgeCounts = new Map<string, number>();
  const adj = new Map<number, Set<number>>();
  for (const f of faces) {
    const m = f.length;
    for (let i = 0; i < m; i++) {
      const u = f[i]!;
      const v = f[(i + 1) % m]!;
      if (u >= verts.length || v >= verts.length) {
        throw new RangeError('face vertex index out of range');
      }
      usedVerts.add(u);
      usedVerts.add(v);
      const key = u < v ? `${u},${v}` : `${v},${u}`;
      edgeCounts.set(key, (edgeCounts.get(key) ?? 0) + 1);
      if (!adj.has(u)) adj.set(u, new Set<number>());
      if (!adj.has(v)) adj.set(v, new Set<number>());
      adj.get(u)!.add(v);
      adj.get(v)!.add(u);
    }
  }

  for (const count of edgeCounts.values()) {
    if (count !== 2) {
      throw new RangeError(
        `polyhedronGenus requires a closed 2-manifold surface (found edge with incidence ${count})`
      );
    }
  }

  // Count connected components over used vertices
  const visited = new Set<number>();
  let components = 0;
  for (const v of usedVerts) {
    if (visited.has(v)) continue;
    components++;
    const stack = [v];
    visited.add(v);
    while (stack.length > 0) {
      const cur = stack.pop()!;
      for (const nb of adj.get(cur) ?? []) {
        if (!visited.has(nb)) {
          visited.add(nb);
          stack.push(nb);
        }
      }
    }
  }

  const V = usedVerts.size;
  const E = edgeCounts.size;
  const F = faces.length;
  const chi = V - E + F;
  const twoG = 2 * components - chi;
  if (twoG < 0 || twoG % 2 !== 0) {
    throw new RangeError(`Surface is non-orientable or invalid (chi=${chi}, C=${components})`);
  }
  return twoG / 2;
}

/**
 * Test whether a 2-D polygon is simple (at least 3 vertices, non-zero area, no zero-length edges,
 * and no self-intersections between non-adjacent edges).
 *
 * @param polygon - Polygon object or array of 2-D vertex coordinates.
 * @returns `true` if the polygon is simple, `false` otherwise.
 */
export function simplePolygonQ(
  polygon:
    | P3PolygonObject
    | P3RegionObject
    | { readonly vertices: readonly (readonly number[])[] }
    | readonly (readonly number[])[]
): boolean {
  let verts: number[][];
  try {
    verts = polygonCoordinates(polygon);
  } catch {
    return false;
  }
  if (verts.length < 3 || verts[0]!.length !== 2) return false;
  const n = verts.length;
  const tol = 1e-12;
  if (Math.abs(p3PolygonSignedArea2D(verts)) <= tol) return false;

  // Reject duplicate or zero-length consecutive edges
  for (let i = 0; i < n; i++) {
    if (p3VecDist(verts[i]!, verts[(i + 1) % n]!) <= tol) return false;
  }
  // Reject non-adjacent edge intersections
  for (let i = 0; i < n; i++) {
    const a1 = verts[i]!;
    const a2 = verts[(i + 1) % n]!;
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue; // adjacent wrap edge
      const b1 = verts[j]!;
      const b2 = verts[(j + 1) % n]!;
      if (p3SegmentsIntersect2D(a1, a2, b1, b2, tol)) return false;
    }
  }
  // Reject adjacent edges that fold back onto each other (180-degree spike)
  for (let i = 0; i < n; i++) {
    const prev = verts[(i - 1 + n) % n]!;
    const cur = verts[i]!;
    const next = verts[(i + 1) % n]!;
    const e1 = p3VecSub(prev, cur);
    const e2 = p3VecSub(next, cur);
    const cross = e1[0]! * e2[1]! - e1[1]! * e2[0]!;
    const dot = p3VecDot(e1, e2);
    if (Math.abs(cross) <= tol * p3VecNorm(e1) * p3VecNorm(e2) && dot > 0) return false;
  }
  return true;
}

function segmentTriangleIntersect3D(
  p0: readonly number[],
  p1: readonly number[],
  t0: readonly number[],
  t1: readonly number[],
  t2: readonly number[],
  tol = 1e-10
): boolean {
  const dir = p3VecSub(p1, p0);
  const e1 = p3VecSub(t1, t0);
  const e2 = p3VecSub(t2, t0);
  const h = p3VecCross3(dir, e2);
  const a = p3VecDot(e1, h);
  if (Math.abs(a) < tol) return false;
  const f = 1 / a;
  const s = p3VecSub(p0, t0);
  const u = f * p3VecDot(s, h);
  if (u < -tol || u > 1 + tol) return false;
  const q = p3VecCross3(s, e1);
  const v = f * p3VecDot(dir, q);
  if (v < -tol || u + v > 1 + tol) return false;
  const t = f * p3VecDot(e2, q);
  return t > tol && t < 1 - tol;
}

function trianglesProperlyIntersect3D(
  a0: readonly number[],
  a1: readonly number[],
  a2: readonly number[],
  b0: readonly number[],
  b1: readonly number[],
  b2: readonly number[]
): boolean {
  const edgesA: [readonly number[], readonly number[]][] = [
    [a0, a1],
    [a1, a2],
    [a2, a0],
  ];
  for (const [p0, p1] of edgesA) {
    if (segmentTriangleIntersect3D(p0, p1, b0, b1, b2)) return true;
  }
  const edgesB: [readonly number[], readonly number[]][] = [
    [b0, b1],
    [b1, b2],
    [b2, b0],
  ];
  for (const [p0, p1] of edgesB) {
    if (segmentTriangleIntersect3D(p0, p1, a0, a1, a2)) return true;
  }
  return false;
}

/**
 * Test whether a 3-D polyhedron is simple: closed, connected, orientable 2-manifold (every edge
 * shared by exactly 2 faces in opposite directions), positive volume, and no self-intersecting
 * non-adjacent faces.
 *
 * @param polyhedron - Polyhedron or surface mesh object.
 * @returns `true` if the polyhedron is simple, `false` otherwise.
 */
export function simplePolyhedronQ(
  polyhedron:
    | P3PolyhedronObject
    | P3MeshObject
    | {
        readonly vertices: readonly (readonly number[])[];
        readonly faces: readonly (readonly number[])[];
      }
): boolean {
  if (!p3IsObjectRecord(polyhedron) || !Array.isArray(polyhedron['vertices'])) return false;
  let verts: number[][];
  try {
    verts = p3AssertPointList(polyhedron['vertices'], 'vertices', 4, 3);
  } catch {
    return false;
  }
  const rawFaces = Array.isArray(polyhedron['faces'])
    ? polyhedron['faces']
    : 'cells' in polyhedron &&
        p3IsObjectRecord(polyhedron.cells) &&
        Array.isArray(polyhedron.cells['2'])
      ? polyhedron.cells['2']
      : null;
  if (!rawFaces || rawFaces.length < 4) return false;

  const faces: number[][] = [];
  for (const rf of rawFaces) {
    if (!Array.isArray(rf) || rf.length < 3) return false;
    const face: number[] = [];
    for (const idx of rf) {
      if (typeof idx !== 'number' || !Number.isInteger(idx) || idx < 0 || idx >= verts.length) {
        return false;
      }
      face.push(idx);
    }
    if (new Set(face).size !== face.length) return false;
    if (p3PolygonAreaND(face.map((i) => verts[i]!)) <= 1e-12) return false;
    faces.push(face);
  }

  // Check closed orientable 2-manifold edge incidence
  const directedEdges = new Map<string, number>();
  const undirectedCounts = new Map<string, number>();
  const adj = new Map<number, Set<number>>();
  const usedVerts = new Set<number>();
  for (const f of faces) {
    const m = f.length;
    for (let i = 0; i < m; i++) {
      const u = f[i]!;
      const v = f[(i + 1) % m]!;
      usedVerts.add(u);
      usedVerts.add(v);
      const dKey = `${u}->${v}`;
      if (directedEdges.has(dKey)) return false; // inconsistent orientation or >2 faces
      directedEdges.set(dKey, 1);
      const uKey = u < v ? `${u},${v}` : `${v},${u}`;
      undirectedCounts.set(uKey, (undirectedCounts.get(uKey) ?? 0) + 1);
      if (!adj.has(u)) adj.set(u, new Set<number>());
      if (!adj.has(v)) adj.set(v, new Set<number>());
      adj.get(u)!.add(v);
      adj.get(v)!.add(u);
    }
  }
  for (const c of undirectedCounts.values()) {
    if (c !== 2) return false;
  }

  // Check connectedness
  const first = usedVerts.values().next().value;
  if (first === undefined) return false;
  const visited = new Set<number>([first]);
  const stack = [first];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    for (const nb of adj.get(cur) ?? []) {
      if (!visited.has(nb)) {
        visited.add(nb);
        stack.push(nb);
      }
    }
  }
  if (visited.size !== usedVerts.size) return false;

  // Check non-zero enclosed volume
  const stats = p3ComputePolyhedronVolumeAndArea(verts, faces);
  if (stats.volume <= 1e-12) return false;

  // Fan-triangulate faces and test non-adjacent pairs for proper 3-D intersection
  const tris: [number, number, number][] = [];
  for (const f of faces) {
    for (let i = 1; i < f.length - 1; i++) {
      tris.push([f[0]!, f[i]!, f[i + 1]!]);
    }
  }
  for (let i = 0; i < tris.length; i++) {
    const [a0, a1, a2] = tris[i]!;
    for (let j = i + 1; j < tris.length; j++) {
      const [b0, b1, b2] = tris[j]!;
      // Skip triangles that share any vertex
      if (
        a0 === b0 ||
        a0 === b1 ||
        a0 === b2 ||
        a1 === b0 ||
        a1 === b1 ||
        a1 === b2 ||
        a2 === b0 ||
        a2 === b1 ||
        a2 === b2
      ) {
        continue;
      }
      if (
        trianglesProperlyIntersect3D(
          verts[a0]!,
          verts[a1]!,
          verts[a2]!,
          verts[b0]!,
          verts[b1]!,
          verts[b2]!
        )
      ) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Generate a seeded random 2-D polygon (`'Convex'` via Valtr's algorithm or `'Simple'` via
 * radial star-polygon construction). Always uses deterministic {@link createSeededRng}.
 *
 * @param nOrSpec - Vertex count `n >= 3` or `{ type?: 'Convex' | 'Simple', vertices?: number }` (default `{ type: 'Convex', vertices: 6 }`).
 * @param options - Optional {@link P3RandomPolygonOptions} (`seed`, `radius`, `center`).
 * @returns A valid simple/convex {@link P3PolygonObject}.
 */
export function randomPolygon(
  nOrSpec?:
    | number
    | 'Convex'
    | 'Simple'
    | { readonly type?: 'Convex' | 'Simple'; readonly vertices?: number },
  options?: P3RandomPolygonOptions
): P3PolygonObject {
  let polyType: 'Convex' | 'Simple' = 'Convex';
  let n = 6;
  if (typeof nOrSpec === 'number') {
    n = p3AssertNonNegativeInt(nOrSpec, 'n');
  } else if (nOrSpec === 'Convex' || nOrSpec === 'Simple') {
    polyType = nOrSpec;
  } else if (p3IsObjectRecord(nOrSpec)) {
    if (nOrSpec['type'] === 'Simple' || nOrSpec['type'] === 'Convex') {
      polyType = nOrSpec['type'];
    }
    if (nOrSpec['vertices'] !== undefined) {
      n = p3AssertNonNegativeInt(nOrSpec['vertices'], 'vertices');
    }
  }
  if (n < 3) {
    throw new RangeError('randomPolygon requires at least 3 vertices');
  }
  const radius =
    options?.radius !== undefined ? p3AssertPositiveFinite(options.radius, 'radius') : 1;
  const center: [number, number] = options?.center
    ? [
        p3AssertFiniteNumber(options.center[0], 'center[0]'),
        p3AssertFiniteNumber(options.center[1], 'center[1]'),
      ]
    : [0, 0];
  const rng = createSeededRng(options?.seed ?? 1657);

  let verts: number[][];
  if (polyType === 'Convex') {
    // Valtr's algorithm for uniform random convex n-gon
    const xs = Array.from({ length: n }, () => rng.next()).sort((a, b) => a - b);
    const ys = Array.from({ length: n }, () => rng.next()).sort((a, b) => a - b);
    const minX = xs[0]!;
    const maxX = xs[n - 1]!;
    const minY = ys[0]!;
    const maxY = ys[n - 1]!;
    const xVec: number[] = [];
    const yVec: number[] = [];
    let lastTop = minX;
    let lastBot = minX;
    for (let i = 1; i < n - 1; i++) {
      const x = xs[i]!;
      if (rng.next() < 0.5) {
        xVec.push(x - lastTop);
        lastTop = x;
      } else {
        xVec.push(lastBot - x);
        lastBot = x;
      }
    }
    xVec.push(maxX - lastTop, lastBot - maxX);

    let lastLeft = minY;
    let lastRight = minY;
    for (let i = 1; i < n - 1; i++) {
      const y = ys[i]!;
      if (rng.next() < 0.5) {
        yVec.push(y - lastLeft);
        lastLeft = y;
      } else {
        yVec.push(lastRight - y);
        lastRight = y;
      }
    }
    yVec.push(maxY - lastLeft, lastRight - maxY);

    // Shuffle yVec using Fisher-Yates
    for (let i = yVec.length - 1; i > 0; i--) {
      const j = rng.nextInt(i + 1);
      const tmp = yVec[i]!;
      yVec[i] = yVec[j]!;
      yVec[j] = tmp;
    }

    const vecs = xVec.map((dx, i) => [dx, yVec[i]!]);
    vecs.sort((a, b) => Math.atan2(a[1]!, a[0]!) - Math.atan2(b[1]!, b[0]!));

    let curX = 0;
    let curY = 0;
    let cx = 0;
    let cy = 0;
    const raw: [number, number][] = [];
    for (const [dx, dy] of vecs) {
      raw.push([curX, curY]);
      cx += curX;
      cy += curY;
      curX += dx!;
      curY += dy!;
    }
    cx /= n;
    cy /= n;
    let maxR = 0;
    for (const [x, y] of raw) {
      maxR = Math.max(maxR, Math.hypot(x - cx, y - cy));
    }
    const scale = maxR > 0 ? radius / maxR : 1;
    verts = raw.map(([x, y]) => [center[0] + (x - cx) * scale, center[1] + (y - cy) * scale]);
  } else {
    // Simple star-shaped polygon guaranteed non-self-intersecting
    const angles = Array.from({ length: n }, (_, i) => {
      const jitter = (rng.next() - 0.5) * (0.7 * ((2 * Math.PI) / n));
      return (2 * Math.PI * i) / n + jitter;
    }).sort((a, b) => a - b);
    verts = angles.map((theta) => {
      const r = radius * (0.35 + 0.65 * rng.next());
      return [center[0] + r * Math.cos(theta), center[1] + r * Math.sin(theta)];
    });
  }

  if (p3PolygonSignedArea2D(verts) < 0) verts.reverse();
  const area = Math.abs(p3PolygonSignedArea2D(verts));
  const bounds = p3ComputePointsBounds(verts);
  return {
    _type: 'Region',
    kind: 'Polygon',
    embeddingDimension: 2,
    regionDimension: 2,
    bounded: true,
    convex: polyType === 'Convex',
    constant: true,
    contains: (pt: readonly number[]) => pt.length === 2 && p3PointInPolygon2D(pt, verts),
    bounds,
    measure: area,
    vertices: verts,
  };
}

/**
 * Generate a seeded random convex 3-D polyhedron by sampling points on a sphere via
 * {@link createSeededRng} and taking their 3-D convex hull.
 *
 * @param nVertices - Target number of sampled points (`>= 4`, default `12`).
 * @param options - Optional {@link P3RandomPolyhedronOptions} (`seed`, `radius`, `center`).
 * @returns A closed convex {@link P3PolyhedronObject}.
 */
export function randomPolyhedron(
  nVertices = 12,
  options?: P3RandomPolyhedronOptions
): P3PolyhedronObject {
  const n = p3AssertNonNegativeInt(nVertices, 'nVertices');
  if (n < 4) {
    throw new RangeError('randomPolyhedron requires at least 4 vertices');
  }
  const radius =
    options?.radius !== undefined ? p3AssertPositiveFinite(options.radius, 'radius') : 1;
  const center: [number, number, number] = options?.center
    ? [
        p3AssertFiniteNumber(options.center[0], 'center[0]'),
        p3AssertFiniteNumber(options.center[1], 'center[1]'),
        p3AssertFiniteNumber(options.center[2], 'center[2]'),
      ]
    : [0, 0, 0];
  const rng = createSeededRng(options?.seed ?? 1657);

  const pts: number[][] = [];
  for (let i = 0; i < n; i++) {
    // Uniform point on unit sphere via Marsaglia / z-theta method
    const z = 2 * rng.next() - 1;
    const phi = 2 * Math.PI * rng.next();
    const rxy = Math.sqrt(Math.max(0, 1 - z * z));
    pts.push([
      center[0] + radius * rxy * Math.cos(phi),
      center[1] + radius * rxy * Math.sin(phi),
      center[2] + radius * z,
    ]);
  }
  const hull = convexHull(pts);
  const { vertices: verts, faces: rawFaces } = p3ExtractHullMesh(pts, hull);
  let faces = rawFaces;
  const stats = p3ComputePolyhedronVolumeAndArea(verts, faces);
  if (stats.signedVolume < 0) faces = faces.map((f) => f.slice().reverse());
  const bounds = p3ComputePointsBounds(verts);

  return {
    _type: 'Region',
    kind: 'Polyhedron',
    embeddingDimension: 3,
    regionDimension: 3,
    bounded: true,
    convex: true,
    constant: true,
    contains: (pt: readonly number[]) => pt.length === 3 && p3PointInPolyhedron3D(pt, verts, faces),
    bounds,
    measure: stats.volume,
    vertices: verts,
    faces,
  };
}

/**
 * Generate the order-`n` 2-D Peano space-filling curve on `[0, 1]^2`.
 *
 * Produces `9^n` vertices (with every consecutive step orthogonal and of equal length
 * `1 / (3^n - 1)` for `n >= 1`, total length `(9^n - 1) / (3^n - 1) = 3^n + 1`).
 *
 * @param n - Non-negative integer recursion order (`0 <= n <= 5`).
 * @returns A {@link P3SpaceFillingCurveResult} containing ordered 2-D vertices and curve length.
 */
export function peanoCurve(n: number): P3SpaceFillingCurveResult {
  const order = p3AssertNonNegativeInt(n, 'n');
  if (order > 5) {
    throw new RangeError('peanoCurve order must be <= 5 to avoid excessive allocation');
  }
  if (order === 0) {
    return {
      kind: 'PeanoCurve',
      order: 0,
      points: [[0, 0]],
      closed: false,
      length: 0,
      bounds: [
        [0, 0],
        [0, 0],
      ],
    };
  }
  const gridPoints: [number, number][] = [];
  const visit = (level: number, x0: number, y0: number, fx: boolean, fy: boolean): void => {
    if (level === 0) {
      gridPoints.push([x0, y0]);
      return;
    }
    const step = Math.pow(3, level - 1);
    const seq: readonly [number, number, boolean, boolean][] = [
      [0, 0, false, false],
      [0, 1, true, false],
      [0, 2, false, false],
      [1, 2, false, true],
      [1, 1, true, true],
      [1, 0, false, true],
      [2, 0, false, false],
      [2, 1, true, false],
      [2, 2, false, false],
    ];
    for (const [cx, cy, sfx, sfy] of seq) {
      const gx = fx ? 2 - cx : cx;
      const gy = fy ? 2 - cy : cy;
      visit(level - 1, x0 + gx * step, y0 + gy * step, fx !== sfx, fy !== sfy);
    }
  };
  visit(order, 0, 0, false, false);

  const denom = Math.pow(3, order) - 1;
  const points = gridPoints.map(([x, y]) => [x / denom, y / denom]);
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    length += p3VecDist(points[i - 1]!, points[i]!);
  }
  return {
    kind: 'PeanoCurve',
    order,
    points,
    closed: false,
    length,
    bounds: p3ComputePointsBounds(points),
  };
}

/**
 * Generate the order-`n` closed 2-D Sierpinski space-filling curve normalized to `[0, 1]^2`.
 *
 * Uses the classical 4-arm recursive Sierpinski curve construction producing `4 * 4^(n-1) = 4^n`
 * vertices in a closed cycle.
 *
 * @param n - Positive integer recursion order (`1 <= n <= 7`).
 * @returns A {@link P3SpaceFillingCurveResult} containing the closed curve vertices and perimeter.
 */
export function sierpinskiCurve(n: number): P3SpaceFillingCurveResult {
  const order = p3AssertNonNegativeInt(n, 'n');
  if (order < 1 || order > 7) {
    throw new RangeError('sierpinskiCurve order must be an integer in [1, 7]');
  }
  // Recursive 4-arm turtle construction (exact integer lattice steps)
  let x = 0;
  let y = 0;
  const raw: [number, number][] = [];
  const step = (dx: number, dy: number): void => {
    x += dx;
    y += dy;
    raw.push([x, y]);
  };
  const armA = (k: number): void => {
    if (k <= 0) return;
    armA(k - 1);
    step(1, 1);
    armB(k - 1);
    step(2, 0);
    armD(k - 1);
    step(1, -1);
    armA(k - 1);
  };
  const armB = (k: number): void => {
    if (k <= 0) return;
    armB(k - 1);
    step(-1, 1);
    armC(k - 1);
    step(0, 2);
    armA(k - 1);
    step(1, 1);
    armB(k - 1);
  };
  const armC = (k: number): void => {
    if (k <= 0) return;
    armC(k - 1);
    step(-1, -1);
    armD(k - 1);
    step(-2, 0);
    armB(k - 1);
    step(-1, 1);
    armC(k - 1);
  };
  const armD = (k: number): void => {
    if (k <= 0) return;
    armD(k - 1);
    step(1, -1);
    armA(k - 1);
    step(0, -2);
    armC(k - 1);
    step(-1, -1);
    armD(k - 1);
  };

  armA(order - 1);
  step(1, 1);
  armB(order - 1);
  step(-1, 1);
  armC(order - 1);
  step(-1, -1);
  armD(order - 1);
  step(1, -1);

  const rawBounds = p3ComputePointsBounds(raw);
  const minX = rawBounds[0]![0];
  const maxX = rawBounds[0]![1];
  const minY = rawBounds[1]![0];
  const maxY = rawBounds[1]![1];
  const span = Math.max(maxX - minX, maxY - minY, 1);
  const points = raw.map(([px, py]) => [(px - minX) / span, (py - minY) / span]);

  let length = 0;
  for (let i = 0; i < points.length; i++) {
    length += p3VecDist(points[i]!, points[(i + 1) % points.length]!);
  }
  return {
    kind: 'SierpinskiCurve',
    order,
    points,
    closed: true,
    length,
    bounds: p3ComputePointsBounds(points),
  };
}

/**
 * Generate the order-`n` Sierpinski gasket mesh (`dim = 2`, `3^n` equilateral triangles of total
 * area `(3/4)^n * sqrt(3)/4`) or Sierpinski tetrahedron mesh (`dim = 3`, `4^n` regular tetrahedra
 * of total volume `(1/2)^n * sqrt(2)/12`).
 *
 * @param n - Non-negative integer subdivision order (`0 <= n <= 6`).
 * @param dim - Dimension `2` (default, Sierpinski triangle) or `3` (Sierpinski tetrahedron).
 * @returns A {@link P3MeshObject} representing the Sierpinski fractal mesh.
 */
export function sierpinskiMesh(n: number, dim: 2 | 3 = 2): P3MeshObject {
  const order = p3AssertNonNegativeInt(n, 'n');
  if (dim !== 2 && dim !== 3) {
    throw new RangeError('sierpinskiMesh dim must be 2 or 3');
  }
  if (order > 6) {
    throw new RangeError('sierpinskiMesh order must be <= 6');
  }

  const vertices: number[][] = [];
  const vertKeyMap = new Map<string, number>();
  const addVert = (p: readonly number[]): number => {
    const key = p.map((c) => c.toFixed(11)).join(',');
    const existing = vertKeyMap.get(key);
    if (existing !== undefined) return existing;
    const idx = vertices.length;
    vertices.push(p.slice());
    vertKeyMap.set(key, idx);
    return idx;
  };

  if (dim === 2) {
    let tris: [number[], number[], number[]][] = [
      [
        [0, 0],
        [1, 0],
        [0.5, Math.sqrt(3) / 2],
      ],
    ];
    for (let k = 0; k < order; k++) {
      const next: [number[], number[], number[]][] = [];
      for (const [a, b, c] of tris) {
        const ab = midpoint(a, b);
        const bc = midpoint(b, c);
        const ca = midpoint(c, a);
        next.push([a, ab, ca], [ab, b, bc], [ca, bc, c]);
      }
      tris = next;
    }
    const cells2 = tris.map(([a, b, c]) => [addVert(a), addVert(b), addVert(c)]);
    return p3BuildMeshObject(vertices, { 2: cells2 }, 'MeshRegion');
  }

  // 3-D regular unit-edge tetrahedron
  const h = Math.sqrt(2 / 3);
  let tets: [number[], number[], number[], number[]][] = [
    [
      [0, 0, 0],
      [1, 0, 0],
      [0.5, Math.sqrt(3) / 2, 0],
      [0.5, Math.sqrt(3) / 6, h],
    ],
  ];
  for (let k = 0; k < order; k++) {
    const next: [number[], number[], number[], number[]][] = [];
    for (const [a, b, c, d] of tets) {
      const ab = midpoint(a, b);
      const ac = midpoint(a, c);
      const ad = midpoint(a, d);
      const bc = midpoint(b, c);
      const bd = midpoint(b, d);
      const cd = midpoint(c, d);
      next.push([a, ab, ac, ad], [ab, b, bc, bd], [ac, bc, c, cd], [ad, bd, cd, d]);
    }
    tets = next;
  }
  const cells3 = tets.map(([a, b, c, d]) => [addVert(a), addVert(b), addVert(c), addVert(d)]);
  return p3BuildMeshObject(vertices, { 3: cells3 }, 'MeshRegion');
}

/**
 * Generate the order-`n` Menger sponge mesh (`dim = 3`, `20^n` sub-cubes triangulated into
 * tetrahedra with exact volume `(20/27)^n`) or Sierpinski carpet mesh (`dim = 2`, `8^n` sub-squares
 * with exact area `(8/9)^n`) on `[0, 1]^d`.
 *
 * @param n - Non-negative integer order (`0 <= n <= 3` for 3-D, `0 <= n <= 4` for 2-D).
 * @param dim - Dimension `2` (Sierpinski carpet) or `3` (default, Menger sponge).
 * @returns A {@link P3MeshObject} representing the Menger fractal mesh.
 */
export function mengerMesh(n: number, dim: 2 | 3 = 3): P3MeshObject {
  const order = p3AssertNonNegativeInt(n, 'n');
  if (dim !== 2 && dim !== 3) {
    throw new RangeError('mengerMesh dim must be 2 or 3');
  }
  if (dim === 3 && order > 3) {
    throw new RangeError('mengerMesh 3-D order must be <= 3');
  }
  if (dim === 2 && order > 4) {
    throw new RangeError('mengerMesh 2-D order must be <= 4');
  }

  const vertices: number[][] = [];
  const vertKeyMap = new Map<string, number>();
  const addVert = (p: readonly number[]): number => {
    const key = p.map((c) => c.toFixed(11)).join(',');
    const existing = vertKeyMap.get(key);
    if (existing !== undefined) return existing;
    const idx = vertices.length;
    vertices.push(p.slice());
    vertKeyMap.set(key, idx);
    return idx;
  };

  if (dim === 2) {
    let boxes: [number, number, number][] = [[0, 0, 1]];
    for (let k = 0; k < order; k++) {
      const next: [number, number, number][] = [];
      for (const [x, y, s] of boxes) {
        const sub = s / 3;
        for (let ix = 0; ix < 3; ix++) {
          for (let iy = 0; iy < 3; iy++) {
            if (ix === 1 && iy === 1) continue;
            next.push([x + ix * sub, y + iy * sub, sub]);
          }
        }
      }
      boxes = next;
    }
    const cells2: number[][] = [];
    for (const [x, y, s] of boxes) {
      const i0 = addVert([x, y]);
      const i1 = addVert([x + s, y]);
      const i2 = addVert([x + s, y + s]);
      const i3 = addVert([x, y + s]);
      cells2.push([i0, i1, i2, i3]);
    }
    return p3BuildMeshObject(vertices, { 2: cells2 }, 'MeshRegion');
  }

  // 3-D Menger sponge: each sub-cube split into 5 non-overlapping tetrahedra (exact cube volume)
  let cubes: [number, number, number, number][] = [[0, 0, 0, 1]];
  for (let k = 0; k < order; k++) {
    const next: [number, number, number, number][] = [];
    for (const [x, y, z, s] of cubes) {
      const sub = s / 3;
      for (let ix = 0; ix < 3; ix++) {
        for (let iy = 0; iy < 3; iy++) {
          for (let iz = 0; iz < 3; iz++) {
            const centerCount = (ix === 1 ? 1 : 0) + (iy === 1 ? 1 : 0) + (iz === 1 ? 1 : 0);
            if (centerCount >= 2) continue;
            next.push([x + ix * sub, y + iy * sub, z + iz * sub, sub]);
          }
        }
      }
    }
    cubes = next;
  }

  const cells3: number[][] = [];
  for (const [x, y, z, s] of cubes) {
    const v000 = addVert([x, y, z]);
    const v100 = addVert([x + s, y, z]);
    const v110 = addVert([x + s, y + s, z]);
    const v010 = addVert([x, y + s, z]);
    const v001 = addVert([x, y, z + s]);
    const v101 = addVert([x + s, y, z + s]);
    const v111 = addVert([x + s, y + s, z + s]);
    const v011 = addVert([x, y + s, z + s]);
    // 5-tetrahedron exact partition of cube
    cells3.push(
      [v000, v100, v110, v101],
      [v000, v110, v010, v011],
      [v000, v001, v101, v011],
      [v111, v110, v101, v011],
      [v000, v110, v101, v011]
    );
  }
  return p3BuildMeshObject(vertices, { 3: cells3 }, 'MeshRegion');
}

/** Internal helper re-export for 2-D triangulation of simple polygons. */
export function triangulateSimplePolygon2D(
  vertices: readonly (readonly number[])[]
): [number, number, number][] {
  return earClipping(vertices);
}

/** Internal helper checking if an object is a P3RegionObject (re-exported cleanly). */
export { isP3RegionObject, p3VecNormSq };
