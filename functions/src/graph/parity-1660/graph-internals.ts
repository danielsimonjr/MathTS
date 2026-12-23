/**
 * Internal helpers shared by the graph parity suites part 2 (#1660) and part 3 (#1661).
 *
 * @packageDocumentation
 */

import { csgraphShortestPath } from '../parity-1659/csgraph.js';
import { Digraph, Graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import {
  assertGraphPositiveInt,
  resolveNodeIndex,
  type GraphEdge,
  type GraphInput,
  type GraphNode,
  type GraphNodeRef,
} from '../parity-1659/types.js';

/**
 * Reference to an edge: its 0-based index in the edge list, a `[from, to]` pair of vertex
 * references, or any object with `from` and `to` (for example a stored {@link GraphEdge}).
 * An endpoint pair names every parallel edge between the two vertices.
 */
export type GraphEdgeRef =
  | number
  | readonly [GraphNodeRef, GraphNodeRef]
  | { readonly from: GraphNodeRef; readonly to: GraphNodeRef };

/** Vertex pair `[from, to]` of an edge in a result. */
export type EdgePair = [number, number];

/** Default number of search steps of an exact search before it throws a `RangeError`. */
export const DEFAULT_GRAPH_SEARCH_STEPS = 2_000_000;

/** Build a graph of the same kind (directed or undirected) as `g`. */
export function rebuildGraph(
  g: Graph,
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
  annotations: Readonly<Record<string, unknown>> = g.annotations
): Graph {
  return makeGraph(g.directed, nodes, edges, annotations);
}

/** Build a `Digraph` when `directed` is `true` and a `Graph` otherwise. */
export function makeGraph(
  directed: boolean,
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
  annotations: Readonly<Record<string, unknown>> = {}
): Graph {
  return directed
    ? new Digraph(nodes, edges, annotations)
    : new Graph(nodes, edges, false, annotations);
}

/** `n` unnamed vertices. */
export function unnamedNodes(n: number): GraphNode[] {
  return Array.from({ length: n }, (_, id) => ({ id }));
}

/** Resolve an edge reference to the indices of every edge it names; throw when there is none. */
export function resolveEdgeIndices(fn: string, g: Graph, ref: GraphEdgeRef): number[] {
  if (typeof ref === 'number') {
    if (!Number.isSafeInteger(ref) || ref < 0 || ref >= g.edges.length) {
      throw new RangeError(`${fn}: edge index ${ref} out of bounds for ${g.edges.length} edges`);
    }
    return [ref];
  }
  const [from, to] = edgeEndpoints(fn, ref);
  const u = resolveNodeIndex(fn, g, from);
  const v = resolveNodeIndex(fn, g, to);
  const hits = g.findEdge(u, v);
  if (hits.length === 0) {
    throw new RangeError(`${fn}: no edge between ${String(from)} and ${String(to)}`);
  }
  return hits;
}

/** Read the two endpoint references of a non-index edge reference. */
export function edgeEndpoints(
  fn: string,
  ref: Exclude<GraphEdgeRef, number>
): readonly [GraphNodeRef, GraphNodeRef] {
  if (Array.isArray(ref)) {
    if (ref.length !== 2) throw new TypeError(`${fn}: an edge pair must be [from, to]`);
    return [ref[0] as GraphNodeRef, ref[1] as GraphNodeRef];
  }
  if (typeof ref === 'object' && ref !== null && 'from' in ref && 'to' in ref) {
    return [ref.from, ref.to];
  }
  throw new TypeError(`${fn}: an edge must be an index, a [from, to] pair, or { from, to }`);
}

function isVertexPair(refs: unknown): refs is readonly [GraphNodeRef, GraphNodeRef] {
  return (
    Array.isArray(refs) &&
    refs.length === 2 &&
    refs.every((r) => typeof r === 'number' || typeof r === 'string')
  );
}

/**
 * Normalize "one edge reference or a list of them". A two-element array of numbers or strings
 * is one `[from, to]` pair, not a list of two edge indices.
 */
export function edgeRefList(refs: GraphEdgeRef | readonly GraphEdgeRef[]): readonly GraphEdgeRef[] {
  if (isVertexPair(refs)) return [refs];
  return Array.isArray(refs) ? (refs as readonly GraphEdgeRef[]) : [refs as GraphEdgeRef];
}

/** Resolve a list of vertex references to distinct indices in the given order. */
export function resolveVertexList(
  fn: string,
  g: Graph,
  refs: GraphNodeRef | readonly GraphNodeRef[]
): number[] {
  const list: readonly GraphNodeRef[] = Array.isArray(refs) ? refs : [refs as GraphNodeRef];
  const out: number[] = [];
  const seen = new Set<number>();
  for (const ref of list) {
    const v = resolveNodeIndex(fn, g, ref);
    if (!seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out;
}

/** Neighbour sets of the underlying simple graph (no loops, no direction, no multiplicity). */
export function simpleNeighborSets(g: Graph): Set<number>[] {
  const sets: Set<number>[] = Array.from({ length: g.nodes.length }, () => new Set<number>());
  for (const e of g.edges) {
    if (e.from === e.to) continue;
    sets[e.from].add(e.to);
    sets[e.to].add(e.from);
  }
  return sets;
}

/** Successor sets without loops and multiplicity (both ways for an undirected graph). */
export function successorSets(g: Graph): Set<number>[] {
  if (!g.directed) return simpleNeighborSets(g);
  const sets: Set<number>[] = Array.from({ length: g.nodes.length }, () => new Set<number>());
  for (const e of g.edges) if (e.from !== e.to) sets[e.from].add(e.to);
  return sets;
}

/** Predecessor sets without loops and multiplicity (both ways for an undirected graph). */
export function predecessorSets(g: Graph): Set<number>[] {
  if (!g.directed) return simpleNeighborSets(g);
  const sets: Set<number>[] = Array.from({ length: g.nodes.length }, () => new Set<number>());
  for (const e of g.edges) if (e.from !== e.to) sets[e.to].add(e.from);
  return sets;
}

/** Vertices reachable from `starts` along `next`, in breadth-first order, with their depth. */
export function reachFrom(
  next: readonly ReadonlySet<number>[],
  starts: readonly number[],
  maxDepth = Infinity
): Map<number, number> {
  const depth = new Map<number, number>();
  const queue: number[] = [];
  for (const s of starts) {
    if (!depth.has(s)) {
      depth.set(s, 0);
      queue.push(s);
    }
  }
  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    const d = depth.get(u)!;
    if (d >= maxDepth) continue;
    for (const v of next[u]) {
      if (!depth.has(v)) {
        depth.set(v, d + 1);
        queue.push(v);
      }
    }
  }
  return depth;
}

/** Order groups by descending size, then by smallest member; members ascending. */
export function sortGroups(groups: readonly (readonly number[])[]): number[][] {
  return groups
    .map((grp) => [...grp].sort((a, b) => a - b))
    .sort((a, b) => b.length - a.length || compareLexicographic(a, b));
}

/** Lexicographic comparison of two number lists. */
export function compareLexicographic(a: readonly number[], b: readonly number[]): number {
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return a.length - b.length;
}

/** Distance options shared by the distance-based graph measures. */
export interface GraphDistanceOptions {
  /** Override directedness (default: the direction of the graph object). */
  readonly directed?: boolean;
  /** `false` counts hops and ignores edge weights. Default `true`. */
  readonly weighted?: boolean;
}

/**
 * All-pairs shortest-path distances of a graph input. Parallel edges use their smallest
 * weight. An unreachable pair is `Infinity`.
 */
export function graphDistances(
  fn: string,
  input: GraphInput,
  options: GraphDistanceOptions = {}
): number[][] {
  const g = asGraphObject(fn, input);
  if (g.nodes.length === 0) return [];
  return csgraphShortestPath(g.toAdjacency({ multiEdge: 'min' }), {
    directed: options.directed ?? g.directed,
    unweighted: !(options.weighted ?? true),
    returnPredecessors: false,
  }) as number[][];
}

/** Read a `maxSteps` search budget. */
export function resolveMaxSteps(
  fn: string,
  options: { readonly maxSteps?: number },
  fallback = DEFAULT_GRAPH_SEARCH_STEPS
): number {
  const maxSteps = options.maxSteps ?? fallback;
  assertGraphPositiveInt(fn, 'maxSteps', maxSteps);
  return maxSteps;
}

/** A counter that throws a `RangeError` when an exact search exceeds its budget. */
export function searchBudget(fn: string, maxSteps: number): () => void {
  let steps = 0;
  return () => {
    if (++steps > maxSteps) {
      throw new RangeError(
        `${fn}: search budget (${maxSteps} steps) exceeded; pass a larger maxSteps`
      );
    }
  };
}

/** `true` when every vertex is reachable from vertex 0 in the underlying simple graph. */
export function isWeaklyConnectedObject(g: Graph): boolean {
  const n = g.nodes.length;
  return n > 0 && reachFrom(simpleNeighborSets(g), [0]).size === n;
}
