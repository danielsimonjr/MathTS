/**
 * Incremental construction of 3-D geometries whose cells share faces and edges.
 *
 * @packageDocumentation
 */

import {
  AnalyticGeometry,
  type PDECellPrimitive,
  type PDEConicArc,
  type PDEGeometryCell,
  type PDEGeometryEdge,
  type PDEGeometryFace,
} from './geometry-base.js';

type MutableEdge = Omit<PDEGeometryEdge, 'leftFace' | 'rightFace'>;

/** Shape of a new face. */
export type FaceShape = Pick<PDEGeometryFace, 'faceArea' | 'normal' | 'surface' | 'triangles'>;

/** Collects vertices, edges, faces and cells; an entity with a known key is reused. */
export class TopologyBuilder {
  private readonly vertices: number[][] = [];
  private readonly vertexIDs = new Map<string, number>();
  private readonly edges: MutableEdge[] = [];
  private readonly edgeIDs = new Map<string, number>();
  private readonly faces: PDEGeometryFace[] = [];
  private readonly faceIDs = new Map<string, number>();
  private readonly cells: PDEGeometryCell[] = [];

  /** 1-based ID of a vertex. */
  vertex(key: string, coordinates: number[]): number {
    const known = this.vertexIDs.get(key);
    if (known !== undefined) return known;
    this.vertices.push(coordinates);
    this.vertexIDs.set(key, this.vertices.length);
    return this.vertices.length;
  }

  /** 1-based ID of an edge between two vertices; `arc` gives a curved shape. */
  edge(key: string, startVertex: number, endVertex: number, arc?: PDEConicArc): number {
    const known = this.edgeIDs.get(key);
    if (known !== undefined) return known;
    const id = this.edges.length + 1;
    this.edges.push({
      id,
      curveType: arc ? 'arc' : 'line',
      startVertex,
      endVertex,
      faces: [],
      arc,
    });
    this.edgeIDs.set(key, id);
    return id;
  }

  /** 1-based ID of a face; `edges` and `shape` are evaluated for a new face only. */
  face(key: string, edges: () => number[], shape: () => FaceShape): number {
    const known = this.faceIDs.get(key);
    if (known !== undefined) return known;
    const id = this.faces.length + 1;
    const own = edges();
    this.faces.push({ id, edges: own, cells: [], ...shape() });
    for (const e of own) this.edges[e - 1].faces.push(id);
    this.faceIDs.set(key, id);
    return id;
  }

  /** Add a cell bounded by faces. */
  cell(faces: number[], bbox: PDEGeometryCell['bbox'], primitive: PDECellPrimitive): void {
    const id = this.cells.length + 1;
    for (const f of faces) this.faces[f - 1].cells.push(id);
    const edges = [...new Set(faces.flatMap((f) => this.faces[f - 1].edges))].sort((a, b) => a - b);
    this.cells.push({ id, faces, edges, bbox, primitive });
  }

  /** The finished geometry. */
  build(): AnalyticGeometry {
    return new AnalyticGeometry({
      dimension: 3,
      vertices: this.vertices,
      edges: this.edges.map((e) => ({
        ...e,
        leftFace: e.faces[0] ?? 0,
        rightFace: e.faces[1] ?? 0,
      })),
      faces: this.faces,
      cells: this.cells,
    });
  }
}
