/**
 * Finite-element mesh representation ({@link FEMesh}) for 2-D triangular (P1/P2)
 * and 3-D tetrahedral (P1/P2) meshes, following MATLAB PDE Toolbox conventions.
 *
 * - `Nodes` is `Dimension × NumNodes` (`Nodes[0]` = x, `Nodes[1]` = y, `Nodes[2]` = z).
 * - `Elements` is `NodesPerElement × NumElements` with **1-based** node IDs.
 * - `ElementRegions` stores the 1-based subdomain (face in 2-D, cell in 3-D) ID per element.
 * - `BoundaryEdges` (2-D) and `BoundaryFaces` (3-D) store 1-based boundary entity connectivity.
 *
 * @packageDocumentation
 */

import type { PDEDimension, PDEGeometricOrder, PDEInitMeshResult } from '../pde-core/types.js';
import { triangleArea3D } from '../pde-geometry/geometry-base.js';

/** 2-D boundary edge element in an {@link FEMesh}. */
export interface FEMeshBoundaryEdge {
  /** 1-based start node ID. */
  readonly n1: number;
  /** 1-based end node ID. */
  readonly n2: number;
  /** Optional 1-based quadratic midpoint node ID (P2 only). */
  readonly mid?: number;
  /** 1-based geometric edge ID. */
  readonly edgeID: number;
  /** Parameter of `n1` on the geometric edge, from `0` at its start to `1` at its end. */
  readonly s1?: number;
  /** Parameter of `n2` on the geometric edge. */
  readonly s2?: number;
  /** 1-based face/subdomain ID on the left side (`0` if exterior). */
  readonly leftFace: number;
  /** 1-based face/subdomain ID on the right side (`0` if exterior). */
  readonly rightFace: number;
}

/** 3-D boundary triangle face element in an {@link FEMesh}. */
export interface FEMeshBoundaryFace {
  /** 1-based corner node IDs (oriented outward). */
  readonly nodes: [number, number, number];
  /** Optional 1-based quadratic edge midpoint node IDs `[m01, m12, m20]` (P2 only). */
  readonly midNodes?: [number, number, number];
  /** 1-based geometric face ID. */
  readonly faceID: number;
  /** 1-based cell ID adjacent to this boundary face. */
  readonly cellID: number;
}

/** Construction payload for {@link FEMesh}. */
export interface FEMeshData {
  /** Spatial dimension (`2` or `3`). */
  dimension: PDEDimension;
  /** Node coordinate array `Dimension × NumNodes`. */
  nodes: number[][];
  /** Element connectivity `NodesPerElement × NumElements` (1-based node IDs). */
  elements: number[][];
  /** Element polynomial order (`'linear'` or `'quadratic'`). */
  geometricOrder: PDEGeometricOrder;
  /** Target maximum element size. */
  maxElementSize: number;
  /** Target minimum element size. */
  minElementSize: number;
  /** 1-based subdomain ID per element (length `NumElements`). */
  elementRegions: number[];
  /** 2-D boundary edge elements. */
  boundaryEdges?: FEMeshBoundaryEdge[];
  /** 3-D boundary face elements. */
  boundaryFaces?: FEMeshBoundaryFace[];
  /** Map from 1-based geometric vertex ID to 1-based mesh node ID. */
  vertexNodes?: Map<number, number>;
  /** Map from 1-based geometric edge ID to 1-based mesh node IDs (for 3-D edge BCs). */
  edgeNodes3D?: Map<number, number[]>;
}

/** Compute 2-D triangle signed area (positive for CCW). */
export function triSignedArea2D(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  return 0.5 * ((x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0));
}

/** Compute 3-D tetrahedron signed volume (positive for right-handed orientation). */
export function tetSignedVolume3D(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  d: readonly number[]
): number {
  const bx = b[0] - a[0];
  const by = b[1] - a[1];
  const bz = b[2] - a[2];
  const cx = c[0] - a[0];
  const cy = c[1] - a[1];
  const cz = c[2] - a[2];
  const dx = d[0] - a[0];
  const dy = d[1] - a[1];
  const dz = d[2] - a[2];
  const det = bx * (cy * dz - cz * dy) - by * (cx * dz - cz * dx) + bz * (cx * dy - cy * dx);
  return det / 6;
}

/** Triangle aspect-ratio quality metric in `(0, 1]` (`1` = equilateral). */
export function triangleQuality2D(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const area = triSignedArea2D(x0, y0, x1, y1, x2, y2);
  if (area <= 0) return 0;
  const s0 = (x1 - x0) ** 2 + (y1 - y0) ** 2;
  const s1 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  const s2 = (x0 - x2) ** 2 + (y0 - y2) ** 2;
  const denom = s0 + s1 + s2;
  return denom > 0 ? (4 * Math.sqrt(3) * area) / denom : 0;
}

/** Tetrahedron quality metric in `(0, 1]` (`1` = regular tetrahedron). */
export function tetrahedronQuality3D(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  d: readonly number[]
): number {
  const vol = tetSignedVolume3D(a, b, c, d);
  if (vol <= 0) return 0;
  const edges = [
    [a, b],
    [a, c],
    [a, d],
    [b, c],
    [b, d],
    [c, d],
  ];
  let sumSq = 0;
  for (const [p, q] of edges) {
    sumSq += (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
  }
  const rms = Math.sqrt(sumSq / 6);
  return rms > 0 ? (6 * Math.sqrt(2) * vol) / (rms * rms * rms) : 0;
}

/**
 * Finite-element mesh class (mirrors MATLAB `FEMesh`).
 *
 * Stores nodal coordinates, element connectivity (P1/P2 triangles in 2-D,
 * P1/P2 tetrahedra in 3-D), subdomain tags, and geometric boundary associations.
 */
export class FEMesh {
  /** Runtime kind tag. */
  readonly kind = 'FEMesh' as const;
  /** Spatial dimension (`2` or `3`). */
  readonly Dimension: PDEDimension;
  /** Nodal coordinates (`Dimension × NumNodes`). */
  readonly Nodes: number[][];
  /** Element node indices (`NodesPerElement × NumElements`, 1-based). */
  readonly Elements: number[][];
  /** Polynomial element order (`'linear'` or `'quadratic'`). */
  readonly GeometricOrder: PDEGeometricOrder;
  /** Maximum element size target. */
  readonly MaxElementSize: number;
  /** Minimum element size target. */
  readonly MinElementSize: number;
  /** 1-based subdomain ID per element. */
  readonly ElementRegions: number[];
  /** 2-D boundary edge records. */
  readonly BoundaryEdges: FEMeshBoundaryEdge[];
  /** 3-D boundary face records. */
  readonly BoundaryFaces: FEMeshBoundaryFace[];
  /** 1-based geometric vertex ID -> 1-based mesh node ID. */
  readonly VertexNodes: Map<number, number>;
  /** 1-based geometric edge ID -> 1-based mesh node IDs (3-D meshes). */
  readonly EdgeNodes3D: Map<number, number[]>;

  /** Construct an {@link FEMesh} from validated mesh data. */
  constructor(data: FEMeshData) {
    this.Dimension = data.dimension;
    this.Nodes = data.nodes.map((row) => row.slice());
    this.Elements = data.elements.map((row) => row.slice());
    this.GeometricOrder = data.geometricOrder;
    this.MaxElementSize = data.maxElementSize;
    this.MinElementSize = data.minElementSize;
    this.ElementRegions = data.elementRegions.slice();
    this.BoundaryEdges = data.boundaryEdges ? data.boundaryEdges.map((e) => ({ ...e })) : [];
    this.BoundaryFaces = data.boundaryFaces
      ? data.boundaryFaces.map((f) => ({
          ...f,
          nodes: [f.nodes[0], f.nodes[1], f.nodes[2]],
          midNodes: f.midNodes ? [f.midNodes[0], f.midNodes[1], f.midNodes[2]] : undefined,
        }))
      : [];
    this.VertexNodes = new Map(data.vertexNodes ?? []);
    this.EdgeNodes3D = new Map([...(data.edgeNodes3D ?? [])].map(([k, v]) => [k, v.slice()]));
  }

  /** Total number of mesh nodes. */
  get NumNodes(): number {
    return this.Nodes[0]?.length ?? 0;
  }

  /** Total number of mesh elements. */
  get NumElements(): number {
    return this.Elements[0]?.length ?? 0;
  }

  /** Number of nodes per element (`3`/`6` in 2-D, `4`/`10` in 3-D). */
  get NodesPerElement(): number {
    return this.Elements.length;
  }

  /** Coordinate tuple for a 1-based node ID. */
  nodeCoords(nodeId1: number): number[] {
    const idx = nodeId1 - 1;
    if (this.Dimension === 2) return [this.Nodes[0][idx], this.Nodes[1][idx]];
    return [this.Nodes[0][idx], this.Nodes[1][idx], this.Nodes[2][idx]];
  }

  /** 1-based node IDs of element `elemId1` (1-based). */
  elementNodeIds(elemId1: number): number[] {
    const col = elemId1 - 1;
    const out = new Array<number>(this.Elements.length);
    for (let r = 0; r < this.Elements.length; r++) out[r] = this.Elements[r][col];
    return out;
  }

  /** Compute axis-aligned mesh bounding box. */
  bounds(): Array<[number, number]> {
    const n = this.NumNodes;
    const out: Array<[number, number]> = [];
    for (let d = 0; d < this.Dimension; d++) {
      let lo = Infinity;
      let hi = -Infinity;
      const row = this.Nodes[d];
      for (let i = 0; i < n; i++) {
        if (row[i] < lo) lo = row[i];
        if (row[i] > hi) hi = row[i];
      }
      out.push([lo, hi]);
    }
    return out;
  }

  /** Compute total 2-D mesh area (or 3-D boundary surface area). */
  area(): number {
    const nt = this.NumElements;
    if (this.Dimension === 2) {
      let total = 0;
      const [xs, ys] = this.Nodes;
      const [e0, e1, e2] = this.Elements;
      for (let e = 0; e < nt; e++) {
        const i0 = e0[e] - 1;
        const i1 = e1[e] - 1;
        const i2 = e2[e] - 1;
        total += Math.abs(triSignedArea2D(xs[i0], ys[i0], xs[i1], ys[i1], xs[i2], ys[i2]));
      }
      return total;
    }
    let surf = 0;
    for (const bf of this.BoundaryFaces) {
      surf += triangleArea3D(
        this.nodeCoords(bf.nodes[0]),
        this.nodeCoords(bf.nodes[1]),
        this.nodeCoords(bf.nodes[2])
      );
    }
    return surf;
  }

  /** Compute total 3-D mesh volume (`0` for 2-D meshes). */
  volume(): number {
    if (this.Dimension === 2) return 0;
    const nt = this.NumElements;
    let total = 0;
    for (let e = 0; e < nt; e++) {
      const a = this.nodeCoords(this.Elements[0][e]);
      const b = this.nodeCoords(this.Elements[1][e]);
      const c = this.nodeCoords(this.Elements[2][e]);
      const d = this.nodeCoords(this.Elements[3][e]);
      total += Math.abs(tetSignedVolume3D(a, b, c, d));
    }
    return total;
  }

  /** Compute element quality scores in `(0, 1]` for all elements. */
  elementQuality(): number[] {
    const nt = this.NumElements;
    const q = new Array<number>(nt);
    if (this.Dimension === 2) {
      const [xs, ys] = this.Nodes;
      const [e0, e1, e2] = this.Elements;
      for (let e = 0; e < nt; e++) {
        const i0 = e0[e] - 1;
        const i1 = e1[e] - 1;
        const i2 = e2[e] - 1;
        q[e] = triangleQuality2D(xs[i0], ys[i0], xs[i1], ys[i1], xs[i2], ys[i2]);
      }
      return q;
    }
    for (let e = 0; e < nt; e++) {
      q[e] = tetrahedronQuality3D(
        this.nodeCoords(this.Elements[0][e]),
        this.nodeCoords(this.Elements[1][e]),
        this.nodeCoords(this.Elements[2][e]),
        this.nodeCoords(this.Elements[3][e])
      );
    }
    return q;
  }

  /** Convert a 2-D mesh into MATLAB's classic `{ p, e, t }` matrices. */
  toPET(): PDEInitMeshResult {
    if (this.Dimension !== 2) {
      throw new TypeError('FEMesh.toPET: { p, e, t } format is only defined for 2-D meshes');
    }
    const p = [this.Nodes[0].slice(), this.Nodes[1].slice()];
    const ne = this.BoundaryEdges.length;
    const e: number[][] = Array.from({ length: 7 }, () => new Array<number>(ne).fill(0));
    for (let i = 0; i < ne; i++) {
      const be = this.BoundaryEdges[i];
      e[0][i] = be.n1;
      e[1][i] = be.n2;
      e[2][i] = be.s1 ?? 0;
      e[3][i] = be.s2 ?? 1;
      e[4][i] = be.edgeID;
      e[5][i] = be.leftFace;
      e[6][i] = be.rightFace;
    }
    const nt = this.NumElements;
    const t: number[][] = [
      this.Elements[0].slice(),
      this.Elements[1].slice(),
      this.Elements[2].slice(),
      this.ElementRegions.length === nt
        ? this.ElementRegions.slice()
        : new Array<number>(nt).fill(1),
    ];
    return { p, e, t };
  }
}
