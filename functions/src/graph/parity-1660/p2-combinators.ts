/**
 * Graph combinators, unary/binary constructors, line graphs, vertex/edge indexing,
 * highlighting metadata, and deterministic vertex layouts for `#1660`:
 * `GraphComplement`, `GraphDifference`, `GraphIntersection`, `GraphDisjointUnion`,
 * `GraphJoin`, `GraphSum`, `GraphPower`, `GraphProduct`, `LineGraph`, `IndexGraph`,
 * `IndexEdgeTaggedGraph`, `GraphHighlight`, `GraphHighlightStyle`, and `GraphLayout`.
 *
 * @packageDocumentation
 */
import { assertAllocSize } from '../../shared/limits.js';
import {
  p2AllPairsDistances,
  p2AssertIntInRange,
  p2CreateGraph,
  p2NormalizeGraph,
  p2ReadEdgeTag,
  p2ResolveEdgeSpec,
  p2ResolveVertex,
  p2SimpleAdjLists,
  type GraphP2Edge,
  type GraphP2EdgeSpec,
  type GraphP2Input,
  type GraphP2Node,
  type GraphP2Object,
  type GraphP2VertexRef,
} from './p2-core.js';

/** Product kind accepted by {@link graphProduct} (matching Wolfram `GraphProduct`). */
export type GraphP2ProductType =
  | 'Cartesian'
  | 'Normal'
  | 'Strong'
  | 'Tensor'
  | 'Direct'
  | 'Kronecker'
  | 'Lexicographical'
  | 'Lexicographic'
  | 'CoNormal'
  | 'Modular'
  | 'Rooted';

/** Layout algorithm accepted by {@link graphLayout} (matching Wolfram `GraphLayout`). */
export type GraphP2LayoutMethod =
  | 'Circular'
  | 'Spectral'
  | 'SpringElectrical'
  | 'Spring'
  | 'Grid'
  | 'Random'
  | 'Bipartite'
  | 'Radial';

/** Options for {@link graphLayout}. */
export interface GraphP2LayoutOptions {
  /** Embedding dimension (`2` default, or `3`). */
  readonly dimension?: 2 | 3;
  /** Maximum iterations for spring-electrical layout (default `100`). */
  readonly iterations?: number;
  /** Seed for deterministic random/spring initialization (default `42`). */
  readonly seed?: number;
  /** Root vertex for `'Radial'` layout (default `0`). */
  readonly root?: number;
}

/** Result returned by {@link graphLayout}. */
export interface GraphP2LayoutResult {
  /** Layout method executed. */
  readonly method: GraphP2LayoutMethod;
  /** Embedding dimension (`2` or `3`). */
  readonly dimension: 2 | 3;
  /** Per-vertex coordinates (`coordinates[v]` has length `dimension`). */
  readonly coordinates: number[][];
}

/** Highlighting target accepted by {@link graphHighlight}. */
export type GraphP2HighlightTarget = GraphP2VertexRef | GraphP2EdgeSpec | GraphP2Object;

/** Options for {@link graphIntersection}. */
export interface GraphP2IntersectionOptions {
  /** Vertex set mode when inputs have different vertex counts/names: `'intersection'` (default) or `'union'`. */
  readonly vertexMode?: 'intersection' | 'union';
}

/**
 * Return the complement graph of `input` on the same vertex set (an edge between distinct
 * vertices `u, v` exists in the complement iff it does not exist in `input`), matching
 * Wolfram `GraphComplement[g]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns Immutable complement {@link GraphP2Object}.
 */
export function graphComplement(input: GraphP2Input): GraphP2Object {
  const g = p2NormalizeGraph('graphComplement', input);
  const n = g.n;
  assertAllocSize('graphComplement', [n, n]);
  const present = new Set<number>();
  for (let i = 0; i < g.edges.length; i++) {
    const e = g.edges[i];
    if (e.from === e.to) continue;
    present.add(e.from * n + e.to);
    if (!g.directed) present.add(e.to * n + e.from);
  }
  const edges: GraphP2Edge[] = [];
  if (g.directed) {
    for (let u = 0; u < n; u++) {
      for (let v = 0; v < n; v++) {
        if (u !== v && !present.has(u * n + v)) {
          edges.push({ from: u, to: v, weight: 1 });
        }
      }
    }
  } else {
    for (let u = 0; u < n; u++) {
      for (let v = u + 1; v < n; v++) {
        if (!present.has(u * n + v)) {
          edges.push({ from: u, to: v, weight: 1 });
        }
      }
    }
  }
  return p2CreateGraph(g.nodes, edges, g.directed);
}

/** Align vertex sets of two graphs by name (when named) or by 0-based index. */
function p2AlignBinaryVertices(
  g1: ReturnType<typeof p2NormalizeGraph>,
  g2: ReturnType<typeof p2NormalizeGraph>,
  mode: 'union' | 'intersection'
): {
  readonly nodes: GraphP2Node[];
  readonly map1: Map<number, number>;
  readonly map2: Map<number, number>;
} {
  const hasNames =
    g1.nodes.some((n) => n.name !== undefined) || g2.nodes.some((n) => n.name !== undefined);
  const keyOf = (node: GraphP2Node): string =>
    hasNames && node.name !== undefined ? `s:${node.name}` : `i:${node.id}`;

  const keys2 = new Map<string, number>();
  for (let i = 0; i < g2.n; i++) keys2.set(keyOf(g2.nodes[i]), i);

  const nodes: GraphP2Node[] = [];
  const map1 = new Map<number, number>();
  const map2 = new Map<number, number>();
  const seen = new Set<string>();

  for (let i = 0; i < g1.n; i++) {
    const k = keyOf(g1.nodes[i]);
    if (mode === 'intersection' && !keys2.has(k)) continue;
    const id = nodes.length;
    nodes.push({ ...g1.nodes[i], id });
    map1.set(i, id);
    const j = keys2.get(k);
    if (j !== undefined) map2.set(j, id);
    seen.add(k);
  }
  if (mode === 'union') {
    for (let j = 0; j < g2.n; j++) {
      const k = keyOf(g2.nodes[j]);
      if (seen.has(k)) continue;
      const id = nodes.length;
      nodes.push({ ...g2.nodes[j], id });
      map2.set(j, id);
      seen.add(k);
    }
  }
  return { nodes, map1, map2 };
}

/** Canonical edge signature key for binary graph set operations. */
function p2EdgeSig(u: number, v: number, directed: boolean): string {
  if (!directed && u > v) return `${v}:${u}`;
  return `${u}:${v}`;
}

/**
 * Return the graph difference `g1 \ g2` (vertices from `V(g1) ∪ V(g2)` and edges present
 * in `g1` but not in `g2`), matching Wolfram `GraphDifference[g1, g2]`.
 *
 * @param g1Input - Minuend graph or adjacency matrix.
 * @param g2Input - Subtrahend graph or adjacency matrix.
 * @returns Immutable difference {@link GraphP2Object}.
 */
export function graphDifference(g1Input: GraphP2Input, g2Input: GraphP2Input): GraphP2Object {
  const g1 = p2NormalizeGraph('graphDifference', g1Input);
  const g2 = p2NormalizeGraph('graphDifference', g2Input);
  const directed = g1.directed || g2.directed;
  const { nodes, map1, map2 } = p2AlignBinaryVertices(g1, g2, 'union');

  const g2Sigs = new Set<string>();
  for (let i = 0; i < g2.edges.length; i++) {
    const e = g2.edges[i];
    const u = map2.get(e.from);
    const v = map2.get(e.to);
    if (u === undefined || v === undefined) continue;
    g2Sigs.add(p2EdgeSig(u, v, directed));
    if (!g2.directed && directed && u !== v) {
      g2Sigs.add(p2EdgeSig(v, u, directed));
    }
  }

  const edges: GraphP2Edge[] = [];
  for (let i = 0; i < g1.edges.length; i++) {
    const e = g1.edges[i];
    const u = map1.get(e.from) as number;
    const v = map1.get(e.to) as number;
    if (!g2Sigs.has(p2EdgeSig(u, v, directed))) {
      edges.push({ ...e, from: u, to: v });
    }
  }
  return p2CreateGraph(nodes, edges, directed);
}

/**
 * Return the graph intersection `g1 ∩ g2` (common vertices and common edges),
 * matching Wolfram `GraphIntersection[g1, g2]`.
 *
 * @param g1Input - First graph or adjacency matrix.
 * @param g2Input - Second graph or adjacency matrix.
 * @param options - Optional `{ vertexMode?: 'intersection' | 'union' }`.
 * @returns Immutable intersection {@link GraphP2Object}.
 */
export function graphIntersection(
  g1Input: GraphP2Input,
  g2Input: GraphP2Input,
  options: GraphP2IntersectionOptions = {}
): GraphP2Object {
  const g1 = p2NormalizeGraph('graphIntersection', g1Input);
  const g2 = p2NormalizeGraph('graphIntersection', g2Input);
  const directed = g1.directed && g2.directed;
  const mode = options.vertexMode ?? 'intersection';
  const { nodes, map1, map2 } = p2AlignBinaryVertices(g1, g2, mode);

  const g2Sigs = new Set<string>();
  for (let i = 0; i < g2.edges.length; i++) {
    const e = g2.edges[i];
    const u = map2.get(e.from);
    const v = map2.get(e.to);
    if (u === undefined || v === undefined) continue;
    g2Sigs.add(p2EdgeSig(u, v, directed));
  }

  const seen = new Set<string>();
  const edges: GraphP2Edge[] = [];
  for (let i = 0; i < g1.edges.length; i++) {
    const e = g1.edges[i];
    const u = map1.get(e.from);
    const v = map1.get(e.to);
    if (u === undefined || v === undefined) continue;
    const sig = p2EdgeSig(u, v, directed);
    if (g2Sigs.has(sig) && !seen.has(sig)) {
      seen.add(sig);
      edges.push({ ...e, from: u, to: v });
    }
  }
  return p2CreateGraph(nodes, edges, directed);
}

/**
 * Return the disjoint union of two or more graphs, reindexing vertices consecutively
 * so components remain vertex-disjoint, matching Wolfram `GraphDisjointUnion[g1, g2, ...]`.
 *
 * @param graphs - Two or more graphs or adjacency matrices.
 * @returns Immutable disjoint-union {@link GraphP2Object}.
 * @throws RangeError if fewer than 1 graph is provided.
 */
export function graphDisjointUnion(...graphs: readonly GraphP2Input[]): GraphP2Object {
  if (graphs.length === 0) {
    throw new RangeError('graphDisjointUnion: at least one graph is required');
  }
  const norm = graphs.map((g) => p2NormalizeGraph('graphDisjointUnion', g));
  const directed = norm.some((g) => g.directed);
  const nodes: GraphP2Node[] = [];
  const edges: GraphP2Edge[] = [];
  let offset = 0;
  for (let k = 0; k < norm.length; k++) {
    const g = norm[k];
    for (let i = 0; i < g.n; i++) {
      const node = g.nodes[i];
      nodes.push({
        id: offset + i,
        ...(node.name !== undefined ? { name: `${k}:${node.name}` } : {}),
        ...(node.attributes !== undefined ? { attributes: node.attributes } : {}),
      });
    }
    for (let i = 0; i < g.edges.length; i++) {
      const e = g.edges[i];
      edges.push({ ...e, from: offset + e.from, to: offset + e.to });
      if (!g.directed && directed && e.from !== e.to) {
        edges.push({ ...e, from: offset + e.to, to: offset + e.from });
      }
    }
    offset += g.n;
  }
  return p2CreateGraph(nodes, edges, directed);
}

/**
 * Return the graph join `g1 + g2`: the disjoint union of `g1` and `g2` plus all edges
 * connecting every vertex of `g1` to every vertex of `g2`, matching Wolfram `GraphJoin[g1, g2]`.
 *
 * @param g1Input - First graph or adjacency matrix.
 * @param g2Input - Second graph or adjacency matrix.
 * @returns Immutable join {@link GraphP2Object}.
 */
export function graphJoin(g1Input: GraphP2Input, g2Input: GraphP2Input): GraphP2Object {
  const g1 = p2NormalizeGraph('graphJoin', g1Input);
  const g2 = p2NormalizeGraph('graphJoin', g2Input);
  const directed = g1.directed || g2.directed;
  const nTotal = g1.n + g2.n;
  assertAllocSize('graphJoin', [nTotal, nTotal]);

  const nodes: GraphP2Node[] = Array.from({ length: nTotal }, (_, id) => ({ id }));
  const edges: GraphP2Edge[] = [];
  for (const e of g1.edges) {
    edges.push({ ...e });
    if (!g1.directed && directed && e.from !== e.to) {
      edges.push({ ...e, from: e.to, to: e.from });
    }
  }
  for (const e of g2.edges) {
    edges.push({ ...e, from: g1.n + e.from, to: g1.n + e.to });
    if (!g2.directed && directed && e.from !== e.to) {
      edges.push({ ...e, from: g1.n + e.to, to: g1.n + e.from });
    }
  }
  for (let u = 0; u < g1.n; u++) {
    for (let v = 0; v < g2.n; v++) {
      edges.push({ from: u, to: g1.n + v, weight: 1 });
      if (directed) {
        edges.push({ from: g1.n + v, to: u, weight: 1 });
      }
    }
  }
  return p2CreateGraph(nodes, edges, directed);
}

/**
 * Return the graph sum `g1 + g2` on the union of vertex sets, retaining the multiset
 * sum of all edges from both graphs (preserving parallel edges), matching Wolfram `GraphSum[g1, g2]`.
 *
 * @param g1Input - First graph or adjacency matrix.
 * @param g2Input - Second graph or adjacency matrix.
 * @returns Immutable graph sum {@link GraphP2Object}.
 */
export function graphSum(g1Input: GraphP2Input, g2Input: GraphP2Input): GraphP2Object {
  const g1 = p2NormalizeGraph('graphSum', g1Input);
  const g2 = p2NormalizeGraph('graphSum', g2Input);
  const directed = g1.directed || g2.directed;
  const { nodes, map1, map2 } = p2AlignBinaryVertices(g1, g2, 'union');

  const edges: GraphP2Edge[] = [];
  for (const e of g1.edges) {
    const u = map1.get(e.from) as number;
    const v = map1.get(e.to) as number;
    edges.push({ ...e, from: u, to: v });
    if (!g1.directed && directed && u !== v) {
      edges.push({ ...e, from: v, to: u });
    }
  }
  for (const e of g2.edges) {
    const u = map2.get(e.from) as number;
    const v = map2.get(e.to) as number;
    edges.push({ ...e, from: u, to: v });
    if (!g2.directed && directed && u !== v) {
      edges.push({ ...e, from: v, to: u });
    }
  }
  return p2CreateGraph(nodes, edges, directed);
}

/**
 * Compute the `k`-th graph power `G^k` (same vertex set; an edge connects distinct vertices
 * `u, v` iff their shortest-path distance in `G` is in `[1, k]`), matching Wolfram `GraphPower[g, k]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param k - Non-negative integer exponent (`k = 0` yields an empty graph on `V(G)`).
 * @returns Immutable graph power {@link GraphP2Object}.
 * @throws TypeError if `k` is not a number.
 * @throws RangeError if `k < 0` or not an integer.
 */
export function graphPower(input: GraphP2Input, k: number): GraphP2Object {
  const g = p2NormalizeGraph('graphPower', input);
  const exp = p2AssertIntInRange('graphPower', 'k', k, 0);
  const n = g.n;
  if (exp === 0 || n <= 1) {
    return p2CreateGraph(g.nodes, [], g.directed);
  }
  const dist = p2AllPairsDistances(g, false);
  const edges: GraphP2Edge[] = [];
  if (g.directed) {
    for (let u = 0; u < n; u++) {
      for (let v = 0; v < n; v++) {
        if (u !== v && dist[u][v] <= exp) {
          edges.push({ from: u, to: v, weight: 1 });
        }
      }
    }
  } else {
    for (let u = 0; u < n; u++) {
      for (let v = u + 1; v < n; v++) {
        if (dist[u][v] <= exp) {
          edges.push({ from: u, to: v, weight: 1 });
        }
      }
    }
  }
  return p2CreateGraph(g.nodes, edges, g.directed);
}

/**
 * Compute the graph product of `g1` and `g2` (`|V| = |V1| * |V2|`, vertex `(u1, u2)` indexed
 * as `u1 * n2 + u2`), matching Wolfram `GraphProduct[g1, g2, type]`.
 *
 * Supports `'Cartesian'` (default), `'Normal'` / `'Strong'`, `'Tensor'` / `'Direct'` / `'Kronecker'`,
 * `'Lexicographical'` / `'Lexicographic'`, `'CoNormal'`, `'Modular'`, and `'Rooted'`.
 *
 * @param g1Input - First factor graph or adjacency matrix.
 * @param g2Input - Second factor graph or adjacency matrix.
 * @param type - Product type (default `'Cartesian'`).
 * @param root - Root vertex in `g2` for `'Rooted'` product (default `0`).
 * @returns Immutable product {@link GraphP2Object}.
 * @throws RangeError if `type` is unknown or vertex count exceeds allocation limits.
 */
export function graphProduct(
  g1Input: GraphP2Input,
  g2Input: GraphP2Input,
  type: GraphP2ProductType = 'Cartesian',
  root = 0
): GraphP2Object {
  const g1 = p2NormalizeGraph('graphProduct', g1Input);
  const g2 = p2NormalizeGraph('graphProduct', g2Input);
  const n1 = g1.n;
  const n2 = g2.n;
  assertAllocSize('graphProduct', [n1, n2]);
  const n = n1 * n2;
  if (n > 50_000) {
    throw new RangeError(`graphProduct: product vertex count (${n}) exceeds limit (50000)`);
  }

  const directed = g1.directed || g2.directed;
  const adj1 = new Set<number>();
  for (const e of g1.edges) {
    if (e.from === e.to) continue;
    adj1.add(e.from * n1 + e.to);
    if (!g1.directed) adj1.add(e.to * n1 + e.from);
  }
  const adj2 = new Set<number>();
  for (const e of g2.edges) {
    if (e.from === e.to) continue;
    adj2.add(e.from * n2 + e.to);
    if (!g2.directed) adj2.add(e.to * n2 + e.from);
  }
  const has1 = (a: number, b: number): boolean => adj1.has(a * n1 + b);
  const has2 = (a: number, b: number): boolean => adj2.has(a * n2 + b);

  const rootIdx =
    type === 'Rooted' && n2 > 0 ? p2AssertIntInRange('graphProduct', 'root', root, 0, n2 - 1) : 0;

  const validTypes = new Set<string>([
    'Cartesian',
    'Normal',
    'Strong',
    'Tensor',
    'Direct',
    'Kronecker',
    'Lexicographical',
    'Lexicographic',
    'CoNormal',
    'Modular',
    'Rooted',
  ]);
  if (!validTypes.has(type)) {
    throw new RangeError(`graphProduct: unknown product type '${String(type)}'`);
  }

  const isEdge = (u1: number, u2: number, v1: number, v2: number): boolean => {
    if (u1 === v1 && u2 === v2) return false;
    const e1 = has1(u1, v1);
    const e2 = has2(u2, v2);
    switch (type) {
      case 'Cartesian':
        return (u1 === v1 && e2) || (u2 === v2 && e1);
      case 'Normal':
      case 'Strong':
        return (u1 === v1 && e2) || (u2 === v2 && e1) || (e1 && e2);
      case 'Tensor':
      case 'Direct':
      case 'Kronecker':
        return e1 && e2;
      case 'Lexicographical':
      case 'Lexicographic':
        return e1 || (u1 === v1 && e2);
      case 'CoNormal':
        return e1 || e2;
      case 'Modular':
        return (e1 && e2) || (u1 !== v1 && u2 !== v2 && !e1 && !e2);
      case 'Rooted':
        return (u1 === v1 && e2) || (u2 === rootIdx && v2 === rootIdx && e1);
    }
  };

  const nodes: GraphP2Node[] = Array.from({ length: n }, (_, id) => ({ id }));
  const edges: GraphP2Edge[] = [];
  for (let a = 0; a < n; a++) {
    const u1 = Math.floor(a / n2);
    const u2 = a - u1 * n2;
    const startB = directed ? 0 : a + 1;
    for (let b = startB; b < n; b++) {
      if (a === b) continue;
      const v1 = Math.floor(b / n2);
      const v2 = b - v1 * n2;
      if (isEdge(u1, u2, v1, v2)) {
        edges.push({ from: a, to: b, weight: 1 });
      }
    }
  }
  return p2CreateGraph(nodes, edges, directed);
}

/**
 * Compute the line graph `L(G)` whose vertices correspond to the edges of `G`:
 * - Undirected: two edge-vertices are adjacent iff the corresponding edges share at least one endpoint.
 * - Directed: directed edge `e_i -> e_j` iff `e_i.to === e_j.from` (`i !== j`).
 *
 * Matches Wolfram `LineGraph[g]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns Immutable line graph {@link GraphP2Object}.
 */
export function lineGraph(input: GraphP2Input): GraphP2Object {
  const g = p2NormalizeGraph('lineGraph', input);
  const m = g.edges.length;
  assertAllocSize('lineGraph', [m, m]);
  const nodes: GraphP2Node[] = g.edges.map((e, id) => ({
    id,
    name: `${e.from}-${e.to}`,
    attributes: { edge: [e.from, e.to] },
  }));
  const edges: GraphP2Edge[] = [];
  if (g.directed) {
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < m; j++) {
        if (i !== j && g.edges[i].to === g.edges[j].from) {
          edges.push({ from: i, to: j, weight: 1 });
        }
      }
    }
  } else {
    for (let i = 0; i < m; i++) {
      const ei = g.edges[i];
      for (let j = i + 1; j < m; j++) {
        const ej = g.edges[j];
        if (ei.from === ej.from || ei.from === ej.to || ei.to === ej.from || ei.to === ej.to) {
          edges.push({ from: i, to: j, weight: 1 });
        }
      }
    }
  }
  return p2CreateGraph(nodes, edges, g.directed);
}

/**
 * Reindex the vertices of `input` with contiguous integer labels starting at `start`
 * (default `0`; pass `1` for Wolfram 1-based vertex names `"1".."n"`), matching
 * Wolfram `IndexGraph[g, r?]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param start - Starting integer label (default `0`).
 * @returns New {@link GraphP2Object} with reindexed vertex names.
 */
export function indexGraph(input: GraphP2Input, start = 0): GraphP2Object {
  const g = p2NormalizeGraph('indexGraph', input);
  const s = p2AssertIntInRange('indexGraph', 'start', start, -1_000_000, 1_000_000);
  const nodes: GraphP2Node[] = Array.from({ length: g.n }, (_, i) => ({
    id: i,
    name: String(s + i),
  }));
  return p2CreateGraph(nodes, g.edges, g.directed, { ...g.annotations, indexStart: s });
}

/**
 * Convert `input` into an edge-tagged graph where parallel edges between each vertex pair
 * receive sequential integer tags starting at `start` (default `1`, matching Wolfram
 * `IndexEdgeTaggedGraph[g]`).
 *
 * @param input - Graph object or square adjacency matrix.
 * @param start - Starting integer tag per vertex pair (default `1`).
 * @returns New edge-tagged {@link GraphP2Object}.
 */
export function indexEdgeTaggedGraph(input: GraphP2Input, start = 1): GraphP2Object {
  const g = p2NormalizeGraph('indexEdgeTaggedGraph', input);
  const s = p2AssertIntInRange('indexEdgeTaggedGraph', 'start', start, -1_000_000, 1_000_000);
  const pairCount = new Map<string, number>();
  const newEdges: GraphP2Edge[] = g.edges.map((e) => {
    const key = p2EdgeSig(e.from, e.to, g.directed);
    const offset = pairCount.get(key) ?? 0;
    pairCount.set(key, offset + 1);
    const tag = s + offset;
    return { ...e, tag, attributes: { ...(e.attributes ?? {}), tag } };
  });
  return p2CreateGraph(g.nodes, newEdges, g.directed, { ...g.annotations, edgeTagged: true });
}

/**
 * Annotate a graph with highlighted vertices, edges, and/or subgraphs, matching
 * Wolfram `GraphHighlight` (`HighlightGraph`).
 *
 * @param input - Graph object or square adjacency matrix.
 * @param items - Array of vertex refs, edge specs, or subgraphs to highlight.
 * @param style - Optional highlight style descriptor.
 * @returns New {@link GraphP2Object} with `annotations.highlight` populated.
 */
export function graphHighlight(
  input: GraphP2Input,
  items: readonly GraphP2HighlightTarget[],
  style?: unknown
): GraphP2Object {
  const g = p2NormalizeGraph('graphHighlight', input);
  if (!Array.isArray(items)) {
    throw new TypeError('graphHighlight: items must be an array');
  }
  const vertices: number[] = [];
  const edges: Array<[number, number] | [number, number, string | number]> = [];
  const vSet = new Set<number>();

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (typeof item === 'number' || typeof item === 'string') {
      const v = p2ResolveVertex('graphHighlight', g, item, `items[${i}]`);
      if (!vSet.has(v)) {
        vSet.add(v);
        vertices.push(v);
      }
    } else if (
      typeof item === 'object' &&
      item !== null &&
      'isGraph' in item &&
      item.isGraph === true
    ) {
      const sub = p2NormalizeGraph('graphHighlight', item);
      for (const e of sub.edges) {
        if (e.from < g.n && e.to < g.n) {
          const tag = p2ReadEdgeTag(e);
          edges.push(tag !== undefined ? [e.from, e.to, tag] : [e.from, e.to]);
        }
      }
    } else {
      const spec = p2ResolveEdgeSpec('graphHighlight', g, item);
      edges.push(
        spec.hasTag && spec.tag !== undefined
          ? [spec.from, spec.to, spec.tag]
          : [spec.from, spec.to]
      );
    }
  }

  return p2CreateGraph(g.nodes, g.edges, g.directed, {
    ...g.annotations,
    highlight: Object.freeze({ vertices, edges }),
    ...(style !== undefined ? { highlightStyle: style } : {}),
  });
}

/**
 * Read or set the highlight style annotation on a graph, matching Wolfram `GraphHighlightStyle`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param style - Optional style preset (`'Thick'`, `'Dashed'`, `'DehighlightFade'`, `'DehighlightGray'`, `'DehighlightHide'`, or custom object).
 * @returns Current highlight style (1-arg) or updated {@link GraphP2Object} (2-arg).
 */
export function graphHighlightStyle(input: GraphP2Input): unknown;
export function graphHighlightStyle(input: GraphP2Input, style: unknown): GraphP2Object;
export function graphHighlightStyle(input: GraphP2Input, style?: unknown): unknown {
  const g = p2NormalizeGraph('graphHighlightStyle', input);
  if (arguments.length < 2) {
    return g.annotations.highlightStyle ?? 'Thick';
  }
  return p2CreateGraph(g.nodes, g.edges, g.directed, {
    ...g.annotations,
    highlightStyle: style,
  });
}

/** Deterministic Jacobi eigensolver for small symmetric real matrices (used by spectral layout). */
function p2SymmetricEigen(mat: number[][]): {
  readonly values: number[];
  readonly vectors: number[][];
} {
  const n = mat.length;
  const A = mat.map((row) => row.slice());
  const V: number[][] = Array.from({ length: n }, (_, i) => {
    const row = new Array<number>(n).fill(0);
    row[i] = 1;
    return row;
  });

  const maxSweeps = Math.min(80, n * n * 4 + 20);
  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let maxOff = 0;
    let p = 0;
    let q = 1;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const val = Math.abs(A[i][j]);
        if (val > maxOff) {
          maxOff = val;
          p = i;
          q = j;
        }
      }
    }
    if (maxOff < 1e-12) break;
    const app = A[p][p];
    const aqq = A[q][q];
    const apq = A[p][q];
    const tau = (aqq - app) / (2 * apq);
    const t =
      tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
    const c = 1 / Math.sqrt(1 + t * t);
    const s = t * c;

    A[p][p] = app - t * apq;
    A[q][q] = aqq + t * apq;
    A[p][q] = 0;
    A[q][p] = 0;
    for (let k = 0; k < n; k++) {
      if (k !== p && k !== q) {
        const akp = A[k][p];
        const akq = A[k][q];
        A[k][p] = c * akp - s * akq;
        A[p][k] = A[k][p];
        A[k][q] = s * akp + c * akq;
        A[q][k] = A[k][q];
      }
      const vkp = V[k][p];
      const vkq = V[k][q];
      V[k][p] = c * vkp - s * vkq;
      V[k][q] = s * vkp + c * vkq;
    }
  }

  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => A[a][a] - A[b][b]);
  const values = order.map((i) => A[i][i]);
  const vectors = order.map((col) => Array.from({ length: n }, (_, row) => V[row][col]));
  return { values, vectors };
}

/**
 * Compute deterministic 2-D or 3-D vertex coordinates for graph visualization, matching
 * Wolfram `GraphLayout`.
 *
 * Supported methods: `'Circular'`, `'Spectral'` (Laplacian Fiedler eigenvectors),
 * `'SpringElectrical'` / `'Spring'` (deterministic Fruchterman-Reingold force-directed),
 * `'Grid'`, `'Random'` (seeded LCG), `'Bipartite'`, and `'Radial'`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param method - Layout algorithm name (default `'SpringElectrical'`).
 * @param options - Optional `{ dimension?, iterations?, seed?, root? }`.
 * @returns A {@link GraphP2LayoutResult} with `{ method, dimension, coordinates }`.
 */
export function graphLayout(
  input: GraphP2Input,
  method: GraphP2LayoutMethod = 'SpringElectrical',
  options: GraphP2LayoutOptions = {}
): GraphP2LayoutResult {
  const g = p2NormalizeGraph('graphLayout', input);
  const n = g.n;
  const dim: 2 | 3 = options.dimension ?? 2;
  if (dim !== 2 && dim !== 3) {
    throw new RangeError(`graphLayout: dimension must be 2 or 3 (got ${String(dim)})`);
  }
  const validMethods = new Set<string>([
    'Circular',
    'Spectral',
    'SpringElectrical',
    'Spring',
    'Grid',
    'Random',
    'Bipartite',
    'Radial',
  ]);
  if (!validMethods.has(method)) {
    throw new RangeError(`graphLayout: unknown layout method '${String(method)}'`);
  }

  if (n === 0) {
    return { method, dimension: dim, coordinates: [] };
  }
  if (n === 1) {
    return { method, dimension: dim, coordinates: [dim === 2 ? [0, 0] : [0, 0, 0]] };
  }

  // Deterministic circular base coordinates.
  const circular = (): number[][] =>
    Array.from({ length: n }, (_, i) => {
      const theta = (2 * Math.PI * i) / n;
      return dim === 2 ? [Math.cos(theta), Math.sin(theta)] : [Math.cos(theta), Math.sin(theta), 0];
    });

  if (method === 'Circular') {
    return { method, dimension: dim, coordinates: circular() };
  }

  if (method === 'Grid') {
    const cols = Math.ceil(Math.sqrt(n));
    const coords = Array.from({ length: n }, (_, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      return dim === 2 ? [c, -r] : [c, -r, 0];
    });
    return { method, dimension: dim, coordinates: coords };
  }

  if (method === 'Random') {
    let state = (options.seed ?? 42) >>> 0;
    const nextRand = (): number => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 0x100000000;
    };
    const coords = Array.from({ length: n }, () => Array.from({ length: dim }, () => nextRand()));
    return { method, dimension: dim, coordinates: coords };
  }

  const adj = p2SimpleAdjLists(g, true);

  if (method === 'Bipartite') {
    const color = new Int8Array(n).fill(-1);
    const q = new Int32Array(n);
    for (let s = 0; s < n; s++) {
      if (color[s] !== -1) continue;
      color[s] = 0;
      let head = 0;
      let tail = 0;
      q[tail++] = s;
      while (head < tail) {
        const u = q[head++];
        for (const v of adj[u]) {
          if (color[v] === -1) {
            color[v] = color[u] === 0 ? 1 : 0;
            q[tail++] = v;
          }
        }
      }
    }
    const left: number[] = [];
    const right: number[] = [];
    for (let i = 0; i < n; i++) {
      if (color[i] === 0) left.push(i);
      else right.push(i);
    }
    const coords: number[][] = Array.from({ length: n }, () => (dim === 2 ? [0, 0] : [0, 0, 0]));
    for (let i = 0; i < left.length; i++) {
      const y = left.length > 1 ? i / (left.length - 1) : 0.5;
      coords[left[i]] = dim === 2 ? [0, y] : [0, y, 0];
    }
    for (let i = 0; i < right.length; i++) {
      const y = right.length > 1 ? i / (right.length - 1) : 0.5;
      coords[right[i]] = dim === 2 ? [1, y] : [1, y, 0];
    }
    return { method, dimension: dim, coordinates: coords };
  }

  if (method === 'Radial') {
    const root = p2AssertIntInRange('graphLayout', 'root', options.root ?? 0, 0, n - 1);
    const depth = new Int32Array(n).fill(-1);
    const q = new Int32Array(n);
    depth[root] = 0;
    let head = 0;
    let tail = 0;
    q[tail++] = root;
    while (head < tail) {
      const u = q[head++];
      for (const v of adj[u]) {
        if (depth[v] === -1) {
          depth[v] = depth[u] + 1;
          q[tail++] = v;
        }
      }
    }
    let maxD = 0;
    for (let i = 0; i < n; i++) if (depth[i] > maxD) maxD = depth[i];
    for (let i = 0; i < n; i++) if (depth[i] === -1) depth[i] = maxD + 1;
    const layers = new Map<number, number[]>();
    for (let i = 0; i < n; i++) {
      const d = depth[i];
      const arr = layers.get(d);
      if (arr !== undefined) arr.push(i);
      else layers.set(d, [i]);
    }
    const coords: number[][] = Array.from({ length: n }, () => (dim === 2 ? [0, 0] : [0, 0, 0]));
    for (const [d, verts] of layers.entries()) {
      for (let i = 0; i < verts.length; i++) {
        const theta = (2 * Math.PI * i) / verts.length;
        coords[verts[i]] =
          dim === 2
            ? [d * Math.cos(theta), d * Math.sin(theta)]
            : [d * Math.cos(theta), d * Math.sin(theta), d];
      }
    }
    return { method, dimension: dim, coordinates: coords };
  }

  if (method === 'Spectral') {
    // Unnormalized graph Laplacian L = D - A (symmetrized).
    const L: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let u = 0; u < n; u++) {
      L[u][u] = adj[u].length;
      for (const v of adj[u]) L[u][v] = -1;
    }
    const { vectors } = p2SymmetricEigen(L);
    const v1 = vectors[Math.min(1, n - 1)];
    const v2 = vectors[Math.min(2, n - 1)];
    const v3 = vectors[Math.min(3, n - 1)];
    const coords = Array.from({ length: n }, (_, i) =>
      dim === 2 ? [v1[i], v2[i]] : [v1[i], v2[i], v3[i]]
    );
    return { method, dimension: dim, coordinates: coords };
  }

  // Deterministic Fruchterman-Reingold spring-electrical layout.
  const iters = p2AssertIntInRange('graphLayout', 'iterations', options.iterations ?? 80, 1, 2000);
  const pos = circular();
  if (dim === 3) {
    for (let i = 0; i < n; i++) {
      pos[i][2] = Math.cos((Math.PI * (i + 0.5)) / n);
    }
  }
  const kIdeal = Math.sqrt(1 / n);
  const k2 = kIdeal * kIdeal;
  const disp: number[][] = Array.from({ length: n }, () => new Array<number>(dim).fill(0));

  for (let iter = 0; iter < iters; iter++) {
    const temp = (1 - iter / iters) * 0.5;
    for (let i = 0; i < n; i++) {
      for (let d = 0; d < dim; d++) disp[i][d] = 0;
    }
    // Repulsive forces
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let dist2 = 0;
        const delta = new Array<number>(dim);
        for (let d = 0; d < dim; d++) {
          delta[d] = pos[i][d] - pos[j][d];
          dist2 += delta[d] * delta[d];
        }
        const dist = Math.sqrt(dist2) + 1e-6;
        const f = k2 / dist;
        for (let d = 0; d < dim; d++) {
          const step = (delta[d] / dist) * f;
          disp[i][d] += step;
          disp[j][d] -= step;
        }
      }
    }
    // Attractive forces along edges
    for (let u = 0; u < n; u++) {
      for (const v of adj[u]) {
        if (v <= u) continue;
        let dist2 = 0;
        const delta = new Array<number>(dim);
        for (let d = 0; d < dim; d++) {
          delta[d] = pos[u][d] - pos[v][d];
          dist2 += delta[d] * delta[d];
        }
        const dist = Math.sqrt(dist2) + 1e-6;
        const f = (dist * dist) / kIdeal;
        for (let d = 0; d < dim; d++) {
          const step = (delta[d] / dist) * f;
          disp[u][d] -= step;
          disp[v][d] += step;
        }
      }
    }
    // Apply capped displacement
    for (let i = 0; i < n; i++) {
      let norm2 = 0;
      for (let d = 0; d < dim; d++) norm2 += disp[i][d] * disp[i][d];
      const norm = Math.sqrt(norm2) + 1e-9;
      const scale = Math.min(norm, temp) / norm;
      for (let d = 0; d < dim; d++) {
        pos[i][d] += disp[i][d] * scale;
      }
    }
  }
  return { method, dimension: dim, coordinates: pos };
}
