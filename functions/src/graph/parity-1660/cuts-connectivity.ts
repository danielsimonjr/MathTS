/**
 * Edge and vertex cuts, independent paths and connectivity components (#1660) and vertex
 * connectivity (#1661).
 *
 * Every function here reduces to maximum flow (Menger's theorem): `k` edge-disjoint paths are a
 * flow of value `k` with unit capacities, and `k` internally vertex-disjoint paths are a flow on
 * the network in which each vertex is split into an entry and an exit joined by a unit arc.
 *
 * @packageDocumentation
 */

import { Graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import {
  assertGraphNonNegativeInt,
  assertGraphPositiveInt,
  resolveNodeIndex,
  type GraphInput,
  type GraphNodeRef,
} from '../parity-1659/types.js';
import { FlowNetwork } from './flow-network.js';
import {
  compareLexicographic,
  predecessorSets,
  reachFrom,
  simpleNeighborSets,
  sortGroups,
  successorSets,
  type EdgePair,
} from './graph-internals.js';

// ---------------------------------------------------------------------------
// Networks
// ---------------------------------------------------------------------------

/** Flow network with one arc per edge; `arcOf[i]` is the arc of edge `i` (-1 for a loop). */
function edgeNetwork(
  g: Graph,
  capacityOf: (index: number) => number
): { net: FlowNetwork; arcOf: number[] } {
  const net = new FlowNetwork(g.nodes.length);
  const arcOf = g.edges.map((e, i) => {
    if (e.from === e.to) return -1;
    const c = capacityOf(i);
    return net.addArc(e.from, e.to, c, g.directed ? 0 : c);
  });
  return { net, arcOf };
}

const entry = (v: number): number => 2 * v;
const exit = (v: number): number => 2 * v + 1;

/**
 * Split-vertex network of a neighbour structure. A vertex arc has capacity 1 and an edge arc has
 * capacity `edgeCapacity`, which is `Infinity` when only vertices may be cut.
 */
function vertexNetwork(next: readonly ReadonlySet<number>[], edgeCapacity: number): FlowNetwork {
  const net = new FlowNetwork(2 * next.length);
  for (let v = 0; v < next.length; v++) net.addArc(entry(v), exit(v), 1);
  next.forEach((set, u) => {
    for (const v of set) net.addArc(exit(u), entry(v), edgeCapacity);
  });
  return net;
}

function resolveTerminals(
  fn: string,
  g: Graph,
  s: GraphNodeRef,
  t: GraphNodeRef
): readonly [number, number] {
  const u = resolveNodeIndex(fn, g, s);
  const v = resolveNodeIndex(fn, g, t);
  if (u === v) throw new RangeError(`${fn}: s and t must be different vertices`);
  return [u, v];
}

function assertTerminalPair(fn: string, s: unknown, t: unknown): boolean {
  if (s === undefined && t === undefined) return false;
  if (s === undefined || t === undefined) throw new TypeError(`${fn}: give both s and t`);
  return true;
}

// ---------------------------------------------------------------------------
// Edge cuts
// ---------------------------------------------------------------------------

/** Options for {@link findEdgeCut}. */
export interface EdgeCutOptions {
  /** `false` minimizes the number of edges instead of the total edge weight. Default `true`. */
  readonly weighted?: boolean;
}

/**
 * Smallest edge cut (Wolfram `FindEdgeCut`): a set of edges with minimum total weight whose
 * removal disconnects the graph, or removes every path from `s` to `t`. A directed graph is
 * disconnected when it is no longer strongly connected.
 *
 * `minCut` (dense capacity matrix) gives the value and the vertex partition of the `s`-`t` form;
 * this function gives the edges.
 *
 * @param input - Graph object or square adjacency matrix
 * @param s - Source vertex; leave out `s` and `t` for a cut of the whole graph
 * @param t - Target vertex
 * @param options - Weighted or unweighted cut
 * @returns `[from, to]` pairs, one per cut edge; `[]` when the graph is already disconnected or has
 *   fewer than two vertices
 * @throws RangeError if the cut is weighted and an edge weight is negative
 *
 * @example
 * findEdgeCut(pathGraph(3)); // [[0, 1]]
 */
export function findEdgeCut(input: GraphInput, options?: EdgeCutOptions): EdgePair[];
export function findEdgeCut(
  input: GraphInput,
  s: GraphNodeRef,
  t: GraphNodeRef,
  options?: EdgeCutOptions
): EdgePair[];
export function findEdgeCut(
  input: GraphInput,
  s?: GraphNodeRef | EdgeCutOptions,
  t?: GraphNodeRef,
  options?: EdgeCutOptions
): EdgePair[] {
  const fn = 'findEdgeCut';
  const g = asGraphObject(fn, input);
  const isOptions = typeof s === 'object' && s !== null;
  const settings: EdgeCutOptions = (isOptions ? s : options) ?? {};
  const from = isOptions ? undefined : (s as GraphNodeRef | undefined);
  const weighted = settings.weighted ?? true;
  if (weighted && g.edges.some((e) => e.weight < 0)) {
    throw new RangeError(`${fn}: edge weights must be non-negative`);
  }
  const { net } = edgeNetwork(g, (i) => (weighted ? g.edges[i].weight : 1));
  const n = g.nodes.length;

  const pairs: (readonly [number, number])[] = [];
  if (assertTerminalPair(fn, from, t)) {
    pairs.push(resolveTerminals(fn, g, from!, t!));
  } else {
    // Vertex 0 is on one side of every cut, so n - 1 flows (2(n - 1) when directed) are enough.
    for (let v = 1; v < n; v++) {
      pairs.push([0, v]);
      if (g.directed) pairs.push([v, 0]);
    }
  }
  let best = Infinity;
  let side: Uint8Array | null = null;
  for (const [u, v] of pairs) {
    net.reset();
    const value = net.maxFlow(u, v, best);
    if (value < best) {
      best = value;
      side = net.reachable(u);
    }
  }
  if (side === null) return [];
  const source = side;
  return g.edges
    .filter((e) =>
      g.directed ? source[e.from] === 1 && source[e.to] === 0 : source[e.from] !== source[e.to]
    )
    .map((e) => [e.from, e.to]);
}

// ---------------------------------------------------------------------------
// Vertex cuts
// ---------------------------------------------------------------------------

/** Minimum `u`-`v` vertex cut with fewer than `limit` vertices, or `null` when there is none. */
function localVertexCut(
  net: FlowNetwork,
  n: number,
  u: number,
  v: number,
  limit: number
): number[] | null {
  net.reset();
  if (net.maxFlow(exit(u), entry(v), limit) >= limit) return null;
  const side = net.reachable(exit(u));
  const cut: number[] = [];
  for (let w = 0; w < n; w++) if (side[entry(w)] === 1 && side[exit(w)] === 0) cut.push(w);
  return cut;
}

/**
 * Minimum vertex cut of a neighbour structure, or `null` when every pair of vertices is adjacent
 * (both ways for a directed structure), in which case no vertex cut exists.
 */
function globalVertexCut(next: readonly ReadonlySet<number>[], directed: boolean): number[] | null {
  const n = next.length;
  const net = vertexNetwork(next, Infinity);
  let best: number[] | null = null;
  // A cut smaller than the current best leaves at least one of the first `best + 1` vertices, so
  // only pairs with such a vertex matter (Even's argument).
  for (let i = 0; i < n; i++) {
    const limit = best === null ? n : best.length;
    if (i > limit) break;
    for (let j = i + 1; j < n; j++) {
      for (const [u, v] of directed
        ? [
            [i, j],
            [j, i],
          ]
        : [[i, j]]) {
        if (next[u].has(v)) continue;
        const cut = localVertexCut(net, n, u, v, best === null ? n : best.length);
        if (cut !== null) best = cut;
      }
    }
  }
  return best;
}

/**
 * Smallest vertex cut (Wolfram `FindVertexCut`): a minimum set of vertices whose removal
 * disconnects the graph, or removes every path from `s` to `t`. A directed graph is disconnected
 * when it is no longer strongly connected.
 *
 * No set of vertices separates a complete graph on `n` vertices. For it, the first `n - 1`
 * vertices are returned, which leave a single vertex, in line with the connectivity `n - 1`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param s - Source vertex; leave out `s` and `t` for a cut of the whole graph
 * @param t - Target vertex
 * @returns Ascending vertex indices; `[]` when the graph is already disconnected
 * @throws RangeError if `s` and `t` are adjacent, because no vertex cut separates them
 *
 * @example
 * findVertexCut(starGraph(5)); // [0]
 */
export function findVertexCut(input: GraphInput, s?: GraphNodeRef, t?: GraphNodeRef): number[] {
  const fn = 'findVertexCut';
  const g = asGraphObject(fn, input);
  const n = g.nodes.length;
  const next = successorSets(g);
  if (assertTerminalPair(fn, s, t)) {
    const [u, v] = resolveTerminals(fn, g, s!, t!);
    if (next[u].has(v)) {
      throw new RangeError(`${fn}: s and t are adjacent, so no vertex cut separates them`);
    }
    return localVertexCut(vertexNetwork(next, Infinity), n, u, v, Infinity)!;
  }
  if (n === 0) return [];
  return globalVertexCut(next, g.directed) ?? Array.from({ length: n - 1 }, (_, i) => i);
}

/**
 * Vertex connectivity (Wolfram `VertexConnectivity`).
 *
 * Without `s` and `t`: the smallest number of vertices whose removal disconnects the graph (or
 * leaves one vertex); 0 for a disconnected graph and `n - 1` for a complete one. With `s` and `t`:
 * the largest number of paths from `s` to `t` that share no other vertex. For non-adjacent vertices
 * that is also the size of the smallest `s`-`t` vertex cut (Menger's theorem); a direct edge counts
 * as one path.
 *
 * @param input - Graph object or square adjacency matrix
 * @param s - Optional source vertex
 * @param t - Optional target vertex
 * @returns The connectivity
 */
export function vertexConnectivity(input: GraphInput, s?: GraphNodeRef, t?: GraphNodeRef): number {
  const fn = 'vertexConnectivity';
  const g = asGraphObject(fn, input);
  if (assertTerminalPair(fn, s, t)) {
    const [u, v] = resolveTerminals(fn, g, s!, t!);
    return vertexNetwork(successorSets(g), 1).maxFlow(exit(u), entry(v));
  }
  return g.nodes.length === 0 ? 0 : findVertexCut(g).length;
}

// ---------------------------------------------------------------------------
// Independent paths
// ---------------------------------------------------------------------------

function assertPathCount(fn: string, k: number): void {
  if (k !== Infinity) assertGraphPositiveInt(fn, 'k', k);
}

/** Split a flow into simple paths. `take(u)` consumes one unit of flow out of `u`. */
function decomposeFlow(
  count: number,
  s: number,
  t: number,
  take: (u: number) => number
): number[][] {
  const paths: number[][] = [];
  for (let k = 0; k < count; k++) {
    const path = [s];
    const position = new Map([[s, 0]]);
    let u = s;
    while (u !== t) {
      u = take(u);
      const at = position.get(u);
      if (at === undefined) {
        position.set(u, path.length);
        path.push(u);
      } else {
        // The flow has a cycle here; drop it.
        while (path.length > at + 1) position.delete(path.pop()!);
      }
    }
    paths.push(path);
  }
  return paths.sort((a, b) => a.length - b.length || compareLexicographic(a, b));
}

/**
 * Paths from `s` to `t` that share no edge (Wolfram `FindEdgeIndependentPaths`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param s - Source vertex
 * @param t - Target vertex
 * @param k - Largest number of paths; the default `Infinity` gives a maximum set, whose size is
 *   `edgeConnectivity(input, s, t)`
 * @returns Paths as vertex lists, shortest first; `[]` when `t` is not reachable
 */
export function findEdgeIndependentPaths(
  input: GraphInput,
  s: GraphNodeRef,
  t: GraphNodeRef,
  k = Infinity
): number[][] {
  const fn = 'findEdgeIndependentPaths';
  const g = asGraphObject(fn, input);
  assertPathCount(fn, k);
  const [u, v] = resolveTerminals(fn, g, s, t);
  const { net, arcOf } = edgeNetwork(g, () => 1);
  const count = net.maxFlow(u, v, k);
  const out: number[][] = Array.from({ length: g.nodes.length }, () => []);
  g.edges.forEach((e, i) => {
    if (arcOf[i] === -1) return;
    const f = net.flow(arcOf[i]);
    if (f > 0) out[e.from].push(e.to);
    else if (f < 0) out[e.to].push(e.from);
  });
  return decomposeFlow(count, u, v, (w) => out[w].pop()!);
}

/**
 * Paths from `s` to `t` that share no vertex other than `s` and `t` (Wolfram
 * `FindVertexIndependentPaths`). Parallel edges give one path.
 *
 * @param input - Graph object or square adjacency matrix
 * @param s - Source vertex
 * @param t - Target vertex
 * @param k - Largest number of paths; the default `Infinity` gives a maximum set, whose size is
 *   `vertexConnectivity(input, s, t)`
 * @returns Paths as vertex lists, shortest first; `[]` when `t` is not reachable
 */
export function findVertexIndependentPaths(
  input: GraphInput,
  s: GraphNodeRef,
  t: GraphNodeRef,
  k = Infinity
): number[][] {
  const fn = 'findVertexIndependentPaths';
  const g = asGraphObject(fn, input);
  assertPathCount(fn, k);
  const [u, v] = resolveTerminals(fn, g, s, t);
  const net = vertexNetwork(successorSets(g), 1);
  const count = net.maxFlow(exit(u), entry(v), k);
  const out: number[][] = g.nodes.map((_, w) =>
    net.head[exit(w)].filter((a) => (a & 1) === 0 && net.flow(a) > 0).map((a) => net.target[a] >> 1)
  );
  return decomposeFlow(count, u, v, (w) => out[w].pop()!);
}

// ---------------------------------------------------------------------------
// k-connected graphs and components
// ---------------------------------------------------------------------------

/**
 * Smallest number of edge-disjoint paths over all ordered pairs is at least `k` for the vertices
 * of one class. The relation "at least `k` paths both ways" is transitive, so one comparison with
 * a representative places a vertex.
 */
function edgeConnectedClasses(g: Graph, k: number): number[][] {
  const { net } = edgeNetwork(g, () => 1);
  const atLeast = (u: number, v: number): boolean => {
    net.reset();
    if (net.maxFlow(u, v, k) < k) return false;
    if (!g.directed) return true;
    net.reset();
    return net.maxFlow(v, u, k) >= k;
  };
  const classes: number[][] = [];
  for (let v = 0; v < g.nodes.length; v++) {
    const home = classes.find((c) => atLeast(c[0], v));
    if (home !== undefined) home.push(v);
    else classes.push([v]);
  }
  return classes;
}

/**
 * `k`-edge-connected components (Wolfram `KEdgeConnectedComponents`): two vertices are in the same
 * component when at least `k` edge-disjoint paths of the graph join them, in both directions for a
 * directed graph. Parallel edges count separately.
 *
 * @param input - Graph object or square adjacency matrix
 * @param k - Positive integer
 * @returns A partition of the vertices, largest component first
 */
export function kEdgeConnectedComponents(input: GraphInput, k: number): number[][] {
  const g = asGraphObject('kEdgeConnectedComponents', input);
  assertGraphPositiveInt('kEdgeConnectedComponents', 'k', k);
  return sortGroups(edgeConnectedClasses(g, k));
}

/**
 * Test whether a graph stays connected after the removal of any `k - 1` edges (Wolfram
 * `KEdgeConnectedGraphQ`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param k - Positive integer
 * @returns `true` when the edge connectivity is at least `k`; a graph with fewer than two vertices
 *   has connectivity 0
 */
export function isKEdgeConnectedGraph(input: GraphInput, k: number): boolean {
  const g = asGraphObject('isKEdgeConnectedGraph', input);
  assertGraphPositiveInt('isKEdgeConnectedGraph', 'k', k);
  return g.nodes.length > 1 && edgeConnectedClasses(g, k).length === 1;
}

/**
 * Test whether a graph has more than `k` vertices and stays connected after the removal of any
 * `k - 1` vertices (Wolfram `KVertexConnectedGraphQ`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param k - Positive integer
 * @returns `true` when the vertex connectivity is at least `k`
 */
export function isKVertexConnectedGraph(input: GraphInput, k: number): boolean {
  assertGraphPositiveInt('isKVertexConnectedGraph', 'k', k);
  return vertexConnectivity(asGraphObject('isKVertexConnectedGraph', input)) >= k;
}

function restrict(next: readonly ReadonlySet<number>[], verts: readonly number[]): Set<number>[] {
  const local = new Map(verts.map((v, i) => [v, i]));
  return verts.map((v) => {
    const set = new Set<number>();
    for (const w of next[v]) {
      const i = local.get(w);
      if (i !== undefined) set.add(i);
    }
    return set;
  });
}

/** Connected (strongly connected for a directed structure) classes of `verts`. */
function connectedClasses(
  next: readonly ReadonlySet<number>[],
  prev: readonly ReadonlySet<number>[],
  verts: readonly number[]
): number[][] {
  const fwd = restrict(next, verts);
  const bwd = restrict(prev, verts);
  const done = new Uint8Array(verts.length);
  const out: number[][] = [];
  for (let s = 0; s < verts.length; s++) {
    if (done[s] === 1) continue;
    const back = reachFrom(bwd, [s]);
    const cls = [...reachFrom(fwd, [s]).keys()].filter((v) => back.has(v));
    for (const v of cls) done[v] = 1;
    out.push(cls.map((v) => verts[v]));
  }
  return out;
}

/**
 * `k`-vertex-connected components (Wolfram `KVertexConnectedComponents`): the maximal vertex sets
 * whose induced subgraph has vertex connectivity at least `k`. Such a set has more than `k`
 * vertices. Two components can share up to `k - 1` vertices, and a vertex can be in none.
 *
 * `k = 1` gives the connected components with at least two vertices, and `k = 2` the biconnected
 * components with at least three.
 *
 * @param input - Graph object or square adjacency matrix
 * @param k - Positive integer
 * @returns Vertex lists, largest component first
 */
export function kVertexConnectedComponents(input: GraphInput, k: number): number[][] {
  const g = asGraphObject('kVertexConnectedComponents', input);
  assertGraphPositiveInt('kVertexConnectedComponents', 'k', k);
  const next = successorSets(g);
  const prev = predecessorSets(g);
  const found: number[][] = [];
  const pending = connectedClasses(
    next,
    prev,
    g.nodes.map((nd) => nd.id)
  );
  while (pending.length > 0) {
    const verts = pending.pop()!;
    if (verts.length <= k) continue;
    const cut = globalVertexCut(restrict(next, verts), g.directed);
    if (cut === null || cut.length >= k) {
      found.push(verts);
      continue;
    }
    // Fewer than k vertices cut this set, so a k-connected set lies on one side of the cut.
    const cutVerts = cut.map((i) => verts[i]);
    const inCut = new Set(cutVerts);
    const rest = verts.filter((v) => !inCut.has(v));
    for (const side of connectedClasses(next, prev, rest)) pending.push([...side, ...cutVerts]);
  }
  const sets = found.map((c) => new Set(c));
  const maximal = found.filter(
    (c, i) =>
      !sets.some((s, j) => {
        if (i === j || !c.every((v) => s.has(v))) return false;
        return s.size > c.length || j < i;
      })
  );
  return sortGroups(maximal);
}

/** Options for {@link kCoreComponents}. */
export interface KCoreOptions {
  /**
   * Which degree counts in a directed graph: `'total'` (default) uses the underlying simple graph,
   * `'in'` the in-degree and `'out'` the out-degree.
   */
  readonly mode?: 'total' | 'in' | 'out';
}

/**
 * Connected components of the `k`-core (Wolfram `KCoreComponents`). The `k`-core is the largest
 * subgraph in which every vertex has degree at least `k`; loops and parallel edges do not count.
 *
 * @param input - Graph object or square adjacency matrix
 * @param k - Non-negative integer
 * @param options - Degree to use for a directed graph
 * @returns Vertex lists, largest component first; `[]` when the `k`-core is empty
 */
export function kCoreComponents(
  input: GraphInput,
  k: number,
  options: KCoreOptions = {}
): number[][] {
  const g = asGraphObject('kCoreComponents', input);
  assertGraphNonNegativeInt('kCoreComponents', 'k', k);
  const mode = options.mode ?? 'total';
  if (mode !== 'total' && mode !== 'in' && mode !== 'out') {
    throw new TypeError(`kCoreComponents: unknown mode "${String(mode)}"`);
  }
  const all = simpleNeighborSets(g);
  // `counted[v]`: neighbours that give v its degree. `affected[v]`: vertices whose degree v gives.
  const counted = mode === 'total' ? all : mode === 'in' ? predecessorSets(g) : successorSets(g);
  const affected = mode === 'total' ? all : mode === 'in' ? successorSets(g) : predecessorSets(g);
  const degree = counted.map((s) => s.size);
  const removed = new Uint8Array(g.nodes.length);
  const stack = g.nodes.map((nd) => nd.id).filter((v) => degree[v] < k);
  for (const v of stack) removed[v] = 1;
  while (stack.length > 0) {
    for (const w of affected[stack.pop()!]) {
      if (removed[w] === 0 && --degree[w] < k) {
        removed[w] = 1;
        stack.push(w);
      }
    }
  }
  const verts = g.nodes.map((nd) => nd.id).filter((v) => removed[v] === 0);
  return sortGroups(connectedClasses(all, all, verts));
}

// ---------------------------------------------------------------------------
// Lambda sets and LS sets
// ---------------------------------------------------------------------------

/** All lambda sets with at least two vertices, by increasing edge connectivity. */
function lambdaSets(g: Graph): number[][] {
  const result: number[][] = [];
  const { net } = edgeNetwork(g, () => 1);
  const pairValue = (u: number, v: number): number => {
    net.reset();
    const there = net.maxFlow(u, v);
    if (!g.directed) return there;
    net.reset();
    return net.maxFlow(v, u, there);
  };
  // Split the vertices at every connectivity value: the classes at level t + 1 refine those at t.
  let level = edgeConnectedClasses(g, 1).filter((c) => c.length > 1);
  while (level.length > 0) {
    const nextLevel: number[][] = [];
    for (const cls of level) {
      result.push(cls);
      // Values from the first vertex give the smallest value inside the class, because
      // value(u, v) >= min(value(first, u), value(first, v)).
      const smallest = Math.min(...cls.slice(1).map((v) => pairValue(cls[0], v)));
      const parts: number[][] = [];
      for (const v of cls) {
        const home = parts.find((p) => pairValue(p[0], v) > smallest);
        if (home !== undefined) home.push(v);
        else parts.push([v]);
      }
      nextLevel.push(...parts.filter((p) => p.length > 1));
    }
    level = nextLevel;
  }
  return result;
}

/**
 * Lambda components, also called lambda sets (Wolfram `LambdaComponents`): vertex sets in which
 * every two vertices are joined by more edge-disjoint paths than any inside vertex and any outside
 * vertex are (Borgatti, Everett and Shirey 1990). In a directed graph the smaller of the two
 * directions counts.
 *
 * Lambda sets are nested or disjoint. All sets with at least two vertices are returned, so a
 * connected graph is a lambda set itself.
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertices - Optional vertices; only the sets that contain one of them are returned
 * @returns Vertex lists, largest first
 */
export function lambdaComponents(
  input: GraphInput,
  vertices?: readonly GraphNodeRef[]
): number[][] {
  const g = asGraphObject('lambdaComponents', input);
  const sets = sortGroups(lambdaSets(g));
  if (vertices === undefined) return sets;
  const wanted = new Set(vertices.map((v) => resolveNodeIndex('lambdaComponents', g, v)));
  return sets.filter((c) => c.some((v) => wanted.has(v)));
}

/**
 * Luccio-Sami components, also called LS sets (Wolfram `LuccioSamiComponents`): vertex sets `S` in
 * which every proper non-empty subset has more edges to the rest of `S` than to the vertices
 * outside `S` (Luccio and Sami 1969). Direction is ignored and parallel edges count separately.
 *
 * Every LS set is a lambda set. LS sets are nested or disjoint, and all of them with at least two
 * vertices are returned.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns Vertex lists, largest first
 */
export function luccioSamiComponents(input: GraphInput): number[][] {
  const g = asGraphObject('luccioSamiComponents', input);
  const undirected = g.directed ? new Graph(g.nodes, g.edges, false, g.annotations) : g;
  return sortGroups(lambdaSets(undirected).filter((set) => isLuccioSamiSet(undirected, set)));
}

/**
 * `S` is an LS set exactly when every proper non-empty subset `T` has a larger boundary than `S`.
 * The smallest boundary of a `T` that has `y` but not `x` is a minimum cut in the graph with the
 * outside of `S` merged into `x`.
 */
function isLuccioSamiSet(g: Graph, set: readonly number[]): boolean {
  const local = new Map(set.map((v, i) => [v, i]));
  const k = set.length;
  let boundary = 0;
  const inner: [number, number][] = [];
  const outer: number[] = [];
  for (const e of g.edges) {
    if (e.from === e.to) continue;
    const a = local.get(e.from);
    const b = local.get(e.to);
    if (a !== undefined && b !== undefined) inner.push([a, b]);
    else if (a !== undefined || b !== undefined) {
      boundary++;
      outer.push((a ?? b)!);
    }
  }
  for (let x = 0; x < k; x++) {
    const net = new FlowNetwork(k);
    for (const [a, b] of inner) net.addArc(a, b, 1, 1);
    for (const a of outer) if (a !== x) net.addArc(a, x, 1, 1);
    for (let y = 0; y < k; y++) {
      if (y === x) continue;
      net.reset();
      if (net.maxFlow(y, x, boundary + 1) <= boundary) return false;
    }
  }
  return true;
}
