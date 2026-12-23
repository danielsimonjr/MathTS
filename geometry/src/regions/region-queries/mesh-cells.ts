/**
 * Mesh cell queries matching Mathematica `MeshCells`, `MeshCellCount`,
 * `MeshCellCentroid`, `MeshCellMeasure`, `MeshCellQuality`, `MeshCellIndex`,
 * `MeshCoordinates`, `MeshPrimitives`, `MaxCellMeasure`, `MeshRegionQ` and
 * `NearestMeshCells`.
 *
 * Cells are named `[dimension, index]` with 0-based indices. Lower-dimensional cells
 * that the mesh does not list are derived from its higher cells in order of first use.
 *
 * @packageDocumentation
 */

import { isMeshRegion, toPoint, vecDist, vecDot, cross3 } from '../region-types.js';
import { isRegionObject } from '../region-base.js';
import type { MeshCellSpec } from '../meshes-polyhedra.js';
import {
  embeddedSimplexContent,
  nearestOnSimplex,
  simplexMonomialMoment,
  vecSub,
} from './cell-numerics.js';
import { splitMeshCell } from './region-model.js';
import { solidAngleWinding } from './piecewise-linear.js';
import {
  isSingleCell,
  meshComplex,
  resolveCells,
  type CellDimension,
  type MeshCellSelector,
  type MeshComplex,
  type MeshInput,
} from './mesh-complex.js';
import { solidCellFaces } from './piecewise-linear.js';

/** Primitive returned by {@link meshPrimitives}: a named shape with its coordinates. */
export interface MeshPrimitiveSpec {
  /** Shape name. */
  type: 'Point' | 'Line' | 'Triangle' | 'Polygon' | 'Tetrahedron' | 'Hexahedron' | 'Polyhedron';
  /** Vertex coordinates of the cell. */
  points: number[][];
  /** Faces of a `Polyhedron` as index loops into `points`. */
  faces?: number[][];
}

/** Coordinates of one cell. */
function cellCoords(cx: MeshComplex, [d, i]: MeshCellSpec): number[][] {
  return cx.cells[d][i].map((v) => cx.points[v]);
}

/** Simplices that tile one cell. */
export function cellPieces(cx: MeshComplex, [d, i]: MeshCellSpec): number[][][] {
  if (d === 0) return [cellCoords(cx, [d, i])];
  return splitMeshCell(cx.points, d, cx.cells[d][i]).map((s) => s.map((v) => cx.points[v]));
}

function centroidOf(cx: MeshComplex, cell: MeshCellSpec): number[] {
  const pieces = cellPieces(cx, cell);
  const w = pieces.map((s) => embeddedSimplexContent(s));
  const total = w.reduce((s, x) => s + x, 0);
  if (!(total > 0)) {
    const pts = cellCoords(cx, cell);
    return pts[0].map((_, k) => pts.reduce((s, p) => s + p[k], 0) / pts.length);
  }
  return cx.points[0].map((_, k) => {
    const e = cx.points[0].map((_u, j) => (j === k ? 1 : 0));
    return pieces.reduce((s, v, i) => s + simplexMonomialMoment(v, e, w[i]), 0) / total;
  });
}

function measureOf(cx: MeshComplex, cell: MeshCellSpec): number {
  return cellPieces(cx, cell).reduce((s, v) => s + embeddedSimplexContent(v), 0);
}

/**
 * Quality of one cell in `[0, 1]`: 1 for a regular cell, 0 for a degenerate one.
 */
export function shapeQuality(pts: readonly number[][], d: number): number {
  if (d === 0) return 1;
  if (d === 1) return vecDist(pts[0], pts[1]) > 0 ? 1 : 0;
  const n = pts.length;
  if (d === 2) {
    let l2 = 0;
    for (let i = 0; i < n; i++) l2 += vecDist(pts[i], pts[(i + 1) % n]) ** 2;
    const area = polygonContent(pts);
    // A regular n-gon with side s has 4 tan(pi / n) A = n s^2.
    return l2 > 0 ? Math.min(1, (4 * Math.tan(Math.PI / n) * area) / l2) : 0;
  }
  if (n === 4) {
    let l2 = 0;
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) l2 += vecDist(pts[i], pts[j]) ** 2;
    const v = embeddedSimplexContent(pts);
    return l2 > 0 ? Math.min(1, (12 * (3 * v) ** (2 / 3)) / l2) : 0;
  }
  if (n === 8) {
    // Minimum scaled Jacobian over the eight corners.
    const ring = [
      [1, 3, 4],
      [2, 0, 5],
      [3, 1, 6],
      [0, 2, 7],
      [7, 5, 0],
      [4, 6, 1],
      [5, 7, 2],
      [6, 4, 3],
    ];
    const dets = ring.map(([a, b, c], i) => {
      const e = [a, b, c].map((k) => vecSub(pts[k], pts[i]));
      const len = e.reduce((s, x) => s * Math.hypot(...x), 1);
      return len > 0 ? vecDot(e[0], cross3(e[1], e[2])) / len : 0;
    });
    const s = dets.reduce((t, x) => t + x, 0) < 0 ? -1 : 1;
    return Math.max(0, Math.min(1, ...dets.map((x) => s * x)));
  }
  throw new RangeError(`meshCellQuality: no quality measure for a 3-cell with ${n} vertices`);
}

function polygonContent(pts: readonly number[][]): number {
  const ids = pts.map((_, i) => i);
  return splitMeshCell(
    pts.map((p) => p.slice()),
    2,
    ids
  ).reduce((s, t) => s + embeddedSimplexContent(t.map((i) => pts[i])), 0);
}

function mapCells<T>(
  fn: string,
  mesh: MeshInput,
  sel: MeshCellSelector | undefined,
  f: (cx: MeshComplex, c: MeshCellSpec) => T
): T | T[] {
  const cx = meshComplex(fn, mesh);
  if (sel === undefined) {
    return cx.dim < 0 ? [] : resolveCells(fn, cx, cx.dim).map((c) => f(cx, c));
  }
  const cells = resolveCells(fn, cx, sel);
  return isSingleCell(sel) ? f(cx, cells[0]) : cells.map((c) => f(cx, c));
}

/**
 * Cells of a mesh as vertex index lists, matching Mathematica `MeshCells[mesh, d]`.
 *
 * @param mesh - Mesh region or polyhedron
 * @param sel - Dimension, `[dim, index]`, `[dim, indices]` or `[dim, 'All']` (default: every
 *   cell of the largest dimension)
 * @returns One index list for a single cell, otherwise a list of index lists
 */
export function meshCells(mesh: MeshInput, sel: MeshCellSpec): number[];
export function meshCells(mesh: MeshInput, sel?: MeshCellSelector): number[][];
export function meshCells(mesh: MeshInput, sel?: MeshCellSelector): number[] | number[][] {
  const r = mapCells('meshCells', mesh, sel, (cx, [d, i]) => ({ v: cx.cells[d][i].slice() }));
  return Array.isArray(r) ? r.map((x) => x.v) : r.v;
}

/**
 * Number of cells, matching Mathematica `MeshCellCount`.
 *
 * @param mesh - Mesh region or polyhedron
 * @param dim - Cell dimension; without it the counts of dimensions `0..top` are returned
 */
export function meshCellCount(mesh: MeshInput): number[];
export function meshCellCount(mesh: MeshInput, dim: number): number;
export function meshCellCount(mesh: MeshInput, dim?: number): number | number[] {
  const cx = meshComplex('meshCellCount', mesh);
  if (dim === undefined) return cx.cells.map((l) => l.length);
  return resolveCells('meshCellCount', cx, dim).length;
}

/**
 * Centroids of mesh cells, matching Mathematica `PropertyValue[mesh, MeshCellCentroid]`.
 *
 * @param mesh - Mesh region or polyhedron
 * @param sel - Cell selector (default: every top-dimensional cell)
 * @returns A point for a single cell, otherwise a list of points
 */
export function meshCellCentroid(mesh: MeshInput, sel: MeshCellSpec): number[];
export function meshCellCentroid(mesh: MeshInput, sel?: MeshCellSelector): number[][];
export function meshCellCentroid(mesh: MeshInput, sel?: MeshCellSelector): number[] | number[][] {
  const r = mapCells('meshCellCentroid', mesh, sel, (cx, c) => ({ v: centroidOf(cx, c) }));
  return Array.isArray(r) ? r.map((x) => x.v) : r.v;
}

/**
 * Measure (count, length, area or volume) of mesh cells, matching Mathematica
 * `MeshCellMeasure`.
 *
 * @param mesh - Mesh region or polyhedron
 * @param sel - Cell selector (default: every top-dimensional cell)
 */
export function meshCellMeasure(mesh: MeshInput, sel: MeshCellSpec): number;
export function meshCellMeasure(mesh: MeshInput, sel?: MeshCellSelector): number[];
export function meshCellMeasure(mesh: MeshInput, sel?: MeshCellSelector): number | number[] {
  return mapCells('meshCellMeasure', mesh, sel, measureOf);
}

/**
 * Shape quality of mesh cells in `[0, 1]`, matching the role of Mathematica
 * `MeshCellQuality` (1 for a regular cell).
 *
 * Points and segments have quality 1. An `n`-gon has `4 tan(pi/n) A / sum(l^2)`, which is
 * `4 sqrt(3) A / sum(l^2)` for a triangle. A tetrahedron has `12 (3V)^(2/3) / sum(l^2)`, and
 * a hexahedron the smallest scaled Jacobian of its corners.
 *
 * @param mesh - Mesh region or polyhedron
 * @param sel - Cell selector (default: every top-dimensional cell)
 */
export function meshCellQuality(mesh: MeshInput, sel: MeshCellSpec): number;
export function meshCellQuality(mesh: MeshInput, sel?: MeshCellSelector): number[];
export function meshCellQuality(mesh: MeshInput, sel?: MeshCellSelector): number | number[] {
  return mapCells('meshCellQuality', mesh, sel, (cx, c) => shapeQuality(cellCoords(cx, c), c[0]));
}

/**
 * Cell names `[dimension, index]` of the cells that a selector describes, or of the cell
 * with the given vertices, matching Mathematica `MeshCellIndex`.
 *
 * @param mesh - Mesh region or polyhedron
 * @param sel - Cell selector, or `{ vertices: [i, j, ...] }` to look a cell up by its vertices
 * @returns The list of cell names (empty when no cell has the given vertices)
 */
export function meshCellIndex(
  mesh: MeshInput,
  sel: MeshCellSelector | { vertices: readonly number[] }
): MeshCellSpec[] {
  const cx = meshComplex('meshCellIndex', mesh);
  if (typeof sel === 'object' && 'vertices' in sel) {
    if (!Array.isArray(sel.vertices) || !sel.vertices.every(Number.isInteger)) {
      throw new TypeError('meshCellIndex: vertices must be a list of integer vertex indices');
    }
    const key = [...sel.vertices].sort((a, b) => a - b).join(',');
    const out: MeshCellSpec[] = [];
    cx.cells.forEach((l, d) =>
      l.forEach((c, i) => {
        if (
          c
            .slice()
            .sort((a, b) => a - b)
            .join(',') === key
        )
          out.push([d as CellDimension, i]);
      })
    );
    return out;
  }
  return resolveCells('meshCellIndex', cx, sel);
}

/**
 * Vertex coordinates of a mesh, matching Mathematica `MeshCoordinates[mesh]`.
 *
 * @param mesh - Mesh region or polyhedron
 */
export function meshCoordinates(mesh: MeshInput): number[][] {
  return meshComplex('meshCoordinates', mesh).points.map((p) => p.slice());
}

/**
 * Cells as geometric primitives with explicit coordinates, matching Mathematica
 * `MeshPrimitives[mesh, d]`.
 *
 * @param mesh - Mesh region or polyhedron
 * @param sel - Cell selector (default: every top-dimensional cell)
 */
export function meshPrimitives(mesh: MeshInput, sel: MeshCellSpec): MeshPrimitiveSpec;
export function meshPrimitives(mesh: MeshInput, sel?: MeshCellSelector): MeshPrimitiveSpec[];
export function meshPrimitives(
  mesh: MeshInput,
  sel?: MeshCellSelector
): MeshPrimitiveSpec | MeshPrimitiveSpec[] {
  return mapCells('meshPrimitives', mesh, sel, (cx, c): MeshPrimitiveSpec => {
    const points = cellCoords(cx, c).map((p) => p.slice());
    const n = points.length;
    if (c[0] === 0) return { type: 'Point', points };
    if (c[0] === 1) return { type: 'Line', points };
    if (c[0] === 2) return { type: n === 3 ? 'Triangle' : 'Polygon', points };
    if (n === 4) return { type: 'Tetrahedron', points };
    if (n === 8) return { type: 'Hexahedron', points };
    const faces = solidCellFaces(
      points,
      points.map((_, i) => i)
    );
    return { type: 'Polyhedron', points, faces };
  });
}

/**
 * Largest cell measure of a mesh, the quantity that the Mathematica option
 * `MaxCellMeasure` bounds. Use the `maxCellMeasure` option of {@link refineMesh} or
 * {@link remesh} to impose a bound.
 *
 * @param mesh - Mesh region or polyhedron
 * @param dim - Cell dimension (default: the largest dimension)
 */
export function maxCellMeasure(mesh: MeshInput, dim?: number): number {
  const m = meshCellMeasure(mesh, dim);
  if (m.length === 0)
    throw new RangeError('maxCellMeasure: the mesh has no cells of this dimension');
  return m.reduce((a, b) => Math.max(a, b), 0);
}

/**
 * Whether a value is a mesh region, matching Mathematica `MeshRegionQ`.
 *
 * @param value - Any value
 */
export function meshRegionQ(value: unknown): boolean {
  return isMeshRegion(value) || (isRegionObject(value) && 'points' in value && 'cells' in value);
}

/** Euclidean distance from a point to one cell. */
function cellDistance(cx: MeshComplex, c: MeshCellSpec, p: readonly number[]): number {
  if (c[0] === 3 && cx.emb === 3) {
    // Inside test through the oriented faces, then the distance to the pieces.
    const d = Math.min(...cellPieces(cx, c).map((s) => vecDist(p, nearestOnSimplex(p, s))));
    if (d === 0) return 0;
    const faces = solidCellFaces(cx.points, cx.cells[3][c[1]]).flatMap((f) =>
      f.slice(2).map((v, i) => [f[0], f[i + 1], v].map((k) => cx.points[k]))
    );
    return Math.abs(solidAngleWinding(faces, p)) > 0.5 ? 0 : d;
  }
  return Math.min(...cellPieces(cx, c).map((s) => vecDist(p, nearestOnSimplex(p, s))));
}

/**
 * Cells of a mesh nearest to a point, matching Mathematica `NearestMeshCells`.
 *
 * @param mesh - Mesh region or polyhedron
 * @param point - Query point
 * @param dim - Cell dimension (default: the largest dimension)
 * @returns Every cell at the smallest distance (ties within `1e-12` of the mesh size)
 */
export function nearestMeshCells(
  mesh: MeshInput,
  point: readonly number[],
  dim?: number
): MeshCellSpec[] {
  const cx = meshComplex('nearestMeshCells', mesh);
  const p = toPoint('nearestMeshCells', point, cx.emb);
  const cells = resolveCells('nearestMeshCells', cx, dim ?? Math.max(0, cx.dim));
  if (cells.length === 0) return [];
  const dist = cells.map((c) => cellDistance(cx, c, p));
  const best = Math.min(...dist);
  const size = Math.max(...cx.points.flat().map(Math.abs), best, 1e-300);
  return cells.filter((_, i) => dist[i] <= best + 1e-12 * size);
}
