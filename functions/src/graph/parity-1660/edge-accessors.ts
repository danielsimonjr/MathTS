/**
 * Edge lists, edge edits, edge tags, edge weights and edge set predicates (#1660).
 *
 * @packageDocumentation
 */

import { Digraph, Graph, digraph, graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import {
  aggregateWeights,
  assertGraphFiniteNumber,
  assertGraphNonNegativeInt,
  isGraphLike,
  resolveNodeIndex,
  type EdgeAggregation,
  type GraphEdge,
  type GraphEdgeInput,
  type GraphInput,
  type GraphNode,
  type GraphNodeRef,
} from '../parity-1659/types.js';
import {
  edgeEndpoints,
  edgeRefList,
  reachFrom,
  rebuildGraph,
  resolveEdgeIndices,
  simpleNeighborSets,
  successorSets,
  type GraphEdgeRef,
} from './graph-internals.js';

/** The label of a vertex in a result: its name, or its index when it has no name. */
export function vertexRef(node: GraphNode): GraphNodeRef {
  return node.name ?? node.id;
}

/**
 * List of the edges of a graph (Wolfram `EdgeList`), in stored order.
 *
 * An undirected edge is stored with `from <= to`. Endpoints are 0-based vertex indices.
 *
 * @param input - Graph object or square adjacency matrix
 * @param filter - Optional predicate; only the edges for which it is `true` are returned
 * @returns Edge records with `from`, `to`, `weight` and any capacity or attributes
 *
 * @example
 * edgeList(cycleGraph(3)).map((e) => [e.from, e.to]); // [[0, 1], [1, 2], [0, 2]]
 */
export function edgeList(
  input: GraphInput,
  filter?: (edge: GraphEdge, index: number) => boolean
): GraphEdge[] {
  const g = asGraphObject('edgeList', input);
  if (filter === undefined) return g.edges.slice();
  if (typeof filter !== 'function') throw new TypeError('edgeList: filter must be a function');
  return g.edges.filter((e, i) => filter(e, i));
}

/**
 * Edges of a graph as `[from, to]` rules (Wolfram `EdgeRules`). A named vertex is given by its
 * name and an unnamed vertex by its index, so `graph({ edges: edgeRules(g) })` rebuilds the edges.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns One `[from, to]` pair per edge, in stored order
 */
export function edgeRules(input: GraphInput): [GraphNodeRef, GraphNodeRef][] {
  const g = asGraphObject('edgeRules', input);
  return g.edges.map((e) => [vertexRef(g.nodes[e.from]), vertexRef(g.nodes[e.to])]);
}

/**
 * Position of an edge in {@link edgeList} (Wolfram `EdgeIndex`, but 0-based).
 *
 * The orientation matters for a directed graph only. Of several parallel edges the first counts.
 *
 * @param input - Graph object or square adjacency matrix
 * @param edge - `[from, to]` pair or an object with `from` and `to`
 * @returns 0-based edge index, or `-1` when the graph has no such edge
 */
export function edgeIndex(input: GraphInput, edge: Exclude<GraphEdgeRef, number>): number {
  const g = asGraphObject('edgeIndex', input);
  const [from, to] = edgeEndpoints('edgeIndex', edge);
  const hits = g.findEdge(from, to);
  return hits.length === 0 ? -1 : hits[0];
}

/**
 * Test whether a graph has an edge (Wolfram `EdgeQ`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param edge - `[from, to]` pair or an object with `from` and `to`
 * @returns `true` when the edge exists (in the given direction for a directed graph)
 */
export function hasEdge(input: GraphInput, edge: Exclude<GraphEdgeRef, number>): boolean {
  const g = asGraphObject('hasEdge', input);
  const [from, to] = edgeEndpoints('hasEdge', edge);
  return g.findEdge(from, to).length > 0;
}

/**
 * Delete edges and keep all vertices (Wolfram `EdgeDelete`). An endpoint pair deletes every
 * parallel edge between its vertices; an edge index deletes one edge.
 *
 * @param input - Graph object or square adjacency matrix
 * @param edges - One edge reference or a list of them
 * @returns A new graph without the edges
 * @throws RangeError if an edge does not exist
 *
 * @example
 * edgeDelete(cycleGraph(4), [0, 1]); // the path 1-2-3-0
 */
export function edgeDelete(
  input: GraphInput,
  edges: GraphEdgeRef | readonly GraphEdgeRef[]
): Graph {
  const g = asGraphObject('edgeDelete', input);
  const drop = new Set<number>();
  for (const ref of edgeRefList(edges)) {
    for (const i of resolveEdgeIndices('edgeDelete', g, ref)) drop.add(i);
  }
  return rebuildGraph(
    g,
    g.nodes,
    g.edges.filter((_, i) => !drop.has(i))
  );
}

/** Options for {@link edgeContract} and `vertexContract`. */
export interface GraphContractOptions {
  /**
   * `true` keeps the parallel edges that a contraction makes. The default `false` merges them,
   * unless the input itself is a multigraph.
   */
  readonly keepParallelEdges?: boolean;
  /** How the weights (and capacities) of merged parallel edges combine. Default `'first'`. */
  readonly aggregation?: EdgeAggregation;
}

/**
 * Merge groups of vertices. Every group becomes one vertex at the position of its smallest
 * member, which keeps the name and attributes of that member. Edges inside a group disappear.
 */
export function contractVertexGroups(
  g: Graph,
  groups: readonly (readonly number[])[],
  options: GraphContractOptions
): Graph {
  const n = g.nodes.length;
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (v: number): number => {
    let r = v;
    while (parent[r] !== r) r = parent[r];
    while (parent[v] !== r) {
      const next = parent[v];
      parent[v] = r;
      v = next;
    }
    return r;
  };
  for (const grp of groups) {
    for (let i = 1; i < grp.length; i++) {
      const a = find(grp[0]);
      const b = find(grp[i]);
      if (a !== b) parent[Math.max(a, b)] = Math.min(a, b);
    }
  }
  const size = new Array<number>(n).fill(0);
  for (let v = 0; v < n; v++) size[find(v)]++;
  const newId = new Array<number>(n).fill(-1);
  const nodes: GraphNode[] = [];
  for (let v = 0; v < n; v++) {
    if (find(v) === v) {
      newId[v] = nodes.length;
      nodes.push({ ...g.nodes[v], id: nodes.length });
    }
  }
  const keepParallel = options.keepParallelEdges ?? g.isMultigraph();
  const aggregation = options.aggregation ?? 'first';
  const edges: GraphEdge[] = [];
  const buckets = new Map<string, number[]>();
  for (const e of g.edges) {
    const ra = find(e.from);
    const rb = find(e.to);
    // A loop of the input stays; an edge that contraction turned into a loop goes.
    if (ra === rb && e.from !== e.to) continue;
    let from = newId[ra];
    let to = newId[rb];
    if (!g.directed && from > to) [from, to] = [to, from];
    const key = `${from}:${to}`;
    const bucket = buckets.get(key);
    if (bucket !== undefined) bucket.push(edges.length);
    else buckets.set(key, [edges.length]);
    edges.push({ ...e, from, to });
  }
  if (keepParallel) return rebuildGraph(g, nodes, edges);
  const merged: GraphEdge[] = [];
  for (const bucket of buckets.values()) {
    const first = edges[bucket[0]];
    if (bucket.length === 1) {
      merged.push(first);
      continue;
    }
    const caps = bucket.map((i) => edges[i].capacity).filter((c): c is number => c !== undefined);
    merged.push({
      ...first,
      weight: aggregateWeights(
        bucket.map((i) => edges[i].weight),
        aggregation
      ),
      ...(caps.length > 0 ? { capacity: aggregateWeights(caps, aggregation) } : {}),
    });
  }
  return rebuildGraph(g, nodes, merged);
}

/**
 * Contract edges: merge the two endpoints of each edge into one vertex and remove the edge
 * (Wolfram `EdgeContract`). The merged vertex takes the place, name and attributes of its member
 * with the smallest index, and later vertices move down.
 *
 * @param input - Graph object or square adjacency matrix
 * @param edges - One edge reference or a list of them
 * @param options - Treatment of the parallel edges that the contraction makes
 * @returns The contracted graph
 * @throws RangeError if an edge does not exist
 *
 * @example
 * edgeContract(cycleGraph(4), [0, 1]); // a triangle
 */
export function edgeContract(
  input: GraphInput,
  edges: GraphEdgeRef | readonly GraphEdgeRef[],
  options: GraphContractOptions = {}
): Graph {
  const g = asGraphObject('edgeContract', input);
  const drop = new Set<number>();
  const groups: number[][] = [];
  for (const ref of edgeRefList(edges)) {
    for (const i of resolveEdgeIndices('edgeContract', g, ref)) {
      drop.add(i);
      groups.push([g.edges[i].from, g.edges[i].to]);
    }
  }
  // A contracted loop is removed like any other contracted edge.
  const kept = rebuildGraph(
    g,
    g.nodes,
    g.edges.filter((e, i) => !(drop.has(i) && e.from === e.to))
  );
  return contractVertexGroups(kept, groups, options);
}

/**
 * Edges at or near a vertex (Wolfram `IncidenceList`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertex - One vertex or a list of vertices
 * @param distance - Edges incident to a vertex at hop distance less than `distance` count. The
 *   default `1` gives the edges at the vertex itself; `Infinity` gives the edges of its component.
 *   The direction of edges is ignored.
 * @returns Edges in stored order, without repeats
 */
export function incidenceList(
  input: GraphInput,
  vertex: GraphNodeRef | readonly GraphNodeRef[],
  distance = 1
): GraphEdge[] {
  const g = asGraphObject('incidenceList', input);
  if (distance !== Infinity) assertGraphNonNegativeInt('incidenceList', 'distance', distance);
  if (distance === 0) return [];
  const list: readonly GraphNodeRef[] = Array.isArray(vertex) ? vertex : [vertex as GraphNodeRef];
  const starts = list.map((v) => resolveNodeIndex('incidenceList', g, v));
  const near = reachFrom(simpleNeighborSets(g), starts, distance - 1);
  return g.edges.filter((e) => near.has(e.from) || near.has(e.to));
}

// ---------------------------------------------------------------------------
// Tags
// ---------------------------------------------------------------------------

/** Tag that tells parallel edges apart. */
export type EdgeTag = string | number;

function readTag(e: GraphEdge): EdgeTag | undefined {
  const tag = e.attributes?.tag;
  return typeof tag === 'string' || typeof tag === 'number' ? tag : undefined;
}

/** Options for {@link edgeTaggedGraph}. */
export interface EdgeTaggedGraphOptions {
  /** `true` builds a directed graph from an edge list. A graph input keeps its own kind. */
  readonly directed?: boolean;
  /** One tag per edge. `undefined` entries get an automatic tag. */
  readonly tags?: readonly (EdgeTag | undefined)[];
}

/** Edge of the edge-list form of {@link edgeTaggedGraph}: `[from, to]` or `[from, to, tag]`. */
export type TaggedEdgeSpec = readonly [GraphNodeRef, GraphNodeRef, EdgeTag?];

/**
 * Graph whose edges carry distinct tags, so that parallel edges can be told apart
 * (Wolfram `EdgeTaggedGraph`).
 *
 * An edge without a tag gets the smallest positive integer that no other edge between the same
 * two vertices uses. Tags are stored in the edge attribute `tag`; read them with {@link edgeTags}.
 *
 * @param input - Graph input, or a list of `[from, to]` / `[from, to, tag]` edges
 * @param options - Directedness of an edge list, and explicit tags
 * @returns The tagged graph
 * @throws RangeError if two parallel edges have the same tag
 *
 * @example
 * edgeTags(edgeTaggedGraph([[0, 1], [0, 1, 'b'], [0, 1]])); // [1, 'b', 2]
 */
export function edgeTaggedGraph(
  input: GraphInput | readonly TaggedEdgeSpec[],
  options: EdgeTaggedGraphOptions = {}
): Graph {
  const g = isTaggedEdgeList(input)
    ? graphFromTaggedEdges(input, options.directed ?? false)
    : asGraphObject('edgeTaggedGraph', input, options.directed);
  const m = g.edges.length;
  const { tags } = options;
  if (tags !== undefined && (!Array.isArray(tags) || tags.length !== m)) {
    throw new RangeError(`edgeTaggedGraph: tags must have one entry per edge (${m})`);
  }
  const result: (EdgeTag | undefined)[] = g.edges.map((e, i) => {
    const tag: unknown = tags?.[i];
    if (tag === undefined) return readTag(e);
    if (typeof tag !== 'string' && typeof tag !== 'number') {
      throw new TypeError('edgeTaggedGraph: a tag must be a string or a number');
    }
    return tag;
  });
  const used = new Map<string, Set<EdgeTag>>();
  const setOf = (e: GraphEdge): Set<EdgeTag> => {
    const key = `${e.from}:${e.to}`;
    let set = used.get(key);
    if (set === undefined) used.set(key, (set = new Set()));
    return set;
  };
  result.forEach((tag, i) => {
    if (tag === undefined) return;
    const set = setOf(g.edges[i]);
    if (set.has(tag)) {
      throw new RangeError(`edgeTaggedGraph: parallel edges share the tag ${String(tag)}`);
    }
    set.add(tag);
  });
  const edges = g.edges.map((e, i) => {
    let tag = result[i];
    if (tag === undefined) {
      const set = setOf(e);
      let next = 1;
      while (set.has(next)) next++;
      set.add(next);
      tag = next;
    }
    return { ...e, attributes: { ...e.attributes, tag } };
  });
  return rebuildGraph(g, g.nodes, edges);
}

function isTaggedEdgeList(
  input: GraphInput | readonly TaggedEdgeSpec[]
): input is readonly TaggedEdgeSpec[] {
  // A square matrix has as many columns as rows and holds numbers only, so `[[0, 1], [1, 0]]`
  // reads as a matrix. An edge list of that shape needs a graph object.
  if (!Array.isArray(input) || input.length === 0) return false;
  const rows = input as readonly unknown[];
  if (!rows.every((r) => Array.isArray(r) && (r.length === 2 || r.length === 3))) return false;
  return !rows.every(
    (r) =>
      (r as unknown[]).length === rows.length &&
      (r as unknown[]).every((x) => typeof x === 'number')
  );
}

function graphFromTaggedEdges(list: readonly TaggedEdgeSpec[], directed: boolean): Graph {
  const edges: GraphEdgeInput[] = list.map(([from, to, tag]) => {
    if (tag !== undefined && typeof tag !== 'string' && typeof tag !== 'number') {
      throw new TypeError('edgeTaggedGraph: a tag must be a string or a number');
    }
    return { from, to, ...(tag === undefined ? {} : { attributes: { tag } }) };
  });
  return directed ? digraph({ edges }) : graph({ edges });
}

/**
 * Tags of the edges (Wolfram `EdgeTags`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param between - Optional `[from, to]` pair; only its edges are read
 * @returns One tag per edge in stored order, `undefined` for an edge without a tag
 */
export function edgeTags(
  input: GraphInput,
  between?: readonly [GraphNodeRef, GraphNodeRef]
): (EdgeTag | undefined)[] {
  const g = asGraphObject('edgeTags', input);
  if (between === undefined) return g.edges.map(readTag);
  const [from, to] = edgeEndpoints('edgeTags', between);
  return g.findEdge(from, to).map((i) => readTag(g.edges[i]));
}

/**
 * Test whether a value is a graph in which every edge has a tag and parallel edges have distinct
 * tags (Wolfram `EdgeTaggedGraphQ`). A graph without edges is not edge-tagged.
 *
 * @param value - Any value
 * @returns `true` for an edge-tagged graph object
 */
export function isEdgeTaggedGraph(value: unknown): boolean {
  if (!isGraphLike(value) || value.edges.length === 0) return false;
  const seen = new Set<string>();
  for (const e of value.edges) {
    const tag = readTag(e);
    if (tag === undefined) return false;
    const key = `${e.from}:${e.to}:${typeof tag}:${tag}`;
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

/**
 * Replace the edge tags by consecutive integers (Wolfram `IndexEdgeTaggedGraph`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param start - Tag of the first edge. The default `0` makes a tag equal to the edge index
 *   (Wolfram starts at 1 because its indices do)
 * @returns The graph with edge `i` tagged `start + i`
 */
export function indexEdgeTaggedGraph(input: GraphInput, start = 0): Graph {
  const g = asGraphObject('indexEdgeTaggedGraph', input);
  if (!Number.isSafeInteger(start)) {
    throw new RangeError('indexEdgeTaggedGraph: start must be an integer');
  }
  return rebuildGraph(
    g,
    g.nodes,
    g.edges.map((e, i) => ({ ...e, attributes: { ...e.attributes, tag: start + i } }))
  );
}

/**
 * Replace the vertex names by indices (Wolfram `IndexGraph`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param start - Label of the first vertex. The default `0` removes the names, because an unnamed
 *   vertex is already its 0-based index. Any other start names the vertices
 *   `String(start)`, `String(start + 1)`, ...
 * @returns The relabelled graph; edges, weights and attributes stay
 */
export function indexGraph(input: GraphInput, start = 0): Graph {
  const g = asGraphObject('indexGraph', input);
  if (!Number.isSafeInteger(start)) {
    throw new RangeError('indexGraph: start must be an integer');
  }
  const nodes: GraphNode[] = g.nodes.map((nd, id) => ({
    id,
    ...(start === 0 ? {} : { name: String(start + id) }),
    ...(nd.attributes === undefined ? {} : { attributes: nd.attributes }),
  }));
  return rebuildGraph(g, nodes, g.edges);
}

// ---------------------------------------------------------------------------
// Weights
// ---------------------------------------------------------------------------

/**
 * Weights of the edges (Wolfram `EdgeWeight`). An edge without an explicit weight has weight 1.
 *
 * @param input - Graph object or square adjacency matrix
 * @param edge - Optional edge reference
 * @returns The weight of each edge in stored order, or the weight of `edge`. The weights of
 *   parallel edges between a given pair are added.
 */
export function edgeWeight(input: GraphInput): number[];
export function edgeWeight(input: GraphInput, edge: GraphEdgeRef): number;
export function edgeWeight(input: GraphInput, edge?: GraphEdgeRef): number[] | number {
  const g = asGraphObject('edgeWeight', input);
  if (edge === undefined) return g.edges.map((e) => e.weight);
  let total = 0;
  for (const i of resolveEdgeIndices('edgeWeight', g, edge)) total += g.edges[i].weight;
  return total;
}

/**
 * Set edge weights and return a new graph.
 *
 * @param input - Graph object or square adjacency matrix
 * @param edgeOrWeights - One edge reference, or the list of all weights in stored order
 * @param weight - Weight for the referenced edge
 * @returns The reweighted graph
 */
export function setEdgeWeight(input: GraphInput, weights: readonly number[]): Graph;
export function setEdgeWeight(input: GraphInput, edge: GraphEdgeRef, weight: number): Graph;
export function setEdgeWeight(
  input: GraphInput,
  edgeOrWeights: GraphEdgeRef | readonly number[],
  weight?: number
): Graph {
  const g = asGraphObject('setEdgeWeight', input);
  const check = (w: unknown): void => {
    if (typeof w !== 'number') throw new TypeError('setEdgeWeight: a weight must be a number');
    assertGraphFiniteNumber('setEdgeWeight', 'weight', w);
  };
  if (weight === undefined) {
    if (!Array.isArray(edgeOrWeights) || edgeOrWeights.length !== g.edges.length) {
      throw new RangeError(
        `setEdgeWeight: expected ${g.edges.length} weights, or an edge and its weight`
      );
    }
    const weights = edgeOrWeights as readonly number[];
    weights.forEach(check);
    return rebuildGraph(
      g,
      g.nodes,
      g.edges.map((e, i) => ({ ...e, weight: weights[i] }))
    );
  }
  check(weight);
  const hit = new Set(resolveEdgeIndices('setEdgeWeight', g, edgeOrWeights as GraphEdgeRef));
  return rebuildGraph(
    g,
    g.nodes,
    g.edges.map((e, i) => (hit.has(i) ? { ...e, weight } : e))
  );
}

/**
 * Test whether a value is a graph with edge weights (Wolfram `EdgeWeightedGraphQ`).
 *
 * Every stored edge has a weight, and 1 is the default, so a graph counts as edge-weighted when
 * at least one weight differs from 1.
 *
 * @param value - Any value
 * @returns `true` for a graph object with a weight other than 1
 */
export function isEdgeWeightedGraph(value: unknown): boolean {
  return isGraphLike(value) && value.edges.some((e) => e.weight !== 1);
}

// ---------------------------------------------------------------------------
// Edge set predicates
// ---------------------------------------------------------------------------

/**
 * Test whether edges cover every vertex (Wolfram `EdgeCoverQ`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param edges - Edge references (a two-number array is one `[from, to]` pair)
 * @returns `true` when all references are edges of the graph and each vertex is an endpoint of one
 */
export function isEdgeCover(
  input: GraphInput,
  edges: GraphEdgeRef | readonly GraphEdgeRef[]
): boolean {
  const g = asGraphObject('isEdgeCover', input);
  const covered = new Set<number>();
  for (const ref of edgeRefList(edges)) {
    const ends = existingEndpoints('isEdgeCover', g, ref);
    if (ends === null) return false;
    covered.add(ends[0]).add(ends[1]);
  }
  return covered.size === g.nodes.length;
}

/**
 * Test whether edges are independent, that is, a matching: no two of them share a vertex
 * (Wolfram `IndependentEdgeSetQ`). A loop is never part of a matching.
 *
 * @param input - Graph object or square adjacency matrix
 * @param edges - Edge references (a two-number array is one `[from, to]` pair)
 * @returns `true` when all references are edges of the graph and no two share an endpoint
 */
export function isIndependentEdgeSet(
  input: GraphInput,
  edges: GraphEdgeRef | readonly GraphEdgeRef[]
): boolean {
  const g = asGraphObject('isIndependentEdgeSet', input);
  const used = new Set<number>();
  for (const ref of edgeRefList(edges)) {
    const ends = existingEndpoints('isIndependentEdgeSet', g, ref);
    if (ends === null || ends[0] === ends[1] || used.has(ends[0]) || used.has(ends[1])) {
      return false;
    }
    used.add(ends[0]).add(ends[1]);
  }
  return true;
}

function existingEndpoints(
  fn: string,
  g: Graph,
  ref: GraphEdgeRef
): readonly [number, number] | null {
  if (typeof ref === 'number') {
    const e = Number.isSafeInteger(ref) ? g.edges[ref] : undefined;
    return e === undefined ? null : [e.from, e.to];
  }
  const [from, to] = edgeEndpoints(fn, ref);
  const hits = g.findEdge(from, to);
  return hits.length === 0 ? null : [g.edges[hits[0]].from, g.edges[hits[0]].to];
}

/**
 * Test whether no two of the given vertices are adjacent (Wolfram `IndependentVertexSetQ`).
 * Edge direction is ignored. A vertex with a loop is adjacent to itself.
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertices - Vertex references
 * @returns `true` when every reference is a vertex and the vertices are pairwise non-adjacent
 */
export function isIndependentVertexSet(
  input: GraphInput,
  vertices: readonly GraphNodeRef[]
): boolean {
  const g = asGraphObject('isIndependentVertexSet', input);
  if (!Array.isArray(vertices)) {
    throw new TypeError('isIndependentVertexSet: vertices must be an array');
  }
  const set = new Set<number>();
  for (const ref of vertices) {
    const v = g.findNode(ref);
    if (v === -1) return false;
    set.add(v);
  }
  return !g.edges.some((e) => set.has(e.from) && set.has(e.to));
}

// ---------------------------------------------------------------------------
// Graph predicates
// ---------------------------------------------------------------------------

/**
 * Test whether a value is a graph (Wolfram `GraphQ`). Only a `Graph` or `Digraph` object counts;
 * an adjacency matrix does not.
 *
 * @param value - Any value
 * @returns `true` for a graph object
 */
export function isGraph(value: unknown): value is Graph | Digraph {
  return isGraphLike(value);
}

/**
 * Test whether a value is a graph without edges (Wolfram `EmptyGraphQ`).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` when the graph has no edges (it can have vertices)
 */
export function isEmptyGraph(input: GraphInput): boolean {
  return asGraphObject('isEmptyGraph', input).edges.length === 0;
}

/**
 * Test whether a graph has no self-loops (Wolfram `LoopFreeGraphQ`).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` when no edge joins a vertex to itself
 */
export function isLoopFreeGraph(input: GraphInput): boolean {
  return asGraphObject('isLoopFreeGraph', input).edges.every((e) => e.from !== e.to);
}

/**
 * Test whether a graph is Eulerian: connected, with an even degree at every vertex, or, for a
 * directed graph, strongly connected with equal in-degree and out-degree (Wolfram
 * `EulerianGraphQ`). Such a graph has a closed trail that uses each edge once.
 *
 * A graph with an isolated vertex next to other vertices is not connected, so it is not Eulerian.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` for an Eulerian graph; `false` for the graph without vertices
 */
export function isEulerianGraph(input: GraphInput): boolean {
  const g = asGraphObject('isEulerianGraph', input);
  const n = g.nodes.length;
  if (n === 0) return false;
  if (g.directed) {
    const indeg = g.inDegree();
    const outdeg = g.outDegree();
    if (indeg.some((d, v) => d !== outdeg[v])) return false;
  } else if (g.degree().some((d) => d % 2 !== 0)) {
    return false;
  }
  // With balanced degrees, weak connectivity implies strong connectivity.
  return reachFrom(successorSets(g), [0]).size === n;
}
