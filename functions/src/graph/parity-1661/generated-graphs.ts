/**
 * Graphs from functions, relations, points and meshes (#1661).
 *
 * @packageDocumentation
 */

import type { DiscreteMeshRegionObject, MeshRegionObject } from '@danielsimonjr/mathts-geometry';
import { assertAllocSize } from '../../shared/limits.js';
import type { Graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import { csgraphShortestPath } from '../parity-1659/csgraph.js';
import {
  assertGraphNonNegativeInt,
  assertGraphPositiveInt,
  resolveNodeIndex,
  type GraphEdge,
  type GraphInput,
  type GraphNode,
  type GraphNodeRef,
} from '../parity-1659/types.js';
import type { EdgeTag } from '../parity-1660/edge-accessors.js';
import { makeGraph } from '../parity-1660/graph-internals.js';

/** Options for {@link nestGraph}, {@link taggedNestGraph} and {@link relationGraph}. */
export interface GeneratedGraphOptions<T> {
  /** Direction of the graph; each function documents its default. */
  readonly directed?: boolean;
  /**
   * Text that identifies a value; two values with the same text are one vertex. The default is the
   * string itself, `String(value)` for another primitive, and the JSON text of an object.
   */
  readonly key?: (value: T) => string;
}

function defaultKey(value: unknown): string {
  if (typeof value !== 'object' || value === null) return String(value);
  return JSON.stringify(value);
}

/** Collects distinct values as named vertices with the attribute `value`. */
class ValueVertices<T> {
  readonly nodes: GraphNode[] = [];
  readonly values: T[] = [];
  private readonly index = new Map<string, number>();

  constructor(private readonly key: (value: T) => string) {}

  /** Index of a value; a new value becomes a new vertex. */
  add(value: T): number {
    const name = this.key(value);
    let id = this.index.get(name);
    if (id === undefined) {
      id = this.nodes.length;
      this.index.set(name, id);
      // A name must not be empty, so an empty text leaves the vertex unnamed.
      this.nodes.push({ id, ...(name === '' ? {} : { name }), attributes: { value } });
      this.values.push(value);
    }
    return id;
  }
}

function nestInto<T>(
  fn: string,
  step: (value: T) => readonly { readonly value: T; readonly tag?: EdgeTag }[],
  start: T | readonly T[],
  n: number,
  options: GeneratedGraphOptions<T>
): Graph {
  assertGraphNonNegativeInt(fn, 'n', n);
  const vertices = new ValueVertices<T>(options.key ?? defaultKey);
  const directed = options.directed ?? true;
  const starts: readonly T[] = Array.isArray(start) ? start : [start as T];
  let front = [...new Set(starts.map((v) => vertices.add(v)))];
  const edges: GraphEdge[] = [];
  const seen = new Set<string>();
  for (let round = 0; round < n && front.length > 0; round++) {
    const next: number[] = [];
    for (const from of front) {
      for (const { value, tag } of step(vertices.values[from])) {
        const known = vertices.nodes.length;
        const to = vertices.add(value);
        assertAllocSize(fn, [vertices.nodes.length]);
        if (to === known) next.push(to);
        const pair = directed || from <= to ? `${from}:${to}` : `${to}:${from}`;
        const key = `${pair}:${typeof tag}:${String(tag)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        edges.push({ from, to, weight: 1, ...(tag === undefined ? {} : { attributes: { tag } }) });
      }
    }
    front = next;
  }
  return makeGraph(directed, vertices.nodes, edges);
}

/**
 * Graph of the repeated application of a function (Wolfram `NestGraph`): an edge leads from `x` to
 * every value of `f(x)`.
 *
 * @param f - Function that returns one value or a list of values
 * @param start - Start value, or a list of start values
 * @param n - Number of applications
 * @param options - Direction (default directed) and vertex identity
 * @returns The graph. A vertex is named by its key and has the attribute `value`; vertices are in
 *   order of discovery.
 *
 * @example
 * nestGraph((x) => [2 * x, 2 * x + 1], 1, 2).numNodes(); // 7
 */
export function nestGraph<T>(
  f: (value: T) => T | readonly T[],
  start: T | readonly T[],
  n: number,
  options: GeneratedGraphOptions<T> = {}
): Graph {
  if (typeof f !== 'function') throw new TypeError('nestGraph: f must be a function');
  return nestInto(
    'nestGraph',
    (x) => {
      const result = f(x);
      const list: readonly T[] = Array.isArray(result) ? result : [result as T];
      return list.map((value) => ({ value }));
    },
    start,
    n,
    options
  );
}

/** Function or functions of {@link taggedNestGraph}. */
export type TaggedNestFunctions<T> =
  | readonly ((value: T) => T | readonly T[])[]
  | Readonly<Record<string, (value: T) => T | readonly T[]>>;

/**
 * Graph of the repeated application of several functions, with edges tagged by the function
 * (Wolfram `TaggedNestGraph`). Edges between the same vertices with different tags are parallel
 * edges.
 *
 * @param functions - List of functions, whose tags are their positions 0, 1, ..., or an object of
 *   functions, whose tags are the property names
 * @param start - Start value, or a list of start values
 * @param n - Number of applications
 * @param options - Direction (default directed) and vertex identity
 * @returns The graph of `nestGraph` for all functions together, with tags that `edgeTags` reads
 *
 * @example
 * edgeTags(taggedNestGraph({ double: (x) => 2 * x, next: (x) => x + 1 }, 1, 1)); // ['double', 'next']
 */
export function taggedNestGraph<T>(
  functions: TaggedNestFunctions<T>,
  start: T | readonly T[],
  n: number,
  options: GeneratedGraphOptions<T> = {}
): Graph {
  const fn = 'taggedNestGraph';
  if (typeof functions !== 'object' || functions === null) {
    throw new TypeError(`${fn}: functions must be a list or an object of functions`);
  }
  const entries: [EdgeTag, unknown][] = Array.isArray(functions)
    ? functions.map((f, i) => [i, f])
    : Object.entries(functions);
  const list = entries.map(([tag, f]) => {
    if (typeof f !== 'function') throw new TypeError(`${fn}: every entry must be a function`);
    return [tag, f as (value: T) => T | readonly T[]] as const;
  });
  return nestInto(
    fn,
    (x) =>
      list.flatMap(([tag, f]) => {
        const result = f(x);
        const values: readonly T[] = Array.isArray(result) ? result : [result as T];
        return values.map((value) => ({ value, tag }));
      }),
    start,
    n,
    options
  );
}

/**
 * Graph of a relation (Wolfram `RelationGraph`): an edge leads from `a` to `b` when
 * `relation(a, b)` is `true`.
 *
 * @param relation - Predicate of two values
 * @param values - Values that become the vertices; equal values become one vertex
 * @param options - Direction and vertex identity. By default the graph is undirected when the
 *   relation is symmetric on the values and directed otherwise. `directed: false` joins two values
 *   when the relation holds in either order.
 * @returns The graph, with loops where `relation(a, a)` holds
 *
 * @example
 * relationGraph((a, b) => a !== b && b % a === 0, [1, 2, 3, 4, 6]).numEdges(); // 7
 */
export function relationGraph<T>(
  relation: (a: T, b: T) => boolean,
  values: readonly T[],
  options: GeneratedGraphOptions<T> = {}
): Graph {
  const fn = 'relationGraph';
  if (typeof relation !== 'function') throw new TypeError(`${fn}: relation must be a function`);
  if (!Array.isArray(values)) throw new TypeError(`${fn}: values must be a list`);
  const vertices = new ValueVertices<T>(options.key ?? defaultKey);
  for (const v of values) vertices.add(v);
  const n = vertices.nodes.length;
  assertAllocSize(fn, [n, n]);
  const holds = vertices.values.map((a) => vertices.values.map((b) => relation(a, b) === true));
  const directed =
    options.directed ?? holds.some((row, i) => row.some((x, j) => x !== holds[j][i]));
  const edges: GraphEdge[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = directed ? 0 : i; j < n; j++) {
      if (holds[i][j] || (!directed && holds[j][i])) edges.push({ from: i, to: j, weight: 1 });
    }
  }
  return makeGraph(directed, vertices.nodes, edges);
}

// ---------------------------------------------------------------------------
// Points
// ---------------------------------------------------------------------------

/** Distance of {@link nearestNeighborGraph}. */
export type PointMetric =
  | 'euclidean'
  | 'manhattan'
  | 'chebyshev'
  | ((a: readonly number[], b: readonly number[]) => number);

/** Options for {@link nearestNeighborGraph}. */
export interface NearestNeighborGraphOptions {
  /**
   * Number of neighbours of each point. The default takes the nearest one and all others at the
   * same distance, or every neighbour within `radius` when a radius is given.
   */
  readonly k?: number;
  /** Largest distance of a neighbour. */
  readonly radius?: number;
  /** Distance function (default `'euclidean'`). */
  readonly metric?: PointMetric;
  /** `true` keeps an edge from each point to its neighbours. The default is an undirected graph. */
  readonly directed?: boolean;
}

const METRICS: Record<string, (a: readonly number[], b: readonly number[]) => number> = {
  euclidean: (a, b) => Math.hypot(...a.map((x, i) => x - b[i])),
  manhattan: (a, b) => a.reduce((acc, x, i) => acc + Math.abs(x - b[i]), 0),
  chebyshev: (a, b) => a.reduce((acc, x, i) => Math.max(acc, Math.abs(x - b[i])), 0),
};

/**
 * Graph that joins every point to its nearest neighbours (Wolfram `NearestNeighborGraph`).
 *
 * @param points - Points of equal dimension, or numbers for points on a line
 * @param options - Number of neighbours, radius, metric and direction
 * @returns The graph with one vertex per point. An edge has the distance as its weight, and a
 *   vertex has the point in the attribute `point`. With equal distances the lower index comes
 *   first.
 *
 * @example
 * nearestNeighborGraph([0, 1, 3]).edges.map((e) => [e.from, e.to]); // [[0, 1], [1, 2]]
 */
export function nearestNeighborGraph(
  points: readonly (number | readonly number[])[],
  options: NearestNeighborGraphOptions = {}
): Graph {
  const fn = 'nearestNeighborGraph';
  if (!Array.isArray(points)) throw new TypeError(`${fn}: points must be a list`);
  const rows = points.map((p: unknown): number[] => {
    const row: unknown[] = Array.isArray(p) ? p : [p];
    if (row.length === 0 || !row.every((x) => typeof x === 'number')) {
      throw new TypeError(`${fn}: a point must be a list of numbers`);
    }
    if (!row.every((x) => Number.isFinite(x))) {
      throw new RangeError(`${fn}: coordinates must be finite`);
    }
    return row as number[];
  });
  if (rows.some((row) => row.length !== rows[0].length)) {
    throw new RangeError(`${fn}: points must have equal dimension`);
  }
  const { k, radius } = options;
  if (k !== undefined) assertGraphPositiveInt(fn, 'k', k);
  if (radius !== undefined && !(radius >= 0)) {
    throw new RangeError(`${fn}: radius must be non-negative`);
  }
  const metric = options.metric ?? 'euclidean';
  const distance = typeof metric === 'function' ? metric : METRICS[metric];
  if (distance === undefined) throw new TypeError(`${fn}: unknown metric "${String(metric)}"`);
  const n = rows.length;
  assertAllocSize(fn, [n, Math.min(k ?? n, n)]);
  const directed = options.directed ?? false;
  const seen = new Set<number>();
  const edges: GraphEdge[] = [];
  rows.forEach((row, i) => {
    const near = rows
      .map((other, j) => ({ j, d: j === i ? Infinity : distance(row, other) }))
      .filter(({ j, d }) => {
        if (typeof d !== 'number' || Number.isNaN(d)) {
          throw new RangeError(`${fn}: the metric must return a number`);
        }
        return j !== i && d <= (radius ?? Infinity);
      })
      .sort((a, b) => a.d - b.d || a.j - b.j);
    const chosen =
      k !== undefined
        ? near.slice(0, k)
        : radius !== undefined
          ? near
          : near.filter(({ d }) => d === near[0].d);
    for (const { j, d } of chosen) {
      const key = directed || i < j ? i * n + j : j * n + i;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({ from: i, to: j, weight: d });
    }
  });
  return makeGraph(
    directed,
    rows.map((point, id) => ({ id, attributes: { point } })),
    edges
  );
}

// ---------------------------------------------------------------------------
// Meshes
// ---------------------------------------------------------------------------

/** Vertices and faces of a surface mesh. */
export interface FaceMesh {
  /** Vertex coordinates. */
  readonly vertices: readonly (readonly number[])[];
  /** Vertex indices around each face. */
  readonly faces: readonly (readonly number[])[];
}

/** Meshes that {@link meshConnectivityGraph} and {@link vertexNormals} read. */
export type GraphMeshInput = DiscreteMeshRegionObject | MeshRegionObject | FaceMesh;

/** Points and cells by dimension. */
interface MeshCells {
  readonly points: readonly (readonly number[])[];
  readonly cells: {
    readonly 1?: readonly (readonly number[])[];
    readonly 2?: readonly (readonly number[])[];
    readonly 3?: readonly (readonly number[])[];
  };
}

function readMesh(fn: string, mesh: GraphMeshInput): MeshCells {
  if (typeof mesh === 'object' && mesh !== null) {
    if ('faces' in mesh && Array.isArray(mesh.faces) && Array.isArray(mesh.vertices)) {
      return { points: mesh.vertices, cells: { 2: mesh.faces } };
    }
    if ('points' in mesh && Array.isArray(mesh.points) && Array.isArray(mesh.cells)) {
      // Simplices of one dimension: lines, triangles or tetrahedra.
      const size = mesh.cells.length === 0 ? 0 : mesh.cells[0].length;
      return { points: mesh.points, cells: { [size - 1]: mesh.cells } };
    }
    if ('vertices' in mesh && 'cells' in mesh && Array.isArray(mesh.vertices)) {
      return { points: mesh.vertices, cells: mesh.cells };
    }
  }
  throw new TypeError(`${fn}: expected a mesh region, or { vertices, faces }`);
}

/** Sides of a hexahedron with the corners in the order of `arrayMesh`. */
const HEXAHEDRON_SIDES = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [1, 2, 6, 5],
  [2, 3, 7, 6],
  [3, 0, 4, 7],
];

/** Boundary pieces of a cell, one dimension lower. */
function cellSides(fn: string, cell: readonly number[], dimension: number): number[][] {
  if (dimension === 1) return cell.map((v) => [v]);
  if (dimension === 2) return cell.map((v, i) => [v, cell[(i + 1) % cell.length]]);
  if (cell.length === 4) return cell.map((_, skip) => cell.filter((_v, i) => i !== skip));
  if (cell.length === 8) return HEXAHEDRON_SIDES.map((side) => side.map((i) => cell[i]));
  throw new RangeError(`${fn}: a cell of dimension 3 must be a tetrahedron or a hexahedron`);
}

const cellKey = (cell: readonly number[]): string => [...cell].sort((a, b) => a - b).join();

/** Cells of one dimension: the stored ones and the sides of the higher cells, each once. */
function cellsOfDimension(
  fn: string,
  mesh: MeshCells,
  dimension: 1 | 2 | 3
): readonly (readonly number[])[] {
  const found = new Map<string, readonly number[]>();
  const add = (cell: readonly number[]): void => {
    const key = cellKey(cell);
    if (!found.has(key)) found.set(key, cell);
  };
  mesh.cells[dimension]?.forEach(add);
  if (dimension < 3) {
    const higher = (dimension + 1) as 2 | 3;
    for (const cell of cellsOfDimension(fn, mesh, higher)) {
      cellSides(fn, cell, higher).forEach(add);
    }
  }
  return [...found.values()];
}

/**
 * Connectivity graph of the cells of a mesh (Wolfram `MeshConnectivityGraph`).
 *
 * For dimension 0 the vertices are the points of the mesh, joined when a line of the mesh joins
 * them. For dimension `d >= 1` they are the cells of dimension `d`, joined when they share a cell
 * of dimension `d - 1`: lines with a common point, polygons with a common side, solids with a
 * common face.
 *
 * @param mesh - Mesh region (`MeshRegion`, `arrayMesh`, `delaunayMesh`, ...), or
 *   `{ vertices, faces }`
 * @param dimension - Dimension of the cells: 0 (default), 1, 2 or 3
 * @returns The undirected graph. The attribute `cell` of a vertex has the point indices of its cell.
 */
export function meshConnectivityGraph(mesh: GraphMeshInput, dimension: 0 | 1 | 2 | 3 = 0): Graph {
  const fn = 'meshConnectivityGraph';
  if (![0, 1, 2, 3].includes(dimension)) {
    throw new RangeError(`${fn}: dimension must be 0, 1, 2 or 3`);
  }
  const read = readMesh(fn, mesh);
  const cells =
    dimension === 0 ? read.points.map((_, i) => [i]) : cellsOfDimension(fn, read, dimension);
  const nodes = cells.map((cell, id) => ({ id, attributes: { cell: [...cell] } }));
  if (dimension === 0) {
    const edges = cellsOfDimension(fn, read, 1).map(([from, to]) => ({ from, to, weight: 1 }));
    return makeGraph(false, nodes, edges);
  }
  const owners = new Map<string, number[]>();
  cells.forEach((cell, id) => {
    for (const side of cellSides(fn, cell, dimension)) {
      const key = cellKey(side);
      const list = owners.get(key);
      if (list === undefined) owners.set(key, [id]);
      else list.push(id);
    }
  });
  const pairs = new Map<string, GraphEdge>();
  for (const list of owners.values()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        if (list[i] === list[j]) continue;
        pairs.set(`${list[i]}:${list[j]}`, { from: list[i], to: list[j], weight: 1 });
      }
    }
  }
  const edges = [...pairs.values()].sort((a, b) => a.from - b.from || a.to - b.to);
  return makeGraph(false, nodes, edges);
}

/** Options for {@link vertexNormals}. */
export interface VertexNormalsOptions {
  /**
   * Weight of the faces at a vertex: their `'area'` (default), their `'angle'` at the vertex, or
   * `'uniform'`.
   */
  readonly weighting?: 'area' | 'angle' | 'uniform';
}

/**
 * Unit normal vectors at the vertices of a surface in space (Wolfram `VertexNormals`): the weighted
 * mean of the normals of the faces at each vertex.
 *
 * A face `[a, b, c, ...]` has its normal on the side from which the vertices run
 * counterclockwise. With area weights the result for triangles is that of `vertexNormal`.
 *
 * @param mesh - Mesh region with faces, or `{ vertices, faces }`, in three dimensions
 * @param options - Face weights
 * @returns One unit vector per vertex; `[0, 0, 0]` for a vertex without a face or with normals that
 *   cancel
 */
export function vertexNormals(
  mesh: GraphMeshInput,
  options: VertexNormalsOptions = {}
): [number, number, number][] {
  const fn = 'vertexNormals';
  const weighting = options.weighting ?? 'area';
  if (!['area', 'angle', 'uniform'].includes(weighting)) {
    throw new TypeError(`${fn}: weighting must be 'area', 'angle' or 'uniform'`);
  }
  const { points, cells } = readMesh(fn, mesh);
  const faces = cells[2] ?? [];
  if (cells[2] === undefined && cells[3] !== undefined) {
    throw new RangeError(`${fn}: a solid mesh has no surface normals; use its boundary mesh`);
  }
  for (const p of points) {
    if (!Array.isArray(p) || p.length !== 3 || !p.every((x) => typeof x === 'number')) {
      throw new TypeError(`${fn}: vertices must be points [x, y, z]`);
    }
    if (!p.every((x) => Number.isFinite(x))) {
      throw new RangeError(`${fn}: coordinates must be finite`);
    }
  }
  const total = points.map((): [number, number, number] => [0, 0, 0]);
  for (const face of faces) {
    if (face.length < 3) throw new RangeError(`${fn}: a face needs at least three vertices`);
    for (const v of face) {
      if (!Number.isSafeInteger(v) || v < 0 || v >= points.length) {
        throw new RangeError(`${fn}: face vertex ${v} out of bounds`);
      }
    }
    // Newell's sum: twice the vector area of the face.
    const sum: [number, number, number] = [0, 0, 0];
    const origin = points[face[0]];
    for (let i = 1; i + 1 < face.length; i++) {
      const c = cross(minus(points[face[i]], origin), minus(points[face[i + 1]], origin));
      for (let axis = 0; axis < 3; axis++) sum[axis] += c[axis];
    }
    const length = Math.hypot(...sum);
    if (length === 0) continue;
    face.forEach((v, i) => {
      let weight = 1 / length;
      if (weighting === 'area') {
        weight = 1;
      } else if (weighting === 'angle') {
        const before = minus(points[face[(i + face.length - 1) % face.length]], points[v]);
        const after = minus(points[face[(i + 1) % face.length]], points[v]);
        weight *= Math.atan2(Math.hypot(...cross(after, before)), dot(after, before));
      }
      for (let axis = 0; axis < 3; axis++) total[v][axis] += weight * sum[axis];
    });
  }
  return total.map((sum) => {
    const length = Math.hypot(...sum);
    return length === 0 ? [0, 0, 0] : [sum[0] / length, sum[1] / length, sum[2] / length];
  });
}

const minus = (a: readonly number[], b: readonly number[]): number[] => a.map((x, i) => x - b[i]);
const dot = (a: readonly number[], b: readonly number[]): number =>
  a.reduce((acc, x, i) => acc + x * b[i], 0);
const cross = (a: readonly number[], b: readonly number[]): [number, number, number] => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

// ---------------------------------------------------------------------------
// Shortest path function
// ---------------------------------------------------------------------------

/** Options for {@link shortestPathFunction}. */
export interface ShortestPathFunctionOptions {
  /** `false` counts edges and ignores weights. Default `true`. */
  readonly weighted?: boolean;
}

/** Precomputed shortest paths of a graph; see {@link shortestPathFunction}. */
export interface ShortestPathFunction {
  /** Vertices of a shortest path from `s` to `t`, both included; `[]` when there is none. */
  (s: GraphNodeRef, t: GraphNodeRef): number[];
  /** Length of a shortest path from `s` to `t`; `Infinity` when there is none. */
  distance(s: GraphNodeRef, t: GraphNodeRef): number;
}

/**
 * Function that gives shortest paths between any two vertices (Wolfram `ShortestPathFunction`, the
 * result of `FindShortestPath[g, All, All]`). All distances are computed once.
 *
 * @param input - Graph object or square adjacency matrix. Negative weights are allowed without a
 *   negative cycle; an edge of weight 0 is refused.
 * @param options - Weighting
 * @returns A function `(s, t) => path` with a method `distance(s, t)`
 * @throws RangeError if the graph has a negative cycle
 *
 * @example
 * const path = shortestPathFunction(cycleGraph(5));
 * path(0, 2); // [0, 1, 2]
 * path.distance(0, 2); // 2
 */
export function shortestPathFunction(
  input: GraphInput,
  options: ShortestPathFunctionOptions = {}
): ShortestPathFunction {
  const fn = 'shortestPathFunction';
  const g = asGraphObject(fn, input);
  const weighted = options.weighted ?? true;
  if (weighted && g.edges.some((e) => e.weight === 0)) {
    throw new RangeError(`${fn}: an edge of weight 0 has no matrix form; use weighted: false`);
  }
  const { distances, predecessors } =
    g.nodes.length === 0
      ? { distances: [] as number[][], predecessors: [] as number[][] }
      : csgraphShortestPath(g.toAdjacency({ multiEdge: 'min' }), {
          directed: g.directed,
          unweighted: !weighted,
          returnPredecessors: true,
        });
  const dist = distances as number[][];
  const previous = predecessors as number[][];
  const path = (s: GraphNodeRef, t: GraphNodeRef): number[] => {
    const from = resolveNodeIndex(fn, g, s);
    let at = resolveNodeIndex(fn, g, t);
    if (dist[from][at] === Infinity) return [];
    const out = [at];
    while (at !== from) {
      at = previous[from][at];
      out.push(at);
    }
    return out.reverse();
  };
  const distance = (s: GraphNodeRef, t: GraphNodeRef): number =>
    dist[resolveNodeIndex(fn, g, s)][resolveNodeIndex(fn, g, t)];
  return Object.assign(path, { distance });
}
