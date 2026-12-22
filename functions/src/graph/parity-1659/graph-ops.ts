/**
 * Top-level immutable graph operations, queries, conversions, annotations,
 * capacities, and Boolean graph algebra (#1659).
 *
 * Every query and transformation accepts either a {@link Graph}/{@link Digraph}
 * instance or a dense/MathTS adjacency matrix. Colliding names (`addNode`,
 * `degree`, `simplify`) are intentionally kept distinct at the top level
 * (`addGraphNode`/`addVertex`, `vertexDegree`/`graphDegree`, `simplifyGraph`)
 * while remaining available as methods on `Graph.prototype`.
 *
 * @packageDocumentation
 */

import { createSeededRng, type SeededRng } from '@danielsimonjr/mathts-core';
import type { NativeMatrixInput } from '../../matrix-functions/acceleration/native-matrix-rows.js';
import {
  Digraph,
  Graph,
  digraph,
  graph,
  type EdgeEndpointsResult,
  type GraphConstructOptions,
  type IncidentEdgesResult,
  type SimplifyGraphOptions,
} from './graph-object.js';
import {
  assertGraphFiniteNumber,
  assertGraphNonNegativeInt,
  extractSquareAdjacency,
  hasFiniteEdge,
  isGraphLike,
  isSymmetricMatrix,
  resolveNodeIndex,
  type GraphEdge,
  type GraphEdgeInput,
  type GraphInput,
  type GraphNode,
  type GraphNodeRef,
} from './types.js';

/**
 * Coerce any {@link GraphInput} to a {@link Graph} or {@link Digraph}.
 *
 * @param fn - Calling function name
 * @param input - Graph object or dense adjacency matrix
 * @param directedOverride - Optional forced directedness for matrix inputs
 * @returns Concrete {@link Graph} or {@link Digraph}
 */
export function asGraphObject(fn: string, input: GraphInput, directedOverride?: boolean): Graph {
  if (input instanceof Graph) return input;
  if (isGraphLike(input)) {
    return input.directed
      ? new Digraph(input.nodes, input.edges, input.annotations)
      : new Graph(input.nodes, input.edges, false, input.annotations);
  }
  const { adj } = extractSquareAdjacency(fn, input);
  const isDir = directedOverride ?? !isSymmetricMatrix(adj);
  return isDir ? digraph(adj) : graph(adj);
}

/** Options for {@link adjacencyGraph}. */
export interface AdjacencyGraphOptions extends GraphConstructOptions {
  /** Explicitly force directed (`true`) or undirected (`false`). Defaults to `!isSymmetric(adj)`. */
  readonly directed?: boolean;
  /** When `false`, sets all nonzero edge weights to `1`. Default `true`. */
  readonly weighted?: boolean;
}

/**
 * Construct a {@link Graph} or {@link Digraph} from an adjacency matrix
 * (Mathematica `AdjacencyGraph[mat]`).
 *
 * By default, symmetric matrices yield an undirected {@link Graph} and
 * asymmetric matrices yield a directed {@link Digraph}.
 *
 * @param adjInput - Square adjacency matrix
 * @param options - Optional directedness, weighting, node names, and annotations
 * @returns Immutable {@link Graph} or {@link Digraph}
 */
export function adjacencyGraph(
  adjInput: NativeMatrixInput<number[][]>,
  options: AdjacencyGraphOptions = {}
): Graph {
  const { adj } = extractSquareAdjacency('adjacencyGraph', adjInput);
  const weighted = options.weighted ?? true;
  const mat = weighted ? adj : adj.map((row) => row.map((w) => (hasFiniteEdge(w) ? 1 : 0)));
  const isDir = options.directed ?? !isSymmetricMatrix(mat);
  if (isDir) {
    return digraph(mat, options);
  }
  const sym = isSymmetricMatrix(mat);
  return graph(mat, sym ? options : { ...options, triangle: options.triangle ?? 'upper' });
}

/**
 * Return the adjacency list of a graph or the neighbor list of a vertex
 * (Mathematica `AdjacencyList[g]` / `AdjacencyList[g, v]` / `AdjacencyList[g, v, d]`).
 */
export function adjacencyList(input: GraphInput): number[][];
export function adjacencyList(input: GraphInput, node: GraphNodeRef, distance?: number): number[];
export function adjacencyList(
  input: GraphInput,
  node?: GraphNodeRef,
  distance: number = 1
): number[][] | number[] {
  const g = asGraphObject('adjacencyList', input);
  const full = g.toAdjacencyList();
  if (node === undefined) return full;
  assertGraphNonNegativeInt('adjacencyList', 'distance', distance);
  const start = resolveNodeIndex('adjacencyList', g, node);
  if (distance === 0) return [];
  if (distance === 1) return full[start].slice();

  // BFS up to `distance` hops, excluding `start` (Mathematica convention)
  const n = g.nodes.length;
  const dist = new Array<number>(n).fill(-1);
  dist[start] = 0;
  const queue: number[] = [start];
  const reached: number[] = [];
  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    if (dist[u] >= distance) continue;
    for (const v of full[u]) {
      if (dist[v] === -1) {
        dist[v] = dist[u] + 1;
        reached.push(v);
        queue.push(v);
      }
    }
  }
  return reached.sort((a, b) => a - b);
}

/** Orientation strategy for {@link directedGraph}. */
export type DirectedGraphMode = 'symmetric' | 'acyclic' | 'random';

/** Options for {@link directedGraph}. */
export interface DirectedGraphOptions {
  /**
   * How undirected edges are oriented (Mathematica `DirectedGraph[g, mode]`):
   * - `'symmetric'` (default): each `{u, v}` becomes both `u -> v` and `v -> u`
   * - `'acyclic'`: each `{u, v}` is oriented from lower to higher vertex index (`min -> max`)
   * - `'random'`: randomly orients each undirected edge using `seed` or `rng`
   */
  readonly mode?: DirectedGraphMode;
  /** Seed for `'random'` mode (uses `createSeededRng`). */
  readonly seed?: number | string;
  /** Explicit seeded RNG for `'random'` mode. */
  readonly rng?: SeededRng;
}

/**
 * Convert an undirected graph, adjacency matrix, or edge list into a directed
 * {@link Digraph} (Mathematica `DirectedGraph[g]`).
 *
 * @param input - Source graph or adjacency matrix
 * @param options - Orientation mode (`'symmetric'`, `'acyclic'`, or `'random'`)
 * @returns Immutable {@link Digraph}
 */
export function directedGraph(input: GraphInput, options: DirectedGraphOptions = {}): Digraph {
  const mode = options.mode ?? 'symmetric';
  const g = asGraphObject('directedGraph', input);
  if (g.directed && mode === 'symmetric') {
    return new Digraph(g.nodes, g.edges, g.annotations);
  }
  const rng = mode === 'random' ? (options.rng ?? createSeededRng(options.seed ?? 0)) : undefined;

  const edges: GraphEdge[] = [];
  for (const e of g.edges) {
    if (g.directed) {
      edges.push(e);
    } else if (e.from === e.to) {
      edges.push({
        from: e.from,
        to: e.to,
        weight: e.weight,
        capacity: e.capacity,
        attributes: e.attributes,
      });
    } else if (mode === 'symmetric') {
      edges.push({
        from: e.from,
        to: e.to,
        weight: e.weight,
        capacity: e.capacity,
        attributes: e.attributes,
      });
      edges.push({
        from: e.to,
        to: e.from,
        weight: e.weight,
        capacity: e.capacity,
        attributes: e.attributes,
      });
    } else if (mode === 'acyclic') {
      const lo = Math.min(e.from, e.to);
      const hi = Math.max(e.from, e.to);
      edges.push({
        from: lo,
        to: hi,
        weight: e.weight,
        capacity: e.capacity,
        attributes: e.attributes,
      });
    } else {
      const flip = rng!.next() < 0.5;
      edges.push({
        from: flip ? e.to : e.from,
        to: flip ? e.from : e.to,
        weight: e.weight,
        capacity: e.capacity,
        attributes: e.attributes,
      });
    }
  }
  return new Digraph(g.nodes, edges, g.annotations);
}

/**
 * Test whether a graph or matrix represents a directed graph (Mathematica `DirectedGraphQ`).
 *
 * For a {@link Graph}/{@link Digraph} object returns `g.directed`; for a dense
 * matrix returns `true` iff the matrix is asymmetric.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` if directed
 */
export function isDirectedGraph(input: GraphInput): boolean {
  if (isGraphLike(input)) return input.directed;
  const { adj } = extractSquareAdjacency('isDirectedGraph', input);
  return !isSymmetricMatrix(adj);
}

/**
 * Return a new graph with one or more vertices added (MATLAB `addnode`).
 *
 * Named `addGraphNode` at the top level to avoid colliding with the symbolic
 * regression `addNode` mutation operator; also available as `Graph.prototype.addNode`.
 *
 * @param input - Graph object or adjacency matrix
 * @param spec - Number of nodes to add, a node name, or an array of names/descriptors
 * @param attributes - Optional attribute record attached to added node(s)
 * @returns New {@link Graph} or {@link Digraph}
 */
export function addGraphNode(
  input: GraphInput,
  spec:
    | number
    | string
    | readonly (
        string | { readonly name?: string; readonly attributes?: Readonly<Record<string, unknown>> }
      )[],
  attributes?: Readonly<Record<string, unknown>>
): Graph {
  return asGraphObject('addGraphNode', input).addNode(spec, attributes);
}

/**
 * Alias for {@link addGraphNode} — returns a new graph with one or more vertices added.
 *
 * @param input - Graph object or adjacency matrix
 * @param spec - Number of nodes, node name, or array of node specs
 * @param attributes - Optional vertex attributes
 * @returns New {@link Graph} or {@link Digraph}
 */
export const addGraphVertex = addGraphNode;

/**
 * Return a new graph with edge(s) added (MATLAB `addedge`).
 *
 * @param input - Graph object or adjacency matrix
 * @param sOrEdges - Source node ref(s) or array of {@link GraphEdgeInput}
 * @param t - Target node ref(s) when first argument is source node ref(s)
 * @param weight - Optional weight or array of weights
 * @param attributes - Optional edge attributes
 * @returns New {@link Graph} or {@link Digraph}
 */
export function addEdge(
  input: GraphInput,
  sOrEdges: GraphNodeRef | readonly GraphNodeRef[] | readonly GraphEdgeInput[],
  t?: GraphNodeRef | readonly GraphNodeRef[],
  weight?: number | readonly number[],
  attributes?: Readonly<Record<string, unknown>>
): Graph {
  return asGraphObject('addEdge', input).addEdge(sOrEdges, t, weight, attributes);
}

/**
 * Add one or more edges to a graph (Mathematica `EdgeAdd[g, edges]`).
 *
 * Accepts a single edge tuple `[u, v, w?]`, a single {@link GraphEdgeInput}, or
 * an array of edge tuples / edge objects.
 *
 * @param input - Graph object or adjacency matrix
 * @param edges - Edge specification(s) to add
 * @returns New {@link Graph} or {@link Digraph}
 */
export function edgeAdd(
  input: GraphInput,
  edges:
    | GraphEdgeInput
    | readonly [GraphNodeRef, GraphNodeRef, number?]
    | readonly (GraphEdgeInput | readonly [GraphNodeRef, GraphNodeRef, number?])[]
): Graph {
  const g = asGraphObject('edgeAdd', input);
  const normalized: GraphEdgeInput[] = [];

  const pushOne = (item: unknown): void => {
    if (Array.isArray(item)) {
      if (item.length < 2) {
        throw new TypeError('edgeAdd: edge tuple must have at least [from, to]');
      }
      normalized.push({
        from: item[0] as GraphNodeRef,
        to: item[1] as GraphNodeRef,
        weight: item.length >= 3 && item[2] !== undefined ? (item[2] as number) : 1,
      });
    } else if (typeof item === 'object' && item !== null && 'from' in item && 'to' in item) {
      normalized.push(item as GraphEdgeInput);
    } else {
      throw new TypeError('edgeAdd: invalid edge specification');
    }
  };

  if (Array.isArray(edges)) {
    // Distinguish a single tuple `[u, v]` or `[u, v, w]` from a list of edges
    if (
      edges.length >= 2 &&
      edges.length <= 3 &&
      (typeof edges[0] === 'number' || typeof edges[0] === 'string') &&
      (typeof edges[1] === 'number' || typeof edges[1] === 'string')
    ) {
      pushOne(edges);
    } else {
      for (const item of edges) pushOne(item);
    }
  } else {
    pushOne(edges);
  }

  return g.addEdge(normalized);
}

/**
 * Remove edge(s) by edge index or `(s, t)` endpoints (MATLAB `rmedge`).
 *
 * @param input - Graph object or adjacency matrix
 * @param sOrIndices - Edge index(es) or source node ref(s)
 * @param t - Optional target node ref(s)
 * @returns New {@link Graph} or {@link Digraph}
 */
export function rmEdge(
  input: GraphInput,
  sOrIndices: number | readonly number[] | GraphNodeRef | readonly GraphNodeRef[],
  t?: GraphNodeRef | readonly GraphNodeRef[]
): Graph {
  return asGraphObject('rmEdge', input).rmEdge(sOrIndices, t);
}

/**
 * Remove node(s) and all incident edges (MATLAB `rmnode`).
 *
 * @param input - Graph object or adjacency matrix
 * @param nodes - Node index/name or array of node indices/names to delete
 * @returns New {@link Graph} or {@link Digraph}
 */
export function rmNode(input: GraphInput, nodes: GraphNodeRef | readonly GraphNodeRef[]): Graph {
  return asGraphObject('rmNode', input).rmNode(nodes);
}

/**
 * Look up node index(es) by name or numeric index (MATLAB `findnode`).
 * Returns `-1` for any node not found.
 */
export function findNode(input: GraphInput, ref: GraphNodeRef): number;
export function findNode(input: GraphInput, refs: readonly GraphNodeRef[]): number[];
export function findNode(
  input: GraphInput,
  refOrRefs: GraphNodeRef | readonly GraphNodeRef[]
): number | number[] {
  const g = asGraphObject('findNode', input);
  if (Array.isArray(refOrRefs)) {
    return refOrRefs.map((r) => g.findNode(r));
  }
  return g.findNode(refOrRefs as GraphNodeRef);
}

/**
 * Find edge indices or enumerate all edge endpoints (MATLAB `findedge`).
 *
 * - `findEdge(g)` returns `{ s, t, weights }`.
 * - `findEdge(g, s, t)` returns matching 0-based edge indices (or array of index lists for vectorized `s, t`).
 */
export function findEdge(input: GraphInput): EdgeEndpointsResult;
export function findEdge(input: GraphInput, s: GraphNodeRef, t: GraphNodeRef): number[];
export function findEdge(
  input: GraphInput,
  s: readonly GraphNodeRef[],
  t: readonly GraphNodeRef[]
): number[][];
export function findEdge(
  input: GraphInput,
  s?: GraphNodeRef | readonly GraphNodeRef[],
  t?: GraphNodeRef | readonly GraphNodeRef[]
): EdgeEndpointsResult | number[] | number[][] {
  const g = asGraphObject('findEdge', input);
  if (s === undefined && t === undefined) {
    return g.findEdge();
  }
  if (s === undefined || t === undefined) {
    throw new TypeError('findEdge: both s and t must be provided');
  }
  if (Array.isArray(s) || Array.isArray(t)) {
    const sArr: readonly GraphNodeRef[] = Array.isArray(s) ? s : [s as GraphNodeRef];
    const tArr: readonly GraphNodeRef[] = Array.isArray(t) ? t : [t as GraphNodeRef];
    const len = Math.max(sArr.length, tArr.length);
    if ((sArr.length !== 1 && sArr.length !== len) || (tArr.length !== 1 && tArr.length !== len)) {
      throw new RangeError('findEdge: s and t must have matching lengths or length 1');
    }
    const out: number[][] = [];
    for (let i = 0; i < len; i++) {
      out.push(g.findEdge(sArr[sArr.length === 1 ? 0 : i], tArr[tArr.length === 1 ? 0 : i]));
    }
    return out;
  }
  return g.findEdge(s as GraphNodeRef, t as GraphNodeRef);
}

/**
 * Reverse edge direction(s) in a directed graph (MATLAB `flipedge`).
 *
 * @param input - Directed graph or adjacency matrix
 * @param sOrIndices - Optional edge index(es) or source node ref(s); omit to reverse all edges
 * @param t - Optional target node ref(s)
 * @returns New {@link Graph} or {@link Digraph} with flipped edges
 */
export function flipEdge(
  input: GraphInput,
  sOrIndices?: number | readonly number[] | GraphNodeRef | readonly GraphNodeRef[],
  t?: GraphNodeRef | readonly GraphNodeRef[]
): Graph {
  const g = isGraphLike(input)
    ? asGraphObject('flipEdge', input)
    : asGraphObject('flipEdge', input, true);
  return g.flipEdge(sOrIndices, t);
}

/**
 * Return the number of vertices in a graph or square adjacency matrix (MATLAB `numnodes`).
 *
 * @param input - Graph object or adjacency matrix
 * @returns Vertex count
 */
export function numNodes(input: GraphInput): number {
  if (isGraphLike(input)) return input.nodes.length;
  return extractSquareAdjacency('numNodes', input).adj.length;
}

/**
 * Return the number of edges in a graph or adjacency matrix (MATLAB `numedges`).
 *
 * @param input - Graph object or adjacency matrix
 * @returns Total edge count
 */
export function numEdges(input: GraphInput): number {
  return asGraphObject('numEdges', input).edges.length;
}

/**
 * Count edges in a graph, or edges between endpoints `s` and `t`
 * (MATLAB `edgecount` / Mathematica `EdgeCount`).
 *
 * @param input - Graph object or adjacency matrix
 * @param s - Optional source vertex ref
 * @param t - Optional target vertex ref
 * @returns Edge count
 */
export function edgeCount(input: GraphInput, s?: GraphNodeRef, t?: GraphNodeRef): number {
  return asGraphObject('edgeCount', input).edgeCount(s, t);
}

/**
 * Vertex degree(s) of a graph (Mathematica `VertexDegree` / MATLAB `degree`).
 *
 * Named `vertexDegree` (with alias {@link graphDegree}) to avoid colliding with
 * polynomial `degree`. Also available as `Graph.prototype.degree`.
 */
export function vertexDegree(input: GraphInput): number[];
export function vertexDegree(input: GraphInput, node: GraphNodeRef): number;
export function vertexDegree(input: GraphInput, node?: GraphNodeRef): number[] | number {
  const g = asGraphObject('vertexDegree', input);
  return node === undefined ? g.degree() : g.degree(node);
}

/** Alias for {@link vertexDegree} (MATLAB `degree` for graphs). */
export const graphDegree = vertexDegree;

/**
 * In-degree(s) of vertices in a directed graph (MATLAB `indegree`).
 */
export function inDegree(input: GraphInput): number[];
export function inDegree(input: GraphInput, node: GraphNodeRef): number;
export function inDegree(input: GraphInput, node?: GraphNodeRef): number[] | number {
  const g = asGraphObject('inDegree', input);
  return node === undefined ? g.inDegree() : g.inDegree(node);
}

/**
 * Out-degree(s) of vertices in a directed graph (MATLAB `outdegree`).
 */
export function outDegree(input: GraphInput): number[];
export function outDegree(input: GraphInput, node: GraphNodeRef): number;
export function outDegree(input: GraphInput, node?: GraphNodeRef): number[] | number {
  const g = asGraphObject('outDegree', input);
  return node === undefined ? g.outDegree() : g.outDegree(node);
}

/**
 * Incoming edges targeting `node` (MATLAB `inedges`).
 *
 * @param input - Graph object or adjacency matrix
 * @param node - Target vertex index or name
 * @returns Edge indices, predecessor node indices, and edge descriptors
 */
export function inEdges(input: GraphInput, node: GraphNodeRef): IncidentEdgesResult {
  return asGraphObject('inEdges', input).inEdges(node);
}

/**
 * Outgoing edges leaving `node` (MATLAB `outedges`).
 *
 * @param input - Graph object or adjacency matrix
 * @param node - Source vertex index or name
 * @returns Edge indices, successor node indices, and edge descriptors
 */
export function outEdges(input: GraphInput, node: GraphNodeRef): IncidentEdgesResult {
  return asGraphObject('outEdges', input).outEdges(node);
}

/**
 * Sorted unique neighbor indices of `node` (MATLAB `neighbors`).
 *
 * @param input - Graph object or adjacency matrix
 * @param node - Vertex index or name
 * @returns Sorted unique neighbor indices
 */
export function neighbors(input: GraphInput, node: GraphNodeRef): number[] {
  return asGraphObject('neighbors', input).neighbors(node);
}

/**
 * Sorted unique predecessor indices `u` with edge `u -> node` (MATLAB `predecessors`).
 *
 * @param input - Directed graph or adjacency matrix
 * @param node - Vertex index or name
 * @returns Sorted unique predecessor indices
 */
export function predecessors(input: GraphInput, node: GraphNodeRef): number[] {
  return asGraphObject('predecessors', input).predecessors(node);
}

/**
 * Sorted unique successor indices `v` with edge `node -> v` (MATLAB `successors`).
 *
 * @param input - Directed graph or adjacency matrix
 * @param node - Vertex index or name
 * @returns Sorted unique successor indices
 */
export function successors(input: GraphInput, node: GraphNodeRef): number[] {
  return asGraphObject('successors', input).successors(node);
}

/**
 * Reorder vertices of a graph according to permutation `order` (MATLAB `reordernodes`).
 *
 * @param input - Graph object or adjacency matrix
 * @param order - Permutation where `order[newIdx]` identifies the original vertex
 * @returns New {@link Graph} or {@link Digraph} with permuted vertices
 */
export function reorderNodes(input: GraphInput, order: readonly GraphNodeRef[]): Graph {
  return asGraphObject('reorderNodes', input).reorderNodes(order);
}

/**
 * Simplify a graph by collapsing parallel edges and optionally dropping
 * self-loops (MATLAB `simplify`).
 *
 * Named `simplifyGraph` at top level to avoid colliding with CAS `simplify`;
 * also available as `Graph.prototype.simplify`.
 *
 * @param input - Graph object or adjacency matrix
 * @param options - Parallel-edge aggregation (`'first'` default) and `omitSelfLoops` (`true` default)
 * @returns New simple {@link Graph} or {@link Digraph}
 */
export function simplifyGraph(input: GraphInput, options?: SimplifyGraphOptions): Graph {
  return asGraphObject('simplifyGraph', input).simplify(options);
}

/**
 * Return `true` iff the graph contains parallel edges (MATLAB `ismultigraph`).
 *
 * @param input - Graph object or adjacency matrix
 * @returns `true` if parallel edges exist
 */
export function isMultigraph(input: GraphInput): boolean {
  if (isGraphLike(input)) {
    return asGraphObject('isMultigraph', input).isMultigraph();
  }
  // Validate matrix input; simple dense adjacency matrices cannot represent parallel edges
  extractSquareAdjacency('isMultigraph', input);
  return false;
}

/**
 * Extract the induced subgraph on `nodes` (MATLAB `subgraph` / Mathematica `Subgraph`).
 *
 * @param input - Graph object or adjacency matrix
 * @param nodes - Subset of vertex indices or names
 * @returns Induced {@link Graph} or {@link Digraph}
 */
export function subgraph(input: GraphInput, nodes: readonly GraphNodeRef[]): Graph {
  return asGraphObject('subgraph', input).subgraph(nodes);
}

/**
 * Compute the union of two or more graphs (Mathematica `GraphUnion`).
 *
 * When input graphs carry named vertices, vertices with matching names are
 * unified; unnamed graphs are aligned by 0-based vertex index up to the maximum
 * node count. Duplicate simple edges are deduplicated (first weight kept).
 *
 * @param first - First graph
 * @param second - Second graph
 * @param rest - Additional graphs to unite
 * @returns Unified {@link Graph} or {@link Digraph}
 */
export function graphUnion(first: GraphInput, second: GraphInput, ...rest: GraphInput[]): Graph {
  const graphs = [first, second, ...rest].map((g) => asGraphObject('graphUnion', g));
  const anyDirected = graphs.some((g) => g.directed);
  const useNames = graphs.some((g) => g.nodes.some((n) => n.name !== undefined));

  const outNodes: GraphNode[] = [];
  const nameToId = new Map<string, number>();

  if (useNames) {
    for (const g of graphs) {
      for (const nd of g.nodes) {
        const key = nd.name ?? String(nd.id);
        if (!nameToId.has(key)) {
          nameToId.set(key, outNodes.length);
          outNodes.push({ id: outNodes.length, name: key, attributes: nd.attributes });
        }
      }
    }
  } else {
    const maxN = Math.max(...graphs.map((g) => g.nodes.length));
    for (let i = 0; i < maxN; i++) {
      let attrs: Readonly<Record<string, unknown>> | undefined;
      for (const g of graphs) {
        if (i < g.nodes.length && g.nodes[i].attributes !== undefined) {
          attrs = attrs ? { ...attrs, ...g.nodes[i].attributes } : g.nodes[i].attributes;
        }
      }
      outNodes.push({ id: i, attributes: attrs });
    }
  }

  const seenEdges = new Set<string>();
  const outEdges: GraphEdge[] = [];
  const pushUniqueEdge = (u: number, v: number, e: GraphEdge): void => {
    const a = !anyDirected && u > v ? v : u;
    const b = !anyDirected && u > v ? u : v;
    const key = `${a}:${b}`;
    if (seenEdges.has(key)) return;
    seenEdges.add(key);
    outEdges.push({
      from: a,
      to: b,
      weight: e.weight,
      capacity: e.capacity,
      attributes: e.attributes,
    });
  };

  for (const g of graphs) {
    const mapIdx = (idx: number): number => {
      if (!useNames) return idx;
      const nd = g.nodes[idx];
      const key = nd.name ?? String(nd.id);
      return nameToId.get(key)!;
    };
    for (const e of g.edges) {
      const u = mapIdx(e.from);
      const v = mapIdx(e.to);
      pushUniqueEdge(u, v, e);
      if (anyDirected && !g.directed && u !== v) {
        pushUniqueEdge(v, u, e);
      }
    }
  }

  return anyDirected ? new Digraph(outNodes, outEdges) : new Graph(outNodes, outEdges, false);
}

/** Named binary Boolean operators accepted by {@link booleanGraph}. */
export type BooleanGraphOperator =
  | 'and'
  | 'intersection'
  | 'or'
  | 'union'
  | 'xor'
  | 'symmetricDifference'
  | 'difference'
  | 'nand'
  | 'nor'
  | ((inFirst: boolean, inSecond: boolean) => boolean);

function resolveBooleanOp(op: BooleanGraphOperator): (a: boolean, b: boolean) => boolean {
  if (typeof op === 'function') return op;
  switch (op) {
    case 'and':
    case 'intersection':
      return (a, b) => a && b;
    case 'or':
    case 'union':
      return (a, b) => a || b;
    case 'xor':
    case 'symmetricDifference':
      return (a, b) => a !== b;
    case 'difference':
      return (a, b) => a && !b;
    case 'nand':
      return (a, b) => !(a && b);
    case 'nor':
      return (a, b) => !(a || b);
    default:
      throw new TypeError(`booleanGraph: unsupported operator "${String(op)}"`);
  }
}

/**
 * Combine two graphs by applying a Boolean operator to their edge sets
 * (Mathematica `BooleanGraph[op, g1, g2]`).
 *
 * Evaluates `op(hasEdge(g1, u, v), hasEdge(g2, u, v))` over every pair of
 * distinct vertices (and self-loops present in either graph).
 *
 * @param op - Named Boolean operator (`'and'`, `'or'`, `'xor'`, `'difference'`, `'nand'`, `'nor'`, etc.) or predicate `(a, b) => boolean`
 * @param g1Input - First graph
 * @param g2Input - Second graph
 * @returns Resulting {@link Graph} or {@link Digraph}
 */
export function booleanGraph(
  op: BooleanGraphOperator,
  g1Input: GraphInput,
  g2Input: GraphInput
): Graph {
  const fn = resolveBooleanOp(op);
  const g1 = asGraphObject('booleanGraph', g1Input);
  const g2 = asGraphObject('booleanGraph', g2Input);
  const directed = g1.directed || g2.directed;
  const n = Math.max(g1.nodes.length, g2.nodes.length);

  const nodes: GraphNode[] = Array.from({ length: n }, (_, i) => {
    const n1 = g1.nodes[i];
    const n2 = g2.nodes[i];
    return { id: i, name: n1?.name ?? n2?.name, attributes: n1?.attributes ?? n2?.attributes };
  });

  const edgeSet = (g: Graph): Set<string> => {
    const s = new Set<string>();
    for (const e of g.edges) {
      if (directed) {
        s.add(`${e.from}:${e.to}`);
        if (!g.directed && e.from !== e.to) s.add(`${e.to}:${e.from}`);
      } else {
        const a = Math.min(e.from, e.to);
        const b = Math.max(e.from, e.to);
        s.add(`${a}:${b}`);
      }
    }
    return s;
  };

  const s1 = edgeSet(g1);
  const s2 = edgeSet(g2);
  const outEdges: GraphEdge[] = [];

  for (let u = 0; u < n; u++) {
    const startV = directed ? 0 : u;
    for (let v = startV; v < n; v++) {
      const key = `${u}:${v}`;
      const a = s1.has(key);
      const b = s2.has(key);
      // Avoid creating spurious self-loops for `nand`/`nor` unless a self-loop was already present
      if (u === v && !a && !b) continue;
      if (fn(a, b)) {
        outEdges.push({ from: u, to: v, weight: 1 });
      }
    }
  }

  return directed ? new Digraph(nodes, outEdges) : new Graph(nodes, outEdges, false);
}

/** Target selector for {@link annotationValue} and {@link setAnnotationValue}. */
export type AnnotationTarget =
  'graph' | GraphNodeRef | readonly [GraphNodeRef, GraphNodeRef] | { readonly edgeIndex: number };

/**
 * Read an annotation property from the graph, a vertex, or an edge
 * (Mathematica `AnnotationValue[{g, obj}, key]`).
 *
 * @param input - Graph object
 * @param target - `'graph'`, vertex index/name, edge tuple `[u, v]`, or `{ edgeIndex }`
 * @param key - Annotation property name
 * @returns Stored annotation value, or `undefined` if absent
 */
export function annotationValue(input: GraphInput, target: AnnotationTarget, key: string): unknown {
  if (typeof key !== 'string') {
    throw new TypeError('annotationValue: key must be a string');
  }
  const g = asGraphObject('annotationValue', input);
  if (target === 'graph') {
    return g.annotations[key];
  }
  if (Array.isArray(target)) {
    const indices = g.findEdge(target[0], target[1]);
    if (indices.length === 0) return undefined;
    return g.edges[indices[0]].attributes?.[key];
  }
  if (typeof target === 'object' && target !== null && 'edgeIndex' in target) {
    const ei = target.edgeIndex;
    if (!Number.isSafeInteger(ei) || ei < 0 || ei >= g.edges.length) {
      throw new RangeError(`annotationValue: edgeIndex ${ei} out of bounds`);
    }
    return g.edges[ei].attributes?.[key];
  }
  const idx = resolveNodeIndex('annotationValue', g, target as GraphNodeRef);
  return g.nodes[idx].attributes?.[key];
}

/**
 * Return a new graph with an annotation set on the graph itself, a vertex, or
 * an edge (immutable counterpart to Mathematica `AnnotationValue[{g, obj}, key] = val`).
 *
 * @param input - Graph object
 * @param target - `'graph'`, vertex index/name, edge tuple `[u, v]`, or `{ edgeIndex }`
 * @param key - Annotation property name
 * @param value - Value to store
 * @returns New {@link Graph} or {@link Digraph}
 */
export function setAnnotationValue(
  input: GraphInput,
  target: AnnotationTarget,
  key: string,
  value: unknown
): Graph {
  if (typeof key !== 'string') {
    throw new TypeError('setAnnotationValue: key must be a string');
  }
  const g = asGraphObject('setAnnotationValue', input);
  if (target === 'graph') {
    return g.withAnnotation(key, value);
  }
  if (Array.isArray(target)) {
    const indices = g.findEdge(target[0], target[1]);
    if (indices.length === 0) {
      throw new RangeError('setAnnotationValue: target edge not found');
    }
    const hit = new Set(indices);
    const nextEdges = g.edges.map((e, i) =>
      hit.has(i) ? { ...e, attributes: { ...(e.attributes ?? {}), [key]: value } } : e
    );
    return g.directed
      ? new Digraph(g.nodes, nextEdges, g.annotations)
      : new Graph(g.nodes, nextEdges, false, g.annotations);
  }
  if (typeof target === 'object' && target !== null && 'edgeIndex' in target) {
    const ei = target.edgeIndex;
    if (!Number.isSafeInteger(ei) || ei < 0 || ei >= g.edges.length) {
      throw new RangeError(`setAnnotationValue: edgeIndex ${ei} out of bounds`);
    }
    const nextEdges = g.edges.map((e, i) =>
      i === ei ? { ...e, attributes: { ...(e.attributes ?? {}), [key]: value } } : e
    );
    return g.directed
      ? new Digraph(g.nodes, nextEdges, g.annotations)
      : new Graph(g.nodes, nextEdges, false, g.annotations);
  }
  const idx = resolveNodeIndex('setAnnotationValue', g, target as GraphNodeRef);
  const nextNodes = g.nodes.map((nd, i) =>
    i === idx ? { ...nd, attributes: { ...(nd.attributes ?? {}), [key]: value } } : nd
  );
  return g.directed
    ? new Digraph(nextNodes, g.edges, g.annotations)
    : new Graph(nextNodes, g.edges, false, g.annotations);
}

/**
 * Retrieve the flow capacity matrix of a graph or the capacity of a single edge
 * `(u, v)` (Mathematica `EdgeCapacity`).
 *
 * Falls back to edge `weight` for edges without an explicit `capacity` field.
 */
export function edgeCapacity(input: GraphInput): number[][];
export function edgeCapacity(input: GraphInput, u: GraphNodeRef, v: GraphNodeRef): number;
export function edgeCapacity(
  input: GraphInput,
  u?: GraphNodeRef,
  v?: GraphNodeRef
): number[][] | number {
  const g = asGraphObject('edgeCapacity', input);
  const n = g.nodes.length;
  if (u !== undefined || v !== undefined) {
    if (u === undefined || v === undefined) {
      throw new TypeError('edgeCapacity: both u and v must be provided');
    }
    const indices = g.findEdge(u, v);
    let total = 0;
    for (const ei of indices) {
      const e = g.edges[ei];
      total += e.capacity ?? e.weight;
    }
    return total;
  }
  const cap: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const e of g.edges) {
    const c = e.capacity ?? e.weight;
    cap[e.from][e.to] += c;
    if (!g.directed && e.from !== e.to) {
      cap[e.to][e.from] += c;
    }
  }
  return cap;
}

/**
 * Return a new graph with an explicit capacity assigned to edge `(u, v)` (or
 * edge index `u`).
 *
 * @param input - Graph object or adjacency matrix
 * @param u - Source vertex ref (when `v` is provided) or 0-based edge index
 * @param vOrCapacity - Target vertex ref (when 4 args) or capacity value (when 3 args)
 * @param capacityArg - Capacity value (when 4 args)
 * @returns New {@link Graph} or {@link Digraph} with updated edge capacity
 */
export function setEdgeCapacity(
  input: GraphInput,
  u: GraphNodeRef,
  vOrCapacity: GraphNodeRef | number,
  capacityArg?: number
): Graph {
  const g = asGraphObject('setEdgeCapacity', input);
  if (capacityArg === undefined) {
    if (typeof u !== 'number' || !Number.isSafeInteger(u) || u < 0 || u >= g.edges.length) {
      throw new RangeError('setEdgeCapacity: edge index out of bounds');
    }
    assertGraphFiniteNumber('setEdgeCapacity', 'capacity', vOrCapacity as number);
    const nextEdges = g.edges.map((e, i) =>
      i === u ? { ...e, capacity: vOrCapacity as number } : e
    );
    return g.directed
      ? new Digraph(g.nodes, nextEdges, g.annotations)
      : new Graph(g.nodes, nextEdges, false, g.annotations);
  }
  assertGraphFiniteNumber('setEdgeCapacity', 'capacity', capacityArg);
  const indices = g.findEdge(u, vOrCapacity as GraphNodeRef);
  if (indices.length === 0) {
    throw new RangeError('setEdgeCapacity: edge not found');
  }
  const hit = new Set(indices);
  const nextEdges = g.edges.map((e, i) => (hit.has(i) ? { ...e, capacity: capacityArg } : e));
  return g.directed
    ? new Digraph(g.nodes, nextEdges, g.annotations)
    : new Graph(g.nodes, nextEdges, false, g.annotations);
}
