/**
 * Conversions between directed, undirected, simple and weighted graphs, and graph predicates
 * (#1661).
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { directedEdge, type Graph } from '../parity-1659/graph-object.js';
import { asGraphObject, simplifyGraph } from '../parity-1659/graph-ops.js';
import { transClosure, transReduction } from '../parity-1659/structural-measures.js';
import {
  isGraphLike,
  isSymmetricMatrix,
  type EdgeAggregation,
  type GraphEdge,
  type GraphInput,
  type GraphNodeRef,
} from '../parity-1659/types.js';
import { isTreeObject } from '../parity-1660/graph-families.js';
import {
  isWeaklyConnectedObject,
  makeGraph,
  rebuildGraph,
} from '../parity-1660/graph-internals.js';

/** Undirected edge specification returned by {@link undirectedEdge}. */
export interface UndirectedEdgeSpec {
  /** One end: vertex index or name. */
  readonly from: GraphNodeRef;
  /** Other end: vertex index or name. */
  readonly to: GraphNodeRef;
  /** Edge weight. */
  readonly weight: number;
  /** Discriminant indicating an undirected edge. */
  readonly directed: false;
  /** Optional edge capacity. */
  readonly capacity?: number;
  /** Optional edge attributes. */
  readonly attributes?: Readonly<Record<string, unknown>>;
}

/**
 * Undirected edge (Wolfram `UndirectedEdge`), for use in an edge list of `graph`. The counterpart
 * of `directedEdge`.
 *
 * @param from - One end: vertex index or name
 * @param to - Other end: vertex index or name
 * @param weight - Edge weight (default 1)
 * @param options - Optional capacity and edge attributes
 * @returns A frozen edge specification with `directed: false`
 */
export function undirectedEdge(
  from: GraphNodeRef,
  to: GraphNodeRef,
  weight = 1,
  options?: { readonly capacity?: number; readonly attributes?: Readonly<Record<string, unknown>> }
): UndirectedEdgeSpec {
  for (const end of [from, to]) {
    if (typeof end !== 'number' && typeof end !== 'string') {
      throw new TypeError('undirectedEdge: an end must be a vertex index or name');
    }
  }
  return Object.freeze({ ...directedEdge(from, to, weight, options), directed: false as const });
}

/** Options for {@link undirectedGraph}. */
export interface UndirectedGraphOptions {
  /** `true` keeps only the edges whose opposite edge also exists. Default `false`. */
  readonly mutual?: boolean;
  /** `true` keeps `u -> v` and `v -> u` as two parallel edges. The default `false` merges them. */
  readonly keepParallelEdges?: boolean;
  /** How the weights of merged edges combine. Default `'first'`. */
  readonly aggregation?: EdgeAggregation;
}

/**
 * Undirected version of a graph (Wolfram `UndirectedGraph`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Treatment of opposite edges
 * @returns The undirected graph; an undirected input comes back unchanged
 */
export function undirectedGraph(input: GraphInput, options: UndirectedGraphOptions = {}): Graph {
  const g = asGraphObject('undirectedGraph', input);
  if (!g.directed) return g;
  const present = new Set(g.edges.map((e) => `${e.from}:${e.to}`));
  const edges =
    options.mutual === true ? g.edges.filter((e) => present.has(`${e.to}:${e.from}`)) : g.edges;
  const plain = makeGraph(false, g.nodes, edges, g.annotations);
  if (options.keepParallelEdges === true) return plain;
  return plain.simplify({ aggregation: options.aggregation ?? 'first', omitSelfLoops: false });
}

/**
 * Reverse every edge of a directed graph (Wolfram `ReverseGraph`).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns The reversed graph; an undirected graph comes back unchanged
 */
export function reverseGraph(input: GraphInput): Graph {
  const g = asGraphObject('reverseGraph', input);
  if (!g.directed) return g;
  return rebuildGraph(
    g,
    g.nodes,
    g.edges.map((e) => ({ ...e, from: e.to, to: e.from }))
  );
}

/**
 * Underlying simple graph (Wolfram `SimpleGraph`): without loops, and with one edge for each set of
 * parallel edges. The same function as `simplifyGraph`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Combination of parallel edges, and `omitSelfLoops`
 * @returns The simple graph
 */
export const simpleGraph = simplifyGraph;

/**
 * Transitive closure (Wolfram `TransitiveClosureGraph`): an edge from `u` to `v` whenever a path
 * leads from `u` to `v`, `u != v`.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns A graph of the same kind. For an undirected graph each component becomes complete.
 */
export function transitiveClosureGraph(input: GraphInput): Graph {
  const g = asGraphObject('transitiveClosureGraph', input);
  const closure = transClosure(bothWays(g));
  if (g.directed) return closure;
  return makeGraph(
    false,
    g.nodes,
    closure.edges.filter((e) => e.from < e.to),
    g.annotations
  );
}

/**
 * Transitive reduction (Wolfram `TransitiveReductionGraph`): a graph with the fewest edges and the
 * same reachability.
 *
 * For an acyclic directed graph the result is unique and a subgraph. A strongly connected component
 * becomes a cycle, whose edges need not be edges of the graph. An undirected graph becomes a
 * spanning forest of its own edges.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns A graph of the same kind
 */
export function transitiveReductionGraph(input: GraphInput): Graph {
  const g = asGraphObject('transitiveReductionGraph', input);
  if (g.directed) return transReduction(g);
  const root = g.nodes.map((node) => node.id);
  const find = (v: number): number => {
    while (root[v] !== v) v = root[v] = root[root[v]];
    return v;
  };
  const kept = g.edges.filter((e) => {
    const a = find(e.from);
    const b = find(e.to);
    root[a] = b;
    return a !== b;
  });
  return rebuildGraph(g, g.nodes, kept);
}

/** Directed graph with unit weights and every undirected edge in both directions. */
function bothWays(g: Graph): Graph {
  const edges = g.edges.map(({ from, to }) => ({ from, to, weight: 1 }));
  const back = g.directed ? [] : edges.map(({ from, to }) => ({ from: to, to: from, weight: 1 }));
  return makeGraph(true, g.nodes, [...edges, ...back], g.annotations);
}

// ---------------------------------------------------------------------------
// Weighted adjacency matrices
// ---------------------------------------------------------------------------

/** Options for {@link weightedAdjacencyGraph}. */
export interface WeightedAdjacencyGraphOptions {
  /** Force a directed or undirected graph. Default: directed when the matrix is not symmetric. */
  readonly directed?: boolean;
  /** Vertex names. */
  readonly names?: readonly string[];
  /** `true` reads an entry 0 as an edge of weight 0. The default `false` reads it as no edge. */
  readonly zeroIsEdge?: boolean;
}

/**
 * Graph from a matrix of edge weights (Wolfram `WeightedAdjacencyGraph`). An entry `Infinity` is
 * no edge.
 *
 * @param matrix - Square matrix of weights
 * @param options - Direction, names and the meaning of 0
 * @returns The weighted graph
 *
 * @example
 * weightedAdjacencyGraph([[Infinity, 3], [3, Infinity]]).edges[0].weight; // 3
 */
export function weightedAdjacencyGraph(
  matrix: NativeMatrixInput<number[][]>,
  options: WeightedAdjacencyGraphOptions = {}
): Graph {
  const fn = 'weightedAdjacencyGraph';
  const rows = nativeMatrixRows(matrix);
  if (!Array.isArray(rows) || !rows.every((r) => Array.isArray(r))) {
    throw new TypeError(`${fn}: expected a square matrix`);
  }
  const n = rows.length;
  for (const row of rows) {
    if (row.length !== n) throw notSquareError(`${fn}: the matrix must be square`);
    for (const w of row) {
      if (typeof w !== 'number') throw new TypeError(`${fn}: weights must be numbers`);
      if (Number.isNaN(w) || w === -Infinity) {
        throw new RangeError(`${fn}: a weight must be finite, or Infinity for no edge`);
      }
    }
  }
  const { names } = options;
  if (names !== undefined && names.length !== n) {
    throw new RangeError(`${fn}: names must have ${n} entries`);
  }
  const symmetric = isSymmetricMatrix(rows);
  const directed = options.directed ?? !symmetric;
  if (!directed && !symmetric) {
    throw new RangeError(`${fn}: an undirected graph needs a symmetric matrix`);
  }
  const edges: GraphEdge[] = [];
  rows.forEach((row, from) => {
    row.forEach((weight, to) => {
      if (weight === Infinity || (weight === 0 && options.zeroIsEdge !== true)) return;
      if (directed || from <= to) edges.push({ from, to, weight });
    });
  });
  const nodes = rows.map((_, id) => (names === undefined ? { id } : { id, name: names[id] }));
  return makeGraph(directed, nodes, edges);
}

/**
 * Matrix of edge weights (Wolfram `WeightedAdjacencyMatrix`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param aggregation - How the weights of parallel edges combine (default `'sum'`)
 * @returns The `n x n` matrix, with 0 where there is no edge
 */
export function weightedAdjacencyMatrix(
  input: GraphInput,
  aggregation: EdgeAggregation = 'sum'
): number[][] {
  return asGraphObject('weightedAdjacencyMatrix', input).toAdjacency({ multiEdge: aggregation });
}

// ---------------------------------------------------------------------------
// Predicates
// ---------------------------------------------------------------------------

/**
 * Test whether a value is an undirected graph (Wolfram `UndirectedGraphQ`).
 *
 * @param value - Any value
 * @returns `true` for an undirected graph object
 */
export function isUndirectedGraph(value: unknown): boolean {
  return isGraphLike(value) && !value.directed;
}

/**
 * Test for a mixture of directed and undirected edges (Wolfram `MixedGraphQ`).
 *
 * A graph object is either directed or undirected as a whole, so it is never mixed. A list of
 * edges from `directedEdge` and `undirectedEdge` can be mixed.
 *
 * @param value - Graph object or list of edge specifications
 * @returns `true` for a list with both kinds of edges
 */
export function isMixedGraph(value: unknown): boolean {
  if (!Array.isArray(value)) return false;
  const kinds = new Set<boolean>();
  for (const e of value as readonly unknown[]) {
    if (typeof e !== 'object' || e === null || !('from' in e) || !('to' in e)) return false;
    kinds.add('directed' in e && e.directed === true);
  }
  return kinds.size === 2;
}

/**
 * Test whether a graph has neither loops nor parallel edges (Wolfram `SimpleGraphQ`). Opposite
 * edges of a directed graph are not parallel.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` for a simple graph
 */
export function isSimpleGraph(input: GraphInput): boolean {
  const g = asGraphObject('isSimpleGraph', input);
  return !g.isMultigraph() && g.edges.every((e) => e.from !== e.to);
}

/**
 * Test whether a graph is a tree: connected and without cycles (Wolfram `TreeGraphQ`). Direction is
 * ignored.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` for a tree; `false` for the graph without vertices
 */
export function isTreeGraph(input: GraphInput): boolean {
  return isTreeObject(asGraphObject('isTreeGraph', input));
}

/**
 * Test whether a graph is a path: a tree without a vertex of degree 3 or more (Wolfram
 * `PathGraphQ`). All edges of a directed path point the same way.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` for a path; one vertex is a path, and the graph without vertices is not
 */
export function isPathGraph(input: GraphInput): boolean {
  const g = asGraphObject('isPathGraph', input);
  const limit = g.directed ? 1 : 2;
  return (
    g.edges.length === g.nodes.length - 1 &&
    isWeaklyConnectedObject(g) &&
    g.outDegree().every((d) => d <= limit) &&
    g.inDegree().every((d) => d <= limit)
  );
}
