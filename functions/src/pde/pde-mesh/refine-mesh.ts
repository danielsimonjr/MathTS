/**
 * Refinement of triangular meshes ({@link refinemesh}, MATLAB name).
 *
 * @packageDocumentation
 */

import type { PDEInitMeshResult } from '../pde-core/types.js';
import { assertObject, normalizeRegionIDs } from '../pde-core/validation.js';
import { PDEGeometry, buildAnalyticGeometryFromDL } from '../pde-geometry/geometry-base.js';
import { FEMesh, type FEMeshBoundaryEdge } from './fe-mesh.js';
import { refineTriangleMesh } from './mesh-jiggle.js';

/** Options of {@link refinemesh}. */
export interface PDERefineOptions {
  /**
   * `'regular'` divides a triangle into four similar ones; `'longest'` bisects its
   * longest edge (default `'regular'`).
   */
  Method?: 'regular' | 'longest';
  /** 1-based IDs of the triangles to refine (default all). */
  Triangles?: number | readonly number[];
  /** Face IDs whose triangles are refined, in addition to `Triangles`. */
  Subdomains?: number | readonly number[];
  /** Node values to interpolate: one array, or one array per column of values. */
  U?: readonly number[] | ReadonlyArray<readonly number[]>;
  /** Geometry of an `FEMesh` argument; new boundary nodes then lie on its curved edges. */
  Geometry?: PDEGeometry;
}

/** Refined matrices of {@link refinemesh}. */
export interface PDERefineResult extends PDEInitMeshResult {
  /** Interpolated node values, in the form of the `U` option. */
  u?: number[] | number[][];
}

/** Zero-based indices of the marked triangles. */
function markedTriangles(mesh: FEMesh, options: PDERefineOptions): Set<number> {
  const fn = 'refinemesh';
  const { Triangles, Subdomains } = options;
  const marked = new Set<number>();
  const idList = (name: string, ids: number | readonly number[]): number[] => {
    if (Array.isArray(ids) && ids.length === 0) return [];
    return normalizeRegionIDs(`${fn}: ${name}`, ids);
  };
  if (Triangles === undefined && Subdomains === undefined) {
    for (let i = 0; i < mesh.NumElements; i++) marked.add(i);
  }
  for (const id of idList('Triangles', Triangles ?? [])) {
    if (id > mesh.NumElements) throw new RangeError(`${fn}: triangle ${id} does not exist`);
    marked.add(id - 1);
  }
  for (const id of idList('Subdomains', Subdomains ?? [])) {
    if (!mesh.ElementRegions.includes(id)) {
      throw new RangeError(`${fn}: subdomain ${id} does not exist`);
    }
    mesh.ElementRegions.forEach((region, i) => {
      if (region === id) marked.add(i);
    });
  }
  return marked;
}

/** Values at old and new nodes; a new node has the mean of its two neighbours. */
function interpolate(
  values: readonly number[],
  nodes: number,
  parents: ReadonlyArray<readonly [number, number]>
): number[] {
  if (values.length !== nodes || values.some((x) => typeof x !== 'number')) {
    throw new RangeError(`refinemesh: U must have ${nodes} numbers per column`);
  }
  const all = values.slice();
  for (const [a, b] of parents) all.push(0.5 * (all[a - 1] + all[b - 1]));
  return all;
}

const isColumns = (
  u: readonly number[] | ReadonlyArray<readonly number[]>
): u is ReadonlyArray<readonly number[]> => Array.isArray(u[0]);

/** Validate MATLAB mesh matrices and convert them to a mesh. */
function meshOfPet(p: unknown, e: unknown, t: unknown): FEMesh {
  const matrix = (name: string, value: unknown, rows: number): number[][] => {
    if (!Array.isArray(value) || value.length < rows || !value.every(Array.isArray)) {
      throw new TypeError(`refinemesh: ${name} must be a matrix with ${rows} rows`);
    }
    const width = value[0].length;
    for (const row of value) {
      if (row.length !== width || row.some((x: unknown) => !Number.isFinite(x))) {
        throw new RangeError(`refinemesh: ${name} must have finite rows of one length`);
      }
    }
    return value;
  };
  const nodes = matrix('p', p, 2).slice(0, 2);
  const edges = matrix('e', e, 7);
  const elements = matrix('t', t, 4);
  if (elements.length > 4) {
    throw new RangeError('refinemesh: t must be the matrix of a linear mesh with 4 rows');
  }
  const count = nodes[0].length;
  const ids = [...elements.slice(0, 3), ...edges.slice(0, 2)].flat();
  if (ids.some((id) => !Number.isInteger(id) || id < 1 || id > count)) {
    throw new RangeError('refinemesh: t and e must refer to nodes of p');
  }
  const boundaryEdges = edges[0].map((n1, i): FEMeshBoundaryEdge => ({
    n1,
    n2: edges[1][i],
    s1: edges[2][i],
    s2: edges[3][i],
    edgeID: edges[4][i],
    leftFace: edges[5][i],
    rightFace: edges[6][i],
  }));
  return new FEMesh({
    dimension: 2,
    nodes,
    elements: elements.slice(0, 3),
    geometricOrder: 'linear',
    maxElementSize: 0,
    minElementSize: 0,
    elementRegions: elements[3],
    boundaryEdges,
  });
}

/**
 * Refine a triangular mesh without hanging nodes (MATLAB `refinemesh`).
 *
 * Neighbours of refined triangles are divided too where that is necessary. New nodes
 * follow the old ones. On a curved edge of the geometry they lie on the curve.
 *
 * - `refinemesh(mesh, options?)`: refined linear {@link FEMesh}
 * - `refinemesh(g, p, e, t, options?)`: refined matrices `{ p, e, t, u? }`; `g` is a 2-D
 *   geometry or a decomposed geometry matrix
 *
 * @throws RangeError When a marked triangle or subdomain does not exist
 */
export function refinemesh(mesh: FEMesh, options?: PDERefineOptions): FEMesh;
export function refinemesh(
  g: PDEGeometry | number[][],
  p: number[][],
  e: number[][],
  t: number[][],
  options?: PDERefineOptions
): PDERefineResult;
export function refinemesh(
  first: FEMesh | PDEGeometry | number[][],
  second?: PDERefineOptions | number[][],
  e?: number[][],
  t?: number[][],
  last: PDERefineOptions = {}
): FEMesh | PDERefineResult {
  const fn = 'refinemesh';
  let mesh: FEMesh;
  let geometry: PDEGeometry | undefined;
  let options: PDERefineOptions;
  if (first instanceof FEMesh) {
    if (Array.isArray(second)) throw new TypeError(`${fn}: options must be an object`);
    if (first.Dimension !== 2) throw new TypeError(`${fn}: the mesh must be 2-D`);
    mesh = first;
    options = second ?? {};
    geometry = options.Geometry;
  } else {
    options = last;
    if (first instanceof PDEGeometry) geometry = first;
    else if (Array.isArray(first)) geometry = buildAnalyticGeometryFromDL(first);
    else throw new TypeError(`${fn}: the first argument must be a mesh or a 2-D geometry`);
    mesh = meshOfPet(second, e, t);
  }
  assertObject(fn, 'options', options);
  if (geometry !== undefined) {
    if (!(geometry instanceof PDEGeometry)) {
      throw new TypeError(`${fn}: Geometry must be a PDEGeometry`);
    }
    if (geometry.Dimension !== 2) throw new TypeError(`${fn}: the geometry must be 2-D`);
  }
  const method = options.Method ?? 'regular';
  if (method !== 'regular' && method !== 'longest') {
    throw new TypeError(`${fn}: Method must be 'regular' or 'longest'`);
  }
  if (first instanceof FEMesh && options.U !== undefined) {
    throw new TypeError(`${fn}: U needs the form refinemesh(g, p, e, t, options)`);
  }
  if (mesh.GeometricOrder !== 'linear') {
    throw new RangeError(`${fn}: the mesh must be linear (GeometricOrder 'linear')`);
  }
  const marked = markedTriangles(mesh, options);
  const refined = refineTriangleMesh(mesh, marked, { method, geometry });
  if (first instanceof FEMesh) return refined.mesh;
  const { U } = options;
  const result = refined.mesh.toPET();
  if (U === undefined) return result;
  const spread = (column: readonly number[]): number[] =>
    interpolate(column, mesh.NumNodes, refined.parents);
  return { ...result, u: isColumns(U) ? U.map(spread) : spread(U) };
}
