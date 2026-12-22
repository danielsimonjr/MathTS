/**
 * Surface/solid region primitives (`Sphere`, `SphericalShell`, `Tetrahedron`,
 * `Torus`, `Tube`), triangle construction & centers (`SSSTriangle`, `TriangleCenter`),
 * exact winding numbers & winding-rule polygons (`WindingCount`, `WindingPolygon`),
 * and region predicates (`SolidRegionQ`, `SpatialObservationRegionQ`) for #1658
 * (Mathematica parity).
 *
 * @packageDocumentation
 */

import { pointInTriangle, polygonIsConvex } from '../polygons-predicates/predicates.js';

// =============================================================================
// Public Types (structurally compatible with Region / Mesh / Polyhedron shapes)
// =============================================================================

/** Structural base interface for geometric regions in `#1658`. */
export interface SpatialRegionObject {
  /** Runtime discriminator tag (`'Region'`). */
  readonly _type: 'Region';
  /** Concrete region kind string. */
  readonly kind: string;
  /** Ambient Euclidean space dimension `d >= 1`. */
  readonly embeddingDimension: number;
  /** Intrinsic topological dimension (`-Infinity` for empty). */
  readonly regionDimension: number;
  /** Whether the region is bounded. */
  readonly bounded: boolean;
  /** Whether the region is convex. */
  readonly convex: boolean;
  /** Whether all defining parameters are concrete finite numbers. */
  readonly constant: boolean;
  /** Test membership of a point in `R^d`. */
  contains(point: readonly number[]): boolean;
  /** Axis-aligned bounding box `[[min_0, max_0], ...]`. */
  bounds(): [number, number][];
  /** Exact or discretized region measure (length/area/volume). */
  measure(): number;
}

/** `(d - 1)`-dimensional spherical surface shell (`Sphere[center, r]`). */
export interface SphereSurfaceRegion extends SpatialRegionObject {
  readonly kind: 'sphere';
  /** Center coordinates in `R^d`. */
  readonly center: number[];
  /** Sphere radius `>= 0`. */
  readonly radius: number;
}

/** Filled `d`-dimensional spherical shell (`SphericalShell[center, {rInner, rOuter}]`). */
export interface SphericalShellRegion extends SpatialRegionObject {
  readonly kind: 'sphericalShell';
  /** Center coordinates in `R^d`. */
  readonly center: number[];
  /** Inner and outer radii `[rInner, rOuter]`. */
  readonly radii: [number, number];
}

/** 3-D solid tetrahedron (`Tetrahedron[{p0, p1, p2, p3}]`). */
export interface TetrahedronRegion extends SpatialRegionObject {
  readonly kind: 'tetrahedron';
  /** Four 3-D vertex coordinates. */
  readonly vertices: [
    [number, number, number],
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ];
  /** Outwardly oriented triangular face index triples. */
  readonly faces: [
    [number, number, number],
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ];
}

/** 2-D torus surface of revolution about the z-axis (`Torus[center, {rInner, rOuter}]`). */
export interface TorusSurfaceRegion extends SpatialRegionObject {
  readonly kind: 'torus';
  /** 3-D center `[cx, cy, cz]`. */
  readonly center: [number, number, number];
  /** Inner (hole) radius and outer radius `[rInner, rOuter]`. */
  readonly radii: [number, number];
  /** Major radius `(rInner + rOuter) / 2`. */
  readonly majorRadius: number;
  /** Minor tube radius `(rOuter - rInner) / 2`. */
  readonly minorRadius: number;
}

/** 3-D solid tube of constant radius around a polyline (`Tube[pts, r]`). */
export interface TubeRegion extends SpatialRegionObject {
  readonly kind: 'tube';
  /** Centerline 3-D vertices `[[x, y, z], ...]`. */
  readonly points: [number, number, number][];
  /** Tube cross-sectional radius `>= 0`. */
  readonly radius: number;
  /** Total centerline arc length. */
  readonly spineLength: number;
}

/** 2-D triangle region returned by {@link sssTriangle}. */
export interface TriangleGeometry extends SpatialRegionObject {
  readonly kind: 'triangle';
  /** Triangle vertices `[A, B, C]`. */
  readonly vertices: [[number, number], [number, number], [number, number]];
  /** Side lengths `[a, b, c]` opposite `[A, B, C]`. */
  readonly sides: [number, number, number];
  /** Interior angles `[alpha, beta, gamma]` in radians. */
  readonly angles: [number, number, number];
  /** Perimeter `a + b + c`. */
  readonly perimeter: number;
}

/** Supported center names for {@link triangleCenter}. */
export type TriangleCenterName =
  | 'Centroid'
  | 'Circumcenter'
  | 'Incenter'
  | 'Orthocenter'
  | 'NinePointCenter'
  | 'SymmedianPoint'
  | 'SpiekerCenter'
  | 'GergonnePoint'
  | 'NagelPoint'
  | 'FermatPoint'
  | 'Mittenpunkt';

/** Vertex-indexed center specification for {@link triangleCenter}. */
export type TriangleVertexCenterSpec = readonly [
  'Excenter' | 'Midpoint' | 'Foot' | 'AngleBisectingCevianEndpoint',
  0 | 1 | 2,
];

/** Options for {@link windingCount}. */
export interface WindingCountOptions {
  /** Tolerance used to detect points lying on polygon edges (default `1e-12`). */
  tolerance?: number;
}

/** Named winding fill rules matching Mathematica `WindingPolygon`. */
export type WindingPolygonRule =
  | 'NonzeroRule'
  | 'EvenOddRule'
  | 'PositiveRule'
  | 'NegativeRule'
  | 'PositiveEvenRule'
  | 'PositiveOddRule'
  | 'NegativeEvenRule'
  | 'NegativeOddRule'
  | ((windingNumber: number) => boolean);

/** 2-D winding-rule polygonal region returned by {@link windingPolygon}. */
export interface WindingPolygonRegion extends SpatialRegionObject {
  readonly kind: 'polygon';
  /** Polygon ring vertices `[[x, y], ...]`. */
  readonly vertices: number[][];
  /** Hole rings (empty for single contour). */
  readonly holes: number[][][];
  /** Standard fill rule tag for interop (`'nonzero'` or `'evenodd'`). */
  readonly fillRule: 'nonzero' | 'evenodd';
  /** Full Wolfram winding rule name or custom predicate. */
  readonly windingRule: WindingPolygonRule;
}

// =============================================================================
// Internal Math & Validation Helpers
// =============================================================================

function assertFiniteNum(fn: string, name: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number, got ${typeof value}`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be finite, got ${value}`);
  }
  return value;
}

function parsePoint(fn: string, pt: unknown, expectedDim?: number): number[] {
  let out: number[];
  if (pt instanceof Float64Array) {
    out = Array.from(pt);
    for (let i = 0; i < out.length; i++) {
      if (!Number.isFinite(out[i])) {
        throw new RangeError(`${fn}: point coordinate at index ${i} must be finite`);
      }
    }
  } else if (Array.isArray(pt)) {
    out = new Array<number>(pt.length);
    for (let i = 0; i < pt.length; i++) {
      out[i] = assertFiniteNum(fn, `point[${i}]`, pt[i]);
    }
  } else {
    throw new TypeError(`${fn}: expected a numeric point array`);
  }
  if (out.length === 0) {
    throw new RangeError(`${fn}: point must have dimension >= 1`);
  }
  if (expectedDim !== undefined && out.length !== expectedDim) {
    throw new RangeError(`${fn}: expected ${expectedDim}-D point, got ${out.length}-D`);
  }
  return out;
}

function parsePoints(fn: string, pts: unknown, expectedDim?: number): number[][] {
  if (!Array.isArray(pts)) {
    throw new TypeError(`${fn}: expected an array of points`);
  }
  if (pts.length === 0) return [];
  const first = parsePoint(fn, pts[0], expectedDim);
  const dim = expectedDim ?? first.length;
  const out: number[][] = [first];
  for (let i = 1; i < pts.length; i++) {
    out.push(parsePoint(fn, pts[i], dim));
  }
  return out;
}

function dot(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function dist(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    s += d * d;
  }
  return Math.sqrt(s);
}

function cross3D(a: readonly number[], b: readonly number[]): [number, number, number] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function unitBallVol(d: number): number {
  if (d <= 0) return 1;
  let v = d % 2 === 0 ? 1 : 2;
  for (let k = d % 2 === 0 ? 2 : 3; k <= d; k += 2) {
    v = (v * 2 * Math.PI) / k;
  }
  return v;
}

function unitSphereAreaD(d: number): number {
  return d * unitBallVol(d);
}

function isSpatialRegion(val: unknown): val is SpatialRegionObject {
  if (typeof val !== 'object' || val === null) return false;
  if (!('_type' in val) || !('kind' in val) || !('contains' in val)) return false;
  return (val as { _type: unknown })._type === 'Region';
}

function pointToSegmentDist3D(
  p: readonly number[],
  a: readonly number[],
  b: readonly number[]
): number {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const abz = b[2] - a[2];
  const lenSq = abx * abx + aby * aby + abz * abz;
  if (lenSq <= 1e-24) return dist(p, a);
  const t = Math.max(
    0,
    Math.min(1, ((p[0] - a[0]) * abx + (p[1] - a[1]) * aby + (p[2] - a[2]) * abz) / lenSq)
  );
  const cx = a[0] + t * abx;
  const cy = a[1] + t * aby;
  const cz = a[2] + t * abz;
  return Math.hypot(p[0] - cx, p[1] - cy, p[2] - cz);
}

// =============================================================================
// Sphere & SphericalShell (Rows 7 & 8)
// =============================================================================

/**
 * Create a `(d - 1)`-dimensional spherical surface shell in `R^d`, matching
 * Mathematica `Sphere[]`, `Sphere[center]`, or `Sphere[center, r]`.
 *
 * Defaults match Wolfram: `center = [0, 0, 0]`, `radius = 1`.
 *
 * @param center - Center point in `R^d` (default `[0, 0, 0]`)
 * @param radius - Non-negative sphere radius (default `1`)
 * @returns Resulting {@link SphereSurfaceRegion}
 */
export function sphere(
  center: readonly number[] = [0, 0, 0],
  radius: number = 1
): SphereSurfaceRegion {
  const c = parsePoint('sphere', center);
  const d = c.length;
  const r = assertFiniteNum('sphere', 'radius', radius);
  if (r < 0) throw new RangeError(`sphere: radius must be >= 0, got ${r}`);
  const area = r === 0 ? (d === 1 ? 1 : 0) : unitSphereAreaD(d) * Math.pow(r, d - 1);

  return {
    _type: 'Region',
    kind: 'sphere',
    embeddingDimension: d,
    regionDimension: r === 0 ? 0 : d - 1,
    bounded: true,
    convex: r === 0,
    constant: true,
    center: c,
    radius: r,
    contains(point: readonly number[]): boolean {
      const p = parsePoint('sphere.contains', point, d);
      const tol = 1e-9 * Math.max(1, r);
      return Math.abs(dist(p, c) - r) <= tol;
    },
    bounds(): [number, number][] {
      return c.map((ci): [number, number] => [ci - r, ci + r]);
    },
    measure(): number {
      return area;
    },
  };
}

/**
 * Create a filled `d`-dimensional spherical shell `{ x in R^d : rInner <= ||x - c|| <= rOuter }`,
 * matching Mathematica `SphericalShell[]`, `SphericalShell[r]`, or `SphericalShell[c, {rInner, rOuter}]`.
 *
 * Defaults match Wolfram: `center = [0, 0, 0]`, `radii = [0.5, 1]`.
 *
 * @param center - Center point in `R^d` (default `[0, 0, 0]`)
 * @param radii - `[rInner, rOuter]` or scalar `r` (equivalent to `[r / 2, r]`, default `[0.5, 1]`)
 * @returns Resulting {@link SphericalShellRegion}
 */
export function sphericalShell(
  center: readonly number[] = [0, 0, 0],
  radii: number | readonly [number, number] = [0.5, 1]
): SphericalShellRegion {
  const c = parsePoint('sphericalShell', center);
  const d = c.length;
  let r1: number;
  let r2: number;
  if (typeof radii === 'number') {
    const r = assertFiniteNum('sphericalShell', 'radius', radii);
    if (r < 0) throw new RangeError(`sphericalShell: radius must be >= 0, got ${r}`);
    r1 = r / 2;
    r2 = r;
  } else if (Array.isArray(radii) && radii.length === 2) {
    r1 = assertFiniteNum('sphericalShell', 'rInner', radii[0]);
    r2 = assertFiniteNum('sphericalShell', 'rOuter', radii[1]);
    if (r1 < 0 || r2 < r1) {
      throw new RangeError(
        `sphericalShell: radii must satisfy 0 <= rInner <= rOuter, got [${r1}, ${r2}]`
      );
    }
  } else {
    throw new TypeError('sphericalShell: radii must be a number or [rInner, rOuter]');
  }

  const vol = unitBallVol(d) * (Math.pow(r2, d) - Math.pow(r1, d));
  const regDim = r2 > r1 ? d : r2 > 0 ? d - 1 : 0;
  const meas = r2 > r1 ? vol : r2 > 0 ? unitSphereAreaD(d) * Math.pow(r2, d - 1) : 1;

  return {
    _type: 'Region',
    kind: 'sphericalShell',
    embeddingDimension: d,
    regionDimension: regDim,
    bounded: true,
    convex: r1 === 0,
    constant: true,
    center: c,
    radii: [r1, r2],
    contains(point: readonly number[]): boolean {
      const p = parsePoint('sphericalShell.contains', point, d);
      const rad = dist(p, c);
      const tol = 1e-11 * Math.max(1, r2);
      return rad >= r1 - tol && rad <= r2 + tol;
    },
    bounds(): [number, number][] {
      return c.map((ci): [number, number] => [ci - r2, ci + r2]);
    },
    measure(): number {
      return meas;
    },
  };
}

// =============================================================================
// Tetrahedron, Torus, Tube (Rows 12, 13, 21)
// =============================================================================

/** Default regular unit-edge-length tetrahedron centered at origin (volume `sqrt(2) / 12`). */
const DEFAULT_TET_VERTICES: readonly [
  readonly [number, number, number],
  readonly [number, number, number],
  readonly [number, number, number],
  readonly [number, number, number],
] = (() => {
  const s = 1 / (2 * Math.SQRT2);
  return [
    [s, s, s],
    [s, -s, -s],
    [-s, s, -s],
    [-s, -s, s],
  ];
})();

/**
 * Create a 3-D solid tetrahedron matching Mathematica `Tetrahedron[]` or
 * `Tetrahedron[{p0, p1, p2, p3}]`.
 *
 * Without arguments, constructs the regular tetrahedron of unit edge length
 * centered at the origin (volume `sqrt(2) / 12`).
 *
 * @param vertices - Optional 4 3-D vertices
 * @returns Resulting {@link TetrahedronRegion}
 */
export function tetrahedron(
  vertices?: readonly [readonly number[], readonly number[], readonly number[], readonly number[]]
): TetrahedronRegion {
  const raw =
    vertices === undefined
      ? DEFAULT_TET_VERTICES.map((v): [number, number, number] => [v[0], v[1], v[2]])
      : parsePoints('tetrahedron', vertices, 3).map((v): [number, number, number] => [
          v[0],
          v[1],
          v[2],
        ]);
  if (raw.length !== 4) {
    throw new RangeError(`tetrahedron: expected 4 vertices, got ${raw.length}`);
  }
  const verts: [
    [number, number, number],
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ] = [raw[0], raw[1], raw[2], raw[3]];

  const e1 = [verts[1][0] - verts[0][0], verts[1][1] - verts[0][1], verts[1][2] - verts[0][2]];
  const e2 = [verts[2][0] - verts[0][0], verts[2][1] - verts[0][1], verts[2][2] - verts[0][2]];
  const e3 = [verts[3][0] - verts[0][0], verts[3][1] - verts[0][1], verts[3][2] - verts[0][2]];
  const signedDet = dot(e1, cross3D(e2, e3));
  const vol = Math.abs(signedDet) / 6;

  // Ensure outward-facing CCW faces
  const faceList: [
    [number, number, number],
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ] =
    signedDet >= 0
      ? [
          [0, 2, 1],
          [0, 1, 3],
          [1, 2, 3],
          [2, 0, 3],
        ]
      : [
          [0, 1, 2],
          [0, 3, 1],
          [1, 3, 2],
          [2, 3, 0],
        ];

  return {
    _type: 'Region',
    kind: 'tetrahedron',
    embeddingDimension: 3,
    regionDimension: vol > 1e-15 ? 3 : 2,
    bounded: true,
    convex: true,
    constant: true,
    vertices: verts,
    faces: faceList,
    contains(point: readonly number[]): boolean {
      const p = parsePoint('tetrahedron.contains', point, 3);
      if (Math.abs(signedDet) <= 1e-15) return false;
      const d0 = [p[0] - verts[0][0], p[1] - verts[0][1], p[2] - verts[0][2]];
      const l1 = dot(d0, cross3D(e2, e3)) / signedDet;
      const l2 = dot(e1, cross3D(d0, e3)) / signedDet;
      const l3 = dot(e1, cross3D(e2, d0)) / signedDet;
      const l0 = 1 - l1 - l2 - l3;
      const tol = 1e-10;
      return l0 >= -tol && l1 >= -tol && l2 >= -tol && l3 >= -tol;
    },
    bounds(): [number, number][] {
      return [0, 1, 2].map((axis): [number, number] => [
        Math.min(verts[0][axis], verts[1][axis], verts[2][axis], verts[3][axis]),
        Math.max(verts[0][axis], verts[1][axis], verts[2][axis], verts[3][axis]),
      ]);
    },
    measure(): number {
      return vol;
    },
  };
}

/**
 * Create a 2-D torus surface of revolution centered at `[cx, cy, cz]` with inner
 * (hole) radius `rInner` and outer radius `rOuter`, matching Mathematica
 * `Torus[{x, y, z}, {rInner, rOuter}]`.
 *
 * Major radius is `R = (rInner + rOuter) / 2`, minor tube radius is `r = (rOuter - rInner) / 2`,
 * and exact surface area is `4 * pi^2 * R * r`. Defaults match Wolfram: `[0, 0, 0]`, `[0.5, 1]`.
 *
 * @param center - 3-D center `[cx, cy, cz]` (default `[0, 0, 0]`)
 * @param radii - `[rInner, rOuter]` or scalar `r` (equivalent to `[r / 2, r]`, default `[0.5, 1]`)
 * @returns Resulting {@link TorusSurfaceRegion}
 */
export function torus(
  center: readonly number[] = [0, 0, 0],
  radii: number | readonly [number, number] = [0.5, 1]
): TorusSurfaceRegion {
  const c = parsePoint('torus', center, 3);
  let r1: number;
  let r2: number;
  if (typeof radii === 'number') {
    const r = assertFiniteNum('torus', 'radius', radii);
    if (r < 0) throw new RangeError(`torus: radius must be >= 0, got ${r}`);
    r1 = r / 2;
    r2 = r;
  } else if (Array.isArray(radii) && radii.length === 2) {
    r1 = assertFiniteNum('torus', 'rInner', radii[0]);
    r2 = assertFiniteNum('torus', 'rOuter', radii[1]);
    if (r1 < 0 || r2 < r1) {
      throw new RangeError(`torus: radii must satisfy 0 <= rInner <= rOuter, got [${r1}, ${r2}]`);
    }
  } else {
    throw new TypeError('torus: radii must be a number or [rInner, rOuter]');
  }
  const cx = c[0];
  const cy = c[1];
  const cz = c[2];
  const majorR = 0.5 * (r1 + r2);
  const minorR = 0.5 * (r2 - r1);
  const area = 4 * Math.PI * Math.PI * majorR * minorR;

  return {
    _type: 'Region',
    kind: 'torus',
    embeddingDimension: 3,
    regionDimension: minorR > 0 ? 2 : majorR > 0 ? 1 : 0,
    bounded: true,
    convex: r1 === 0 && r2 === 0,
    constant: true,
    center: [cx, cy, cz],
    radii: [r1, r2],
    majorRadius: majorR,
    minorRadius: minorR,
    contains(point: readonly number[]): boolean {
      const p = parsePoint('torus.contains', point, 3);
      const rho = Math.hypot(p[0] - cx, p[1] - cy);
      const dTube = Math.hypot(rho - majorR, p[2] - cz);
      const tol = 1e-9 * Math.max(1, r2);
      return Math.abs(dTube - minorR) <= tol;
    },
    bounds(): [number, number][] {
      return [
        [cx - r2, cx + r2],
        [cy - r2, cy + r2],
        [cz - minorR, cz + minorR],
      ];
    },
    measure(): number {
      return area;
    },
  };
}

/**
 * Create a 3-D solid tube of radius `r` around a 3-D polyline, matching Mathematica
 * `Tube[{p1, p2, ...}, r]`.
 *
 * Represents the Minkowski sum of the piecewise-linear spine with a ball of radius `r`
 * (hemispherical endcaps and spherical joints). For a single straight segment of length `L`,
 * the exact volume is the capsule volume `pi * r^2 * L + (4/3) * pi * r^3`.
 *
 * @param points - Array of `>= 2` 3-D centerline points
 * @param radius - Non-negative tube radius (default `1`)
 * @returns Resulting {@link TubeRegion}
 */
export function tube(points: readonly (readonly number[])[], radius: number = 1): TubeRegion {
  const pts = parsePoints('tube', points, 3).map((v): [number, number, number] => [
    v[0],
    v[1],
    v[2],
  ]);
  if (pts.length < 2) {
    throw new RangeError(`tube: expected at least 2 3-D points, got ${pts.length}`);
  }
  const r = assertFiniteNum('tube', 'radius', radius);
  if (r < 0) throw new RangeError(`tube: radius must be >= 0, got ${r}`);

  let spineLength = 0;
  for (let i = 1; i < pts.length; i++) {
    spineLength += dist(pts[i - 1], pts[i]);
  }
  const isStraight = pts.length === 2;

  const computeBounds = (): [number, number][] => {
    const mins = [Infinity, Infinity, Infinity];
    const maxs = [-Infinity, -Infinity, -Infinity];
    for (const p of pts) {
      for (let k = 0; k < 3; k++) {
        if (p[k] < mins[k]) mins[k] = p[k];
        if (p[k] > maxs[k]) maxs[k] = p[k];
      }
    }
    return [0, 1, 2].map((k): [number, number] => [mins[k] - r, maxs[k] + r]);
  };

  const tubeContains = (point: readonly number[]): boolean => {
    const p = parsePoint('tube.contains', point, 3);
    const tol = 1e-11 * Math.max(1, r, spineLength);
    for (let i = 1; i < pts.length; i++) {
      if (pointToSegmentDist3D(p, pts[i - 1], pts[i]) <= r + tol) return true;
    }
    return false;
  };

  return {
    _type: 'Region',
    kind: 'tube',
    embeddingDimension: 3,
    regionDimension: r > 0 ? 3 : spineLength > 0 ? 1 : 0,
    bounded: true,
    convex: isStraight || r === 0,
    constant: true,
    points: pts,
    radius: r,
    spineLength,
    contains: tubeContains,
    bounds: computeBounds,
    measure(): number {
      if (r === 0) return spineLength;
      if (isStraight) {
        return Math.PI * r * r * spineLength + (4 / 3) * Math.PI * r * r * r;
      }
      // Deterministic voxel quadrature inside tight bounding box for bent multi-segment tubes
      const b = computeBounds();
      const n = 36;
      const dx = (b[0][1] - b[0][0]) / n;
      const dy = (b[1][1] - b[1][0]) / n;
      const dz = (b[2][1] - b[2][0]) / n;
      let count = 0;
      for (let ix = 0; ix < n; ix++) {
        const x = b[0][0] + (ix + 0.5) * dx;
        for (let iy = 0; iy < n; iy++) {
          const y = b[1][0] + (iy + 0.5) * dy;
          for (let iz = 0; iz < n; iz++) {
            const z = b[2][0] + (iz + 0.5) * dz;
            if (tubeContains([x, y, z])) count++;
          }
        }
      }
      return count * dx * dy * dz;
    },
  };
}

// =============================================================================
// SSSTriangle & TriangleCenter (Rows 10 & 18)
// =============================================================================

/**
 * Construct a canonical 2-D triangle given its three side lengths `(a, b, c)`,
 * matching Mathematica `SSSTriangle[a, b, c]`.
 *
 * Places vertex `A` at `[0, 0]`, vertex `B` at `[c, 0]`, and vertex `C` in the
 * upper half-plane at `[b * cos(alpha), b * sin(alpha)]`, so side `a = |BC|`,
 * `b = |AC|`, and `c = |AB|`. Throws `RangeError` if the strict triangle inequality fails.
 *
 * @param a - Length of side opposite vertex `A` (`> 0`)
 * @param b - Length of side opposite vertex `B` (`> 0`)
 * @param c - Length of side opposite vertex `C` (`> 0`)
 * @returns Resulting {@link TriangleGeometry}
 */
export function sssTriangle(a: number, b: number, c: number): TriangleGeometry {
  assertFiniteNum('sssTriangle', 'a', a);
  assertFiniteNum('sssTriangle', 'b', b);
  assertFiniteNum('sssTriangle', 'c', c);
  if (a <= 0 || b <= 0 || c <= 0) {
    throw new RangeError(`sssTriangle: side lengths must be positive, got (${a}, ${b}, ${c})`);
  }
  if (a + b <= c || b + c <= a || c + a <= b) {
    throw new RangeError(
      `sssTriangle: side lengths (${a}, ${b}, ${c}) violate the triangle inequality`
    );
  }
  const cosAlpha = Math.max(-1, Math.min(1, (b * b + c * c - a * a) / (2 * b * c)));
  const cosBeta = Math.max(-1, Math.min(1, (a * a + c * c - b * b) / (2 * a * c)));
  const alpha = Math.acos(cosAlpha);
  const beta = Math.acos(cosBeta);
  const gamma = Math.PI - alpha - beta;

  const A: [number, number] = [0, 0];
  const B: [number, number] = [c, 0];
  const C: [number, number] = [b * cosAlpha, b * Math.sin(alpha)];
  const s = 0.5 * (a + b + c);
  const area = Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)));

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
    perimeter: a + b + c,
    contains(point: readonly number[]): boolean {
      const p = parsePoint('sssTriangle.contains', point, 2);
      return pointInTriangle(p, A, B, C);
    },
    bounds(): [number, number][] {
      return [
        [Math.min(A[0], B[0], C[0]), Math.max(A[0], B[0], C[0])],
        [Math.min(A[1], B[1], C[1]), Math.max(A[1], B[1], C[1])],
      ];
    },
    measure(): number {
      return area;
    },
  };
}

function baryCombine(
  A: readonly number[],
  B: readonly number[],
  C: readonly number[],
  wA: number,
  wB: number,
  wC: number
): number[] {
  const sum = wA + wB + wC;
  return A.map((_, i) => (wA * A[i] + wB * B[i] + wC * C[i]) / sum);
}

/**
 * Compute classical and vertex-indexed triangle centers in 2-D or 3-D, matching
 * Mathematica `TriangleCenter[tri, type]`.
 *
 * Supports `'Centroid'` (default), `'Circumcenter'`, `'Incenter'`, `'Orthocenter'`,
 * `'NinePointCenter'`, `'SymmedianPoint'`, `'SpiekerCenter'`, `'GergonnePoint'`,
 * `'NagelPoint'`, `'FermatPoint'`, `'Mittenpunkt'`, and vertex-indexed tuples
 * `['Excenter' | 'Midpoint' | 'Foot' | 'AngleBisectingCevianEndpoint', 0 | 1 | 2]`.
 *
 * @param triangle - Three vertices `[A, B, C]` in `R^d` (`d >= 2`) or a {@link TriangleGeometry}
 * @param type - Center name or vertex-indexed tuple (default `'Centroid'`)
 * @returns Coordinates of the requested triangle center
 */
export function triangleCenter(
  triangle: readonly (readonly number[])[] | TriangleGeometry,
  type: TriangleCenterName | TriangleVertexCenterSpec = 'Centroid'
): number[] {
  const verts =
    typeof triangle === 'object' &&
    triangle !== null &&
    !Array.isArray(triangle) &&
    'vertices' in triangle
      ? parsePoints('triangleCenter', triangle.vertices)
      : parsePoints('triangleCenter', triangle);
  if (verts.length !== 3) {
    throw new RangeError(`triangleCenter: expected 3 triangle vertices, got ${verts.length}`);
  }
  const [A, B, C] = verts;
  const d = A.length;
  if (d < 2) {
    throw new RangeError(`triangleCenter: vertices must have dimension >= 2, got ${d}`);
  }
  const a = dist(B, C);
  const b = dist(C, A);
  const c = dist(A, B);
  const s = 0.5 * (a + b + c);
  const areaSq16 = (a + b + c) * (-a + b + c) * (a - b + c) * (a + b - c);
  const degenerate = areaSq16 <= 1e-22 * Math.pow(Math.max(1, a, b, c), 4);

  // Vertex-indexed tuple form
  if (Array.isArray(type)) {
    if (type.length !== 2) {
      throw new RangeError('triangleCenter: vertex center spec must be [kind, vertexIndex]');
    }
    const kind = type[0];
    const idx = type[1];
    if (idx !== 0 && idx !== 1 && idx !== 2) {
      throw new RangeError(`triangleCenter: vertex index must be 0, 1, or 2, got ${String(idx)}`);
    }
    const P = verts[idx];
    const Q = verts[(idx + 1) % 3];
    const R = verts[(idx + 2) % 3];
    const sides = [a, b, c];
    if (kind === 'Midpoint') {
      return Q.map((v, i) => 0.5 * (v + R[i]));
    }
    if (kind === 'Foot') {
      const qr = R.map((v, i) => v - Q[i]);
      const lenSq = dot(qr, qr);
      if (lenSq <= 1e-24) throw new RangeError('triangleCenter(Foot): degenerate opposite side');
      const t =
        dot(
          P.map((v, i) => v - Q[i]),
          qr
        ) / lenSq;
      return Q.map((v, i) => v + t * qr[i]);
    }
    if (kind === 'AngleBisectingCevianEndpoint') {
      const lenPQ = dist(P, Q);
      const lenPR = dist(P, R);
      if (lenPQ + lenPR <= 1e-24) {
        throw new RangeError('triangleCenter(AngleBisectingCevianEndpoint): degenerate triangle');
      }
      // Angle bisector divides QR in ratio PQ : PR
      return Q.map((v, i) => (lenPR * v + lenPQ * R[i]) / (lenPQ + lenPR));
    }
    if (kind === 'Excenter') {
      if (degenerate) throw new RangeError('triangleCenter(Excenter): degenerate triangle');
      const w0 = idx === 0 ? -sides[0] : sides[0];
      const w1 = idx === 1 ? -sides[1] : sides[1];
      const w2 = idx === 2 ? -sides[2] : sides[2];
      return baryCombine(A, B, C, w0, w1, w2);
    }
    throw new RangeError(`triangleCenter: unsupported vertex center '${String(kind)}'`);
  }

  if (type === 'Centroid') {
    return baryCombine(A, B, C, 1, 1, 1);
  }
  if (degenerate) {
    throw new RangeError(`triangleCenter(${type}): triangle is degenerate (collinear vertices)`);
  }

  const a2 = a * a;
  const b2 = b * b;
  const c2 = c * c;
  // Exact circumcenter barycentric weights: a^2(b^2 + c^2 - a^2)
  const wOA = a2 * (b2 + c2 - a2);
  const wOB = b2 * (c2 + a2 - b2);
  const wOC = c2 * (a2 + b2 - c2);
  const circum = (): number[] => baryCombine(A, B, C, wOA, wOB, wOC);
  const ortho = (): number[] => {
    const O = circum();
    // Sylvester's exact identity valid in any dimension R^d: H = A + B + C - 2*O
    return A.map((_, i) => A[i] + B[i] + C[i] - 2 * O[i]);
  };

  switch (type) {
    case 'Circumcenter':
      return circum();
    case 'Incenter':
      return baryCombine(A, B, C, a, b, c);
    case 'Orthocenter':
      return ortho();
    case 'NinePointCenter': {
      const O = circum();
      const H = ortho();
      return O.map((v, i) => 0.5 * (v + H[i]));
    }
    case 'SymmedianPoint':
      return baryCombine(A, B, C, a2, b2, c2);
    case 'SpiekerCenter':
      return baryCombine(A, B, C, b + c, c + a, a + b);
    case 'GergonnePoint':
      return baryCombine(A, B, C, 1 / (s - a), 1 / (s - b), 1 / (s - c));
    case 'NagelPoint':
      return baryCombine(A, B, C, s - a, s - b, s - c);
    case 'Mittenpunkt':
      return baryCombine(A, B, C, a * (s - a), b * (s - b), c * (s - c));
    case 'FermatPoint': {
      const angA = Math.acos(Math.max(-1, Math.min(1, (b2 + c2 - a2) / (2 * b * c))));
      const angB = Math.acos(Math.max(-1, Math.min(1, (c2 + a2 - b2) / (2 * c * a))));
      const angC = Math.PI - angA - angB;
      const twoPi3 = (2 * Math.PI) / 3;
      if (angA >= twoPi3) return A.slice();
      if (angB >= twoPi3) return B.slice();
      if (angC >= twoPi3) return C.slice();
      const pi3 = Math.PI / 3;
      return baryCombine(
        A,
        B,
        C,
        a / Math.sin(angA + pi3),
        b / Math.sin(angB + pi3),
        c / Math.sin(angC + pi3)
      );
    }
    default:
      throw new RangeError(`triangleCenter: unsupported center type '${String(type)}'`);
  }
}

// =============================================================================
// WindingCount & WindingPolygon (Rows 24 & 25)
// =============================================================================

/**
 * Compute the signed integer winding number of a closed 2-D polygon around `point`,
 * matching Mathematica `WindingCount[poly, pt]`.
 *
 * Uses Dan Sunday's exact orientation-based crossing algorithm (no transcendental
 * calls). Positive for counter-clockwise loops, negative for clockwise loops, `0`
 * outside, and exact multiples (e.g. `2`) for self-overlapping contours like a pentagram.
 *
 * @param poly - 2-D vertex list `[[x, y], ...]` or polygon object with `.vertices`
 * @param point - 2-D test point `[x, y]`
 * @param opts - Optional {@link WindingCountOptions}
 * @returns Signed integer winding number
 */
export function windingCount(
  poly: readonly (readonly number[])[] | { readonly vertices: readonly (readonly number[])[] },
  point: readonly number[],
  opts?: WindingCountOptions
): number {
  const verts =
    typeof poly === 'object' && poly !== null && !Array.isArray(poly) && 'vertices' in poly
      ? parsePoints('windingCount', poly.vertices, 2)
      : parsePoints('windingCount', poly, 2);
  const p = parsePoint('windingCount', point, 2);
  const tol = opts?.tolerance ?? 1e-12;
  assertFiniteNum('windingCount', 'tolerance', tol);
  if (tol < 0) throw new RangeError(`windingCount: tolerance must be >= 0, got ${tol}`);
  const n = verts.length;
  if (n < 3) return 0;

  const px = p[0];
  const py = p[1];
  let wn = 0;
  for (let i = 0; i < n; i++) {
    const a = verts[i];
    const b = verts[(i + 1) % n];
    const ax = a[0];
    const ay = a[1];
    const bx = b[0];
    const by = b[1];
    // isLeft = (bx - ax)*(py - ay) - (px - ax)*(by - ay)
    if (ay <= py) {
      if (by > py) {
        const isLeft = (bx - ax) * (py - ay) - (px - ax) * (by - ay);
        if (isLeft > tol) wn++;
      }
    } else if (by <= py) {
      const isLeft = (bx - ax) * (py - ay) - (px - ax) * (by - ay);
      if (isLeft < -tol) wn--;
    }
  }
  return wn;
}

function evalWindingRule(w: number, rule: WindingPolygonRule): boolean {
  if (typeof rule === 'function') return Boolean(rule(w));
  switch (rule) {
    case 'NonzeroRule':
      return w !== 0;
    case 'EvenOddRule':
      return (Math.abs(w) & 1) === 1;
    case 'PositiveRule':
      return w > 0;
    case 'NegativeRule':
      return w < 0;
    case 'PositiveEvenRule':
      return w > 0 && w % 2 === 0;
    case 'PositiveOddRule':
      return w > 0 && w % 2 === 1;
    case 'NegativeEvenRule':
      return w < 0 && -w % 2 === 0;
    case 'NegativeOddRule':
      return w < 0 && -w % 2 === 1;
    default:
      throw new RangeError(`windingPolygon: unsupported winding rule '${String(rule)}'`);
  }
}

/** Exact sweep-line area of a 2-D polygon under any arbitrary winding-number acceptance rule. */
function exactWindingArea(verts: readonly (readonly number[])[], rule: WindingPolygonRule): number {
  const n = verts.length;
  if (n < 3) return 0;

  // Collect all critical x-coordinates: vertices + all pairwise segment intersection x-coords
  const xEvents: number[] = [];
  for (const v of verts) xEvents.push(v[0]);
  for (let i = 0; i < n; i++) {
    const a1 = verts[i];
    const a2 = verts[(i + 1) % n];
    const d1x = a2[0] - a1[0];
    const d1y = a2[1] - a1[1];
    for (let j = i + 1; j < n; j++) {
      const b1 = verts[j];
      const b2 = verts[(j + 1) % n];
      const d2x = b2[0] - b1[0];
      const d2y = b2[1] - b1[1];
      const denom = d1x * d2y - d1y * d2x;
      if (Math.abs(denom) <= 1e-14) continue;
      const rx = b1[0] - a1[0];
      const ry = b1[1] - a1[1];
      const t = (rx * d2y - ry * d2x) / denom;
      const u = (rx * d1y - ry * d1x) / denom;
      if (t > 1e-12 && t < 1 - 1e-12 && u > 1e-12 && u < 1 - 1e-12) {
        xEvents.push(a1[0] + t * d1x);
      }
    }
  }
  xEvents.sort((a, b) => a - b);
  const xs: number[] = [];
  for (const x of xEvents) {
    if (xs.length === 0 || x - xs[xs.length - 1] > 1e-12) xs.push(x);
  }

  let totalArea = 0;
  for (let s = 0; s < xs.length - 1; s++) {
    const x0 = xs[s];
    const x1 = xs[s + 1];
    const dx = x1 - x0;
    if (dx <= 1e-14) continue;
    const xm = 0.5 * (x0 + x1);

    // Collect edges spanning xm with their exact linear y(x) and winding delta (+/-1)
    const crossings: { ym: number; y0: number; y1: number; dw: number }[] = [];
    for (let i = 0; i < n; i++) {
      const p1 = verts[i];
      const p2 = verts[(i + 1) % n];
      const minX = Math.min(p1[0], p2[0]);
      const maxX = Math.max(p1[0], p2[0]);
      if (xm <= minX || xm >= maxX) continue;
      const ex = p2[0] - p1[0];
      if (Math.abs(ex) <= 1e-15) continue;
      const t0 = (x0 - p1[0]) / ex;
      const t1 = (x1 - p1[0]) / ex;
      const tm = (xm - p1[0]) / ex;
      const y0 = p1[1] + t0 * (p2[1] - p1[1]);
      const y1 = p1[1] + t1 * (p2[1] - p1[1]);
      const ym = p1[1] + tm * (p2[1] - p1[1]);
      // Crossing upward from below (+y): if edge goes right->left (ex < 0), interior CCW is below it (dw = -1);
      // if edge goes left->right (ex > 0), moving upward from -inf to +inf crosses into CCW interior (dw = +1).
      const dw = ex > 0 ? 1 : -1;
      crossings.push({ ym, y0, y1, dw });
    }
    crossings.sort((a, b) => a.ym - b.ym);

    // Integrate exact trapezoidal area for every y-interval whose winding satisfies `rule`
    let w = 0;
    for (let k = 0; k < crossings.length - 1; k++) {
      w += crossings[k].dw;
      if (evalWindingRule(w, rule)) {
        const h0 = crossings[k + 1].y0 - crossings[k].y0;
        const h1 = crossings[k + 1].y1 - crossings[k].y1;
        totalArea += 0.5 * (h0 + h1) * dx;
      }
    }
  }
  return Math.max(0, totalArea);
}

/**
 * Create a 2-D polygonal region defined by a winding-number fill rule, matching
 * Mathematica `WindingPolygon[pts, wrule]`.
 *
 * Defaults to `'NonzeroRule'`. Computes exact area even for self-intersecting
 * contours (such as pentagrams or figure-eights) via exact sweep-line integration.
 *
 * @param poly - 2-D vertex list `[[x, y], ...]` or polygon object with `.vertices`
 * @param rule - Winding rule name or custom predicate `(w: number) => boolean` (default `'NonzeroRule'`)
 * @returns Resulting {@link WindingPolygonRegion}
 */
export function windingPolygon(
  poly: readonly (readonly number[])[] | { readonly vertices: readonly (readonly number[])[] },
  rule: WindingPolygonRule = 'NonzeroRule'
): WindingPolygonRegion {
  const verts =
    typeof poly === 'object' && poly !== null && !Array.isArray(poly) && 'vertices' in poly
      ? parsePoints('windingPolygon', poly.vertices, 2)
      : parsePoints('windingPolygon', poly, 2);
  if (verts.length < 3) {
    throw new RangeError(`windingPolygon: expected at least 3 vertices, got ${verts.length}`);
  }
  // Validate rule eagerly
  evalWindingRule(0, rule);
  const area = exactWindingArea(verts, rule);
  const isConv =
    (rule === 'NonzeroRule' || rule === 'EvenOddRule' || rule === 'PositiveRule') &&
    polygonIsConvex(verts);

  return {
    _type: 'Region',
    kind: 'polygon',
    embeddingDimension: 2,
    regionDimension: area > 1e-14 ? 2 : 1,
    bounded: true,
    convex: isConv,
    constant: true,
    vertices: verts.map((v) => [v[0], v[1]]),
    holes: [],
    fillRule: rule === 'EvenOddRule' ? 'evenodd' : 'nonzero',
    windingRule: rule,
    contains(point: readonly number[]): boolean {
      const p = parsePoint('windingPolygon.contains', point, 2);
      const wn = windingCount(verts, p);
      return evalWindingRule(wn, rule);
    },
    bounds(): [number, number][] {
      let xMin = Infinity;
      let xMax = -Infinity;
      let yMin = Infinity;
      let yMax = -Infinity;
      for (const [x, y] of verts) {
        if (x < xMin) xMin = x;
        if (x > xMax) xMax = x;
        if (y < yMin) yMin = y;
        if (y > yMax) yMax = y;
      }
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

// =============================================================================
// SolidRegionQ & SpatialObservationRegionQ (Rows 3 & 5)
// =============================================================================

/**
 * Test whether a value is a 3-D solid region (3-D bounded constant region of
 * intrinsic dimension 3), matching Mathematica `SolidRegionQ[reg]`.
 *
 * @param val - Any value
 * @returns `true` if `val` is a 3-D solid region, `false` otherwise
 */
export function solidRegionQ(val: unknown): boolean {
  if (!isSpatialRegion(val)) return false;
  return val.embeddingDimension === 3 && val.regionDimension === 3 && val.bounded && val.constant;
}

/**
 * Test whether a region is a valid spatial statistics observation window (bounded,
 * constant, and full-dimensional with `regionDimension === embeddingDimension >= 1`),
 * matching Mathematica `SpatialObservationRegionQ[reg]`.
 *
 * @param val - Any value
 * @returns `true` if `val` is a valid spatial observation region, `false` otherwise
 */
export function spatialObservationRegionQ(val: unknown): boolean {
  if (!isSpatialRegion(val)) return false;
  return (
    val.bounded &&
    val.constant &&
    val.embeddingDimension >= 1 &&
    val.regionDimension === val.embeddingDimension
  );
}
