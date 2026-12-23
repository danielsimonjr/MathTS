/**
 * Core 2-D and 3-D finite-element geometry classes: {@link PDEGeometry},
 * {@link AnalyticGeometry}, and {@link DiscreteGeometry}.
 *
 * Represents topological cells (3-D subdomains), faces (2-D subdomains or 3-D
 * boundary facets), edges, and vertices with 1-based MATLAB-compatible IDs.
 *
 * @packageDocumentation
 */

import type { PDEDimension } from '../pde-core/types.js';
import { pointInPolygon2D, polygonSignedArea } from './csg.js';

/** Topological edge entry in a {@link PDEGeometry}. */
export interface PDEGeometryEdge {
  /** 1-based edge identifier. */
  readonly id: number;
  /** Edge curve type (`'line'`, `'arc'`, or `'ellipse'`). */
  readonly curveType: 'line' | 'arc' | 'ellipse';
  /** 1-based start vertex ID. */
  readonly startVertex: number;
  /** 1-based end vertex ID. */
  readonly endVertex: number;
  /** 1-based face ID on the left side (2-D; `0` if exterior). */
  readonly leftFace: number;
  /** 1-based face ID on the right side (2-D; `0` if exterior). */
  readonly rightFace: number;
  /** 1-based face IDs attached to this edge. */
  readonly faces: number[];
  /** Optional arc/ellipse center `[xc, yc]`. */
  readonly center?: [number, number];
  /** Optional circle radius or ellipse semi-major axis. */
  readonly radius?: number;
  /** Optional ellipse semi-minor axis. */
  readonly radiusB?: number;
  /** Optional ellipse rotation angle in radians. */
  readonly rotation?: number;
  /** Exact shape of a curved edge in 3-D. */
  readonly arc?: PDEConicArc;
}

/** Topological face entry in a {@link PDEGeometry}. */
export interface PDEGeometryFace {
  /** 1-based face identifier. */
  readonly id: number;
  /** 1-based edge IDs bounding this face. */
  readonly edges: number[];
  /** Outer polygon loop coordinates (2-D faces or planar 3-D faces). */
  readonly polygon?: Array<[number, number]>;
  /** Optional interior hole loops (2-D faces with voids). */
  readonly holes?: Array<Array<[number, number]>>;
  /** Triangulated surface facets (0-based vertex indices into `Vertices`, for 3-D faces). */
  readonly triangles?: Array<[number, number, number]>;
  /** 1-based cell IDs bounded by this face (3-D only). */
  readonly cells: number[];
  /** Cached face area (2-D area or 3-D surface area). */
  readonly faceArea: number;
  /** Optional unit outward normal for planar 3-D faces. */
  readonly normal?: [number, number, number];
  /** Optional exact shape of a curved 3-D face. */
  readonly surface?: PDECurvedSurface;
}

/** Affine map `x -> matrix x + offset` of 3-D space. */
export interface PDEAffineMap {
  /** Invertible `3 × 3` matrix, by rows. */
  readonly matrix: number[][];
  /** Translation, applied after the matrix. */
  readonly offset: number[];
}

/** Part of an ellipse: `center + u cos(t) + v sin(t)` for `from <= t <= to`, in 2-D or 3-D. */
export interface PDEConicArc {
  /** Center. */
  readonly center: number[];
  /** Semi-diameter at `t = 0`. */
  readonly u: number[];
  /** Semi-diameter at `t = π/2`. */
  readonly v: number[];
  /** First parameter value in radians. */
  readonly from: number;
  /** Last parameter value in radians. */
  readonly to: number;
}

/** Exact shape of a curved 3-D face: a plane curve `(r, z)` turned about the z-axis. */
export interface PDECurvedSurface {
  /** Curve in the half-plane `r >= 0`: a segment, given by its ends, or a conic arc. */
  readonly curve: readonly [start: readonly number[], end: readonly number[]] | PDEConicArc;
  /** Angle of rotation in radians, from the plane `y = 0`. */
  readonly angle: number;
  /** Affine map that puts the surface in place (the identity by default). */
  readonly frame?: PDEAffineMap;
}

/** Analytical description of a 3-D cell. */
export type PDECellPrimitive =
  | { kind: 'cuboid'; x: [number, number]; y: [number, number]; z: [number, number] }
  | {
      kind: 'cylinder';
      center: [number, number];
      radius: number;
      /** Radius of a coaxial hole. */
      innerRadius?: number;
      z: [number, number];
    }
  | {
      kind: 'sphere';
      center: [number, number, number];
      radius: number;
      /** Radius of a concentric cavity. */
      innerRadius?: number;
    }
  | {
      kind: 'extrusion';
      polygon: Array<[number, number]>;
      holes?: Array<Array<[number, number]>>;
      z: [number, number];
    }
  | { kind: 'polyhedron'; triangles: Array<[number, number, number]> }
  | {
      /** Profile in the half-plane `(r, z)`, `r >= 0`, turned about the z-axis from `y = 0`. */
      kind: 'revolution';
      polygon: Array<[number, number]>;
      holes?: Array<Array<[number, number]>>;
      /** Angle of rotation in radians, in `(0, 2π]`. */
      angle: number;
      /** Exact volume (Pappus) of the profile with its curved edges. */
      volume: number;
      /** Decomposed geometry matrix of the profile of all cells. */
      profile: number[][];
      /** Face of `profile` that gives this cell. */
      face: number;
    }
  | { kind: 'affine'; base: PDECellPrimitive; map: PDEAffineMap };

/** Topological 3-D cell entry in a {@link PDEGeometry}. */
export interface PDEGeometryCell {
  /** 1-based cell identifier. */
  readonly id: number;
  /** 1-based face IDs bounding this cell. */
  readonly faces: number[];
  /** 1-based edge IDs belonging to this cell. */
  readonly edges: number[];
  /** Axis-aligned bounding box `[[xmin, xmax], [ymin, ymax], [zmin, zmax]]`. */
  readonly bbox: [[number, number], [number, number], [number, number]];
  /** Optional analytical primitive description for exact meshing and containment. */
  readonly primitive?: PDECellPrimitive;
  /** Whether this cell represents an interior void cavity. */
  readonly isVoid?: boolean;
}

/** Construction payload for {@link PDEGeometry} subclasses. */
export interface PDEGeometryData {
  /** Spatial dimension (`2` or `3`). */
  dimension: PDEDimension;
  /** Vertex coordinate array `nVertices × dimension`. */
  vertices: number[][];
  /** Topological edges. */
  edges: PDEGeometryEdge[];
  /** Topological faces. */
  faces: PDEGeometryFace[];
  /** Topological 3-D cells (empty in 2-D). */
  cells: PDEGeometryCell[];
  /** Optional 2-D MATLAB decomposed geometry matrix `dl`. */
  decomposedMatrix?: number[][];
  /** Optional embedded 2-D or 3-D volume mesh elements (1-based vertex indices). */
  sourceElements?: number[][];
  /** Optional subdomain tag per source element. */
  sourceElementRegions?: number[];
}

/** Compute area of a 3-D triangle given its three vertices. */
export function triangleArea3D(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[]
): number {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const abz = (b[2] ?? 0) - (a[2] ?? 0);
  const acx = c[0] - a[0];
  const acy = c[1] - a[1];
  const acz = (c[2] ?? 0) - (a[2] ?? 0);
  const cx = aby * acz - abz * acy;
  const cy = abz * acx - abx * acz;
  const cz = abx * acy - aby * acx;
  return 0.5 * Math.hypot(cx, cy, cz);
}

/** Compute signed volume of a closed triangulated 3-D surface via divergence theorem. */
export function closedSurfaceVolume(
  vertices: ReadonlyArray<ReadonlyArray<number>>,
  triangles: ReadonlyArray<readonly [number, number, number]>
): number {
  let vol6 = 0;
  for (const [i, j, k] of triangles) {
    const a = vertices[i];
    const b = vertices[j];
    const c = vertices[k];
    vol6 +=
      a[0] * (b[1] * c[2] - b[2] * c[1]) -
      a[1] * (b[0] * c[2] - b[2] * c[0]) +
      a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  return Math.abs(vol6) / 6;
}

/** Point-in-closed-triangulated-surface test via winding/ray casting along +x. */
export function pointInClosedSurface3D(
  p: readonly number[],
  vertices: ReadonlyArray<ReadonlyArray<number>>,
  triangles: ReadonlyArray<readonly [number, number, number]>
): boolean {
  // Perturbed ray direction avoids edge/vertex degeneracies
  const dx = 1;
  const dy = 1.234567e-5;
  const dz = 2.345678e-5;
  let hits = 0;
  for (const [i, j, k] of triangles) {
    const v0 = vertices[i];
    const v1 = vertices[j];
    const v2 = vertices[k];
    const e1x = v1[0] - v0[0];
    const e1y = v1[1] - v0[1];
    const e1z = v1[2] - v0[2];
    const e2x = v2[0] - v0[0];
    const e2y = v2[1] - v0[1];
    const e2z = v2[2] - v0[2];
    const px = dy * e2z - dz * e2y;
    const py = dz * e2x - dx * e2z;
    const pz = dx * e2y - dy * e2x;
    const det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-14) continue;
    const invDet = 1 / det;
    const tx = p[0] - v0[0];
    const ty = p[1] - v0[1];
    const tz = p[2] - v0[2];
    const u = (tx * px + ty * py + tz * pz) * invDet;
    if (u < -1e-12 || u > 1 + 1e-12) continue;
    const qx = ty * e1z - tz * e1y;
    const qy = tz * e1x - tx * e1z;
    const qz = tx * e1y - ty * e1x;
    const v = (dx * qx + dy * qy + dz * qz) * invDet;
    if (v < -1e-12 || u + v > 1 + 1e-12) continue;
    const t = (e2x * qx + e2y * qy + e2z * qz) * invDet;
    if (t > 1e-12) hits++;
  }
  return (hits & 1) === 1;
}

/** Points of a counterclockwise circle or ellipse arc where `x` or `y` is stationary. */
function conicArcExtremes(
  edge: PDEGeometryEdge,
  start: readonly number[],
  end: readonly number[]
): Array<[number, number]> {
  if (!edge.center || !edge.radius) return [];
  const [xc, yc] = edge.center;
  const a = edge.radius;
  const isEllipse = edge.curveType === 'ellipse';
  const b = isEllipse ? (edge.radiusB ?? a) : a;
  const cosR = Math.cos(isEllipse ? (edge.rotation ?? 0) : 0);
  const sinR = Math.sin(isEllipse ? (edge.rotation ?? 0) : 0);
  const angleOf = (p: readonly number[]): number => {
    const dx = p[0] - xc;
    const dy = p[1] - yc;
    return Math.atan2((dy * cosR - dx * sinR) / b, (dx * cosR + dy * sinR) / a);
  };
  const turn = 2 * Math.PI;
  const t0 = angleOf(start);
  let span = angleOf(end) - t0;
  if (span <= 1e-10) span += turn;
  const tx = Math.atan2(-b * sinR, a * cosR);
  const ty = Math.atan2(b * cosR, a * sinR);
  return [tx, tx + Math.PI, ty, ty + Math.PI]
    .filter((t) => (((t - t0) % turn) + turn) % turn < span)
    .map((t) => {
      const u = a * Math.cos(t);
      const v = b * Math.sin(t);
      return [xc + u * cosR - v * sinR, yc + u * sinR + v * cosR];
    });
}

/** Area of a polygon minus its holes. */
export function polygonWithHolesArea(
  polygon: ReadonlyArray<readonly [number, number]>,
  holes: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = []
): number {
  const holeArea = holes.reduce((sum, h) => sum + Math.abs(polygonSignedArea(h)), 0);
  return Math.max(0, Math.abs(polygonSignedArea(polygon)) - holeArea);
}

/** Test whether `(x, y)` lies in a closed polygon and not in the interior of a hole. */
export function pointInPolygonWithHoles(
  x: number,
  y: number,
  polygon: ReadonlyArray<readonly [number, number]>,
  holes: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = []
): boolean {
  if (!pointInPolygon2D(x, y, polygon) && !pointOnPolygonBoundary(x, y, polygon)) return false;
  return !holes.some((h) => pointInPolygon2D(x, y, h) && !pointOnPolygonBoundary(x, y, h));
}

/** Determinant of a `3 × 3` matrix. */
export function determinant3(m: readonly (readonly number[])[]): number {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

/** Image of a point under an affine map. */
export function applyAffine(map: PDEAffineMap, p: readonly number[]): number[] {
  return map.matrix.map((row, i) => row.reduce((s, m, j) => s + m * p[j], map.offset[i]));
}

/** Inverse image of a point under an affine map (Cramer's rule). */
export function applyAffineInverse(map: PDEAffineMap, p: readonly number[]): number[] {
  const rhs = p.map((x, i) => x - map.offset[i]);
  const det = determinant3(map.matrix);
  return [0, 1, 2].map(
    (col) =>
      determinant3(
        map.matrix.map((row, i) => row.map((value, j) => (j === col ? rhs[i] : value)))
      ) / det
  );
}

/** Exact volume of a cell primitive. */
export function primitiveVolume(
  prim: PDECellPrimitive,
  vertices: ReadonlyArray<ReadonlyArray<number>>
): number {
  switch (prim.kind) {
    case 'cuboid':
      return (prim.x[1] - prim.x[0]) * (prim.y[1] - prim.y[0]) * (prim.z[1] - prim.z[0]);
    case 'cylinder': {
      const inner = prim.innerRadius ?? 0;
      return Math.PI * (prim.radius * prim.radius - inner * inner) * (prim.z[1] - prim.z[0]);
    }
    case 'sphere':
      return (4 / 3) * Math.PI * (prim.radius ** 3 - (prim.innerRadius ?? 0) ** 3);
    case 'extrusion':
      return polygonWithHolesArea(prim.polygon, prim.holes) * (prim.z[1] - prim.z[0]);
    case 'polyhedron':
      return closedSurfaceVolume(vertices, prim.triangles);
    case 'revolution':
      return prim.volume;
    case 'affine':
      return Math.abs(determinant3(prim.map.matrix)) * primitiveVolume(prim.base, vertices);
  }
}

/** Test whether a point lies in a closed cell primitive. */
export function primitiveContains(
  prim: PDECellPrimitive,
  p: readonly number[],
  vertices: ReadonlyArray<ReadonlyArray<number>>
): boolean {
  const eps = 1e-10;
  const [x, y, z] = p;
  const within = (v: number, [lo, hi]: readonly [number, number]): boolean =>
    v >= lo - eps && v <= hi + eps;
  switch (prim.kind) {
    case 'cuboid':
      return within(x, prim.x) && within(y, prim.y) && within(z, prim.z);
    case 'cylinder': {
      const r = Math.hypot(x - prim.center[0], y - prim.center[1]);
      return r <= prim.radius + eps && r >= (prim.innerRadius ?? 0) - eps && within(z, prim.z);
    }
    case 'sphere': {
      const r = Math.hypot(x - prim.center[0], y - prim.center[1], z - prim.center[2]);
      return r <= prim.radius + eps && r >= (prim.innerRadius ?? 0) - eps;
    }
    case 'extrusion':
      return within(z, prim.z) && pointInPolygonWithHoles(x, y, prim.polygon, prim.holes);
    case 'polyhedron':
      return pointInClosedSurface3D(p, vertices, prim.triangles);
    case 'revolution': {
      let theta = Math.atan2(y, x);
      if (theta < -eps) theta += 2 * Math.PI;
      const r = Math.hypot(x, y);
      return (
        (theta <= prim.angle + eps || r <= eps) &&
        pointInPolygonWithHoles(r, z, prim.polygon, prim.holes)
      );
    }
    case 'affine':
      return primitiveContains(prim.base, applyAffineInverse(prim.map, p), vertices);
  }
}

/**
 * Abstract base geometry representation for 2-D and 3-D finite-element domains
 * (mirrors MATLAB `fegeometry` / `AnalyticGeometry` / `DiscreteGeometry`).
 */
export class PDEGeometry {
  /** Spatial dimension (`2` or `3`). */
  readonly Dimension: PDEDimension;
  /** Vertex coordinates (`nVertices × Dimension`). */
  readonly Vertices: number[][];
  /** Topological edges (1-based IDs). */
  readonly Edges: PDEGeometryEdge[];
  /** Topological faces (1-based IDs). */
  readonly Faces: PDEGeometryFace[];
  /** Topological 3-D cells (1-based IDs; empty for 2-D geometry). */
  readonly Cells: PDEGeometryCell[];
  /** Optional MATLAB 2-D decomposed geometry matrix `dl`. */
  readonly DecomposedMatrix?: number[][];
  /** Optional embedded mesh connectivity (1-based vertex indices). */
  readonly SourceElements?: number[][];
  /** Optional subdomain ID per source element. */
  readonly SourceElementRegions?: number[];

  /** Construct a {@link PDEGeometry} from validated topological data. */
  constructor(data: PDEGeometryData) {
    this.Dimension = data.dimension;
    this.Vertices = data.vertices.map((v) => v.slice());
    this.Edges = data.edges.map((e) => ({ ...e, faces: e.faces.slice() }));
    this.Faces = data.faces.map((f) => ({
      ...f,
      edges: f.edges.slice(),
      cells: f.cells.slice(),
      polygon: f.polygon ? f.polygon.map((p) => [p[0], p[1]] as [number, number]) : undefined,
      holes: f.holes
        ? f.holes.map((h) => h.map((p) => [p[0], p[1]] as [number, number]))
        : undefined,
      triangles: f.triangles
        ? f.triangles.map((t) => [t[0], t[1], t[2]] as [number, number, number])
        : undefined,
    }));
    this.Cells = data.cells.map((c) => ({
      ...c,
      faces: c.faces.slice(),
      edges: c.edges.slice(),
      bbox: [
        [c.bbox[0][0], c.bbox[0][1]],
        [c.bbox[1][0], c.bbox[1][1]],
        [c.bbox[2][0], c.bbox[2][1]],
      ],
    }));
    this.DecomposedMatrix = data.decomposedMatrix
      ? data.decomposedMatrix.map((r) => r.slice())
      : undefined;
    this.SourceElements = data.sourceElements
      ? data.sourceElements.map((e) => e.slice())
      : undefined;
    this.SourceElementRegions = data.sourceElementRegions
      ? data.sourceElementRegions.slice()
      : undefined;
  }

  /** Number of 3-D cells (`0` for 2-D geometries). */
  get NumCells(): number {
    return this.Cells.filter((c) => !c.isVoid).length;
  }

  /** Number of faces (2-D subdomains or 3-D boundary faces). */
  get NumFaces(): number {
    return this.Faces.length;
  }

  /** Number of geometric edges. */
  get NumEdges(): number {
    return this.Edges.length;
  }

  /** Number of geometric vertices. */
  get NumVertices(): number {
    return this.Vertices.length;
  }

  /** Compute axis-aligned bounding box `[[xmin, xmax], [ymin, ymax], (zmin, zmax)?]`. */
  bounds(): Array<[number, number]> {
    const dim = this.Dimension;
    const mins = new Array<number>(dim).fill(Infinity);
    const maxs = new Array<number>(dim).fill(-Infinity);
    for (const v of this.Vertices) {
      for (let d = 0; d < dim; d++) {
        if (v[d] < mins[d]) mins[d] = v[d];
        if (v[d] > maxs[d]) maxs[d] = v[d];
      }
    }
    // Include the extreme points that curved edges have between their end points
    for (const e of dim === 2 ? this.Edges : []) {
      const start = this.Vertices[e.startVertex - 1];
      const end = this.Vertices[e.endVertex - 1];
      if (e.curveType === 'line' || !start || !end) continue;
      for (const p of conicArcExtremes(e, start, end)) {
        for (let d = 0; d < 2; d++) {
          if (p[d] < mins[d]) mins[d] = p[d];
          if (p[d] > maxs[d]) maxs[d] = p[d];
        }
      }
    }
    for (const c of this.Cells) {
      for (let d = 0; d < dim; d++) {
        if (c.bbox[d][0] < mins[d]) mins[d] = c.bbox[d][0];
        if (c.bbox[d][1] > maxs[d]) maxs[d] = c.bbox[d][1];
      }
    }
    return Array.from({ length: dim }, (_, d) => [mins[d], maxs[d]]);
  }

  /**
   * Compute total area or area of specific 1-based face ID(s).
   * In 2-D, returns domain area; in 3-D, returns surface area.
   */
  area(faceID?: number | number[]): number {
    if (faceID === undefined) {
      let total = 0;
      for (const f of this.Faces) total += f.faceArea;
      return total;
    }
    const ids = Array.isArray(faceID) ? faceID : [faceID];
    let total = 0;
    for (const id of ids) {
      const f = this.Faces.find((face) => face.id === id);
      if (!f) throw new RangeError(`PDEGeometry.area: face ID ${id} does not exist`);
      total += f.faceArea;
    }
    return total;
  }

  /** Compute 3-D volume of the geometry or specified cell ID(s) (`0` in 2-D). */
  volume(cellID?: number | number[]): number {
    if (this.Dimension === 2) return 0;
    const cells =
      cellID === undefined
        ? this.Cells
        : (Array.isArray(cellID) ? cellID : [cellID]).map((id) => {
            const c = this.Cells.find((cell) => cell.id === id);
            if (!c) throw new RangeError(`PDEGeometry.volume: cell ID ${id} does not exist`);
            return c;
          });
    let total = 0;
    for (const c of cells) {
      const sign = c.isVoid ? -1 : 1;
      total += sign * primitiveVolume(c.primitive ?? this.facetedCell(c), this.Vertices);
    }
    return Math.max(0, total);
  }

  /** Return sorted 1-based face IDs bounding the given 3-D cell ID(s). */
  cellFaces(cellID: number | number[]): number[] {
    const ids = Array.isArray(cellID) ? cellID : [cellID];
    const set = new Set<number>();
    for (const id of ids) {
      const c = this.Cells.find((cell) => cell.id === id);
      if (!c) throw new RangeError(`cellFaces: cell ID ${id} does not exist`);
      for (const fid of c.faces) set.add(fid);
    }
    return [...set].sort((a, b) => a - b);
  }

  /** Return sorted 1-based edge IDs belonging to the given cell ID(s) (or 2-D face IDs). */
  cellEdges(cellID: number | number[]): number[] {
    const ids = Array.isArray(cellID) ? cellID : [cellID];
    const set = new Set<number>();
    if (this.Dimension === 2) {
      return this.faceEdges(ids);
    }
    for (const id of ids) {
      const c = this.Cells.find((cell) => cell.id === id);
      if (!c) throw new RangeError(`cellEdges: cell ID ${id} does not exist`);
      for (const eid of c.edges) set.add(eid);
    }
    return [...set].sort((a, b) => a - b);
  }

  /** Return sorted 1-based edge IDs bounding the given face ID(s). */
  faceEdges(faceID: number | number[]): number[] {
    const ids = Array.isArray(faceID) ? faceID : [faceID];
    const set = new Set<number>();
    for (const id of ids) {
      const f = this.Faces.find((face) => face.id === id);
      if (!f) throw new RangeError(`faceEdges: face ID ${id} does not exist`);
      for (const eid of f.edges) set.add(eid);
    }
    return [...set].sort((a, b) => a - b);
  }

  /** Return sorted 1-based face IDs adjacent to the given edge ID(s). */
  facesAttachedToEdges(edgeID: number | number[]): number[] {
    const ids = Array.isArray(edgeID) ? edgeID : [edgeID];
    const set = new Set<number>();
    for (const id of ids) {
      const e = this.Edges.find((edge) => edge.id === id);
      if (!e) throw new RangeError(`facesAttachedToEdges: edge ID ${id} does not exist`);
      for (const fid of e.faces) {
        if (fid > 0) set.add(fid);
      }
      if (e.leftFace > 0) set.add(e.leftFace);
      if (e.rightFace > 0) set.add(e.rightFace);
    }
    return [...set].sort((a, b) => a - b);
  }

  /**
   * Locate the 1-based cell ID (3-D) or face/subdomain ID (2-D) containing point `p`.
   * Returns `0` when `p` lies outside the domain, or `NaN` when any coordinate is non-finite.
   */
  findCellPoint(p: readonly number[]): number {
    for (let d = 0; d < this.Dimension; d++) {
      if (!Number.isFinite(p[d])) return NaN;
    }
    if (this.Dimension === 2) {
      const x = p[0];
      const y = p[1];
      for (const f of this.Faces) {
        if (this.pointInFace2D(x, y, f)) return f.id;
      }
      return 0;
    }
    // 3-D: check void cells first so cavities exclude points
    for (const c of this.Cells) {
      if (c.isVoid && this.pointInCell3D(p, c)) return 0;
    }
    for (const c of this.Cells) {
      if (!c.isVoid && this.pointInCell3D(p, c)) return c.id;
    }
    return 0;
  }

  /** Test whether point `p` lies inside the geometry domain. */
  containsPoint(p: readonly number[]): boolean {
    const id = this.findCellPoint(p);
    return Number.isFinite(id) && id > 0;
  }

  /** Test whether 2-D point `(x, y)` lies inside face `f` (excluding holes). */
  private pointInFace2D(x: number, y: number, f: PDEGeometryFace): boolean {
    if (f.polygon && f.polygon.length >= 3) {
      const inOuter = pointInPolygon2D(x, y, f.polygon) || pointOnPolygonBoundary(x, y, f.polygon);
      if (!inOuter) return false;
      if (f.holes) {
        for (const h of f.holes) {
          if (pointInPolygon2D(x, y, h) && !pointOnPolygonBoundary(x, y, h)) return false;
        }
      }
      return true;
    }
    return false;
  }

  /** Test whether 3-D point `p` lies inside cell `c`. */
  private pointInCell3D(p: readonly number[], c: PDEGeometryCell): boolean {
    const [x, y, z] = p;
    const [[xmin, xmax], [ymin, ymax], [zmin, zmax]] = c.bbox;
    const eps = 1e-10;
    if (
      x < xmin - eps ||
      x > xmax + eps ||
      y < ymin - eps ||
      y > ymax + eps ||
      z < zmin - eps ||
      z > zmax + eps
    ) {
      return false;
    }
    const prim = c.primitive ?? this.facetedCell(c);
    if (prim.kind === 'polyhedron' && prim.triangles.length === 0) return true;
    return primitiveContains(prim, p, this.Vertices);
  }

  /** The surface triangles of all faces of a cell that has no primitive. */
  private facetedCell(c: PDEGeometryCell): PDECellPrimitive {
    const faces = this.Faces.filter((f) => c.faces.includes(f.id));
    return { kind: 'polyhedron', triangles: faces.flatMap((f) => f.triangles ?? []) };
  }

  /** Create a shallow-immutable data snapshot for functional geometry transformations. */
  toData(): PDEGeometryData {
    return {
      dimension: this.Dimension,
      vertices: this.Vertices.map((v) => v.slice()),
      edges: this.Edges.map((e) => ({ ...e, faces: e.faces.slice() })),
      faces: this.Faces.map((f) => ({
        ...f,
        edges: f.edges.slice(),
        cells: f.cells.slice(),
        polygon: f.polygon ? f.polygon.map((p) => [p[0], p[1]] as [number, number]) : undefined,
        holes: f.holes
          ? f.holes.map((h) => h.map((p) => [p[0], p[1]] as [number, number]))
          : undefined,
        triangles: f.triangles
          ? f.triangles.map((t) => [t[0], t[1], t[2]] as [number, number, number])
          : undefined,
      })),
      cells: this.Cells.map((c) => ({
        ...c,
        faces: c.faces.slice(),
        edges: c.edges.slice(),
        bbox: [
          [c.bbox[0][0], c.bbox[0][1]],
          [c.bbox[1][0], c.bbox[1][1]],
          [c.bbox[2][0], c.bbox[2][1]],
        ],
      })),
      decomposedMatrix: this.DecomposedMatrix
        ? this.DecomposedMatrix.map((r) => r.slice())
        : undefined,
      sourceElements: this.SourceElements ? this.SourceElements.map((e) => e.slice()) : undefined,
      sourceElementRegions: this.SourceElementRegions
        ? this.SourceElementRegions.slice()
        : undefined,
    };
  }
}

/** Check if 2-D point `(x, y)` lies on any segment of a polygon loop within tolerance. */
export function pointOnPolygonBoundary(
  x: number,
  y: number,
  poly: ReadonlyArray<readonly [number, number]>,
  tol = 1e-9
): boolean {
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % n];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-24) continue;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / lenSq));
    const px = x1 + t * dx;
    const py = y1 + t * dy;
    if (Math.hypot(x - px, y - py) <= tol) return true;
  }
  return false;
}

/**
 * Analytic 2-D or 3-D geometry constructed from CSG `dl` edge matrices or
 * analytical solid primitives (cuboid, cylinder, sphere).
 */
export class AnalyticGeometry extends PDEGeometry {
  /** Runtime kind tag. */
  readonly kind = 'AnalyticGeometry' as const;

  /** Construct an {@link AnalyticGeometry}. */
  constructor(data: PDEGeometryData) {
    super(data);
  }
}

/**
 * Discrete 2-D or 3-D geometry constructed from mesh nodes/elements, STL/OBJ
 * boundary facets, or extrusion/boolean operations.
 */
export class DiscreteGeometry extends PDEGeometry {
  /** Runtime kind tag. */
  readonly kind = 'DiscreteGeometry' as const;

  /** Construct a {@link DiscreteGeometry}. */
  constructor(data: PDEGeometryData) {
    super(data);
  }
}

/** Sample a 2-D `dl` edge segment into a polyline (2 points for line, `nArc` points for arc/ellipse). */
export function sampleDLEdge(
  dl: readonly (readonly number[])[],
  colIdx: number,
  nArc = 16
): Array<[number, number]> {
  const kind = dl[0][colIdx];
  const x1 = dl[1][colIdx];
  const x2 = dl[2][colIdx];
  const y1 = dl[3][colIdx];
  const y2 = dl[4][colIdx];
  if (kind === 2) {
    return [
      [x1, y1],
      [x2, y2],
    ];
  }
  const xc = dl[7]?.[colIdx] ?? 0;
  const yc = dl[8]?.[colIdx] ?? 0;
  const a = dl[9]?.[colIdx] ?? Math.hypot(x1 - xc, y1 - yc);
  const b = kind === 4 ? (dl[10]?.[colIdx] ?? a) : a;
  const rot = kind === 4 ? (dl[11]?.[colIdx] ?? 0) : 0;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  const toLocalAngle = (x: number, y: number): number => {
    const dx = x - xc;
    const dy = y - yc;
    const lx = (dx * cosR + dy * sinR) / a;
    const ly = (-dx * sinR + dy * cosR) / b;
    return Math.atan2(ly, lx);
  };
  const a0 = toLocalAngle(x1, y1);
  let a1 = toLocalAngle(x2, y2);
  if (a1 <= a0 + 1e-10) a1 += 2 * Math.PI;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= nArc; i++) {
    const t = a0 + (i / nArc) * (a1 - a0);
    const ex = a * Math.cos(t);
    const ey = b * Math.sin(t);
    pts.push([xc + ex * cosR - ey * sinR, yc + ex * sinR + ey * cosR]);
  }
  return pts;
}

/**
 * Reconstruct exact topological vertices, edges, and polygonal/curved face loops
 * from a MATLAB 2-D decomposed geometry matrix `dl`.
 */
export function buildAnalyticGeometryFromDL(dl: number[][]): AnalyticGeometry {
  if (!Array.isArray(dl) || dl.length < 7 || !Array.isArray(dl[0]) || dl[0].length === 0) {
    throw new TypeError(
      'geometryFromEdges: dl must be a non-empty decomposed geometry matrix (>= 7 rows)'
    );
  }
  const nEdges = dl[0].length;
  const vertices: number[][] = [];
  const vertexMap = new Map<string, number>();

  const getVertex = (x: number, y: number): number => {
    const key = `${Math.round(x * 1e7)},${Math.round(y * 1e7)}`;
    const existing = vertexMap.get(key);
    if (existing !== undefined) return existing;
    const id = vertices.length + 1;
    vertices.push([x, y]);
    vertexMap.set(key, id);
    return id;
  };

  const edges: PDEGeometryEdge[] = [];
  const faceEdgeMap = new Map<number, number[]>();

  for (let i = 0; i < nEdges; i++) {
    const kind = dl[0][i];
    const x1 = dl[1][i];
    const x2 = dl[2][i];
    const y1 = dl[3][i];
    const y2 = dl[4][i];
    const leftFace = Math.round(dl[5][i]);
    const rightFace = Math.round(dl[6][i]);
    const v1 = getVertex(x1, y1);
    const v2 = getVertex(x2, y2);
    const attached: number[] = [];
    if (leftFace > 0) attached.push(leftFace);
    if (rightFace > 0 && rightFace !== leftFace) attached.push(rightFace);

    const curveType: 'line' | 'arc' | 'ellipse' =
      kind === 1 ? 'arc' : kind === 4 ? 'ellipse' : 'line';

    edges.push({
      id: i + 1,
      curveType,
      startVertex: v1,
      endVertex: v2,
      leftFace,
      rightFace,
      faces: attached,
      center: kind === 1 || kind === 4 ? [dl[7]?.[i] ?? 0, dl[8]?.[i] ?? 0] : undefined,
      radius: kind === 1 || kind === 4 ? (dl[9]?.[i] ?? 0) : undefined,
      radiusB: kind === 4 ? (dl[10]?.[i] ?? dl[9]?.[i] ?? 0) : undefined,
      rotation: kind === 4 ? (dl[11]?.[i] ?? 0) : undefined,
    });

    for (const fid of attached) {
      if (!faceEdgeMap.has(fid)) faceEdgeMap.set(fid, []);
      faceEdgeMap.get(fid)!.push(i + 1);
    }
  }

  // Reconstruct outer loop and hole loops for each 2-D face
  const faceIds = [...faceEdgeMap.keys()].sort((a, b) => a - b);
  const faces: PDEGeometryFace[] = [];

  for (const fid of faceIds) {
    const fEdgeIds = faceEdgeMap.get(fid) ?? [];
    // Collect oriented polylines (interior on LEFT -> CCW for outer loop, CW for holes)
    const chains: Array<Array<[number, number]>> = [];
    for (const eid of fEdgeIds) {
      const idx = eid - 1;
      const pts = sampleDLEdge(dl, idx, 24);
      if (dl[5][idx] === fid) {
        chains.push(pts);
      } else {
        chains.push(pts.slice().reverse());
      }
    }

    // Stitch chains into closed loops
    const loops: Array<Array<[number, number]>> = [];
    const used = new Array<boolean>(chains.length).fill(false);
    for (let start = 0; start < chains.length; start++) {
      if (used[start]) continue;
      used[start] = true;
      const loop: Array<[number, number]> = chains[start].slice();
      let progressed = true;
      while (progressed) {
        progressed = false;
        const tail = loop[loop.length - 1];
        const head = loop[0];
        if (loop.length >= 3 && Math.hypot(tail[0] - head[0], tail[1] - head[1]) < 1e-6) {
          loop.pop();
          break;
        }
        for (let j = 0; j < chains.length; j++) {
          if (used[j]) continue;
          const ch = chains[j];
          if (Math.hypot(tail[0] - ch[0][0], tail[1] - ch[0][1]) < 1e-5) {
            used[j] = true;
            for (let k = 1; k < ch.length; k++) loop.push(ch[k]);
            progressed = true;
            break;
          }
        }
      }
      if (loop.length >= 3) loops.push(loop);
    }

    // Classify loops by signed area: largest positive area is outer boundary; negative are holes
    let outer: Array<[number, number]> = [];
    let outerArea = -Infinity;
    const holes: Array<Array<[number, number]>> = [];
    for (const lp of loops) {
      const sa = polygonSignedArea(lp);
      if (sa > outerArea) {
        if (outer.length > 0) holes.push(outer);
        outer = lp;
        outerArea = sa;
      } else {
        holes.push(lp);
      }
    }
    let exactArea = Math.abs(polygonSignedArea(outer));
    for (const h of holes) exactArea -= Math.abs(polygonSignedArea(h));

    // If all edges are circular arcs of a single circle, compute exact analytic circle area!
    const exactArcArea = computeExact2DFaceArea(dl, fEdgeIds, fid);
    if (exactArcArea !== null) exactArea = exactArcArea;

    faces.push({
      id: fid,
      edges: fEdgeIds.sort((a, b) => a - b),
      polygon: outer,
      holes: holes.length > 0 ? holes : undefined,
      cells: [],
      faceArea: Math.max(0, exactArea),
    });
  }

  return new AnalyticGeometry({
    dimension: 2,
    vertices,
    edges,
    faces,
    cells: [],
    decomposedMatrix: dl,
  });
}

/**
 * Exact Green's theorem area for a 2-D face bounded by line segments, circular
 * arcs, and elliptical arcs: `A = 1/2 ∮ (x dy - y dx)`.
 */
function computeExact2DFaceArea(
  dl: readonly (readonly number[])[],
  edgeIds: readonly number[],
  faceId: number
): number | null {
  let area = 0;
  for (const eid of edgeIds) {
    const i = eid - 1;
    const sign = dl[5][i] === faceId ? 1 : -1;
    const kind = dl[0][i];
    const x1 = dl[1][i];
    const x2 = dl[2][i];
    const y1 = dl[3][i];
    const y2 = dl[4][i];
    if (kind === 2) {
      area += sign * 0.5 * (x1 * y2 - x2 * y1);
    } else if (kind === 1) {
      const xc = dl[7]?.[i] ?? 0;
      const yc = dl[8]?.[i] ?? 0;
      const r = dl[9]?.[i] ?? Math.hypot(x1 - xc, y1 - yc);
      const a0 = Math.atan2(y1 - yc, x1 - xc);
      let a1 = Math.atan2(y2 - yc, x2 - xc);
      if (a1 <= a0 + 1e-10) a1 += 2 * Math.PI;
      const dTheta = a1 - a0;
      // 1/2 ∫ (x dy - y dx) along arc (xc + r cos t, yc + r sin t)
      const integral =
        0.5 *
        (r * r * dTheta +
          xc * r * (Math.sin(a1) - Math.sin(a0)) -
          yc * r * (Math.cos(a1) - Math.cos(a0)));
      area += sign * integral;
    } else if (kind === 4) {
      const xc = dl[7]?.[i] ?? 0;
      const yc = dl[8]?.[i] ?? 0;
      const a = dl[9]?.[i] ?? 1;
      const b = dl[10]?.[i] ?? a;
      const rot = dl[11]?.[i] ?? 0;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      const toAng = (x: number, y: number): number => {
        const dx = x - xc;
        const dy = y - yc;
        return Math.atan2((-dx * sinR + dy * cosR) / b, (dx * cosR + dy * sinR) / a);
      };
      const a0 = toAng(x1, y1);
      let a1 = toAng(x2, y2);
      if (a1 <= a0 + 1e-10) a1 += 2 * Math.PI;
      const dTheta = a1 - a0;
      // Exact integral for rotated ellipse arc
      const rx1 = x1 - xc;
      const ry1 = y1 - yc;
      const rx2 = x2 - xc;
      const ry2 = y2 - yc;
      const integral = 0.5 * (a * b * dTheta + xc * (ry2 - ry1) - yc * (rx2 - rx1));
      area += sign * integral;
    } else {
      return null;
    }
  }
  return Math.abs(area);
}

/** Structural view of a `BoundaryMeshRegion` accepted by mesh generators. */
export interface BoundaryMeshRegionView {
  /** Runtime kind tag. */
  readonly kind: 'BoundaryMeshRegion';
  /** Convert the boundary mesh region to a {@link DiscreteGeometry}. */
  toGeometry(): DiscreteGeometry;
}

/** Runtime guard checking whether a value is a `BoundaryMeshRegion`-compatible object. */
export function isBoundaryMeshRegionView(x: unknown): x is BoundaryMeshRegionView {
  return (
    typeof x === 'object' &&
    x !== null &&
    'kind' in x &&
    x.kind === 'BoundaryMeshRegion' &&
    'toGeometry' in x &&
    typeof x.toGeometry === 'function'
  );
}
