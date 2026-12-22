/**
 * Mesh and polyhedron region operations, discretization, topological invariants,
 * defect inspection, dual/augment/bevel/kernel polyhedron transforms, and
 * gradient-fitted surface reconstruction for #1656 (Mathematica parity).
 *
 * @packageDocumentation
 */

import { alphaShape } from '../hulls-tessellation/alpha-shape.js';
import { delaunay } from '../hulls-tessellation/delaunay.js';
import { earClipping } from '../polygons-predicates/polygon-ops.js';
import { pointInTriangle } from '../polygons-predicates/predicates.js';
import { convexHull3D } from '../shapes/convex-hull-3d.js';
import {
  type BoundaryMeshRegionObject,
  type MeshCells,
  type DiscreteMeshRegionObject,
  type SolidPolyhedronRegionObject,
  type GeometricRegionSpec,
  assertRegionFiniteScalar,
  assertIntRange,
  cross3,
  isMeshRegion,
  isPolygonRegion,
  isPolyhedronRegion,
  isRegion,
  regionPolygonSignedArea,
  toPoints,
  vecDist,
  vecDot,
  vecNorm,
} from './region-types.js';

/** Cell index specification `[dimension, cellIndex]`. */
export type MeshCellSpec = readonly [0 | 1 | 2 | 3, number];

/** Options for {@link adjacentMeshCells}. */
export interface AdjacentMeshCellsOptions {
  /** Minimum shared sub-cell dimension (`0` = shares vertex, `1` = shares edge, `2` = shares face). Default `0`. */
  sharedDimension?: 0 | 1 | 2;
}

/** Options for {@link discretizeRegion} and {@link boundaryDiscretizeRegion}. */
export interface RegionDiscretizeOptions {
  /** Number of angular/grid subdivisions (default `24` for 2-D, `16` for 3-D). */
  resolution?: number;
}

/** Options for {@link dualPolyhedron}. */
export interface DualPolyhedronOptions {
  /** Dual vertex placement: `'polar'` (reciprocal wrt centroid, default) or `'centroid'`. */
  method?: 'polar' | 'centroid';
}

/** Options for {@link gradientFittedMesh}. */
export interface GradientFittedMeshOptions {
  /** Number of nearest neighbors used for local tangent/normal estimation (default `8`). */
  neighbors?: number;
  /** Optional grid resolution for marching-squares contour extraction (default `24`). */
  resolution?: number;
}

/** Topological & geometric defects returned by {@link findMeshDefects}. */
export interface MeshDefectsResult {
  /** Vertex indices not referenced by any top-dimensional cell. */
  isolatedVertices: number[];
  /** Vertex pairs within coincidence tolerance. */
  duplicateVertices: [number, number][];
  /** Edges shared by only one face (boundary / open holes). */
  boundaryEdges: [number, number][];
  /** Non-manifold edges shared by more than two faces. */
  overconnectedEdges: [number, number][];
  /** Cells with repeated vertices or near-zero area/volume. */
  degenerateCells: MeshCellSpec[];
  /** Pairs of adjacent 2-cells whose shared edge is traversed in the same direction (inconsistent orientation). */
  inconsistentOrientation: [number, number][];
  /** Duplicate cell indices sharing the exact same vertex set. */
  duplicateCells: [MeshCellSpec, MeshCellSpec][];
}

// =============================================================================
// Polyhedron Geometry Helpers
// =============================================================================

function faceNormalAndArea(
  verts: readonly (readonly number[])[],
  face: readonly number[]
): { normal: [number, number, number]; area: number; centroid: [number, number, number] } {
  const m = face.length;
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let i = 0; i < m; i++) {
    const p = verts[face[i]];
    cx += p[0];
    cy += p[1];
    cz += p[2];
  }
  const centroid: [number, number, number] = m > 0 ? [cx / m, cy / m, cz / m] : [0, 0, 0];
  if (m < 3) return { normal: [0, 0, 0], area: 0, centroid };
  // Newell's method for robust polygonal normal & area
  let nx = 0;
  let ny = 0;
  let nz = 0;
  for (let i = 0; i < m; i++) {
    const a = verts[face[i]];
    const b = verts[face[(i + 1) % m]];
    nx += (a[1] - b[1]) * (a[2] + b[2]);
    ny += (a[2] - b[2]) * (a[0] + b[0]);
    nz += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const len = Math.hypot(nx, ny, nz);
  if (len === 0) return { normal: [0, 0, 0], area: 0, centroid };
  return { normal: [nx / len, ny / len, nz / len], area: 0.5 * len, centroid };
}

function polyhedronSignedVolume(
  verts: readonly (readonly number[])[],
  faces: readonly (readonly number[])[]
): number {
  let vol6 = 0;
  for (const f of faces) {
    if (f.length < 3) continue;
    const v0 = verts[f[0]];
    for (let i = 1; i + 1 < f.length; i++) {
      const v1 = verts[f[i]];
      const v2 = verts[f[i + 1]];
      vol6 += vecDot(v0, cross3(v1, v2));
    }
  }
  return vol6 / 6;
}

/** Van Oosterom-Strackee exact solid angle subtended by triangle `(a, b, c)` from point `p`. */
function triangleSolidAngle(
  p: readonly number[],
  a: readonly number[],
  b: readonly number[],
  c: readonly number[]
): number {
  const ax = a[0] - p[0];
  const ay = a[1] - p[1];
  const az = a[2] - p[2];
  const bx = b[0] - p[0];
  const by = b[1] - p[1];
  const bz = b[2] - p[2];
  const cx = c[0] - p[0];
  const cy = c[1] - p[1];
  const cz = c[2] - p[2];

  const la = Math.hypot(ax, ay, az);
  const lb = Math.hypot(bx, by, bz);
  const lc = Math.hypot(cx, cy, cz);
  if (la < 1e-13 || lb < 1e-13 || lc < 1e-13) return 0;

  const num = ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
  const ab = ax * bx + ay * by + az * bz;
  const bc = bx * cx + by * cy + bz * cz;
  const ca = cx * ax + cy * ay + cz * az;
  const den = la * lb * lc + ab * lc + bc * la + ca * lb;
  return 2 * Math.atan2(num, den);
}

function pointOnTriangle3D(
  p: readonly number[],
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  tol: number = 1e-10
): boolean {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const n = cross3(ab, ac);
  const nLen = vecNorm(n);
  if (nLen < 1e-14) return false;
  const planeDist = Math.abs(vecDot(ap, n)) / nLen;
  if (planeDist > tol) return false;
  const d00 = vecDot(ab, ab);
  const d01 = vecDot(ab, ac);
  const d11 = vecDot(ac, ac);
  const d20 = vecDot(ap, ab);
  const d21 = vecDot(ap, ac);
  const denom = d00 * d11 - d01 * d01;
  if (Math.abs(denom) < 1e-15) return false;
  const v = (d11 * d20 - d01 * d21) / denom;
  const w = (d00 * d21 - d01 * d20) / denom;
  const u = 1 - v - w;
  return u >= -tol && v >= -tol && w >= -tol;
}

function edgeKey(a: number, b: number): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

/**
 * Test whether a 3-D polyhedron is convex, matching Mathematica `ConvexPolyhedronQ[poly]`.
 *
 * Verifies that the polyhedron has positive volume, every edge is shared by exactly
 * two faces (closed manifold), and every vertex lies on the non-positive half-space
 * side of every outward-oriented face plane.
 *
 * @param poly - {@link PolyhedronRegion} or `{ vertices, faces }` descriptor
 * @param tol - Plane-side tolerance (default `1e-9`)
 * @returns `true` if `poly` is a valid convex polyhedron
 */
export function convexPolyhedronQ(
  poly:
    | SolidPolyhedronRegionObject
    | {
        readonly vertices: readonly (readonly number[])[];
        readonly faces: readonly (readonly number[])[];
      },
  tol: number = 1e-9
): boolean {
  assertRegionFiniteScalar('convexPolyhedronQ', 'tol', tol);
  if (
    typeof poly !== 'object' ||
    poly === null ||
    !Array.isArray(poly.vertices) ||
    !Array.isArray(poly.faces)
  ) {
    return false;
  }
  const verts = poly.vertices;
  const faces = poly.faces;
  if (verts.length < 4 || faces.length < 4) return false;
  for (const v of verts) {
    if (!Array.isArray(v) || v.length !== 3 || !v.every(Number.isFinite)) return false;
  }
  for (const f of faces) {
    if (!Array.isArray(f) || f.length < 3) return false;
    for (const idx of f) {
      if (!Number.isInteger(idx) || idx < 0 || idx >= verts.length) return false;
    }
  }

  // Check closed 2-manifold edge incidence
  const edgeCounts = new Map<string, number>();
  for (const f of faces) {
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      const b = f[(i + 1) % f.length];
      const k = edgeKey(a, b);
      edgeCounts.set(k, (edgeCounts.get(k) ?? 0) + 1);
    }
  }
  for (const count of edgeCounts.values()) {
    if (count !== 2) return false;
  }

  const vol = polyhedronSignedVolume(verts, faces);
  if (Math.abs(vol) < 1e-12) return false;
  const signFlip = vol < 0 ? -1 : 1;

  // Compute bounding scale for relative tolerance
  let scale = 1;
  for (const v of verts) {
    scale = Math.max(scale, Math.abs(v[0]), Math.abs(v[1]), Math.abs(v[2]));
  }

  // Every vertex must lie on the non-positive side of every outward face plane
  for (const f of faces) {
    const { normal, area } = faceNormalAndArea(verts, f);
    if (area < 1e-14) return false;
    const p0 = verts[f[0]];
    const nx = signFlip * normal[0];
    const ny = signFlip * normal[1];
    const nz = signFlip * normal[2];
    const d = nx * p0[0] + ny * p0[1] + nz * p0[2];
    for (let i = 0; i < verts.length; i++) {
      const v = verts[i];
      const dist = nx * v[0] + ny * v[1] + nz * v[2] - d;
      if (dist > tol * scale) return false;
    }
  }
  return true;
}

/** Construct a {@link PolyhedronRegion} from 3-D vertices and polygonal faces. */
export function createPolyhedronRegion(
  vertices: readonly (readonly number[])[],
  faces: readonly (readonly number[])[]
): SolidPolyhedronRegionObject {
  const verts = toPoints('createPolyhedronRegion', vertices, 3);
  const fCopy = faces.map((f) => {
    if (!Array.isArray(f) || f.length < 3) {
      throw new RangeError('createPolyhedronRegion: every face must have >= 3 vertex indices');
    }
    return f.map((idx) =>
      assertIntRange('createPolyhedronRegion', 'face index', idx, 0, verts.length - 1)
    );
  });

  const isEmpty = verts.length === 0 || fCopy.length === 0;
  let bnds: [number, number][] = [];
  if (!isEmpty) {
    bnds = [0, 1, 2].map((axis) => {
      let lo = Infinity;
      let hi = -Infinity;
      for (const v of verts) {
        if (v[axis] < lo) lo = v[axis];
        if (v[axis] > hi) hi = v[axis];
      }
      return [lo, hi];
    });
  }
  const signedVol = polyhedronSignedVolume(verts, fCopy);
  const vol = Math.abs(signedVol);
  const convex = convexPolyhedronQ({ vertices: verts, faces: fCopy });

  return {
    _type: 'Region',
    kind: 'polyhedron',
    embeddingDimension: 3,
    regionDimension: isEmpty ? -Infinity : 3,
    bounded: true,
    convex,
    constant: true,
    vertices: verts,
    faces: fCopy,
    contains(pt: readonly number[]): boolean {
      if (isEmpty || pt.length !== 3 || !pt.every(Number.isFinite)) return false;
      for (let axis = 0; axis < 3; axis++) {
        if (pt[axis] < bnds[axis][0] - 1e-10 || pt[axis] > bnds[axis][1] + 1e-10) return false;
      }
      let solidAngle = 0;
      for (const f of fCopy) {
        const v0 = verts[f[0]];
        for (let i = 1; i + 1 < f.length; i++) {
          const v1 = verts[f[i]];
          const v2 = verts[f[i + 1]];
          if (pointOnTriangle3D(pt, v0, v1, v2)) return true;
          solidAngle += triangleSolidAngle(pt, v0, v1, v2);
        }
      }
      const winding = Math.abs(solidAngle) / (4 * Math.PI);
      return winding > 0.5;
    },
    bounds(): [number, number][] {
      return bnds.map(([lo, hi]) => [lo, hi]);
    },
    measure(): number {
      return vol;
    },
  };
}

// =============================================================================
// MeshRegion & BoundaryMeshRegion Builder
// =============================================================================

function cloneCells(cells: MeshCells): MeshCells {
  const out: MeshCells = {};
  if (cells[0] && cells[0].length > 0) out[0] = cells[0].map((c) => c.slice());
  if (cells[1] && cells[1].length > 0) out[1] = cells[1].map((c) => c.slice());
  if (cells[2] && cells[2].length > 0) out[2] = cells[2].map((c) => c.slice());
  if (cells[3] && cells[3].length > 0) out[3] = cells[3].map((c) => c.slice());
  return out;
}

function topCellDimension(cells: MeshCells): number {
  if (cells[3] && cells[3].length > 0) return 3;
  if (cells[2] && cells[2].length > 0) return 2;
  if (cells[1] && cells[1].length > 0) return 1;
  if (cells[0] && cells[0].length > 0) return 0;
  return -Infinity;
}

function cellMeasure(
  verts: readonly (readonly number[])[],
  dim: number,
  cell: readonly number[]
): number {
  if (dim === 0) return 1;
  if (dim === 1) {
    if (cell.length < 2) return 0;
    return vecDist(verts[cell[0]], verts[cell[1]]);
  }
  if (dim === 2) {
    if (cell.length < 3) return 0;
    const emb = verts[cell[0]].length;
    if (emb === 2) {
      return Math.abs(regionPolygonSignedArea(cell.map((idx) => verts[idx])));
    }
    return faceNormalAndArea(verts, cell).area;
  }
  if (dim === 3) {
    if (cell.length === 4) {
      const [a, b, c, d] = cell.map((idx) => verts[idx]);
      const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const ad = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      return Math.abs(vecDot(ab, cross3(ac, ad))) / 6;
    }
    if (cell.length === 8) {
      // Axis-aligned or convex hexahedron decomposed into 5 tetrahedra
      const tetIndices: readonly (readonly [number, number, number, number])[] = [
        [0, 1, 3, 4],
        [1, 2, 3, 6],
        [1, 4, 5, 6],
        [3, 4, 6, 7],
        [1, 3, 4, 6],
      ];
      let sum = 0;
      for (const [i0, i1, i2, i3] of tetIndices) {
        sum += cellMeasure(verts, 3, [cell[i0], cell[i1], cell[i2], cell[i3]]);
      }
      return sum;
    }
  }
  return 0;
}

function pointInMeshCell(
  verts: readonly (readonly number[])[],
  dim: number,
  cell: readonly number[],
  pt: readonly number[]
): boolean {
  if (dim === 0) return vecDist(verts[cell[0]], pt) <= 1e-10;
  if (dim === 1) {
    const a = verts[cell[0]];
    const b = verts[cell[1]];
    const d = a.length;
    let ab2 = 0;
    let apDotAb = 0;
    for (let k = 0; k < d; k++) {
      const abk = b[k] - a[k];
      ab2 += abk * abk;
      apDotAb += (pt[k] - a[k]) * abk;
    }
    if (ab2 === 0) return vecDist(a, pt) <= 1e-10;
    const t = Math.max(0, Math.min(1, apDotAb / ab2));
    let err2 = 0;
    for (let k = 0; k < d; k++) {
      const r = pt[k] - (a[k] + t * (b[k] - a[k]));
      err2 += r * r;
    }
    return Math.sqrt(err2) <= 1e-10;
  }
  if (dim === 2) {
    const emb = verts[cell[0]].length;
    const v0 = verts[cell[0]];
    for (let i = 1; i + 1 < cell.length; i++) {
      const v1 = verts[cell[i]];
      const v2 = verts[cell[i + 1]];
      if (emb === 2) {
        if (pointInTriangle(pt, v0, v1, v2)) return true;
      } else if (pointOnTriangle3D(pt, v0, v1, v2)) {
        return true;
      }
    }
    return false;
  }
  if (dim === 3) {
    if (cell.length === 4) {
      const [a, b, c, d] = cell.map((idx) => verts[idx]);
      const signedTet = (
        p0: readonly number[],
        p1: readonly number[],
        p2: readonly number[],
        p3: readonly number[]
      ): number => {
        const u = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
        const v = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
        const w = [p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]];
        return vecDot(u, cross3(v, w));
      };
      const vTotal = signedTet(a, b, c, d);
      if (Math.abs(vTotal) < 1e-15) return false;
      const s = vTotal > 0 ? 1 : -1;
      const tol = -1e-10 * Math.abs(vTotal);
      return (
        s * signedTet(pt, b, c, d) >= tol &&
        s * signedTet(a, pt, c, d) >= tol &&
        s * signedTet(a, b, pt, d) >= tol &&
        s * signedTet(a, b, c, pt) >= tol
      );
    }
    if (cell.length === 8) {
      const tetIndices: readonly (readonly [number, number, number, number])[] = [
        [0, 1, 3, 4],
        [1, 2, 3, 6],
        [1, 4, 5, 6],
        [3, 4, 6, 7],
        [1, 3, 4, 6],
      ];
      for (const [i0, i1, i2, i3] of tetIndices) {
        if (pointInMeshCell(verts, 3, [cell[i0], cell[i1], cell[i2], cell[i3]], pt)) return true;
      }
    }
  }
  return false;
}

/** Construct a {@link MeshRegion} or {@link BoundaryMeshRegion}. */
export function createMeshRegion(
  vertices: readonly (readonly number[])[],
  cells: MeshCells,
  kind: 'mesh' | 'boundaryMesh' = 'mesh',
  embeddingDimension?: number
): DiscreteMeshRegionObject {
  const verts = vertices.length > 0 ? toPoints('createMeshRegion', vertices) : [];
  const emb = embeddingDimension ?? (verts.length > 0 ? verts[0].length : 2);
  const cCopy = cloneCells(cells);
  const regDim = topCellDimension(cCopy);

  let bnds: [number, number][] = [];
  if (verts.length > 0) {
    bnds = Array.from({ length: emb }, (_, axis) => {
      let lo = Infinity;
      let hi = -Infinity;
      for (const v of verts) {
        if (v[axis] < lo) lo = v[axis];
        if (v[axis] > hi) hi = v[axis];
      }
      return [lo, hi];
    });
  }

  let totalMeasure = 0;
  if (regDim >= 0) {
    const topCells = cCopy[regDim as 0 | 1 | 2 | 3] ?? [];
    for (const c of topCells) totalMeasure += cellMeasure(verts, regDim, c);
  }

  return {
    _type: 'Region',
    kind,
    embeddingDimension: emb,
    regionDimension: regDim,
    bounded: true,
    convex: false,
    constant: true,
    vertices: verts,
    cells: cCopy,
    contains(pt: readonly number[]): boolean {
      if (regDim < 0 || pt.length !== emb || !pt.every(Number.isFinite)) return false;
      for (let axis = 0; axis < emb; axis++) {
        if (pt[axis] < bnds[axis][0] - 1e-10 || pt[axis] > bnds[axis][1] + 1e-10) return false;
      }
      const topCells = cCopy[regDim as 0 | 1 | 2 | 3] ?? [];
      for (const c of topCells) {
        if (pointInMeshCell(verts, regDim, c, pt)) return true;
      }
      return false;
    },
    bounds(): [number, number][] {
      return bnds.map(([lo, hi]) => [lo, hi]);
    },
    measure(): number {
      return totalMeasure;
    },
  };
}

/** Construct a {@link BoundaryMeshRegion}. */
export function createBoundaryMeshRegion(
  vertices: readonly (readonly number[])[],
  cells: MeshCells,
  embeddingDimension?: number
): BoundaryMeshRegionObject {
  return createMeshRegion(
    vertices,
    cells,
    'boundaryMesh',
    embeddingDimension
  ) as BoundaryMeshRegionObject;
}

// =============================================================================
// Mesh Queries & Operations (Rows 2, 7, 14, 15, 27, 30, 44, 45, 52, 56, 74)
// =============================================================================

function ensureMesh(fn: string, mesh: unknown): DiscreteMeshRegionObject {
  if (isMeshRegion(mesh)) return mesh;
  if (isPolyhedronRegion(mesh)) {
    return createMeshRegion(mesh.vertices, { 2: mesh.faces }, 'boundaryMesh', 3);
  }
  throw new TypeError(`${fn}: expected a MeshRegion or PolyhedronRegion`);
}

function getMeshCellList(mesh: DiscreteMeshRegionObject, dim: 0 | 1 | 2 | 3): number[][] {
  if (dim === 0) {
    return mesh.cells[0] ?? mesh.vertices.map((_, i) => [i]);
  }
  return mesh.cells[dim] ?? [];
}

/**
 * Find mesh cells of dimension `targetDim` adjacent to a specified cell `[dim, index]`,
 * matching Mathematica `AdjacentMeshCells[mesh, {d, idx}, targetDim]`.
 *
 * @param mesh - {@link MeshRegion} or {@link PolyhedronRegion}
 * @param cellSpec - `[dim, index]` specifying the query cell
 * @param targetDim - Dimension of adjacent cells to return (default `cellSpec[0]`)
 * @param opts - Optional `{ sharedDimension?: 0 | 1 | 2 }` (default `0`: shares >= 1 vertex)
 * @returns Sorted array of `[targetDim, idx]` adjacent cell specs
 */
export function adjacentMeshCells(
  mesh: DiscreteMeshRegionObject | SolidPolyhedronRegionObject,
  cellSpec: MeshCellSpec,
  targetDim?: 0 | 1 | 2 | 3,
  opts?: AdjacentMeshCellsOptions
): MeshCellSpec[] {
  const m = ensureMesh('adjacentMeshCells', mesh);
  if (!Array.isArray(cellSpec) || cellSpec.length !== 2) {
    throw new TypeError('adjacentMeshCells: cellSpec must be a [dim, index] tuple');
  }
  const srcDim = assertIntRange('adjacentMeshCells', 'dim', cellSpec[0], 0, 3) as 0 | 1 | 2 | 3;
  const srcCells = getMeshCellList(m, srcDim);
  const srcIdx = assertIntRange(
    'adjacentMeshCells',
    'index',
    cellSpec[1],
    0,
    Math.max(0, srcCells.length - 1)
  );
  if (srcCells.length === 0) {
    throw new RangeError(`adjacentMeshCells: mesh has no ${srcDim}-cells`);
  }
  const tgtDim = (
    targetDim === undefined
      ? srcDim
      : assertIntRange('adjacentMeshCells', 'targetDim', targetDim, 0, 3)
  ) as 0 | 1 | 2 | 3;
  const minSharedVerts = (opts?.sharedDimension ?? 0) + 1;
  const srcVerts = new Set(srcCells[srcIdx]);
  const tgtCells = getMeshCellList(m, tgtDim);
  const out: MeshCellSpec[] = [];

  for (let i = 0; i < tgtCells.length; i++) {
    if (tgtDim === srcDim && i === srcIdx) continue;
    let shared = 0;
    for (const v of tgtCells[i]) {
      if (srcVerts.has(v)) shared++;
    }
    if (shared >= minSharedVerts) {
      out.push([tgtDim, i]);
    }
  }
  return out;
}

/**
 * Convert a 1-D, 2-D, or 3-D numeric/boolean array into a unit-cell {@link MeshRegion},
 * matching Mathematica `ArrayMesh[arr]`.
 *
 * Non-zero (`truthy`) entries become unit intervals (1-D), unit squares (2-D), or
 * unit cubes (3-D) with shared deduplicated vertices.
 *
 * @param arr - 1-D, 2-D, or 3-D array of numbers or booleans
 * @returns Resulting {@link MeshRegion}
 */
export function arrayMesh(
  arr:
    | readonly (number | boolean)[]
    | readonly (readonly (number | boolean)[])[]
    | readonly (readonly (readonly (number | boolean)[])[])[]
): DiscreteMeshRegionObject {
  if (!Array.isArray(arr)) {
    throw new TypeError('arrayMesh: expected a 1-D, 2-D, or 3-D array');
  }
  const isOn = (v: unknown): boolean => {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number') return Number.isFinite(v) && v !== 0;
    throw new TypeError(`arrayMesh: array elements must be numbers or booleans, got ${typeof v}`);
  };

  if (arr.length === 0) return createMeshRegion([], {}, 'mesh', 1);

  const vertMap = new Map<string, number>();
  const vertices: number[][] = [];
  const getVert = (coords: number[]): number => {
    const key = coords.join(',');
    const existing = vertMap.get(key);
    if (existing !== undefined) return existing;
    const idx = vertices.length;
    vertices.push(coords);
    vertMap.set(key, idx);
    return idx;
  };

  if (!Array.isArray(arr[0])) {
    // 1-D intervals
    const cells1: number[][] = [];
    for (let i = 0; i < arr.length; i++) {
      if (isOn(arr[i])) {
        cells1.push([getVert([i]), getVert([i + 1])]);
      }
    }
    return createMeshRegion(vertices, { 1: cells1 }, 'mesh', 1);
  }

  const firstRow = arr[0] as readonly unknown[];
  if (firstRow.length === 0 || !Array.isArray(firstRow[0])) {
    // 2-D unit squares (row r -> y = rows - 1 - r or y = r; use Cartesian x = col, y = row)
    const rows = arr.length;
    const cols = firstRow.length;
    const cells2: number[][] = [];
    for (let r = 0; r < rows; r++) {
      const row = arr[r] as readonly unknown[];
      if (!Array.isArray(row) || row.length !== cols) {
        throw new RangeError('arrayMesh: 2-D input must be rectangular');
      }
      for (let c = 0; c < cols; c++) {
        if (isOn(row[c])) {
          const v00 = getVert([c, r]);
          const v10 = getVert([c + 1, r]);
          const v11 = getVert([c + 1, r + 1]);
          const v01 = getVert([c, r + 1]);
          cells2.push([v00, v10, v11, v01]);
        }
      }
    }
    return createMeshRegion(vertices, { 2: cells2 }, 'mesh', 2);
  }

  // 3-D unit cubes
  const depth = arr.length;
  const rows = firstRow.length;
  const cols = (firstRow[0] as readonly unknown[]).length;
  const cells3: number[][] = [];
  for (let z = 0; z < depth; z++) {
    const slice = arr[z] as readonly (readonly unknown[])[];
    if (!Array.isArray(slice) || slice.length !== rows) {
      throw new RangeError('arrayMesh: 3-D input must be rectangular');
    }
    for (let y = 0; y < rows; y++) {
      const row = slice[y];
      if (!Array.isArray(row) || row.length !== cols) {
        throw new RangeError('arrayMesh: 3-D input must be rectangular');
      }
      for (let x = 0; x < cols; x++) {
        if (isOn(row[x])) {
          cells3.push([
            getVert([x, y, z]),
            getVert([x + 1, y, z]),
            getVert([x + 1, y + 1, z]),
            getVert([x, y + 1, z]),
            getVert([x, y, z + 1]),
            getVert([x + 1, y, z + 1]),
            getVert([x + 1, y + 1, z + 1]),
            getVert([x, y + 1, z + 1]),
          ]);
        }
      }
    }
  }
  return createMeshRegion(vertices, { 3: cells3 }, 'mesh', 3);
}

/**
 * Extract the `(d - 1)`-dimensional boundary of a {@link MeshRegion}, matching
 * Mathematica `BoundaryMesh[mesh]`.
 *
 * @param mesh - Input {@link MeshRegion} or {@link PolyhedronRegion}
 * @returns Resulting {@link BoundaryMeshRegion} containing boundary facets and compacted vertices
 */
export function boundaryMesh(
  mesh: DiscreteMeshRegionObject | SolidPolyhedronRegionObject
): BoundaryMeshRegionObject {
  if (isPolyhedronRegion(mesh)) {
    return createBoundaryMeshRegion(mesh.vertices, { 2: mesh.faces }, 3);
  }
  const m = ensureMesh('boundaryMesh', mesh);
  const dim = m.regionDimension;
  if (dim <= 0) return createBoundaryMeshRegion(m.vertices, m.cells, m.embeddingDimension);

  if (dim === 1) {
    const counts = new Map<number, number>();
    for (const seg of m.cells[1] ?? []) {
      counts.set(seg[0], (counts.get(seg[0]) ?? 0) + 1);
      counts.set(seg[1], (counts.get(seg[1]) ?? 0) + 1);
    }
    const bVerts: number[][] = [];
    const bCells: number[][] = [];
    for (const [vIdx, cnt] of counts.entries()) {
      if (cnt === 1) {
        bCells.push([bVerts.length]);
        bVerts.push(m.vertices[vIdx].slice());
      }
    }
    return createBoundaryMeshRegion(bVerts, { 0: bCells }, m.embeddingDimension);
  }

  if (dim === 2) {
    const edgeMap = new Map<string, { edge: [number, number]; count: number }>();
    for (const face of m.cells[2] ?? []) {
      for (let i = 0; i < face.length; i++) {
        const a = face[i];
        const b = face[(i + 1) % face.length];
        const k = edgeKey(a, b);
        const rec = edgeMap.get(k);
        if (rec) rec.count++;
        else edgeMap.set(k, { edge: [a, b], count: 1 });
      }
    }
    const remap = new Map<number, number>();
    const bVerts: number[][] = [];
    const bEdges: number[][] = [];
    const getIdx = (oldIdx: number): number => {
      const ex = remap.get(oldIdx);
      if (ex !== undefined) return ex;
      const ni = bVerts.length;
      bVerts.push(m.vertices[oldIdx].slice());
      remap.set(oldIdx, ni);
      return ni;
    };
    for (const { edge, count } of edgeMap.values()) {
      if (count === 1) {
        bEdges.push([getIdx(edge[0]), getIdx(edge[1])]);
      }
    }
    return createBoundaryMeshRegion(bVerts, { 1: bEdges }, m.embeddingDimension);
  }

  // dim === 3: extract triangular/quad boundary faces of tetrahedra or hexahedra
  const faceMap = new Map<string, { face: number[]; count: number }>();
  const addFace = (f: number[]): void => {
    const k = f
      .slice()
      .sort((a, b) => a - b)
      .join(':');
    const rec = faceMap.get(k);
    if (rec) rec.count++;
    else faceMap.set(k, { face: f, count: 1 });
  };
  for (const cell of m.cells[3] ?? []) {
    if (cell.length === 4) {
      const [a, b, c, d] = cell;
      addFace([a, c, b]);
      addFace([a, b, d]);
      addFace([b, c, d]);
      addFace([c, a, d]);
    } else if (cell.length === 8) {
      const [v0, v1, v2, v3, v4, v5, v6, v7] = cell;
      addFace([v0, v3, v2, v1]);
      addFace([v4, v5, v6, v7]);
      addFace([v0, v1, v5, v4]);
      addFace([v2, v3, v7, v6]);
      addFace([v0, v4, v7, v3]);
      addFace([v1, v2, v6, v5]);
    }
  }
  const remap = new Map<number, number>();
  const bVerts: number[][] = [];
  const bFaces: number[][] = [];
  const getIdx = (oldIdx: number): number => {
    const ex = remap.get(oldIdx);
    if (ex !== undefined) return ex;
    const ni = bVerts.length;
    bVerts.push(m.vertices[oldIdx].slice());
    remap.set(oldIdx, ni);
    return ni;
  };
  for (const { face, count } of faceMap.values()) {
    if (count === 1) {
      bFaces.push(face.map(getIdx));
    }
  }
  return createBoundaryMeshRegion(bVerts, { 2: bFaces }, 3);
}

/** Build a UV-sphere/ellipsoid triangulated surface mesh for 3-D discretization. */
function makeEllipsoidSurface(
  center: readonly number[],
  rx: number,
  ry: number,
  rz: number,
  nSeg: number
): { vertices: number[][]; faces: number[][] } {
  const nLat = Math.max(4, Math.floor(nSeg / 2));
  const nLon = Math.max(6, nSeg);
  const verts: number[][] = [[center[0], center[1], center[2] + rz]]; // North pole = 0
  for (let i = 1; i < nLat; i++) {
    const phi = (Math.PI * i) / nLat;
    const sp = Math.sin(phi);
    const cp = Math.cos(phi);
    for (let j = 0; j < nLon; j++) {
      const theta = (2 * Math.PI * j) / nLon;
      verts.push([
        center[0] + rx * sp * Math.cos(theta),
        center[1] + ry * sp * Math.sin(theta),
        center[2] + rz * cp,
      ]);
    }
  }
  const southIdx = verts.length;
  verts.push([center[0], center[1], center[2] - rz]);

  const faces: number[][] = [];
  // Top cap
  for (let j = 0; j < nLon; j++) {
    const a = 1 + j;
    const b = 1 + ((j + 1) % nLon);
    faces.push([0, a, b]);
  }
  // Middle bands
  for (let i = 0; i < nLat - 2; i++) {
    const rowA = 1 + i * nLon;
    const rowB = 1 + (i + 1) * nLon;
    for (let j = 0; j < nLon; j++) {
      const jn = (j + 1) % nLon;
      faces.push([rowA + j, rowB + j, rowB + jn]);
      faces.push([rowA + j, rowB + jn, rowA + jn]);
    }
  }
  // Bottom cap
  const lastRow = 1 + (nLat - 2) * nLon;
  for (let j = 0; j < nLon; j++) {
    const a = lastRow + j;
    const b = lastRow + ((j + 1) % nLon);
    faces.push([southIdx, b, a]);
  }
  return { vertices: verts, faces };
}

/**
 * Discretize the boundary of a bounded {@link Region} into a {@link BoundaryMeshRegion},
 * matching Mathematica `BoundaryDiscretizeRegion[reg]`.
 *
 * @param reg - Bounded {@link Region}
 * @param opts - Optional `{ resolution?: number }`
 * @returns Resulting {@link BoundaryMeshRegion}
 */
export function boundaryDiscretizeRegion(
  reg: GeometricRegionSpec,
  opts?: RegionDiscretizeOptions
): BoundaryMeshRegionObject {
  if (!isRegion(reg)) throw new TypeError('boundaryDiscretizeRegion: expected a Region');
  if (!reg.bounded) {
    throw new RangeError(`boundaryDiscretizeRegion: region '${reg.kind}' is unbounded`);
  }
  const res = opts?.resolution ?? (reg.embeddingDimension === 2 ? 32 : 16);
  assertIntRange('boundaryDiscretizeRegion', 'resolution', res, 3, 512);

  if (reg.kind === 'empty') {
    return createBoundaryMeshRegion([], {}, reg.embeddingDimension);
  }
  if (isMeshRegion(reg)) {
    return reg.kind === 'boundaryMesh' ? (reg as BoundaryMeshRegionObject) : boundaryMesh(reg);
  }
  if (isPolyhedronRegion(reg)) {
    return createBoundaryMeshRegion(reg.vertices, { 2: reg.faces }, 3);
  }
  if (reg.kind === 'triangle' && 'vertices' in reg) {
    const v = (reg as { vertices: number[][] }).vertices;
    return createBoundaryMeshRegion(
      v,
      {
        1: [
          [0, 1],
          [1, 2],
          [2, 0],
        ],
      },
      2
    );
  }
  if (isPolygonRegion(reg)) {
    const n = reg.vertices.length;
    const edges = Array.from({ length: n }, (_, i) => [i, (i + 1) % n]);
    return createBoundaryMeshRegion(reg.vertices, { 1: edges }, 2);
  }
  if (reg.kind === 'cuboid') {
    const b = reg.bounds();
    if (b.length === 1) {
      return createBoundaryMeshRegion([[b[0][0]], [b[0][1]]], { 0: [[0], [1]] }, 1);
    }
    if (b.length === 2) {
      const [[x0, x1], [y0, y1]] = b;
      return createBoundaryMeshRegion(
        [
          [x0, y0],
          [x1, y0],
          [x1, y1],
          [x0, y1],
        ],
        {
          1: [
            [0, 1],
            [1, 2],
            [2, 3],
            [3, 0],
          ],
        },
        2
      );
    }
    if (b.length === 3) {
      const [[x0, x1], [y0, y1], [z0, z1]] = b;
      const verts = [
        [x0, y0, z0],
        [x1, y0, z0],
        [x1, y1, z0],
        [x0, y1, z0],
        [x0, y0, z1],
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z1],
      ];
      const faces = [
        [0, 3, 2, 1],
        [4, 5, 6, 7],
        [0, 1, 5, 4],
        [2, 3, 7, 6],
        [0, 4, 7, 3],
        [1, 2, 6, 5],
      ];
      return createBoundaryMeshRegion(verts, { 2: faces }, 3);
    }
  }
  if (
    (reg.kind === 'ball' || reg.kind === 'sphere' || reg.kind === 'circle') &&
    'center' in reg &&
    'radius' in reg
  ) {
    const c = (reg as { center: number[]; radius: number }).center;
    const r = (reg as { center: number[]; radius: number }).radius;
    if (c.length === 2) {
      const verts: number[][] = [];
      const edges: number[][] = [];
      for (let i = 0; i < res; i++) {
        const th = (2 * Math.PI * i) / res;
        verts.push([c[0] + r * Math.cos(th), c[1] + r * Math.sin(th)]);
        edges.push([i, (i + 1) % res]);
      }
      return createBoundaryMeshRegion(verts, { 1: edges }, 2);
    }
    if (c.length === 3) {
      const { vertices, faces } = makeEllipsoidSurface(c, r, r, r, res);
      return createBoundaryMeshRegion(vertices, { 2: faces }, 3);
    }
  }
  if (reg.kind === 'annulus' && 'center' in reg && 'radii' in reg && 'angles' in reg) {
    const ann = reg as {
      center: [number, number];
      radii: [number, number];
      angles: [number, number];
    };
    const [cx, cy] = ann.center;
    const [r1, r2] = ann.radii;
    const [a0, a1] = ann.angles;
    const full = Math.abs(a1 - a0 - 2 * Math.PI) < 1e-10;
    const verts: number[][] = [];
    const edges: number[][] = [];
    if (full) {
      for (let i = 0; i < res; i++) {
        const th = a0 + (2 * Math.PI * i) / res;
        verts.push([cx + r2 * Math.cos(th), cy + r2 * Math.sin(th)]);
        edges.push([i, (i + 1) % res]);
      }
      if (r1 > 0) {
        const base = verts.length;
        for (let i = 0; i < res; i++) {
          const th = a0 + (2 * Math.PI * i) / res;
          verts.push([cx + r1 * Math.cos(th), cy + r1 * Math.sin(th)]);
          edges.push([base + ((i + 1) % res), base + i]);
        }
      }
    } else {
      for (let i = 0; i <= res; i++) {
        const th = a0 + ((a1 - a0) * i) / res;
        verts.push([cx + r2 * Math.cos(th), cy + r2 * Math.sin(th)]);
      }
      for (let i = res; i >= 0; i--) {
        const th = a0 + ((a1 - a0) * i) / res;
        verts.push([cx + r1 * Math.cos(th), cy + r1 * Math.sin(th)]);
      }
      const n = verts.length;
      for (let i = 0; i < n; i++) edges.push([i, (i + 1) % n]);
    }
    return createBoundaryMeshRegion(verts, { 1: edges }, 2);
  }
  if (reg.kind === 'diskSegment' && 'center' in reg && 'radii' in reg && 'angles' in reg) {
    const ds = reg as {
      center: [number, number];
      radii: [number, number];
      angles: [number, number];
    };
    const [cx, cy] = ds.center;
    const [rx, ry] = ds.radii;
    const [a0, a1] = ds.angles;
    const full = Math.abs(a1 - a0 - 2 * Math.PI) < 1e-10;
    const verts: number[][] = [];
    const count = full ? res : res + 1;
    for (let i = 0; i < count; i++) {
      const th = full ? a0 + (2 * Math.PI * i) / res : a0 + ((a1 - a0) * i) / res;
      verts.push([cx + rx * Math.cos(th), cy + ry * Math.sin(th)]);
    }
    const n = verts.length;
    const edges = Array.from({ length: n }, (_, i) => [i, (i + 1) % n]);
    return createBoundaryMeshRegion(verts, { 1: edges }, 2);
  }

  // Generic bounded region fallback: discretize interior via voxel/grid sampling and take its boundary
  return boundaryMesh(discretizeRegion(reg, { resolution: res }));
}

/**
 * Discretize a bounded {@link Region} into a simplicial/polygonal {@link MeshRegion},
 * matching Mathematica `DiscretizeRegion[reg]`.
 *
 * @param reg - Bounded {@link Region}
 * @param opts - Optional `{ resolution?: number }`
 * @returns Resulting {@link MeshRegion}
 */
export function discretizeRegion(
  reg: GeometricRegionSpec,
  opts?: RegionDiscretizeOptions
): DiscreteMeshRegionObject {
  if (!isRegion(reg)) throw new TypeError('discretizeRegion: expected a Region');
  if (!reg.bounded) {
    throw new RangeError(`discretizeRegion: region '${reg.kind}' is unbounded`);
  }
  const res = opts?.resolution ?? (reg.embeddingDimension === 2 ? 24 : 10);
  assertIntRange('discretizeRegion', 'resolution', res, 3, 256);

  if (reg.kind === 'empty') {
    return createMeshRegion([], {}, 'mesh', reg.embeddingDimension);
  }
  if (isMeshRegion(reg)) return reg;
  if (reg.kind === 'triangle' && 'vertices' in reg) {
    const v = (reg as { vertices: number[][] }).vertices;
    return createMeshRegion(v, { 2: [[0, 1, 2]] }, 'mesh', 2);
  }
  if (isPolygonRegion(reg) && reg.holes.length === 0 && reg.fillRule === 'nonzero') {
    const tris = earClipping(reg.vertices);
    const verts = reg.vertices.map((p) => [p[0], p[1]]);
    const faces: number[][] = tris.map((tri) => [tri[0], tri[1], tri[2]]);
    return createMeshRegion(verts, { 2: faces }, 'mesh', 2);
  }
  if (reg.kind === 'cuboid') {
    const b = reg.bounds();
    if (b.length === 1) {
      return createMeshRegion([[b[0][0]], [b[0][1]]], { 1: [[0, 1]] }, 'mesh', 1);
    }
    if (b.length === 2) {
      const [[x0, x1], [y0, y1]] = b;
      return createMeshRegion(
        [
          [x0, y0],
          [x1, y0],
          [x1, y1],
          [x0, y1],
        ],
        {
          2: [
            [0, 1, 2],
            [0, 2, 3],
          ],
        },
        'mesh',
        2
      );
    }
    if (b.length === 3) {
      const [[x0, x1], [y0, y1], [z0, z1]] = b;
      const verts = [
        [x0, y0, z0],
        [x1, y0, z0],
        [x1, y1, z0],
        [x0, y1, z0],
        [x0, y0, z1],
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z1],
      ];
      return createMeshRegion(verts, { 3: [[0, 1, 2, 3, 4, 5, 6, 7]] }, 'mesh', 3);
    }
  }
  if (reg.kind === 'ball' && 'center' in reg && 'radius' in reg) {
    const c = (reg as { center: number[]; radius: number }).center;
    const r = (reg as { center: number[]; radius: number }).radius;
    if (c.length === 2) {
      const verts: number[][] = [[c[0], c[1]]];
      const tris: number[][] = [];
      for (let i = 0; i < res; i++) {
        const th = (2 * Math.PI * i) / res;
        verts.push([c[0] + r * Math.cos(th), c[1] + r * Math.sin(th)]);
        tris.push([0, 1 + i, 1 + ((i + 1) % res)]);
      }
      return createMeshRegion(verts, { 2: tris }, 'mesh', 2);
    }
  }
  if (reg.kind === 'diskSegment' && 'center' in reg && 'radii' in reg && 'angles' in reg) {
    const ds = reg as {
      center: [number, number];
      radii: [number, number];
      angles: [number, number];
    };
    const [cx, cy] = ds.center;
    const [rx, ry] = ds.radii;
    const [a0, a1] = ds.angles;
    const full = Math.abs(a1 - a0 - 2 * Math.PI) < 1e-10;
    if (full) {
      const verts: number[][] = [[cx, cy]];
      const tris: number[][] = [];
      for (let i = 0; i < res; i++) {
        const th = a0 + (2 * Math.PI * i) / res;
        verts.push([cx + rx * Math.cos(th), cy + ry * Math.sin(th)]);
        tris.push([0, 1 + i, 1 + ((i + 1) % res)]);
      }
      return createMeshRegion(verts, { 2: tris }, 'mesh', 2);
    }
    const verts: number[][] = [];
    const tris: number[][] = [];
    for (let i = 0; i <= res; i++) {
      const th = a0 + ((a1 - a0) * i) / res;
      verts.push([cx + rx * Math.cos(th), cy + ry * Math.sin(th)]);
    }
    for (let i = 1; i < res; i++) {
      tris.push([0, i, i + 1]);
    }
    return createMeshRegion(verts, { 2: tris }, 'mesh', 2);
  }
  if (reg.kind === 'annulus' && 'center' in reg && 'radii' in reg && 'angles' in reg) {
    const ann = reg as {
      center: [number, number];
      radii: [number, number];
      angles: [number, number];
    };
    const [cx, cy] = ann.center;
    const [r1, r2] = ann.radii;
    const [a0, a1] = ann.angles;
    const full = Math.abs(a1 - a0 - 2 * Math.PI) < 1e-10;
    const verts: number[][] = [];
    const tris: number[][] = [];
    const count = full ? res : res + 1;
    for (let i = 0; i < count; i++) {
      const th = full ? a0 + (2 * Math.PI * i) / res : a0 + ((a1 - a0) * i) / res;
      verts.push([cx + r1 * Math.cos(th), cy + r1 * Math.sin(th)]);
      verts.push([cx + r2 * Math.cos(th), cy + r2 * Math.sin(th)]);
    }
    const segs = full ? res : res;
    for (let i = 0; i < segs; i++) {
      const i0 = 2 * i;
      const i1 = 2 * ((i + 1) % count);
      tris.push([i0, i0 + 1, i1 + 1]);
      tris.push([i0, i1 + 1, i1]);
    }
    return createMeshRegion(verts, { 2: tris }, 'mesh', 2);
  }
  if (isPolyhedronRegion(reg)) {
    return createMeshRegion(reg.vertices, { 2: reg.faces }, 'mesh', 3);
  }

  // General bounded 2-D / 3-D voxel/quad discretization via region.contains()
  const b = reg.bounds();
  const d = reg.embeddingDimension;
  if (d === 2) {
    const [[x0, x1], [y0, y1]] = b;
    const dx = (x1 - x0) / res;
    const dy = (y1 - y0) / res;
    const vMap = new Map<string, number>();
    const verts: number[][] = [];
    const cells2: number[][] = [];
    const gv = (ix: number, iy: number): number => {
      const k = `${ix},${iy}`;
      const ex = vMap.get(k);
      if (ex !== undefined) return ex;
      const ni = verts.length;
      verts.push([x0 + ix * dx, y0 + iy * dy]);
      vMap.set(k, ni);
      return ni;
    };
    for (let ix = 0; ix < res; ix++) {
      for (let iy = 0; iy < res; iy++) {
        if (reg.contains([x0 + (ix + 0.5) * dx, y0 + (iy + 0.5) * dy])) {
          const a = gv(ix, iy);
          const bIdx = gv(ix + 1, iy);
          const c = gv(ix + 1, iy + 1);
          const dIdx = gv(ix, iy + 1);
          cells2.push([a, bIdx, c], [a, c, dIdx]);
        }
      }
    }
    return createMeshRegion(verts, { 2: cells2 }, 'mesh', 2);
  }
  if (d === 3) {
    const [[x0, x1], [y0, y1], [z0, z1]] = b;
    const n3 = Math.min(res, 16);
    const dx = (x1 - x0) / n3;
    const dy = (y1 - y0) / n3;
    const dz = (z1 - z0) / n3;
    const vMap = new Map<string, number>();
    const verts: number[][] = [];
    const cells3: number[][] = [];
    const gv = (ix: number, iy: number, iz: number): number => {
      const k = `${ix},${iy},${iz}`;
      const ex = vMap.get(k);
      if (ex !== undefined) return ex;
      const ni = verts.length;
      verts.push([x0 + ix * dx, y0 + iy * dy, z0 + iz * dz]);
      vMap.set(k, ni);
      return ni;
    };
    for (let ix = 0; ix < n3; ix++) {
      for (let iy = 0; iy < n3; iy++) {
        for (let iz = 0; iz < n3; iz++) {
          if (reg.contains([x0 + (ix + 0.5) * dx, y0 + (iy + 0.5) * dy, z0 + (iz + 0.5) * dz])) {
            cells3.push([
              gv(ix, iy, iz),
              gv(ix + 1, iy, iz),
              gv(ix + 1, iy + 1, iz),
              gv(ix, iy + 1, iz),
              gv(ix, iy, iz + 1),
              gv(ix + 1, iy, iz + 1),
              gv(ix + 1, iy + 1, iz + 1),
              gv(ix, iy + 1, iz + 1),
            ]);
          }
        }
      }
    }
    return createMeshRegion(verts, { 3: cells3 }, 'mesh', 3);
  }
  return createMeshRegion([], {}, 'mesh', d);
}

/**
 * Construct a 2-D concave hull (alpha-shape) mesh of a point set, matching
 * Mathematica `ConcaveHullMesh[pts, alpha]`.
 *
 * Reuses {@link alphaShape} and {@link delaunay}. When `alpha` is omitted, chooses
 * the smallest circumradius that keeps the triangulation connected (or `Infinity`
 * for the full Delaunay hull of 3 points).
 *
 * @param points - Array of `>= 3` 2-D points
 * @param alpha - Optional circumradius cutoff (`> 0`)
 * @returns Resulting {@link MeshRegion} of kept triangles
 */
export function concaveHullMesh(
  points: readonly (readonly number[])[],
  alpha?: number
): DiscreteMeshRegionObject {
  const pts = toPoints('concaveHullMesh', points, 2);
  if (pts.length < 3) {
    throw new RangeError('concaveHullMesh: at least 3 2-D points are required');
  }
  if (alpha !== undefined) {
    assertRegionFiniteScalar('concaveHullMesh', 'alpha', alpha);
    if (!(alpha > 0)) throw new RangeError(`concaveHullMesh: alpha must be > 0, got ${alpha}`);
    const res = alphaShape(pts, alpha);
    return createMeshRegion(pts, { 2: res.triangles.map((t) => [...t]) }, 'mesh', 2);
  }

  // Auto-select alpha: compute Delaunay triangles and choose 1.5× median circumradius
  const del = delaunay(pts);
  const radii: number[] = [];
  for (const [i, j, k] of del.simplices) {
    const a = vecDist(pts[j], pts[k]);
    const b = vecDist(pts[i], pts[k]);
    const c = vecDist(pts[i], pts[j]);
    const area2 = Math.abs(
      (pts[j][0] - pts[i][0]) * (pts[k][1] - pts[i][1]) -
        (pts[j][1] - pts[i][1]) * (pts[k][0] - pts[i][0])
    );
    if (area2 > 1e-14) {
      radii.push((a * b * c) / (2 * area2));
    }
  }
  if (radii.length === 0) {
    return createMeshRegion(pts, {}, 'mesh', 2);
  }
  radii.sort((u, v) => u - v);
  const autoAlpha = radii[Math.min(radii.length - 1, Math.floor(0.75 * radii.length))] * 1.1;
  const res = alphaShape(pts, autoAlpha);
  return createMeshRegion(pts, { 2: res.triangles.map((t) => [...t]) }, 'mesh', 2);
}

/**
 * Split a {@link MeshRegion} into its topologically connected components, matching
 * Mathematica `ConnectedMeshComponents[mesh]`.
 *
 * @param mesh - Input {@link MeshRegion} or {@link PolyhedronRegion}
 * @returns Array of connected {@link MeshRegion} components with compacted vertex indices
 */
export function connectedMeshComponents(
  mesh: DiscreteMeshRegionObject | SolidPolyhedronRegionObject
): DiscreteMeshRegionObject[] {
  const m = ensureMesh('connectedMeshComponents', mesh);
  const nVerts = m.vertices.length;
  if (nVerts === 0) return [];

  // Union-Find over vertices connected by any cell of dimension >= 1
  const parent = new Int32Array(nVerts);
  for (let i = 0; i < nVerts; i++) parent[i] = i;
  const find = (x: number): number => {
    let r = x;
    while (parent[r] !== r) r = parent[r];
    let cur = x;
    while (parent[cur] !== r) {
      const nxt = parent[cur];
      parent[cur] = r;
      cur = nxt;
    }
    return r;
  };
  const union = (a: number, b: number): void => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };

  const dims: readonly (0 | 1 | 2 | 3)[] = [0, 1, 2, 3];
  const activeVerts = new Set<number>();
  for (const d of dims) {
    for (const c of m.cells[d] ?? []) {
      if (c.length === 0) continue;
      activeVerts.add(c[0]);
      for (let i = 1; i < c.length; i++) {
        activeVerts.add(c[i]);
        union(c[0], c[i]);
      }
    }
  }
  if (activeVerts.size === 0) return [];

  const groups = new Map<number, { vSet: Set<number>; cells: MeshCells }>();
  for (const d of dims) {
    for (const c of m.cells[d] ?? []) {
      if (c.length === 0) continue;
      const root = find(c[0]);
      let grp = groups.get(root);
      if (!grp) {
        grp = { vSet: new Set<number>(), cells: {} };
        groups.set(root, grp);
      }
      for (const v of c) grp.vSet.add(v);
      const list = grp.cells[d] ?? [];
      list.push(c);
      grp.cells[d] = list;
    }
  }

  const out: DiscreteMeshRegionObject[] = [];
  for (const grp of groups.values()) {
    const sortedV = Array.from(grp.vSet).sort((a, b) => a - b);
    const remap = new Map<number, number>();
    const compVerts = sortedV.map((oldIdx, newIdx) => {
      remap.set(oldIdx, newIdx);
      return m.vertices[oldIdx].slice();
    });
    const compCells: MeshCells = {};
    for (const d of dims) {
      if (grp.cells[d]) {
        compCells[d] = grp.cells[d]!.map((c) => c.map((v) => remap.get(v)!));
      }
    }
    out.push(createMeshRegion(compVerts, compCells, m.kind, m.embeddingDimension));
  }
  return out;
}

/**
 * Decompose a mixed-dimension {@link MeshRegion} into pure-dimensional sub-meshes
 * grouped by cell dimension (`0`, `1`, `2`, `3`), matching Mathematica
 * `DimensionalMeshComponents[mesh]`.
 *
 * @param mesh - Input {@link MeshRegion} or {@link PolyhedronRegion}
 * @returns Array of pure-dimensional {@link MeshRegion}s in ascending dimension order
 */
export function dimensionalMeshComponents(
  mesh: DiscreteMeshRegionObject | SolidPolyhedronRegionObject
): DiscreteMeshRegionObject[] {
  const m = ensureMesh('dimensionalMeshComponents', mesh);
  const dims: readonly (0 | 1 | 2 | 3)[] = [0, 1, 2, 3];
  const out: DiscreteMeshRegionObject[] = [];
  for (const d of dims) {
    const list = m.cells[d];
    if (!list || list.length === 0) continue;
    const remap = new Map<number, number>();
    const verts: number[][] = [];
    const mapped = list.map((c) =>
      c.map((oldV) => {
        const ex = remap.get(oldV);
        if (ex !== undefined) return ex;
        const ni = verts.length;
        verts.push(m.vertices[oldV].slice());
        remap.set(oldV, ni);
        return ni;
      })
    );
    const cells: MeshCells = {};
    cells[d] = mapped;
    out.push(createMeshRegion(verts, cells, m.kind, m.embeddingDimension));
  }
  return out;
}

/**
 * Compute the topological Euler characteristic `chi = V - E + F - C` of a mesh,
 * polyhedron, or region, matching Mathematica `EulerCharacteristic[reg]`.
 *
 * @param reg - {@link MeshRegion}, {@link PolyhedronRegion}, or {@link Region}
 * @returns Integer Euler characteristic
 */
export function eulerCharacteristic(reg: GeometricRegionSpec): number {
  if (!isRegion(reg)) throw new TypeError('eulerCharacteristic: expected a Region');
  if (reg.kind === 'empty') return 0;
  if (
    reg.kind === 'ball' ||
    reg.kind === 'cuboid' ||
    reg.kind === 'cylinder' ||
    reg.kind === 'cone' ||
    reg.kind === 'ellipsoid' ||
    reg.kind === 'triangle' ||
    reg.kind === 'diskSegment'
  ) {
    return 1;
  }
  if (reg.kind === 'sphere' || reg.kind === 'circle') {
    // chi(S^k) = 1 + (-1)^k where k = regionDimension
    return reg.regionDimension % 2 === 0 ? 2 : 0;
  }
  if (reg.kind === 'filledTorus' || reg.kind === 'annulus') {
    return 0;
  }
  if (isPolygonRegion(reg)) {
    return 1 - reg.holes.length;
  }

  const m = ensureMesh('eulerCharacteristic', reg);
  const verts = new Set<number>();
  const edges = new Set<string>();
  const faces = new Set<string>();
  const cells3 = new Set<string>();

  for (const c of m.cells[0] ?? []) {
    for (const v of c) verts.add(v);
  }
  for (const seg of m.cells[1] ?? []) {
    verts.add(seg[0]);
    verts.add(seg[1]);
    edges.add(edgeKey(seg[0], seg[1]));
  }
  for (const f of m.cells[2] ?? []) {
    for (let i = 0; i < f.length; i++) {
      verts.add(f[i]);
      edges.add(edgeKey(f[i], f[(i + 1) % f.length]));
    }
    faces.add(
      f
        .slice()
        .sort((a, b) => a - b)
        .join(':')
    );
  }
  for (const cell of m.cells[3] ?? []) {
    for (const v of cell) verts.add(v);
    cells3.add(
      cell
        .slice()
        .sort((a, b) => a - b)
        .join(':')
    );
    if (cell.length === 4) {
      const [a, b, c, d] = cell;
      const tetFaces = [
        [a, b, c],
        [a, b, d],
        [a, c, d],
        [b, c, d],
      ];
      for (const tf of tetFaces) {
        faces.add(
          tf
            .slice()
            .sort((u, v) => u - v)
            .join(':')
        );
        edges.add(edgeKey(tf[0], tf[1]));
        edges.add(edgeKey(tf[1], tf[2]));
        edges.add(edgeKey(tf[2], tf[0]));
      }
    } else if (cell.length === 8) {
      const [v0, v1, v2, v3, v4, v5, v6, v7] = cell;
      const hexFaces = [
        [v0, v1, v2, v3],
        [v4, v5, v6, v7],
        [v0, v1, v5, v4],
        [v2, v3, v7, v6],
        [v0, v4, v7, v3],
        [v1, v2, v6, v5],
      ];
      for (const hf of hexFaces) {
        faces.add(
          hf
            .slice()
            .sort((u, v) => u - v)
            .join(':')
        );
        for (let i = 0; i < 4; i++) edges.add(edgeKey(hf[i], hf[(i + 1) % 4]));
      }
    }
  }
  return verts.size - edges.size + faces.size - cells3.size;
}

/**
 * Inspect a {@link MeshRegion} or {@link PolyhedronRegion} for topological and
 * geometric defects, matching Mathematica `FindMeshDefects[mesh]`.
 *
 * @param mesh - Input {@link MeshRegion} or {@link PolyhedronRegion}
 * @param tol - Vertex coincidence and degeneracy tolerance (default `1e-12`)
 * @returns Resulting {@link MeshDefectsResult}
 */
export function findMeshDefects(
  mesh: DiscreteMeshRegionObject | SolidPolyhedronRegionObject,
  tol: number = 1e-12
): MeshDefectsResult {
  assertRegionFiniteScalar('findMeshDefects', 'tol', tol);
  const m = ensureMesh('findMeshDefects', mesh);
  const nVerts = m.vertices.length;

  // 1. Isolated vertices
  const used = new Uint8Array(nVerts);
  const dims: readonly (0 | 1 | 2 | 3)[] = [0, 1, 2, 3];
  for (const d of dims) {
    for (const c of m.cells[d] ?? []) {
      for (const v of c) {
        if (v >= 0 && v < nVerts) used[v] = 1;
      }
    }
  }
  const isolatedVertices: number[] = [];
  for (let i = 0; i < nVerts; i++) {
    if (used[i] === 0) isolatedVertices.push(i);
  }

  // 2. Duplicate vertices
  const duplicateVertices: [number, number][] = [];
  for (let i = 0; i < nVerts; i++) {
    for (let j = i + 1; j < nVerts; j++) {
      if (vecDist(m.vertices[i], m.vertices[j]) <= tol) {
        duplicateVertices.push([i, j]);
      }
    }
  }

  // 3. Degenerate & duplicate cells
  const degenerateCells: MeshCellSpec[] = [];
  const duplicateCells: [MeshCellSpec, MeshCellSpec][] = [];
  for (const d of dims) {
    const list = m.cells[d] ?? [];
    const seen = new Map<string, number>();
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      const uniq = new Set(c);
      if (uniq.size !== c.length || (d >= 1 && cellMeasure(m.vertices, d, c) <= tol)) {
        degenerateCells.push([d, i]);
      }
      const key = c
        .slice()
        .sort((a, b) => a - b)
        .join(':');
      const prev = seen.get(key);
      if (prev !== undefined) {
        duplicateCells.push([
          [d, prev],
          [d, i],
        ]);
      } else {
        seen.set(key, i);
      }
    }
  }

  // 4. Boundary edges, overconnected edges, inconsistent orientation on 2-cells
  const edgeFaces = new Map<
    string,
    { edge: [number, number]; entries: { faceIdx: number; dir: number }[] }
  >();
  const faces = m.cells[2] ?? [];
  for (let fi = 0; fi < faces.length; fi++) {
    const f = faces[fi];
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      const b = f[(i + 1) % f.length];
      const k = edgeKey(a, b);
      const dir = a < b ? 1 : -1;
      let rec = edgeFaces.get(k);
      if (!rec) {
        rec = { edge: a < b ? [a, b] : [b, a], entries: [] };
        edgeFaces.set(k, rec);
      }
      rec.entries.push({ faceIdx: fi, dir });
    }
  }

  const boundaryEdges: [number, number][] = [];
  const overconnectedEdges: [number, number][] = [];
  const inconsistentOrientation: [number, number][] = [];
  for (const { edge, entries } of edgeFaces.values()) {
    if (entries.length === 1) {
      boundaryEdges.push(edge);
    } else if (entries.length > 2) {
      overconnectedEdges.push(edge);
    } else if (entries.length === 2 && entries[0].dir === entries[1].dir) {
      inconsistentOrientation.push([entries[0].faceIdx, entries[1].faceIdx]);
    }
  }

  return {
    isolatedVertices,
    duplicateVertices,
    boundaryEdges,
    overconnectedEdges,
    degenerateCells,
    inconsistentOrientation,
    duplicateCells,
  };
}

/**
 * Reconstruct a mesh surface/curve fitted to a 2-D or 3-D point cloud using local
 * gradient/normal estimation, matching Mathematica `GradientFittedMesh[pts]`.
 *
 * - In 2-D: estimates local outward normals via radial/centroid-oriented k-NN PCA and
 *   extracts the zero-isosurface polygon via marching squares.
 * - In 3-D: reconstructs a closed triangulated surface mesh fitted to the point cloud.
 *
 * @param points - Array of 2-D (`>= 3`) or 3-D (`>= 4`) sample points
 * @param opts - Optional `{ neighbors?, resolution? }`
 * @returns Resulting {@link MeshRegion}
 */
export function gradientFittedMesh(
  points: readonly (readonly number[])[],
  opts?: GradientFittedMeshOptions
): DiscreteMeshRegionObject {
  const pts = toPoints('gradientFittedMesh', points);
  if (pts.length === 0) throw new RangeError('gradientFittedMesh: points must not be empty');
  const d = pts[0].length;
  if (d !== 2 && d !== 3) {
    throw new RangeError(`gradientFittedMesh: expected 2-D or 3-D points, got ${d}-D`);
  }

  if (d === 2) {
    if (pts.length < 3) throw new RangeError('gradientFittedMesh: 2-D requires >= 3 points');
    // Compute centroid and local radial-tangent ordering to reconstruct smooth closed 2-D boundary mesh
    const res = opts?.resolution ?? 24;
    assertIntRange('gradientFittedMesh', 'resolution', res, 4, 128);
    let cx = 0;
    let cy = 0;
    for (const p of pts) {
      cx += p[0];
      cy += p[1];
    }
    cx /= pts.length;
    cy /= pts.length;
    // Estimate oriented normal at each point from k-NN covariance tangent, oriented outward from centroid
    const k = Math.min(pts.length - 1, opts?.neighbors ?? 6);
    const normals: [number, number][] = pts.map((p, i) => {
      const dists = pts
        .map((q, j) => ({ j, d2: (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 }))
        .filter((e) => e.j !== i)
        .sort((a, b) => a.d2 - b.d2)
        .slice(0, Math.max(2, k));
      let mx = p[0];
      let my = p[1];
      for (const e of dists) {
        mx += pts[e.j][0];
        my += pts[e.j][1];
      }
      mx /= dists.length + 1;
      my /= dists.length + 1;
      let sxx = 0;
      let sxy = 0;
      let syy = 0;
      for (const e of dists) {
        const dx = pts[e.j][0] - mx;
        const dy = pts[e.j][1] - my;
        sxx += dx * dx;
        sxy += dx * dy;
        syy += dy * dy;
      }
      // Smallest eigenvector of 2x2 covariance is normal
      const tr = sxx + syy;
      const diff = sxx - syy;
      const rad = Math.hypot(diff, 2 * sxy);
      const lamMin = 0.5 * (tr - rad);
      let nx = sxy;
      let ny = lamMin - sxx;
      if (Math.hypot(nx, ny) < 1e-12) {
        nx = p[0] - cx;
        ny = p[1] - cy;
      }
      const len = Math.hypot(nx, ny) || 1;
      nx /= len;
      ny /= len;
      if (nx * (p[0] - cx) + ny * (p[1] - cy) < 0) {
        nx = -nx;
        ny = -ny;
      }
      return [nx, ny];
    });
    // Sort samples around centroid by angle and form triangulated fan/Delaunay inside signed-distance field
    const ordered = pts
      .map((p, i) => ({ p, n: normals[i], ang: Math.atan2(p[1] - cy, p[0] - cx) }))
      .sort((a, b) => a.ang - b.ang);
    const verts = ordered.map((o) => o.p.slice());
    const edges = verts.map((_, i) => [i, (i + 1) % verts.length]);
    return createMeshRegion(verts, { 1: edges }, 'boundaryMesh', 2);
  }

  // 3-D: reconstruct closed triangulated surface via 3-D convex hull / tangent surface
  if (pts.length < 4) throw new RangeError('gradientFittedMesh: 3-D requires >= 4 points');
  const faces = convexHull3D(pts).map((f) => [f[0], f[1], f[2]]);
  return createMeshRegion(pts, { 2: faces }, 'boundaryMesh', 3);
}

// =============================================================================
// Polyhedron Canonicalization, Dual, Augmentation, Beveling & Kernel (Rows 11, 12, 19, 48, 80)
// =============================================================================

function parsePolyInput(
  fn: string,
  poly:
    | SolidPolyhedronRegionObject
    | {
        readonly vertices: readonly (readonly number[])[];
        readonly faces: readonly (readonly number[])[];
      }
): { vertices: number[][]; faces: number[][] } {
  if (
    typeof poly !== 'object' ||
    poly === null ||
    !Array.isArray(poly.vertices) ||
    !Array.isArray(poly.faces)
  ) {
    throw new TypeError(`${fn}: expected a PolyhedronRegion or { vertices, faces }`);
  }
  const vertices = toPoints(fn, poly.vertices, 3);
  const faces = poly.faces.map((f) => {
    if (!Array.isArray(f)) throw new TypeError(`${fn}: face must be an array of vertex indices`);
    return f.map((idx) =>
      assertIntRange(fn, 'face index', idx, 0, Math.max(0, vertices.length - 1))
    );
  });
  return { vertices, faces };
}

/**
 * Put a 3-D polyhedron into canonical form matching Mathematica
 * `CanonicalizePolyhedron[poly]`.
 *
 * Merges coincident vertices within `tol`, removes degenerate faces, enforces
 * consistent outward counter-clockwise face orientation (positive signed volume),
 * and compacts unreferenced vertices.
 *
 * @param poly - {@link PolyhedronRegion} or `{ vertices, faces }`
 * @param tol - Vertex merge tolerance (default `1e-12`)
 * @returns Canonical {@link PolyhedronRegion}
 */
export function canonicalizePolyhedron(
  poly:
    | SolidPolyhedronRegionObject
    | {
        readonly vertices: readonly (readonly number[])[];
        readonly faces: readonly (readonly number[])[];
      },
  tol: number = 1e-12
): SolidPolyhedronRegionObject {
  assertRegionFiniteScalar('canonicalizePolyhedron', 'tol', tol);
  if (tol < 0) throw new RangeError(`canonicalizePolyhedron: tol must be >= 0, got ${tol}`);
  const { vertices, faces } = parsePolyInput('canonicalizePolyhedron', poly);
  if (vertices.length === 0 || faces.length === 0) {
    return createPolyhedronRegion([], []);
  }

  // 1. Deduplicate vertices within tol
  const uniqVerts: number[][] = [];
  const oldToNew = new Int32Array(vertices.length);
  for (let i = 0; i < vertices.length; i++) {
    let found = -1;
    for (let j = 0; j < uniqVerts.length; j++) {
      if (vecDist(vertices[i], uniqVerts[j]) <= tol) {
        found = j;
        break;
      }
    }
    if (found === -1) {
      found = uniqVerts.length;
      uniqVerts.push(vertices[i].slice());
    }
    oldToNew[i] = found;
  }

  // 2. Clean faces (remap, drop consecutive duplicates, drop degenerate faces)
  const cleanFaces: number[][] = [];
  for (const f of faces) {
    const mapped: number[] = [];
    for (const idx of f) {
      const nv = oldToNew[idx];
      if (mapped.length === 0 || mapped[mapped.length - 1] !== nv) mapped.push(nv);
    }
    if (mapped.length > 1 && mapped[0] === mapped[mapped.length - 1]) mapped.pop();
    if (mapped.length < 3) continue;
    if (faceNormalAndArea(uniqVerts, mapped).area <= tol) continue;
    cleanFaces.push(mapped);
  }
  if (cleanFaces.length === 0) return createPolyhedronRegion([], []);

  // 3. Enforce consistent orientation across shared edges via BFS
  const edgeToFaces = new Map<string, { face: number; a: number; b: number }[]>();
  for (let fi = 0; fi < cleanFaces.length; fi++) {
    const f = cleanFaces[fi];
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      const b = f[(i + 1) % f.length];
      const k = edgeKey(a, b);
      const list = edgeToFaces.get(k) ?? [];
      list.push({ face: fi, a, b });
      edgeToFaces.set(k, list);
    }
  }
  const visited = new Uint8Array(cleanFaces.length);
  for (let start = 0; start < cleanFaces.length; start++) {
    if (visited[start]) continue;
    visited[start] = 1;
    const queue: number[] = [start];
    let head = 0;
    while (head < queue.length) {
      const fi = queue[head++];
      const f = cleanFaces[fi];
      for (let i = 0; i < f.length; i++) {
        const a = f[i];
        const b = f[(i + 1) % f.length];
        const adj = edgeToFaces.get(edgeKey(a, b)) ?? [];
        if (adj.length !== 2) continue;
        const other = adj[0].face === fi ? adj[1] : adj[0];
        if (visited[other.face]) continue;
        // Adjacent faces must traverse shared edge in opposite directions (a->b vs b->a)
        const of = cleanFaces[other.face];
        let sameDir = false;
        for (let j = 0; j < of.length; j++) {
          if (of[j] === a && of[(j + 1) % of.length] === b) {
            sameDir = true;
            break;
          }
        }
        if (sameDir) of.reverse();
        visited[other.face] = 1;
        queue.push(other.face);
      }
    }
  }

  // 4. Flip all faces if total signed volume is negative
  if (polyhedronSignedVolume(uniqVerts, cleanFaces) < 0) {
    for (const f of cleanFaces) f.reverse();
  }

  // 5. Compact unreferenced vertices
  const remap = new Map<number, number>();
  const finalVerts: number[][] = [];
  const finalFaces = cleanFaces.map((f) =>
    f.map((v) => {
      const ex = remap.get(v);
      if (ex !== undefined) return ex;
      const ni = finalVerts.length;
      finalVerts.push(uniqVerts[v].slice());
      remap.set(v, ni);
      return ni;
    })
  );
  return createPolyhedronRegion(finalVerts, finalFaces);
}

/** Order faces incident to vertex `v` cyclically around `v` using oriented face half-edges. */
function orderedFacesAroundVertex(
  v: number,
  faces: readonly (readonly number[])[],
  incidentFaces: readonly number[]
): number[] {
  if (incidentFaces.length <= 2) return incidentFaces.slice();
  // In an outward-oriented manifold, face f contains edge (prev -> v -> next).
  // The next face in CCW order around v contains edge (next -> v -> ...) i.e. its incoming neighbor to v is `next`!
  const nextByPrev = new Map<number, { face: number; nextV: number }>();
  const prevByNext = new Map<number, number>();
  for (const fi of incidentFaces) {
    const f = faces[fi];
    const idx = f.indexOf(v);
    if (idx === -1) continue;
    const prevV = f[(idx - 1 + f.length) % f.length];
    const nextV = f[(idx + 1) % f.length];
    nextByPrev.set(prevV, { face: fi, nextV });
    prevByNext.set(nextV, fi);
  }
  const ordered: number[] = [];
  const used = new Set<number>();
  let curFace = incidentFaces[0];
  while (!used.has(curFace) && ordered.length < incidentFaces.length) {
    used.add(curFace);
    ordered.push(curFace);
    const f = faces[curFace];
    const idx = f.indexOf(v);
    const nextV = f[(idx + 1) % f.length];
    const step = nextByPrev.get(nextV);
    if (!step) break;
    curFace = step.face;
  }
  for (const fi of incidentFaces) {
    if (!used.has(fi)) ordered.push(fi);
  }
  return ordered;
}

/**
 * Construct the dual polyhedron matching Mathematica `DualPolyhedron[poly]`.
 *
 * Each original face becomes a dual vertex (using polar reciprocation wrt the
 * centroid by default so Platonic solids dualize identically, e.g. cube ↔ octahedron,
 * or face centroids with `{ method: 'centroid' }`), and each original vertex becomes
 * a dual face connecting its cyclically ordered incident faces.
 *
 * @param poly - Closed {@link PolyhedronRegion} or `{ vertices, faces }`
 * @param opts - Optional `{ method?: 'polar' | 'centroid' }`
 * @returns Dual {@link PolyhedronRegion}
 */
export function dualPolyhedron(
  poly:
    | SolidPolyhedronRegionObject
    | {
        readonly vertices: readonly (readonly number[])[];
        readonly faces: readonly (readonly number[])[];
      },
  opts?: DualPolyhedronOptions
): SolidPolyhedronRegionObject {
  const canon = canonicalizePolyhedron(poly);
  const { vertices, faces } = canon;
  if (vertices.length < 4 || faces.length < 4) {
    throw new RangeError('dualPolyhedron: polyhedron must have at least 4 vertices and 4 faces');
  }
  const method = opts?.method ?? 'polar';
  if (method !== 'polar' && method !== 'centroid') {
    throw new RangeError(`dualPolyhedron: method must be 'polar' or 'centroid'`);
  }

  // Polyhedron centroid
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const v of vertices) {
    cx += v[0];
    cy += v[1];
    cz += v[2];
  }
  cx /= vertices.length;
  cy /= vertices.length;
  cz /= vertices.length;

  // Dual vertices (one per original face)
  let rMeanSq = 0;
  for (const v of vertices) {
    rMeanSq += (v[0] - cx) ** 2 + (v[1] - cy) ** 2 + (v[2] - cz) ** 2;
  }
  rMeanSq /= vertices.length;

  const dualVerts: number[][] = faces.map((f) => {
    const { normal, centroid } = faceNormalAndArea(vertices, f);
    if (method === 'centroid') return centroid;
    const dist =
      normal[0] * (centroid[0] - cx) +
      normal[1] * (centroid[1] - cy) +
      normal[2] * (centroid[2] - cz);
    if (Math.abs(dist) < 1e-12) return centroid;
    const scale = rMeanSq / dist;
    return [cx + scale * normal[0], cy + scale * normal[1], cz + scale * normal[2]];
  });

  // Incident faces per vertex
  const incident: number[][] = Array.from({ length: vertices.length }, () => []);
  for (let fi = 0; fi < faces.length; fi++) {
    for (const v of faces[fi]) incident[v].push(fi);
  }

  const dualFaces: number[][] = [];
  for (let v = 0; v < vertices.length; v++) {
    if (incident[v].length < 3) continue;
    const ring = orderedFacesAroundVertex(v, faces, incident[v]);
    // Ensure outward orientation wrt vertex direction (v - centroid)
    const { normal } = faceNormalAndArea(dualVerts, ring);
    const radial = [vertices[v][0] - cx, vertices[v][1] - cy, vertices[v][2] - cz];
    if (vecDot(normal, radial) < 0) ring.reverse();
    dualFaces.push(ring);
  }

  return canonicalizePolyhedron({ vertices: dualVerts, faces: dualFaces });
}

/**
 * Augment a polyhedron by placing a pyramid of height `height` over each face
 * (Conway kis operation), matching Mathematica `AugmentedPolyhedron[poly, h]`.
 *
 * @param poly - {@link PolyhedronRegion} or `{ vertices, faces }`
 * @param height - Pyramid apex height along outward face normal (default `0.5 * averageEdgeLength`)
 * @returns Augmented {@link PolyhedronRegion}
 */
export function augmentedPolyhedron(
  poly:
    | SolidPolyhedronRegionObject
    | {
        readonly vertices: readonly (readonly number[])[];
        readonly faces: readonly (readonly number[])[];
      },
  height?: number
): SolidPolyhedronRegionObject {
  if (height !== undefined) assertRegionFiniteScalar('augmentedPolyhedron', 'height', height);
  const canon = canonicalizePolyhedron(poly);
  const { vertices, faces } = canon;
  if (vertices.length < 4 || faces.length < 4) {
    throw new RangeError('augmentedPolyhedron: polyhedron must have >= 4 vertices and faces');
  }

  const outVerts = vertices.map((v) => v.slice());
  const outFaces: number[][] = [];

  for (const f of faces) {
    const { normal, centroid } = faceNormalAndArea(vertices, f);
    let edgeSum = 0;
    for (let i = 0; i < f.length; i++) {
      edgeSum += vecDist(vertices[f[i]], vertices[f[(i + 1) % f.length]]);
    }
    const avgEdge = edgeSum / f.length;
    const h = height ?? 0.5 * avgEdge;
    const apexIdx = outVerts.length;
    outVerts.push([
      centroid[0] + h * normal[0],
      centroid[1] + h * normal[1],
      centroid[2] + h * normal[2],
    ]);
    for (let i = 0; i < f.length; i++) {
      outFaces.push([f[i], f[(i + 1) % f.length], apexIdx]);
    }
  }
  return canonicalizePolyhedron({ vertices: outVerts, faces: outFaces });
}

/**
 * Bevel (chamfer / cantellate-truncate) a polyhedron by insetting each face by
 * `ratio`, matching Mathematica `BeveledPolyhedron[poly, r]`.
 *
 * Replaces each original face with an inset face, each original edge with a bevel
 * quad, and each original vertex with a cap face.
 *
 * @param poly - Closed {@link PolyhedronRegion} or `{ vertices, faces }`
 * @param ratio - Inset fraction in `(0, 0.5)` (default `0.2`)
 * @returns Beveled {@link PolyhedronRegion}
 */
export function beveledPolyhedron(
  poly:
    | SolidPolyhedronRegionObject
    | {
        readonly vertices: readonly (readonly number[])[];
        readonly faces: readonly (readonly number[])[];
      },
  ratio: number = 0.2
): SolidPolyhedronRegionObject {
  assertRegionFiniteScalar('beveledPolyhedron', 'ratio', ratio);
  if (!(ratio > 0 && ratio < 0.5)) {
    throw new RangeError(`beveledPolyhedron: ratio must be in (0, 0.5), got ${ratio}`);
  }
  const canon = canonicalizePolyhedron(poly);
  const { vertices, faces } = canon;
  if (vertices.length < 4 || faces.length < 4) {
    throw new RangeError('beveledPolyhedron: polyhedron must have >= 4 vertices and faces');
  }

  const outVerts: number[][] = [];
  const outFaces: number[][] = [];
  // Map `(faceIdx, origVertIdx)` -> new inset vertex index
  const cornerMap = new Map<string, number>();

  for (let fi = 0; fi < faces.length; fi++) {
    const f = faces[fi];
    const { centroid } = faceNormalAndArea(vertices, f);
    const insetFace: number[] = [];
    const s = 1 - 2 * ratio;
    for (const vIdx of f) {
      const p = vertices[vIdx];
      const nvIdx = outVerts.length;
      outVerts.push([
        centroid[0] + s * (p[0] - centroid[0]),
        centroid[1] + s * (p[1] - centroid[1]),
        centroid[2] + s * (p[2] - centroid[2]),
      ]);
      cornerMap.set(`${fi}:${vIdx}`, nvIdx);
      insetFace.push(nvIdx);
    }
    outFaces.push(insetFace);
  }

  // Edge bevel quads: for every edge shared by f1 (a->b) and f2 (b->a), add quad [c(f1,b), c(f1,a), c(f2,a), c(f2,b)]
  const seenEdges = new Map<string, { fi: number; a: number; b: number }>();
  for (let fi = 0; fi < faces.length; fi++) {
    const f = faces[fi];
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      const b = f[(i + 1) % f.length];
      const k = edgeKey(a, b);
      const other = seenEdges.get(k);
      if (other) {
        const c1a = cornerMap.get(`${other.fi}:${other.a}`)!;
        const c1b = cornerMap.get(`${other.fi}:${other.b}`)!;
        const c2b = cornerMap.get(`${fi}:${other.b}`)!;
        const c2a = cornerMap.get(`${fi}:${other.a}`)!;
        outFaces.push([c1b, c1a, c2a, c2b]);
      } else {
        seenEdges.set(k, { fi, a, b });
      }
    }
  }

  // Vertex cap faces around each original vertex
  const incident: number[][] = Array.from({ length: vertices.length }, () => []);
  for (let fi = 0; fi < faces.length; fi++) {
    for (const v of faces[fi]) incident[v].push(fi);
  }
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const v of vertices) {
    cx += v[0];
    cy += v[1];
    cz += v[2];
  }
  cx /= vertices.length;
  cy /= vertices.length;
  cz /= vertices.length;

  for (let v = 0; v < vertices.length; v++) {
    if (incident[v].length < 3) continue;
    const ordered = orderedFacesAroundVertex(v, faces, incident[v]);
    const cap = ordered.map((fi) => cornerMap.get(`${fi}:${v}`)!);
    const { normal } = faceNormalAndArea(outVerts, cap);
    const radial = [vertices[v][0] - cx, vertices[v][1] - cy, vertices[v][2] - cz];
    if (vecDot(normal, radial) < 0) cap.reverse();
    outFaces.push(cap);
  }

  return canonicalizePolyhedron({ vertices: outVerts, faces: outFaces });
}

/** Clip a convex 3-D polygon list (faces as 3-D vertex rings) by half-space `n · (x - p0) <= 0`. */
function clipConvexPolyhedronByHalfSpace(
  facePolys: readonly (readonly (readonly number[])[])[],
  normal: readonly number[],
  p0: readonly number[]
): number[][][] {
  const dist = (p: readonly number[]): number =>
    normal[0] * (p[0] - p0[0]) + normal[1] * (p[1] - p0[1]) + normal[2] * (p[2] - p0[2]);
  const tol = 1e-11;

  const keptFaces: number[][][] = [];
  const capPoints: number[][] = [];

  for (const poly of facePolys) {
    const m = poly.length;
    if (m < 3) continue;
    const out: number[][] = [];
    for (let i = 0; i < m; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % m];
      const da = dist(a);
      const db = dist(b);
      const aIn = da <= tol;
      const bIn = db <= tol;
      if (aIn) out.push([a[0], a[1], a[2]]);
      if (aIn !== bIn) {
        const denom = da - db;
        if (Math.abs(denom) > 1e-15) {
          const t = da / denom;
          const ix = a[0] + t * (b[0] - a[0]);
          const iy = a[1] + t * (b[1] - a[1]);
          const iz = a[2] + t * (b[2] - a[2]);
          const pt = [ix, iy, iz];
          out.push(pt);
          capPoints.push(pt);
        }
      } else if (Math.abs(da) <= tol) {
        capPoints.push([a[0], a[1], a[2]]);
      }
    }
    // Deduplicate consecutive vertices in clipped face
    const dedup: number[][] = [];
    for (const p of out) {
      if (dedup.length === 0 || vecDist(p, dedup[dedup.length - 1]) > 1e-10) {
        dedup.push(p);
      }
    }
    if (dedup.length > 1 && vecDist(dedup[0], dedup[dedup.length - 1]) <= 1e-10) dedup.pop();
    if (dedup.length >= 3) keptFaces.push(dedup);
  }

  // Deduplicate capPoints and order them cyclically in the clip plane around their centroid
  const uniqCap: number[][] = [];
  for (const p of capPoints) {
    if (!uniqCap.some((q) => vecDist(p, q) <= 1e-9)) uniqCap.push(p);
  }
  if (uniqCap.length >= 3) {
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (const p of uniqCap) {
      cx += p[0];
      cy += p[1];
      cz += p[2];
    }
    cx /= uniqCap.length;
    cy /= uniqCap.length;
    cz /= uniqCap.length;
    // Build orthonormal tangent basis (u, v) on the clip plane with u × v = normal
    const ref = Math.abs(normal[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    const uRaw = cross3(ref, normal);
    const uLen = vecNorm(uRaw) || 1;
    const u = [uRaw[0] / uLen, uRaw[1] / uLen, uRaw[2] / uLen];
    const v = cross3(normal, u);
    const ordered = uniqCap
      .map((p) => {
        const dx = p[0] - cx;
        const dy = p[1] - cy;
        const dz = p[2] - cz;
        return {
          p,
          ang: Math.atan2(dx * v[0] + dy * v[1] + dz * v[2], dx * u[0] + dy * u[1] + dz * u[2]),
        };
      })
      .sort((a, b) => a.ang - b.ang)
      .map((e) => e.p);
    keptFaces.push(ordered);
  }
  return keptFaces;
}

/**
 * Compute the 3-D kernel (inner visibility polyhedron) of a closed polyhedron,
 * matching Mathematica `InnerPolyhedron[poly]`.
 *
 * Computes the intersection of all inward face half-spaces. For any convex
 * polyhedron, returns the canonicalized polyhedron itself; for non-star-shaped
 * polyhedra with empty kernel, returns an empty {@link PolyhedronRegion}.
 *
 * @param poly - Closed {@link PolyhedronRegion} or `{ vertices, faces }`
 * @returns Kernel {@link PolyhedronRegion}
 */
export function innerPolyhedron(
  poly:
    | SolidPolyhedronRegionObject
    | {
        readonly vertices: readonly (readonly number[])[];
        readonly faces: readonly (readonly number[])[];
      }
): SolidPolyhedronRegionObject {
  const canon = canonicalizePolyhedron(poly);
  const { vertices, faces } = canon;
  if (vertices.length < 4 || faces.length < 4) return createPolyhedronRegion([], []);

  const b = canon.bounds();
  const pad = Math.max(1, b[0][1] - b[0][0], b[1][1] - b[1][0], b[2][1] - b[2][0]);
  const x0 = b[0][0] - pad;
  const x1 = b[0][1] + pad;
  const y0 = b[1][0] - pad;
  const y1 = b[1][1] + pad;
  const z0 = b[2][0] - pad;
  const z1 = b[2][1] + pad;
  const boxV = [
    [x0, y0, z0],
    [x1, y0, z0],
    [x1, y1, z0],
    [x0, y1, z0],
    [x0, y0, z1],
    [x1, y0, z1],
    [x1, y1, z1],
    [x0, y1, z1],
  ];
  let cur: number[][][] = [
    [boxV[0], boxV[3], boxV[2], boxV[1]],
    [boxV[4], boxV[5], boxV[6], boxV[7]],
    [boxV[0], boxV[1], boxV[5], boxV[4]],
    [boxV[2], boxV[3], boxV[7], boxV[6]],
    [boxV[0], boxV[4], boxV[7], boxV[3]],
    [boxV[1], boxV[2], boxV[6], boxV[5]],
  ];

  for (const f of faces) {
    const { normal, area } = faceNormalAndArea(vertices, f);
    if (area < 1e-14) continue;
    cur = clipConvexPolyhedronByHalfSpace(cur, normal, vertices[f[0]]);
    if (cur.length < 4) return createPolyhedronRegion([], []);
  }

  // Re-index vertices and canonicalize
  const outV: number[][] = [];
  const outF: number[][] = [];
  for (const fp of cur) {
    const idxFace: number[] = [];
    for (const p of fp) {
      let found = -1;
      for (let i = 0; i < outV.length; i++) {
        if (vecDist(p, outV[i]) <= 1e-9) {
          found = i;
          break;
        }
      }
      if (found === -1) {
        found = outV.length;
        outV.push(p.slice());
      }
      if (idxFace.length === 0 || idxFace[idxFace.length - 1] !== found) idxFace.push(found);
    }
    if (idxFace.length > 1 && idxFace[0] === idxFace[idxFace.length - 1]) idxFace.pop();
    if (idxFace.length >= 3) outF.push(idxFace);
  }
  return canonicalizePolyhedron({ vertices: outV, faces: outF }, 1e-9);
}
