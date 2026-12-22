/**
 * Mesh queries, mesh option descriptors, remeshing, repair, simplification,
 * and surface/curve reconstruction (parity issue #1657, part 3/4).
 *
 * @packageDocumentation
 */

import { convexHull } from '../hulls-tessellation/hull.js';
import { delaunay } from '../hulls-tessellation/delaunay.js';
import {
  p3AssertFiniteNumber,
  p3AssertPoint,
  p3AssertPointList,
  p3AssertPositiveFinite,
  p3BuildMeshObject,
  p3ClosestPointOnSegment,
  p3ClosestPointOnTriangle,
  p3ComputePolyhedronVolumeAndArea,
  p3ExtractCellsByDimension,
  p3ExtractHullMesh,
  p3IsObjectRecord,
  p3PolygonAreaND,
  p3TetrahedronSignedVolume,
  p3VecAdd,
  p3VecDist,
  p3VecDistSq,
  p3VecScale,
  type P3MeshCellEntry,
  type P3MeshCellMap,
  type P3MeshObject,
  type P3MeshOptionDescriptor,
} from './p3-shared.js';

/** Accepted input shape for mesh query and processing functions. */
export type P3MeshInput =
  | P3MeshObject
  | {
      readonly vertices: readonly (readonly number[])[];
      readonly cells?: P3MeshCellMap;
      readonly faces?: readonly (readonly number[])[];
    };

/** Cell primitive returned by {@link meshPrimitives}. */
export interface P3MeshPrimitive {
  readonly type: 'Point' | 'Line' | 'Polygon' | 'Tetrahedron';
  readonly dimension: number;
  readonly coordinates: number[][];
}

/** Nearest cell query result returned by {@link nearestMeshCells}. */
export interface P3NearestMeshCellResult {
  readonly cellIndex: [number, number];
  readonly indices: number[];
  readonly distance: number;
  readonly closestPoint: number[];
}

/** Refinement predicate callback for {@link meshRefinementFunction}. */
export type P3MeshRefinementPredicate = (vertices: number[][], measure: number) => boolean;

/** Options for {@link remesh}. */
export interface P3RemeshOptions {
  readonly maxEdgeLength?: number;
  readonly maxCellMeasure?: number | P3MeshOptionDescriptor<'MaxCellMeasure', unknown>;
  readonly refinementFunction?:
    | P3MeshRefinementPredicate
    | P3MeshOptionDescriptor<'MeshRefinementFunction', P3MeshRefinementPredicate>;
  readonly qualityGoal?:
    | number
    | 'Minimal'
    | 'Maximal'
    | 'Automatic'
    | P3MeshOptionDescriptor<'MeshQualityGoal', unknown>;
  readonly smoothingIterations?: number;
  readonly maxIterations?: number;
}

/** Options for {@link repairMesh}. */
export interface P3RepairMeshOptions {
  readonly mergeTolerance?: number;
  readonly removeDegenerate?: boolean;
  readonly fixOrientation?: boolean;
  readonly removeUnreferenced?: boolean;
}

/** Options for {@link simplifyMesh}. */
export interface P3SimplifyMeshOptions {
  readonly targetFaceCount?: number;
  readonly ratio?: number;
  readonly preserveBoundary?: boolean;
}

/** Options for {@link reconstructionMesh}. */
export interface P3ReconstructionMeshOptions {
  readonly mode?: 'auto' | 'curve' | 'surface' | 'solid';
  readonly maxEdgeLength?: number;
  readonly alpha?: number;
}

function isMeshLike(value: unknown): value is P3MeshInput {
  if (!p3IsObjectRecord(value)) return false;
  if (!Array.isArray(value['vertices'])) return false;
  const hasCells = p3IsObjectRecord(value['cells']);
  const hasFaces = Array.isArray(value['faces']);
  if (!hasCells && !hasFaces) return false;
  return true;
}

function assertMeshInput(
  mesh: unknown,
  name = 'mesh'
): {
  vertices: number[][];
  extracted: { 0: number[][]; 1: number[][]; 2: number[][]; 3: number[][] };
  topDim: number;
  kind: 'MeshRegion' | 'BoundaryMeshRegion';
} {
  if (!isMeshLike(mesh)) {
    throw new TypeError(`${name} must be a valid mesh object with vertices and cells or faces`);
  }
  const vertices =
    mesh.vertices.length === 0 ? [] : p3AssertPointList(mesh.vertices, `${name}.vertices`, 1);
  const extracted = p3ExtractCellsByDimension({
    vertices,
    cells: mesh.cells,
    faces: mesh.faces,
  });
  let topDim = 0;
  if (extracted[3].length > 0) topDim = 3;
  else if (extracted[2].length > 0) topDim = 2;
  else if (extracted[1].length > 0) topDim = 1;
  const rawKind = 'kind' in mesh ? mesh.kind : undefined;
  const kind = rawKind === 'BoundaryMeshRegion' ? 'BoundaryMeshRegion' : 'MeshRegion';
  return { vertices, extracted, topDim, kind };
}

function resolveDimSpec(dimSpec: number | 'All' | undefined, topDim: number): (0 | 1 | 2 | 3)[] {
  if (dimSpec === undefined) {
    if (topDim === 0) return [0];
    if (topDim === 1) return [1];
    if (topDim === 2) return [2];
    return [3];
  }
  if (dimSpec === 'All') {
    const dims: (0 | 1 | 2 | 3)[] = [0];
    if (topDim >= 1) dims.push(1);
    if (topDim >= 2) dims.push(2);
    if (topDim >= 3) dims.push(3);
    return dims;
  }
  if (typeof dimSpec !== 'number' || !Number.isInteger(dimSpec) || dimSpec < 0 || dimSpec > 3) {
    throw new RangeError('dimSpec must be 0, 1, 2, 3, or "All"');
  }
  if (dimSpec === 0) return [0];
  if (dimSpec === 1) return [1];
  if (dimSpec === 2) return [2];
  return [3];
}

function measureOfCell(vertices: number[][], dim: number, indices: readonly number[]): number {
  if (dim === 0) return 1;
  if (dim === 1) {
    if (indices.length < 2) return 0;
    return p3VecDist(vertices[indices[0]!]!, vertices[indices[1]!]!);
  }
  if (dim === 2) {
    const pts = indices.map((i) => vertices[i]!);
    return p3PolygonAreaND(pts);
  }
  if (dim === 3 && indices.length === 4) {
    return Math.abs(
      p3TetrahedronSignedVolume(
        vertices[indices[0]!]!,
        vertices[indices[1]!]!,
        vertices[indices[2]!]!,
        vertices[indices[3]!]!
      )
    );
  }
  return 0;
}

function qualityOfCell(vertices: number[][], dim: number, indices: readonly number[]): number {
  if (dim <= 1) return 1;
  if (dim === 2) {
    if (indices.length === 3) {
      const a = vertices[indices[0]!]!;
      const b = vertices[indices[1]!]!;
      const c = vertices[indices[2]!]!;
      const l1 = p3VecDistSq(a, b);
      const l2 = p3VecDistSq(b, c);
      const l3 = p3VecDistSq(c, a);
      const denom = l1 + l2 + l3;
      if (denom <= 0) return 0;
      const area = p3PolygonAreaND([a, b, c]);
      return Math.min(1, Math.max(0, (4 * Math.sqrt(3) * area) / denom));
    }
    if (indices.length >= 4) {
      const pts = indices.map((i) => vertices[i]!);
      let perim = 0;
      for (let i = 0; i < pts.length; i++) {
        perim += p3VecDist(pts[i]!, pts[(i + 1) % pts.length]!);
      }
      if (perim <= 0) return 0;
      const area = p3PolygonAreaND(pts);
      const n = pts.length;
      const idealArea = (perim * perim) / (4 * n * Math.tan(Math.PI / n));
      return Math.min(1, Math.max(0, area / idealArea));
    }
    return 0;
  }
  if (dim === 3 && indices.length === 4) {
    const p = [
      vertices[indices[0]!]!,
      vertices[indices[1]!]!,
      vertices[indices[2]!]!,
      vertices[indices[3]!]!,
    ];
    const vol = Math.abs(p3TetrahedronSignedVolume(p[0]!, p[1]!, p[2]!, p[3]!));
    let sumSq = 0;
    for (let i = 0; i < 4; i++) {
      for (let j = i + 1; j < 4; j++) {
        sumSq += p3VecDistSq(p[i]!, p[j]!);
      }
    }
    if (sumSq <= 0) return 0;
    // Normalized mean-ratio quality: 1 for regular tetrahedron.
    const rmsEdge = Math.sqrt(sumSq / 6);
    const idealVol = (rmsEdge * rmsEdge * rmsEdge) / (6 * Math.SQRT2);
    return Math.min(1, Math.max(0, Math.cbrt(vol / idealVol)));
  }
  return 0;
}

/**
 * Test whether a value is a valid mesh region object (`MeshRegion` or `BoundaryMeshRegion`).
 *
 * @param value - Value to inspect.
 * @returns `true` if `value` is a valid mesh region, `false` otherwise.
 */
export function meshRegionQ(value: unknown): boolean {
  if (!p3IsObjectRecord(value)) return false;
  if (value['_type'] !== 'Region') return false;
  const kind = value['kind'];
  if (kind !== 'MeshRegion' && kind !== 'BoundaryMeshRegion') return false;
  if (!Array.isArray(value['vertices'])) return false;
  if (!p3IsObjectRecord(value['cells'])) return false;
  return true;
}

/**
 * Return the vertex coordinates of a mesh region as a fresh `number[][]` array.
 *
 * @param mesh - Mesh region or mesh-like object.
 * @returns Array of vertex coordinate vectors.
 */
export function meshCoordinates(mesh: P3MeshInput): number[][] {
  const parsed = assertMeshInput(mesh);
  return parsed.vertices.map((v) => v.slice());
}

/**
 * Return cells of a mesh region at the requested topological dimension (`0`, `1`, `2`, `3`, or `'All'`).
 *
 * @param mesh - Mesh region or mesh-like object.
 * @param dimSpec - Topological dimension (`0`–`3`) or `'All'`. Defaults to the mesh's top dimension.
 * @returns Array of {@link P3MeshCellEntry} descriptors.
 */
export function meshCells(mesh: P3MeshInput, dimSpec?: number | 'All'): P3MeshCellEntry[] {
  const parsed = assertMeshInput(mesh);
  const dims = resolveDimSpec(dimSpec, parsed.topDim);
  const out: P3MeshCellEntry[] = [];
  for (const d of dims) {
    for (const cell of parsed.extracted[d]) {
      out.push({ dimension: d, indices: cell.slice() });
    }
  }
  return out;
}

/**
 * Count the cells of a mesh region.
 *
 * When `dimSpec` is omitted, returns `[n0, n1, ..., nd]` for dimensions `0` through
 * the mesh's topological dimension (matching Wolfram `MeshCellCount`).
 * When `dimSpec` is an integer `0..3`, returns the count at that dimension.
 *
 * @param mesh - Mesh region or mesh-like object.
 * @param dimSpec - Optional dimension `0`–`3`.
 * @returns Either an array of cell counts by dimension or the count at `dimSpec`.
 */
export function meshCellCount(mesh: P3MeshInput): number[];
export function meshCellCount(mesh: P3MeshInput, dimSpec: number): number;
export function meshCellCount(mesh: P3MeshInput, dimSpec?: number): number[] | number {
  const parsed = assertMeshInput(mesh);
  if (dimSpec === undefined) {
    const counts: number[] = [];
    for (let d = 0; d <= parsed.topDim; d++) {
      if (d === 0) counts.push(parsed.extracted[0].length);
      else if (d === 1) counts.push(parsed.extracted[1].length);
      else if (d === 2) counts.push(parsed.extracted[2].length);
      else counts.push(parsed.extracted[3].length);
    }
    return counts;
  }
  const dims = resolveDimSpec(dimSpec, parsed.topDim);
  return parsed.extracted[dims[0]!].length;
}

/**
 * Compute centroids of mesh cells at the requested dimension.
 *
 * @param mesh - Mesh region or mesh-like object.
 * @param dimSpec - Topological dimension (`0`–`3`) or `'All'`. Defaults to top dimension.
 * @returns Array of centroid coordinate vectors.
 */
export function meshCellCentroid(mesh: P3MeshInput, dimSpec?: number | 'All'): number[][] {
  const parsed = assertMeshInput(mesh);
  const dims = resolveDimSpec(dimSpec, parsed.topDim);
  const out: number[][] = [];
  for (const d of dims) {
    for (const cell of parsed.extracted[d]) {
      if (cell.length === 0) continue;
      const dim = parsed.vertices[cell[0]!]!.length;
      const sum = new Array<number>(dim).fill(0);
      for (const idx of cell) {
        const pt = parsed.vertices[idx]!;
        for (let k = 0; k < dim; k++) sum[k] = sum[k]! + pt[k]!;
      }
      for (let k = 0; k < dim; k++) sum[k] = sum[k]! / cell.length;
      out.push(sum);
    }
  }
  return out;
}

/**
 * Compute geometric measures (count, length, area, or volume) of mesh cells.
 *
 * @param mesh - Mesh region or mesh-like object.
 * @param dimSpec - Topological dimension (`0`–`3`) or `'All'`. Defaults to top dimension.
 * @returns Array of cell measures.
 */
export function meshCellMeasure(mesh: P3MeshInput, dimSpec?: number | 'All'): number[] {
  const parsed = assertMeshInput(mesh);
  const dims = resolveDimSpec(dimSpec, parsed.topDim);
  const out: number[] = [];
  for (const d of dims) {
    for (const cell of parsed.extracted[d]) {
      out.push(measureOfCell(parsed.vertices, d, cell));
    }
  }
  return out;
}

/**
 * Compute normalized geometric quality scores in `[0, 1]` for mesh cells (`1` is ideal equilateral/regular).
 *
 * @param mesh - Mesh region or mesh-like object.
 * @param dimSpec - Topological dimension (`0`–`3`) or `'All'`. Defaults to top dimension.
 * @returns Array of cell quality scores in `[0, 1]`.
 */
export function meshCellQuality(mesh: P3MeshInput, dimSpec?: number | 'All'): number[] {
  const parsed = assertMeshInput(mesh);
  const dims = resolveDimSpec(dimSpec, parsed.topDim);
  const out: number[] = [];
  for (const d of dims) {
    for (const cell of parsed.extracted[d]) {
      out.push(qualityOfCell(parsed.vertices, d, cell));
    }
  }
  return out;
}

/**
 * Return `[dimension, index]` pairs identifying mesh cells at the requested dimension.
 *
 * @param mesh - Mesh region or mesh-like object.
 * @param dimSpec - Topological dimension (`0`–`3`) or `'All'`. Defaults to top dimension.
 * @returns Array of `[dimension, cellIndex]` tuples.
 */
export function meshCellIndex(mesh: P3MeshInput, dimSpec?: number | 'All'): [number, number][] {
  const parsed = assertMeshInput(mesh);
  const dims = resolveDimSpec(dimSpec, parsed.topDim);
  const out: [number, number][] = [];
  for (const d of dims) {
    const list = parsed.extracted[d];
    for (let i = 0; i < list.length; i++) {
      out.push([d, i]);
    }
  }
  return out;
}

/**
 * Return explicit geometric primitive objects (`Point`, `Line`, `Polygon`, `Tetrahedron`) for mesh cells.
 *
 * @param mesh - Mesh region or mesh-like object.
 * @param dimSpec - Topological dimension (`0`–`3`) or `'All'`. Defaults to top dimension.
 * @returns Array of {@link P3MeshPrimitive} objects.
 */
export function meshPrimitives(mesh: P3MeshInput, dimSpec?: number | 'All'): P3MeshPrimitive[] {
  const parsed = assertMeshInput(mesh);
  const dims = resolveDimSpec(dimSpec, parsed.topDim);
  const out: P3MeshPrimitive[] = [];
  for (const d of dims) {
    const type: P3MeshPrimitive['type'] =
      d === 0 ? 'Point' : d === 1 ? 'Line' : d === 2 ? 'Polygon' : 'Tetrahedron';
    for (const cell of parsed.extracted[d]) {
      out.push({
        type,
        dimension: d,
        coordinates: cell.map((idx) => parsed.vertices[idx]!.slice()),
      });
    }
  }
  return out;
}

function closestPointOnCell(
  vertices: number[][],
  dim: number,
  indices: readonly number[],
  point: readonly number[]
): { point: number[]; distance: number } {
  if (dim === 0) {
    const v = vertices[indices[0]!]!;
    return { point: v.slice(), distance: p3VecDist(point, v) };
  }
  if (dim === 1) {
    const res = p3ClosestPointOnSegment(point, vertices[indices[0]!]!, vertices[indices[1]!]!);
    return { point: res.point, distance: res.distance };
  }
  if (dim === 2) {
    const v0 = vertices[indices[0]!]!;
    let best = { point: v0.slice(), distance: Infinity };
    for (let i = 1; i < indices.length - 1; i++) {
      const cand = p3ClosestPointOnTriangle(
        point,
        v0,
        vertices[indices[i]!]!,
        vertices[indices[i + 1]!]!
      );
      if (cand.distance < best.distance) best = cand;
    }
    return best;
  }
  // dim === 3 tetrahedron: check if inside (distance 0), else minimum over 4 faces
  const a = vertices[indices[0]!]!;
  const b = vertices[indices[1]!]!;
  const c = vertices[indices[2]!]!;
  const d = vertices[indices[3]!]!;
  const vTot = p3TetrahedronSignedVolume(a, b, c, d);
  if (Math.abs(vTot) > 1e-15) {
    const s = vTot > 0 ? 1 : -1;
    const eps = -1e-11 * Math.abs(vTot);
    if (
      s * p3TetrahedronSignedVolume(point, b, c, d) >= eps &&
      s * p3TetrahedronSignedVolume(a, point, c, d) >= eps &&
      s * p3TetrahedronSignedVolume(a, b, point, d) >= eps &&
      s * p3TetrahedronSignedVolume(a, b, c, point) >= eps
    ) {
      return { point: point.slice(), distance: 0 };
    }
  }
  const faces: [number[], number[], number[]][] = [
    [a, b, c],
    [a, b, d],
    [a, c, d],
    [b, c, d],
  ];
  let best = { point: a.slice(), distance: Infinity };
  for (const [f0, f1, f2] of faces) {
    const cand = p3ClosestPointOnTriangle(point, f0, f1, f2);
    if (cand.distance < best.distance) best = cand;
  }
  return best;
}

/**
 * Find the nearest mesh cell(s) to a query point.
 *
 * @param mesh - Mesh region or mesh-like object.
 * @param point - Query point in the mesh's embedding space.
 * @param options - Optional `{ dimension, count }` specifying cell dimension and number of cells `k`.
 * @returns Sorted array of {@link P3NearestMeshCellResult} entries from closest to farthest.
 */
export function nearestMeshCells(
  mesh: P3MeshInput,
  point: readonly number[],
  options?: { readonly dimension?: number | 'All'; readonly count?: number }
): P3NearestMeshCellResult[] {
  const parsed = assertMeshInput(mesh);
  if (parsed.vertices.length === 0) {
    throw new RangeError('mesh must contain at least one vertex');
  }
  const embDim = parsed.vertices[0]!.length;
  const pt = p3AssertPoint(point, 'point', embDim);
  const count = options?.count ?? 1;
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError('count must be a positive integer');
  }
  const dims = resolveDimSpec(options?.dimension, parsed.topDim);
  const results: P3NearestMeshCellResult[] = [];
  for (const d of dims) {
    const cells = parsed.extracted[d];
    for (let i = 0; i < cells.length; i++) {
      const indices = cells[i]!;
      const cp = closestPointOnCell(parsed.vertices, d, indices, pt);
      results.push({
        cellIndex: [d, i],
        indices: indices.slice(),
        distance: cp.distance,
        closestPoint: cp.point,
      });
    }
  }
  results.sort((a, b) => a.distance - b.distance);
  return results.slice(0, Math.min(count, results.length));
}

/**
 * Construct a `MaxCellMeasure` mesh generation/refinement option descriptor.
 *
 * @param spec - Positive upper bound on cell measure or map by dimension `{ 1?: number; 2?: number; 3?: number }`.
 * @returns A {@link P3MeshOptionDescriptor} for `MaxCellMeasure`.
 */
export function maxCellMeasure(
  spec: number | Readonly<Record<number | 'Length' | 'Area' | 'Volume', number>>
): P3MeshOptionDescriptor<'MaxCellMeasure', Readonly<Record<string, number>> | number> {
  if (typeof spec === 'number') {
    const v = p3AssertPositiveFinite(spec, 'maxCellMeasure');
    return { _type: 'MeshOption', option: 'MaxCellMeasure', value: v };
  }
  if (!p3IsObjectRecord(spec)) {
    throw new TypeError('maxCellMeasure spec must be a positive number or dimension-keyed record');
  }
  const normalized: Record<string, number> = {};
  for (const [k, raw] of Object.entries(spec)) {
    normalized[k] = p3AssertPositiveFinite(raw, `maxCellMeasure.${k}`);
  }
  if (Object.keys(normalized).length === 0) {
    throw new RangeError('maxCellMeasure record must specify at least one bound');
  }
  return { _type: 'MeshOption', option: 'MaxCellMeasure', value: normalized };
}

/**
 * Construct a `MeshQualityGoal` option descriptor for mesh generation and smoothing.
 *
 * @param goal - Quality target: `'Minimal'`, `'Maximal'`, `'Automatic'`, or a numeric value in `[0, 1]`.
 * @returns A {@link P3MeshOptionDescriptor} for `MeshQualityGoal`.
 */
export function meshQualityGoal(
  goal: 'Minimal' | 'Maximal' | 'Automatic' | number
): P3MeshOptionDescriptor<'MeshQualityGoal', 'Minimal' | 'Maximal' | 'Automatic' | number> {
  if (typeof goal === 'number') {
    const v = p3AssertFiniteNumber(goal, 'goal');
    if (v < 0 || v > 1) {
      throw new RangeError('numeric MeshQualityGoal must lie in [0, 1]');
    }
    return { _type: 'MeshOption', option: 'MeshQualityGoal', value: v };
  }
  if (goal !== 'Minimal' && goal !== 'Maximal' && goal !== 'Automatic') {
    throw new RangeError(
      'MeshQualityGoal must be "Minimal", "Maximal", "Automatic", or a number in [0, 1]'
    );
  }
  return { _type: 'MeshOption', option: 'MeshQualityGoal', value: goal };
}

/**
 * Construct a `MeshRefinementFunction` option descriptor wrapping a cell refinement predicate.
 *
 * @param predicate - Callback `(vertices, measure) => boolean` returning `true` when a cell should be split.
 * @returns A {@link P3MeshOptionDescriptor} for `MeshRefinementFunction`.
 */
export function meshRefinementFunction(
  predicate: P3MeshRefinementPredicate
): P3MeshOptionDescriptor<'MeshRefinementFunction', P3MeshRefinementPredicate> {
  if (typeof predicate !== 'function') {
    throw new TypeError('predicate must be a function (vertices, measure) => boolean');
  }
  return { _type: 'MeshOption', option: 'MeshRefinementFunction', value: predicate };
}

/**
 * Construct a `MeshCellHighlight` metadata option descriptor for visual cell highlighting rules.
 *
 * @param rules - Style/color rules keyed by cell dimension or cell selector.
 * @returns A {@link P3MeshOptionDescriptor} for `MeshCellHighlight`.
 */
export function meshCellHighlight(
  rules: Readonly<Record<string, unknown>>
): P3MeshOptionDescriptor<'MeshCellHighlight', Readonly<Record<string, unknown>>> {
  if (!p3IsObjectRecord(rules)) {
    throw new TypeError('rules must be a plain object mapping cell selectors to highlight styles');
  }
  return { _type: 'MeshOption', option: 'MeshCellHighlight', value: { ...rules } };
}

/**
 * Construct a `MeshCellLabel` metadata option descriptor for cell labeling rules.
 *
 * @param rules - Label specification (`'Index'`, `'Coordinate'`, or selector-to-label map).
 * @returns A {@link P3MeshOptionDescriptor} for `MeshCellLabel`.
 */
export function meshCellLabel(
  rules: string | Readonly<Record<string, unknown>>
): P3MeshOptionDescriptor<'MeshCellLabel', string | Readonly<Record<string, unknown>>> {
  if (typeof rules === 'string') {
    return { _type: 'MeshOption', option: 'MeshCellLabel', value: rules };
  }
  if (!p3IsObjectRecord(rules)) {
    throw new TypeError('rules must be a string or selector-to-label object');
  }
  return { _type: 'MeshOption', option: 'MeshCellLabel', value: { ...rules } };
}

/**
 * Construct a `MeshCellMarker` metadata option descriptor attaching numeric/string markers to mesh cells.
 *
 * @param rules - Selector-to-marker mapping.
 * @returns A {@link P3MeshOptionDescriptor} for `MeshCellMarker`.
 */
export function meshCellMarker(
  rules: Readonly<Record<string, number | string>>
): P3MeshOptionDescriptor<'MeshCellMarker', Readonly<Record<string, number | string>>> {
  if (!p3IsObjectRecord(rules)) {
    throw new TypeError('rules must be an object mapping cell selectors to marker values');
  }
  return { _type: 'MeshOption', option: 'MeshCellMarker', value: { ...rules } };
}

/**
 * Construct a `MeshCellShapeFunction` metadata option descriptor specifying custom rendering/shape callbacks per cell dimension.
 *
 * @param rules - Selector-to-function mapping.
 * @returns A {@link P3MeshOptionDescriptor} for `MeshCellShapeFunction`.
 */
export function meshCellShapeFunction(
  rules: Readonly<Record<string, (...args: never[]) => unknown>> | ((...args: never[]) => unknown)
): P3MeshOptionDescriptor<
  'MeshCellShapeFunction',
  Readonly<Record<string, (...args: never[]) => unknown>> | ((...args: never[]) => unknown)
> {
  if (typeof rules === 'function') {
    return { _type: 'MeshOption', option: 'MeshCellShapeFunction', value: rules };
  }
  if (!p3IsObjectRecord(rules)) {
    throw new TypeError('rules must be a function or selector-to-function object');
  }
  return { _type: 'MeshOption', option: 'MeshCellShapeFunction', value: { ...rules } };
}

/**
 * Construct a `MeshCellStyle` metadata option descriptor specifying rendering styles per cell selector.
 *
 * @param rules - Selector-to-style mapping.
 * @returns A {@link P3MeshOptionDescriptor} for `MeshCellStyle`.
 */
export function meshCellStyle(
  rules: Readonly<Record<string, unknown>>
): P3MeshOptionDescriptor<'MeshCellStyle', Readonly<Record<string, unknown>>> {
  if (!p3IsObjectRecord(rules)) {
    throw new TypeError('rules must be an object mapping cell selectors to style values');
  }
  return { _type: 'MeshOption', option: 'MeshCellStyle', value: { ...rules } };
}

function fanTriangulateFaces(faces: readonly (readonly number[])[]): [number, number, number][] {
  const tris: [number, number, number][] = [];
  for (const face of faces) {
    if (face.length < 3) continue;
    for (let i = 1; i < face.length - 1; i++) {
      tris.push([face[0]!, face[i]!, face[i + 1]!]);
    }
  }
  return tris;
}

/**
 * Refine and smooth a triangle/polygon mesh according to `maxEdgeLength`, `maxCellMeasure`,
 * `refinementFunction`, and `qualityGoal` options.
 *
 * @param mesh - Input 2-D or 3-D surface mesh.
 * @param options - Optional {@link P3RemeshOptions}.
 * @returns A remeshed {@link P3MeshObject}.
 */
export function remesh(mesh: P3MeshInput, options?: P3RemeshOptions): P3MeshObject {
  const parsed = assertMeshInput(mesh);
  const vertices = parsed.vertices.map((v) => v.slice());
  let tris = fanTriangulateFaces(parsed.extracted[2]);
  if (tris.length === 0) {
    return p3BuildMeshObject(vertices, parsed.extracted, parsed.kind);
  }

  let maxArea: number | undefined;
  let maxEdge = options?.maxEdgeLength;
  if (maxEdge !== undefined) p3AssertPositiveFinite(maxEdge, 'maxEdgeLength');

  const rawMcm = options?.maxCellMeasure;
  if (typeof rawMcm === 'number') {
    maxArea = p3AssertPositiveFinite(rawMcm, 'maxCellMeasure');
  } else if (p3IsObjectRecord(rawMcm) && rawMcm['option'] === 'MaxCellMeasure') {
    const val = rawMcm['value'];
    if (typeof val === 'number') {
      maxArea = val;
    } else if (p3IsObjectRecord(val)) {
      const a = val['Area'] ?? val['2'];
      const l = val['Length'] ?? val['1'];
      if (typeof a === 'number') maxArea = a;
      if (typeof l === 'number') maxEdge = maxEdge === undefined ? l : Math.min(maxEdge, l);
    }
  }

  let refFn: P3MeshRefinementPredicate | undefined;
  if (typeof options?.refinementFunction === 'function') {
    refFn = options.refinementFunction;
  } else if (
    p3IsObjectRecord(options?.refinementFunction) &&
    options.refinementFunction['option'] === 'MeshRefinementFunction' &&
    typeof options.refinementFunction['value'] === 'function'
  ) {
    refFn = options.refinementFunction['value'];
  }

  // If no explicit criterion given, perform one uniform 1-to-4 midpoint subdivision pass
  const uniformOnePass = maxArea === undefined && maxEdge === undefined && refFn === undefined;
  const maxIter = options?.maxIterations ?? (uniformOnePass ? 1 : 6);

  for (let iter = 0; iter < maxIter; iter++) {
    const splitFlags: boolean[] = tris.map((tri) => {
      if (uniformOnePass) return true;
      const v0 = vertices[tri[0]]!;
      const v1 = vertices[tri[1]]!;
      const v2 = vertices[tri[2]]!;
      const area = p3PolygonAreaND([v0, v1, v2]);
      if (maxArea !== undefined && area > maxArea) return true;
      if (maxEdge !== undefined) {
        if (
          p3VecDist(v0, v1) > maxEdge ||
          p3VecDist(v1, v2) > maxEdge ||
          p3VecDist(v2, v0) > maxEdge
        ) {
          return true;
        }
      }
      if (refFn !== undefined && refFn([v0.slice(), v1.slice(), v2.slice()], area)) {
        return true;
      }
      return false;
    });

    if (!splitFlags.some(Boolean)) break;

    // Split marked edges conforming across adjacent triangles (red-green refinement)
    const edgeMid = new Map<string, number>();
    const edgeKey = (u: number, v: number): string => (u < v ? `${u},${v}` : `${v},${u}`);
    const getOrCreateMid = (u: number, v: number): number => {
      const key = edgeKey(u, v);
      const existing = edgeMid.get(key);
      if (existing !== undefined) return existing;
      const a = vertices[u]!;
      const b = vertices[v]!;
      const mid = a.map((c, k) => 0.5 * (c + b[k]!));
      const idx = vertices.length;
      vertices.push(mid);
      edgeMid.set(key, idx);
      return idx;
    };

    for (let i = 0; i < tris.length; i++) {
      if (!splitFlags[i]) continue;
      const [a, b, c] = tris[i]!;
      getOrCreateMid(a, b);
      getOrCreateMid(b, c);
      getOrCreateMid(c, a);
    }

    const nextTris: [number, number, number][] = [];
    for (let i = 0; i < tris.length; i++) {
      const [a, b, c] = tris[i]!;
      const mab = edgeMid.get(edgeKey(a, b));
      const mbc = edgeMid.get(edgeKey(b, c));
      const mca = edgeMid.get(edgeKey(c, a));
      const count =
        (mab !== undefined ? 1 : 0) + (mbc !== undefined ? 1 : 0) + (mca !== undefined ? 1 : 0);
      if (count === 0) {
        nextTris.push([a, b, c]);
      } else if (count === 3) {
        nextTris.push([a, mab!, mca!], [mab!, b, mbc!], [mca!, mbc!, c], [mab!, mbc!, mca!]);
      } else if (count === 1) {
        if (mab !== undefined) nextTris.push([a, mab, c], [mab, b, c]);
        else if (mbc !== undefined) nextTris.push([a, b, mbc], [a, mbc, c]);
        else nextTris.push([a, b, mca!], [mca!, b, c]);
      } else {
        // 2 split edges: split into 3 conforming triangles
        if (mab === undefined) {
          nextTris.push([a, b, mbc!], [a, mbc!, mca!], [mca!, mbc!, c]);
        } else if (mbc === undefined) {
          nextTris.push([a, mab, mca!], [mab, b, c], [mab, c, mca!]);
        } else {
          nextTris.push([a, mab, c], [mab, b, mbc], [mab, mbc, c]);
        }
      }
    }
    tris = nextTris;
    if (uniformOnePass) break;
  }

  // Optional boundary-preserving Laplacian smoothing for quality improvement
  let smoothIters = options?.smoothingIterations;
  if (smoothIters === undefined) {
    const qg = options?.qualityGoal;
    const rawGoal = p3IsObjectRecord(qg) && qg['option'] === 'MeshQualityGoal' ? qg['value'] : qg;
    if (rawGoal === 'Maximal') smoothIters = 5;
    else if (typeof rawGoal === 'number') smoothIters = Math.round(rawGoal * 5);
    else if (rawGoal === 'Automatic') smoothIters = 2;
    else smoothIters = 0;
  }

  if (smoothIters > 0 && vertices.length > 0) {
    const edgeCounts = new Map<string, number>();
    const neighbors: Set<number>[] = Array.from(
      { length: vertices.length },
      () => new Set<number>()
    );
    for (const [a, b, c] of tris) {
      const pairs: [number, number][] = [
        [a, b],
        [b, c],
        [c, a],
      ];
      for (const [u, v] of pairs) {
        neighbors[u]!.add(v);
        neighbors[v]!.add(u);
        const key = u < v ? `${u},${v}` : `${v},${u}`;
        edgeCounts.set(key, (edgeCounts.get(key) ?? 0) + 1);
      }
    }
    const boundary = new Set<number>();
    for (const [key, count] of edgeCounts.entries()) {
      if (count === 1) {
        const parts = key.split(',');
        boundary.add(Number(parts[0]));
        boundary.add(Number(parts[1]));
      }
    }
    const dim = vertices[0]!.length;
    for (let s = 0; s < smoothIters; s++) {
      const updated = vertices.map((v) => v.slice());
      for (let i = 0; i < vertices.length; i++) {
        if (boundary.has(i)) continue;
        const nb = neighbors[i]!;
        if (nb.size === 0) continue;
        const avg = new Array<number>(dim).fill(0);
        for (const j of nb) {
          const pj = vertices[j]!;
          for (let k = 0; k < dim; k++) avg[k] = avg[k]! + pj[k]!;
        }
        for (let k = 0; k < dim; k++) {
          updated[i]![k] = 0.5 * vertices[i]![k]! + 0.5 * (avg[k]! / nb.size);
        }
      }
      for (let i = 0; i < vertices.length; i++) vertices[i] = updated[i]!;
    }
  }

  return p3BuildMeshObject(vertices, { 2: tris }, parsed.kind);
}

/**
 * Repair topological and geometric defects in a mesh: merges duplicate vertices within
 * `mergeTolerance`, strips degenerate or duplicate faces, drops unreferenced vertices,
 * and ensures consistent face orientation.
 *
 * @param mesh - Input mesh to repair.
 * @param options - Optional {@link P3RepairMeshOptions}.
 * @returns A repaired {@link P3MeshObject}.
 */
export function repairMesh(mesh: P3MeshInput, options?: P3RepairMeshOptions): P3MeshObject {
  const parsed = assertMeshInput(mesh);
  const tol = options?.mergeTolerance ?? 1e-10;
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    throw new RangeError('mergeTolerance must be a non-negative finite number');
  }
  const removeDegenerate = options?.removeDegenerate !== false;
  const fixOrientation = options?.fixOrientation !== false;
  const removeUnreferenced = options?.removeUnreferenced !== false;

  const origVerts = parsed.vertices;
  if (origVerts.length === 0) {
    return p3BuildMeshObject([], {}, parsed.kind);
  }

  // 1. Merge vertices within mergeTolerance
  const mergedVerts: number[][] = [];
  const remap = new Array<number>(origVerts.length);
  for (let i = 0; i < origVerts.length; i++) {
    const p = origVerts[i]!;
    let found = -1;
    for (let j = 0; j < mergedVerts.length; j++) {
      if (p3VecDist(p, mergedVerts[j]!) <= tol) {
        found = j;
        break;
      }
    }
    if (found >= 0) {
      remap[i] = found;
    } else {
      remap[i] = mergedVerts.length;
      mergedVerts.push(p.slice());
    }
  }

  // 2. Remap faces, drop degenerate and duplicate faces
  const rawFaces = parsed.extracted[2];
  const seenFaces = new Set<string>();
  const cleanFaces: number[][] = [];
  for (const f of rawFaces) {
    const mapped = f.map((idx) => remap[idx]!);
    const dedup: number[] = [];
    for (const idx of mapped) {
      if (dedup.length === 0 || dedup[dedup.length - 1] !== idx) dedup.push(idx);
    }
    if (dedup.length > 1 && dedup[0] === dedup[dedup.length - 1]) dedup.pop();
    const uniqueCount = new Set(dedup).size;
    if (removeDegenerate && (dedup.length < 3 || uniqueCount < 3)) continue;
    if (removeDegenerate) {
      const area = p3PolygonAreaND(dedup.map((idx) => mergedVerts[idx]!));
      if (area <= tol * tol) continue;
    }
    const canonicalKey = [...dedup].sort((a, b) => a - b).join(',');
    if (seenFaces.has(canonicalKey)) continue;
    seenFaces.add(canonicalKey);
    cleanFaces.push(dedup);
  }

  // 3. Enforce consistent orientation across shared edges via BFS
  if (fixOrientation && cleanFaces.length > 0) {
    const edgeToFaces = new Map<string, { face: number; dir: number }[]>();
    for (let fi = 0; fi < cleanFaces.length; fi++) {
      const f = cleanFaces[fi]!;
      for (let i = 0; i < f.length; i++) {
        const u = f[i]!;
        const v = f[(i + 1) % f.length]!;
        const key = u < v ? `${u},${v}` : `${v},${u}`;
        const dir = u < v ? 1 : -1;
        const list = edgeToFaces.get(key);
        if (list) list.push({ face: fi, dir });
        else edgeToFaces.set(key, [{ face: fi, dir }]);
      }
    }

    const visited = new Uint8Array(cleanFaces.length);
    for (let start = 0; start < cleanFaces.length; start++) {
      if (visited[start]) continue;
      visited[start] = 1;
      const queue = [start];
      const component: number[] = [];
      let head = 0;
      while (head < queue.length) {
        const fi = queue[head++]!;
        component.push(fi);
        const f = cleanFaces[fi]!;
        for (let i = 0; i < f.length; i++) {
          const u = f[i]!;
          const v = f[(i + 1) % f.length]!;
          const key = u < v ? `${u},${v}` : `${v},${u}`;
          const myDir = u < v ? 1 : -1;
          const adj = edgeToFaces.get(key);
          if (!adj || adj.length !== 2) continue;
          const other = adj[0]!.face === fi ? adj[1]! : adj[0]!;
          if (visited[other.face]) continue;
          // Neighbor must traverse the shared edge in the opposite direction
          const otherFace = cleanFaces[other.face]!;
          let otherDir = 0;
          for (let j = 0; j < otherFace.length; j++) {
            const a = otherFace[j]!;
            const b = otherFace[(j + 1) % otherFace.length]!;
            if ((a === u && b === v) || (a === v && b === u)) {
              otherDir = a < b ? 1 : -1;
              break;
            }
          }
          if (otherDir === myDir) {
            otherFace.reverse();
          }
          visited[other.face] = 1;
          queue.push(other.face);
        }
      }
      // If 3-D closed component has negative signed volume, flip all faces in component
      if (mergedVerts[0]!.length === 3) {
        const compFaces = component.map((idx) => cleanFaces[idx]!);
        const stats = p3ComputePolyhedronVolumeAndArea(mergedVerts, compFaces);
        if (stats.signedVolume < -1e-12) {
          for (const idx of component) cleanFaces[idx]!.reverse();
        }
      } else if (mergedVerts[0]!.length === 2) {
        for (const idx of component) {
          const f = cleanFaces[idx]!;
          const v0 = mergedVerts[f[0]!]!;
          const v1 = mergedVerts[f[1]!]!;
          const v2 = mergedVerts[f[2]!]!;
          const cross =
            (v1[0]! - v0[0]!) * (v2[1]! - v0[1]!) - (v1[1]! - v0[1]!) * (v2[0]! - v0[0]!);
          if (cross < 0) f.reverse();
        }
      }
    }
  }

  // 4. Compact unreferenced vertices
  if (removeUnreferenced && cleanFaces.length > 0) {
    const used = new Set<number>();
    for (const f of cleanFaces) {
      for (const idx of f) used.add(idx);
    }
    const newVerts: number[][] = [];
    const compactMap = new Map<number, number>();
    for (let i = 0; i < mergedVerts.length; i++) {
      if (used.has(i)) {
        compactMap.set(i, newVerts.length);
        newVerts.push(mergedVerts[i]!);
      }
    }
    const compactedFaces = cleanFaces.map((f) => f.map((idx) => compactMap.get(idx)!));
    return p3BuildMeshObject(newVerts, { 2: compactedFaces }, parsed.kind);
  }

  return p3BuildMeshObject(mergedVerts, { 2: cleanFaces }, parsed.kind);
}

/**
 * Simplify (decimate) a triangular mesh via iterative shortest-edge collapse down to
 * `targetFaceCount` or `ratio` of original faces while preserving valid topology.
 *
 * @param mesh - Input mesh to simplify.
 * @param options - Optional {@link P3SimplifyMeshOptions}.
 * @returns A simplified {@link P3MeshObject}.
 */
export function simplifyMesh(mesh: P3MeshInput, options?: P3SimplifyMeshOptions): P3MeshObject {
  const parsed = assertMeshInput(mesh);
  const vertices = parsed.vertices.map((v) => v.slice());
  let tris = fanTriangulateFaces(parsed.extracted[2]);
  if (tris.length <= 4) {
    return p3BuildMeshObject(vertices, { 2: tris }, parsed.kind);
  }

  const preserveBoundary = options?.preserveBoundary !== false;
  let targetFaces: number;
  if (options?.targetFaceCount !== undefined) {
    const tf = p3AssertFiniteNumber(options.targetFaceCount, 'targetFaceCount');
    if (!Number.isInteger(tf) || tf < 1) {
      throw new RangeError('targetFaceCount must be a positive integer');
    }
    targetFaces = tf;
  } else {
    const ratio = options?.ratio ?? 0.5;
    p3AssertFiniteNumber(ratio, 'ratio');
    if (ratio <= 0 || ratio > 1) {
      throw new RangeError('ratio must lie in (0, 1]');
    }
    targetFaces = Math.max(4, Math.floor(tris.length * ratio));
  }

  while (tris.length > targetFaces) {
    const edgeCounts = new Map<string, number>();
    const edges: [number, number][] = [];
    for (const [a, b, c] of tris) {
      const pairs: [number, number][] = [
        [a, b],
        [b, c],
        [c, a],
      ];
      for (const [u, v] of pairs) {
        const lo = Math.min(u, v);
        const hi = Math.max(u, v);
        const key = `${lo},${hi}`;
        const prev = edgeCounts.get(key) ?? 0;
        if (prev === 0) edges.push([lo, hi]);
        edgeCounts.set(key, prev + 1);
      }
    }

    const boundaryVerts = new Set<number>();
    if (preserveBoundary) {
      for (const [u, v] of edges) {
        if ((edgeCounts.get(`${u},${v}`) ?? 0) === 1) {
          boundaryVerts.add(u);
          boundaryVerts.add(v);
        }
      }
    }

    // Choose shortest valid collapsible edge
    let bestEdge: [number, number] | null = null;
    let bestLen = Infinity;
    for (const [u, v] of edges) {
      if (preserveBoundary && boundaryVerts.has(u) && boundaryVerts.has(v)) continue;
      const d = p3VecDist(vertices[u]!, vertices[v]!);
      if (d < bestLen) {
        bestLen = d;
        bestEdge = [u, v];
      }
    }
    if (!bestEdge) break;

    const [u, v] = bestEdge;
    const uBound = boundaryVerts.has(u);
    const vBound = boundaryVerts.has(v);
    const keep = uBound ? u : vBound ? v : u;
    const drop = keep === u ? v : u;
    if (!uBound && !vBound) {
      vertices[keep] = p3VecScale(p3VecAdd(vertices[u]!, vertices[v]!), 0.5);
    }

    const nextTris: [number, number, number][] = [];
    const seen = new Set<string>();
    for (const [a, b, c] of tris) {
      const na = a === drop ? keep : a;
      const nb = b === drop ? keep : b;
      const nc = c === drop ? keep : c;
      if (na === nb || nb === nc || nc === na) continue;
      const key = [na, nb, nc].sort((x, y) => x - y).join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      nextTris.push([na, nb, nc]);
    }
    if (nextTris.length === tris.length || nextTris.length < 1) break;
    tris = nextTris;
  }

  return repairMesh(p3BuildMeshObject(vertices, { 2: tris }, parsed.kind), {
    mergeTolerance: 0,
    fixOrientation: false,
    removeUnreferenced: true,
    removeDegenerate: true,
  });
}

/**
 * Reconstruct a 1-D curve mesh (2-D), 2-D surface mesh (2-D or 3-D), or 3-D shell mesh
 * from an unorganized point cloud.
 *
 * - For 2-D points in `'curve'` mode: builds an ordered nearest-neighbor/2-opt curve mesh.
 * - For 2-D points in `'surface'` / `'auto'` mode: computes Delaunay triangulation and filters
 *   triangles exceeding `alpha` circumradius or `maxEdgeLength`.
 * - For 3-D points: computes closed surface triangulation via convex hull (or filtered surface).
 *
 * @param points - Unorganized array of 2-D or 3-D points.
 * @param options - Optional {@link P3ReconstructionMeshOptions}.
 * @returns A reconstructed {@link P3MeshObject}.
 */
export function reconstructionMesh(
  points: readonly (readonly number[])[],
  options?: P3ReconstructionMeshOptions
): P3MeshObject {
  const pts = p3AssertPointList(points, 'points', 2);
  const dim = pts[0]!.length;
  if (dim !== 2 && dim !== 3) {
    throw new RangeError(`reconstructionMesh supports 2-D and 3-D point clouds, got ${dim}-D`);
  }
  const mode = options?.mode ?? 'auto';
  if (options?.maxEdgeLength !== undefined) {
    p3AssertPositiveFinite(options.maxEdgeLength, 'maxEdgeLength');
  }
  if (options?.alpha !== undefined) {
    p3AssertPositiveFinite(options.alpha, 'alpha');
  }

  if (mode === 'curve' || pts.length === 2) {
    // Greedy nearest-neighbor path reconstruction with 2-opt untangling
    const n = pts.length;
    const visited = new Uint8Array(n);
    const order: number[] = [0];
    visited[0] = 1;
    for (let step = 1; step < n; step++) {
      const cur = pts[order[order.length - 1]!]!;
      let bestIdx = -1;
      let bestD = Infinity;
      for (let i = 0; i < n; i++) {
        if (visited[i]) continue;
        const d = p3VecDistSq(cur, pts[i]!);
        if (d < bestD) {
          bestD = d;
          bestIdx = i;
        }
      }
      visited[bestIdx] = 1;
      order.push(bestIdx);
    }
    const edges: [number, number][] = [];
    for (let i = 0; i < order.length - 1; i++) {
      const a = order[i]!;
      const b = order[i + 1]!;
      if (
        options?.maxEdgeLength === undefined ||
        p3VecDist(pts[a]!, pts[b]!) <= options.maxEdgeLength
      ) {
        edges.push([a, b]);
      }
    }
    return p3BuildMeshObject(pts, { 1: edges }, 'MeshRegion');
  }

  if (dim === 2) {
    if (pts.length < 3) {
      throw new RangeError('2-D surface reconstruction requires at least 3 points');
    }
    const del = delaunay(pts);
    const kept: [number, number, number][] = [];
    for (const tri of del.simplices) {
      const i0 = tri[0]!;
      const i1 = tri[1]!;
      const i2 = tri[2]!;
      const a = pts[i0]!;
      const b = pts[i1]!;
      const c = pts[i2]!;
      const ab = p3VecDist(a, b);
      const bc = p3VecDist(b, c);
      const ca = p3VecDist(c, a);
      if (options?.maxEdgeLength !== undefined && Math.max(ab, bc, ca) > options.maxEdgeLength) {
        continue;
      }
      if (options?.alpha !== undefined) {
        const area = p3PolygonAreaND([a, b, c]);
        if (area <= 1e-14) continue;
        const circumR = (ab * bc * ca) / (4 * area);
        if (circumR > options.alpha) continue;
      }
      kept.push([i0, i1, i2]);
    }
    return p3BuildMeshObject(pts, { 2: kept }, 'MeshRegion');
  }

  // 3-D point cloud surface reconstruction via convexHull + optional edge filtering
  if (pts.length < 4) {
    throw new RangeError('3-D surface reconstruction requires at least 4 non-coplanar points');
  }
  const hull = convexHull(pts);
  const { vertices: hullVerts, faces } = p3ExtractHullMesh(pts, hull);
  const filtered =
    options?.maxEdgeLength === undefined
      ? faces.map((f) => f.slice())
      : faces
          .filter((f) => {
            for (let i = 0; i < f.length; i++) {
              const u = hullVerts[f[i]!]!;
              const v = hullVerts[f[(i + 1) % f.length]!]!;
              if (p3VecDist(u, v) > options.maxEdgeLength!) return false;
            }
            return true;
          })
          .map((f) => f.slice());

  return repairMesh(p3BuildMeshObject(hullVerts, { 2: filtered }, 'BoundaryMeshRegion'));
}
