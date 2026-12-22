/**
 * Mesh refinement, smoothing, triangulation, and polyhedron constructors/truncation
 * (`SmoothMesh`, `TriangulateMesh`, `SubdivisionRegion`, `TruncatedPolyhedron`,
 * `UniformPolyhedron`) for #1658 (Mathematica parity).
 *
 * @packageDocumentation
 */

import { earClipping } from '../polygons-predicates/polygon-ops.js';
import { delaunay } from '../hulls-tessellation/delaunay.js';
import type { SpatialRegionObject } from './p4-shapes-winding.js';

// =============================================================================
// Public Types (distinct names for clean Batch 5 merge with #1656)
// =============================================================================

/** Cell index map grouped by topological dimension `0..3`. */
export interface SpatialMeshCells {
  /** 0-cells (`[v]`). */
  0?: number[][];
  /** 1-cells (`[u, v]`). */
  1?: number[][];
  /** 2-cells (`[v0, v1, ...]`). */
  2?: number[][];
  /** 3-cells (`[v0, v1, ...]`). */
  3?: number[][];
}

/** Explicit mesh region returned by `#1658` mesh operations. */
export interface SpatialMeshObject extends SpatialRegionObject {
  readonly kind: 'mesh' | 'boundaryMesh';
  /** Vertex coordinates of shape `[numVertices][embeddingDimension]`. */
  readonly vertices: number[][];
  /** Cell lists grouped by topological dimension. */
  readonly cells: SpatialMeshCells;
}

/** 3-D polyhedron region returned by {@link uniformPolyhedron} and {@link truncatedPolyhedron}. */
export interface SpatialPolyhedronObject extends SpatialRegionObject {
  readonly kind: 'polyhedron';
  /** 3-D vertex coordinates `[[x, y, z], ...]`. */
  readonly vertices: number[][];
  /** Outwardly oriented polygonal faces `[[i0, i1, ...], ...]`. */
  readonly faces: number[][];
}

/** Supported named uniform polyhedra for {@link uniformPolyhedron}. */
export type UniformPolyhedronName =
  | 'Tetrahedron'
  | 'Cube'
  | 'Octahedron'
  | 'Dodecahedron'
  | 'Icosahedron'
  | 'Cuboctahedron'
  | 'Icosidodecahedron'
  | 'TruncatedTetrahedron'
  | 'TruncatedCube'
  | 'TruncatedOctahedron'
  | 'TruncatedDodecahedron'
  | 'TruncatedIcosahedron'
  | 'Rhombicuboctahedron';

/** Options for {@link uniformPolyhedron}. */
export interface UniformPolyhedronOptions {
  /** Uniform edge-length scale factor (`> 0`, default `1`). */
  scale?: number;
  /** Optional 3-D translation center (default `[0, 0, 0]`). */
  center?: readonly [number, number, number];
}

/** Options for {@link smoothMesh}. */
export interface SmoothMeshOptions {
  /** Number of smoothing sweeps (integer `>= 0`, default `1`). */
  iterations?: number;
  /** Laplacian step weight `lambda` in `(0, 1]` (default `0.5`). */
  lambda?: number;
  /** Smoothing algorithm (`'laplacian'` default, or `'taubin'` shrinkage-free smoothing). */
  method?: 'laplacian' | 'taubin';
  /** Keep boundary vertices fixed during smoothing (default `false`). */
  fixBoundary?: boolean;
}

/** Options for {@link triangulateMesh}. */
export interface TriangulateMeshOptions {
  /** Treat a raw 2-D point array as an unordered point cloud (Delaunay) rather than a polygon ring. */
  fromPoints?: boolean;
  /** Optional upper bound on triangle area; subdivides larger triangles via midpoint splitting. */
  maxCellMeasure?: number;
}

/** Subdivision refinement scheme for {@link subdivisionRegion}. */
export type SubdivisionScheme = 'Auto' | 'Chaikin' | 'Loop' | 'CatmullClark';

/** Subdivision mesh result returned by {@link subdivisionRegion}. */
export interface SubdivisionRegionObject extends SpatialMeshObject {
  /** Number of subdivision refinement levels applied. */
  readonly level: number;
  /** Subdivision scheme applied (`'Chaikin'`, `'Loop'`, or `'CatmullClark'`). */
  readonly scheme: 'Chaikin' | 'Loop' | 'CatmullClark';
}

// =============================================================================
// Internal Helpers
// =============================================================================

function assertFinite(fn: string, name: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number, got ${typeof value}`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be finite, got ${value}`);
  }
  return value;
}

function assertInt(fn: string, name: string, value: unknown, min: number, max: number): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be an integer, got ${typeof value}`);
  }
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${fn}: ${name} must be an integer in [${min}, ${max}], got ${value}`);
  }
  return value;
}

function vecDot(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function vecDist(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    s += d * d;
  }
  return Math.sqrt(s);
}

function cross3(a: readonly number[], b: readonly number[]): [number, number, number] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function edgeKey(u: number, v: number): string {
  return u < v ? `${u},${v}` : `${v},${u}`;
}

function computeVertBounds(verts: readonly (readonly number[])[], dim: number): [number, number][] {
  if (verts.length === 0) return [];
  const mins = new Array<number>(dim).fill(Infinity);
  const maxs = new Array<number>(dim).fill(-Infinity);
  for (const v of verts) {
    for (let k = 0; k < dim; k++) {
      if (v[k] < mins[k]) mins[k] = v[k];
      if (v[k] > maxs[k]) maxs[k] = v[k];
    }
  }
  return mins.map((lo, k): [number, number] => [lo, maxs[k]]);
}

function triArea(a: readonly number[], b: readonly number[], c: readonly number[]): number {
  if (a.length === 2) {
    return 0.5 * Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  }
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const cr = cross3(e1, e2);
  return 0.5 * Math.hypot(cr[0], cr[1], cr[2]);
}

function faceArea(verts: readonly (readonly number[])[], face: readonly number[]): number {
  if (face.length < 3) return 0;
  let total = 0;
  const v0 = verts[face[0]];
  for (let i = 1; i < face.length - 1; i++) {
    total += triArea(v0, verts[face[i]], verts[face[i + 1]]);
  }
  return total;
}

function polyhedronSignedVolume(
  verts: readonly (readonly number[])[],
  faces: readonly (readonly number[])[]
): number {
  let vol6 = 0;
  for (const f of faces) {
    if (f.length < 3) continue;
    const v0 = verts[f[0]];
    for (let i = 1; i < f.length - 1; i++) {
      const v1 = verts[f[i]];
      const v2 = verts[f[i + 1]];
      vol6 += vecDot(v0, cross3(v1, v2));
    }
  }
  return vol6 / 6;
}

function faceOutwardNormal(
  verts: readonly (readonly number[])[],
  face: readonly number[]
): [number, number, number] {
  let nx = 0;
  let ny = 0;
  let nz = 0;
  const m = face.length;
  for (let i = 0; i < m; i++) {
    const a = verts[face[i]];
    const b = verts[face[(i + 1) % m]];
    nx += (a[1] - b[1]) * (a[2] + b[2]);
    ny += (a[2] - b[2]) * (a[0] + b[0]);
    nz += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const len = Math.hypot(nx, ny, nz);
  return len > 1e-15 ? [nx / len, ny / len, nz / len] : [0, 0, 1];
}

function isConvexPolyhedronInternal(
  verts: readonly (readonly number[])[],
  faces: readonly (readonly number[])[]
): boolean {
  if (verts.length < 4 || faces.length < 4) return false;
  for (const f of faces) {
    if (f.length < 3) return false;
    const n = faceOutwardNormal(verts, f);
    const p0 = verts[f[0]];
    for (const v of verts) {
      const d = (v[0] - p0[0]) * n[0] + (v[1] - p0[1]) * n[1] + (v[2] - p0[2]) * n[2];
      if (d > 1e-7) return false;
    }
  }
  return true;
}

function buildPolyhedronObject(vertices: number[][], faces: number[][]): SpatialPolyhedronObject {
  // Ensure positive signed volume (outward CCW faces)
  const rawVol = polyhedronSignedVolume(vertices, faces);
  const orientedFaces =
    rawVol < 0 ? faces.map((f) => f.slice().reverse()) : faces.map((f) => f.slice());
  const vol = Math.abs(rawVol);
  const convex = isConvexPolyhedronInternal(vertices, orientedFaces);

  // Precompute plane equations for fast convex containment; ray-casting for non-convex
  const planes = orientedFaces.map((f) => ({
    n: faceOutwardNormal(vertices, f),
    p0: vertices[f[0]],
  }));

  return {
    _type: 'Region',
    kind: 'polyhedron',
    embeddingDimension: 3,
    regionDimension: vol > 1e-14 ? 3 : 2,
    bounded: true,
    convex,
    constant: true,
    vertices: vertices.map((v) => [v[0], v[1], v[2]]),
    faces: orientedFaces,
    contains(point: readonly number[]): boolean {
      if (!Array.isArray(point) || point.length !== 3) {
        throw new RangeError('polyhedron.contains: expected a 3-D point');
      }
      if (convex) {
        for (const pl of planes) {
          const d =
            (point[0] - pl.p0[0]) * pl.n[0] +
            (point[1] - pl.p0[1]) * pl.n[1] +
            (point[2] - pl.p0[2]) * pl.n[2];
          if (d > 1e-9) return false;
        }
        return true;
      }
      // General ray-casting along slightly perturbed +x ray
      const dir = [1, 1.137e-4, 2.713e-4];
      let hits = 0;
      for (const f of orientedFaces) {
        const a = vertices[f[0]];
        for (let i = 1; i < f.length - 1; i++) {
          const b = vertices[f[i]];
          const c = vertices[f[i + 1]];
          const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
          const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
          const h = cross3(dir, e2);
          const det = vecDot(e1, h);
          if (Math.abs(det) < 1e-14) continue;
          const invDet = 1 / det;
          const s = [point[0] - a[0], point[1] - a[1], point[2] - a[2]];
          const u = invDet * vecDot(s, h);
          if (u < -1e-12 || u > 1 + 1e-12) continue;
          const q = cross3(s, e1);
          const v = invDet * vecDot(dir, q);
          if (v < -1e-12 || u + v > 1 + 1e-12) continue;
          const t = invDet * vecDot(e2, q);
          if (t > 1e-12) hits++;
        }
      }
      return (hits & 1) === 1;
    },
    bounds(): [number, number][] {
      return computeVertBounds(vertices, 3);
    },
    measure(): number {
      return vol;
    },
  };
}

function buildMeshObject(
  vertices: number[][],
  cells: SpatialMeshCells,
  kind: 'mesh' | 'boundaryMesh' = 'mesh',
  embDim?: number
): SpatialMeshObject {
  const d = embDim ?? (vertices.length > 0 ? vertices[0].length : 2);
  let topDim = -Infinity;
  for (const k of [3, 2, 1, 0] as const) {
    const list = cells[k];
    if (list && list.length > 0) {
      topDim = k;
      break;
    }
  }
  const cCopy: SpatialMeshCells = {};
  for (const k of [0, 1, 2, 3] as const) {
    const list = cells[k];
    if (list && list.length > 0) cCopy[k] = list.map((cell) => cell.slice());
  }
  const vCopy = vertices.map((v) => v.slice());

  const computeMeasure = (): number => {
    if (topDim === -Infinity) return 0;
    if (topDim === 0) return cCopy[0]?.length ?? 0;
    if (topDim === 1) {
      let s = 0;
      for (const [u, v] of cCopy[1] ?? []) s += vecDist(vCopy[u], vCopy[v]);
      return s;
    }
    if (topDim === 2) {
      let s = 0;
      for (const f of cCopy[2] ?? []) s += faceArea(vCopy, f);
      return s;
    }
    return 0;
  };

  return {
    _type: 'Region',
    kind,
    embeddingDimension: d,
    regionDimension: topDim,
    bounded: true,
    convex: false,
    constant: true,
    vertices: vCopy,
    cells: cCopy,
    contains(point: readonly number[]): boolean {
      if (!Array.isArray(point) || point.length !== d) {
        throw new RangeError(`mesh.contains: expected a ${d}-D point`);
      }
      if (topDim === 2 && d === 2) {
        for (const f of cCopy[2] ?? []) {
          const a = vCopy[f[0]];
          for (let i = 1; i < f.length - 1; i++) {
            const b = vCopy[f[i]];
            const c = vCopy[f[i + 1]];
            const d1 = (point[0] - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (point[1] - b[1]);
            const d2 = (point[0] - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (point[1] - c[1]);
            const d3 = (point[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (point[1] - a[1]);
            const hasNeg = d1 < -1e-11 || d2 < -1e-11 || d3 < -1e-11;
            const hasPos = d1 > 1e-11 || d2 > 1e-11 || d3 > 1e-11;
            if (!(hasNeg && hasPos)) return true;
          }
        }
      }
      return false;
    },
    bounds(): [number, number][] {
      return computeVertBounds(vCopy, d);
    },
    measure: computeMeasure,
  };
}

/** Extract `(vertices, cells, kind, dim)` from a mesh or polyhedron input. */
function normalizeMeshInput(
  fn: string,
  input:
    | SpatialMeshObject
    | SpatialPolyhedronObject
    | {
        readonly vertices: readonly (readonly number[])[];
        readonly cells?: SpatialMeshCells;
        readonly faces?: readonly (readonly number[])[];
      }
): { vertices: number[][]; cells: SpatialMeshCells; isPoly: boolean; dim: number } {
  if (typeof input !== 'object' || input === null || !Array.isArray(input.vertices)) {
    throw new TypeError(`${fn}: expected a MeshRegion, Polyhedron, or { vertices, cells/faces }`);
  }
  const verts = input.vertices.map((pt, i) => {
    if (!Array.isArray(pt) || pt.length === 0) {
      throw new TypeError(`${fn}: vertex at index ${i} must be a non-empty numeric array`);
    }
    return pt.map((v, j) => assertFinite(fn, `vertices[${i}][${j}]`, v));
  });
  const dim = verts.length > 0 ? verts[0].length : 3;
  for (let i = 1; i < verts.length; i++) {
    if (verts[i].length !== dim) {
      throw new RangeError(`${fn}: inconsistent vertex dimension at index ${i}`);
    }
  }
  if ('faces' in input && Array.isArray(input.faces)) {
    const faces = input.faces.map((f) =>
      f.map((idx) => assertInt(fn, 'face index', idx, 0, Math.max(0, verts.length - 1)))
    );
    return { vertices: verts, cells: { 2: faces }, isPoly: true, dim };
  }
  if ('cells' in input && typeof input.cells === 'object' && input.cells !== null) {
    const cells: SpatialMeshCells = {};
    for (const k of [0, 1, 2, 3] as const) {
      const list = input.cells[k];
      if (list !== undefined) {
        cells[k] = list.map((c) =>
          c.map((idx) => assertInt(fn, 'cell index', idx, 0, Math.max(0, verts.length - 1)))
        );
      }
    }
    return { vertices: verts, cells, isPoly: false, dim };
  }
  throw new TypeError(`${fn}: input must have either a 'cells' or 'faces' property`);
}

// =============================================================================
// TruncatedPolyhedron (Row 20)
// =============================================================================

/**
 * Truncate all vertices of a closed simple 3-D polyhedron by edge-length ratio `ratio`
 * in `(0, 0.5]`, matching Mathematica `TruncatedPolyhedron[poly, l]`.
 *
 * Each vertex of degree `k` is replaced by a `k`-gon face, and each original `m`-gon
 * face becomes a `2m`-gon (or `m`-gon at `ratio = 0.5`, the rectified / ambo polyhedron).
 * Defaults to `ratio = 1 / 3`.
 *
 * @param poly - Input {@link SpatialPolyhedronObject} or `{ vertices, faces }`
 * @param ratio - Truncation ratio along each incident edge in `(0, 0.5]` (default `1 / 3`)
 * @returns Resulting {@link SpatialPolyhedronObject}
 */
export function truncatedPolyhedron(
  poly:
    | SpatialPolyhedronObject
    | {
        readonly vertices: readonly (readonly number[])[];
        readonly faces: readonly (readonly number[])[];
      },
  ratio: number = 1 / 3
): SpatialPolyhedronObject {
  assertFinite('truncatedPolyhedron', 'ratio', ratio);
  if (!(ratio > 0 && ratio <= 0.5)) {
    throw new RangeError(`truncatedPolyhedron: ratio must lie in (0, 0.5], got ${ratio}`);
  }
  const { vertices, cells, dim } = normalizeMeshInput('truncatedPolyhedron', poly);
  if (dim !== 3) {
    throw new RangeError(`truncatedPolyhedron: expected 3-D polyhedron, got ${dim}-D`);
  }
  const rawFaces = cells[2] ?? [];
  if (vertices.length < 4 || rawFaces.length < 4) {
    throw new RangeError('truncatedPolyhedron: polyhedron must have >= 4 vertices and >= 4 faces');
  }
  // Ensure consistent outward orientation
  const rawVol = polyhedronSignedVolume(vertices, rawFaces);
  const faces = rawVol < 0 ? rawFaces.map((f) => f.slice().reverse()) : rawFaces;

  const isRectified = Math.abs(ratio - 0.5) < 1e-12;
  const newVerts: number[][] = [];
  const cornerVertMap = new Map<string, number>();

  const getCornerVert = (v: number, u: number): number => {
    // At ratio = 0.5, corner (v -> u) and (u -> v) coincide at the edge midpoint
    const key = isRectified ? edgeKey(v, u) : `${v}->${u}`;
    const existing = cornerVertMap.get(key);
    if (existing !== undefined) return existing;
    const p = vertices[v];
    const q = vertices[u];
    const pt = [
      p[0] + ratio * (q[0] - p[0]),
      p[1] + ratio * (q[1] - p[1]),
      p[2] + ratio * (q[2] - p[2]),
    ];
    const idx = newVerts.length;
    newVerts.push(pt);
    cornerVertMap.set(key, idx);
    return idx;
  };

  // Map directed half-edge (v -> prev) -> next around vertex v for ordering new vertex faces
  // In a CCW face [..., prev, v, next, ...], viewing v from outside, outgoing edge v->next
  // is followed clockwise by v->prev; thus the CCW vertex face around v steps prev -> next!
  const aroundVertex = new Map<number, Map<number, number>>();
  const outFaces: number[][] = [];

  for (const f of faces) {
    const m = f.length;
    const truncatedFace: number[] = [];
    for (let i = 0; i < m; i++) {
      const prev = f[(i + m - 1) % m];
      const v = f[i];
      const next = f[(i + 1) % m];
      const cPrev = getCornerVert(v, prev);
      const cNext = getCornerVert(v, next);
      if (isRectified) {
        truncatedFace.push(cNext);
      } else {
        truncatedFace.push(cPrev, cNext);
      }
      let ring = aroundVertex.get(v);
      if (!ring) {
        ring = new Map<number, number>();
        aroundVertex.set(v, ring);
      }
      // Directed edge along the new vertex cap matching outward CCW orientation:
      // inside face f, the cut edge runs cPrev -> cNext, so the vertex cap uses cNext -> cPrev.
      ring.set(next, prev);
    }
    if (truncatedFace.length >= 3) outFaces.push(truncatedFace);
  }

  // Construct one new polygonal face at each original vertex
  for (const [v, ring] of aroundVertex) {
    if (ring.size < 3) continue;
    const startU = ring.keys().next().value;
    if (startU === undefined) continue;
    const vFace: number[] = [];
    let cur = startU;
    for (let step = 0; step < ring.size; step++) {
      vFace.push(getCornerVert(v, cur));
      const nxt = ring.get(cur);
      if (nxt === undefined || nxt === startU) break;
      cur = nxt;
    }
    if (vFace.length >= 3) outFaces.push(vFace);
  }

  return buildPolyhedronObject(newVerts, outFaces);
}

// =============================================================================
// UniformPolyhedron (Row 23)
// =============================================================================

function makePlatonicRaw(
  kind: 'Tetrahedron' | 'Cube' | 'Octahedron' | 'Dodecahedron' | 'Icosahedron'
): {
  vertices: number[][];
  faces: number[][];
} {
  if (kind === 'Tetrahedron') {
    const s = 1 / (2 * Math.SQRT2);
    return {
      vertices: [
        [s, s, s],
        [s, -s, -s],
        [-s, s, -s],
        [-s, -s, s],
      ],
      faces: [
        [0, 2, 1],
        [0, 1, 3],
        [1, 2, 3],
        [2, 0, 3],
      ],
    };
  }
  if (kind === 'Cube') {
    return {
      vertices: [
        [-0.5, -0.5, -0.5],
        [0.5, -0.5, -0.5],
        [0.5, 0.5, -0.5],
        [-0.5, 0.5, -0.5],
        [-0.5, -0.5, 0.5],
        [0.5, -0.5, 0.5],
        [0.5, 0.5, 0.5],
        [-0.5, 0.5, 0.5],
      ],
      faces: [
        [0, 3, 2, 1],
        [4, 5, 6, 7],
        [0, 1, 5, 4],
        [2, 3, 7, 6],
        [0, 4, 7, 3],
        [1, 2, 6, 5],
      ],
    };
  }
  if (kind === 'Octahedron') {
    const r = Math.SQRT1_2;
    return {
      vertices: [
        [r, 0, 0],
        [-r, 0, 0],
        [0, r, 0],
        [0, -r, 0],
        [0, 0, r],
        [0, 0, -r],
      ],
      faces: [
        [0, 2, 4],
        [2, 1, 4],
        [1, 3, 4],
        [3, 0, 4],
        [2, 0, 5],
        [1, 2, 5],
        [3, 1, 5],
        [0, 3, 5],
      ],
    };
  }
  const phi = (1 + Math.sqrt(5)) / 2;
  if (kind === 'Icosahedron') {
    const a = 0.5;
    const b = phi * 0.5;
    const verts = [
      [-a, b, 0],
      [a, b, 0],
      [-a, -b, 0],
      [a, -b, 0],
      [0, -a, b],
      [0, a, b],
      [0, -a, -b],
      [0, a, -b],
      [b, 0, -a],
      [b, 0, a],
      [-b, 0, -a],
      [-b, 0, a],
    ];
    const faces = [
      [0, 11, 5],
      [0, 5, 1],
      [0, 1, 7],
      [0, 7, 10],
      [0, 10, 11],
      [1, 5, 9],
      [5, 11, 4],
      [11, 10, 2],
      [10, 7, 6],
      [7, 1, 8],
      [3, 9, 4],
      [3, 4, 2],
      [3, 2, 6],
      [3, 6, 8],
      [3, 8, 9],
      [4, 9, 5],
      [2, 4, 11],
      [6, 2, 10],
      [8, 6, 7],
      [9, 8, 1],
    ];
    return { vertices: verts, faces };
  }
  // Dodecahedron: exact dual of icosahedron scaled to unit edge length
  const ico = makePlatonicRaw('Icosahedron');
  const rawVerts = ico.faces.map((f) => {
    const cx = (ico.vertices[f[0]][0] + ico.vertices[f[1]][0] + ico.vertices[f[2]][0]) / 3;
    const cy = (ico.vertices[f[0]][1] + ico.vertices[f[1]][1] + ico.vertices[f[2]][1]) / 3;
    const cz = (ico.vertices[f[0]][2] + ico.vertices[f[1]][2] + ico.vertices[f[2]][2]) / 3;
    return [cx, cy, cz];
  });
  // Build one pentagon face around each of the 12 icosahedron vertices
  const rawFaces: number[][] = [];
  for (let vi = 0; vi < ico.vertices.length; vi++) {
    const n = ico.vertices[vi];
    const nLen = Math.hypot(n[0], n[1], n[2]);
    const nHat = [n[0] / nLen, n[1] / nLen, n[2] / nLen];
    const inc: number[] = [];
    for (let fi = 0; fi < ico.faces.length; fi++) {
      if (ico.faces[fi].includes(vi)) inc.push(fi);
    }
    const refAxis = Math.abs(nHat[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    const u = cross3(nHat, refAxis);
    const uLen = Math.hypot(u[0], u[1], u[2]);
    const uHat = [u[0] / uLen, u[1] / uLen, u[2] / uLen];
    const vHat = cross3(nHat, uHat);
    inc.sort((fa, fb) => {
      const pa = rawVerts[fa];
      const pb = rawVerts[fb];
      return (
        Math.atan2(vecDot(pa, vHat), vecDot(pa, uHat)) -
        Math.atan2(vecDot(pb, vHat), vecDot(pb, uHat))
      );
    });
    rawFaces.push(inc);
  }
  // Rescale to exact unit edge length
  const edge0 = vecDist(rawVerts[rawFaces[0][0]], rawVerts[rawFaces[0][1]]);
  const verts = rawVerts.map((p) => [p[0] / edge0, p[1] / edge0, p[2] / edge0]);
  return { vertices: verts, faces: rawFaces };
}

function rescalePolyToUnitEdge(poly: SpatialPolyhedronObject): {
  vertices: number[][];
  faces: number[][];
} {
  const f0 = poly.faces[0];
  const eLen = vecDist(poly.vertices[f0[0]], poly.vertices[f0[1]]);
  return {
    vertices: poly.vertices.map((p) => [p[0] / eLen, p[1] / eLen, p[2] / eLen]),
    faces: poly.faces.map((f) => f.slice()),
  };
}

function makeRhombicuboctahedronRaw(): { vertices: number[][]; faces: number[][] } {
  const a = 0.5;
  const b = 0.5 * (1 + Math.SQRT2);
  const verts: number[][] = [];
  const signs = [-1, 1];
  for (const s0 of signs) {
    for (const s1 of signs) {
      for (const s2 of signs) {
        verts.push([s0 * b, s1 * a, s2 * a]);
        verts.push([s0 * a, s1 * b, s2 * a]);
        verts.push([s0 * a, s1 * a, s2 * b]);
      }
    }
  }
  // Extract convex faces: 6 axis squares (at ±b), 12 edge-bevel squares (norm 1/sqrt(2)), 8 corner triangles (norm 1/sqrt(3))
  const normals: [number, number, number][] = [];
  for (const s of signs) {
    normals.push([s, 0, 0], [0, s, 0], [0, 0, s]);
  }
  for (const s0 of signs) {
    for (const s1 of signs) {
      normals.push([s0 * Math.SQRT1_2, s1 * Math.SQRT1_2, 0]);
      normals.push([s0 * Math.SQRT1_2, 0, s1 * Math.SQRT1_2]);
      normals.push([0, s0 * Math.SQRT1_2, s1 * Math.SQRT1_2]);
    }
  }
  const inv3 = 1 / Math.sqrt(3);
  for (const s0 of signs) {
    for (const s1 of signs) {
      for (const s2 of signs) {
        normals.push([s0 * inv3, s1 * inv3, s2 * inv3]);
      }
    }
  }
  const faces: number[][] = [];
  for (const n of normals) {
    let maxD = -Infinity;
    for (const v of verts) {
      const d = vecDot(v, n);
      if (d > maxD) maxD = d;
    }
    const faceIdx: number[] = [];
    for (let i = 0; i < verts.length; i++) {
      if (maxD - vecDot(verts[i], n) < 1e-9) faceIdx.push(i);
    }
    const refAxis = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    const u = cross3(n, refAxis);
    const uLen = Math.hypot(u[0], u[1], u[2]);
    const uHat = [u[0] / uLen, u[1] / uLen, u[2] / uLen];
    const vHat = cross3(n, uHat);
    faceIdx.sort(
      (i, j) =>
        Math.atan2(vecDot(verts[i], vHat), vecDot(verts[i], uHat)) -
        Math.atan2(vecDot(verts[j], vHat), vecDot(verts[j], uHat))
    );
    faces.push(faceIdx);
  }
  return { vertices: verts, faces };
}

/**
 * Construct a unit-edge-length centered Platonic or Archimedean uniform polyhedron,
 * matching Mathematica `UniformPolyhedron[name]` and `UniformPolyhedron[{n, m}]`.
 *
 * Supported names: `'Tetrahedron'`, `'Cube'`, `'Octahedron'`, `'Dodecahedron'`,
 * `'Icosahedron'`, `'Cuboctahedron'`, `'Icosidodecahedron'`, `'TruncatedTetrahedron'`,
 * `'TruncatedCube'`, `'TruncatedOctahedron'`, `'TruncatedDodecahedron'`,
 * `'TruncatedIcosahedron'`, `'Rhombicuboctahedron'`.
 * Schläfli symbols `[3, 3]`, `[4, 3]`, `[3, 4]`, `[5, 3]`, `[3, 5]` map to the
 * corresponding Platonic solids.
 *
 * @param spec - Polyhedron name or Schläfli pair `[n, m]`
 * @param opts - Optional `{ scale?: number; center?: [number, number, number] }`
 * @returns Resulting {@link SpatialPolyhedronObject}
 */
export function uniformPolyhedron(
  spec: UniformPolyhedronName | readonly [number, number],
  opts?: UniformPolyhedronOptions
): SpatialPolyhedronObject {
  let name: UniformPolyhedronName;
  if (Array.isArray(spec)) {
    if (spec.length !== 2) {
      throw new RangeError('uniformPolyhedron: Schläfli symbol must be [n, m]');
    }
    const [n, m] = spec;
    if (n === 3 && m === 3) name = 'Tetrahedron';
    else if (n === 4 && m === 3) name = 'Cube';
    else if (n === 3 && m === 4) name = 'Octahedron';
    else if (n === 5 && m === 3) name = 'Dodecahedron';
    else if (n === 3 && m === 5) name = 'Icosahedron';
    else {
      throw new RangeError(`uniformPolyhedron: unsupported Schläfli symbol [${n}, ${m}]`);
    }
  } else if (typeof spec === 'string') {
    name = spec;
  } else {
    throw new TypeError(
      'uniformPolyhedron: spec must be a polyhedron name or Schläfli symbol [n, m]'
    );
  }

  const scale = opts?.scale ?? 1;
  assertFinite('uniformPolyhedron', 'scale', scale);
  if (!(scale > 0)) throw new RangeError(`uniformPolyhedron: scale must be > 0, got ${scale}`);
  const center: [number, number, number] = opts?.center
    ? [
        assertFinite('uniformPolyhedron', 'center[0]', opts.center[0]),
        assertFinite('uniformPolyhedron', 'center[1]', opts.center[1]),
        assertFinite('uniformPolyhedron', 'center[2]', opts.center[2]),
      ]
    : [0, 0, 0];

  const phi = (1 + Math.sqrt(5)) / 2;
  let raw: { vertices: number[][]; faces: number[][] };
  switch (name) {
    case 'Tetrahedron':
    case 'Cube':
    case 'Octahedron':
    case 'Dodecahedron':
    case 'Icosahedron':
      raw = makePlatonicRaw(name);
      break;
    case 'Cuboctahedron':
      raw = rescalePolyToUnitEdge(truncatedPolyhedron(makePlatonicRaw('Cube'), 0.5));
      break;
    case 'Icosidodecahedron':
      raw = rescalePolyToUnitEdge(truncatedPolyhedron(makePlatonicRaw('Icosahedron'), 0.5));
      break;
    case 'TruncatedTetrahedron':
      raw = rescalePolyToUnitEdge(truncatedPolyhedron(makePlatonicRaw('Tetrahedron'), 1 / 3));
      break;
    case 'TruncatedCube':
      raw = rescalePolyToUnitEdge(
        truncatedPolyhedron(makePlatonicRaw('Cube'), 1 / (2 + Math.SQRT2))
      );
      break;
    case 'TruncatedOctahedron':
      raw = rescalePolyToUnitEdge(truncatedPolyhedron(makePlatonicRaw('Octahedron'), 1 / 3));
      break;
    case 'TruncatedDodecahedron':
      raw = rescalePolyToUnitEdge(
        truncatedPolyhedron(makePlatonicRaw('Dodecahedron'), 1 / (2 + phi))
      );
      break;
    case 'TruncatedIcosahedron':
      raw = rescalePolyToUnitEdge(truncatedPolyhedron(makePlatonicRaw('Icosahedron'), 1 / 3));
      break;
    case 'Rhombicuboctahedron':
      raw = makeRhombicuboctahedronRaw();
      break;
    default:
      throw new RangeError(`uniformPolyhedron: unsupported polyhedron '${String(name)}'`);
  }

  const scaledVerts = raw.vertices.map((p) => [
    p[0] * scale + center[0],
    p[1] * scale + center[1],
    p[2] * scale + center[2],
  ]);
  return buildPolyhedronObject(scaledVerts, raw.faces);
}

// =============================================================================
// SmoothMesh (Row 1)
// =============================================================================

/**
 * Smooth the vertex positions of a 2-D or 3-D mesh or polyhedron using iterative
 * Laplacian or Taubin smoothing, matching Mathematica `SmoothMesh[mesh]`.
 *
 * Preserves mesh cell connectivity while updating each (non-fixed) vertex toward
 * the centroid of its 1-ring topological neighbors: `v' = v + lambda * (avg(N(v)) - v)`.
 *
 * @param mesh - Input {@link SpatialMeshObject}, {@link SpatialPolyhedronObject}, or `{ vertices, cells/faces }`
 * @param opts - Optional {@link SmoothMeshOptions}
 * @returns Resulting {@link SpatialMeshObject} with smoothed vertices
 */
export function smoothMesh(
  mesh:
    | SpatialMeshObject
    | SpatialPolyhedronObject
    | {
        readonly vertices: readonly (readonly number[])[];
        readonly cells?: SpatialMeshCells;
        readonly faces?: readonly (readonly number[])[];
      },
  opts?: SmoothMeshOptions
): SpatialMeshObject {
  const { vertices, cells, dim } = normalizeMeshInput('smoothMesh', mesh);
  const iterations =
    opts?.iterations !== undefined
      ? assertInt('smoothMesh', 'iterations', opts.iterations, 0, 1000)
      : 1;
  const lambda = opts?.lambda ?? 0.5;
  assertFinite('smoothMesh', 'lambda', lambda);
  if (!(lambda > 0 && lambda <= 1)) {
    throw new RangeError(`smoothMesh: lambda must lie in (0, 1], got ${lambda}`);
  }
  const method = opts?.method ?? 'laplacian';
  if (method !== 'laplacian' && method !== 'taubin') {
    throw new RangeError(`smoothMesh: unsupported method '${String(method)}'`);
  }
  const fixBoundary = opts?.fixBoundary ?? false;
  const n = vertices.length;

  // Build 1-ring adjacency and boundary edge count
  const adj: Set<number>[] = Array.from({ length: n }, () => new Set<number>());
  const edgeFaceCount = new Map<string, number>();

  for (const [u, v] of cells[1] ?? []) {
    adj[u].add(v);
    adj[v].add(u);
  }
  for (const f of cells[2] ?? []) {
    const m = f.length;
    for (let i = 0; i < m; i++) {
      const u = f[i];
      const v = f[(i + 1) % m];
      adj[u].add(v);
      adj[v].add(u);
      const ek = edgeKey(u, v);
      edgeFaceCount.set(ek, (edgeFaceCount.get(ek) ?? 0) + 1);
    }
  }
  for (const c of cells[3] ?? []) {
    for (let i = 0; i < c.length; i++) {
      for (let j = i + 1; j < c.length; j++) {
        adj[c[i]].add(c[j]);
        adj[c[j]].add(c[i]);
      }
    }
  }

  const fixed = new Array<boolean>(n).fill(false);
  if (fixBoundary) {
    if ((cells[2]?.length ?? 0) > 0) {
      for (const [ek, cnt] of edgeFaceCount) {
        if (cnt === 1) {
          const [uStr, vStr] = ek.split(',');
          fixed[Number(uStr)] = true;
          fixed[Number(vStr)] = true;
        }
      }
    } else if ((cells[1]?.length ?? 0) > 0) {
      for (let i = 0; i < n; i++) {
        if (adj[i].size <= 1) fixed[i] = true;
      }
    }
  }

  let cur = vertices.map((v) => v.slice());
  const applyStep = (w: number): void => {
    const next = cur.map((v) => v.slice());
    for (let i = 0; i < n; i++) {
      if (fixed[i] || adj[i].size === 0) continue;
      const deg = adj[i].size;
      for (let k = 0; k < dim; k++) {
        let sum = 0;
        for (const nb of adj[i]) sum += cur[nb][k];
        const avg = sum / deg;
        next[i][k] = cur[i][k] + w * (avg - cur[i][k]);
      }
    }
    cur = next;
  };

  const mu = -lambda / (1 - 0.1 * lambda);
  for (let it = 0; it < iterations; it++) {
    applyStep(lambda);
    if (method === 'taubin') applyStep(mu);
  }

  return buildMeshObject(cur, cells, 'mesh', dim);
}

// =============================================================================
// TriangulateMesh (Row 19)
// =============================================================================

/** Split triangles exceeding `maxArea` via midpoint 1-to-4 refinement (up to 4 passes). */
function refineTriangles(
  vertices: number[][],
  tris: number[][],
  maxArea: number
): { vertices: number[][]; tris: number[][] } {
  let verts = vertices.map((v) => v.slice());
  let current = tris.map((t) => [t[0], t[1], t[2]]);
  const dim = verts.length > 0 ? verts[0].length : 2;

  for (let pass = 0; pass < 4; pass++) {
    let anySplit = false;
    const midMap = new Map<string, number>();
    const getMid = (u: number, v: number): number => {
      const key = edgeKey(u, v);
      const ex = midMap.get(key);
      if (ex !== undefined) return ex;
      const p = new Array<number>(dim);
      for (let k = 0; k < dim; k++) p[k] = 0.5 * (verts[u][k] + verts[v][k]);
      const idx = verts.length;
      verts.push(p);
      midMap.set(key, idx);
      return idx;
    };

    const next: number[][] = [];
    for (const [a, b, c] of current) {
      if (triArea(verts[a], verts[b], verts[c]) > maxArea) {
        anySplit = true;
        const ab = getMid(a, b);
        const bc = getMid(b, c);
        const ca = getMid(c, a);
        next.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
      } else {
        next.push([a, b, c]);
      }
    }
    current = next;
    if (!anySplit) break;
  }
  return { vertices: verts, tris: current };
}

/**
 * Triangulate a 2-D polygon, 2-D point set, polygonal mesh, or 3-D polyhedron into
 * a pure triangle mesh, matching Mathematica `TriangulateMesh[mesh]`.
 *
 * - For a 2-D simple polygon ring, uses {@link earClipping}.
 * - For a 2-D unordered point cloud (`{ fromPoints: true }`), uses {@link delaunay}.
 * - For a 2-D/3-D polygonal mesh or polyhedron, splits every `k`-gon face (`k > 3`)
 *   into triangles and optionally subdivides faces exceeding `maxCellMeasure`.
 *
 * @param input - 2-D polygon/points, {@link SpatialMeshObject}, {@link SpatialPolyhedronObject}, or `{ vertices, cells/faces }`
 * @param opts - Optional {@link TriangulateMeshOptions}
 * @returns Resulting pure-triangle {@link SpatialMeshObject}
 */
export function triangulateMesh(
  input:
    | readonly (readonly number[])[]
    | SpatialMeshObject
    | SpatialPolyhedronObject
    | {
        readonly vertices: readonly (readonly number[])[];
        readonly cells?: SpatialMeshCells;
        readonly faces?: readonly (readonly number[])[];
      },
  opts?: TriangulateMeshOptions
): SpatialMeshObject {
  const maxArea = opts?.maxCellMeasure;
  if (maxArea !== undefined) {
    assertFinite('triangulateMesh', 'maxCellMeasure', maxArea);
    if (!(maxArea > 0)) {
      throw new RangeError(`triangulateMesh: maxCellMeasure must be > 0, got ${maxArea}`);
    }
  }

  let verts: number[][];
  let tris: number[][] = [];
  let dim = 2;

  if (Array.isArray(input)) {
    verts = input.map((pt, i) => {
      if (!Array.isArray(pt) || pt.length !== 2) {
        throw new RangeError(`triangulateMesh: expected 2-D points, bad element at index ${i}`);
      }
      return [
        assertFinite('triangulateMesh', `pts[${i}][0]`, pt[0]),
        assertFinite('triangulateMesh', `pts[${i}][1]`, pt[1]),
      ];
    });
    if (verts.length < 3) {
      throw new RangeError(`triangulateMesh: at least 3 points required, got ${verts.length}`);
    }
    if (opts?.fromPoints) {
      tris = delaunay(verts).simplices.map((s) => [s[0], s[1], s[2]]);
    } else {
      tris = earClipping(verts).map((t) => [t[0], t[1], t[2]]);
    }
  } else if (
    typeof input === 'object' &&
    input !== null &&
    'vertices' in input &&
    !('cells' in input) &&
    !('faces' in input) &&
    Array.isArray(input.vertices)
  ) {
    // PolygonRegion-like object with `.vertices`
    verts = input.vertices.map((pt, i) => [
      assertFinite('triangulateMesh', `vertices[${i}][0]`, pt[0]),
      assertFinite('triangulateMesh', `vertices[${i}][1]`, pt[1]),
    ]);
    if (verts.length < 3) {
      throw new RangeError(`triangulateMesh: polygon must have >= 3 vertices`);
    }
    tris = earClipping(verts).map((t) => [t[0], t[1], t[2]]);
  } else if (typeof input === 'object' && input !== null && 'vertices' in input) {
    const norm = normalizeMeshInput('triangulateMesh', input);
    verts = norm.vertices;
    dim = norm.dim;
    const faces = norm.cells[2] ?? [];
    if (faces.length === 0 && (norm.cells[1]?.length ?? 0) >= 3 && dim === 2) {
      // Closed 2-D boundary edge loop -> recover ring order and ear-clip
      const edges = norm.cells[1] ?? [];
      const nextMap = new Map<number, number>();
      for (const [u, v] of edges) nextMap.set(u, v);
      const ring: number[] = [];
      let cur = edges[0][0];
      for (let step = 0; step < edges.length; step++) {
        ring.push(cur);
        const nxt = nextMap.get(cur);
        if (nxt === undefined || nxt === edges[0][0]) break;
        cur = nxt;
      }
      if (ring.length >= 3) {
        const ringPts = ring.map((idx) => verts[idx]);
        tris = earClipping(ringPts).map(([a, b, c]) => [ring[a], ring[b], ring[c]]);
      }
    } else {
      for (const f of faces) {
        if (f.length < 3) continue;
        if (f.length === 3) {
          tris.push([f[0], f[1], f[2]]);
        } else {
          // Project polygon face to its local 2-D plane and ear-clip (fan fallback for convex)
          for (let i = 1; i < f.length - 1; i++) {
            tris.push([f[0], f[i], f[i + 1]]);
          }
        }
      }
    }
  } else {
    throw new TypeError('triangulateMesh: expected a 2-D point array, mesh, or polyhedron');
  }

  if (maxArea !== undefined && tris.length > 0) {
    const ref = refineTriangles(verts, tris, maxArea);
    verts = ref.vertices;
    tris = ref.tris;
  }

  return buildMeshObject(verts, { 2: tris }, 'mesh', dim);
}

// =============================================================================
// SubdivisionRegion (Row 11)
// =============================================================================

function chaikinStep(
  verts: number[][],
  edges: number[][]
): { vertices: number[][]; edges: number[][] } {
  const dim = verts.length > 0 ? verts[0].length : 2;
  const newVerts: number[][] = [];
  const newEdges: number[][] = [];
  const qIdx = new Array<number>(edges.length);
  const rIdx = new Array<number>(edges.length);

  for (let i = 0; i < edges.length; i++) {
    const [u, v] = edges[i];
    const p = verts[u];
    const q = verts[v];
    const Q = new Array<number>(dim);
    const R = new Array<number>(dim);
    for (let k = 0; k < dim; k++) {
      Q[k] = 0.75 * p[k] + 0.25 * q[k];
      R[k] = 0.25 * p[k] + 0.75 * q[k];
    }
    qIdx[i] = newVerts.length;
    newVerts.push(Q);
    rIdx[i] = newVerts.length;
    newVerts.push(R);
    newEdges.push([qIdx[i], rIdx[i]]);
  }

  // Connect corners where edge i ends at vertex v and edge j starts at vertex v
  const startAt = new Map<number, number[]>();
  for (let i = 0; i < edges.length; i++) {
    const u = edges[i][0];
    const list = startAt.get(u) ?? [];
    list.push(i);
    startAt.set(u, list);
  }
  for (let i = 0; i < edges.length; i++) {
    const v = edges[i][1];
    const nexts = startAt.get(v) ?? [];
    for (const j of nexts) {
      newEdges.push([rIdx[i], qIdx[j]]);
    }
  }
  return { vertices: newVerts, edges: newEdges };
}

function loopSubdivideStep(
  verts: number[][],
  tris: number[][]
): { vertices: number[][]; tris: number[][] } {
  const n = verts.length;
  const dim = n > 0 ? verts[0].length : 3;

  // Record edge -> opposite vertices in adjacent triangles
  const edgeOpp = new Map<string, { u: number; v: number; opps: number[] }>();
  const adj: Set<number>[] = Array.from({ length: n }, () => new Set<number>());

  for (const [a, b, c] of tris) {
    adj[a].add(b);
    adj[a].add(c);
    adj[b].add(a);
    adj[b].add(c);
    adj[c].add(a);
    adj[c].add(b);
    const pairs: [number, number, number][] = [
      [a, b, c],
      [b, c, a],
      [c, a, b],
    ];
    for (const [u, v, opp] of pairs) {
      const k = edgeKey(u, v);
      const rec = edgeOpp.get(k);
      if (rec) rec.opps.push(opp);
      else edgeOpp.set(k, { u, v, opps: [opp] });
    }
  }

  // Identify boundary neighbors per vertex
  const bndAdj: Set<number>[] = Array.from({ length: n }, () => new Set<number>());
  for (const rec of edgeOpp.values()) {
    if (rec.opps.length === 1) {
      bndAdj[rec.u].add(rec.v);
      bndAdj[rec.v].add(rec.u);
    }
  }

  // 1. Updated old vertices (Loop weights)
  const newVerts: number[][] = new Array<number[]>(n);
  for (let i = 0; i < n; i++) {
    const p = verts[i];
    if (bndAdj[i].size === 2) {
      const [b0, b1] = Array.from(bndAdj[i]);
      newVerts[i] = p.map((c, k) => 0.75 * c + 0.125 * (verts[b0][k] + verts[b1][k]));
    } else {
      const deg = adj[i].size;
      if (deg === 0) {
        newVerts[i] = p.slice();
      } else {
        const inner = 0.375 + 0.25 * Math.cos((2 * Math.PI) / deg);
        const beta = (0.625 - inner * inner) / deg;
        const selfW = 1 - deg * beta;
        const out = new Array<number>(dim);
        for (let k = 0; k < dim; k++) {
          let sum = 0;
          for (const nb of adj[i]) sum += verts[nb][k];
          out[k] = selfW * p[k] + beta * sum;
        }
        newVerts[i] = out;
      }
    }
  }

  // 2. Odd edge vertices
  const edgeVertIdx = new Map<string, number>();
  for (const [key, rec] of edgeOpp) {
    const pu = verts[rec.u];
    const pv = verts[rec.v];
    const pt = new Array<number>(dim);
    if (rec.opps.length === 2) {
      const o0 = verts[rec.opps[0]];
      const o1 = verts[rec.opps[1]];
      for (let k = 0; k < dim; k++) {
        pt[k] = 0.375 * (pu[k] + pv[k]) + 0.125 * (o0[k] + o1[k]);
      }
    } else {
      for (let k = 0; k < dim; k++) pt[k] = 0.5 * (pu[k] + pv[k]);
    }
    edgeVertIdx.set(key, newVerts.length);
    newVerts.push(pt);
  }

  // 3. Split each triangle into 4
  const newTris: number[][] = [];
  for (const [a, b, c] of tris) {
    const ab = edgeVertIdx.get(edgeKey(a, b))!;
    const bc = edgeVertIdx.get(edgeKey(b, c))!;
    const ca = edgeVertIdx.get(edgeKey(c, a))!;
    newTris.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
  }
  return { vertices: newVerts, tris: newTris };
}

function catmullClarkStep(
  verts: number[][],
  faces: number[][]
): { vertices: number[][]; faces: number[][] } {
  const n = verts.length;
  const dim = n > 0 ? verts[0].length : 3;

  // 1. Face points = centroid of each face
  const facePoints: number[][] = faces.map((f) => {
    const c = new Array<number>(dim).fill(0);
    for (const vi of f) {
      for (let k = 0; k < dim; k++) c[k] += verts[vi][k];
    }
    return c.map((v) => v / f.length);
  });

  // Edge -> adjacent face indices & vertex -> adjacent face/edge info
  const edgeFaces = new Map<string, { u: number; v: number; faces: number[] }>();
  const vertFaces: number[][] = Array.from({ length: n }, () => []);
  const vertEdges: Set<string>[] = Array.from({ length: n }, () => new Set<string>());

  for (let fi = 0; fi < faces.length; fi++) {
    const f = faces[fi];
    const m = f.length;
    for (let i = 0; i < m; i++) {
      const u = f[i];
      const v = f[(i + 1) % m];
      vertFaces[u].push(fi);
      const k = edgeKey(u, v);
      vertEdges[u].add(k);
      vertEdges[v].add(k);
      const rec = edgeFaces.get(k);
      if (rec) rec.faces.push(fi);
      else edgeFaces.set(k, { u, v, faces: [fi] });
    }
  }

  // 2. Updated original vertices
  const newVerts: number[][] = new Array<number[]>(n);
  for (let i = 0; i < n; i++) {
    const p = verts[i];
    const bndEdges: { u: number; v: number }[] = [];
    for (const ek of vertEdges[i]) {
      const rec = edgeFaces.get(ek)!;
      if (rec.faces.length === 1) bndEdges.push(rec);
    }
    if (bndEdges.length >= 2) {
      const out = new Array<number>(dim).fill(0);
      for (const rec of bndEdges) {
        const other = rec.u === i ? rec.v : rec.u;
        for (let k = 0; k < dim; k++) out[k] += 0.5 * (p[k] + verts[other][k]);
      }
      for (let k = 0; k < dim; k++) out[k] = (p[k] + out[k] / bndEdges.length) * 0.5;
      newVerts[i] = out;
    } else {
      const deg = vertEdges[i].size;
      if (deg === 0 || vertFaces[i].length === 0) {
        newVerts[i] = p.slice();
      } else {
        const F = new Array<number>(dim).fill(0);
        for (const fi of vertFaces[i]) {
          for (let k = 0; k < dim; k++) F[k] += facePoints[fi][k];
        }
        for (let k = 0; k < dim; k++) F[k] /= vertFaces[i].length;

        const R = new Array<number>(dim).fill(0);
        for (const ek of vertEdges[i]) {
          const rec = edgeFaces.get(ek)!;
          for (let k = 0; k < dim; k++) R[k] += 0.5 * (verts[rec.u][k] + verts[rec.v][k]);
        }
        for (let k = 0; k < dim; k++) R[k] /= deg;

        newVerts[i] = p.map((pk, k) => (F[k] + 2 * R[k] + (deg - 3) * pk) / deg);
      }
    }
  }

  // 3. Append face points
  const facePointStart = newVerts.length;
  for (const fp of facePoints) newVerts.push(fp);

  // 4. Append edge points
  const edgePointIdx = new Map<string, number>();
  for (const [key, rec] of edgeFaces) {
    const pu = verts[rec.u];
    const pv = verts[rec.v];
    const ep = new Array<number>(dim);
    if (rec.faces.length === 2) {
      const f0 = facePoints[rec.faces[0]];
      const f1 = facePoints[rec.faces[1]];
      for (let k = 0; k < dim; k++) ep[k] = 0.25 * (pu[k] + pv[k] + f0[k] + f1[k]);
    } else {
      for (let k = 0; k < dim; k++) ep[k] = 0.5 * (pu[k] + pv[k]);
    }
    edgePointIdx.set(key, newVerts.length);
    newVerts.push(ep);
  }

  // 5. Split every k-gon face into k quads
  const newFaces: number[][] = [];
  for (let fi = 0; fi < faces.length; fi++) {
    const f = faces[fi];
    const m = f.length;
    const fpIdx = facePointStart + fi;
    for (let i = 0; i < m; i++) {
      const prev = f[(i + m - 1) % m];
      const v = f[i];
      const next = f[(i + 1) % m];
      const ePrev = edgePointIdx.get(edgeKey(prev, v))!;
      const eNext = edgePointIdx.get(edgeKey(v, next))!;
      newFaces.push([v, eNext, fpIdx, ePrev]);
    }
  }
  return { vertices: newVerts, faces: newFaces };
}

/**
 * Refine a 2-D curve or 3-D surface mesh via iterative subdivision (`Chaikin`,
 * `Loop`, or `CatmullClark`), matching Mathematica `SubdivisionRegion[mesh, n, scheme]`.
 *
 * When `scheme` is `'Auto'` (default), selects `'Chaikin'` for 1-cell curves,
 * `'Loop'` for pure triangle meshes, and `'CatmullClark'` for quad/polygonal meshes.
 *
 * @param mesh - Input {@link SpatialMeshObject}, {@link SpatialPolyhedronObject}, or `{ vertices, cells/faces }`
 * @param level - Non-negative integer subdivision level (default `2`, max `6`)
 * @param scheme - Subdivision scheme (`'Auto'`, `'Chaikin'`, `'Loop'`, or `'CatmullClark'`)
 * @returns Resulting {@link SubdivisionRegionObject}
 */
export function subdivisionRegion(
  mesh:
    | SpatialMeshObject
    | SpatialPolyhedronObject
    | {
        readonly vertices: readonly (readonly number[])[];
        readonly cells?: SpatialMeshCells;
        readonly faces?: readonly (readonly number[])[];
      },
  level: number = 2,
  scheme: SubdivisionScheme = 'Auto'
): SubdivisionRegionObject {
  const nLevel = assertInt('subdivisionRegion', 'level', level, 0, 6);
  const { vertices, cells, dim } = normalizeMeshInput('subdivisionRegion', mesh);

  const hasFaces = (cells[2]?.length ?? 0) > 0;
  const hasEdges = (cells[1]?.length ?? 0) > 0;
  const allTriangles = hasFaces && (cells[2] ?? []).every((f) => f.length === 3);

  let chosen: 'Chaikin' | 'Loop' | 'CatmullClark';
  if (scheme === 'Auto') {
    if (hasFaces) chosen = allTriangles ? 'Loop' : 'CatmullClark';
    else chosen = 'Chaikin';
  } else if (scheme === 'Chaikin' || scheme === 'Loop' || scheme === 'CatmullClark') {
    chosen = scheme;
  } else {
    throw new RangeError(`subdivisionRegion: unsupported scheme '${String(scheme)}'`);
  }

  let curVerts = vertices.map((v) => v.slice());
  let outCells: SpatialMeshCells = {};

  if (chosen === 'Chaikin') {
    let edges = (cells[1] ?? []).map((e) => [e[0], e[1]]);
    if (!hasEdges && hasFaces) {
      // Convert 2-D polygon face boundary into edges
      const f0 = cells[2]![0];
      edges = f0.map((v, i) => [v, f0[(i + 1) % f0.length]]);
    }
    for (let s = 0; s < nLevel; s++) {
      const step = chaikinStep(curVerts, edges);
      curVerts = step.vertices;
      edges = step.edges;
    }
    outCells = { 1: edges };
  } else if (chosen === 'Loop') {
    let tris: number[][] = [];
    for (const f of cells[2] ?? []) {
      if (f.length === 3) tris.push([f[0], f[1], f[2]]);
      else {
        for (let i = 1; i < f.length - 1; i++) tris.push([f[0], f[i], f[i + 1]]);
      }
    }
    for (let s = 0; s < nLevel; s++) {
      const step = loopSubdivideStep(curVerts, tris);
      curVerts = step.vertices;
      tris = step.tris;
    }
    outCells = { 2: tris };
  } else {
    let faces = (cells[2] ?? []).map((f) => f.slice());
    for (let s = 0; s < nLevel; s++) {
      const step = catmullClarkStep(curVerts, faces);
      curVerts = step.vertices;
      faces = step.faces;
    }
    outCells = { 2: faces };
  }

  const base = buildMeshObject(curVerts, outCells, 'mesh', dim);
  return {
    ...base,
    level: nLevel,
    scheme: chosen,
  };
}
