/**
 * Wolfram-compatible {@link BoundaryMeshRegion} for 2-D polygonal boundary curves
 * and 3-D triangulated/polygonal boundary surfaces.
 *
 * Interoperates seamlessly with duck-typed `MeshRegion` objects without defining
 * or re-exporting `MeshRegion` or `ImplicitRegion` (which belong to `@danielsimonjr/mathts-geometry`).
 *
 * @packageDocumentation
 */

import type { PDEDimension, PDEMeshOptions } from '../pde-core/types.js';
import { assertFiniteNumber } from '../pde-core/validation.js';
import type { FEMesh } from '../pde-mesh/fe-mesh.js';
import { generateMesh } from '../pde-mesh/mesh-queries.js';
import { pointInPolygon2D, polygonSignedArea } from './csg.js';
import {
  DiscreteGeometry,
  closedSurfaceVolume,
  pointInClosedSurface3D,
  triangleArea3D,
  type PDEGeometryCell,
  type PDEGeometryEdge,
  type PDEGeometryFace,
} from './geometry-base.js';

/** Options for constructing a {@link BoundaryMeshRegion}. */
export interface PDEBoundaryMeshRegionOptions {
  /** Optional cell type tag (`'Line'` in 2-D, `'Triangle'` or `'Polygon'` in 3-D). */
  cellType?: 'Line' | 'Triangle' | 'Polygon';
  /** Whether input cell vertex indices are 1-based (Wolfram convention, default `false` = 0-based). */
  oneBased?: boolean;
}

/**
 * Wolfram-compatible boundary mesh region representing a closed boundary of a
 * 2-D region (1-D line segments in R^2) or 3-D solid (2-D triangular/polygonal
 * facets in R^3).
 *
 * Provides exact boundary measure (`regionMeasure`: perimeter in 2-D, surface
 * area in 3-D), enclosed measure (`enclosedMeasure`: area in 2-D via Green's
 * theorem, volume in 3-D via the divergence theorem), bounding box, point
 * membership testing, and conversion to {@link DiscreteGeometry} / `FEMesh`.
 */
export class BoundaryMeshRegion {
  /** Runtime kind tag. */
  readonly kind = 'BoundaryMeshRegion' as const;
  /** Vertex coordinates (`nVerts × embeddingDimension`). */
  readonly coordinates: number[][];
  /** Boundary cell connectivity (0-based vertex indices). */
  readonly cells: number[][];
  /** Ambient space dimension (`2` or `3`). */
  readonly embeddingDimension: PDEDimension;
  /** Intrinsic topological dimension of the boundary (`1` in 2-D, `2` in 3-D). */
  readonly regionDimension: 1 | 2;

  /**
   * Construct a {@link BoundaryMeshRegion}.
   *
   * @param coordinates - Array of 2-D `[x, y]` or 3-D `[x, y, z]` vertex coordinates
   * @param cells - Array of boundary segments `[i, j]` (2-D) or boundary faces `[i, j, k, ...]` (3-D)
   * @param options - Optional index base / cell type configuration
   */
  constructor(
    coordinates: ReadonlyArray<ReadonlyArray<number>>,
    cells: ReadonlyArray<ReadonlyArray<number>>,
    options?: PDEBoundaryMeshRegionOptions
  ) {
    if (!Array.isArray(coordinates) || coordinates.length === 0) {
      throw new TypeError('BoundaryMeshRegion: coordinates must be a non-empty array of points');
    }
    if (!Array.isArray(cells) || cells.length === 0) {
      throw new TypeError('BoundaryMeshRegion: cells must be a non-empty array of boundary cells');
    }
    const dim = coordinates[0].length;
    if (dim !== 2 && dim !== 3) {
      throw new RangeError(`BoundaryMeshRegion: expected 2-D or 3-D coordinates (got dim=${dim})`);
    }
    this.embeddingDimension = dim;
    this.regionDimension = dim === 2 ? 1 : 2;
    this.coordinates = coordinates.map((pt, idx) => {
      if (!Array.isArray(pt) || pt.length !== dim) {
        throw new TypeError(`BoundaryMeshRegion: coordinates[${idx}] must have length ${dim}`);
      }
      return pt.map((v, d) =>
        assertFiniteNumber('BoundaryMeshRegion', `coordinates[${idx}][${d}]`, v)
      );
    });

    const offset = options?.oneBased ? 1 : 0;
    const minVerts = dim === 2 ? 2 : 3;
    const nPts = this.coordinates.length;
    this.cells = cells.map((cell, idx) => {
      if (!Array.isArray(cell) || cell.length < minVerts) {
        throw new TypeError(
          `BoundaryMeshRegion: cells[${idx}] must have at least ${minVerts} vertex indices`
        );
      }
      return cell.map((raw, k) => {
        const v = assertFiniteNumber('BoundaryMeshRegion', `cells[${idx}][${k}]`, raw) - offset;
        if (!Number.isInteger(v) || v < 0 || v >= nPts) {
          throw new RangeError(
            `BoundaryMeshRegion: cell index ${raw} out of bounds [0, ${nPts - 1}]`
          );
        }
        return v;
      });
    });
  }

  /** Axis-aligned bounding box `[[xmin, xmax], [ymin, ymax], (zmin, zmax)?]`. */
  bounds(): Array<[number, number]> {
    const dim = this.embeddingDimension;
    const mins = new Array<number>(dim).fill(Infinity);
    const maxs = new Array<number>(dim).fill(-Infinity);
    for (const p of this.coordinates) {
      for (let d = 0; d < dim; d++) {
        if (p[d] < mins[d]) mins[d] = p[d];
        if (p[d] > maxs[d]) maxs[d] = p[d];
      }
    }
    return Array.from({ length: dim }, (_, d) => [mins[d], maxs[d]]);
  }

  /** Boundary measure: perimeter (arc length) in 2-D, or surface area in 3-D. */
  get regionMeasure(): number {
    if (this.embeddingDimension === 2) {
      let total = 0;
      for (const seg of this.cells) {
        const a = this.coordinates[seg[0]];
        const b = this.coordinates[seg[1]];
        total += Math.hypot(b[0] - a[0], b[1] - a[1]);
      }
      return total;
    }
    let area = 0;
    for (const face of this.cells) {
      for (let k = 1; k < face.length - 1; k++) {
        area += triangleArea3D(
          this.coordinates[face[0]],
          this.coordinates[face[k]],
          this.coordinates[face[k + 1]]
        );
      }
    }
    return area;
  }

  /** Enclosed measure: 2-D area (Green's theorem) or 3-D volume (divergence theorem). */
  get enclosedMeasure(): number {
    if (this.embeddingDimension === 2) {
      let area2 = 0;
      for (const seg of this.cells) {
        const a = this.coordinates[seg[0]];
        const b = this.coordinates[seg[1]];
        area2 += a[0] * b[1] - b[0] * a[1];
      }
      return 0.5 * Math.abs(area2);
    }
    return closedSurfaceVolume(this.coordinates, this.triangulatedBoundary3D());
  }

  /** Fan-triangulate 3-D polygonal boundary cells into 0-based triangles. */
  triangulatedBoundary3D(): Array<[number, number, number]> {
    const tris: Array<[number, number, number]> = [];
    for (const face of this.cells) {
      for (let k = 1; k < face.length - 1; k++) {
        tris.push([face[0], face[k], face[k + 1]]);
      }
    }
    return tris;
  }

  /** Reconstruct ordered 2-D boundary loops from line segment cells. */
  boundaryLoops2D(): Array<Array<[number, number]>> {
    const nextMap = new Map<number, number[]>();
    for (const [u, v] of this.cells) {
      if (!nextMap.has(u)) nextMap.set(u, []);
      nextMap.get(u)!.push(v);
    }
    const visited = new Set<string>();
    const loops: Array<Array<[number, number]>> = [];
    for (const [startU, startV] of this.cells) {
      const key = `${startU}->${startV}`;
      if (visited.has(key)) continue;
      visited.add(key);
      const loop: Array<[number, number]> = [
        [this.coordinates[startU][0], this.coordinates[startU][1]],
      ];
      let cur = startV;
      let guard = this.cells.length + 2;
      while (cur !== startU && guard-- > 0) {
        loop.push([this.coordinates[cur][0], this.coordinates[cur][1]]);
        const nexts = nextMap.get(cur) ?? [];
        const nxt = nexts.find((n) => !visited.has(`${cur}->${n}`));
        if (nxt === undefined) break;
        visited.add(`${cur}->${nxt}`);
        cur = nxt;
      }
      if (loop.length >= 3) loops.push(loop);
    }
    return loops;
  }

  /** Test whether point `p` lies inside the enclosed region. */
  containsPoint(p: readonly number[]): boolean {
    if (p.length !== this.embeddingDimension || !p.every(Number.isFinite)) return false;
    if (this.embeddingDimension === 2) {
      const loops = this.boundaryLoops2D();
      let inside = false;
      for (const lp of loops) {
        if (pointInPolygon2D(p[0], p[1], lp)) inside = !inside;
      }
      return inside;
    }
    return pointInClosedSurface3D(p, this.coordinates, this.triangulatedBoundary3D());
  }

  /** Convert this boundary region to a {@link DiscreteGeometry} for FEM meshing and solving. */
  toGeometry(): DiscreteGeometry {
    if (this.embeddingDimension === 2) {
      const loops = this.boundaryLoops2D();
      let outer: Array<[number, number]> = [];
      let maxAbs = -1;
      const holes: Array<Array<[number, number]>> = [];
      for (const lp of loops) {
        const sa = polygonSignedArea(lp);
        if (Math.abs(sa) > maxAbs) {
          if (outer.length > 0) holes.push(outer);
          outer = sa >= 0 ? lp : lp.slice().reverse();
          maxAbs = Math.abs(sa);
        } else {
          holes.push(sa <= 0 ? lp : lp.slice().reverse());
        }
      }
      const edges: PDEGeometryEdge[] = this.cells.map(([u, v], idx) => ({
        id: idx + 1,
        curveType: 'line',
        startVertex: u + 1,
        endVertex: v + 1,
        leftFace: 1,
        rightFace: 0,
        faces: [1],
      }));
      const face: PDEGeometryFace = {
        id: 1,
        edges: edges.map((e) => e.id),
        polygon: outer,
        holes: holes.length > 0 ? holes : undefined,
        cells: [],
        faceArea: this.enclosedMeasure,
      };
      return new DiscreteGeometry({
        dimension: 2,
        vertices: this.coordinates.map((c) => c.slice()),
        edges,
        faces: [face],
        cells: [],
      });
    }

    const tris = this.triangulatedBoundary3D();
    const edgeMap = new Map<string, PDEGeometryEdge>();
    const edgeIds: number[] = [];
    for (const [a, b, c] of tris) {
      for (const [u, v] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        const lo = Math.min(u, v);
        const hi = Math.max(u, v);
        const k = `${lo},${hi}`;
        if (!edgeMap.has(k)) {
          const id = edgeMap.size + 1;
          edgeMap.set(k, {
            id,
            curveType: 'line',
            startVertex: lo + 1,
            endVertex: hi + 1,
            leftFace: 1,
            rightFace: 0,
            faces: [1],
          });
          edgeIds.push(id);
        }
      }
    }
    const bbox = this.bounds();
    const face: PDEGeometryFace = {
      id: 1,
      edges: edgeIds,
      triangles: tris,
      cells: [1],
      faceArea: this.regionMeasure,
    };
    const cell: PDEGeometryCell = {
      id: 1,
      faces: [1],
      edges: edgeIds,
      bbox: [bbox[0], bbox[1], bbox[2]],
      primitive: { kind: 'polyhedron', triangles: tris },
    };
    return new DiscreteGeometry({
      dimension: 3,
      vertices: this.coordinates.map((c) => c.slice()),
      edges: [...edgeMap.values()],
      faces: [face],
      cells: [cell],
    });
  }

  /** Generate an interior {@link FEMesh} covering the enclosed region. */
  toMesh(options?: PDEMeshOptions): FEMesh {
    return generateMesh(this.toGeometry(), options);
  }
}
