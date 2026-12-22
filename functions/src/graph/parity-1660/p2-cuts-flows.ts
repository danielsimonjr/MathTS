/**
 * Network-flow, path-disjointness, minimum cuts, general-graph Edmonds' Blossom
 * matching, minimum edge cover, and Chinese Postman Tour algorithms for `#1660`:
 *
 * - `FindPath` (`findPath`)
 * - `FindEdgeIndependentPaths` (`findEdgeIndependentPaths`)
 * - `FindVertexIndependentPaths` (`findVertexIndependentPaths`)
 * - `FindEdgeCut` (`findEdgeCut`)
 * - `FindVertexCut` (`findVertexCut`)
 * - `FindMinimumCostFlow` (`findMinimumCostFlow`)
 * - `FindIndependentEdgeSet` (`findIndependentEdgeSet`)
 * - `FindEdgeCover` (`findEdgeCover`)
 * - `FindPostmanTour` (`findPostmanTour`)
 *
 * @packageDocumentation
 */
import {
  P2DinicNetwork,
  p2AllPairsDistances,
  p2AssertFinite,
  p2AssertIntInRange,
  p2NormalizeGraph,
  p2ResolveVertex,
  p2SimpleAdjLists,
  p2WeakComponents,
  type GraphP2Input,
  type GraphP2VertexRef,
  type NormalizedGraphP2,
} from './p2-core.js';

/** Length constraint accepted by {@link findPath} (matching Wolfram `FindPath[g, s, t, k, n]`). */
export type FindPathLengthSpec = number | readonly [number] | readonly [number, number];

/** Result returned by {@link findEdgeCut}. */
export interface FindEdgeCutResult {
  /** Cut edges `[u, v]` whose removal separates the partition. */
  readonly edges: Array<[number, number]>;
  /** Total weight (or edge count when unweighted) of the cut. */
  readonly value: number;
  /** Two-way vertex partition `[S, T]` induced by removing `edges`. */
  readonly partition: [number[], number[]];
}

/** Options for {@link findEdgeCut}. */
export interface FindEdgeCutOptions {
  /** Use edge weights as capacities instead of unit capacities (default `false`, cardinality cut). */
  readonly weighted?: boolean;
}

/** Per-edge flow assignment returned by {@link findMinimumCostFlow}. */
export interface MinCostEdgeFlow {
  /** Source vertex index. */
  readonly from: number;
  /** Target vertex index. */
  readonly to: number;
  /** Assigned flow along this edge (`>= 0`). */
  readonly flow: number;
  /** Unit flow cost of this edge. */
  readonly cost: number;
  /** Edge flow capacity. */
  readonly capacity: number;
}

/** Options for {@link findMinimumCostFlow}. */
export interface FindMinimumCostFlowOptions {
  /** Explicit per-edge unit costs aligned with `edgeList(g)` (defaults to `edge.attributes?.cost ?? edge.weight`). */
  readonly costs?: readonly number[];
  /** Explicit per-edge capacities aligned with `edgeList(g)` (defaults to `edge.capacity ?? edge.weight`). */
  readonly capacities?: readonly number[];
}

/** Result returned by {@link findMinimumCostFlow}. */
export interface FindMinimumCostFlowResult {
  /** Total flow pushed (from `s` to `t`, or total positive supply routed in demand mode). */
  readonly flow: number;
  /** Minimum total flow cost `sum_e flow_e * cost_e`. */
  readonly cost: number;
  /** Flow assignment for each edge in `g`. */
  readonly edgeFlows: MinCostEdgeFlow[];
}

/** Result returned by {@link findPostmanTour}. */
export interface FindPostmanTourResult {
  /** Closed walk vertex sequence `[v_0, v_1, ..., v_L]` with `v_L === v_0` (`[]` if 0 edges). */
  readonly tour: number[];
  /** Ordered edges `[u, v]` traversed along the tour. */
  readonly edges: Array<[number, number]>;
  /** Total weight of all traversed edges (including duplicated shortest-path edges). */
  readonly totalWeight: number;
}

/**
 * Find simple paths between `s` and `t` whose edge length matches `lengthSpec`,
 * returning up to `maxPaths` paths, matching Wolfram `FindPath[g, s, t, k?, n?]`.
 *
 * - `lengthSpec = Infinity` (default): any length.
 * - `lengthSpec = k`: length `<= k`.
 * - `lengthSpec = [k]`: exact length `k`.
 * - `lengthSpec = [kMin, kMax]`: `kMin <= length <= kMax`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param s - Source vertex index or name.
 * @param t - Target vertex index or name.
 * @param lengthSpec - Optional path length bound (default `Infinity`).
 * @param maxPaths - Maximum number of paths to return (default `1`, pass `Infinity` for all up to 10,000).
 * @returns Array of vertex paths (each path is `number[]`).
 */
export function findPath(
  input: GraphP2Input,
  s: GraphP2VertexRef,
  t: GraphP2VertexRef,
  lengthSpec: FindPathLengthSpec = Infinity,
  maxPaths = 1
): number[][] {
  const g = p2NormalizeGraph('findPath', input);
  const src = p2ResolveVertex('findPath', g, s, 's');
  const dst = p2ResolveVertex('findPath', g, t, 't');

  let minLen = 0;
  let maxLen = g.n - 1;
  if (typeof lengthSpec === 'number') {
    if (lengthSpec !== Infinity) {
      maxLen = p2AssertIntInRange('findPath', 'lengthSpec', lengthSpec, 0, g.n);
    }
  } else if (Array.isArray(lengthSpec)) {
    if (lengthSpec.length === 1) {
      const k = p2AssertIntInRange('findPath', 'lengthSpec[0]', lengthSpec[0], 0, g.n);
      minLen = k;
      maxLen = k;
    } else if (lengthSpec.length === 2) {
      minLen = p2AssertIntInRange('findPath', 'lengthSpec[0]', lengthSpec[0], 0, g.n);
      maxLen =
        lengthSpec[1] === Infinity
          ? g.n - 1
          : p2AssertIntInRange('findPath', 'lengthSpec[1]', lengthSpec[1], 0, g.n);
    } else {
      throw new RangeError('findPath: lengthSpec tuple must have 1 or 2 elements');
    }
  } else {
    throw new TypeError('findPath: lengthSpec must be a number or [k] / [kMin, kMax] tuple');
  }

  const limit =
    maxPaths === Infinity
      ? 10_000
      : p2AssertIntInRange('findPath', 'maxPaths', maxPaths, 1, 10_000);
  if (minLen > maxLen) return [];
  if (src === dst) {
    return minLen === 0 ? [[src]] : [];
  }

  const adj = p2SimpleAdjLists(g);
  const visited = new Uint8Array(g.n);
  const current: number[] = [src];
  const paths: number[][] = [];
  visited[src] = 1;

  // Iterative deepening when maxPaths === 1 and minLen === 0 so the first returned path is shortest!
  if (limit === 1 && minLen === 0) {
    // BFS shortest path within maxLen.
    const parent = new Int32Array(g.n).fill(-1);
    const depth = new Int32Array(g.n).fill(-1);
    const q = new Int32Array(g.n);
    depth[src] = 0;
    let qh = 0;
    let qt = 0;
    q[qt++] = src;
    while (qh < qt) {
      const u = q[qh++];
      if (u === dst) break;
      if (depth[u] >= maxLen) continue;
      for (const v of adj[u]) {
        if (depth[v] === -1) {
          depth[v] = depth[u] + 1;
          parent[v] = u;
          q[qt++] = v;
        }
      }
    }
    if (depth[dst] === -1) return [];
    const path: number[] = [];
    for (let cur = dst; cur !== -1; cur = parent[cur]) path.push(cur);
    path.reverse();
    return [path];
  }

  const dfs = (u: number, edgesUsed: number): void => {
    if (paths.length >= limit) return;
    if (u === dst) {
      if (edgesUsed >= minLen) paths.push(current.slice());
      return;
    }
    if (edgesUsed >= maxLen) return;
    const nbrs = adj[u];
    for (let i = 0; i < nbrs.length; i++) {
      const v = nbrs[i];
      if (visited[v]) continue;
      visited[v] = 1;
      current.push(v);
      dfs(v, edgesUsed + 1);
      current.pop();
      visited[v] = 0;
      if (paths.length >= limit) return;
    }
  };
  dfs(src, 0);
  return paths;
}

/**
 * Find a maximum-cardinality set (or up to `k`) of edge-disjoint simple paths from `s`
 * to `t`, matching Wolfram `FindEdgeIndependentPaths[g, s, t, k?]`.
 *
 * Uses unit-capacity Dinic max-flow followed by flow decomposition into simple `s-t` paths.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param s - Source vertex index or name.
 * @param t - Target vertex index or name.
 * @param k - Optional cap on the number of paths returned (defaults to maximum possible).
 * @returns Array of edge-disjoint vertex paths (`number[][]`).
 */
export function findEdgeIndependentPaths(
  input: GraphP2Input,
  s: GraphP2VertexRef,
  t: GraphP2VertexRef,
  k = Infinity
): number[][] {
  const g = p2NormalizeGraph('findEdgeIndependentPaths', input);
  const src = p2ResolveVertex('findEdgeIndependentPaths', g, s, 's');
  const dst = p2ResolveVertex('findEdgeIndependentPaths', g, t, 't');
  const limit =
    k === Infinity ? Infinity : p2AssertIntInRange('findEdgeIndependentPaths', 'k', k, 0);
  if (src === dst || limit === 0) return [];

  const n = g.n;
  const net = new P2DinicNetwork(n);
  for (let i = 0; i < g.edges.length; i++) {
    const e = g.edges[i];
    if (e.from === e.to) continue;
    if (g.directed) {
      net.addEdge(e.from, e.to, 1);
    } else {
      net.addUndirectedEdge(e.from, e.to, 1);
    }
  }
  const maxPaths = Math.round(net.maxFlow(src, dst, limit));
  if (maxPaths === 0) return [];

  // Build directed residual-used edge list (edges carrying positive net flow u -> v).
  const flowAdj: number[][] = Array.from({ length: n }, () => []);
  for (let u = 0; u < n; u++) {
    for (const e of net.adj[u]) {
      const used = e.origCap - e.cap;
      if (used > 0.5) {
        const count = Math.round(used);
        for (let c = 0; c < count; c++) flowAdj[u].push(e.to);
      }
    }
  }

  const paths: number[][] = [];
  for (let p = 0; p < maxPaths; p++) {
    const visited = new Uint8Array(n);
    const path: number[] = [src];
    const edgeChoices: { u: number; idx: number }[] = [];
    visited[src] = 1;
    const extract = (u: number): boolean => {
      if (u === dst) return true;
      const list = flowAdj[u];
      for (let i = 0; i < list.length; i++) {
        const v = list[i];
        if (v < 0 || visited[v]) continue;
        visited[v] = 1;
        path.push(v);
        edgeChoices.push({ u, idx: i });
        if (extract(v)) return true;
        edgeChoices.pop();
        path.pop();
      }
      return false;
    };
    if (!extract(src)) break;
    for (const ch of edgeChoices) flowAdj[ch.u][ch.idx] = -1;
    paths.push(path);
  }
  return paths;
}

/**
 * Find a maximum-cardinality set (or up to `k`) of internally vertex-disjoint simple
 * paths from `s` to `t`, matching Wolfram `FindVertexIndependentPaths[g, s, t, k?]`.
 *
 * Uses node-splitting (`v_in -> v_out` with capacity `1` for internal vertices) + Dinic max-flow.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param s - Source vertex index or name.
 * @param t - Target vertex index or name.
 * @param k - Optional cap on the number of paths returned (defaults to maximum possible).
 * @returns Array of internally vertex-disjoint paths (`number[][]`).
 */
export function findVertexIndependentPaths(
  input: GraphP2Input,
  s: GraphP2VertexRef,
  t: GraphP2VertexRef,
  k = Infinity
): number[][] {
  const g = p2NormalizeGraph('findVertexIndependentPaths', input);
  const src = p2ResolveVertex('findVertexIndependentPaths', g, s, 's');
  const dst = p2ResolveVertex('findVertexIndependentPaths', g, t, 't');
  const limit =
    k === Infinity ? Infinity : p2AssertIntInRange('findVertexIndependentPaths', 'k', k, 0);
  if (src === dst || limit === 0) return [];

  const n = g.n;
  const adj = p2SimpleAdjLists(g);
  const paths: number[][] = [];

  // Direct edge s -> t uses no internal vertices; extract it first if present.
  const hasDirectEdge = adj[src].includes(dst);
  if (hasDirectEdge && paths.length < limit) {
    paths.push([src, dst]);
  }
  const remaining = limit === Infinity ? Infinity : limit - paths.length;
  if (remaining === 0) return paths;

  const net = new P2DinicNetwork(2 * n);
  for (let v = 0; v < n; v++) {
    if (v !== src && v !== dst) {
      net.addEdge(2 * v, 2 * v + 1, 1);
    }
  }
  for (let u = 0; u < n; u++) {
    for (const v of adj[u]) {
      if (u === src && v === dst) continue; // Already extracted direct edge
      net.addEdge(2 * u + 1, 2 * v, 1);
    }
  }

  const flowCount = Math.round(net.maxFlow(2 * src + 1, 2 * dst, remaining));
  if (flowCount === 0) return paths;

  // Build next-vertex pointers from saturated inter-vertex edges `2*u+1 -> 2*v`.
  const nextOf = new Map<number, number[]>();
  for (let u = 0; u < n; u++) {
    for (const e of net.adj[2 * u + 1]) {
      if (e.origCap > 0 && e.origCap - e.cap > 0.5 && (e.to & 1) === 0) {
        const v = e.to >> 1;
        const arr = nextOf.get(u);
        if (arr !== undefined) arr.push(v);
        else nextOf.set(u, [v]);
      }
    }
  }

  const startNeighbors = nextOf.get(src) ?? [];
  for (let i = 0; i < startNeighbors.length && paths.length < limit; i++) {
    const path: number[] = [src];
    let cur = startNeighbors[i];
    const seen = new Set<number>([src]);
    while (cur !== dst && !seen.has(cur)) {
      seen.add(cur);
      path.push(cur);
      const nexts = nextOf.get(cur);
      if (!nexts || nexts.length === 0) break;
      cur = nexts[0];
    }
    if (cur === dst) {
      path.push(dst);
      paths.push(path);
    }
  }
  return paths;
}

/** Exact Stoer-Wagner global minimum cut on an undirected non-negative weighted graph. */
function p2StoerWagner(
  n: number,
  wMat: number[][]
): { readonly value: number; readonly sideA: number[]; readonly sideB: number[] } {
  const vertices: number[][] = Array.from({ length: n }, (_, i) => [i]);
  const w = wMat.map((row) => row.slice());
  const active = new Uint8Array(n).fill(1);
  let activeCount = n;
  let bestVal = Infinity;
  let bestSideA: number[] = [];

  while (activeCount > 1) {
    const added = new Uint8Array(n);
    const key = new Float64Array(n);
    let prev = -1;
    let last = -1;

    for (let step = 0; step < activeCount; step++) {
      let sel = -1;
      for (let v = 0; v < n; v++) {
        if (active[v] && !added[v] && (sel === -1 || key[v] > key[sel])) {
          sel = v;
        }
      }
      added[sel] = 1;
      prev = last;
      last = sel;
      for (let v = 0; v < n; v++) {
        if (active[v] && !added[v]) {
          key[v] += w[sel][v];
        }
      }
    }

    if (key[last] < bestVal) {
      bestVal = key[last];
      bestSideA = vertices[last].slice();
    }

    // Merge `last` into `prev`.
    for (const orig of vertices[last]) vertices[prev].push(orig);
    for (let v = 0; v < n; v++) {
      if (active[v] && v !== prev && v !== last) {
        w[prev][v] += w[last][v];
        w[v][prev] = w[prev][v];
      }
    }
    active[last] = 0;
    activeCount--;
  }

  bestSideA.sort((a, b) => a - b);
  const inA = new Set<number>(bestSideA);
  const sideB: number[] = [];
  for (let i = 0; i < n; i++) if (!inA.has(i)) sideB.push(i);
  return { value: bestVal, sideA: bestSideA, sideB };
}

/**
 * Find a minimum edge cut of `input` — either a minimum `s-t` edge cut separating `s`
 * and `t`, or a global minimum edge cut disconnecting `input` when `s, t` are omitted,
 * matching Wolfram `FindEdgeCut[g]` and `FindEdgeCut[g, s, t]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param sOrOptions - Optional source vertex (for `s-t` cut) or {@link FindEdgeCutOptions} (for global cut).
 * @param t - Target vertex when `s` is specified.
 * @param options - Optional {@link FindEdgeCutOptions}.
 * @returns A {@link FindEdgeCutResult} `{ edges, value, partition }`.
 */
export function findEdgeCut(
  input: GraphP2Input,
  sOrOptions?: GraphP2VertexRef | FindEdgeCutOptions,
  t?: GraphP2VertexRef,
  options: FindEdgeCutOptions = {}
): FindEdgeCutResult {
  const g = p2NormalizeGraph('findEdgeCut', input);
  const n = g.n;
  let src: number | null = null;
  let dst: number | null = null;
  let opts: FindEdgeCutOptions = options;

  if (typeof sOrOptions === 'number' || typeof sOrOptions === 'string') {
    src = p2ResolveVertex('findEdgeCut', g, sOrOptions, 's');
    if (t === undefined) {
      throw new TypeError('findEdgeCut: target vertex t is required when source s is given');
    }
    dst = p2ResolveVertex('findEdgeCut', g, t, 't');
    if (src === dst) {
      throw new RangeError('findEdgeCut: source s and target t must be distinct');
    }
  } else if (typeof sOrOptions === 'object' && sOrOptions !== null) {
    opts = sOrOptions;
  } else if (sOrOptions !== undefined) {
    throw new TypeError('findEdgeCut: second argument must be a vertex or options object');
  }

  const weighted = opts.weighted ?? false;
  const capOf = (e: { readonly weight: number; readonly capacity?: number }): number => {
    const raw = weighted ? (e.capacity ?? e.weight) : 1;
    if (raw < 0) throw new RangeError('findEdgeCut: edge capacities/weights must be non-negative');
    return raw;
  };

  if (n <= 1) {
    return { edges: [], value: 0, partition: [n === 1 ? [0] : [], []] };
  }

  const buildCutFromPartition = (inS: ReadonlySet<number>): FindEdgeCutResult => {
    const sideS: number[] = [];
    const sideT: number[] = [];
    for (let i = 0; i < n; i++) {
      if (inS.has(i)) sideS.push(i);
      else sideT.push(i);
    }
    const cutEdges: Array<[number, number]> = [];
    let val = 0;
    for (let i = 0; i < g.edges.length; i++) {
      const e = g.edges[i];
      if (e.from === e.to) continue;
      if (g.directed) {
        if (inS.has(e.from) && !inS.has(e.to)) {
          cutEdges.push([e.from, e.to]);
          val += capOf(e);
        }
      } else {
        const uIn = inS.has(e.from);
        const vIn = inS.has(e.to);
        if (uIn !== vIn) {
          cutEdges.push([e.from, e.to]);
          val += capOf(e);
        }
      }
    }
    return { edges: cutEdges, value: val, partition: [sideS, sideT] };
  };

  const stCut = (s: number, target: number): FindEdgeCutResult => {
    const net = new P2DinicNetwork(n);
    for (let i = 0; i < g.edges.length; i++) {
      const e = g.edges[i];
      if (e.from === e.to) continue;
      const c = capOf(e);
      if (c === 0) continue;
      if (g.directed) net.addEdge(e.from, e.to, c);
      else net.addUndirectedEdge(e.from, e.to, c);
    }
    net.maxFlow(s, target);
    const reach = net.reachableFrom(s);
    const inS = new Set<number>();
    for (let i = 0; i < n; i++) if (reach[i]) inS.add(i);
    return buildCutFromPartition(inS);
  };

  if (src !== null && dst !== null) {
    return stCut(src, dst);
  }

  // Global minimum edge cut.
  if (!g.directed) {
    const adj = p2SimpleAdjLists(g, true);
    const comps = p2WeakComponents(n, adj);
    if (comps.length > 1) {
      return buildCutFromPartition(new Set<number>(comps[0]));
    }
    const wMat: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < g.edges.length; i++) {
      const e = g.edges[i];
      if (e.from === e.to) continue;
      const c = capOf(e);
      wMat[e.from][e.to] += c;
      wMat[e.to][e.from] += c;
    }
    const sw = p2StoerWagner(n, wMat);
    return buildCutFromPartition(new Set<number>(sw.sideA));
  }

  // Directed global minimum cut: check min_{v != 0} min(stCut(0, v), stCut(v, 0)).
  let best: FindEdgeCutResult | null = null;
  for (let v = 1; v < n; v++) {
    const c1 = stCut(0, v);
    if (best === null || c1.value < best.value) best = c1;
    const c2 = stCut(v, 0);
    if (c2.value < best.value) best = c2;
    if (best.value === 0) break;
  }
  return best ?? { edges: [], value: 0, partition: [[], []] };
}

/**
 * Find a minimum vertex cut separating non-adjacent vertices `s` and `t`, or a global
 * minimum vertex cut disconnecting `input` when `s, t` are omitted, matching Wolfram
 * `FindVertexCut[g]` and `FindVertexCut[g, s, t]`.
 *
 * Returns `[]` if `input` is already disconnected or complete (`K_n` has no vertex cut).
 *
 * @param input - Graph object or square adjacency matrix.
 * @param s - Optional source vertex.
 * @param t - Optional target vertex (required if `s` is provided; must be non-adjacent to `s`).
 * @returns Sorted array of vertex indices forming a minimum vertex cut.
 * @throws RangeError if `s === t` or `s` and `t` are directly adjacent.
 */
export function findVertexCut(
  input: GraphP2Input,
  s?: GraphP2VertexRef,
  t?: GraphP2VertexRef
): number[] {
  const g = p2NormalizeGraph('findVertexCut', input);
  const n = g.n;
  const adj = p2SimpleAdjLists(g);
  const isAdj = adj.map((list) => new Set<number>(list));

  const minStVertexCut = (src: number, dst: number): number[] => {
    const net = new P2DinicNetwork(2 * n);
    const INF = n + 5;
    for (let v = 0; v < n; v++) {
      net.addEdge(2 * v, 2 * v + 1, v === src || v === dst ? INF : 1);
      for (const u of adj[v]) {
        net.addEdge(2 * v + 1, 2 * u, INF);
      }
    }
    net.maxFlow(2 * src + 1, 2 * dst);
    const reach = net.reachableFrom(2 * src + 1);
    const cut: number[] = [];
    for (let v = 0; v < n; v++) {
      if (v === src || v === dst) continue;
      if (reach[2 * v] && !reach[2 * v + 1]) cut.push(v);
    }
    return cut;
  };

  if (s !== undefined) {
    if (t === undefined) {
      throw new TypeError('findVertexCut: target vertex t is required when source s is given');
    }
    const src = p2ResolveVertex('findVertexCut', g, s, 's');
    const dst = p2ResolveVertex('findVertexCut', g, t, 't');
    if (src === dst) {
      throw new RangeError('findVertexCut: s and t must be distinct');
    }
    if (isAdj[src].has(dst)) {
      throw new RangeError(
        `findVertexCut: adjacent vertices (${src}, ${dst}) cannot be separated by a vertex cut`
      );
    }
    return minStVertexCut(src, dst);
  }

  if (n <= 1) return [];
  const undirAdj = p2SimpleAdjLists(g, true);
  if (p2WeakComponents(n, undirAdj).length > 1) return [];

  let best: number[] | null = null;
  for (let u = 0; u < n; u++) {
    const startV = g.directed ? 0 : u + 1;
    for (let v = startV; v < n; v++) {
      if (u === v || isAdj[u].has(v)) continue;
      const cut = minStVertexCut(u, v);
      if (best === null || cut.length < best.length) {
        best = cut;
        if (best.length === 0) return [];
      }
    }
  }
  return best ?? [];
}

/** Residual edge for SPFA successive shortest augmenting path min-cost flow. */
interface P2McfEdge {
  to: number;
  rev: number;
  cap: number;
  cost: number;
  origIdx: number;
  origCap: number;
}

/**
 * Compute a minimum-cost network flow using Successive Shortest Augmenting Paths
 * (SPFA / Bellman-Ford shortest augmenting paths), matching Wolfram
 * `FindMinimumCostFlow[g, s, t, flow?]` and `FindMinimumCostFlow[g, supplies]`.
 *
 * Supports two calling forms:
 * 1. `findMinimumCostFlow(g, s, t, targetFlow?, options?)`: routes up to `targetFlow`
 *    (default = maximum possible flow) from `s` to `t` at minimum total cost.
 * 2. `findMinimumCostFlow(g, supplies, options?)`: routes vertex supplies (`supplies[v] > 0`)
 *    to vertex demands (`supplies[v] < 0`, with `sum(supplies) === 0`) at minimum cost.
 *
 * Edge capacities default to `edge.capacity ?? edge.weight` (or `options.capacities[i]`);
 * edge unit costs default to `edge.attributes?.cost ?? edge.weight` (or `options.costs[i]`).
 *
 * @param input - Graph object or square adjacency matrix.
 * @param sOrSupplies - Source vertex (s-t form) or length-`n` vertex supply/demand vector.
 * @param tOrOptions - Target vertex (s-t form) or {@link FindMinimumCostFlowOptions} (supplies form).
 * @param targetFlowOrOptions - Optional target flow amount (`Infinity` = max flow) or options.
 * @param options - Optional {@link FindMinimumCostFlowOptions}.
 * @returns A {@link FindMinimumCostFlowResult} `{ flow, cost, edgeFlows }`.
 */
export function findMinimumCostFlow(
  input: GraphP2Input,
  sOrSupplies: GraphP2VertexRef | readonly number[],
  tOrOptions?: GraphP2VertexRef | FindMinimumCostFlowOptions,
  targetFlowOrOptions?: number | FindMinimumCostFlowOptions,
  options: FindMinimumCostFlowOptions = {}
): FindMinimumCostFlowResult {
  const g = p2NormalizeGraph('findMinimumCostFlow', input);
  const n = g.n;
  const m = g.edges.length;

  let supplies: number[] | null = null;
  let src = -1;
  let dst = -1;
  let targetFlow = Infinity;
  let opts: FindMinimumCostFlowOptions = options;

  if (Array.isArray(sOrSupplies)) {
    if (sOrSupplies.length !== n) {
      throw new RangeError(
        `findMinimumCostFlow: supplies length (${sOrSupplies.length}) must match vertex count (${n})`
      );
    }
    supplies = sOrSupplies.map((v, i) =>
      p2AssertFinite('findMinimumCostFlow', `supplies[${i}]`, v)
    );
    let sum = 0;
    for (let i = 0; i < n; i++) sum += supplies[i];
    if (Math.abs(sum) > 1e-9) {
      throw new RangeError(`findMinimumCostFlow: supplies must sum to 0 (got ${sum})`);
    }
    if (typeof tOrOptions === 'object' && tOrOptions !== null) {
      opts = tOrOptions;
    }
  } else {
    src = p2ResolveVertex('findMinimumCostFlow', g, sOrSupplies, 's');
    if (tOrOptions === undefined || typeof tOrOptions === 'object') {
      throw new TypeError(
        'findMinimumCostFlow: target vertex t is required when source s is given'
      );
    }
    dst = p2ResolveVertex('findMinimumCostFlow', g, tOrOptions, 't');
    if (typeof targetFlowOrOptions === 'number') {
      if (targetFlowOrOptions !== Infinity) {
        targetFlow = p2AssertFinite('findMinimumCostFlow', 'targetFlow', targetFlowOrOptions);
        if (targetFlow < 0) throw new RangeError('findMinimumCostFlow: targetFlow must be >= 0');
      }
    } else if (typeof targetFlowOrOptions === 'object' && targetFlowOrOptions !== null) {
      opts = targetFlowOrOptions;
    }
  }

  if (opts.costs !== undefined && opts.costs.length !== m) {
    throw new RangeError(
      `findMinimumCostFlow: costs length (${opts.costs.length}) must match edge count (${m})`
    );
  }
  if (opts.capacities !== undefined && opts.capacities.length !== m) {
    throw new RangeError(
      `findMinimumCostFlow: capacities length (${opts.capacities.length}) must match edge count (${m})`
    );
  }

  const edgeCaps = new Float64Array(m);
  const edgeCosts = new Float64Array(m);
  for (let i = 0; i < m; i++) {
    const e = g.edges[i];
    const cap = opts.capacities !== undefined ? opts.capacities[i] : (e.capacity ?? e.weight);
    const attrCost = e.attributes?.cost;
    const cost =
      opts.costs !== undefined ? opts.costs[i] : typeof attrCost === 'number' ? attrCost : e.weight;
    p2AssertFinite('findMinimumCostFlow', `capacity[${i}]`, cap);
    p2AssertFinite('findMinimumCostFlow', `cost[${i}]`, cost);
    if (cap < 0) throw new RangeError(`findMinimumCostFlow: capacity[${i}] must be >= 0`);
    edgeCaps[i] = cap;
    edgeCosts[i] = cost;
  }

  const totalNodes = supplies !== null ? n + 2 : n;
  const superS = supplies !== null ? n : src;
  const superT = supplies !== null ? n + 1 : dst;
  const graph: P2McfEdge[][] = Array.from({ length: totalNodes }, () => []);

  const addArc = (u: number, v: number, cap: number, cost: number, origIdx: number): void => {
    const fwd: P2McfEdge = { to: v, rev: graph[v].length, cap, cost, origIdx, origCap: cap };
    const bwd: P2McfEdge = {
      to: u,
      rev: graph[u].length,
      cap: 0,
      cost: -cost,
      origIdx: -1,
      origCap: 0,
    };
    graph[u].push(fwd);
    graph[v].push(bwd);
  };

  for (let i = 0; i < m; i++) {
    const e = g.edges[i];
    if (e.from === e.to || edgeCaps[i] === 0) continue;
    addArc(e.from, e.to, edgeCaps[i], edgeCosts[i], i);
    if (!g.directed) {
      addArc(e.to, e.from, edgeCaps[i], edgeCosts[i], i);
    }
  }

  let requiredSupply = targetFlow;
  if (supplies !== null) {
    let posSum = 0;
    for (let v = 0; v < n; v++) {
      if (supplies[v] > 0) {
        addArc(superS, v, supplies[v], 0, -1);
        posSum += supplies[v];
      } else if (supplies[v] < 0) {
        addArc(v, superT, -supplies[v], 0, -1);
      }
    }
    requiredSupply = posSum;
  }

  // Successive Shortest Augmenting Paths via SPFA (handles negative edge costs safely).
  const dist = new Float64Array(totalNodes);
  const inQueue = new Uint8Array(totalNodes);
  const prevNode = new Int32Array(totalNodes);
  const prevEdge = new Int32Array(totalNodes);
  const relaxCount = new Int32Array(totalNodes);

  let totalFlow = 0;
  let totalCost = 0;

  while (totalFlow < requiredSupply - 1e-12) {
    dist.fill(Infinity);
    inQueue.fill(0);
    prevNode.fill(-1);
    prevEdge.fill(-1);
    relaxCount.fill(0);

    dist[superS] = 0;
    const queue: number[] = [superS];
    inQueue[superS] = 1;
    let qh = 0;

    while (qh < queue.length) {
      const u = queue[qh++];
      inQueue[u] = 0;
      const edges = graph[u];
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        if (e.cap > 1e-12 && dist[u] + e.cost < dist[e.to] - 1e-12) {
          dist[e.to] = dist[u] + e.cost;
          prevNode[e.to] = u;
          prevEdge[e.to] = i;
          if (!inQueue[e.to]) {
            relaxCount[e.to]++;
            if (relaxCount[e.to] > totalNodes) {
              throw new RangeError(
                'findMinimumCostFlow: negative-cost cycle detected in residual network'
              );
            }
            inQueue[e.to] = 1;
            queue.push(e.to);
          }
        }
      }
    }

    if (prevNode[superT] === -1) break;

    let push = requiredSupply - totalFlow;
    for (let v = superT; v !== superS; v = prevNode[v]) {
      const e = graph[prevNode[v]][prevEdge[v]];
      if (e.cap < push) push = e.cap;
    }
    for (let v = superT; v !== superS; v = prevNode[v]) {
      const u = prevNode[v];
      const e = graph[u][prevEdge[v]];
      e.cap -= push;
      graph[v][e.rev].cap += push;
    }
    totalFlow += push;
    totalCost += push * dist[superT];
  }

  if (supplies !== null && totalFlow < requiredSupply - 1e-9) {
    throw new RangeError(
      `findMinimumCostFlow: supplies cannot be satisfied (routed ${totalFlow} of ${requiredSupply})`
    );
  }
  if (supplies === null && Number.isFinite(targetFlow) && totalFlow < targetFlow - 1e-9) {
    throw new RangeError(
      `findMinimumCostFlow: requested flow ${targetFlow} exceeds maximum flow ${totalFlow}`
    );
  }

  const flowByOrig = new Float64Array(m);
  for (let u = 0; u < n; u++) {
    for (const e of graph[u]) {
      if (e.origIdx >= 0 && e.origCap > e.cap) {
        flowByOrig[e.origIdx] += e.origCap - e.cap;
      }
    }
  }

  const edgeFlows: MinCostEdgeFlow[] = g.edges.map((e, i) => ({
    from: e.from,
    to: e.to,
    flow: flowByOrig[i],
    cost: edgeCosts[i],
    capacity: edgeCaps[i],
  }));

  return { flow: totalFlow, cost: totalCost, edgeFlows };
}

/**
 * Exact Edmonds' Blossom algorithm (`O(V^3)`) computing a maximum-cardinality matching
 * on an arbitrary (possibly non-bipartite!) undirected simple graph.
 */
function p2EdmondsBlossomMatching(n: number, adj: readonly (readonly number[])[]): Int32Array {
  const match = new Int32Array(n).fill(-1);
  const p = new Int32Array(n);
  const base = new Int32Array(n);
  const used = new Uint8Array(n);
  const blossom = new Uint8Array(n);
  const q = new Int32Array(n);

  const lca = (aStart: number, bStart: number): number => {
    const visited = new Uint8Array(n);
    let a = aStart;
    while (true) {
      a = base[a];
      visited[a] = 1;
      if (match[a] === -1) break;
      a = p[match[a]];
    }
    let b = bStart;
    while (true) {
      b = base[b];
      if (visited[b]) return b;
      b = p[match[b]];
    }
  };

  const markPath = (vStart: number, b: number, childrenStart: number): void => {
    let v = vStart;
    let children = childrenStart;
    while (base[v] !== b) {
      blossom[base[v]] = 1;
      blossom[base[match[v]]] = 1;
      p[v] = children;
      children = match[v];
      v = p[match[v]];
    }
  };

  const findPath = (root: number): number => {
    used.fill(0);
    p.fill(-1);
    for (let i = 0; i < n; i++) base[i] = i;
    used[root] = 1;
    let qh = 0;
    let qt = 0;
    q[qt++] = root;

    while (qh < qt) {
      const v = q[qh++];
      const nbrs = adj[v];
      for (let i = 0; i < nbrs.length; i++) {
        const to = nbrs[i];
        if (base[v] === base[to] || match[v] === to) continue;
        if (to === root || (match[to] !== -1 && p[match[to]] !== -1)) {
          const curBase = lca(v, to);
          blossom.fill(0);
          markPath(v, curBase, to);
          markPath(to, curBase, v);
          for (let x = 0; x < n; x++) {
            if (blossom[base[x]]) {
              base[x] = curBase;
              if (!used[x]) {
                used[x] = 1;
                q[qt++] = x;
              }
            }
          }
        } else if (p[to] === -1) {
          p[to] = v;
          if (match[to] === -1) return to;
          const mto = match[to];
          used[mto] = 1;
          q[qt++] = mto;
        }
      }
    }
    return -1;
  };

  for (let i = 0; i < n; i++) {
    if (match[i] === -1) {
      const v = findPath(i);
      if (v !== -1) {
        let cur = v;
        while (cur !== -1) {
          const pv = p[cur];
          const ppv = pv !== -1 ? match[pv] : -1;
          match[cur] = pv;
          if (pv !== -1) match[pv] = cur;
          cur = ppv;
        }
      }
    }
  }
  return match;
}

/**
 * Find a maximum-cardinality independent edge set (maximum matching) of `input`
 * using Edmonds' Blossom algorithm (exact on ALL undirected graphs, including odd
 * cycles and non-bipartite graphs), matching Wolfram `FindIndependentEdgeSet[g]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns Array of disjoint matched edges `[u, v]` (`u < v`).
 */
export function findIndependentEdgeSet(input: GraphP2Input): Array<[number, number]> {
  const g = p2NormalizeGraph('findIndependentEdgeSet', input);
  const n = g.n;
  if (n <= 1) return [];
  const adj = p2SimpleAdjLists(g, true);
  const match = p2EdmondsBlossomMatching(n, adj);
  const edges: Array<[number, number]> = [];
  for (let u = 0; u < n; u++) {
    const v = match[u];
    if (v > u) edges.push([u, v]);
  }
  return edges;
}

/**
 * Find a minimum-cardinality edge cover of `input` (smallest set of edges incident to
 * every vertex), matching Wolfram `FindEdgeCover[g]`.
 *
 * Computed optimally in polynomial time via Gallai's theorem: start with a maximum
 * matching from {@link findIndependentEdgeSet} (Edmonds' Blossom) and add one incident
 * edge for each remaining unmatched vertex.
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns Array of edges `[u, v]` forming a minimum edge cover (`[]` for `n = 0`).
 * @throws RangeError if `input` contains an isolated vertex (no edge cover exists).
 */
export function findEdgeCover(input: GraphP2Input): Array<[number, number]> {
  const g = p2NormalizeGraph('findEdgeCover', input);
  const n = g.n;
  if (n === 0) return [];
  const adj = p2SimpleAdjLists(g, true);
  const hasLoop = new Uint8Array(n);
  for (const e of g.edges) {
    if (e.from === e.to) hasLoop[e.from] = 1;
  }
  for (let v = 0; v < n; v++) {
    if (adj[v].length === 0 && !hasLoop[v]) {
      throw new RangeError(`findEdgeCover: vertex ${v} is isolated; no edge cover exists`);
    }
  }

  const matching = findIndependentEdgeSet(input);
  const covered = new Uint8Array(n);
  const cover: Array<[number, number]> = [];
  for (const [u, v] of matching) {
    covered[u] = 1;
    covered[v] = 1;
    cover.push([u, v]);
  }
  for (let v = 0; v < n; v++) {
    if (covered[v]) continue;
    if (adj[v].length > 0) {
      const u = adj[v][0];
      cover.push(v < u ? [v, u] : [u, v]);
    } else {
      cover.push([v, v]);
    }
    covered[v] = 1;
  }
  return cover;
}

/** Extract an Eulerian circuit from an adjacency multigraph via Hierholzer's algorithm. */
function p2HierholzerCircuit(
  n: number,
  edgeList: readonly { readonly u: number; readonly v: number }[],
  directed: boolean,
  startVertex: number
): number[] {
  const adj: { to: number; id: number }[][] = Array.from({ length: n }, () => []);
  for (let id = 0; id < edgeList.length; id++) {
    const e = edgeList[id];
    adj[e.u].push({ to: e.v, id });
    if (!directed && e.u !== e.v) {
      adj[e.v].push({ to: e.u, id });
    }
  }
  const used = new Uint8Array(edgeList.length);
  const ptr = new Int32Array(n);
  const stack: number[] = [startVertex];
  const circuit: number[] = [];

  while (stack.length > 0) {
    const u = stack[stack.length - 1];
    while (ptr[u] < adj[u].length && used[adj[u][ptr[u]].id]) {
      ptr[u]++;
    }
    if (ptr[u] < adj[u].length) {
      const edge = adj[u][ptr[u]++];
      used[edge.id] = 1;
      stack.push(edge.to);
    } else {
      circuit.push(stack.pop() as number);
    }
  }
  circuit.reverse();
  return circuit;
}

/** Shortest-path reconstruction for undirected non-negative weights via Dijkstra. */
function p2ShortestPathWithEdges(
  g: NormalizedGraphP2,
  src: number
): { readonly dist: number[]; readonly prevV: number[]; readonly prevW: number[] } {
  const n = g.n;
  const dist = new Array<number>(n).fill(Infinity);
  const prevV = new Array<number>(n).fill(-1);
  const prevW = new Array<number>(n).fill(0);
  const used = new Uint8Array(n);
  dist[src] = 0;

  const adj: { to: number; w: number }[][] = Array.from({ length: n }, () => []);
  for (const e of g.edges) {
    const w = e.weight;
    if (w < 0) throw new RangeError('findPostmanTour: edge weights must be non-negative');
    adj[e.from].push({ to: e.to, w });
    if (!g.directed && e.from !== e.to) adj[e.to].push({ to: e.from, w });
  }

  for (let step = 0; step < n; step++) {
    let u = -1;
    for (let i = 0; i < n; i++) {
      if (!used[i] && (u === -1 || dist[i] < dist[u])) u = i;
    }
    if (u === -1 || !Number.isFinite(dist[u])) break;
    used[u] = 1;
    for (const e of adj[u]) {
      if (dist[u] + e.w < dist[e.to]) {
        dist[e.to] = dist[u] + e.w;
        prevV[e.to] = u;
        prevW[e.to] = e.w;
      }
    }
  }
  return { dist, prevV, prevW };
}

/** Exact minimum-weight perfect matching on an even set of `k <= 20` vertices via bitmask DP. */
function p2MinWeightPerfectMatching(cost: readonly (readonly number[])[]): Array<[number, number]> {
  const k = cost.length;
  if (k === 0) return [];
  if (k > 20) {
    // Deterministic greedy fallback for >20 odd-degree vertices.
    const used = new Uint8Array(k);
    const pairs: Array<[number, number]> = [];
    const candidates: { i: number; j: number; c: number }[] = [];
    for (let i = 0; i < k; i++) {
      for (let j = i + 1; j < k; j++) candidates.push({ i, j, c: cost[i][j] });
    }
    candidates.sort((a, b) => a.c - b.c);
    for (const cand of candidates) {
      if (!used[cand.i] && !used[cand.j]) {
        used[cand.i] = 1;
        used[cand.j] = 1;
        pairs.push([cand.i, cand.j]);
      }
    }
    return pairs;
  }

  const full = (1 << k) - 1;
  const dp = new Float64Array(1 << k).fill(Infinity);
  const choice = new Int32Array(1 << k).fill(-1);
  dp[0] = 0;

  for (let mask = 0; mask <= full; mask++) {
    if (!Number.isFinite(dp[mask])) continue;
    // Pick lowest unset bit `i` to avoid redundant orderings.
    let i = 0;
    while (i < k && (mask & (1 << i)) !== 0) i++;
    if (i >= k) continue;
    const withI = mask | (1 << i);
    for (let j = i + 1; j < k; j++) {
      if ((withI & (1 << j)) !== 0) continue;
      const nextMask = withI | (1 << j);
      const cand = dp[mask] + cost[i][j];
      if (cand < dp[nextMask]) {
        dp[nextMask] = cand;
        choice[nextMask] = (i << 8) | j;
      }
    }
  }

  const pairs: Array<[number, number]> = [];
  let cur = full;
  while (cur > 0) {
    const packed = choice[cur];
    const i = packed >> 8;
    const j = packed & 0xff;
    pairs.push([i, j]);
    cur ^= (1 << i) | (1 << j);
  }
  return pairs;
}

/**
 * Solve the Chinese Postman Problem (minimum-weight closed walk traversing every edge
 * of `input` at least once), matching Wolfram `FindPostmanTour[g]`.
 *
 * - Undirected: computes shortest paths between all odd-degree vertices, finds a
 *   minimum-weight perfect matching (exact bitmask DP for `<= 20` odd vertices),
 *   duplicates the matched shortest paths, and extracts an Eulerian circuit via Hierholzer.
 * - Directed: balances vertex in/out-degrees via {@link findMinimumCostFlow} and
 *   extracts an Eulerian circuit via Hierholzer.
 *
 * @param input - Connected (or single non-trivial component) graph with non-negative weights.
 * @returns A {@link FindPostmanTourResult} `{ tour, edges, totalWeight }`.
 * @throws RangeError if edges lie in multiple disconnected components or weights are negative.
 */
export function findPostmanTour(input: GraphP2Input): FindPostmanTourResult {
  const g = p2NormalizeGraph('findPostmanTour', input);
  const n = g.n;
  if (g.edges.length === 0) {
    return { tour: [], edges: [], totalWeight: 0 };
  }
  for (const e of g.edges) {
    if (e.weight < 0) {
      throw new RangeError('findPostmanTour: edge weights must be non-negative');
    }
  }

  let baseWeight = 0;
  const activeVerts = new Set<number>();
  for (const e of g.edges) {
    baseWeight += e.weight;
    activeVerts.add(e.from);
    activeVerts.add(e.to);
  }
  const startV = [...activeVerts].sort((a, b) => a - b)[0];

  const multiEdges: { u: number; v: number }[] = g.edges.map((e) => ({ u: e.from, v: e.to }));
  let extraWeight = 0;

  if (!g.directed) {
    // Check that all active vertices lie in one connected component.
    const adj = p2SimpleAdjLists(g, true);
    const comps = p2WeakComponents(n, adj).filter((c) => c.some((v) => activeVerts.has(v)));
    if (comps.length > 1) {
      throw new RangeError('findPostmanTour: edges span multiple disconnected components');
    }

    const deg = new Int32Array(n);
    for (const e of g.edges) {
      if (e.from === e.to) deg[e.from] += 2;
      else {
        deg[e.from]++;
        deg[e.to]++;
      }
    }
    const odd: number[] = [];
    for (let v = 0; v < n; v++) if ((deg[v] & 1) === 1) odd.push(v);

    if (odd.length > 0) {
      const spByOdd = odd.map((u) => p2ShortestPathWithEdges(g, u));
      const costMat: number[][] = Array.from({ length: odd.length }, (_, i) =>
        Array.from({ length: odd.length }, (__, j) => spByOdd[i].dist[odd[j]])
      );
      const pairs = p2MinWeightPerfectMatching(costMat);
      for (const [i, j] of pairs) {
        const src = odd[i];
        const dst = odd[j];
        extraWeight += spByOdd[i].dist[dst];
        let cur = dst;
        while (cur !== src) {
          const prev = spByOdd[i].prevV[cur];
          multiEdges.push({ u: prev, v: cur });
          cur = prev;
        }
      }
    }
  } else {
    // Directed CPP: every active vertex must be mutually reachable; balance in/out-degree via min-cost flow.
    const dist = p2AllPairsDistances(g, true);
    for (const u of activeVerts) {
      for (const v of activeVerts) {
        if (!Number.isFinite(dist[u][v])) {
          throw new RangeError('findPostmanTour: directed graph edges must be strongly connected');
        }
      }
    }
    const balance = new Array<number>(n).fill(0);
    for (const e of g.edges) {
      balance[e.to]++; // excess in-degree -> needs extra outgoing flow (supply)
      balance[e.from]--; // excess out-degree -> needs extra incoming flow (demand)
    }
    if (balance.some((b) => b !== 0)) {
      const bigCap = g.edges.length + 10;
      const mcf = findMinimumCostFlow(input, balance, {
        capacities: g.edges.map(() => bigCap),
        costs: g.edges.map((e) => e.weight),
      });
      extraWeight += mcf.cost;
      for (const ef of mcf.edgeFlows) {
        const reps = Math.round(ef.flow);
        for (let r = 0; r < reps; r++) {
          multiEdges.push({ u: ef.from, v: ef.to });
        }
      }
    }
  }

  const tour = p2HierholzerCircuit(n, multiEdges, g.directed, startV);
  const edges: Array<[number, number]> = [];
  for (let i = 0; i + 1 < tour.length; i++) {
    edges.push([tour[i], tour[i + 1]]);
  }
  return { tour, edges, totalWeight: baseWeight + extraWeight };
}
