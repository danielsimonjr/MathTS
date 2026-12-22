/**
 * Graph components, exact vertex connectivity, exact chromatic number, vertex
 * covers, eccentricity, `ShortestPathFunction`, `RadialityCentrality`, and
 * `StatusCentrality` (Wolfram Language parity, #1661).
 *
 * @packageDocumentation
 */

import {
  p3AssertFiniteNumber,
  p3AssertNonNegInt,
  p3BuildAdjLists,
  p3IsEdgeDirected,
  p3NormalizeGraph,
  p3ResolveVertex,
  type P3Graph,
  type P3GraphInput,
  type P3VertexRef,
} from './p3-core.js';

/** Callable shortest-path lookup object returned by {@link ShortestPathFunction}. */
export interface ShortestPathLookup {
  /** Return a shortest path of 0-based vertex indices from `s` to `t` (empty if unreachable). */
  (s: P3VertexRef, t: P3VertexRef): number[];
  /** Return the shortest-path distance from `s` to `t` (`Infinity` if unreachable). */
  readonly distance: (s: P3VertexRef, t: P3VertexRef) => number;
  /** Precomputed `n x n` all-pairs shortest-path distance matrix. */
  readonly distances: readonly (readonly number[])[];
  /** Number of vertices in the indexed graph. */
  readonly vertexCount: number;
}

/** Options for {@link ShortestPathFunction}. */
export interface ShortestPathFunctionOptions {
  /** When `true`, treat all edges as weight `1`. Default `false`. */
  readonly unweighted?: boolean;
}

/** Mode for {@link RadialityCentrality}. */
export type RadialityMode = 'all' | 'out' | 'in';

/** Options for {@link RadialityCentrality}. */
export interface RadialityCentralityOptions {
  /** Traversal direction (`'all'`, `'out'`, or `'in'`). */
  readonly mode?: RadialityMode;
  /** When `true`, compute hop distances instead of weighted distances. Default `false`. */
  readonly unweighted?: boolean;
}

/** Options for {@link StatusCentrality}. */
export interface StatusCentralityOptions {
  /** Optional explicit attenuation factor `alpha` (must satisfy `0 <= alpha < 1 / rho(A)`). */
  readonly alpha?: number;
}

function bfsComponent(
  n: number,
  adj: readonly (readonly { readonly to: number }[])[],
  seeds: readonly number[],
  maxDepth: number
): number[] {
  const dist = new Int32Array(n).fill(-1);
  const queue: number[] = [];
  for (const s of seeds) {
    if (dist[s] === -1) {
      dist[s] = 0;
      queue.push(s);
    }
  }
  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    if (dist[u] >= maxDepth) continue;
    for (const edge of adj[u]) {
      const v = edge.to;
      if (dist[v] === -1) {
        dist[v] = dist[u] + 1;
        queue.push(v);
      }
    }
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    if (dist[i] !== -1) out.push(i);
  }
  return out;
}

function resolveSeedList(
  graph: P3Graph,
  v: P3VertexRef | readonly P3VertexRef[],
  label: string
): number[] {
  const refs: readonly P3VertexRef[] = Array.isArray(v) ? v : [v];
  return refs.map((ref) => p3ResolveVertex(graph, ref, label));
}

/**
 * Return the vertices in the connected component(s) containing `v`, optionally
 * restricted to hop distance `<= radius`.
 *
 * Mirrors Mathematica `VertexComponent[g, v]` and `VertexComponent[g, v, k]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param v - Starting vertex or list of starting vertices
 * @param radius - Optional maximum hop radius (`>= 0`, default `Infinity`)
 * @returns Sorted array of 0-based vertex indices
 */
export function VertexComponent(
  input: P3GraphInput,
  v: P3VertexRef | readonly P3VertexRef[],
  radius?: number
): number[] {
  const graph = p3NormalizeGraph(input, 'VertexComponent');
  const seeds = resolveSeedList(graph, v, 'VertexComponent');
  const maxDepth =
    radius === undefined ? Infinity : p3AssertNonNegInt(radius, 'VertexComponent radius');
  const { undirected } = p3BuildAdjLists(graph);
  return bfsComponent(graph.nodes.length, undirected, seeds, maxDepth);
}

/**
 * Return all vertices that have a directed path to `v` (within optional hop `radius`).
 *
 * Mirrors Mathematica `VertexInComponent[g, v]` and `VertexInComponent[g, v, k]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param v - Target vertex or list of target vertices
 * @param radius - Optional maximum hop radius (`>= 0`, default `Infinity`)
 * @returns Sorted array of 0-based vertex indices
 */
export function VertexInComponent(
  input: P3GraphInput,
  v: P3VertexRef | readonly P3VertexRef[],
  radius?: number
): number[] {
  const graph = p3NormalizeGraph(input, 'VertexInComponent');
  const seeds = resolveSeedList(graph, v, 'VertexInComponent');
  const maxDepth =
    radius === undefined ? Infinity : p3AssertNonNegInt(radius, 'VertexInComponent radius');
  const { inc } = p3BuildAdjLists(graph);
  const revAdj = inc.map((edges) => edges.map((e) => ({ to: e.from })));
  return bfsComponent(graph.nodes.length, revAdj, seeds, maxDepth);
}

/**
 * Return all vertices reachable from `v` via directed paths (within optional hop `radius`).
 *
 * Mirrors Mathematica `VertexOutComponent[g, v]` and `VertexOutComponent[g, v, k]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param v - Source vertex or list of source vertices
 * @param radius - Optional maximum hop radius (`>= 0`, default `Infinity`)
 * @returns Sorted array of 0-based vertex indices
 */
export function VertexOutComponent(
  input: P3GraphInput,
  v: P3VertexRef | readonly P3VertexRef[],
  radius?: number
): number[] {
  const graph = p3NormalizeGraph(input, 'VertexOutComponent');
  const seeds = resolveSeedList(graph, v, 'VertexOutComponent');
  const maxDepth =
    radius === undefined ? Infinity : p3AssertNonNegInt(radius, 'VertexOutComponent radius');
  const { out } = p3BuildAdjLists(graph);
  return bfsComponent(graph.nodes.length, out, seeds, maxDepth);
}

/**
 * Compute all weakly connected components of a graph.
 *
 * Mirrors Mathematica `WeaklyConnectedGraphComponents[g]`: ignores edge
 * directionality and returns vertex index lists sorted by descending component
 * size (tie-breaking by smallest vertex index).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns Array of weakly connected vertex index lists
 */
export function WeaklyConnectedGraphComponents(input: P3GraphInput): number[][] {
  const graph = p3NormalizeGraph(input, 'WeaklyConnectedGraphComponents');
  const n = graph.nodes.length;
  const { undirected } = p3BuildAdjLists(graph);
  const visited = new Uint8Array(n);
  const components: number[][] = [];

  for (let start = 0; start < n; start++) {
    if (visited[start] === 1) continue;
    const comp: number[] = [];
    const queue: number[] = [start];
    visited[start] = 1;
    let head = 0;
    while (head < queue.length) {
      const u = queue[head++];
      comp.push(u);
      for (const edge of undirected[u]) {
        if (visited[edge.to] === 0) {
          visited[edge.to] = 1;
          queue.push(edge.to);
        }
      }
    }
    comp.sort((a, b) => a - b);
    components.push(comp);
  }

  components.sort((a, b) => b.length - a.length || a[0] - b[0]);
  return components;
}

// =============================================================================
// Exact VertexConnectivity via Dinic's max-flow on vertex-split network
// =============================================================================

interface DinicEdge {
  readonly to: number;
  readonly rev: number;
  cap: number;
}

function dinicMaxFlow(numNodes: number, adj: DinicEdge[][], source: number, sink: number): number {
  const level = new Int32Array(numNodes);
  const iter = new Int32Array(numNodes);
  const queue = new Int32Array(numNodes);

  const bfs = (): boolean => {
    level.fill(-1);
    let head = 0;
    let tail = 0;
    level[source] = 0;
    queue[tail++] = source;
    while (head < tail) {
      const u = queue[head++];
      for (const e of adj[u]) {
        if (e.cap > 0 && level[e.to] === -1) {
          level[e.to] = level[u] + 1;
          queue[tail++] = e.to;
        }
      }
    }
    return level[sink] !== -1;
  };

  const dfs = (u: number, pushed: number): number => {
    if (u === sink) return pushed;
    for (; iter[u] < adj[u].length; iter[u]++) {
      const e = adj[u][iter[u]];
      if (e.cap > 0 && level[e.to] === level[u] + 1) {
        const tr = dfs(e.to, Math.min(pushed, e.cap));
        if (tr > 0) {
          e.cap -= tr;
          adj[e.to][e.rev].cap += tr;
          return tr;
        }
      }
    }
    return 0;
  };

  let flow = 0;
  while (bfs()) {
    iter.fill(0);
    for (;;) {
      const pushed = dfs(source, Infinity);
      if (pushed === 0) break;
      flow += pushed;
    }
  }
  return flow;
}

function localVertexConnectivity(
  n: number,
  simpleAdj: readonly Uint8Array[],
  s: number,
  t: number
): number {
  if (s === t) return 0;
  // Vertex-splitting network: vertex v -> (in = 2*v, out = 2*v + 1).
  const total = 2 * n;
  const net: DinicEdge[][] = Array.from({ length: total }, () => []);
  const addFlowEdge = (u: number, v: number, cap: number): void => {
    const a: DinicEdge = { to: v, rev: net[v].length, cap };
    const b: DinicEdge = { to: u, rev: net[u].length, cap: 0 };
    net[u].push(a);
    net[v].push(b);
  };

  for (let v = 0; v < n; v++) {
    if (v !== s && v !== t) {
      addFlowEdge(2 * v, 2 * v + 1, 1);
    }
  }

  for (let u = 0; u < n; u++) {
    for (let v = 0; v < n; v++) {
      if (u === v || simpleAdj[u][v] === 0) continue;
      // Direct edge s -> t contributes 1 internally vertex-disjoint path.
      const cap = u === s && v === t ? 1 : n + 1;
      addFlowEdge(2 * u + 1, 2 * v, cap);
    }
  }

  return dinicMaxFlow(total, net, 2 * s + 1, 2 * t);
}

/**
 * Compute the global vertex connectivity `kappa(G)` or local `s-t` vertex
 * connectivity `kappa(s, t)` (maximum number of internally vertex-disjoint
 * paths from `s` to `t`).
 *
 * Mirrors Mathematica `VertexConnectivity[g]` and `VertexConnectivity[g, s, t]`.
 * Uses exact vertex-splitting Dinic max-flow (Menger's theorem).
 *
 * @param input - Graph object or square adjacency matrix
 * @param s - Optional source vertex (must be paired with `t`)
 * @param t - Optional target vertex (must be paired with `s`)
 * @returns Exact integer vertex connectivity
 */
export function VertexConnectivity(input: P3GraphInput): number;
export function VertexConnectivity(input: P3GraphInput, s: P3VertexRef, t: P3VertexRef): number;
export function VertexConnectivity(input: P3GraphInput, s?: P3VertexRef, t?: P3VertexRef): number {
  const graph = p3NormalizeGraph(input, 'VertexConnectivity');
  const n = graph.nodes.length;

  // Build simple directed adjacency matrix (undirected edges set both (u,v) and (v,u)).
  const simpleAdj: Uint8Array[] = Array.from({ length: n }, () => new Uint8Array(n));
  let isAllUndirected = true;
  for (const edge of graph.edges) {
    if (edge.from === edge.to) continue;
    const isDir = p3IsEdgeDirected(graph, edge);
    simpleAdj[edge.from][edge.to] = 1;
    if (!isDir) {
      simpleAdj[edge.to][edge.from] = 1;
    } else {
      isAllUndirected = false;
    }
  }

  if (s !== undefined || t !== undefined) {
    if (s === undefined || t === undefined) {
      throw new TypeError('VertexConnectivity: provide either (graph) or (graph, s, t)');
    }
    const isIdx = p3ResolveVertex(graph, s, 'VertexConnectivity');
    const itIdx = p3ResolveVertex(graph, t, 'VertexConnectivity');
    return localVertexConnectivity(n, simpleAdj, isIdx, itIdx);
  }

  if (n <= 1) return 0;

  // Check if complete (every ordered pair u != v has an edge).
  let complete = true;
  for (let u = 0; u < n && complete; u++) {
    for (let v = 0; v < n; v++) {
      if (u !== v && simpleAdj[u][v] === 0) {
        complete = false;
        break;
      }
    }
  }
  if (complete) return n - 1;

  // Compute minimum degree vertex v0 (for Esfahanian-Hakimi reduction).
  let v0 = 0;
  let minDeg = Infinity;
  for (let u = 0; u < n; u++) {
    let outD = 0;
    let inD = 0;
    for (let v = 0; v < n; v++) {
      outD += simpleAdj[u][v];
      inD += simpleAdj[v][u];
    }
    const d = Math.min(outD, inD);
    if (d < minDeg) {
      minDeg = d;
      v0 = u;
    }
  }
  if (minDeg === 0) return 0;

  let kappa = minDeg;
  if (isAllUndirected) {
    // Esfahanian-Hakimi: minimum separating set either separates v0 from a
    // non-neighbor, or separates two non-adjacent neighbors of v0.
    const neighbors: number[] = [];
    for (let u = 0; u < n; u++) {
      if (u === v0) continue;
      if (simpleAdj[v0][u] === 1) {
        neighbors.push(u);
      } else {
        const f = localVertexConnectivity(n, simpleAdj, v0, u);
        if (f < kappa) kappa = f;
        if (kappa === 0) return 0;
      }
    }
    for (let i = 0; i < neighbors.length; i++) {
      for (let j = i + 1; j < neighbors.length; j++) {
        const a = neighbors[i];
        const b = neighbors[j];
        if (simpleAdj[a][b] === 0) {
          const f = localVertexConnectivity(n, simpleAdj, a, b);
          if (f < kappa) kappa = f;
          if (kappa === 0) return 0;
        }
      }
    }
    return kappa;
  }

  // Directed graph: test all non-adjacent pairs involving v0 plus non-adjacent pairs among neighbors.
  const outNeigh: number[] = [];
  const inNeigh: number[] = [];
  for (let u = 0; u < n; u++) {
    if (u === v0) continue;
    if (simpleAdj[v0][u] === 1) {
      outNeigh.push(u);
    } else {
      const f = localVertexConnectivity(n, simpleAdj, v0, u);
      if (f < kappa) kappa = f;
      if (kappa === 0) return 0;
    }
    if (simpleAdj[u][v0] === 1) {
      inNeigh.push(u);
    } else {
      const f = localVertexConnectivity(n, simpleAdj, u, v0);
      if (f < kappa) kappa = f;
      if (kappa === 0) return 0;
    }
  }
  for (const a of inNeigh) {
    for (const b of outNeigh) {
      if (a !== b && simpleAdj[a][b] === 0) {
        const f = localVertexConnectivity(n, simpleAdj, a, b);
        if (f < kappa) kappa = f;
        if (kappa === 0) return 0;
      }
    }
  }
  return kappa;
}

// =============================================================================
// Exact VertexChromaticNumber via DSATUR branch-and-bound + clique lower bound
// =============================================================================

/**
 * Compute the exact vertex chromatic number `chi(G)` of a graph.
 *
 * Mirrors Mathematica `VertexChromaticNumber[g]`. Uses a fast bipartite check,
 * greedy maximal-clique lower bound, greedy DSATUR upper bound, and exact
 * DSATUR branch-and-bound with symmetry breaking.
 *
 * Returns `0` for an empty graph, `1` for an edgeless non-empty graph, and
 * `Infinity` if the graph contains a self-loop (no proper coloring exists).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns Exact chromatic number `chi(G)`
 */
export function VertexChromaticNumber(input: P3GraphInput): number {
  const graph = p3NormalizeGraph(input, 'VertexChromaticNumber');
  const n = graph.nodes.length;
  if (n === 0) return 0;

  const adjMat: Uint8Array[] = Array.from({ length: n }, () => new Uint8Array(n));
  const adj: number[][] = Array.from({ length: n }, () => []);
  let edgeCount = 0;
  for (const edge of graph.edges) {
    if (edge.from === edge.to) {
      return Infinity;
    }
    if (adjMat[edge.from][edge.to] === 0) {
      adjMat[edge.from][edge.to] = 1;
      adjMat[edge.to][edge.from] = 1;
      adj[edge.from].push(edge.to);
      adj[edge.to].push(edge.from);
      edgeCount++;
    }
  }
  if (edgeCount === 0) return 1;

  // Fast 2-colorability (bipartite) check via BFS.
  const bip = new Int8Array(n).fill(-1);
  let isBipartite = true;
  for (let start = 0; start < n && isBipartite; start++) {
    if (bip[start] !== -1) continue;
    bip[start] = 0;
    const queue = [start];
    let head = 0;
    while (head < queue.length && isBipartite) {
      const u = queue[head++];
      for (const v of adj[u]) {
        if (bip[v] === -1) {
          bip[v] = 1 - bip[u];
          queue.push(v);
        } else if (bip[v] === bip[u]) {
          isBipartite = false;
          break;
        }
      }
    }
  }
  if (isBipartite) return 2;

  // Find a strong initial clique (lower bound) using greedy expansion from every vertex.
  let bestClique: number[] = [];
  const degOrder = Array.from({ length: n }, (_, i) => i).sort(
    (a, b) => adj[b].length - adj[a].length || a - b
  );
  for (const start of degOrder) {
    const clique = [start];
    for (const cand of degOrder) {
      if (cand === start) continue;
      let ok = true;
      for (const member of clique) {
        if (adjMat[cand][member] === 0) {
          ok = false;
          break;
        }
      }
      if (ok) clique.push(cand);
    }
    if (clique.length > bestClique.length) {
      bestClique = clique;
    }
  }
  const lowerBound = Math.max(3, bestClique.length);

  // Compute greedy DSATUR upper bound.
  const greedyColors = new Int32Array(n).fill(-1);
  const satSets: Set<number>[] = Array.from({ length: n }, () => new Set<number>());
  let upperBound = 0;
  for (let step = 0; step < n; step++) {
    let pick = -1;
    let bestSat = -1;
    let bestDeg = -1;
    for (let u = 0; u < n; u++) {
      if (greedyColors[u] !== -1) continue;
      const sat = satSets[u].size;
      const d = adj[u].length;
      if (sat > bestSat || (sat === bestSat && d > bestDeg)) {
        bestSat = sat;
        bestDeg = d;
        pick = u;
      }
    }
    let c = 0;
    while (satSets[pick].has(c)) c++;
    greedyColors[pick] = c;
    if (c + 1 > upperBound) upperBound = c + 1;
    for (const v of adj[pick]) {
      if (greedyColors[v] === -1) satSets[v].add(c);
    }
  }
  if (lowerBound === upperBound) return upperBound;

  // Exact DSATUR branch-and-bound pre-coloring the maximal clique with 0..k-1.
  const colors = new Int32Array(n).fill(-1);
  const colorCount: Int32Array[] = Array.from({ length: n }, () => new Int32Array(n + 1));
  const satDeg = new Int32Array(n);
  let best = upperBound;

  const assignColor = (u: number, c: number): void => {
    colors[u] = c;
    for (const v of adj[u]) {
      if (colorCount[v][c] === 0) satDeg[v]++;
      colorCount[v][c]++;
    }
  };

  const unassignColor = (u: number, c: number): void => {
    colors[u] = -1;
    for (const v of adj[u]) {
      colorCount[v][c]--;
      if (colorCount[v][c] === 0) satDeg[v]--;
    }
  };

  for (let i = 0; i < bestClique.length; i++) {
    assignColor(bestClique[i], i);
  }

  const branch = (coloredCount: number, usedColors: number): void => {
    if (usedColors >= best) return;
    if (coloredCount === n) {
      best = usedColors;
      return;
    }
    // Choose uncolored vertex with maximum saturation degree, tie-break by degree.
    let pick = -1;
    let maxSat = -1;
    let maxDeg = -1;
    for (let u = 0; u < n; u++) {
      if (colors[u] !== -1) continue;
      const s = satDeg[u];
      const d = adj[u].length;
      if (s > maxSat || (s === maxSat && d > maxDeg)) {
        maxSat = s;
        maxDeg = d;
        pick = u;
      }
    }

    // Try existing colors 0..usedColors - 1.
    for (let c = 0; c < usedColors; c++) {
      if (colorCount[pick][c] === 0) {
        assignColor(pick, c);
        branch(coloredCount + 1, usedColors);
        unassignColor(pick, c);
        if (best === lowerBound) return;
      }
    }

    // Try opening one new color class (symmetry breaking).
    if (usedColors + 1 < best) {
      assignColor(pick, usedColors);
      branch(coloredCount + 1, usedColors + 1);
      unassignColor(pick, usedColors);
    }
  };

  branch(bestClique.length, bestClique.length);
  return best;
}

/**
 * Test whether a subset of vertices is a vertex cover of `graph`.
 *
 * Mirrors Mathematica `VertexCoverQ[g, s]`: returns `true` iff every edge
 * `(u, v)` in `graph` has at least one endpoint in `subset` and every element
 * of `subset` belongs to `graph`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param subset - Candidate array of vertex indices or labels
 * @returns `true` if `subset` covers every edge of `graph`
 */
export function VertexCoverQ(input: P3GraphInput, subset: readonly P3VertexRef[]): boolean {
  const graph = p3NormalizeGraph(input, 'VertexCoverQ');
  if (!Array.isArray(subset)) {
    throw new TypeError('VertexCoverQ: subset must be an array of vertex references');
  }
  const n = graph.nodes.length;
  const inCover = new Uint8Array(n);
  for (const ref of subset) {
    if (typeof ref === 'number') {
      if (!Number.isInteger(ref) || ref < 0 || ref >= n) return false;
      inCover[ref] = 1;
    } else if (typeof ref === 'string') {
      const idx = graph.nodes.findIndex((nd) => nd.name === ref);
      if (idx === -1) return false;
      inCover[idx] = 1;
    } else {
      throw new TypeError('VertexCoverQ: subset elements must be vertex indices or strings');
    }
  }

  for (const edge of graph.edges) {
    if (inCover[edge.from] === 0 && inCover[edge.to] === 0) {
      return false;
    }
  }
  return true;
}

// =============================================================================
// All-pairs shortest paths (for VertexEccentricity, ShortestPathFunction, Radiality)
// =============================================================================

function computeAllPairsShortestPaths(
  graph: P3Graph,
  options?: { readonly unweighted?: boolean; readonly undirected?: boolean }
): { readonly dist: number[][]; readonly next: number[][] } {
  const n = graph.nodes.length;
  const unweighted = options?.unweighted ?? false;
  const forceUndirected = options?.undirected ?? false;

  const dist: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(Infinity));
  const next: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(-1));

  for (let i = 0; i < n; i++) {
    dist[i][i] = 0;
    next[i][i] = i;
  }

  let hasNegative = false;
  for (const edge of graph.edges) {
    const w = unweighted ? 1 : edge.weight;
    if (w < 0) hasNegative = true;
    if (edge.from === edge.to) continue;
    const isDir = !forceUndirected && p3IsEdgeDirected(graph, edge);
    if (w < dist[edge.from][edge.to]) {
      dist[edge.from][edge.to] = w;
      next[edge.from][edge.to] = edge.to;
    }
    if (!isDir && w < dist[edge.to][edge.from]) {
      dist[edge.to][edge.from] = w;
      next[edge.to][edge.from] = edge.from;
    }
  }

  // Floyd-Warshall with deterministic next-hop reconstruction.
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      const dik = dist[i][k];
      if (!Number.isFinite(dik)) continue;
      for (let j = 0; j < n; j++) {
        const dkj = dist[k][j];
        if (!Number.isFinite(dkj)) continue;
        const cand = dik + dkj;
        if (cand < dist[i][j]) {
          dist[i][j] = cand;
          next[i][j] = next[i][k];
        }
      }
    }
  }

  if (hasNegative) {
    for (let i = 0; i < n; i++) {
      if (dist[i][i] < 0) {
        throw new RangeError('Graph contains a negative-weight cycle');
      }
    }
  }

  return { dist, next };
}

/**
 * Compute the eccentricity of each vertex (or of a single vertex `v`).
 *
 * Mirrors Mathematica `VertexEccentricity[g]` and `VertexEccentricity[g, v]`:
 * the maximum shortest-path distance from `v` to any other vertex in `g`
 * (`0` for a 1-vertex graph, `Infinity` if some vertex is unreachable from `v`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param v - Optional vertex index or label
 * @returns Eccentricity array (length `n`) or scalar eccentricity of `v`
 */
export function VertexEccentricity(input: P3GraphInput): number[];
export function VertexEccentricity(input: P3GraphInput, v: P3VertexRef): number;
export function VertexEccentricity(input: P3GraphInput, v?: P3VertexRef): number[] | number {
  const graph = p3NormalizeGraph(input, 'VertexEccentricity');
  const n = graph.nodes.length;
  const { dist } = computeAllPairsShortestPaths(graph);
  const ecc = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let maxD = 0;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      if (dist[i][j] > maxD) maxD = dist[i][j];
    }
    ecc[i] = maxD;
  }
  if (v !== undefined) {
    return ecc[p3ResolveVertex(graph, v, 'VertexEccentricity')];
  }
  return ecc;
}

/**
 * Precompute an all-pairs shortest-path lookup function for `graph`.
 *
 * Mirrors Mathematica `ShortestPathFunction[g]`: returns a callable function
 * `fn(s, t)` yielding the shortest path of vertex indices from `s` to `t`
 * (or `[]` if unreachable), plus `.distance(s, t)` and `.distances`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Optional `{ unweighted?: boolean }`
 * @returns Callable {@link ShortestPathLookup}
 */
export function ShortestPathFunction(
  input: P3GraphInput,
  options?: ShortestPathFunctionOptions
): ShortestPathLookup {
  const graph = p3NormalizeGraph(input, 'ShortestPathFunction');
  const n = graph.nodes.length;
  const { dist, next } = computeAllPairsShortestPaths(graph, {
    unweighted: options?.unweighted ?? false,
  });

  const lookup = (s: P3VertexRef, t: P3VertexRef): number[] => {
    const u = p3ResolveVertex(graph, s, 'ShortestPathFunction');
    const v = p3ResolveVertex(graph, t, 'ShortestPathFunction');
    if (next[u][v] === -1) return [];
    const path: number[] = [u];
    let curr = u;
    let guard = 0;
    while (curr !== v && guard <= n) {
      curr = next[curr][v];
      if (curr === -1) return [];
      path.push(curr);
      guard++;
    }
    return path;
  };

  const distance = (s: P3VertexRef, t: P3VertexRef): number => {
    const u = p3ResolveVertex(graph, s, 'ShortestPathFunction');
    const v = p3ResolveVertex(graph, t, 'ShortestPathFunction');
    return dist[u][v];
  };

  return Object.assign(lookup, {
    distance,
    distances: dist,
    vertexCount: n,
  });
}

/**
 * Compute radiality centrality for every vertex in `graph` (Valente & Foreman 1998,
 * Wolfram `RadialityCentrality`).
 *
 * For vertex `v` with reachable component `C` of diameter `D > 0` in a graph on
 * `n > 1` vertices:
 * `R(v) = (1 / (D * (n - 1))) * sum_{u in C \ {v}} (D + 1 - d(v, u))`.
 * Isolated vertices (or `D === 0`) receive `0`. Values lie in `[0, 1]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param modeOrOptions - Optional `'all' | 'out' | 'in'` or {@link RadialityCentralityOptions}
 * @returns Array of radiality centralities (length `n`)
 */
export function RadialityCentrality(
  input: P3GraphInput,
  modeOrOptions?: RadialityMode | RadialityCentralityOptions
): number[] {
  const graph = p3NormalizeGraph(input, 'RadialityCentrality');
  const n = graph.nodes.length;
  if (n === 0) return [];
  if (n === 1) return [0];

  const defaultMode: RadialityMode = graph.directed ? 'out' : 'all';
  const mode: RadialityMode =
    typeof modeOrOptions === 'string'
      ? modeOrOptions
      : modeOrOptions !== undefined && typeof modeOrOptions === 'object'
        ? (modeOrOptions.mode ?? defaultMode)
        : defaultMode;
  if (mode !== 'all' && mode !== 'out' && mode !== 'in') {
    throw new TypeError(`RadialityCentrality: mode must be 'all', 'out', or 'in'`);
  }
  const unweighted =
    typeof modeOrOptions === 'object' && modeOrOptions !== null
      ? (modeOrOptions.unweighted ?? false)
      : false;

  const { dist } = computeAllPairsShortestPaths(graph, {
    unweighted,
    undirected: mode === 'all',
  });

  const result = new Array<number>(n).fill(0);
  for (let v = 0; v < n; v++) {
    // Reachable component vertices (excluding unreachable nodes).
    const comp: number[] = [];
    for (let u = 0; u < n; u++) {
      const d = mode === 'in' ? dist[u][v] : dist[v][u];
      if (Number.isFinite(d)) comp.push(u);
    }
    if (comp.length <= 1) {
      result[v] = 0;
      continue;
    }

    // Diameter of the reachable component (maximum finite pairwise distance inside comp).
    let diameter = 0;
    for (const a of comp) {
      for (const b of comp) {
        if (a === b) continue;
        const dab = dist[a][b];
        if (Number.isFinite(dab) && dab > diameter) {
          diameter = dab;
        }
      }
    }
    if (diameter <= 0) {
      result[v] = 0;
      continue;
    }

    let sum = 0;
    for (const u of comp) {
      if (u === v) continue;
      const d = mode === 'in' ? dist[u][v] : dist[v][u];
      sum += diameter + 1 - d;
    }
    result[v] = sum / (diameter * (n - 1));
  }

  return result;
}

/**
 * Solve dense linear system `A x = b` via Gaussian elimination with partial pivoting.
 */
function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length;
  const aug: number[][] = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let pivotAbs = Math.abs(aug[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(aug[r][col]);
      if (val > pivotAbs) {
        pivotAbs = val;
        pivotRow = r;
      }
    }
    if (pivotAbs < 1e-15) {
      throw new RangeError('StatusCentrality: linear system (I - alpha * A^T) is singular');
    }
    if (pivotRow !== col) {
      const tmp = aug[col];
      aug[col] = aug[pivotRow];
      aug[pivotRow] = tmp;
    }
    const pivot = aug[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = aug[r][col] / pivot;
      if (factor === 0) continue;
      for (let c = col; c <= n; c++) {
        aug[r][c] -= factor * aug[col][c];
      }
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = aug[r][n];
    for (let c = r + 1; c < n; c++) {
      sum -= aug[r][c] * x[c];
    }
    x[r] = sum / aug[r][r];
  }
  return x;
}

/**
 * Compute Katz-type status centrality for every vertex in `graph`.
 *
 * Mirrors Mathematica `StatusCentrality[g]` (Katz 1953): solves
 * `(I - alpha * A^T) x = alpha * beta`, where `A` is the adjacency matrix
 * (edge multiplicities), `beta = A^T * 1` is the vector of vertex in-degrees,
 * and `alpha = 1 / (max(maxInDegree, maxOutDegree) + 1)` by default (guaranteed
 * strictly below `1 / rho(A)` so the system is non-singular even on regular graphs).
 * Isolated vertices receive `0`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Optional `{ alpha?: number }`
 * @returns Array of status centralities (length `n`)
 */
export function StatusCentrality(input: P3GraphInput, options?: StatusCentralityOptions): number[] {
  const graph = p3NormalizeGraph(input, 'StatusCentrality');
  const n = graph.nodes.length;
  if (n === 0) return [];

  // Build unweighted multiplicity adjacency matrix A and in/out degree vectors.
  const adj = graph.toAdjacency({ weighted: false, multiEdge: 'sum' });
  const inDeg = new Array<number>(n).fill(0);
  const outDeg = new Array<number>(n).fill(0);
  let maxDeg = 0;

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const a = adj[i][j];
      if (a !== 0) {
        outDeg[i] += a;
        inDeg[j] += a;
      }
    }
  }
  for (let i = 0; i < n; i++) {
    if (inDeg[i] > maxDeg) maxDeg = inDeg[i];
    if (outDeg[i] > maxDeg) maxDeg = outDeg[i];
  }

  if (maxDeg === 0) {
    return new Array<number>(n).fill(0);
  }

  const alpha =
    options?.alpha !== undefined
      ? p3AssertFiniteNumber(options.alpha, 'StatusCentrality alpha')
      : 1 / (maxDeg + 1);
  if (alpha < 0) {
    throw new RangeError(`StatusCentrality: alpha must be >= 0, got ${alpha}`);
  }
  if (alpha === 0) {
    return new Array<number>(n).fill(0);
  }

  // Build M = I - alpha * A^T and rhs = alpha * inDeg.
  const M: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0) - alpha * adj[j][i])
  );
  const rhs = inDeg.map((d) => alpha * d);
  const x = solveLinearSystem(M, rhs);

  // Enforce exact 0 for isolated vertices.
  for (let i = 0; i < n; i++) {
    if (inDeg[i] === 0 && outDeg[i] === 0) {
      x[i] = 0;
    }
  }
  return x;
}
