/**
 * Cell complex of a mesh or polyhedron with derived lower-dimensional cells, shared by
 * the `meshCell*` queries.
 *
 * @packageDocumentation
 */

import { isRegionObject } from '../region-base.js';
import { isRegion, toPoint, type MeshCells } from '../region-types.js';
import { createMeshRegion, type MeshCellSpec } from '../meshes-polyhedra.js';
import type { DiscreteMeshRegionObject, GeometricRegionSpec } from '../region-types.js';
import type { RegionObject } from '../region-base.js';
import { solidCellFaces } from './piecewise-linear.js';
import { attachRegionModel, plModel, meshPl } from './region-model.js';

/** Mesh dimension index. */
export type CellDimension = 0 | 1 | 2 | 3;

/** Mesh, polyhedron, or simplicial region accepted by the `meshCell*` functions. */
export type MeshInput = GeometricRegionSpec | RegionObject;

/** Cell selection: a dimension, one cell, several cells of one dimension, or every cell of one dimension. */
export type MeshCellSelector =
  | number
  | MeshCellSpec
  | readonly [CellDimension, 'All']
  | readonly [CellDimension, readonly number[]];

/** Vertices and cell lists of a mesh, with every lower-dimensional cell present. */
export interface MeshComplex {
  /** Embedding dimension. */
  emb: number;
  /** Largest cell dimension (`-1` for an empty mesh). */
  dim: number;
  /** Vertex coordinates. */
  points: number[][];
  /** Vertex index lists per dimension `0..dim`. */
  cells: number[][][];
}

const complexes = new WeakMap<object, MeshComplex>();

function indexLists(v: unknown): number[][] {
  return Array.isArray(v) ? v.map((c: unknown) => (Array.isArray(c) ? c.map(Number) : [])) : [];
}

function readMesh(
  fn: string,
  mesh: unknown
): { emb: number; points: number[][]; cells: number[][][] } {
  const bad = (): never => {
    throw new TypeError(`${fn}: expected a mesh region or polyhedron`);
  };
  if (!isRegion(mesh) && !isRegionObject(mesh)) return bad();
  const emb = mesh.embeddingDimension;
  const list = (v: unknown): number[][] =>
    Array.isArray(v) ? v.map((p) => toPoint(fn, p)) : bad();
  if ('points' in mesh && 'cells' in mesh && isRegionObject(mesh)) {
    const cells: number[][][] = [];
    cells[mesh.dimension] = indexLists(mesh.cells);
    return { emb, points: list(mesh.points), cells };
  }
  if ('vertices' in mesh && 'faces' in mesh) {
    return { emb, points: list(mesh.vertices), cells: [[], [], indexLists(mesh.faces)] };
  }
  if (
    'vertices' in mesh &&
    'cells' in mesh &&
    typeof mesh.cells === 'object' &&
    mesh.cells !== null
  ) {
    const src = mesh.cells;
    return {
      emb,
      points: list(mesh.vertices),
      cells: [0, 1, 2, 3].map((d) => indexLists(Reflect.get(src, String(d)))),
    };
  }
  return bad();
}

/**
 * Complete cell complex of a mesh. Cells that the mesh lists come first, in their given
 * order; faces and edges of higher cells follow in order of first use.
 */
export function meshComplex(fn: string, mesh: unknown): MeshComplex {
  if (typeof mesh === 'object' && mesh !== null) {
    const hit = complexes.get(mesh);
    if (hit !== undefined) return hit;
  }
  const { emb, points, cells } = readMesh(fn, mesh);
  let dim = -1;
  for (let d = 0; d <= 3; d++) if ((cells[d]?.length ?? 0) > 0) dim = d;
  const out: number[][][] = [];
  if (dim >= 0) {
    out[0] = points.map((_, i) => [i]);
    for (let d = dim; d >= 1; d--) {
      const seen = new Set<string>();
      const l: number[][] = [];
      const add = (c: number[]): void => {
        const k = c
          .slice()
          .sort((a, b) => a - b)
          .join(',');
        if (!seen.has(k)) {
          seen.add(k);
          l.push(c);
        }
      };
      for (const c of cells[d] ?? []) add(c.slice());
      if (d < dim) {
        for (const c of out[d + 1]) {
          if (d === 2) solidCellFaces(points, c).forEach(add);
          else for (let i = 0; i < c.length; i++) add([c[i], c[(i + 1) % c.length]]);
        }
      }
      out[d] = l;
    }
  }
  const complex: MeshComplex = { emb, dim, points, cells: out };
  if (typeof mesh === 'object' && mesh !== null) complexes.set(mesh, complex);
  return complex;
}

/** Resolves a cell selector to `[dimension, index]` pairs (0-based indices). */
export function resolveCells(fn: string, cx: MeshComplex, sel: MeshCellSelector): MeshCellSpec[] {
  const dimOf = (d: unknown): CellDimension => {
    if (d !== 0 && d !== 1 && d !== 2 && d !== 3) {
      throw new RangeError(`${fn}: cell dimension must be 0, 1, 2 or 3, got ${String(d)}`);
    }
    return d;
  };
  const count = (d: number): number => cx.cells[d]?.length ?? 0;
  if (typeof sel === 'number') {
    const d = dimOf(sel);
    return Array.from({ length: count(d) }, (_, i): MeshCellSpec => [d, i]);
  }
  if (!Array.isArray(sel) || sel.length !== 2) {
    throw new TypeError(
      `${fn}: a cell must be [dimension, index], [dimension, indices] or [dimension, 'All']`
    );
  }
  const d = dimOf(sel[0]);
  const which: unknown = sel[1];
  if (which === 'All') return resolveCells(fn, cx, d);
  const ids: unknown[] = Array.isArray(which) ? which : [which];
  return ids.map((i): MeshCellSpec => {
    if (typeof i !== 'number' || !Number.isInteger(i)) {
      throw new TypeError(`${fn}: a cell index must be an integer`);
    }
    if (i < 0 || i >= count(d)) {
      throw new RangeError(
        `${fn}: no cell [${d}, ${i}]; the mesh has ${count(d)} cells of dimension ${d}`
      );
    }
    return [d, i];
  });
}

/** Whether a selector names exactly one cell. */
export function isSingleCell(sel: MeshCellSelector): sel is MeshCellSpec {
  return Array.isArray(sel) && typeof sel[1] === 'number';
}

/** Mesh region with an exact model; `cells` are the top-dimensional cells. */
export function buildMesh(
  points: number[][],
  dim: CellDimension,
  cells: number[][],
  emb: number,
  kind: 'mesh' | 'boundaryMesh' = 'mesh'
): DiscreteMeshRegionObject {
  const lists: MeshCells = {};
  lists[dim] = cells;
  const mesh = createMeshRegion(points, cells.length > 0 ? lists : {}, kind, emb);
  if (cells.length > 0) attachRegionModel(mesh, plModel(kind, meshPl(points, dim, cells, emb)));
  return mesh;
}

/** Drops unused vertices and renumbers the cells. */
export function compactMesh(
  points: readonly number[][],
  cells: readonly (readonly number[])[]
): { points: number[][]; cells: number[][] } {
  const map = new Map<number, number>();
  const kept: number[][] = [];
  const out = cells.map((c) =>
    c.map((i) => {
      let k = map.get(i);
      if (k === undefined) {
        k = kept.push(points[i].slice()) - 1;
        map.set(i, k);
      }
      return k;
    })
  );
  return { points: kept, cells: out };
}

/** Whether a region stores explicit vertices and cells or faces. */
export function isMeshLike(value: unknown): value is MeshInput {
  if (!isRegion(value) && !isRegionObject(value)) return false;
  return (
    ('points' in value && 'cells' in value) ||
    ('vertices' in value && ('cells' in value || 'faces' in value))
  );
}
