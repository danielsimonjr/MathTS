/**
 * Mathematica-style geometric region primitives:
 * `Circle`, `Disk`, `Ball`, `HalfLine`, `InfiniteLine`, `Triangle`,
 * `SASTriangle`, `RegularPolygon`, `Polygon`, `Simplex`, `ImplicitRegion`,
 * and `MeshRegion`.
 *
 * @packageDocumentation
 */

import { createSeededRng, type SeededRng } from '@danielsimonjr/mathts-core';
import { nativeMatrixRows, type NativeMatrixInput } from '../native-matrix-rows.js';
import { earClipping } from '../polygons-predicates/polygon-ops.js';
import {
  pointInRingsStatus,
  pointToSegmentDist2D,
  ringPerimeter,
  signedRingArea,
  type Ring2D,
} from '../polyshape/polygon-boolean.js';
import { dotVec, normVec, simplexContent, solveLinearSystem } from '../spatial/quickhull-nd.js';
import { simplexBarycentricFull } from '../triangulation/triangulation.js';
import { pointTriangleDistance3D } from './polyhedra.js';
import { type RegionBounds, type RegionObject } from './region-base.js';

/** Options accepted by {@link RegularPolygon}. */
export interface RegularPolygonOptions {
  /** Circumradius `r > 0` (default `1`). */
  radius?: number;
  /** Center `[cx, cy]` (default `[0, 0]`). */
  center?: readonly [number, number];
  /** Initial vertex angle in radians (default `-Math.PI / 2 - Math.PI / n`, flat bottom edge). */
  angle?: number;
}

/** Options accepted by {@link ImplicitRegion}. */
export interface ImplicitRegionOptions {
  /** Optional exact signed distance function `(point) => number`. */
  signedDistance?: (point: readonly number[]) => number;
  /** Monte Carlo sample count used for `measure()` estimation (default `20000`). */
  measureSamples?: number;
  /** Deterministic seed for `measure()` estimation (default `1655`). */
  seed?: number | string;
}

/** Region object exposing explicit polygon vertices. */
export interface PolygonRegion extends RegionObject {
  /** Outer ring vertices. */
  readonly vertices: readonly (readonly number[])[];
  /** Optional hole rings. */
  readonly holes: readonly (readonly (readonly number[])[])[];
}

/** Region object exposing simplex vertices. */
export interface SimplexRegion extends RegionObject {
  /** The `k + 1` vertices of the `k`-simplex. */
  readonly vertices: readonly (readonly number[])[];
}

/** Region object exposing simplicial mesh points and cells. */
export interface MeshRegionObject extends RegionObject {
  /** Vertex coordinates (`n x d`). */
  readonly points: readonly (readonly number[])[];
  /** Cell vertex index tuples (`m x (k + 1)`). */
  readonly cells: readonly (readonly number[])[];
}

function validatePoint(
  p: unknown,
  expectedDim: number | null,
  fn: string,
  label = 'point'
): number[] {
  if (!Array.isArray(p) || p.length === 0) {
    throw new TypeError(`${fn}: ${label} must be a non-empty coordinate array`);
  }
  if (expectedDim !== null && p.length !== expectedDim) {
    throw new RangeError(`${fn}: ${label} must have dimension ${expectedDim} (got ${p.length})`);
  }
  const out = new Array<number>(p.length);
  for (let i = 0; i < p.length; i++) {
    const v = p[i];
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new RangeError(`${fn}: ${label} coordinates must be finite numbers`);
    }
    out[i] = v;
  }
  return out;
}

function validatePositive(v: unknown, fn: string, label: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) {
    throw new RangeError(`${fn}: ${label} must be a finite positive number`);
  }
  return v;
}

/** Gamma(n/2 + 1) exact for integer n >= 0 (used for N-D unit ball volume). */
function gammaHalfPlusOne(d: number): number {
  if (d % 2 === 0) {
    let f = 1;
    for (let k = 2; k <= d / 2; k++) f *= k;
    return f;
  }
  // Gamma(m + 1/2) = sqrt(pi) * (2m)! / (4^m * m!), with m = (d + 1) / 2.
  const m = (d + 1) / 2;
  let val = Math.sqrt(Math.PI);
  for (let k = 0; k < m; k++) val *= k + 0.5;
  return val;
}

/** Standard normal variate via Box–Muller using a deterministic SeededRng. */
function nextNormal(rng: SeededRng): number {
  const u1 = Math.max(1e-15, rng.next());
  const u2 = rng.next();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * 1-D circle (circumference) in 2-D space (Mathematica `Circle` parity).
 *
 * `dimension = 1`, `embeddingDimension = 2`, `measure() = 2 * pi * r`.
 *
 * @param center - Center `[cx, cy]` (default `[0, 0]`).
 * @param radius - Positive radius `r` (default `1`).
 */
export function Circle(center: readonly number[] = [0, 0], radius = 1): RegionObject {
  const c = validatePoint(center, 2, 'Circle', 'center');
  const r = validatePositive(radius, 'Circle', 'radius');
  const [cx, cy] = [c[0]!, c[1]!];

  return {
    kind: 'Circle',
    dimension: 1,
    embeddingDimension: 2,
    contains(point: readonly number[]): boolean {
      if (!Array.isArray(point) || point.length !== 2) {
        throw new RangeError('Circle.contains: expected a 2-D point');
      }
      return Math.abs(Math.hypot(point[0]! - cx, point[1]! - cy) - r) <= 1e-11;
    },
    signedDistance(point: readonly number[]): number {
      if (!Array.isArray(point) || point.length !== 2) {
        throw new RangeError('Circle.signedDistance: expected a 2-D point');
      }
      if (!Number.isFinite(point[0]!) || !Number.isFinite(point[1]!)) return NaN;
      return Math.abs(Math.hypot(point[0]! - cx, point[1]! - cy) - r);
    },
    bounds(): RegionBounds {
      return { min: [cx - r, cy - r], max: [cx + r, cy + r] };
    },
    measure(): number {
      return 2 * Math.PI * r;
    },
    boundaryMeasure(): number {
      return 0;
    },
    sample(rng: SeededRng): number[] {
      const th = 2 * Math.PI * rng.next();
      return [cx + r * Math.cos(th), cy + r * Math.sin(th)];
    },
  };
}

/**
 * Filled 2-D disk (Mathematica `Disk` parity).
 *
 * `dimension = 2`, `measure() = pi * r^2`, `boundaryMeasure() = 2 * pi * r`,
 * `signedDistance(p) = ||p - center|| - r`.
 *
 * @param center - Center `[cx, cy]` (default `[0, 0]`).
 * @param radius - Positive radius `r` (default `1`).
 */
export function Disk(center: readonly number[] = [0, 0], radius = 1): RegionObject {
  const c = validatePoint(center, 2, 'Disk', 'center');
  const r = validatePositive(radius, 'Disk', 'radius');
  const [cx, cy] = [c[0]!, c[1]!];

  return {
    kind: 'Disk',
    dimension: 2,
    embeddingDimension: 2,
    contains(point: readonly number[]): boolean {
      if (!Array.isArray(point) || point.length !== 2) {
        throw new RangeError('Disk.contains: expected a 2-D point');
      }
      return Math.hypot(point[0]! - cx, point[1]! - cy) <= r + 1e-11;
    },
    signedDistance(point: readonly number[]): number {
      if (!Array.isArray(point) || point.length !== 2) {
        throw new RangeError('Disk.signedDistance: expected a 2-D point');
      }
      if (!Number.isFinite(point[0]!) || !Number.isFinite(point[1]!)) return NaN;
      return Math.hypot(point[0]! - cx, point[1]! - cy) - r;
    },
    bounds(): RegionBounds {
      return { min: [cx - r, cy - r], max: [cx + r, cy + r] };
    },
    measure(): number {
      return Math.PI * r * r;
    },
    boundaryMeasure(): number {
      return 2 * Math.PI * r;
    },
    sample(rng: SeededRng): number[] {
      const rho = r * Math.sqrt(rng.next());
      const th = 2 * Math.PI * rng.next();
      return [cx + rho * Math.cos(th), cy + rho * Math.sin(th)];
    },
  };
}

/**
 * Filled `d`-dimensional ball (Mathematica `Ball` parity; defaults to 3-D unit ball).
 *
 * `measure() = pi^(d/2) / Gamma(d/2 + 1) * r^d`,
 * `boundaryMeasure() = d * measure() / r`.
 *
 * @param center - Center point in `R^d` (default `[0, 0, 0]`).
 * @param radius - Positive radius `r` (default `1`).
 */
export function Ball(center: readonly number[] = [0, 0, 0], radius = 1): RegionObject {
  const c = validatePoint(center, null, 'Ball', 'center');
  const r = validatePositive(radius, 'Ball', 'radius');
  const d = c.length;
  const vol = (Math.pow(Math.PI, d / 2) / gammaHalfPlusOne(d)) * Math.pow(r, d);
  const bnd = (d * vol) / r;

  return {
    kind: 'Ball',
    dimension: d,
    embeddingDimension: d,
    contains(point: readonly number[]): boolean {
      if (!Array.isArray(point) || point.length !== d) {
        throw new RangeError(`Ball.contains: expected a ${d}-D point`);
      }
      let s = 0;
      for (let i = 0; i < d; i++) {
        const diff = point[i]! - c[i]!;
        s += diff * diff;
      }
      return Math.sqrt(s) <= r + 1e-11;
    },
    signedDistance(point: readonly number[]): number {
      if (!Array.isArray(point) || point.length !== d) {
        throw new RangeError(`Ball.signedDistance: expected a ${d}-D point`);
      }
      let s = 0;
      for (let i = 0; i < d; i++) {
        const v = point[i]!;
        if (!Number.isFinite(v)) return NaN;
        const diff = v - c[i]!;
        s += diff * diff;
      }
      return Math.sqrt(s) - r;
    },
    bounds(): RegionBounds {
      return {
        min: c.map((v) => v - r),
        max: c.map((v) => v + r),
      };
    },
    measure(): number {
      return vol;
    },
    boundaryMeasure(): number {
      return bnd;
    },
    sample(rng: SeededRng): number[] {
      const dir = new Array<number>(d);
      let normSq = 0;
      for (let i = 0; i < d; i++) {
        const g = nextNormal(rng);
        dir[i] = g;
        normSq += g * g;
      }
      const nrm = Math.sqrt(normSq) || 1;
      const rad = r * Math.pow(rng.next(), 1 / d);
      return c.map((ci, i) => ci + (dir[i]! / nrm) * rad);
    },
  };
}

function parseLineSpec(
  a: readonly number[] | readonly [readonly number[], readonly number[]],
  b: readonly number[] | undefined,
  fn: string
): { origin: number[]; dir: number[]; unitDir: number[]; d: number } {
  let origin: number[];
  let dir: number[];
  if (b === undefined) {
    if (!Array.isArray(a) || a.length !== 2 || !Array.isArray(a[0]) || !Array.isArray(a[1])) {
      throw new TypeError(`${fn}: expected ([p1, p2]) or (origin, direction)`);
    }
    const p1 = validatePoint(a[0], null, fn, 'p1');
    const p2 = validatePoint(a[1], p1.length, fn, 'p2');
    origin = p1;
    dir = p2.map((v, i) => v - p1[i]!);
  } else {
    origin = validatePoint(a, null, fn, 'origin');
    dir = validatePoint(b, origin.length, fn, 'direction');
  }
  const len = normVec(dir);
  if (!(len > 1e-14)) {
    throw new RangeError(`${fn}: direction vector must be non-zero`);
  }
  return { origin, dir, unitDir: dir.map((v) => v / len), d: origin.length };
}

/**
 * 1-D ray `{ origin + t * direction : t >= 0 }` in `R^d` (Mathematica `HalfLine` parity).
 *
 * Accepts either `HalfLine([p1, p2])` (ray from `p1` through `p2`) or
 * `HalfLine(origin, direction)`.
 */
export function HalfLine(
  originOrPair: readonly number[] | readonly [readonly number[], readonly number[]],
  direction?: readonly number[]
): RegionObject {
  const { origin, unitDir, d } = parseLineSpec(originOrPair, direction, 'HalfLine');

  const distToRay = (p: readonly number[]): number => {
    if (!Array.isArray(p) || p.length !== d) {
      throw new RangeError(`HalfLine: expected a ${d}-D point`);
    }
    let t = 0;
    for (let i = 0; i < d; i++) {
      if (!Number.isFinite(p[i]!)) return NaN;
      t += (p[i]! - origin[i]!) * unitDir[i]!;
    }
    const tc = Math.max(0, t);
    let sq = 0;
    for (let i = 0; i < d; i++) {
      const diff = p[i]! - (origin[i]! + tc * unitDir[i]!);
      sq += diff * diff;
    }
    return Math.sqrt(sq);
  };

  return {
    kind: 'HalfLine',
    dimension: 1,
    embeddingDimension: d,
    contains(point: readonly number[]): boolean {
      const dist = distToRay(point);
      return Number.isFinite(dist) && dist <= 1e-11;
    },
    signedDistance(point: readonly number[]): number {
      return distToRay(point);
    },
    bounds(): RegionBounds {
      const min = new Array<number>(d);
      const max = new Array<number>(d);
      for (let i = 0; i < d; i++) {
        const u = unitDir[i]!;
        min[i] = u < -1e-14 ? -Infinity : origin[i]!;
        max[i] = u > 1e-14 ? Infinity : origin[i]!;
      }
      return { min, max };
    },
    measure(): number {
      return Infinity;
    },
    boundaryMeasure(): number {
      return 1;
    },
    sample(): number[] {
      throw new RangeError('HalfLine.sample: cannot uniformly sample an unbounded HalfLine');
    },
  };
}

/**
 * 1-D infinite line `{ p1 + t * direction : t in R }` in `R^d` (Mathematica
 * `InfiniteLine` parity).
 *
 * Accepts either `InfiniteLine([p1, p2])` or `InfiniteLine(point, direction)`.
 */
export function InfiniteLine(
  pointOrPair: readonly number[] | readonly [readonly number[], readonly number[]],
  direction?: readonly number[]
): RegionObject {
  const { origin, unitDir, d } = parseLineSpec(pointOrPair, direction, 'InfiniteLine');

  const distToLine = (p: readonly number[]): number => {
    if (!Array.isArray(p) || p.length !== d) {
      throw new RangeError(`InfiniteLine: expected a ${d}-D point`);
    }
    let t = 0;
    for (let i = 0; i < d; i++) {
      if (!Number.isFinite(p[i]!)) return NaN;
      t += (p[i]! - origin[i]!) * unitDir[i]!;
    }
    let sq = 0;
    for (let i = 0; i < d; i++) {
      const diff = p[i]! - (origin[i]! + t * unitDir[i]!);
      sq += diff * diff;
    }
    return Math.sqrt(sq);
  };

  return {
    kind: 'InfiniteLine',
    dimension: 1,
    embeddingDimension: d,
    contains(point: readonly number[]): boolean {
      const dist = distToLine(point);
      return Number.isFinite(dist) && dist <= 1e-11;
    },
    signedDistance(point: readonly number[]): number {
      return distToLine(point);
    },
    bounds(): RegionBounds {
      const min = new Array<number>(d);
      const max = new Array<number>(d);
      for (let i = 0; i < d; i++) {
        const active = Math.abs(unitDir[i]!) > 1e-14;
        min[i] = active ? -Infinity : origin[i]!;
        max[i] = active ? Infinity : origin[i]!;
      }
      return { min, max };
    },
    measure(): number {
      return Infinity;
    },
    boundaryMeasure(): number {
      return 0;
    },
    sample(): number[] {
      throw new RangeError(
        'InfiniteLine.sample: cannot uniformly sample an unbounded InfiniteLine'
      );
    },
  };
}

/**
 * 2-D or 3-D triangle region (Mathematica `Triangle` parity).
 *
 * @param verticesInput - Three vertices `[a, b, c]` in 2-D or 3-D.
 */
export function Triangle(verticesInput: NativeMatrixInput<number[][]>): PolygonRegion {
  const verts = nativeMatrixRows(verticesInput);
  if (!Array.isArray(verts) || verts.length !== 3) {
    throw new TypeError('Triangle: expected exactly 3 vertices');
  }
  const d = verts[0]?.length ?? 0;
  if (d !== 2 && d !== 3) {
    throw new RangeError(`Triangle: vertices must be 2-D or 3-D (got ${d})`);
  }
  const cleanVerts = verts.map((v) => validatePoint(v, d, 'Triangle', 'vertex'));
  const [a, b, c] = [cleanVerts[0]!, cleanVerts[1]!, cleanVerts[2]!];
  const triArea = simplexContent([a, b, c]);
  const perim =
    normVec(b.map((v, i) => v - a[i]!)) +
    normVec(c.map((v, i) => v - b[i]!)) +
    normVec(a.map((v, i) => v - c[i]!));

  const minPt = Array.from({ length: d }, (_, j) => Math.min(a[j]!, b[j]!, c[j]!));
  const maxPt = Array.from({ length: d }, (_, j) => Math.max(a[j]!, b[j]!, c[j]!));

  const contains2D = (p: readonly number[]): boolean => {
    const status = pointInRingsStatus(p[0]!, p[1]!, [[a, b, c]]);
    return status.inPolygon;
  };

  const dist2D = (p: readonly number[]): number => {
    if (!Number.isFinite(p[0]!) || !Number.isFinite(p[1]!)) return NaN;
    const d0 = pointToSegmentDist2D(p[0]!, p[1]!, a[0]!, a[1]!, b[0]!, b[1]!);
    const d1 = pointToSegmentDist2D(p[0]!, p[1]!, b[0]!, b[1]!, c[0]!, c[1]!);
    const d2 = pointToSegmentDist2D(p[0]!, p[1]!, c[0]!, c[1]!, a[0]!, a[1]!);
    const minD = Math.min(d0, d1, d2);
    if (minD <= 1e-12) return 0;
    return contains2D(p) ? -minD : minD;
  };

  return {
    kind: 'Triangle',
    dimension: 2,
    embeddingDimension: d,
    vertices: cleanVerts,
    holes: [],
    contains(point: readonly number[]): boolean {
      if (!Array.isArray(point) || point.length !== d) {
        throw new RangeError(`Triangle.contains: expected a ${d}-D point`);
      }
      if (!point.every((v) => Number.isFinite(v))) return false;
      return d === 2 ? contains2D(point) : pointTriangleDistance3D(point, a, b, c) <= 1e-11;
    },
    signedDistance(point: readonly number[]): number {
      if (!Array.isArray(point) || point.length !== d) {
        throw new RangeError(`Triangle.signedDistance: expected a ${d}-D point`);
      }
      if (!point.every((v) => Number.isFinite(v))) return NaN;
      return d === 2 ? dist2D(point) : pointTriangleDistance3D(point, a, b, c);
    },
    bounds(): RegionBounds {
      return { min: minPt.slice(), max: maxPt.slice() };
    },
    measure(): number {
      return triArea;
    },
    boundaryMeasure(): number {
      return perim;
    },
    sample(rng: SeededRng): number[] {
      const r1 = Math.sqrt(rng.next());
      const r2 = rng.next();
      const w0 = 1 - r1;
      const w1 = r1 * (1 - r2);
      const w2 = r1 * r2;
      return Array.from({ length: d }, (_, j) => w0 * a[j]! + w1 * b[j]! + w2 * c[j]!);
    },
  };
}

/**
 * Side-Angle-Side triangle (Mathematica `SASTriangle[a, gamma, b]` parity).
 *
 * Vertices: `[0, 0]`, `[b, 0]`, `[a * cos(gamma), a * sin(gamma)]`, with
 * included angle `gamma` (in radians, `0 < gamma < pi`), area `0.5 * a * b * sin(gamma)`.
 *
 * @param a - Length of side adjacent to `gamma`.
 * @param gamma - Included angle in radians (`0 < gamma < pi`).
 * @param b - Length of base side adjacent to `gamma`.
 */
export function SASTriangle(a: number, gamma: number, b: number): PolygonRegion {
  validatePositive(a, 'SASTriangle', 'a');
  validatePositive(b, 'SASTriangle', 'b');
  if (typeof gamma !== 'number' || !Number.isFinite(gamma) || !(gamma > 0 && gamma < Math.PI)) {
    throw new RangeError('SASTriangle: gamma must lie strictly in (0, pi)');
  }
  return Triangle([
    [0, 0],
    [b, 0],
    [a * Math.cos(gamma), a * Math.sin(gamma)],
  ]);
}

/**
 * 2-D polygon region with optional holes (Mathematica `Polygon` parity).
 *
 * @param verticesInput - Outer boundary vertices (`N x 2`, `N >= 3`).
 * @param holesInput - Optional array of hole rings.
 */
export function Polygon(
  verticesInput: NativeMatrixInput<number[][]>,
  holesInput: readonly (readonly (readonly number[])[])[] = []
): PolygonRegion {
  const raw = nativeMatrixRows(verticesInput);
  if (!Array.isArray(raw) || raw.length < 3) {
    throw new TypeError('Polygon: requires at least 3 2-D vertices');
  }
  const outer: Ring2D = raw.map((p) => {
    const v = validatePoint(p, 2, 'Polygon', 'vertex');
    return [v[0]!, v[1]!];
  });
  if (signedRingArea(outer) < 0) outer.reverse();

  const holes: Ring2D[] = holesInput.map((h) => {
    if (!Array.isArray(h) || h.length < 3) {
      throw new RangeError('Polygon: every hole must have at least 3 vertices');
    }
    const ring: Ring2D = h.map((p) => {
      const v = validatePoint(p, 2, 'Polygon', 'hole vertex');
      return [v[0]!, v[1]!];
    });
    if (signedRingArea(ring) > 0) ring.reverse();
    return ring;
  });

  const allRings: Ring2D[] = [outer, ...holes];
  const outerArea = Math.abs(signedRingArea(outer));
  const holeArea = holes.reduce((s, h) => s + Math.abs(signedRingArea(h)), 0);
  const polyArea = Math.max(0, outerArea - holeArea);
  const perim = allRings.reduce((s, r) => s + ringPerimeter(r), 0);

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of outer) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  // Precompute ear-clipping triangulation for exact O(1) uniform sampling when no holes exist.
  let cachedTris: [number, number, number][] | null = null;
  let cachedCumAreas: number[] | null = null;
  if (holes.length === 0) {
    try {
      const tris = earClipping(outer);
      if (tris.length > 0) {
        cachedTris = tris;
        cachedCumAreas = [];
        let acc = 0;
        for (const [i, j, k] of tris) {
          acc += simplexContent([outer[i]!, outer[j]!, outer[k]!]);
          cachedCumAreas.push(acc);
        }
      }
    } catch {
      cachedTris = null;
      cachedCumAreas = null;
    }
  }

  return {
    kind: 'Polygon',
    dimension: 2,
    embeddingDimension: 2,
    vertices: outer,
    holes,
    contains(point: readonly number[]): boolean {
      if (!Array.isArray(point) || point.length !== 2) {
        throw new RangeError('Polygon.contains: expected a 2-D point');
      }
      return pointInRingsStatus(point[0]!, point[1]!, allRings).inPolygon;
    },
    signedDistance(point: readonly number[]): number {
      if (!Array.isArray(point) || point.length !== 2) {
        throw new RangeError('Polygon.signedDistance: expected a 2-D point');
      }
      const [px, py] = [point[0]!, point[1]!];
      if (!Number.isFinite(px) || !Number.isFinite(py)) return NaN;
      let minD = Infinity;
      for (const r of allRings) {
        const m = r.length;
        for (let i = 0; i < m; i++) {
          const a = r[i]!;
          const b = r[(i + 1) % m]!;
          const d = pointToSegmentDist2D(px, py, a[0], a[1], b[0], b[1]);
          if (d < minD) minD = d;
        }
      }
      if (minD <= 1e-12) return 0;
      const status = pointInRingsStatus(px, py, allRings);
      return status.inPolygon ? -minD : minD;
    },
    bounds(): RegionBounds {
      return { min: [minX, minY], max: [maxX, maxY] };
    },
    measure(): number {
      return polyArea;
    },
    boundaryMeasure(): number {
      return perim;
    },
    sample(rng: SeededRng): number[] {
      if (cachedTris !== null && cachedCumAreas !== null && cachedCumAreas.length > 0) {
        const total = cachedCumAreas[cachedCumAreas.length - 1]!;
        const target = rng.next() * total;
        let idx = 0;
        while (idx + 1 < cachedCumAreas.length && cachedCumAreas[idx]! < target) idx++;
        const [i, j, k] = cachedTris[idx]!;
        const a = outer[i]!;
        const b = outer[j]!;
        const c = outer[k]!;
        const r1 = Math.sqrt(rng.next());
        const r2 = rng.next();
        const w0 = 1 - r1;
        const w1 = r1 * (1 - r2);
        const w2 = r1 * r2;
        return [w0 * a[0] + w1 * b[0] + w2 * c[0], w0 * a[1] + w1 * b[1] + w2 * c[1]];
      }
      const w = maxX - minX;
      const h = maxY - minY;
      for (let attempt = 0; attempt < 200_000; attempt++) {
        const x = minX + rng.next() * w;
        const y = minY + rng.next() * h;
        if (pointInRingsStatus(x, y, allRings).inPolygon) return [x, y];
      }
      return outer[0]!.slice();
    },
  };
}

/**
 * Regular `n`-sided polygon region (Mathematica `RegularPolygon` parity).
 *
 * Defaults to circumradius `1` centered at `[0, 0]` (`measure() = (n / 2) * r^2 * sin(2*pi/n)`).
 *
 * @param n - Number of sides (integer `>= 3`).
 * @param radiusOrOptions - Circumradius `r > 0` or `{ radius, center, angle }`.
 */
export function RegularPolygon(
  n: number,
  radiusOrOptions: number | RegularPolygonOptions = 1
): PolygonRegion {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 3) {
    throw new RangeError(`RegularPolygon: n must be an integer >= 3 (got ${String(n)})`);
  }
  let radius = 1;
  let center: readonly [number, number] = [0, 0];
  let startAngle = -Math.PI / 2 - Math.PI / n;

  if (typeof radiusOrOptions === 'number') {
    radius = validatePositive(radiusOrOptions, 'RegularPolygon', 'radius');
  } else if (typeof radiusOrOptions === 'object' && radiusOrOptions !== null) {
    if (radiusOrOptions.radius !== undefined) {
      radius = validatePositive(radiusOrOptions.radius, 'RegularPolygon', 'radius');
    }
    if (radiusOrOptions.center !== undefined) {
      const c = validatePoint(radiusOrOptions.center, 2, 'RegularPolygon', 'center');
      center = [c[0]!, c[1]!];
    }
    if (radiusOrOptions.angle !== undefined) {
      if (typeof radiusOrOptions.angle !== 'number' || !Number.isFinite(radiusOrOptions.angle)) {
        throw new RangeError('RegularPolygon: angle must be finite');
      }
      startAngle = radiusOrOptions.angle;
    }
  } else {
    throw new TypeError('RegularPolygon: second argument must be a radius or options object');
  }

  const verts: number[][] = [];
  for (let k = 0; k < n; k++) {
    const th = startAngle + (2 * Math.PI * k) / n;
    verts.push([center[0] + radius * Math.cos(th), center[1] + radius * Math.sin(th)]);
  }
  return Polygon(verts);
}

/**
 * General `k`-simplex in `R^d` (`k + 1` vertices, `0 <= k <= d`; Mathematica `Simplex` parity).
 *
 * Computes exact `k`-dimensional volume via the Gram determinant, exact
 * `(k-1)`-boundary measure via facet sums, exact barycentric containment, and
 * exact uniform Dirichlet(1, ..., 1) sampling.
 *
 * @param verticesInput - Array of `k + 1` vertices in `R^d`.
 */
export function Simplex(verticesInput: NativeMatrixInput<number[][]>): SimplexRegion {
  const raw = nativeMatrixRows(verticesInput);
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new TypeError('Simplex: requires at least 1 vertex');
  }
  const d = raw[0]?.length ?? 0;
  if (d < 1) throw new RangeError('Simplex: vertex dimension must be >= 1');
  const verts = raw.map((v) => validatePoint(v, d, 'Simplex', 'vertex'));
  const k = verts.length - 1;
  if (k > d) {
    throw new RangeError(`Simplex: ${k + 1} vertices cannot form a simplex in ${d}-D space`);
  }

  const content = simplexContent(verts);
  let boundarySum = 0;
  if (k === 1) {
    boundarySum = 2; // 2 endpoints
  } else if (k >= 2) {
    for (let skip = 0; skip <= k; skip++) {
      const facet = verts.filter((_, idx) => idx !== skip);
      boundarySum += simplexContent(facet);
    }
  }

  const minPt = verts[0]!.slice();
  const maxPt = verts[0]!.slice();
  for (let i = 1; i < verts.length; i++) {
    for (let j = 0; j < d; j++) {
      if (verts[i]![j]! < minPt[j]!) minPt[j] = verts[i]![j]!;
      if (verts[i]![j]! > maxPt[j]!) maxPt[j] = verts[i]![j]!;
    }
  }

  // Least-squares barycentric coordinates of p relative to verts: solve (E^T E) w = E^T (p - v0).
  const p0 = verts[0]!;
  const E: number[][] = [];
  for (let i = 1; i <= k; i++) {
    E.push(verts[i]!.map((v, j) => v - p0[j]!));
  }
  const G: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  for (let i = 0; i < k; i++) {
    for (let j = i; j < k; j++) {
      const val = dotVec(E[i]!, E[j]!);
      G[i]![j] = val;
      G[j]![i] = val;
    }
  }

  const barycentricCoords = (
    point: readonly number[]
  ): { weights: number[]; residual: number } | null => {
    if (k === 0) {
      const dist = normVec(point.map((v, j) => v - p0[j]!));
      return { weights: [1], residual: dist };
    }
    const diff = point.map((v, j) => v - p0[j]!);
    const rhs = E.map((row) => dotVec(row, diff));
    const sol = solveLinearSystem(G, rhs);
    if (sol === null) return null;
    let sum = 0;
    for (const s of sol) sum += s;
    const weights = [1 - sum, ...sol];
    const proj = new Array<number>(d).fill(0);
    for (let i = 0; i <= k; i++) {
      for (let j = 0; j < d; j++) proj[j]! += weights[i]! * verts[i]![j]!;
    }
    const residual = normVec(point.map((v, j) => v - proj[j]!));
    return { weights, residual };
  };

  // Recursive exact unsigned distance from point to simplex (projects onto affine hull,
  // or recurses onto facets when outside).
  const distToSimplex = (pts: readonly (readonly number[])[], p: readonly number[]): number => {
    const m = pts.length;
    if (m === 1) return normVec(p.map((v, j) => v - pts[0]![j]!));
    if (m === 2) {
      const a = pts[0]!;
      const b = pts[1]!;
      const ab = b.map((v, j) => v - a[j]!);
      const lenSq = dotVec(ab, ab);
      const t =
        lenSq === 0
          ? 0
          : Math.max(
              0,
              Math.min(
                1,
                dotVec(
                  p.map((v, j) => v - a[j]!),
                  ab
                ) / lenSq
              )
            );
      return normVec(p.map((v, j) => v - (a[j]! + t * ab[j]!)));
    }
    const subE: number[][] = [];
    for (let i = 1; i < m; i++) subE.push(pts[i]!.map((v, j) => v - pts[0]![j]!));
    const subG: number[][] = Array.from({ length: m - 1 }, () => new Array<number>(m - 1).fill(0));
    for (let i = 0; i < m - 1; i++) {
      for (let j = i; j < m - 1; j++) {
        const val = dotVec(subE[i]!, subE[j]!);
        subG[i]![j] = val;
        subG[j]![i] = val;
      }
    }
    const diff = p.map((v, j) => v - pts[0]![j]!);
    const sol = solveLinearSystem(
      subG,
      subE.map((row) => dotVec(row, diff))
    );
    if (sol !== null) {
      let s = 0;
      for (const v of sol) s += v;
      const w = [1 - s, ...sol];
      if (w.every((v) => v >= -1e-12)) {
        const proj = new Array<number>(d).fill(0);
        for (let i = 0; i < m; i++) {
          for (let j = 0; j < d; j++) proj[j]! += w[i]! * pts[i]![j]!;
        }
        return normVec(p.map((v, j) => v - proj[j]!));
      }
    }
    let best = Infinity;
    for (let skip = 0; skip < m; skip++) {
      const facet = pts.filter((_, idx) => idx !== skip);
      const df = distToSimplex(facet, p);
      if (df < best) best = df;
    }
    return best;
  };

  return {
    kind: 'Simplex',
    dimension: k,
    embeddingDimension: d,
    vertices: verts,
    contains(point: readonly number[]): boolean {
      if (!Array.isArray(point) || point.length !== d) {
        throw new RangeError(`Simplex.contains: expected a ${d}-D point`);
      }
      if (!point.every((v) => Number.isFinite(v))) return false;
      const res = barycentricCoords(point);
      if (res === null) return false;
      return res.residual <= 1e-11 && res.weights.every((w) => w >= -1e-11);
    },
    signedDistance(point: readonly number[]): number {
      if (!Array.isArray(point) || point.length !== d) {
        throw new RangeError(`Simplex.signedDistance: expected a ${d}-D point`);
      }
      if (!point.every((v) => Number.isFinite(v))) return NaN;
      if (k < d) return distToSimplex(verts, point);
      // Full-dimensional simplex: distance to boundary facets with negative sign inside.
      let minFacet = Infinity;
      for (let skip = 0; skip <= k; skip++) {
        const facet = verts.filter((_, idx) => idx !== skip);
        const df = distToSimplex(facet, point);
        if (df < minFacet) minFacet = df;
      }
      if (minFacet <= 1e-12) return 0;
      const res = barycentricCoords(point);
      const inside = res !== null && res.weights.every((w) => w >= -1e-11);
      return inside ? -minFacet : minFacet;
    },
    bounds(): RegionBounds {
      return { min: minPt.slice(), max: maxPt.slice() };
    },
    measure(): number {
      return content;
    },
    boundaryMeasure(): number {
      return boundarySum;
    },
    sample(rng: SeededRng): number[] {
      // Exact Dirichlet(1, ..., 1) weights: -ln(U_i) normalized to sum to 1.
      const expW = new Array<number>(k + 1);
      let sum = 0;
      for (let i = 0; i <= k; i++) {
        const e = -Math.log(Math.max(1e-15, rng.next()));
        expW[i] = e;
        sum += e;
      }
      const pt = new Array<number>(d).fill(0);
      for (let i = 0; i <= k; i++) {
        const wi = expW[i]! / sum;
        for (let j = 0; j < d; j++) pt[j]! += wi * verts[i]![j]!;
      }
      return pt;
    },
  };
}

function isIntervalList(
  b: RegionBounds | readonly (readonly [number, number])[]
): b is readonly (readonly [number, number])[] {
  return Array.isArray(b);
}

/**
 * Region defined implicitly by a boolean membership predicate and bounding box
 * (Mathematica `ImplicitRegion` parity).
 *
 * @param predicate - Membership function `(point) => boolean`.
 * @param boundsInput - Either `{ min, max }` or per-axis intervals `[[min0, max0], ...]`.
 * @param options - Optional `{ signedDistance, measureSamples, seed }`.
 */
export function ImplicitRegion(
  predicate: (point: readonly number[]) => boolean,
  boundsInput: RegionBounds | readonly (readonly [number, number])[],
  options: ImplicitRegionOptions = {}
): RegionObject {
  if (typeof predicate !== 'function') {
    throw new TypeError('ImplicitRegion: predicate must be a function');
  }
  let minPt: number[];
  let maxPt: number[];
  if (isIntervalList(boundsInput)) {
    if (boundsInput.length === 0) {
      throw new RangeError('ImplicitRegion: bounds array must be non-empty');
    }
    minPt = [];
    maxPt = [];
    for (const pair of boundsInput) {
      if (
        !Array.isArray(pair) ||
        pair.length !== 2 ||
        !Number.isFinite(pair[0]) ||
        !Number.isFinite(pair[1]) ||
        pair[0] > pair[1]
      ) {
        throw new RangeError(
          'ImplicitRegion: each bound must be a finite [min, max] with min <= max'
        );
      }
      minPt.push(pair[0]);
      maxPt.push(pair[1]);
    }
  } else if (
    typeof boundsInput === 'object' &&
    boundsInput !== null &&
    Array.isArray(boundsInput.min) &&
    Array.isArray(boundsInput.max)
  ) {
    minPt = validatePoint(boundsInput.min, null, 'ImplicitRegion', 'bounds.min');
    maxPt = validatePoint(boundsInput.max, minPt.length, 'ImplicitRegion', 'bounds.max');
    for (let i = 0; i < minPt.length; i++) {
      if (minPt[i]! > maxPt[i]!) {
        throw new RangeError('ImplicitRegion: bounds.min must be <= bounds.max in every axis');
      }
    }
  } else {
    throw new TypeError('ImplicitRegion: bounds must be { min, max } or [[min0, max0], ...]');
  }

  const d = minPt.length;
  const spans = maxPt.map((hi, i) => hi - minPt[i]!);
  const boxVolume = spans.reduce((p, s) => p * s, 1);
  const sampleCount = options.measureSamples ?? 20_000;
  const seed = options.seed ?? 1655;
  let cachedMeasure: number | null = null;

  const contains = (point: readonly number[]): boolean => {
    if (!Array.isArray(point) || point.length !== d) {
      throw new RangeError(`ImplicitRegion.contains: expected a ${d}-D point`);
    }
    for (let i = 0; i < d; i++) {
      const v = point[i]!;
      if (!Number.isFinite(v) || v < minPt[i]! - 1e-12 || v > maxPt[i]! + 1e-12) return false;
    }
    return Boolean(predicate(point));
  };

  return {
    kind: 'ImplicitRegion',
    dimension: d,
    embeddingDimension: d,
    contains,
    signedDistance(point: readonly number[]): number {
      if (!Array.isArray(point) || point.length !== d) {
        throw new RangeError(`ImplicitRegion.signedDistance: expected a ${d}-D point`);
      }
      if (!point.every((v) => Number.isFinite(v))) return NaN;
      if (options.signedDistance) return options.signedDistance(point);
      // Fallback: signed distance to bounding box if outside, else small negative indicator.
      let outSq = 0;
      for (let i = 0; i < d; i++) {
        const v = point[i]!;
        if (v < minPt[i]!) outSq += (minPt[i]! - v) ** 2;
        else if (v > maxPt[i]!) outSq += (v - maxPt[i]!) ** 2;
      }
      if (outSq > 0) return Math.sqrt(outSq);
      return contains(point) ? -1 : 1;
    },
    bounds(): RegionBounds {
      return { min: minPt.slice(), max: maxPt.slice() };
    },
    measure(): number {
      if (cachedMeasure !== null) return cachedMeasure;
      if (boxVolume <= 0) {
        cachedMeasure = 0;
        return 0;
      }
      const rng = createSeededRng(seed);
      let hits = 0;
      const pt = new Array<number>(d);
      for (let k = 0; k < sampleCount; k++) {
        for (let i = 0; i < d; i++) pt[i] = minPt[i]! + rng.next() * spans[i]!;
        if (predicate(pt)) hits += 1;
      }
      cachedMeasure = (hits / sampleCount) * boxVolume;
      return cachedMeasure;
    },
    boundaryMeasure(): number {
      return NaN;
    },
    sample(rng: SeededRng): number[] {
      for (let attempt = 0; attempt < 200_000; attempt++) {
        const pt = new Array<number>(d);
        for (let i = 0; i < d; i++) pt[i] = minPt[i]! + rng.next() * spans[i]!;
        if (predicate(pt)) return pt;
      }
      throw new RangeError('ImplicitRegion.sample: failed to draw point inside region');
    },
  };
}

/**
 * Simplicial mesh region (Mathematica `MeshRegion` parity).
 *
 * Supports 2-D triangle meshes, 3-D triangle surface meshes, and 3-D
 * tetrahedral meshes, with exact measure, boundary measure, containment,
 * signed distance, and exact measure-weighted uniform sampling.
 *
 * @param pointsInput - Vertex coordinate table (`n x d`).
 * @param cellsInput - Simplex index tuples (`m x (k + 1)`).
 */
export function MeshRegion(
  pointsInput: NativeMatrixInput<number[][]>,
  cellsInput: NativeMatrixInput<number[][]>
): MeshRegionObject {
  const rawPts = nativeMatrixRows(pointsInput);
  const rawCells = nativeMatrixRows(cellsInput);
  if (
    !Array.isArray(rawPts) ||
    rawPts.length === 0 ||
    !Array.isArray(rawCells) ||
    rawCells.length === 0
  ) {
    throw new TypeError('MeshRegion: requires non-empty points and cells arrays');
  }
  const d = rawPts[0]?.length ?? 0;
  if (d < 2) throw new RangeError('MeshRegion: point dimension must be >= 2');
  const points = rawPts.map((p) => validatePoint(p, d, 'MeshRegion', 'point'));
  const cellLen = rawCells[0]?.length ?? 0;
  if (cellLen < 2) throw new RangeError('MeshRegion: each cell must have at least 2 vertices');
  const k = cellLen - 1;
  const cells = rawCells.map((c) => {
    if (!Array.isArray(c) || c.length !== cellLen) {
      throw new TypeError(`MeshRegion: every cell must have ${cellLen} vertex indices`);
    }
    return c.map((vi) => {
      if (!Number.isInteger(vi) || vi < 0 || vi >= points.length) {
        throw new RangeError(`MeshRegion: cell vertex index ${String(vi)} out of range`);
      }
      return vi;
    });
  });

  const cellMeasures: number[] = [];
  const cumMeasures: number[] = [];
  let totalMeasure = 0;
  for (const c of cells) {
    const m = simplexContent(c.map((vi) => points[vi]!));
    cellMeasures.push(m);
    totalMeasure += m;
    cumMeasures.push(totalMeasure);
  }

  // Extract boundary facets (shared by only 1 cell).
  const facetCounts = new Map<string, { facet: number[]; count: number }>();
  for (const c of cells) {
    for (let opp = 0; opp < cellLen; opp++) {
      const f: number[] = [];
      for (let j = 0; j < cellLen; j++) {
        if (j !== opp) f.push(c[j]!);
      }
      const key = f
        .slice()
        .sort((a, b) => a - b)
        .join(',');
      const cur = facetCounts.get(key);
      if (cur) cur.count += 1;
      else facetCounts.set(key, { facet: f, count: 1 });
    }
  }
  const boundaryFacets: number[][] = [];
  let boundaryMeasureSum = 0;
  for (const entry of facetCounts.values()) {
    if (entry.count === 1) {
      boundaryFacets.push(entry.facet);
      boundaryMeasureSum += simplexContent(entry.facet.map((vi) => points[vi]!));
    }
  }

  const minPt = points[0]!.slice();
  const maxPt = points[0]!.slice();
  for (let i = 1; i < points.length; i++) {
    for (let j = 0; j < d; j++) {
      if (points[i]![j]! < minPt[j]!) minPt[j] = points[i]![j]!;
      if (points[i]![j]! > maxPt[j]!) maxPt[j] = points[i]![j]!;
    }
  }

  const contains = (point: readonly number[]): boolean => {
    if (!Array.isArray(point) || point.length !== d) {
      throw new RangeError(`MeshRegion.contains: expected a ${d}-D point`);
    }
    if (!point.every((v) => Number.isFinite(v))) return false;
    if (k === d) {
      for (const c of cells) {
        const b = simplexBarycentricFull(
          c.map((vi) => points[vi]!),
          point
        );
        if (b !== null && b.every((w) => w >= -1e-11)) return true;
      }
      return false;
    }
    if (k === 2 && d === 3) {
      for (const c of cells) {
        if (
          pointTriangleDistance3D(point, points[c[0]!]!, points[c[1]!]!, points[c[2]!]!) <= 1e-11
        ) {
          return true;
        }
      }
      return false;
    }
    for (const c of cells) {
      if (Simplex(c.map((vi) => points[vi]!)).contains(point)) return true;
    }
    return false;
  };

  return {
    kind: 'MeshRegion',
    dimension: k,
    embeddingDimension: d,
    points,
    cells,
    contains,
    signedDistance(point: readonly number[]): number {
      if (!Array.isArray(point) || point.length !== d) {
        throw new RangeError(`MeshRegion.signedDistance: expected a ${d}-D point`);
      }
      if (!point.every((v) => Number.isFinite(v))) return NaN;
      if (k === 2 && d === 2) {
        let minD = Infinity;
        for (const [u, v] of boundaryFacets) {
          const a = points[u!]!;
          const b = points[v!]!;
          const dist = pointToSegmentDist2D(point[0]!, point[1]!, a[0]!, a[1]!, b[0]!, b[1]!);
          if (dist < minD) minD = dist;
        }
        if (minD <= 1e-12) return 0;
        return contains(point) ? -minD : minD;
      }
      if (k === 3 && d === 3) {
        let minD = Infinity;
        for (const f of boundaryFacets) {
          const dist = pointTriangleDistance3D(
            point,
            points[f[0]!]!,
            points[f[1]!]!,
            points[f[2]!]!
          );
          if (dist < minD) minD = dist;
        }
        if (minD <= 1e-12) return 0;
        return contains(point) ? -minD : minD;
      }
      if (k === 2 && d === 3) {
        let minD = Infinity;
        for (const c of cells) {
          const dist = pointTriangleDistance3D(
            point,
            points[c[0]!]!,
            points[c[1]!]!,
            points[c[2]!]!
          );
          if (dist < minD) minD = dist;
        }
        return minD;
      }
      let minD = Infinity;
      for (const c of cells) {
        const dist = Math.abs(Simplex(c.map((vi) => points[vi]!)).signedDistance(point));
        if (dist < minD) minD = dist;
      }
      return k === d && contains(point) ? -minD : minD;
    },
    bounds(): RegionBounds {
      return { min: minPt.slice(), max: maxPt.slice() };
    },
    measure(): number {
      return totalMeasure;
    },
    boundaryMeasure(): number {
      return boundaryMeasureSum;
    },
    sample(rng: SeededRng): number[] {
      if (!(totalMeasure > 0)) {
        throw new RangeError('MeshRegion.sample: cannot sample from zero-measure mesh');
      }
      const target = rng.next() * totalMeasure;
      let idx = 0;
      while (idx + 1 < cumMeasures.length && cumMeasures[idx]! < target) idx++;
      const cell = cells[idx]!;
      const expW = new Array<number>(cellLen);
      let sum = 0;
      for (let i = 0; i < cellLen; i++) {
        const e = -Math.log(Math.max(1e-15, rng.next()));
        expW[i] = e;
        sum += e;
      }
      const pt = new Array<number>(d).fill(0);
      for (let i = 0; i < cellLen; i++) {
        const wi = expW[i]! / sum;
        const v = points[cell[i]!]!;
        for (let j = 0; j < d; j++) pt[j]! += wi * v[j]!;
      }
      return pt;
    },
  };
}
