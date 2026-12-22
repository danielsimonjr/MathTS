/**
 * SciPy `scipy.sparse.csgraph` parity suite (#1659).
 *
 * Implements:
 * - {@link breadthFirstOrder} / {@link breadthFirstTree}
 * - {@link depthFirstOrder} / {@link depthFirstTree}
 * - {@link csgraphConnectedComponents}
 * - {@link dijkstra} (multi-source, `limit`, `unweighted`, `minOnly`, `returnPredecessors`)
 * - {@link csgraphBellmanFord} (multi-source, `returnPredecessors`, negative-cycle detection)
 * - {@link johnson}
 * - {@link csgraphShortestPath} (`method: 'auto' | 'FW' | 'D' | 'BF' | 'J'`)
 * - {@link constructDistMatrix}
 * - {@link reconstructPath}
 *
 * Predecessor sentinel is `-9999`, matching `scipy.sparse.csgraph`.
 *
 * @packageDocumentation
 */

import { assertAllocSize } from '../../shared/limits.js';
import {
  assertNodeInBounds,
  extractSquareAdjacency,
  hasFiniteEdge,
  resolveDirected,
  type GraphInput,
} from './types.js';

/** SciPy csgraph predecessor sentinel for root / unreachable nodes. */
const NO_PREDECESSOR = -9999;

/** Directed or undirected weighted neighbor edge used internally. */
interface NeighborEdge {
  readonly to: number;
  readonly weight: number;
}

/**
 * Build adjacency lists following SciPy `csgraph` conventions:
 * - For `directed = true`: `adj[u][v]` is an edge iff finite and non-zero.
 * - For `directed = false`: `{u, v}` exists if either `adj[u][v]` or `adj[v][u]`
 *   is finite and non-zero; when both exist, the smaller weight is used
 *   (matching SciPy `csgraph` symmetric-min resolution).
 */
function buildCsgraphAdj(
  adj: readonly (readonly number[])[],
  directed: boolean,
  unweighted: boolean
): NeighborEdge[][] {
  const n = adj.length;
  const list: NeighborEdge[][] = Array.from({ length: n }, () => []);
  if (directed) {
    for (let u = 0; u < n; u++) {
      for (let v = 0; v < n; v++) {
        const w = adj[u][v];
        if (hasFiniteEdge(w)) {
          list[u].push({ to: v, weight: unweighted ? 1 : w });
        }
      }
    }
  } else {
    for (let u = 0; u < n; u++) {
      for (let v = 0; v < n; v++) {
        const w1 = adj[u][v];
        const w2 = adj[v][u];
        const has1 = hasFiniteEdge(w1);
        const has2 = hasFiniteEdge(w2);
        if (has1 || has2) {
          const raw = has1 && has2 ? Math.min(w1, w2) : has1 ? w1 : w2;
          list[u].push({ to: v, weight: unweighted ? 1 : raw });
        }
      }
    }
  }
  return list;
}

function edgeWeightLookup(
  adj: readonly (readonly number[])[],
  u: number,
  v: number,
  directed: boolean
): number {
  const w1 = adj[u][v];
  if (directed) {
    return hasFiniteEdge(w1) ? w1 : 0;
  }
  const w2 = adj[v][u];
  const has1 = hasFiniteEdge(w1);
  const has2 = hasFiniteEdge(w2);
  if (has1 && has2) return Math.min(w1, w2);
  if (has1) return w1;
  if (has2) return w2;
  return 0;
}

/** Compact binary min-heap keyed by distance with ascending vertex tie-break. */
class MinHeap {
  private readonly nodes: number[] = [];
  private readonly keys: number[] = [];

  get size(): number {
    return this.nodes.length;
  }

  push(node: number, key: number): void {
    this.nodes.push(node);
    this.keys.push(key);
    this.siftUp(this.nodes.length - 1);
  }

  pop(): { node: number; key: number } {
    const node = this.nodes[0];
    const key = this.keys[0];
    const lastNode = this.nodes.pop()!;
    const lastKey = this.keys.pop()!;
    if (this.nodes.length > 0) {
      this.nodes[0] = lastNode;
      this.keys[0] = lastKey;
      this.siftDown(0);
    }
    return { node, key };
  }

  private less(i: number, j: number): boolean {
    const ki = this.keys[i];
    const kj = this.keys[j];
    return ki < kj || (ki === kj && this.nodes[i] < this.nodes[j]);
  }

  private swap(i: number, j: number): void {
    const tn = this.nodes[i];
    this.nodes[i] = this.nodes[j];
    this.nodes[j] = tn;
    const tk = this.keys[i];
    this.keys[i] = this.keys[j];
    this.keys[j] = tk;
  }

  private siftUp(idx: number): void {
    let i = idx;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!this.less(i, parent)) break;
      this.swap(i, parent);
      i = parent;
    }
  }

  private siftDown(idx: number): void {
    let i = idx;
    const len = this.nodes.length;
    for (;;) {
      const left = (i << 1) + 1;
      const right = left + 1;
      let smallest = i;
      if (left < len && this.less(left, smallest)) smallest = left;
      if (right < len && this.less(right, smallest)) smallest = right;
      if (smallest === i) break;
      this.swap(i, smallest);
      i = smallest;
    }
  }
}

function resolveIndices(
  fn: string,
  n: number,
  indices: number | readonly number[] | null | undefined
): { sources: number[]; single: boolean } {
  if (indices === undefined || indices === null) {
    return { sources: Array.from({ length: n }, (_, i) => i), single: false };
  }
  if (typeof indices === 'number') {
    assertNodeInBounds(fn, 'indices', indices, n);
    return { sources: [indices], single: true };
  }
  if (Array.isArray(indices)) {
    const out: number[] = [];
    for (let i = 0; i < indices.length; i++) {
      assertNodeInBounds(fn, `indices[${i}]`, indices[i], n);
      out.push(indices[i]);
    }
    return { sources: out, single: false };
  }
  throw new TypeError(`${fn}: indices must be a node index, array of indices, or null`);
}

// =============================================================================
// breadthFirstOrder / breadthFirstTree / depthFirstOrder / depthFirstTree
// =============================================================================

/** Options for {@link breadthFirstOrder} and {@link depthFirstOrder}. */
export interface TraversalOrderOptions {
  /** Whether to follow edge direction (`true` by default, matching SciPy). */
  readonly directed?: boolean;
  /** Whether to include the `predecessors` array (`true` by default). */
  readonly returnPredecessors?: boolean;
}

/** Result of {@link breadthFirstOrder} and {@link depthFirstOrder}. */
export interface TraversalOrderResult {
  /** Nodes in traversal visitation order. */
  readonly order: number[];
  /** Predecessor of each node in the search tree (`-9999` for root and unreachable nodes). */
  readonly predecessors: number[];
}

/**
 * Breadth-first traversal order and predecessor array starting from `iStart`,
 * matching `scipy.sparse.csgraph.breadth_first_order`.
 */
export function breadthFirstOrder(
  input: GraphInput,
  iStart: number,
  options?: TraversalOrderOptions & { readonly returnPredecessors?: true }
): TraversalOrderResult;
export function breadthFirstOrder(
  input: GraphInput,
  iStart: number,
  options: TraversalOrderOptions & { readonly returnPredecessors: false }
): number[];
export function breadthFirstOrder(
  input: GraphInput,
  iStart: number,
  options: TraversalOrderOptions = {}
): TraversalOrderResult | number[] {
  const extracted = extractSquareAdjacency('breadthFirstOrder', input);
  const { adj } = extracted;
  const n = adj.length;
  assertNodeInBounds('breadthFirstOrder', 'iStart', iStart, n);
  const directed = resolveDirected(extracted, options.directed, true);
  const neighbors = buildCsgraphAdj(adj, directed, true);

  const visited = new Array<boolean>(n).fill(false);
  const predecessors = new Array<number>(n).fill(NO_PREDECESSOR);
  const order: number[] = [];
  const queue: number[] = [iStart];
  visited[iStart] = true;

  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    order.push(u);
    for (const { to: v } of neighbors[u]) {
      if (!visited[v]) {
        visited[v] = true;
        predecessors[v] = u;
        queue.push(v);
      }
    }
  }

  return options.returnPredecessors === false ? order : { order, predecessors };
}

/**
 * Depth-first traversal order and predecessor array starting from `iStart`,
 * matching `scipy.sparse.csgraph.depth_first_order`.
 */
export function depthFirstOrder(
  input: GraphInput,
  iStart: number,
  options?: TraversalOrderOptions & { readonly returnPredecessors?: true }
): TraversalOrderResult;
export function depthFirstOrder(
  input: GraphInput,
  iStart: number,
  options: TraversalOrderOptions & { readonly returnPredecessors: false }
): number[];
export function depthFirstOrder(
  input: GraphInput,
  iStart: number,
  options: TraversalOrderOptions = {}
): TraversalOrderResult | number[] {
  const extracted = extractSquareAdjacency('depthFirstOrder', input);
  const { adj } = extracted;
  const n = adj.length;
  assertNodeInBounds('depthFirstOrder', 'iStart', iStart, n);
  const directed = resolveDirected(extracted, options.directed, true);
  const neighbors = buildCsgraphAdj(adj, directed, true);

  const visited = new Array<boolean>(n).fill(false);
  const predecessors = new Array<number>(n).fill(NO_PREDECESSOR);
  const order: number[] = [];

  // Iterative preorder DFS visiting ascending-index neighbors first (identical to SciPy)
  const stackNode: number[] = [iStart];
  const stackEdgeIdx: number[] = [0];
  visited[iStart] = true;
  order.push(iStart);

  while (stackNode.length > 0) {
    const top = stackNode.length - 1;
    const u = stackNode[top];
    const adjU = neighbors[u];
    let ei = stackEdgeIdx[top];
    while (ei < adjU.length && visited[adjU[ei].to]) {
      ei++;
    }
    if (ei < adjU.length) {
      const v = adjU[ei].to;
      stackEdgeIdx[top] = ei + 1;
      visited[v] = true;
      predecessors[v] = u;
      order.push(v);
      stackNode.push(v);
      stackEdgeIdx.push(0);
    } else {
      stackNode.pop();
      stackEdgeIdx.pop();
    }
  }

  return options.returnPredecessors === false ? order : { order, predecessors };
}

/** Options for {@link breadthFirstTree} and {@link depthFirstTree}. */
export interface TraversalTreeOptions {
  /** Whether to treat the graph as directed (`true` by default, matching SciPy). */
  readonly directed?: boolean;
}

/**
 * Construct the directed spanning tree produced by a breadth-first search from
 * `iStart`, matching `scipy.sparse.csgraph.breadth_first_tree`.
 *
 * @param input - Graph or square adjacency matrix
 * @param iStart - Root vertex index
 * @param options - Optional `{ directed }`
 * @returns `n x n` weighted tree adjacency matrix
 */
export function breadthFirstTree(
  input: GraphInput,
  iStart: number,
  options: TraversalTreeOptions = {}
): number[][] {
  const extracted = extractSquareAdjacency('breadthFirstTree', input);
  const directed = resolveDirected(extracted, options.directed, true);
  const { predecessors } = breadthFirstOrder(extracted.adj, iStart, {
    directed,
    returnPredecessors: true,
  });
  return reconstructPath(extracted.adj, predecessors, directed);
}

/**
 * Construct the directed spanning tree produced by a depth-first search from
 * `iStart`, matching `scipy.sparse.csgraph.depth_first_tree`.
 *
 * @param input - Graph or square adjacency matrix
 * @param iStart - Root vertex index
 * @param options - Optional `{ directed }`
 * @returns `n x n` weighted tree adjacency matrix
 */
export function depthFirstTree(
  input: GraphInput,
  iStart: number,
  options: TraversalTreeOptions = {}
): number[][] {
  const extracted = extractSquareAdjacency('depthFirstTree', input);
  const directed = resolveDirected(extracted, options.directed, true);
  const { predecessors } = depthFirstOrder(extracted.adj, iStart, {
    directed,
    returnPredecessors: true,
  });
  return reconstructPath(extracted.adj, predecessors, directed);
}

// =============================================================================
// csgraphConnectedComponents
// =============================================================================

/** Options for {@link csgraphConnectedComponents}. */
export interface CsgraphConnectedComponentsOptions {
  /** Whether to treat the graph as directed (`true` by default, matching SciPy). */
  readonly directed?: boolean;
  /** `'weak'` (default) or `'strong'` connectivity for directed graphs. */
  readonly connection?: 'weak' | 'strong';
}

/** Result of {@link csgraphConnectedComponents}. */
export interface CsgraphConnectedComponentsResult {
  /** Number of connected components. */
  readonly nComponents: number;
  /** Component label (`0..nComponents - 1`) for each vertex. */
  readonly labels: number[];
}

/**
 * Connected components returning `{ nComponents, labels }`, matching
 * `scipy.sparse.csgraph.connected_components`.
 *
 * @param input - Graph or square adjacency matrix
 * @param options - `{ directed?: boolean; connection?: 'weak' | 'strong' }`
 * @returns `{ nComponents, labels }`
 */
export function csgraphConnectedComponents(
  input: GraphInput,
  options: CsgraphConnectedComponentsOptions = {}
): CsgraphConnectedComponentsResult {
  const extracted = extractSquareAdjacency('csgraphConnectedComponents', input);
  const { adj } = extracted;
  const n = adj.length;
  const directed = resolveDirected(extracted, options.directed, true);
  const connection = options.connection ?? 'weak';
  if (connection !== 'weak' && connection !== 'strong') {
    throw new TypeError(`csgraphConnectedComponents: connection must be 'weak' or 'strong'`);
  }

  if (!directed || connection === 'weak') {
    const neighbors = buildCsgraphAdj(adj, false, true);
    const labels = new Array<number>(n).fill(-1);
    let compId = 0;
    for (let start = 0; start < n; start++) {
      if (labels[start] !== -1) continue;
      const queue: number[] = [start];
      labels[start] = compId;
      for (let head = 0; head < queue.length; head++) {
        const u = queue[head];
        for (const { to: v } of neighbors[u]) {
          if (labels[v] === -1) {
            labels[v] = compId;
            queue.push(v);
          }
        }
      }
      compId++;
    }
    return { nComponents: compId, labels };
  }

  // Iterative Tarjan strongly connected components (matches SciPy label numbering)
  const neighbors = buildCsgraphAdj(adj, true, true);
  const index = new Array<number>(n).fill(-1);
  const lowlink = new Array<number>(n).fill(0);
  const onStack = new Array<boolean>(n).fill(false);
  const tarjanStack: number[] = [];
  const labels = new Array<number>(n).fill(-1);
  let nextIdx = 0;
  let compId = 0;

  for (let start = 0; start < n; start++) {
    if (index[start] !== -1) continue;
    const callNode: number[] = [start];
    const callEdge: number[] = [0];
    index[start] = nextIdx;
    lowlink[start] = nextIdx;
    nextIdx++;
    tarjanStack.push(start);
    onStack[start] = true;

    while (callNode.length > 0) {
      const top = callNode.length - 1;
      const v = callNode[top];
      const ei = callEdge[top];
      const adjV = neighbors[v];

      if (ei < adjV.length) {
        callEdge[top] = ei + 1;
        const w = adjV[ei].to;
        if (index[w] === -1) {
          index[w] = nextIdx;
          lowlink[w] = nextIdx;
          nextIdx++;
          tarjanStack.push(w);
          onStack[w] = true;
          callNode.push(w);
          callEdge.push(0);
        } else if (onStack[w]) {
          if (index[w] < lowlink[v]) lowlink[v] = index[w];
        }
      } else {
        callNode.pop();
        callEdge.pop();
        if (callNode.length > 0) {
          const parent = callNode[callNode.length - 1];
          if (lowlink[v] < lowlink[parent]) lowlink[parent] = lowlink[v];
        }
        if (lowlink[v] === index[v]) {
          let w: number;
          do {
            w = tarjanStack.pop()!;
            onStack[w] = false;
            labels[w] = compId;
          } while (w !== v);
          compId++;
        }
      }
    }
  }

  return { nComponents: compId, labels };
}

// =============================================================================
// dijkstra
// =============================================================================

/** Options for {@link dijkstra}. */
export interface DijkstraOptions {
  /** Follow edge directions (`true` by default, matching SciPy). */
  readonly directed?: boolean;
  /** Source node index, array of source indices, or `null`/omitted for all nodes. */
  readonly indices?: number | readonly number[] | null;
  /** Return `{ distances, predecessors[, sources] }` instead of distances alone. Default `false`. */
  readonly returnPredecessors?: boolean;
  /** Treat every present edge as having unit weight `1`. Default `false`. */
  readonly unweighted?: boolean;
  /** Maximum distance to search; paths exceeding `limit` are set to `Infinity`. Default `Infinity`. */
  readonly limit?: number;
  /**
   * When `true`, compute the minimum shortest-path distance from any source in
   * `indices` to each vertex (returns 1D arrays and `sources` when
   * `returnPredecessors` is `true`, matching SciPy `min_only=True`).
   */
  readonly minOnly?: boolean;
}

/** Result of {@link dijkstra}, {@link csgraphBellmanFord}, {@link johnson}, and {@link csgraphShortestPath} when `returnPredecessors: true`. */
export interface ShortestPathMatrixResult {
  /** Shortest-path distances (`number[]` for single source or `minOnly`, `number[][]` otherwise). */
  readonly distances: number[] | number[][];
  /** Predecessor indices (`-9999` for source / unreachable), same shape as `distances`. */
  readonly predecessors: number[] | number[][];
  /** Closest source node per vertex (present when `dijkstra` is called with `minOnly: true`). */
  readonly sources?: number[];
}

function dijkstraFromSources(
  neighbors: readonly (readonly NeighborEdge[])[],
  sources: readonly number[],
  limit: number
): { dist: number[]; pred: number[]; closestSource: number[] } {
  const n = neighbors.length;
  const dist = new Array<number>(n).fill(Infinity);
  const pred = new Array<number>(n).fill(NO_PREDECESSOR);
  const closestSource = new Array<number>(n).fill(NO_PREDECESSOR);
  const visited = new Array<boolean>(n).fill(false);
  const heap = new MinHeap();

  for (const s of sources) {
    if (dist[s] > 0) {
      dist[s] = 0;
      closestSource[s] = s;
      heap.push(s, 0);
    }
  }

  while (heap.size > 0) {
    const { node: u, key: du } = heap.pop();
    if (visited[u]) continue;
    visited[u] = true;
    if (du > limit) continue;

    for (const { to: v, weight: w } of neighbors[u]) {
      if (v === u) continue;
      const cand = du + w;
      if (cand <= limit && cand < dist[v]) {
        dist[v] = cand;
        pred[v] = u;
        closestSource[v] = closestSource[u];
        heap.push(v, cand);
      }
    }
  }

  return { dist, pred, closestSource };
}

/**
 * Shortest-path distances (and optional predecessors) via Dijkstra's algorithm,
 * matching `scipy.sparse.csgraph.dijkstra`.
 *
 * Supports single-source, subset-of-sources, all-pairs, `unweighted`, distance
 * `limit`, and `minOnly` multi-source minimization.
 */
export function dijkstra(
  input: GraphInput,
  options?: DijkstraOptions & { readonly returnPredecessors?: false }
): number[] | number[][];
export function dijkstra(
  input: GraphInput,
  options: DijkstraOptions & { readonly returnPredecessors: true }
): ShortestPathMatrixResult;
export function dijkstra(
  input: GraphInput,
  options: DijkstraOptions = {}
): number[] | number[][] | ShortestPathMatrixResult {
  const extracted = extractSquareAdjacency('dijkstra', input);
  const { adj } = extracted;
  const n = adj.length;
  const directed = resolveDirected(extracted, options.directed, true);
  const unweighted = options.unweighted ?? false;
  const limit = options.limit ?? Infinity;
  if (typeof limit !== 'number' || Number.isNaN(limit)) {
    throw new RangeError('dijkstra: limit must not be NaN');
  }
  const minOnly = options.minOnly ?? false;
  const returnPred = options.returnPredecessors ?? false;
  const { sources, single } = resolveIndices('dijkstra', n, options.indices);
  const neighbors = buildCsgraphAdj(adj, directed, unweighted);

  if (minOnly) {
    const { dist, pred, closestSource } = dijkstraFromSources(neighbors, sources, limit);
    if (returnPred) {
      return { distances: dist, predecessors: pred, sources: closestSource };
    }
    return dist;
  }

  if (single) {
    const { dist, pred } = dijkstraFromSources(neighbors, sources, limit);
    return returnPred ? { distances: dist, predecessors: pred } : dist;
  }

  assertAllocSize('dijkstra', [sources.length, n]);
  const distMat: number[][] = new Array(sources.length);
  const predMat: number[][] = new Array(sources.length);
  for (let i = 0; i < sources.length; i++) {
    const { dist, pred } = dijkstraFromSources(neighbors, [sources[i]], limit);
    distMat[i] = dist;
    predMat[i] = pred;
  }
  return returnPred ? { distances: distMat, predecessors: predMat } : distMat;
}

// =============================================================================
// csgraphBellmanFord
// =============================================================================

/** Options for {@link csgraphBellmanFord} and {@link johnson}. */
export interface CsgraphShortestPathOptions {
  /** Follow edge directions (`true` by default, matching SciPy). */
  readonly directed?: boolean;
  /** Source node index, array of source indices, or `null`/omitted for all nodes. */
  readonly indices?: number | readonly number[] | null;
  /** Return `{ distances, predecessors }` instead of distances alone. Default `false`. */
  readonly returnPredecessors?: boolean;
  /** Treat every present edge as having unit weight `1`. Default `false`. */
  readonly unweighted?: boolean;
}

function bellmanFordSingle(
  n: number,
  edges: readonly { readonly u: number; readonly v: number; readonly w: number }[],
  source: number
): { dist: number[]; pred: number[] } {
  const dist = new Array<number>(n).fill(Infinity);
  const pred = new Array<number>(n).fill(NO_PREDECESSOR);
  dist[source] = 0;

  for (let iter = 0; iter < n - 1; iter++) {
    let changed = false;
    for (const { u, v, w } of edges) {
      if (dist[u] !== Infinity && dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        pred[v] = u;
        changed = true;
      }
    }
    if (!changed) break;
  }

  for (const { u, v, w } of edges) {
    if (dist[u] !== Infinity && dist[u] + w < dist[v]) {
      throw new RangeError(`Negative cycle detected on node ${u}`);
    }
  }

  return { dist, pred };
}

/**
 * Multi-source / all-pairs Bellman-Ford shortest paths, matching
 * `scipy.sparse.csgraph.bellman_ford`.
 *
 * Throws `RangeError` when a negative-weight cycle is reachable from any
 * requested source.
 */
export function csgraphBellmanFord(
  input: GraphInput,
  options?: CsgraphShortestPathOptions & { readonly returnPredecessors?: false }
): number[] | number[][];
export function csgraphBellmanFord(
  input: GraphInput,
  options: CsgraphShortestPathOptions & { readonly returnPredecessors: true }
): ShortestPathMatrixResult;
export function csgraphBellmanFord(
  input: GraphInput,
  options: CsgraphShortestPathOptions = {}
): number[] | number[][] | ShortestPathMatrixResult {
  const extracted = extractSquareAdjacency('csgraphBellmanFord', input);
  const { adj } = extracted;
  const n = adj.length;
  const directed = resolveDirected(extracted, options.directed, true);
  const unweighted = options.unweighted ?? false;
  const returnPred = options.returnPredecessors ?? false;
  const { sources, single } = resolveIndices('csgraphBellmanFord', n, options.indices);
  const neighbors = buildCsgraphAdj(adj, directed, unweighted);

  const edges: { u: number; v: number; w: number }[] = [];
  for (let u = 0; u < n; u++) {
    for (const { to: v, weight: w } of neighbors[u]) {
      edges.push({ u, v, w });
    }
  }

  if (single) {
    const { dist, pred } = bellmanFordSingle(n, edges, sources[0]);
    return returnPred ? { distances: dist, predecessors: pred } : dist;
  }

  assertAllocSize('csgraphBellmanFord', [sources.length, n]);
  const distMat: number[][] = new Array(sources.length);
  const predMat: number[][] = new Array(sources.length);
  for (let i = 0; i < sources.length; i++) {
    const { dist, pred } = bellmanFordSingle(n, edges, sources[i]);
    distMat[i] = dist;
    predMat[i] = pred;
  }
  return returnPred ? { distances: distMat, predecessors: predMat } : distMat;
}

// =============================================================================
// johnson
// =============================================================================

/**
 * Shortest-path lengths using Johnson's algorithm (Bellman-Ford reweighting
 * followed by Dijkstra), matching `scipy.sparse.csgraph.johnson`.
 *
 * Handles negative edge weights and throws `RangeError` if a negative cycle exists.
 */
export function johnson(
  input: GraphInput,
  options?: CsgraphShortestPathOptions & { readonly returnPredecessors?: false }
): number[] | number[][];
export function johnson(
  input: GraphInput,
  options: CsgraphShortestPathOptions & { readonly returnPredecessors: true }
): ShortestPathMatrixResult;
export function johnson(
  input: GraphInput,
  options: CsgraphShortestPathOptions = {}
): number[] | number[][] | ShortestPathMatrixResult {
  const extracted = extractSquareAdjacency('johnson', input);
  const { adj } = extracted;
  const n = adj.length;
  const directed = resolveDirected(extracted, options.directed, true);
  const unweighted = options.unweighted ?? false;
  const returnPred = options.returnPredecessors ?? false;
  const { sources, single } = resolveIndices('johnson', n, options.indices);
  const neighbors = buildCsgraphAdj(adj, directed, unweighted);

  // Check if all edge weights are non-negative (fast path: skip Bellman-Ford potentials)
  let hasNegative = false;
  const edges: { u: number; v: number; w: number }[] = [];
  for (let u = 0; u < n; u++) {
    for (const { to: v, weight: w } of neighbors[u]) {
      if (w < 0) hasNegative = true;
      edges.push({ u, v, w });
    }
  }

  let reweighted: NeighborEdge[][] = neighbors;
  const h = new Array<number>(n).fill(0);

  if (hasNegative) {
    // Super-source with zero-weight edge to every vertex => initial potentials all 0
    for (let iter = 0; iter < n; iter++) {
      let changed = false;
      for (const { u, v, w } of edges) {
        if (h[u] + w < h[v]) {
          h[v] = h[u] + w;
          changed = true;
        }
      }
      if (!changed) break;
    }
    for (const { u, v, w } of edges) {
      if (h[u] + w < h[v]) {
        throw new RangeError(`Negative cycle detected on node ${u}`);
      }
    }
    reweighted = Array.from({ length: n }, (_, u) =>
      neighbors[u].map(({ to: v, weight: w }) => ({ to: v, weight: w + h[u] - h[v] }))
    );
  }

  const runOne = (s: number): { dist: number[]; pred: number[] } => {
    const { dist, pred } = dijkstraFromSources(reweighted, [s], Infinity);
    if (hasNegative) {
      const hs = h[s];
      for (let v = 0; v < n; v++) {
        if (dist[v] < Infinity) {
          dist[v] = dist[v] - hs + h[v];
        }
      }
    }
    return { dist, pred };
  };

  if (single) {
    const { dist, pred } = runOne(sources[0]);
    return returnPred ? { distances: dist, predecessors: pred } : dist;
  }

  assertAllocSize('johnson', [sources.length, n]);
  const distMat: number[][] = new Array(sources.length);
  const predMat: number[][] = new Array(sources.length);
  for (let i = 0; i < sources.length; i++) {
    const { dist, pred } = runOne(sources[i]);
    distMat[i] = dist;
    predMat[i] = pred;
  }
  return returnPred ? { distances: distMat, predecessors: predMat } : distMat;
}

// =============================================================================
// csgraphShortestPath (auto / FW / D / BF / J dispatcher)
// =============================================================================

/** Method selector for {@link csgraphShortestPath}. */
export type ShortestPathMethod = 'auto' | 'FW' | 'D' | 'BF' | 'J';

/** Options for {@link csgraphShortestPath}. */
export interface CsgraphDispatchOptions extends CsgraphShortestPathOptions {
  /** Algorithm selection: `'auto'` (default), `'FW'` (Floyd-Warshall), `'D'` (Dijkstra), `'BF'` (Bellman-Ford), or `'J'` (Johnson). */
  readonly method?: ShortestPathMethod;
}

function floydWarshallWithPred(
  adj: readonly (readonly number[])[],
  directed: boolean,
  unweighted: boolean
): { distances: number[][]; predecessors: number[][] } {
  const n = adj.length;
  assertAllocSize('csgraphShortestPath', [n, n]);
  const neighbors = buildCsgraphAdj(adj, directed, unweighted);
  const dist: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(Infinity));
  const pred: number[][] = Array.from({ length: n }, () =>
    new Array<number>(n).fill(NO_PREDECESSOR)
  );

  for (let u = 0; u < n; u++) {
    dist[u][u] = 0;
    for (const { to: v, weight: w } of neighbors[u]) {
      if (u === v) {
        if (w < 0) throw new RangeError(`Negative cycle detected on node ${u}`);
        continue;
      }
      if (w < dist[u][v]) {
        dist[u][v] = w;
        pred[u][v] = u;
      }
    }
  }

  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      const dik = dist[i][k];
      if (dik === Infinity) continue;
      for (let j = 0; j < n; j++) {
        const dkj = dist[k][j];
        if (dkj === Infinity) continue;
        const cand = dik + dkj;
        if (cand < dist[i][j]) {
          dist[i][j] = cand;
          pred[i][j] = pred[k][j];
        }
      }
    }
  }

  for (let i = 0; i < n; i++) {
    if (dist[i][i] < 0) {
      throw new RangeError(`Negative cycle detected on node ${i}`);
    }
  }

  return { distances: dist, predecessors: pred };
}

/**
 * Shortest-path dispatcher matching `scipy.sparse.csgraph.shortest_path`.
 *
 * Dispatches `'D'` (Dijkstra), `'BF'` (Bellman-Ford), `'J'` (Johnson), `'FW'`
 * (Floyd-Warshall), or `'auto'` (selects `'D'` for non-negative graphs and `'J'`
 * when negative weights are present).
 */
export function csgraphShortestPath(
  input: GraphInput,
  options?: CsgraphDispatchOptions & { readonly returnPredecessors?: false }
): number[] | number[][];
export function csgraphShortestPath(
  input: GraphInput,
  options: CsgraphDispatchOptions & { readonly returnPredecessors: true }
): ShortestPathMatrixResult;
export function csgraphShortestPath(
  input: GraphInput,
  options: CsgraphDispatchOptions = {}
): number[] | number[][] | ShortestPathMatrixResult {
  const extracted = extractSquareAdjacency('csgraphShortestPath', input);
  const { adj } = extracted;
  const n = adj.length;
  const method = options.method ?? 'auto';
  const directed = resolveDirected(extracted, options.directed, true);
  const unweighted = options.unweighted ?? false;
  const returnPred = options.returnPredecessors ?? false;

  let chosen: 'FW' | 'D' | 'BF' | 'J';
  if (method === 'auto') {
    let hasNegative = false;
    if (!unweighted) {
      for (let i = 0; i < n && !hasNegative; i++) {
        for (let j = 0; j < n; j++) {
          const w = adj[i][j];
          if (hasFiniteEdge(w) && w < 0) {
            hasNegative = true;
            break;
          }
        }
      }
    }
    chosen = hasNegative ? 'J' : 'D';
  } else if (method === 'FW' || method === 'D' || method === 'BF' || method === 'J') {
    chosen = method;
  } else {
    throw new TypeError(`csgraphShortestPath: unknown method "${String(method)}"`);
  }

  const subOpts = {
    directed,
    indices: options.indices,
    unweighted,
  };

  if (chosen === 'D') {
    return returnPred
      ? dijkstra(adj, { ...subOpts, returnPredecessors: true })
      : dijkstra(adj, { ...subOpts, returnPredecessors: false });
  }
  if (chosen === 'BF') {
    return returnPred
      ? csgraphBellmanFord(adj, { ...subOpts, returnPredecessors: true })
      : csgraphBellmanFord(adj, { ...subOpts, returnPredecessors: false });
  }
  if (chosen === 'J') {
    return returnPred
      ? johnson(adj, { ...subOpts, returnPredecessors: true })
      : johnson(adj, { ...subOpts, returnPredecessors: false });
  }

  // Floyd-Warshall
  const { distances, predecessors } = floydWarshallWithPred(adj, directed, unweighted);
  const { sources, single } = resolveIndices('csgraphShortestPath', n, options.indices);
  if (single) {
    const s = sources[0];
    return returnPred ? { distances: distances[s], predecessors: predecessors[s] } : distances[s];
  }
  if (options.indices !== undefined && options.indices !== null) {
    const subDist = sources.map((s) => distances[s]);
    const subPred = sources.map((s) => predecessors[s]);
    return returnPred ? { distances: subDist, predecessors: subPred } : subDist;
  }
  return returnPred ? { distances, predecessors } : distances;
}

// =============================================================================
// constructDistMatrix / reconstructPath
// =============================================================================

/** Options for {@link constructDistMatrix}. */
export interface ConstructDistMatrixOptions {
  /** Follow edge directions (`true` by default, matching SciPy). */
  readonly directed?: boolean;
  /** Value used for unreachable pairs (default `Infinity`). */
  readonly nullValue?: number;
}

function constructDistRow(
  adj: readonly (readonly number[])[],
  predRow: readonly number[],
  directed: boolean,
  nullValue: number,
  sourceIdx?: number
): number[] {
  const n = adj.length;
  if (predRow.length !== n) {
    throw new RangeError(
      `constructDistMatrix: predecessor row length (${predRow.length}) must equal graph size (${n})`
    );
  }
  const dist = new Array<number>(n).fill(nullValue);
  for (let target = 0; target < n; target++) {
    if (predRow[target] < 0) {
      if (sourceIdx === target) dist[target] = 0;
      continue;
    }
    let cur = target;
    let total = 0;
    let steps = 0;
    while (predRow[cur] >= 0) {
      const p = predRow[cur];
      assertNodeInBounds('constructDistMatrix', 'predecessor', p, n);
      total += edgeWeightLookup(adj, p, cur, directed);
      cur = p;
      steps++;
      if (steps > n) {
        throw new RangeError('constructDistMatrix: cycle detected in predecessor array');
      }
    }
    dist[target] = total;
    // Root reached along this chain has distance 0
    dist[cur] = 0;
  }
  return dist;
}

/**
 * Construct a distance vector or matrix from a graph and a predecessor array
 * or matrix, matching `scipy.sparse.csgraph.construct_dist_matrix`.
 */
export function constructDistMatrix(
  input: GraphInput,
  predecessors: readonly number[],
  options?: ConstructDistMatrixOptions
): number[];
export function constructDistMatrix(
  input: GraphInput,
  predecessors: readonly (readonly number[])[],
  options?: ConstructDistMatrixOptions
): number[][];
export function constructDistMatrix(
  input: GraphInput,
  predecessors: readonly number[] | readonly (readonly number[])[],
  options: ConstructDistMatrixOptions = {}
): number[] | number[][] {
  const extracted = extractSquareAdjacency('constructDistMatrix', input);
  const { adj } = extracted;
  const directed = resolveDirected(extracted, options.directed, true);
  const nullValue = options.nullValue ?? Infinity;

  if (!Array.isArray(predecessors)) {
    throw new TypeError('constructDistMatrix: predecessors must be a 1D or 2D array');
  }
  if (predecessors.length === 0) return [];
  if (Array.isArray(predecessors[0])) {
    const mat = predecessors as readonly (readonly number[])[];
    return mat.map((row, idx) =>
      constructDistRow(adj, row, directed, nullValue, mat.length === adj.length ? idx : undefined)
    );
  }
  return constructDistRow(adj, predecessors as readonly number[], directed, nullValue);
}

/**
 * Reconstruct the directed predecessor-tree matrix from a 1D predecessor array,
 * matching `scipy.sparse.csgraph.reconstruct_path`.
 *
 * @param input - Graph or square adjacency matrix
 * @param predecessors - 1D predecessor array (negative entries mean no predecessor)
 * @param directed - Follow edge direction (`true` by default)
 * @returns `n x n` matrix containing only the edges `(predecessors[j], j)` with weights from `input`
 */
export function reconstructPath(
  input: GraphInput,
  predecessors: readonly number[],
  directed?: boolean
): number[][] {
  const extracted = extractSquareAdjacency('reconstructPath', input);
  const { adj } = extracted;
  const n = adj.length;
  if (!Array.isArray(predecessors) || predecessors.length !== n) {
    throw new RangeError(`reconstructPath: predecessors must be an array of length ${n}`);
  }
  const isDir = resolveDirected(extracted, directed, true);
  assertAllocSize('reconstructPath', [n, n]);
  const tree: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let j = 0; j < n; j++) {
    const p = predecessors[j];
    if (p >= 0) {
      assertNodeInBounds('reconstructPath', 'predecessor', p, n);
      tree[p][j] = edgeWeightLookup(adj, p, j, isDir);
    }
  }
  return tree;
}
