/**
 * Region algebra, predicates, conversions, morphological operations, distances,
 * geometric moments, moment of inertia, geometric fitting, and geodesic shortest
 * curve distance (parity issue #1657, part 3/4).
 *
 * Exact analytical formulas are used for convex primitives, rectangles, balls,
 * disks, spheres, polygons, polyhedra, and meshes. General implicit or composite
 * regions fall back to deterministic numeric quadrature/sampling with documented
 * tolerances.
 *
 * @packageDocumentation
 */

import { convexHull } from '../hulls-tessellation/hull.js';
import { procrustes } from '../hulls-tessellation/point-sets.js';
import { hausdorffDistance } from '../polygons-predicates/curves.js';
import { earClipping, minkowskiSum } from '../polygons-predicates/polygon-ops.js';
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
  p3ExtractCellsByDimension,
  p3ExtractHullMesh,
  isP3RegionObject,
  p3PointInPolygon2D,
  p3PointInPolyhedron3D,
  p3PolygonSignedArea2D,
  p3SegmentsIntersect2D,
  p3SolveLinearSystem,
  p3VecAdd,
  p3VecCross3,
  p3VecDist,
  p3VecDistSq,
  p3VecDot,
  p3VecNorm,
  p3VecScale,
  p3VecSub,
  type P3MeshObject,
  type P3PolygonObject,
  type P3PolyhedronObject,
  type P3RegionObject,
} from './p3-shared.js';
import { parametricRegion, rectangle, shellRegion } from './p3-primitives-polyhedra.js';

/** Callable membership predicate returned by {@link regionMemberFunction}. */
export interface P3RegionMemberFn {
  (point: readonly number[]): boolean;
  readonly _type: 'RegionMemberFunction';
  readonly region: P3RegionObject;
  readonly evaluateMany: (points: readonly (readonly number[])[]) => boolean[];
}

/** Callable distance evaluator returned by {@link regionDistanceFunction}. */
export interface P3RegionDistanceFn {
  (point: readonly number[]): number;
  readonly _type: 'RegionDistanceFunction';
  readonly region: P3RegionObject;
  readonly evaluateMany: (points: readonly (readonly number[])[]) => number[];
}

/** Callable nearest-point evaluator returned by {@link regionNearestFunction}. */
export interface P3RegionNearestFn {
  (point: readonly number[]): number[];
  readonly _type: 'RegionNearestFunction';
  readonly region: P3RegionObject;
  readonly evaluateMany: (points: readonly (readonly number[])[]) => number[][];
}

/** Options for numeric region comparison and distance queries. */
export interface P3RegionNumericOptions {
  readonly tolerance?: number;
  readonly samples?: number;
}

/** Options for {@link momentOfInertia}. */
export interface P3MomentOfInertiaOptions {
  readonly density?: number;
  readonly samples?: number;
}

/** Supported target types for {@link regionConvert}. */
export type P3RegionConvertTarget =
  'Mesh' | 'BoundaryMesh' | 'Implicit' | 'Parametric' | 'Polygon' | 'Polyhedron';

/** Supported primitive shapes for {@link regionFit}. */
export type P3RegionFitShape =
  'Line' | 'Plane' | 'Circle' | 'Sphere' | 'Disk' | 'Ball' | 'Rectangle';

/** Result returned by {@link regionFit}. */
export interface P3RegionFitResult {
  readonly shape: P3RegionFitShape;
  readonly region: P3RegionObject;
  readonly rmse: number;
  readonly maxResidual: number;
  readonly parameters: Readonly<Record<string, unknown>>;
}

// 6-point Gauss-Legendre nodes/weights on [0, 1] (exact up to degree 11)
const GL6_U: readonly number[] = [
  0.03376524289842399, 0.16939530676686776, 0.3806904069584015, 0.6193095930415985,
  0.8306046932331322, 0.966234757101576,
];
const GL6_W: readonly number[] = [
  0.08566224618958516, 0.1803807865240693, 0.23395696728634552, 0.23395696728634552,
  0.1803807865240693, 0.08566224618958516,
];

/** Deterministic Halton sequence value in `(0, 1)` for quasi-Monte-Carlo sampling. */
function halton(index: number, base: number): number {
  let result = 0;
  let f = 1 / base;
  let i = index;
  while (i > 0) {
    result += f * (i % base);
    i = Math.floor(i / base);
    f /= base;
  }
  return result;
}

const HALTON_PRIMES: readonly number[] = [2, 3, 5, 7, 11, 13, 17, 19];

function sampleBoxDeterministic(
  bounds: readonly (readonly [number, number])[],
  count: number
): number[][] {
  const d = bounds.length;
  const pts: number[][] = [];
  for (let i = 1; i <= count; i++) {
    const p = new Array<number>(d);
    for (let k = 0; k < d; k++) {
      const [lo, hi] = bounds[k]!;
      const prime = HALTON_PRIMES[k % HALTON_PRIMES.length]!;
      p[k] = lo + (hi - lo) * halton(i, prime);
    }
    pts.push(p);
  }
  return pts;
}

function getBoxCorners(bounds: readonly (readonly [number, number])[]): number[][] {
  const d = bounds.length;
  const total = 1 << Math.min(d, 6);
  const corners: number[][] = [];
  for (let mask = 0; mask < total; mask++) {
    const pt = new Array<number>(d);
    for (let k = 0; k < d; k++) {
      const [lo, hi] = bounds[k]!;
      pt[k] = (mask & (1 << k)) !== 0 ? hi : lo;
    }
    corners.push(pt);
  }
  return corners;
}

function sampleRegionBoundaryPoints(region: P3RegionObject, count = 64): number[][] {
  if (region.sampleBoundary) {
    return region.sampleBoundary(count);
  }
  const d = region.embeddingDimension;
  // Circle / Disk / Sphere / Ball
  if (region.center && typeof region.radius === 'number') {
    const c = region.center;
    const r = region.radius;
    if (d === 2) {
      const pts: number[][] = [];
      for (let i = 0; i < count; i++) {
        const theta = (2 * Math.PI * i) / count;
        pts.push([c[0]! + r * Math.cos(theta), c[1]! + r * Math.sin(theta)]);
      }
      return pts;
    }
    if (d === 3) {
      // Deterministic Fibonacci sphere lattice
      const pts: number[][] = [];
      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < count; i++) {
        const y = 1 - (2 * (i + 0.5)) / count;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = golden * i;
        pts.push([
          c[0]! + r * rad * Math.cos(theta),
          c[1]! + r * y,
          c[2]! + r * rad * Math.sin(theta),
        ]);
      }
      return pts;
    }
  }
  // Rectangle
  if (region.kind === 'Rectangle' && region.mins && region.maxes) {
    const corners = getBoxCorners(region.bounds);
    if (d === 2) {
      const [x0, y0] = [region.mins[0]!, region.mins[1]!];
      const [x1, y1] = [region.maxes[0]!, region.maxes[1]!];
      const ring: [number, number][] = [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ];
      const perEdge = Math.max(2, Math.floor(count / 4));
      const pts: number[][] = [];
      for (let e = 0; e < 4; e++) {
        const a = ring[e]!;
        const b = ring[(e + 1) % 4]!;
        for (let i = 0; i < perEdge; i++) {
          const t = i / perEdge;
          pts.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
        }
      }
      return pts;
    }
    return corners;
  }
  // 2-D Polygon / Parallelogram
  if (region.vertices && region.vertices.length >= 3 && d === 2 && !region.faces?.length) {
    const verts = region.vertices;
    const n = verts.length;
    const perEdge = Math.max(2, Math.ceil(count / n));
    const pts: number[][] = [];
    for (let i = 0; i < n; i++) {
      const a = verts[i]!;
      const b = verts[(i + 1) % n]!;
      for (let s = 0; s < perEdge; s++) {
        const t = s / perEdge;
        pts.push([a[0]! + t * (b[0]! - a[0]!), a[1]! + t * (b[1]! - a[1]!)]);
      }
    }
    return pts;
  }
  // Polyhedron / Mesh with faces
  const faces = region.faces ?? region.cells?.[2];
  if (region.vertices && faces && faces.length > 0) {
    const pts: number[][] = region.vertices.map((v) => v.slice());
    for (const f of faces) {
      if (f.length < 3) continue;
      const sum = new Array<number>(d).fill(0);
      for (const idx of f) {
        const v = region.vertices[idx]!;
        for (let k = 0; k < d; k++) sum[k] = sum[k]! + v[k]!;
      }
      pts.push(sum.map((s) => s / f.length));
    }
    return pts;
  }
  if (region.vertices && region.vertices.length > 0) {
    return region.vertices.map((v) => v.slice());
  }
  // General bounded region: filter deterministic Halton points inside region
  const boxSamples = sampleBoxDeterministic(region.bounds, Math.max(count * 8, 256));
  const inside = boxSamples.filter((p) => region.contains(p));
  return inside.length > 0 ? inside.slice(0, count) : getBoxCorners(region.bounds);
}

function exactNearestAndDistance(
  region: P3RegionObject,
  point: readonly number[]
): { point: number[]; distance: number } {
  const d = region.embeddingDimension;
  const pt = p3AssertPoint(point, 'point', d);

  if (region.nearestPoint) {
    const np = region.nearestPoint(pt);
    return { point: np, distance: p3VecDist(pt, np) };
  }
  if (region.kind === 'Rectangle' && region.mins && region.maxes) {
    const np = pt.map((c, i) => Math.max(region.mins![i]!, Math.min(region.maxes![i]!, c)));
    return { point: np, distance: p3VecDist(pt, np) };
  }
  if (region.center && typeof region.radius === 'number') {
    const c = region.center;
    const r = region.radius;
    const diff = p3VecSub(pt, c);
    const distC = p3VecNorm(diff);
    const isSolid = region.regionDimension === d;
    if (isSolid && distC <= r) {
      return { point: pt.slice(), distance: 0 };
    }
    if (distC <= 1e-15) {
      const fallback = c.slice();
      fallback[0] = fallback[0]! + r;
      return { point: fallback, distance: r };
    }
    const np = p3VecAdd(c, p3VecScale(diff, r / distC));
    return { point: np, distance: Math.abs(distC - r) };
  }
  if (region.contains(pt)) {
    return { point: pt.slice(), distance: 0 };
  }

  // Polyhedron / Mesh with faces
  const faces = region.faces ?? region.cells?.[2];
  if (region.vertices && faces && faces.length > 0) {
    let bestPt = region.vertices[0]!.slice();
    let bestDist = Infinity;
    for (const f of faces) {
      if (f.length < 3) continue;
      const v0 = region.vertices[f[0]!]!;
      for (let i = 1; i < f.length - 1; i++) {
        const cand = p3ClosestPointOnTriangle(
          pt,
          v0,
          region.vertices[f[i]!]!,
          region.vertices[f[i + 1]!]!
        );
        if (cand.distance < bestDist) {
          bestDist = cand.distance;
          bestPt = cand.point;
        }
      }
    }
    return { point: bestPt, distance: bestDist };
  }
  // 2-D Polygon / Parallelogram edges
  if (region.vertices && region.vertices.length >= 2) {
    const verts = region.vertices;
    let bestPt = verts[0]!.slice();
    let bestDist = Infinity;
    for (let i = 0; i < verts.length; i++) {
      const a = verts[i]!;
      const b = verts[(i + 1) % verts.length]!;
      const cand = p3ClosestPointOnSegment(pt, a, b);
      if (cand.distance < bestDist) {
        bestDist = cand.distance;
        bestPt = cand.point;
      }
    }
    return { point: bestPt, distance: bestDist };
  }

  // General region fallback: nearest sampled boundary/interior point + bisection toward pt
  const samples = sampleRegionBoundaryPoints(region, 256);
  let bestPt = samples[0]!.slice();
  let bestDist = Infinity;
  for (const s of samples) {
    const dist = p3VecDist(pt, s);
    if (dist < bestDist) {
      bestDist = dist;
      bestPt = s.slice();
    }
  }
  // Refine along segment [bestPt, pt] using binary search if bestPt is inside
  if (region.contains(bestPt)) {
    let lo = 0;
    let hi = 1;
    for (let iter = 0; iter < 30; iter++) {
      const mid = 0.5 * (lo + hi);
      const probe = bestPt.map((v, k) => v + mid * (pt[k]! - v));
      if (region.contains(probe)) lo = mid;
      else hi = mid;
    }
    bestPt = bestPt.map((v, k) => v + lo * (pt[k]! - v));
    bestDist = p3VecDist(pt, bestPt);
  }
  return { point: bestPt, distance: bestDist };
}

/**
 * Test whether a value is a valid MathTS Region object.
 *
 * @param value - Value to test.
 * @returns `true` if `value` satisfies the Region structural contract, `false` otherwise.
 */
export function regionQ(value: unknown): boolean {
  return isP3RegionObject(value);
}

/**
 * Return the embedding Euclidean dimension `d` of a region.
 *
 * @param region - Valid region object.
 * @returns Non-negative integer embedding dimension.
 */
export function regionEmbeddingDimension(region: P3RegionObject): number {
  return p3AssertRegion(region, 'region').embeddingDimension;
}

/**
 * Return the axis-aligned bounding box `[[min_0, max_0], ...]` of a region.
 *
 * @param region - Valid region object.
 * @returns Array of `[min, max]` coordinate bounds.
 */
export function regionBounds(region: P3RegionObject): [number, number][] {
  const reg = p3AssertRegion(region, 'region');
  return reg.bounds.map(([lo, hi]) => [lo, hi]);
}

/**
 * Return the topological boundary `∂R` of a region as a region of dimension `regionDimension - 1`.
 *
 * @param region - Valid region object.
 * @returns A {@link P3RegionObject} representing the boundary of `region`.
 */
export function regionBoundary(region: P3RegionObject): P3RegionObject {
  const reg = p3AssertRegion(region, 'region');
  const shell = shellRegion(reg, 0);
  return {
    ...shell,
    kind: 'RegionBoundary',
  };
}

/**
 * Convert a region to another geometric representation (`'Mesh'`, `'BoundaryMesh'`, `'Implicit'`,
 * `'Parametric'`, `'Polygon'`, or `'Polyhedron'`).
 *
 * @param region - Source region object.
 * @param targetType - Target {@link P3RegionConvertTarget}.
 * @param options - Optional discretization `{ resolution }` (default `16`).
 * @returns The converted {@link P3RegionObject}.
 */
export function regionConvert(
  region: P3RegionObject,
  targetType: 'Mesh' | 'BoundaryMesh',
  options?: { readonly resolution?: number }
): P3MeshObject;
export function regionConvert(
  region: P3RegionObject,
  targetType: 'Polygon',
  options?: { readonly resolution?: number }
): P3PolygonObject;
export function regionConvert(
  region: P3RegionObject,
  targetType: 'Polyhedron',
  options?: { readonly resolution?: number }
): P3PolyhedronObject;
export function regionConvert(
  region: P3RegionObject,
  targetType: P3RegionConvertTarget,
  options?: { readonly resolution?: number }
): P3RegionObject;
export function regionConvert(
  region: P3RegionObject,
  targetType: P3RegionConvertTarget,
  options?: { readonly resolution?: number }
): P3RegionObject {
  const reg = p3AssertRegion(region, 'region');
  const res = options?.resolution ?? 16;
  if (!Number.isInteger(res) || res < 3) {
    throw new RangeError('resolution must be an integer >= 3');
  }

  if (targetType === 'Implicit') {
    return {
      _type: 'Region',
      kind: 'ImplicitRegion',
      embeddingDimension: reg.embeddingDimension,
      regionDimension: reg.regionDimension,
      bounded: reg.bounded,
      convex: reg.convex,
      constant: reg.constant,
      contains: reg.contains,
      bounds: reg.bounds.map(([a, b]) => [a, b]),
      measure: reg.measure,
    };
  }

  if (targetType === 'Parametric') {
    if (reg.kind === 'Rectangle' && reg.mins && reg.maxes) {
      const mins = reg.mins.slice();
      const spans = reg.maxes.map((hi, i) => hi - mins[i]!);
      return parametricRegion(
        (u) => u.map((t, i) => mins[i]! + t * spans[i]!),
        mins.map((): [number, number] => [0, 1])
      );
    }
    if (reg.center && typeof reg.radius === 'number' && reg.embeddingDimension === 2) {
      const [cx, cy] = [reg.center[0]!, reg.center[1]!];
      const r = reg.radius;
      if (reg.regionDimension === 1) {
        return parametricRegion(
          ([t]) => [cx + r * Math.cos(t!), cy + r * Math.sin(t!)],
          [[0, 2 * Math.PI]]
        );
      }
      return parametricRegion(
        ([rho, t]) => [cx + rho! * Math.cos(t!), cy + rho! * Math.sin(t!)],
        [
          [0, r],
          [0, 2 * Math.PI],
        ]
      );
    }
    return {
      ...reg,
      kind: 'ParametricRegion',
    };
  }

  if (targetType === 'Polygon') {
    if (reg.embeddingDimension !== 2) {
      throw new RangeError('Cannot convert non-2D region to Polygon');
    }
    const pts =
      reg.vertices && reg.vertices.length >= 3
        ? reg.vertices.map((v) => v.slice())
        : sampleRegionBoundaryPoints(reg, res);
    const ring = p3PolygonSignedArea2D(pts) < 0 ? pts.slice().reverse() : pts;
    return {
      _type: 'Region',
      kind: 'Polygon',
      embeddingDimension: 2,
      regionDimension: 2,
      bounded: true,
      convex: reg.convex,
      constant: true,
      contains: (pt: readonly number[]) => pt.length === 2 && p3PointInPolygon2D(pt, ring),
      bounds: p3ComputePointsBounds(ring),
      measure: Math.abs(p3PolygonSignedArea2D(ring)),
      vertices: ring,
    };
  }

  if (targetType === 'Polyhedron') {
    if (reg.embeddingDimension !== 3) {
      throw new RangeError('Cannot convert non-3D region to Polyhedron');
    }
    if (reg.vertices && reg.faces && reg.faces.length >= 4) {
      return {
        ...reg,
        kind: 'Polyhedron',
        vertices: reg.vertices.map((v) => v.slice()),
        faces: reg.faces.map((f) => f.slice()),
      };
    }
    const pts = sampleRegionBoundaryPoints(reg, Math.max(res * 2, 24));
    const hull = convexHull(pts);
    const { vertices: verts, faces: rawFaces } = p3ExtractHullMesh(pts, hull);
    let faces = rawFaces;
    const stats = p3ComputePolyhedronVolumeAndArea(verts, faces);
    if (stats.signedVolume < 0) faces = faces.map((f) => f.slice().reverse());
    return {
      _type: 'Region',
      kind: 'Polyhedron',
      embeddingDimension: 3,
      regionDimension: 3,
      bounded: true,
      convex: true,
      constant: true,
      contains: (pt: readonly number[]) =>
        pt.length === 3 && p3PointInPolyhedron3D(pt, verts, faces),
      bounds: p3ComputePointsBounds(verts),
      measure: stats.volume,
      vertices: verts,
      faces,
    };
  }

  if (targetType === 'Mesh' || targetType === 'BoundaryMesh') {
    const kind: 'MeshRegion' | 'BoundaryMeshRegion' =
      targetType === 'BoundaryMesh' ? 'BoundaryMeshRegion' : 'MeshRegion';
    if (reg.embeddingDimension === 2) {
      const poly = regionConvert(reg, 'Polygon', { resolution: res });
      const verts = (poly.vertices ?? []).map((v) => v.slice());
      if (targetType === 'BoundaryMesh') {
        const edges = verts.map((_, i) => [i, (i + 1) % verts.length]);
        return p3BuildMeshObject(verts, { 1: edges }, kind);
      }
      const tris = earClipping(verts).map(([a, b, c]) => [a, b, c]);
      return p3BuildMeshObject(verts, { 2: tris }, kind);
    }
    if (reg.embeddingDimension === 3) {
      const polyh = regionConvert(reg, 'Polyhedron', { resolution: res });
      const verts = (polyh.vertices ?? []).map((v) => v.slice());
      const faces = (polyh.faces ?? []).map((f) => f.slice());
      return p3BuildMeshObject(verts, { 2: faces }, kind);
    }
    throw new RangeError(
      `Mesh conversion supports 2-D and 3-D regions, got ${reg.embeddingDimension}-D`
    );
  }

  throw new RangeError(`Unsupported regionConvert targetType: ${String(targetType)}`);
}

/**
 * Compile a reusable membership predicate function for a region.
 *
 * @param region - Target region object.
 * @returns A callable {@link P3RegionMemberFn}.
 */
export function regionMemberFunction(region: P3RegionObject): P3RegionMemberFn {
  const reg = p3AssertRegion(region, 'region');
  const d = reg.embeddingDimension;
  const fn = (point: readonly number[]): boolean => {
    const pt = p3AssertPoint(point, 'point', d);
    return reg.contains(pt);
  };
  return Object.assign(fn, {
    _type: 'RegionMemberFunction' as const,
    region: reg,
    evaluateMany: (points: readonly (readonly number[])[]): boolean[] => {
      const pts = p3AssertPointList(points, 'points', 0, d);
      return pts.map((p) => reg.contains(p));
    },
  });
}

/**
 * Compile a reusable Euclidean distance-to-region evaluator function.
 *
 * @param region - Target region object.
 * @returns A callable {@link P3RegionDistanceFn} returning `0` inside `region` and exact/refined distance outside.
 */
export function regionDistanceFunction(region: P3RegionObject): P3RegionDistanceFn {
  const reg = p3AssertRegion(region, 'region');
  const d = reg.embeddingDimension;
  const fn = (point: readonly number[]): number => {
    const pt = p3AssertPoint(point, 'point', d);
    if (reg.distanceTo) return reg.distanceTo(pt);
    return exactNearestAndDistance(reg, pt).distance;
  };
  return Object.assign(fn, {
    _type: 'RegionDistanceFunction' as const,
    region: reg,
    evaluateMany: (points: readonly (readonly number[])[]): number[] => {
      const pts = p3AssertPointList(points, 'points', 0, d);
      return pts.map((p) => fn(p));
    },
  });
}

/**
 * Compile a reusable nearest-point-in-region evaluator function.
 *
 * @param region - Target region object.
 * @returns A callable {@link P3RegionNearestFn} returning the closest point in `region`.
 */
export function regionNearestFunction(region: P3RegionObject): P3RegionNearestFn {
  const reg = p3AssertRegion(region, 'region');
  const d = reg.embeddingDimension;
  const fn = (point: readonly number[]): number[] => {
    const pt = p3AssertPoint(point, 'point', d);
    return exactNearestAndDistance(reg, pt).point;
  };
  return Object.assign(fn, {
    _type: 'RegionNearestFunction' as const,
    region: reg,
    evaluateMany: (points: readonly (readonly number[])[]): number[][] => {
      const pts = p3AssertPointList(points, 'points', 0, d);
      return pts.map((p) => fn(p));
    },
  });
}

/**
 * Compute the morphological dilation `R ⊕ B_r` (by scalar radius `r >= 0`) or Minkowski sum
 * `R1 ⊕ R2` (when a second convex 2-D polygon or rectangle region is supplied).
 *
 * @param region - Base region.
 * @param radiusOrStructuring - Non-negative scalar dilation radius or structuring region.
 * @returns A {@link P3RegionObject} representing the dilated region.
 */
export function regionDilation(
  region: P3RegionObject,
  radiusOrStructuring: number | P3RegionObject
): P3RegionObject {
  const reg = p3AssertRegion(region, 'region');
  const d = reg.embeddingDimension;

  if (typeof radiusOrStructuring === 'number') {
    const r = p3AssertFiniteNumber(radiusOrStructuring, 'radius');
    if (r < 0) throw new RangeError('dilation radius must be non-negative');
    if (r === 0) return reg;

    // Exact ball/disk dilation
    if (reg.center && typeof reg.radius === 'number') {
      const newR = reg.radius + r;
      const c = reg.center;
      const measure =
        d === 2
          ? Math.PI * newR * newR
          : d === 3
            ? (4 / 3) * Math.PI * newR * newR * newR
            : reg.measure;
      return {
        _type: 'Region',
        kind: 'RegionDilation',
        embeddingDimension: d,
        regionDimension: d,
        bounded: true,
        convex: true,
        constant: true,
        contains: (pt: readonly number[]) => pt.length === d && p3VecDist(pt, c) <= newR + 1e-11,
        bounds: c.map((v): [number, number] => [v - newR, v + newR]),
        measure,
        center: c.slice(),
        radius: newR,
      };
    }

    // Exact distance-based dilation with exact rounded-box measure for rectangles
    const distFn = regionDistanceFunction(reg);
    const bounds: [number, number][] = reg.bounds.map(([lo, hi]) => [lo - r, hi + r]);
    let measure = reg.measure;
    if (reg.kind === 'Rectangle' && reg.mins && reg.maxes) {
      if (d === 2) {
        const w = reg.maxes[0]! - reg.mins[0]!;
        const h = reg.maxes[1]! - reg.mins[1]!;
        measure = w * h + 2 * (w + h) * r + Math.PI * r * r;
      } else if (d === 3) {
        const w = reg.maxes[0]! - reg.mins[0]!;
        const h = reg.maxes[1]! - reg.mins[1]!;
        const depth = reg.maxes[2]! - reg.mins[2]!;
        measure =
          w * h * depth +
          2 * (w * h + h * depth + depth * w) * r +
          Math.PI * (w + h + depth) * r * r +
          (4 / 3) * Math.PI * r * r * r;
      }
    } else if (reg.bounded) {
      const boxSamples = sampleBoxDeterministic(bounds, 2000);
      let hits = 0;
      for (const p of boxSamples) {
        if (distFn(p) <= r + 1e-11) hits++;
      }
      const boxVol = bounds.reduce((acc, [lo, hi]) => acc * Math.max(0, hi - lo), 1);
      measure = (hits / boxSamples.length) * boxVol;
    }

    return {
      _type: 'Region',
      kind: 'RegionDilation',
      embeddingDimension: d,
      regionDimension: d,
      bounded: reg.bounded,
      convex: reg.convex,
      constant: reg.constant,
      contains: (pt: readonly number[]) => pt.length === d && distFn(pt) <= r + 1e-11,
      bounds,
      measure,
      distanceTo: (pt: readonly number[]) => Math.max(0, distFn(pt) - r),
    };
  }

  // Minkowski sum of two regions
  const s = p3AssertRegion(radiusOrStructuring, 'structuring');
  if (s.embeddingDimension !== d) {
    throw new RangeError('regionDilation regions must have identical embedding dimensions');
  }
  if (
    reg.kind === 'Rectangle' &&
    s.kind === 'Rectangle' &&
    reg.mins &&
    reg.maxes &&
    s.mins &&
    s.maxes
  ) {
    const newMin = reg.mins.map((v, i) => v + s.mins![i]!);
    const newMax = reg.maxes.map((v, i) => v + s.maxes![i]!);
    return rectangle(newMin, newMax);
  }
  if (d === 2 && reg.vertices && s.vertices && reg.convex && s.convex) {
    const summed = minkowskiSum(reg.vertices, s.vertices).map((p) => p.slice());
    return {
      _type: 'Region',
      kind: 'Polygon',
      embeddingDimension: 2,
      regionDimension: 2,
      bounded: true,
      convex: true,
      constant: true,
      contains: (pt: readonly number[]) => pt.length === 2 && p3PointInPolygon2D(pt, summed),
      bounds: p3ComputePointsBounds(summed),
      measure: Math.abs(p3PolygonSignedArea2D(summed)),
      vertices: summed,
    };
  }
  const bounds: [number, number][] = reg.bounds.map(([a0, a1], i) => [
    a0 + s.bounds[i]![0],
    a1 + s.bounds[i]![1],
  ]);
  const sSamples = sampleRegionBoundaryPoints(s, 32);
  return {
    _type: 'Region',
    kind: 'RegionDilation',
    embeddingDimension: d,
    regionDimension: d,
    bounded: reg.bounded && s.bounded,
    convex: reg.convex && s.convex,
    constant: reg.constant && s.constant,
    contains: (pt: readonly number[]) => {
      if (pt.length !== d) return false;
      for (const offset of sSamples) {
        if (reg.contains(p3VecSub(pt, offset))) return true;
      }
      return false;
    },
    bounds,
    measure: reg.measure,
  };
}

/**
 * Compute the morphological erosion `R ⊖ B_r` of a region by scalar radius `r >= 0`
 * (or rectangle structuring element).
 *
 * @param region - Base region.
 * @param radiusOrStructuring - Non-negative scalar erosion radius or structuring region.
 * @returns A {@link P3RegionObject} representing the eroded region (possibly empty if over-eroded).
 */
export function regionErosion(
  region: P3RegionObject,
  radiusOrStructuring: number | P3RegionObject
): P3RegionObject {
  const reg = p3AssertRegion(region, 'region');
  const d = reg.embeddingDimension;

  if (typeof radiusOrStructuring === 'number') {
    const r = p3AssertFiniteNumber(radiusOrStructuring, 'radius');
    if (r < 0) throw new RangeError('erosion radius must be non-negative');
    if (r === 0) return reg;

    // Exact rectangle erosion
    if (reg.kind === 'Rectangle' && reg.mins && reg.maxes) {
      const newMin = reg.mins.map((v) => v + r);
      const newMax = reg.maxes.map((v) => v - r);
      const empty = newMin.some((lo, i) => lo > newMax[i]! + 1e-12);
      if (empty) {
        return {
          _type: 'Region',
          kind: 'EmptyRegion',
          embeddingDimension: d,
          regionDimension: -1,
          bounded: true,
          convex: true,
          constant: true,
          contains: () => false,
          bounds: Array.from({ length: d }, (): [number, number] => [Infinity, -Infinity]),
          measure: 0,
        };
      }
      return rectangle(newMin, newMax);
    }

    // Exact ball/disk erosion
    if (reg.center && typeof reg.radius === 'number' && reg.regionDimension === d) {
      const newR = reg.radius - r;
      if (newR < -1e-12) {
        return {
          _type: 'Region',
          kind: 'EmptyRegion',
          embeddingDimension: d,
          regionDimension: -1,
          bounded: true,
          convex: true,
          constant: true,
          contains: () => false,
          bounds: Array.from({ length: d }, (): [number, number] => [Infinity, -Infinity]),
          measure: 0,
        };
      }
      const clampedR = Math.max(0, newR);
      const c = reg.center;
      const measure =
        d === 2
          ? Math.PI * clampedR * clampedR
          : d === 3
            ? (4 / 3) * Math.PI * clampedR * clampedR * clampedR
            : 0;
      return {
        _type: 'Region',
        kind: 'RegionErosion',
        embeddingDimension: d,
        regionDimension: clampedR > 0 ? d : 0,
        bounded: true,
        convex: true,
        constant: true,
        contains: (pt: readonly number[]) =>
          pt.length === d && p3VecDist(pt, c) <= clampedR + 1e-11,
        bounds: c.map((v): [number, number] => [v - clampedR, v + clampedR]),
        measure,
        center: c.slice(),
        radius: clampedR,
      };
    }

    // General region: point is in R and distance to boundary(R) >= r
    const boundary = regionBoundary(reg);
    const bDist = regionDistanceFunction(boundary);
    const bounds: [number, number][] = reg.bounds.map(([lo, hi]) => [
      Math.min(lo + r, 0.5 * (lo + hi)),
      Math.max(hi - r, 0.5 * (lo + hi)),
    ]);
    const contains = (pt: readonly number[]): boolean =>
      pt.length === d && reg.contains(pt) && bDist(pt) >= r - 1e-9;

    const samples = sampleBoxDeterministic(bounds, 1600);
    let hits = 0;
    for (const p of samples) {
      if (contains(p)) hits++;
    }
    const boxVol = bounds.reduce((acc, [lo, hi]) => acc * Math.max(0, hi - lo), 1);
    return {
      _type: 'Region',
      kind: 'RegionErosion',
      embeddingDimension: d,
      regionDimension: hits > 0 ? d : -1,
      bounded: reg.bounded,
      convex: reg.convex,
      constant: reg.constant,
      contains,
      bounds,
      measure: (hits / samples.length) * boxVol,
    };
  }

  // Erosion by a structuring region: x in R ⊖ S iff x + S ⊆ R
  const s = p3AssertRegion(radiusOrStructuring, 'structuring');
  if (s.embeddingDimension !== d) {
    throw new RangeError('regionErosion regions must have identical embedding dimensions');
  }
  if (
    reg.kind === 'Rectangle' &&
    s.kind === 'Rectangle' &&
    reg.mins &&
    reg.maxes &&
    s.mins &&
    s.maxes
  ) {
    const newMin = reg.mins.map((v, i) => v - s.mins![i]!);
    const newMax = reg.maxes.map((v, i) => v - s.maxes![i]!);
    if (newMin.some((lo, i) => lo > newMax[i]! + 1e-12)) {
      return {
        _type: 'Region',
        kind: 'EmptyRegion',
        embeddingDimension: d,
        regionDimension: -1,
        bounded: true,
        convex: true,
        constant: true,
        contains: () => false,
        bounds: Array.from({ length: d }, (): [number, number] => [Infinity, -Infinity]),
        measure: 0,
      };
    }
    return rectangle(newMin, newMax);
  }
  const sSamples = sampleRegionBoundaryPoints(s, 32);
  const bounds: [number, number][] = reg.bounds.map(([a0, a1], i) => [
    a0 - s.bounds[i]![0],
    a1 - s.bounds[i]![1],
  ]);
  const contains = (pt: readonly number[]): boolean => {
    if (pt.length !== d) return false;
    for (const offset of sSamples) {
      if (!reg.contains(p3VecAdd(pt, offset))) return false;
    }
    return true;
  };
  return {
    _type: 'Region',
    kind: 'RegionErosion',
    embeddingDimension: d,
    regionDimension: d,
    bounded: reg.bounded,
    convex: reg.convex,
    constant: reg.constant && s.constant,
    contains,
    bounds,
    measure: 0,
  };
}

/**
 * Construct the exact Cartesian product `R1 × R2` in `R^(d1 + d2)`.
 *
 * @param r1 - First region.
 * @param r2 - Second region.
 * @returns A {@link P3RegionObject} whose measure is `r1.measure * r2.measure`.
 */
export function regionProduct(r1: P3RegionObject, r2: P3RegionObject): P3RegionObject {
  const a = p3AssertRegion(r1, 'r1');
  const b = p3AssertRegion(r2, 'r2');
  const d1 = a.embeddingDimension;
  const d2 = b.embeddingDimension;
  const bounds: [number, number][] = [
    ...a.bounds.map(([lo, hi]): [number, number] => [lo, hi]),
    ...b.bounds.map(([lo, hi]): [number, number] => [lo, hi]),
  ];
  const dist1 = regionDistanceFunction(a);
  const dist2 = regionDistanceFunction(b);
  const near1 = regionNearestFunction(a);
  const near2 = regionNearestFunction(b);

  return {
    _type: 'Region',
    kind: 'RegionProduct',
    embeddingDimension: d1 + d2,
    regionDimension: a.regionDimension + b.regionDimension,
    bounded: a.bounded && b.bounded,
    convex: a.convex && b.convex,
    constant: a.constant && b.constant,
    contains: (pt: readonly number[]) =>
      pt.length === d1 + d2 && a.contains(pt.slice(0, d1)) && b.contains(pt.slice(d1)),
    bounds,
    measure: a.measure * b.measure,
    distanceTo: (pt: readonly number[]) => Math.hypot(dist1(pt.slice(0, d1)), dist2(pt.slice(d1))),
    nearestPoint: (pt: readonly number[]) => [...near1(pt.slice(0, d1)), ...near2(pt.slice(d1))],
  };
}

/**
 * Resize (affinely rescale and translate) a bounded region to fit target bounds `[[a_i, b_i], ...]`
 * or uniform/per-axis scale factors `scale`.
 *
 * @param region - Bounded source region.
 * @param targetBoundsOrScale - Target bounding box `[[min, max], ...]`, uniform positive scale, or per-axis scales `number[]`.
 * @returns A resized {@link P3RegionObject} with exact scaled `contains`, `bounds`, and `measure`.
 */
export function regionResize(
  region: P3RegionObject,
  targetBoundsOrScale: number | readonly number[] | readonly (readonly [number, number])[]
): P3RegionObject {
  const reg = p3AssertRegion(region, 'region');
  const d = reg.embeddingDimension;
  if (!reg.bounded) {
    throw new RangeError('regionResize requires a bounded region');
  }
  const srcBounds = reg.bounds;
  const scales = new Array<number>(d);
  const targetBounds: [number, number][] = [];

  if (typeof targetBoundsOrScale === 'number') {
    const s = p3AssertPositiveFinite(targetBoundsOrScale, 'scale');
    for (let i = 0; i < d; i++) {
      scales[i] = s;
      const [lo, hi] = srcBounds[i]!;
      const mid = 0.5 * (lo + hi);
      const half = 0.5 * (hi - lo) * s;
      targetBounds.push([mid - half, mid + half]);
    }
  } else if (Array.isArray(targetBoundsOrScale) && targetBoundsOrScale.length === d) {
    if (Array.isArray(targetBoundsOrScale[0])) {
      for (let i = 0; i < d; i++) {
        const pair = targetBoundsOrScale[i];
        if (!Array.isArray(pair) || pair.length !== 2) {
          throw new TypeError(`targetBounds[${i}] must be a [min, max] pair`);
        }
        const tLo = p3AssertFiniteNumber(pair[0], `targetBounds[${i}][0]`);
        const tHi = p3AssertFiniteNumber(pair[1], `targetBounds[${i}][1]`);
        if (tLo > tHi) throw new RangeError(`targetBounds[${i}] min must not exceed max`);
        targetBounds.push([tLo, tHi]);
        const srcSpan = srcBounds[i]![1] - srcBounds[i]![0];
        scales[i] = srcSpan > 0 ? (tHi - tLo) / srcSpan : 1;
      }
    } else {
      for (let i = 0; i < d; i++) {
        const s = p3AssertPositiveFinite(targetBoundsOrScale[i], `scale[${i}]`);
        scales[i] = s;
        const [lo, hi] = srcBounds[i]!;
        const mid = 0.5 * (lo + hi);
        const half = 0.5 * (hi - lo) * s;
        targetBounds.push([mid - half, mid + half]);
      }
    }
  } else {
    throw new TypeError(
      'targetBoundsOrScale must be a positive number, scale vector, or target bounds array'
    );
  }

  if (reg.kind === 'Rectangle') {
    return rectangle(
      targetBounds.map((b) => b[0]),
      targetBounds.map((b) => b[1])
    );
  }

  const mapForward = (pt: readonly number[]): number[] =>
    pt.map((v, i) => {
      const sLo = srcBounds[i]![0];
      const tLo = targetBounds[i]![0];
      return tLo + (v - sLo) * scales[i]!;
    });

  const mapInverse = (pt: readonly number[]): number[] =>
    pt.map((v, i) => {
      const sLo = srcBounds[i]![0];
      const tLo = targetBounds[i]![0];
      return scales[i]! === 0 ? sLo : sLo + (v - tLo) / scales[i]!;
    });

  let newMeasure: number;
  if (reg.regionDimension === d) {
    newMeasure = reg.measure * scales.reduce((acc, s) => acc * s, 1);
  } else {
    const uniform = scales.every((s) => Math.abs(s - scales[0]!) <= 1e-12);
    newMeasure = uniform ? reg.measure * Math.pow(scales[0]!, reg.regionDimension) : reg.measure;
  }

  const vertices = reg.vertices ? reg.vertices.map((v) => mapForward(v)) : undefined;
  return {
    _type: 'Region',
    kind: reg.kind,
    embeddingDimension: d,
    regionDimension: reg.regionDimension,
    bounded: true,
    convex: reg.convex,
    constant: reg.constant,
    contains: (pt: readonly number[]) => pt.length === d && reg.contains(mapInverse(pt)),
    bounds: targetBounds,
    measure: newMeasure,
    ...(vertices ? { vertices } : {}),
    ...(reg.faces ? { faces: reg.faces.map((f) => f.slice()) } : {}),
  };
}

/**
 * Construct the symmetric difference `R1 △ R2 = (R1 \ R2) ∪ (R2 \ R1)` of two same-dimension regions.
 *
 * Uses exact closed-form intersection volume for axis-aligned rectangles and deterministic
 * quasi-Monte-Carlo integration for general bounded regions.
 *
 * @param r1 - First region.
 * @param r2 - Second region.
 * @returns A {@link P3RegionObject} representing `R1 △ R2`.
 */
export function regionSymmetricDifference(r1: P3RegionObject, r2: P3RegionObject): P3RegionObject {
  const a = p3AssertRegion(r1, 'r1');
  const b = p3AssertRegion(r2, 'r2');
  const d = a.embeddingDimension;
  if (b.embeddingDimension !== d) {
    throw new RangeError(
      'regionSymmetricDifference requires regions of the same embedding dimension'
    );
  }
  const bounds: [number, number][] = a.bounds.map(([a0, a1], i) => [
    Math.min(a0, b.bounds[i]![0]),
    Math.max(a1, b.bounds[i]![1]),
  ]);
  const contains = (pt: readonly number[]): boolean => {
    if (pt.length !== d) return false;
    return a.contains(pt) !== b.contains(pt);
  };

  let measure = 0;
  if (a.kind === 'Rectangle' && b.kind === 'Rectangle' && a.mins && a.maxes && b.mins && b.maxes) {
    let interVol = 1;
    for (let i = 0; i < d; i++) {
      const span = Math.min(a.maxes[i]!, b.maxes[i]!) - Math.max(a.mins[i]!, b.mins[i]!);
      interVol *= Math.max(0, span);
    }
    measure = a.measure + b.measure - 2 * interVol;
  } else if (a.bounded && b.bounded) {
    const samples = sampleBoxDeterministic(bounds, 4096);
    let hits = 0;
    for (const p of samples) {
      if (contains(p)) hits++;
    }
    const boxVol = bounds.reduce((acc, [lo, hi]) => acc * Math.max(0, hi - lo), 1);
    measure = (hits / samples.length) * boxVol;
  }

  return {
    _type: 'Region',
    kind: 'RegionSymmetricDifference',
    embeddingDimension: d,
    regionDimension: Math.max(a.regionDimension, b.regionDimension),
    bounded: a.bounded && b.bounded,
    convex: false,
    constant: a.constant && b.constant,
    contains,
    bounds,
    measure,
  };
}

/**
 * Test whether two regions are geometrically equal (identical point sets within `tolerance`).
 *
 * @param r1 - First region.
 * @param r2 - Second region.
 * @param options - Optional {@link P3RegionNumericOptions}.
 * @returns `true` if `r1` and `r2` represent the same region, `false` otherwise.
 */
export function regionEqual(
  r1: P3RegionObject,
  r2: P3RegionObject,
  options?: P3RegionNumericOptions
): boolean {
  const a = p3AssertRegion(r1, 'r1');
  const b = p3AssertRegion(r2, 'r2');
  const tol = options?.tolerance ?? 1e-6;
  if (a.embeddingDimension !== b.embeddingDimension) return false;
  if (a.regionDimension !== b.regionDimension) return false;
  if (a.bounded !== b.bounded) return false;
  const d = a.embeddingDimension;
  for (let i = 0; i < d; i++) {
    if (
      Math.abs(a.bounds[i]![0] - b.bounds[i]![0]) > tol ||
      Math.abs(a.bounds[i]![1] - b.bounds[i]![1]) > tol
    ) {
      return false;
    }
  }
  if (Math.abs(a.measure - b.measure) > tol * Math.max(1, a.measure, b.measure)) {
    return false;
  }
  if (a.kind === 'Rectangle' && b.kind === 'Rectangle') return true;
  if (a.center && b.center && typeof a.radius === 'number' && typeof b.radius === 'number') {
    return p3VecDist(a.center, b.center) <= tol && Math.abs(a.radius - b.radius) <= tol;
  }
  // Check boundary points and interior deterministic samples
  const bPtsA = sampleRegionBoundaryPoints(a, 64);
  const bPtsB = sampleRegionBoundaryPoints(b, 64);
  const dB = regionDistanceFunction(b);
  const dA = regionDistanceFunction(a);
  for (const p of bPtsA) {
    if (dB(p) > tol * 10) return false;
  }
  for (const p of bPtsB) {
    if (dA(p) > tol * 10) return false;
  }
  const interior = sampleBoxDeterministic(a.bounds, options?.samples ?? 512);
  let mismatches = 0;
  for (const p of interior) {
    if (a.contains(p) !== b.contains(p)) {
      if (dA(p) > tol && dB(p) > tol) mismatches++;
    }
  }
  return mismatches === 0;
}

/**
 * Test whether two regions are disjoint (`R1 ∩ R2 = ∅`).
 *
 * @param r1 - First region.
 * @param r2 - Second region.
 * @param options - Optional {@link P3RegionNumericOptions}.
 * @returns `true` if `r1` and `r2` have empty intersection, `false` otherwise.
 */
export function regionDisjoint(
  r1: P3RegionObject,
  r2: P3RegionObject,
  options?: P3RegionNumericOptions
): boolean {
  const a = p3AssertRegion(r1, 'r1');
  const b = p3AssertRegion(r2, 'r2');
  const tol = options?.tolerance ?? 1e-9;
  const d = a.embeddingDimension;
  if (b.embeddingDimension !== d) {
    throw new RangeError('regionDisjoint requires regions with the same embedding dimension');
  }

  // Separating bounding-box test
  const overlapBounds: [number, number][] = [];
  for (let i = 0; i < d; i++) {
    const lo = Math.max(a.bounds[i]![0], b.bounds[i]![0]);
    const hi = Math.min(a.bounds[i]![1], b.bounds[i]![1]);
    if (lo > hi + tol) return true;
    overlapBounds.push([lo, hi]);
  }

  // Exact rectangle-rectangle overlap
  if (a.kind === 'Rectangle' && b.kind === 'Rectangle') {
    return false;
  }
  // Exact ball-ball / disk-disk
  if (
    a.center &&
    b.center &&
    typeof a.radius === 'number' &&
    typeof b.radius === 'number' &&
    a.regionDimension === d &&
    b.regionDimension === d
  ) {
    return p3VecDist(a.center, b.center) > a.radius + b.radius + tol;
  }

  // Test boundary/vertex points of each region inside the other
  const ptsA = sampleRegionBoundaryPoints(a, 64);
  for (const p of ptsA) {
    if (b.contains(p)) return false;
  }
  const ptsB = sampleRegionBoundaryPoints(b, 64);
  for (const p of ptsB) {
    if (a.contains(p)) return false;
  }

  // Test 2-D polygon edge crossings
  if (d === 2 && a.vertices && b.vertices && a.vertices.length >= 2 && b.vertices.length >= 2) {
    for (let i = 0; i < a.vertices.length; i++) {
      const a0 = a.vertices[i]!;
      const a1 = a.vertices[(i + 1) % a.vertices.length]!;
      for (let j = 0; j < b.vertices.length; j++) {
        const b0 = b.vertices[j]!;
        const b1 = b.vertices[(j + 1) % b.vertices.length]!;
        if (p3SegmentsIntersect2D(a0, a1, b0, b1)) return false;
      }
    }
  }

  // Deterministic overlap-box sampling
  const samples = sampleBoxDeterministic(overlapBounds, options?.samples ?? 512);
  for (const p of samples) {
    if (a.contains(p) && b.contains(p)) return false;
  }
  return true;
}

/**
 * Test whether `r1` is contained within `r2` (`R1 ⊆ R2`).
 *
 * @param r1 - Candidate subset region.
 * @param r2 - Candidate superset region.
 * @param options - Optional {@link P3RegionNumericOptions}.
 * @returns `true` if `R1 ⊆ R2`, `false` otherwise.
 */
export function regionWithin(
  r1: P3RegionObject,
  r2: P3RegionObject,
  options?: P3RegionNumericOptions
): boolean {
  const a = p3AssertRegion(r1, 'r1');
  const b = p3AssertRegion(r2, 'r2');
  const tol = options?.tolerance ?? 1e-7;
  const d = a.embeddingDimension;
  if (b.embeddingDimension !== d) return false;
  if (a.regionDimension === -1) return true; // empty set is within any region
  for (let i = 0; i < d; i++) {
    if (a.bounds[i]![0] < b.bounds[i]![0] - tol || a.bounds[i]![1] > b.bounds[i]![1] + tol) {
      return false;
    }
  }
  // Exact rectangle-in-rectangle
  if (a.kind === 'Rectangle' && b.kind === 'Rectangle') return true;
  // Exact ball-in-ball
  if (
    a.center &&
    b.center &&
    typeof a.radius === 'number' &&
    typeof b.radius === 'number' &&
    b.regionDimension === d
  ) {
    return p3VecDist(a.center, b.center) + a.radius <= b.radius + tol;
  }
  // Convex region inside convex region: every boundary vertex of a must lie in b
  const distB = regionDistanceFunction(b);
  const bPts = sampleRegionBoundaryPoints(a, 128);
  for (const p of bPts) {
    if (distB(p) > tol) return false;
  }
  if (a.convex && b.convex && a.vertices && a.vertices.length > 0) {
    return a.vertices.every((v) => distB(v) <= tol);
  }
  const samples = sampleBoxDeterministic(a.bounds, options?.samples ?? 512);
  for (const p of samples) {
    if (a.contains(p) && distB(p) > tol) return false;
  }
  return true;
}

function testProcrustesIsometryOrSimilarity(
  a: P3RegionObject,
  b: P3RegionObject,
  allowScale: boolean,
  tol: number
): boolean {
  const d = a.embeddingDimension;
  if (b.embeddingDimension !== d || a.regionDimension !== b.regionDimension) return false;
  if (!allowScale && Math.abs(a.measure - b.measure) > tol * Math.max(1, a.measure, b.measure)) {
    return false;
  }

  // Exact rectangle side-length signature
  if (a.kind === 'Rectangle' && b.kind === 'Rectangle' && a.mins && a.maxes && b.mins && b.maxes) {
    const sA = a.maxes.map((hi, i) => hi - a.mins![i]!).sort((x, y) => x - y);
    const sB = b.maxes.map((hi, i) => hi - b.mins![i]!).sort((x, y) => x - y);
    if (!allowScale) {
      return sA.every((v, i) => Math.abs(v - sB[i]!) <= tol);
    }
    const maxA = sA[d - 1]!;
    const maxB = sB[d - 1]!;
    if (maxA === 0 && maxB === 0) return true;
    if (maxA === 0 || maxB === 0) return false;
    const ratio = maxB / maxA;
    return sA.every((v, i) => Math.abs(v * ratio - sB[i]!) <= tol * Math.max(1, maxB));
  }

  // Exact ball/sphere/disk/circle comparison
  if (a.center && b.center && typeof a.radius === 'number' && typeof b.radius === 'number') {
    return allowScale ? true : Math.abs(a.radius - b.radius) <= tol;
  }

  // Vertex-based polygons: test cyclic & reversed vertex correspondences via Procrustes
  if (
    a.vertices &&
    b.vertices &&
    a.vertices.length === b.vertices.length &&
    d === 2 &&
    !a.faces?.length
  ) {
    const n = a.vertices.length;
    const vertsA = a.vertices.map((v) => v.slice());
    const vertsB = b.vertices.map((v) => v.slice());
    const candidates: number[][][] = [];
    for (let shift = 0; shift < n; shift++) {
      candidates.push(vertsB.map((_, i) => vertsB[(i + shift) % n]!));
      candidates.push(vertsB.map((_, i) => vertsB[(n - 1 - ((i + shift) % n)) % n]!));
    }
    const centeredNorm = (pts: number[][]): number => {
      const m = [0, 0];
      for (const p of pts) {
        m[0] = m[0]! + p[0]! / pts.length;
        m[1] = m[1]! + p[1]! / pts.length;
      }
      let s = 0;
      for (const p of pts) {
        const dx = p[0]! - m[0]!;
        const dy = p[1]! - m[1]!;
        s += dx * dx + dy * dy;
      }
      return Math.sqrt(s);
    };
    const normA = centeredNorm(vertsA);
    const normB = centeredNorm(vertsB);
    if (!allowScale && Math.abs(normA - normB) > tol * Math.max(1, normA, normB)) {
      return false;
    }
    for (const permB of candidates) {
      const res = procrustes(vertsA, permB);
      if (res.disparity <= tol * tol * Math.max(1, n)) {
        return true;
      }
    }
    return false;
  }

  // General polyhedron / region fallback: compare sorted pairwise distances of boundary samples
  const ptsA = sampleRegionBoundaryPoints(a, 48);
  const ptsB = sampleRegionBoundaryPoints(b, 48);
  if (ptsA.length !== ptsB.length || ptsA.length < 2) return false;
  const dists = (pts: number[][]): number[] => {
    const out: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) out.push(p3VecDist(pts[i]!, pts[j]!));
    }
    return out.sort((x, y) => x - y);
  };
  const dA = dists(ptsA);
  const dB = dists(ptsB);
  const scale = allowScale && dA[dA.length - 1]! > 0 ? dB[dB.length - 1]! / dA[dA.length - 1]! : 1;
  let maxErr = 0;
  for (let i = 0; i < dA.length; i++) {
    maxErr = Math.max(maxErr, Math.abs(dA[i]! * scale - dB[i]!));
  }
  return maxErr <= tol * Math.max(1, dB[dB.length - 1]!);
}

/**
 * Test whether two regions are congruent (related by an orthogonal rigid motion / reflection).
 *
 * @param r1 - First region.
 * @param r2 - Second region.
 * @param options - Optional `{ tolerance }` (default `1e-5`).
 * @returns `true` if `r1` and `r2` are congruent, `false` otherwise.
 */
export function regionCongruent(
  r1: P3RegionObject,
  r2: P3RegionObject,
  options?: { readonly tolerance?: number }
): boolean {
  const a = p3AssertRegion(r1, 'r1');
  const b = p3AssertRegion(r2, 'r2');
  return testProcrustesIsometryOrSimilarity(a, b, false, options?.tolerance ?? 1e-5);
}

/**
 * Test whether two regions are geometrically similar (related by an orthogonal transform,
 * translation, and positive uniform scaling).
 *
 * @param r1 - First region.
 * @param r2 - Second region.
 * @param options - Optional `{ tolerance }` (default `1e-5`).
 * @returns `true` if `r1` and `r2` are similar, `false` otherwise.
 */
export function regionSimilar(
  r1: P3RegionObject,
  r2: P3RegionObject,
  options?: { readonly tolerance?: number }
): boolean {
  const a = p3AssertRegion(r1, 'r1');
  const b = p3AssertRegion(r2, 'r2');
  return testProcrustesIsometryOrSimilarity(a, b, true, options?.tolerance ?? 1e-5);
}

/**
 * Compute the Hausdorff distance `d_H(R1, R2)` between two bounded regions.
 *
 * Uses exact closed-form formulas for balls/disks (`||c1 - c2|| + |r1 - r2|`) and axis-aligned
 * rectangles (maximum over corners of distance to the other rectangle), and boundary-sampled
 * distance refinement for general regions.
 *
 * @param r1 - First bounded region.
 * @param r2 - Second bounded region.
 * @param options - Optional `{ samples }` (default `96`).
 * @returns Non-negative Hausdorff distance.
 */
export function regionHausdorffDistance(
  r1: P3RegionObject,
  r2: P3RegionObject,
  options?: { readonly samples?: number }
): number {
  const a = p3AssertRegion(r1, 'r1');
  const b = p3AssertRegion(r2, 'r2');
  const d = a.embeddingDimension;
  if (b.embeddingDimension !== d) {
    throw new RangeError(
      'regionHausdorffDistance requires regions of identical embedding dimension'
    );
  }
  if (!a.bounded || !b.bounded) {
    throw new RangeError('regionHausdorffDistance requires bounded regions');
  }

  // Exact Ball/Disk/Sphere/Circle Hausdorff distance
  if (
    a.center &&
    b.center &&
    typeof a.radius === 'number' &&
    typeof b.radius === 'number' &&
    a.regionDimension === d &&
    b.regionDimension === d
  ) {
    return p3VecDist(a.center, b.center) + Math.abs(a.radius - b.radius);
  }

  // Exact Rectangle-Rectangle Hausdorff distance: sup over corners of each to the other
  if (a.kind === 'Rectangle' && b.kind === 'Rectangle') {
    const dA = regionDistanceFunction(a);
    const dB = regionDistanceFunction(b);
    let maxH = 0;
    for (const c of getBoxCorners(a.bounds)) maxH = Math.max(maxH, dB(c));
    for (const c of getBoxCorners(b.bounds)) maxH = Math.max(maxH, dA(c));
    return maxH;
  }

  const samples = options?.samples ?? 96;
  const ptsA = sampleRegionBoundaryPoints(a, samples);
  const ptsB = sampleRegionBoundaryPoints(b, samples);
  const dA = regionDistanceFunction(a);
  const dB = regionDistanceFunction(b);
  let hAB = 0;
  for (const p of ptsA) hAB = Math.max(hAB, dB(p));
  let hBA = 0;
  for (const p of ptsB) hBA = Math.max(hBA, dA(p));
  const refined = Math.max(hAB, hBA);
  if (a.regionDimension === d && b.regionDimension === d) {
    return refined;
  }
  return Math.min(refined, hausdorffDistance(ptsA, ptsB));
}

/**
 * Compute the farthest Euclidean distance `sup_{x in R1, y in R2} ||x - y||` between two bounded
 * regions (or the diameter `sup_{x, y in R1} ||x - y||` when `r2` is omitted).
 *
 * @param r1 - First bounded region.
 * @param r2 - Optional second bounded region (defaults to `r1`, computing diameter).
 * @param options - Optional `{ samples }` for non-polyhedral regions (default `96`).
 * @returns Non-negative farthest distance.
 */
export function regionFarthestDistance(
  r1: P3RegionObject,
  r2?: P3RegionObject,
  options?: { readonly samples?: number }
): number {
  const a = p3AssertRegion(r1, 'r1');
  const b = r2 === undefined ? a : p3AssertRegion(r2, 'r2');
  const d = a.embeddingDimension;
  if (b.embeddingDimension !== d) {
    throw new RangeError(
      'regionFarthestDistance requires regions of identical embedding dimension'
    );
  }
  if (!a.bounded || !b.bounded) {
    throw new RangeError('regionFarthestDistance requires bounded regions');
  }

  // Exact Ball/Sphere/Disk/Circle
  if (a.center && b.center && typeof a.radius === 'number' && typeof b.radius === 'number') {
    return p3VecDist(a.center, b.center) + a.radius + b.radius;
  }

  // Exact Rectangle-Rectangle via max corner distance
  if (a.kind === 'Rectangle' && b.kind === 'Rectangle' && a.mins && a.maxes && b.mins && b.maxes) {
    let sumSq = 0;
    for (let i = 0; i < d; i++) {
      const span = Math.max(a.maxes[i]! - b.mins[i]!, b.maxes[i]! - a.mins[i]!);
      sumSq += span * span;
    }
    return Math.sqrt(sumSq);
  }

  const ptsA =
    a.vertices && a.vertices.length > 0
      ? a.vertices.map((v) => v.slice())
      : sampleRegionBoundaryPoints(a, options?.samples ?? 96);
  const ptsB =
    b === a
      ? ptsA
      : b.vertices && b.vertices.length > 0
        ? b.vertices.map((v) => v.slice())
        : sampleRegionBoundaryPoints(b, options?.samples ?? 96);

  let maxD = 0;
  for (let i = 0; i < ptsA.length; i++) {
    const startJ = b === a ? i + 1 : 0;
    for (let j = startJ; j < ptsB.length; j++) {
      const dist = p3VecDist(ptsA[i]!, ptsB[j]!);
      if (dist > maxD) maxD = dist;
    }
  }
  return maxD;
}

function monomialValue(pt: readonly number[], exps: readonly number[]): number {
  let prod = 1;
  for (let k = 0; k < exps.length; k++) {
    const p = exps[k]!;
    if (p === 0) continue;
    prod *= Math.pow(pt[k]!, p);
  }
  return prod;
}

/** Exact monomial integral over 2-D triangle `(a, b, c)` via Duffy-mapped tensor Gauss-Legendre. */
function integrateTriangleMonomial(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  exps: readonly [number, number]
): number {
  const det = Math.abs((b[0]! - a[0]!) * (c[1]! - a[1]!) - (c[0]! - a[0]!) * (b[1]! - a[1]!));
  if (det === 0) return 0;
  let sum = 0;
  for (let i = 0; i < GL6_U.length; i++) {
    const u = GL6_U[i]!;
    const wu = GL6_W[i]!;
    const oneMinusU = 1 - u;
    for (let j = 0; j < GL6_U.length; j++) {
      const v = GL6_U[j]!;
      const wv = GL6_W[j]!;
      // Triangle barycentric map: s = u, t = (1 - u) * v, Jacobian = (1 - u) * det
      const s = u;
      const t = oneMinusU * v;
      const r = 1 - s - t;
      const x = r * a[0]! + s * b[0]! + t * c[0]!;
      const y = r * a[1]! + s * b[1]! + t * c[1]!;
      sum += wu * wv * oneMinusU * monomialValue([x, y], exps);
    }
  }
  return sum * det;
}

/** Exact signed monomial integral over 3-D tetrahedron `(a, b, c, d)` via 3-D Duffy Gauss-Legendre. */
function integrateTetMonomial(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  d: readonly number[],
  exps: readonly [number, number, number],
  signed: boolean
): number {
  const rawDet = p3VecDot(p3VecSub(b, a), p3VecCross3(p3VecSub(c, a), p3VecSub(d, a)));
  const jac = signed ? rawDet : Math.abs(rawDet);
  if (jac === 0) return 0;
  let sum = 0;
  for (let i = 0; i < GL6_U.length; i++) {
    const u = GL6_U[i]!;
    const wu = GL6_W[i]!;
    const omu = 1 - u;
    const omu2 = omu * omu;
    for (let j = 0; j < GL6_U.length; j++) {
      const v = GL6_U[j]!;
      const wv = GL6_W[j]!;
      const omv = 1 - v;
      const l1 = u;
      const l2 = omu * v;
      const wOuter = wu * wv * omu2 * omv;
      for (let k = 0; k < GL6_U.length; k++) {
        const w = GL6_U[k]!;
        const ww = GL6_W[k]!;
        const l3 = omu * omv * w;
        const l0 = 1 - l1 - l2 - l3;
        const x = l0 * a[0]! + l1 * b[0]! + l2 * c[0]! + l3 * d[0]!;
        const y = l0 * a[1]! + l1 * b[1]! + l2 * c[1]! + l3 * d[1]!;
        const z = l0 * a[2]! + l1 * b[2]! + l2 * c[2]! + l3 * d[2]!;
        sum += wOuter * ww * monomialValue([x, y, z], exps);
      }
    }
  }
  return sum * jac;
}

/**
 * Compute the raw geometric moment `∫_R (x_0^p_0 * ... * x_{d-1}^p_{d-1}) dV` of a bounded region.
 *
 * Exact to machine precision for rectangles, polygons, polyhedra, tetrahedral meshes, disks,
 * and balls (for total polynomial degree up to 10); uses composite Gauss-Legendre quadrature
 * for general bounded regions.
 *
 * @param region - Bounded region object.
 * @param exponents - Non-negative integer exponent vector `[p_0, ..., p_{d-1}]`.
 * @param options - Optional `{ samples }` for general implicit regions.
 * @returns Numeric value of the geometric moment.
 */
export function regionMoment(
  region: P3RegionObject,
  exponents: readonly number[],
  options?: { readonly samples?: number }
): number {
  const reg = p3AssertRegion(region, 'region');
  const d = reg.embeddingDimension;
  if (!reg.bounded) {
    throw new RangeError('regionMoment requires a bounded region');
  }
  if (!Array.isArray(exponents) || exponents.length !== d) {
    throw new RangeError(`exponents must be an array of ${d} non-negative integers`);
  }
  const exps = exponents.map((e, i) => p3AssertNonNegativeInt(e, `exponents[${i}]`));

  // 1. Exact closed-form for Rectangle
  if (reg.kind === 'Rectangle' && reg.mins && reg.maxes) {
    let prod = 1;
    for (let k = 0; k < d; k++) {
      const p = exps[k]!;
      const lo = reg.mins[k]!;
      const hi = reg.maxes[k]!;
      prod *= (Math.pow(hi, p + 1) - Math.pow(lo, p + 1)) / (p + 1);
    }
    return prod;
  }

  // 2. Exact polar/spherical quadrature for Disk (2D) and Ball (3D)
  if (
    !reg.vertices &&
    !reg.faces &&
    reg.center &&
    typeof reg.radius === 'number' &&
    reg.regionDimension === d
  ) {
    const c = reg.center;
    const r = reg.radius;
    if (d === 2) {
      const totalDeg = exps[0]! + exps[1]!;
      const nTheta = Math.max(16, 2 * (totalDeg + 2));
      let sum = 0;
      for (let t = 0; t < nTheta; t++) {
        const theta = (2 * Math.PI * t) / nTheta;
        const ct = Math.cos(theta);
        const st = Math.sin(theta);
        for (let i = 0; i < GL6_U.length; i++) {
          const rho = r * GL6_U[i]!;
          const w = GL6_W[i]! * r * rho;
          sum += w * monomialValue([c[0]! + rho * ct, c[1]! + rho * st], exps);
        }
      }
      return sum * ((2 * Math.PI) / nTheta);
    }
    if (d === 3) {
      const totalDeg = exps[0]! + exps[1]! + exps[2]!;
      const nPhi = Math.max(16, 2 * (totalDeg + 2));
      let sum = 0;
      for (let ip = 0; ip < nPhi; ip++) {
        const phi = (2 * Math.PI * ip) / nPhi;
        const cp = Math.cos(phi);
        const sp = Math.sin(phi);
        for (let it = 0; it < GL6_U.length; it++) {
          // u = cos(theta) in [-1, 1] via 2*GL6_U - 1
          const cosT = 2 * GL6_U[it]! - 1;
          const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
          const wT = 2 * GL6_W[it]!;
          for (let ir = 0; ir < GL6_U.length; ir++) {
            const rho = r * GL6_U[ir]!;
            const wR = GL6_W[ir]! * r * rho * rho;
            const x = c[0]! + rho * sinT * cp;
            const y = c[1]! + rho * sinT * sp;
            const z = c[2]! + rho * cosT;
            sum += wT * wR * monomialValue([x, y, z], exps);
          }
        }
      }
      return sum * ((2 * Math.PI) / nPhi);
    }
  }

  // 3. Exact 2-D Mesh / Polygon triangulation quadrature
  if (d === 2 && reg.regionDimension === 2) {
    if (reg.vertices && reg.cells?.[2] && reg.cells[2].length > 0) {
      let total = 0;
      for (const face of reg.cells[2]) {
        for (let i = 1; i < face.length - 1; i++) {
          total += integrateTriangleMonomial(
            reg.vertices[face[0]!]!,
            reg.vertices[face[i]!]!,
            reg.vertices[face[i + 1]!]!,
            [exps[0]!, exps[1]!]
          );
        }
      }
      return total;
    }
    if (reg.vertices && reg.vertices.length >= 3) {
      const tris = earClipping(reg.vertices);
      let total = 0;
      for (const [i0, i1, i2] of tris) {
        total += integrateTriangleMonomial(
          reg.vertices[i0]!,
          reg.vertices[i1]!,
          reg.vertices[i2]!,
          [exps[0]!, exps[1]!]
        );
      }
      return total;
    }
  }

  // 4. Exact 3-D tetrahedral mesh or closed polyhedron divergence-theorem quadrature
  if (d === 3 && reg.regionDimension === 3) {
    if (reg.vertices && reg.cells?.[3] && reg.cells[3].length > 0) {
      let total = 0;
      for (const tet of reg.cells[3]) {
        if (tet.length !== 4) continue;
        total += integrateTetMonomial(
          reg.vertices[tet[0]!]!,
          reg.vertices[tet[1]!]!,
          reg.vertices[tet[2]!]!,
          reg.vertices[tet[3]!]!,
          [exps[0]!, exps[1]!, exps[2]!],
          false
        );
      }
      return total;
    }
    const faces = reg.faces ?? reg.cells?.[2];
    if (reg.vertices && faces && faces.length >= 4) {
      const stats = p3ComputePolyhedronVolumeAndArea(reg.vertices, faces);
      const orientSign = stats.signedVolume >= 0 ? 1 : -1;
      const origin = [0, 0, 0];
      let total = 0;
      for (const face of faces) {
        if (face.length < 3) continue;
        const v0 = reg.vertices[face[0]!]!;
        for (let i = 1; i < face.length - 1; i++) {
          total +=
            orientSign *
            integrateTetMonomial(
              origin,
              v0,
              reg.vertices[face[i]!]!,
              reg.vertices[face[i + 1]!]!,
              [exps[0]!, exps[1]!, exps[2]!],
              true
            );
        }
      }
      return total;
    }
  }

  // 5. General bounded region fallback via deterministic Halton quadrature
  const n = options?.samples ?? 8192;
  const samples = sampleBoxDeterministic(reg.bounds, n);
  const boxVol = reg.bounds.reduce((acc, [lo, hi]) => acc * Math.max(0, hi - lo), 1);
  let sum = 0;
  for (const p of samples) {
    if (reg.contains(p)) sum += monomialValue(p, exps);
  }
  return (sum / n) * boxVol;
}

/**
 * Compute the moment of inertia of an arbitrary bounded 2-D or 3-D region (or mesh/polyhedron)
 * about its centroid (default) or an explicit reference `point`.
 *
 * - For 2-D regions: returns the scalar polar moment of inertia `I_z = density * ∫ ((x-x0)^2 + (y-y0)^2) dA`.
 * - For 3-D regions: returns the symmetric `3 × 3` inertia tensor `I_ij = density * ∫ (||r||^2 δ_ij - r_i r_j) dV`.
 *
 * @param region - Bounded 2-D or 3-D region or mesh object.
 * @param point - Optional reference point (defaults to the region's centroid).
 * @param options - Optional {@link P3MomentOfInertiaOptions} (`density`, `samples`).
 * @returns Scalar polar moment (2-D) or `3 × 3` inertia tensor matrix (3-D).
 */
export function momentOfInertia(
  region: P3RegionObject,
  point?: readonly number[],
  options?: P3MomentOfInertiaOptions
): number | number[][] {
  const reg = p3AssertRegion(region, 'region');
  const d = reg.embeddingDimension;
  if (d !== 2 && d !== 3) {
    throw new RangeError(`momentOfInertia supports 2-D and 3-D regions, got ${d}-D`);
  }
  const density =
    options?.density !== undefined ? p3AssertPositiveFinite(options.density, 'density') : 1;
  const qOpts = options?.samples !== undefined ? { samples: options.samples } : undefined;

  if (d === 2) {
    const m00 = regionMoment(reg, [0, 0], qOpts);
    if (m00 <= 0) return 0;
    const m10 = regionMoment(reg, [1, 0], qOpts);
    const m01 = regionMoment(reg, [0, 1], qOpts);
    const m20 = regionMoment(reg, [2, 0], qOpts);
    const m02 = regionMoment(reg, [0, 2], qOpts);
    const ref = point !== undefined ? p3AssertPoint(point, 'point', 2) : [m10 / m00, m01 / m00];
    const cx = ref[0]!;
    const cy = ref[1]!;
    const ix2 = m20 - 2 * cx * m10 + cx * cx * m00;
    const iy2 = m02 - 2 * cy * m01 + cy * cy * m00;
    return density * (ix2 + iy2);
  }

  const m0 = regionMoment(reg, [0, 0, 0], qOpts);
  if (m0 <= 0) {
    return [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
  }
  const mx = regionMoment(reg, [1, 0, 0], qOpts);
  const my = regionMoment(reg, [0, 1, 0], qOpts);
  const mz = regionMoment(reg, [0, 0, 1], qOpts);
  const mxx = regionMoment(reg, [2, 0, 0], qOpts);
  const myy = regionMoment(reg, [0, 2, 0], qOpts);
  const mzz = regionMoment(reg, [0, 0, 2], qOpts);
  const mxy = regionMoment(reg, [1, 1, 0], qOpts);
  const mxz = regionMoment(reg, [1, 0, 1], qOpts);
  const myz = regionMoment(reg, [0, 1, 1], qOpts);

  const ref = point !== undefined ? p3AssertPoint(point, 'point', 3) : [mx / m0, my / m0, mz / m0];
  const rx = ref[0]!;
  const ry = ref[1]!;
  const rz = ref[2]!;

  const cxx = mxx - 2 * rx * mx + rx * rx * m0;
  const cyy = myy - 2 * ry * my + ry * ry * m0;
  const czz = mzz - 2 * rz * mz + rz * rz * m0;
  const cxy = mxy - rx * my - ry * mx + rx * ry * m0;
  const cxz = mxz - rx * mz - rz * mx + rx * rz * m0;
  const cyz = myz - ry * mz - rz * my + ry * rz * m0;

  return [
    [density * (cyy + czz), -density * cxy, -density * cxz],
    [-density * cxy, density * (cxx + czz), -density * cyz],
    [-density * cxz, -density * cyz, density * (cxx + cyy)],
  ];
}

/** Jacobi symmetric eigensolver for small `d × d` symmetric covariance matrices. */
function symmetricEigenSmall(mat: readonly (readonly number[])[]): {
  values: number[];
  vectors: number[][];
} {
  const n = mat.length;
  const A = mat.map((row) => row.slice());
  const V: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );
  for (let sweep = 0; sweep < 50; sweep++) {
    let maxOff = 0;
    let p = 0;
    let q = 1;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const val = Math.abs(A[i]![j]!);
        if (val > maxOff) {
          maxOff = val;
          p = i;
          q = j;
        }
      }
    }
    if (maxOff < 1e-14) break;
    const app = A[p]![p]!;
    const aqq = A[q]![q]!;
    const apq = A[p]![q]!;
    const tau = (aqq - app) / (2 * apq);
    const t =
      tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
    const c = 1 / Math.sqrt(1 + t * t);
    const s = t * c;
    A[p]![p] = app - t * apq;
    A[q]![q] = aqq + t * apq;
    A[p]![q] = 0;
    A[q]![p] = 0;
    for (let k = 0; k < n; k++) {
      if (k === p || k === q) continue;
      const akp = A[k]![p]!;
      const akq = A[k]![q]!;
      A[k]![p] = c * akp - s * akq;
      A[p]![k] = A[k]![p]!;
      A[k]![q] = s * akp + c * akq;
      A[q]![k] = A[k]![q]!;
    }
    for (let k = 0; k < n; k++) {
      const vkp = V[k]![p]!;
      const vkq = V[k]![q]!;
      V[k]![p] = c * vkp - s * vkq;
      V[k]![q] = s * vkp + c * vkq;
    }
  }
  const pairs = Array.from({ length: n }, (_, i) => ({
    val: A[i]![i]!,
    vec: V.map((row) => row[i]!),
  })).sort((a, b) => b.val - a.val);
  return {
    values: pairs.map((x) => x.val),
    vectors: pairs.map((x) => x.vec),
  };
}

/**
 * Fit a geometric primitive (`'Line'`, `'Plane'`, `'Circle'`, `'Sphere'`, `'Disk'`, `'Ball'`,
 * or `'Rectangle'`) to a point cloud via exact algebraic/PCA least squares.
 *
 * @param points - Point cloud array `number[][]`.
 * @param shapeType - Target primitive {@link P3RegionFitShape}.
 * @returns A {@link P3RegionFitResult} containing the fitted region, RMSE, max residual, and parameters.
 */
export function regionFit(
  points: readonly (readonly number[])[],
  shapeType: P3RegionFitShape
): P3RegionFitResult {
  const pts = p3AssertPointList(points, 'points', 2);
  const d = pts[0]!.length;
  const n = pts.length;

  // Mean centroid
  const mean = new Array<number>(d).fill(0);
  for (const p of pts) {
    for (let k = 0; k < d; k++) mean[k] = mean[k]! + p[k]!;
  }
  for (let k = 0; k < d; k++) mean[k] = mean[k]! / n;

  if (shapeType === 'Rectangle') {
    const b = p3ComputePointsBounds(pts);
    const rect = rectangle(
      b.map((iv) => iv[0]),
      b.map((iv) => iv[1])
    );
    return {
      shape: 'Rectangle',
      region: rect,
      rmse: 0,
      maxResidual: 0,
      parameters: { mins: rect.mins, maxes: rect.maxes },
    };
  }

  if (shapeType === 'Line' || shapeType === 'Plane') {
    if (shapeType === 'Plane' && d !== 3) {
      throw new RangeError('Plane fitting requires 3-D points');
    }
    if (shapeType === 'Plane' && n < 3) {
      throw new RangeError('Plane fitting requires at least 3 points');
    }
    const cov: number[][] = Array.from({ length: d }, () => new Array<number>(d).fill(0));
    for (const p of pts) {
      const rel = p3VecSub(p, mean);
      for (let i = 0; i < d; i++) {
        for (let j = 0; j < d; j++) cov[i]![j] = cov[i]![j]! + rel[i]! * rel[j]!;
      }
    }
    const eig = symmetricEigenSmall(cov);
    if (shapeType === 'Line') {
      const dir = eig.vectors[0]!;
      const distToLine = (p: readonly number[]): number => {
        const rel = p3VecSub(p, mean);
        const t = p3VecDot(rel, dir);
        return p3VecDist(rel, p3VecScale(dir, t));
      };
      let sqSum = 0;
      let maxRes = 0;
      for (const p of pts) {
        const r = distToLine(p);
        sqSum += r * r;
        if (r > maxRes) maxRes = r;
      }
      const lineRegion: P3RegionObject = {
        _type: 'Region',
        kind: 'InfiniteLine',
        embeddingDimension: d,
        regionDimension: 1,
        bounded: false,
        convex: true,
        constant: true,
        contains: (pt: readonly number[]) => pt.length === d && distToLine(pt) <= 1e-9,
        bounds: Array.from({ length: d }, (): [number, number] => [-Infinity, Infinity]),
        measure: Infinity,
        origin: mean.slice(),
        directions: [dir.slice()],
        distanceTo: distToLine,
        nearestPoint: (pt: readonly number[]) => {
          const t = p3VecDot(p3VecSub(pt, mean), dir);
          return p3VecAdd(mean, p3VecScale(dir, t));
        },
      };
      return {
        shape: 'Line',
        region: lineRegion,
        rmse: Math.sqrt(sqSum / n),
        maxResidual: maxRes,
        parameters: { point: mean, direction: dir },
      };
    }

    // Plane: normal is eigenvector of smallest eigenvalue
    const normal = eig.vectors[d - 1]!;
    const offset = p3VecDot(normal, mean);
    const distToPlane = (p: readonly number[]): number => Math.abs(p3VecDot(normal, p) - offset);
    let sqSum = 0;
    let maxRes = 0;
    for (const p of pts) {
      const r = distToPlane(p);
      sqSum += r * r;
      if (r > maxRes) maxRes = r;
    }
    const planeRegion: P3RegionObject = {
      _type: 'Region',
      kind: 'InfinitePlane',
      embeddingDimension: 3,
      regionDimension: 2,
      bounded: false,
      convex: true,
      constant: true,
      contains: (pt: readonly number[]) => pt.length === 3 && distToPlane(pt) <= 1e-9,
      bounds: [
        [-Infinity, Infinity],
        [-Infinity, Infinity],
        [-Infinity, Infinity],
      ],
      measure: Infinity,
      origin: mean.slice(),
      distanceTo: distToPlane,
      nearestPoint: (pt: readonly number[]) =>
        p3VecSub(pt, p3VecScale(normal, p3VecDot(normal, pt) - offset)),
    };
    return {
      shape: 'Plane',
      region: planeRegion,
      rmse: Math.sqrt(sqSum / n),
      maxResidual: maxRes,
      parameters: { point: mean, normal, offset },
    };
  }

  if (
    shapeType === 'Circle' ||
    shapeType === 'Disk' ||
    shapeType === 'Sphere' ||
    shapeType === 'Ball'
  ) {
    const expectedD = shapeType === 'Circle' || shapeType === 'Disk' ? 2 : 3;
    if (d !== expectedD) {
      throw new RangeError(`${shapeType} fitting requires ${expectedD}-D points, got ${d}-D`);
    }
    if (n < expectedD + 1) {
      throw new RangeError(`${shapeType} fitting requires at least ${expectedD + 1} points`);
    }
    // Kåsa algebraic least-squares fit in centered coordinates: 2 * u · c + gamma = ||u||^2
    const m = d + 1;
    const AtA: number[][] = Array.from({ length: m }, () => new Array<number>(m).fill(0));
    const Atb = new Array<number>(m).fill(0);
    for (const p of pts) {
      const u = p3VecSub(p, mean);
      const rhs = p3VecDistSq(p, mean);
      const row = [...u.map((v) => 2 * v), 1];
      for (let i = 0; i < m; i++) {
        Atb[i] = Atb[i]! + row[i]! * rhs;
        for (let j = 0; j < m; j++) AtA[i]![j] = AtA[i]![j]! + row[i]! * row[j]!;
      }
    }
    const sol = p3SolveLinearSystem(AtA, Atb);
    if (!sol) {
      throw new RangeError(`${shapeType} fit failed: points are degenerate (collinear/coplanar)`);
    }
    const center = mean.map((v, i) => v + sol[i]!);
    const cNormSq = sol.slice(0, d).reduce((acc, v) => acc + v * v, 0);
    const radius = Math.sqrt(Math.max(0, sol[d]! + cNormSq));

    let sqSum = 0;
    let maxRes = 0;
    for (const p of pts) {
      const r = Math.abs(p3VecDist(p, center) - radius);
      sqSum += r * r;
      if (r > maxRes) maxRes = r;
    }
    const isSolid = shapeType === 'Disk' || shapeType === 'Ball';
    const measure =
      d === 2
        ? isSolid
          ? Math.PI * radius * radius
          : 2 * Math.PI * radius
        : isSolid
          ? (4 / 3) * Math.PI * radius * radius * radius
          : 4 * Math.PI * radius * radius;
    const reg: P3RegionObject = {
      _type: 'Region',
      kind: shapeType,
      embeddingDimension: d,
      regionDimension: isSolid ? d : d - 1,
      bounded: true,
      convex: isSolid,
      constant: true,
      contains: (pt: readonly number[]) => {
        if (pt.length !== d) return false;
        const dist = p3VecDist(pt, center);
        return isSolid ? dist <= radius + 1e-10 : Math.abs(dist - radius) <= 1e-9;
      },
      bounds: center.map((c): [number, number] => [c - radius, c + radius]),
      measure,
      center,
      radius,
    };
    return {
      shape: shapeType,
      region: reg,
      rmse: Math.sqrt(sqSum / n),
      maxResidual: maxRes,
      parameters: { center, radius },
    };
  }

  throw new RangeError(`Unsupported regionFit shapeType: ${String(shapeType)}`);
}

/** Check whether open segment `(a, b)` stays strictly inside (or on) a 2-D polygon. */
function segmentInsidePolygon2D(
  a: readonly number[],
  b: readonly number[],
  ring: readonly (readonly number[])[]
): boolean {
  const n = ring.length;
  // Midpoint and interior checkpoints must lie inside polygon
  for (const t of [0.25, 0.5, 0.75]) {
    const probe = [a[0]! + t * (b[0]! - a[0]!), a[1]! + t * (b[1]! - a[1]!)];
    if (!p3PointInPolygon2D(probe, ring, 1e-9)) return false;
  }
  // Must not properly cross any polygon edge
  for (let i = 0; i < n; i++) {
    const p = ring[i]!;
    const q = ring[(i + 1) % n]!;
    // Skip edges touching a or b
    if (
      p3VecDist(a, p) <= 1e-9 ||
      p3VecDist(a, q) <= 1e-9 ||
      p3VecDist(b, p) <= 1e-9 ||
      p3VecDist(b, q) <= 1e-9
    ) {
      continue;
    }
    if (p3SegmentsIntersect2D(a, b, p, q, 1e-10)) return false;
  }
  return true;
}

function dijkstraShortestPath(
  n: number,
  adj: readonly (readonly { to: number; weight: number }[])[],
  source: number,
  target: number
): number {
  const dist = new Float64Array(n);
  dist.fill(Infinity);
  const visited = new Uint8Array(n);
  dist[source] = 0;
  for (let step = 0; step < n; step++) {
    let u = -1;
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      if (!visited[i] && dist[i]! < best) {
        best = dist[i]!;
        u = i;
      }
    }
    if (u === -1 || u === target) break;
    visited[u] = 1;
    for (const edge of adj[u]!) {
      const alt = best + edge.weight;
      if (alt < dist[edge.to]!) dist[edge.to] = alt;
    }
  }
  return dist[target]!;
}

/**
 * Compute the geodesic / shortest curve distance between `p1` and `p2` constrained to lie inside
 * or on `region`.
 *
 * - Convex full-dimensional regions: exact Euclidean distance `||p1 - p2||`.
 * - Circle / Sphere surfaces: exact circular / great-circle arc `R * arccos(u · v)`.
 * - Non-convex 2-D polygons: exact visibility-graph Dijkstra shortest path.
 * - Meshes & polyhedral surfaces: shortest edge-graph path via Dijkstra.
 *
 * @param region - Host region object.
 * @param p1 - Start point inside or on `region`.
 * @param p2 - End point inside or on `region`.
 * @returns Geodesic shortest curve distance (`Infinity` if disconnected).
 */
export function shortestCurveDistance(
  region: P3RegionObject,
  p1: readonly number[],
  p2: readonly number[]
): number {
  const reg = p3AssertRegion(region, 'region');
  const d = reg.embeddingDimension;
  const a = p3AssertPoint(p1, 'p1', d);
  const b = p3AssertPoint(p2, 'p2', d);

  if (!reg.contains(a) || !reg.contains(b)) {
    throw new RangeError('Both endpoints p1 and p2 must belong to the region');
  }
  if (p3VecDist(a, b) <= 1e-14) return 0;

  // Exact geodesic on Circle (2-D, dim 1) or Sphere (3-D, dim 2)
  if (reg.center && typeof reg.radius === 'number' && reg.regionDimension === d - 1) {
    const r = reg.radius;
    const ua = p3VecScale(p3VecSub(a, reg.center), 1 / r);
    const ub = p3VecScale(p3VecSub(b, reg.center), 1 / r);
    const cosAngle = Math.max(-1, Math.min(1, p3VecDot(ua, ub)));
    return r * Math.acos(cosAngle);
  }

  // Exact straight-line distance for any convex region
  if (reg.convex) {
    return p3VecDist(a, b);
  }

  // Exact visibility-graph shortest path in a non-convex 2-D polygon
  if (d === 2 && reg.vertices && reg.vertices.length >= 3 && !reg.faces?.length) {
    const ring = reg.vertices;
    if (segmentInsidePolygon2D(a, b, ring)) return p3VecDist(a, b);
    const nodes: number[][] = [a, b, ...ring.map((v) => v.slice())];
    const m = nodes.length;
    const adj: { to: number; weight: number }[][] = Array.from({ length: m }, () => []);
    for (let i = 0; i < m; i++) {
      for (let j = i + 1; j < m; j++) {
        if (segmentInsidePolygon2D(nodes[i]!, nodes[j]!, ring)) {
          const w = p3VecDist(nodes[i]!, nodes[j]!);
          adj[i]!.push({ to: j, weight: w });
          adj[j]!.push({ to: i, weight: w });
        }
      }
    }
    return dijkstraShortestPath(m, adj, 0, 1);
  }

  // Mesh / surface graph Dijkstra
  if (reg.vertices && (reg.cells || reg.faces)) {
    const verts = reg.vertices;
    const extracted = p3ExtractCellsByDimension({
      vertices: verts,
      cells: reg.cells,
      faces: reg.faces,
    });
    const m = verts.length + 2;
    const srcIdx = verts.length;
    const dstIdx = verts.length + 1;
    const adj: { to: number; weight: number }[][] = Array.from({ length: m }, () => []);
    for (const [u, v] of extracted[1]) {
      const w = p3VecDist(verts[u!]!, verts[v!]!);
      adj[u!]!.push({ to: v!, weight: w });
      adj[v!]!.push({ to: u!, weight: w });
    }
    // Connect p1 and p2 to their k=4 closest mesh vertices
    const connectEndpoint = (pt: number[], nodeIdx: number): void => {
      const ranked = verts
        .map((v, idx) => ({ idx, dist: p3VecDist(pt, v) }))
        .sort((x, y) => x.dist - y.dist)
        .slice(0, Math.min(4, verts.length));
      for (const { idx, dist } of ranked) {
        adj[nodeIdx]!.push({ to: idx, weight: dist });
        adj[idx]!.push({ to: nodeIdx, weight: dist });
      }
    };
    connectEndpoint(a, srcIdx);
    connectEndpoint(b, dstIdx);
    return dijkstraShortestPath(m, adj, srcIdx, dstIdx);
  }

  // General non-convex fallback: check if straight segment lies inside region
  let straightOk = true;
  for (let i = 1; i < 32; i++) {
    const t = i / 32;
    const probe = a.map((v, k) => v + t * (b[k]! - v));
    if (!reg.contains(probe)) {
      straightOk = false;
      break;
    }
  }
  if (straightOk) return p3VecDist(a, b);
  // Build k-NN graph over deterministic inside samples
  const samples = [a, b, ...sampleBoxDeterministic(reg.bounds, 256).filter((p) => reg.contains(p))];
  const m = samples.length;
  const adj: { to: number; weight: number }[][] = Array.from({ length: m }, () => []);
  for (let i = 0; i < m; i++) {
    const ranked = samples
      .map((p, j) => ({ j, dist: p3VecDist(samples[i]!, p) }))
      .filter((x) => x.j !== i)
      .sort((x, y) => x.dist - y.dist)
      .slice(0, 8);
    for (const { j, dist } of ranked) {
      const mid = samples[i]!.map((v, k) => 0.5 * (v + samples[j]![k]!));
      if (reg.contains(mid)) {
        adj[i]!.push({ to: j, weight: dist });
        adj[j]!.push({ to: i, weight: dist });
      }
    }
  }
  return dijkstraShortestPath(m, adj, 0, 1);
}

/** Internal re-export of `P3MeshObject` so callers stay typed cleanly. */
export type { P3MeshObject };
