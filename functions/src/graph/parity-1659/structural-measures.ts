/**
 * Structural graph predicates, incidence matrices, connectivity, clustering,
 * assortativity, diameter, isomorphism mapping, shortest-path trees,
 * condensation, transitive closure/reduction, and centrality measures (#1659).
 *
 * @packageDocumentation
 */

import { assertAllocSize } from '../../shared/limits.js';
import {
  csgraphBellmanFord,
  csgraphConnectedComponents,
  csgraphShortestPath,
  dijkstra,
} from './csgraph.js';
import { Digraph, Graph } from './graph-object.js';
import { asGraphObject } from './graph-ops.js';
import {
  assertGraphFiniteNumber,
  extractSquareAdjacency,
  hasFiniteEdge,
  isGraphLike,
  resolveDirected,
  resolveNodeIndex,
  type GraphEdge,
  type GraphInput,
  type GraphNode,
  type GraphNodeRef,
} from './types.js';

// =============================================================================
// Predicates: isBipartiteGraph, isDAG, hasCycles, isCompleteGraph
// =============================================================================

/**
 * Test whether a graph is bipartite (2-colorable) (Mathematica `BipartiteGraphQ`).
 *
 * Tested on the underlying undirected graph. Empty and edgeless graphs are
 * bipartite; any graph containing a self-loop or odd cycle is not.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` if the graph is bipartite
 */
export function isBipartiteGraph(input: GraphInput): boolean {
  const { adj } = extractSquareAdjacency('isBipartiteGraph', input);
  const n = adj.length;
  const neighbors: number[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) {
    if (hasFiniteEdge(adj[i][i])) return false; // self-loop is an odd cycle of length 1
    for (let j = i + 1; j < n; j++) {
      if (hasFiniteEdge(adj[i][j]) || hasFiniteEdge(adj[j][i])) {
        neighbors[i].push(j);
        neighbors[j].push(i);
      }
    }
  }

  const color = new Int8Array(n); // 0 = unvisited, 1 / -1 = two partitions
  const queue: number[] = [];
  for (let start = 0; start < n; start++) {
    if (color[start] !== 0) continue;
    color[start] = 1;
    queue.length = 0;
    queue.push(start);
    for (let head = 0; head < queue.length; head++) {
      const u = queue[head];
      const nextColor = -color[u];
      for (const v of neighbors[u]) {
        if (color[v] === 0) {
          color[v] = nextColor;
          queue.push(v);
        } else if (color[v] !== nextColor) {
          return false;
        }
      }
    }
  }
  return true;
}

/** Internal Kahn's algorithm check for directed acyclicity. */
function isDirectedAcyclic(adj: readonly (readonly number[])[]): boolean {
  const n = adj.length;
  const inDeg = new Int32Array(n);
  const out: number[][] = Array.from({ length: n }, () => []);
  for (let u = 0; u < n; u++) {
    if (hasFiniteEdge(adj[u][u])) return false; // self-loop is a cycle
    for (let v = 0; v < n; v++) {
      if (u !== v && hasFiniteEdge(adj[u][v])) {
        out[u].push(v);
        inDeg[v]++;
      }
    }
  }
  const queue: number[] = [];
  for (let i = 0; i < n; i++) {
    if (inDeg[i] === 0) queue.push(i);
  }
  let visited = 0;
  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    visited++;
    for (const v of out[u]) {
      inDeg[v]--;
      if (inDeg[v] === 0) queue.push(v);
    }
  }
  return visited === n;
}

/**
 * Test whether a directed graph (or directed adjacency matrix) is a directed
 * acyclic graph (DAG) (MATLAB `isdag`).
 *
 * Throws `TypeError` when given an undirected {@link Graph} object.
 *
 * @param input - {@link Digraph} or square adjacency matrix (directed reading)
 * @returns `true` if acyclic, `false` if any directed cycle (including a self-loop) exists
 */
export function isDAG(input: GraphInput): boolean {
  const extracted = extractSquareAdjacency('isDAG', input);
  if (extracted.graphDirected === false) {
    throw new TypeError('isDAG: expected a directed graph (Digraph) or adjacency matrix');
  }
  return isDirectedAcyclic(extracted.adj);
}

/** Options for {@link hasCycles}. */
export interface HasCyclesOptions {
  /** Override directedness (defaults to graph's `directed` flag, or `!isSymmetric(adj)` for matrices). */
  readonly directed?: boolean;
}

/**
 * Test whether a graph contains at least one cycle (MATLAB `hascycles`).
 *
 * For directed graphs detects any directed cycle (including self-loops).
 * For undirected graphs detects self-loops, parallel edges (in multigraphs),
 * and simple cycles of length `>= 3`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Optional `{ directed }`
 * @returns `true` iff at least one cycle exists
 */
export function hasCycles(input: GraphInput, options: HasCyclesOptions = {}): boolean {
  const extracted = extractSquareAdjacency('hasCycles', input);
  const directed = resolveDirected(extracted, options.directed, 'auto');

  if (directed) {
    return !isDirectedAcyclic(extracted.adj);
  }

  // Undirected: check self-loops and parallel edges directly on Graph objects
  if (extracted.graph !== null) {
    const g = extracted.graph;
    const seen = new Set<string>();
    const n = g.nodes.length;
    const parent = Array.from({ length: n }, (_, i) => i);
    const find = (x: number): number => {
      let r = x;
      while (parent[r] !== r) r = parent[r];
      let c = x;
      while (parent[c] !== r) {
        const next = parent[c];
        parent[c] = r;
        c = next;
      }
      return r;
    };
    for (const e of g.edges) {
      if (e.from === e.to) return true;
      const a = Math.min(e.from, e.to);
      const b = Math.max(e.from, e.to);
      const key = `${a}:${b}`;
      if (seen.has(key)) return true; // parallel edge forms a 2-cycle
      seen.add(key);
      const ra = find(a);
      const rb = find(b);
      if (ra === rb) return true;
      parent[ra] = rb;
    }
    return false;
  }

  // Undirected dense matrix via union-find over upper triangle + diagonal
  const { adj } = extracted;
  const n = adj.length;
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => {
    let r = x;
    while (parent[r] !== r) r = parent[r];
    let c = x;
    while (parent[c] !== r) {
      const next = parent[c];
      parent[c] = r;
      c = next;
    }
    return r;
  };
  for (let i = 0; i < n; i++) {
    if (hasFiniteEdge(adj[i][i])) return true;
    for (let j = i + 1; j < n; j++) {
      if (hasFiniteEdge(adj[i][j]) || hasFiniteEdge(adj[j][i])) {
        const ri = find(i);
        const rj = find(j);
        if (ri === rj) return true;
        parent[ri] = rj;
      }
    }
  }
  return false;
}

/**
 * Test whether a graph is a simple complete graph (every distinct pair of
 * vertices is adjacent, with no self-loops) (Mathematica `CompleteGraphQ`).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` if the graph is complete
 */
export function isCompleteGraph(input: GraphInput): boolean {
  const extracted = extractSquareAdjacency('isCompleteGraph', input);
  const { adj } = extracted;
  const n = adj.length;
  if (n <= 1) {
    return n === 0 || !hasFiniteEdge(adj[0][0]);
  }
  const directed = resolveDirected(extracted, undefined, 'auto');
  for (let i = 0; i < n; i++) {
    if (hasFiniteEdge(adj[i][i])) return false;
    for (let j = i + 1; j < n; j++) {
      const ij = hasFiniteEdge(adj[i][j]);
      const ji = hasFiniteEdge(adj[j][i]);
      if (directed) {
        if (!ij || !ji) return false;
      } else if (!ij && !ji) {
        return false;
      }
    }
  }
  return true;
}

// =============================================================================
// condensation, transClosure, transReduction
// =============================================================================

/**
 * Compute the condensation DAG of a directed graph by contracting each strongly
 * connected component into a single vertex (MATLAB `condensation`).
 *
 * Each vertex `c` of the returned {@link Digraph} carries
 * `attributes: { members: number[], size: number }`, and `annotations` carries
 * `{ components: number[][], componentOf: number[] }`.
 *
 * @param input - Directed graph or square adjacency matrix
 * @returns Condensation {@link Digraph} (always a DAG)
 */
export function condensation(input: GraphInput): Digraph {
  const extracted = extractSquareAdjacency('condensation', input);
  if (extracted.graphDirected === false) {
    throw new TypeError('condensation: requires a directed graph (Digraph) or adjacency matrix');
  }
  const { adj } = extracted;
  const n = adj.length;
  const { nComponents, labels } = csgraphConnectedComponents(adj, {
    directed: true,
    connection: 'strong',
  });

  // Reverse Tarjan order so condensation edges run from smaller to larger component index (topological)
  const componentOf = labels.map((c) => nComponents - 1 - c);
  const components: number[][] = Array.from({ length: nComponents }, () => []);
  for (let v = 0; v < n; v++) {
    components[componentOf[v]].push(v);
  }

  const nodes: GraphNode[] = components.map((members, id) => ({
    id,
    attributes: { members, size: members.length },
  }));

  const seen = new Set<string>();
  const edges: GraphEdge[] = [];
  for (let u = 0; u < n; u++) {
    const cu = componentOf[u];
    for (let v = 0; v < n; v++) {
      if (!hasFiniteEdge(adj[u][v])) continue;
      const cv = componentOf[v];
      if (cu === cv) continue;
      const key = `${cu}:${cv}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push({ from: cu, to: cv, weight: 1 });
      }
    }
  }

  return new Digraph(nodes, edges, { components, componentOf });
}

/** Options for {@link transClosure}. */
export interface TransClosureOptions {
  /** Whether to include self-loops `u -> u` when `u` can reach itself via a cycle. Default `false` (MATLAB convention). */
  readonly includeSelfLoops?: boolean;
}

/** Compute reachability matrix via BFS from each vertex (`O(V(V+E))`). */
function computeReachability(adj: readonly (readonly number[])[]): boolean[][] {
  const n = adj.length;
  const out: number[][] = Array.from({ length: n }, () => []);
  for (let u = 0; u < n; u++) {
    for (let v = 0; v < n; v++) {
      if (hasFiniteEdge(adj[u][v])) out[u].push(v);
    }
  }
  const reach: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const queue: number[] = [];
  for (let s = 0; s < n; s++) {
    queue.length = 0;
    for (const v of out[s]) {
      if (!reach[s][v]) {
        reach[s][v] = true;
        queue.push(v);
      }
    }
    for (let head = 0; head < queue.length; head++) {
      const u = queue[head];
      for (const v of out[u]) {
        if (!reach[s][v]) {
          reach[s][v] = true;
          queue.push(v);
        }
      }
    }
  }
  return reach;
}

/**
 * Compute the transitive closure of a directed graph or adjacency matrix
 * (MATLAB `transclosure`).
 *
 * Returns a {@link Digraph} when given a {@link Graph}/{@link Digraph}, or a
 * `0/1` adjacency matrix `number[][]` when given a matrix input.
 */
export function transClosure(input: Graph, options?: TransClosureOptions): Digraph;
export function transClosure(
  input: GraphInput,
  options?: TransClosureOptions
): Digraph | number[][];
export function transClosure(
  input: GraphInput,
  options: TransClosureOptions = {}
): Digraph | number[][] {
  const extracted = extractSquareAdjacency('transClosure', input);
  if (extracted.graphDirected === false) {
    throw new TypeError('transClosure: requires a directed graph (Digraph) or adjacency matrix');
  }
  const { adj } = extracted;
  const n = adj.length;
  assertAllocSize('transClosure', [n, n]);
  const includeSelfLoops = options.includeSelfLoops ?? false;
  const reach = computeReachability(adj);

  if (extracted.graph !== null) {
    const edges: GraphEdge[] = [];
    for (let u = 0; u < n; u++) {
      for (let v = 0; v < n; v++) {
        if (!includeSelfLoops && u === v) continue;
        if (reach[u][v]) edges.push({ from: u, to: v, weight: 1 });
      }
    }
    return new Digraph(extracted.graph.nodes, edges, extracted.graph.annotations);
  }

  const out: number[][] = Array.from({ length: n }, (_, u) =>
    Array.from({ length: n }, (_, v) => ((!includeSelfLoops && u === v) || !reach[u][v] ? 0 : 1))
  );
  return out;
}

/**
 * Compute the transitive reduction of a directed graph (MATLAB `transreduction`).
 *
 * For a DAG this is the unique minimum-edge subgraph with the same reachability
 * relation. For a general directed graph with cycles, contracts SCCs, reduces
 * the condensation DAG, and replaces each nontrivial SCC with a directed cycle.
 */
export function transReduction(input: Graph): Digraph;
export function transReduction(input: GraphInput): Digraph | number[][];
export function transReduction(input: GraphInput): Digraph | number[][] {
  const extracted = extractSquareAdjacency('transReduction', input);
  if (extracted.graphDirected === false) {
    throw new TypeError('transReduction: requires a directed graph (Digraph) or adjacency matrix');
  }
  const { adj } = extracted;
  const n = adj.length;
  assertAllocSize('transReduction', [n, n]);

  const cond = condensation(adj);
  const components = cond.annotations.components as number[][];
  const k = components.length;
  const condAdj = cond.toAdjacency();
  const condReach = computeReachability(condAdj);

  const reducedEdges: Array<[number, number]> = [];

  // 1. Replace each nontrivial SCC with a single directed cycle on its vertices
  for (let c = 0; c < k; c++) {
    const comp = components[c];
    if (comp.length >= 2) {
      for (let i = 0; i < comp.length; i++) {
        reducedEdges.push([comp[i], comp[(i + 1) % comp.length]]);
      }
    }
  }

  // 2. Keep condensation edge (cu -> cv) iff no intermediate cw satisfies cu ->+ cw ->+ cv
  for (let cu = 0; cu < k; cu++) {
    for (let cv = 0; cv < k; cv++) {
      if (!hasFiniteEdge(condAdj[cu][cv])) continue;
      let redundant = false;
      for (let cw = 0; cw < k; cw++) {
        if (cw === cu || cw === cv) continue;
        if (condReach[cu][cw] && condReach[cw][cv]) {
          redundant = true;
          break;
        }
      }
      if (!redundant) {
        // Connect representatives of the two SCCs (if a direct original edge exists, prefer it)
        let uRep = components[cu][0];
        let vRep = components[cv][0];
        outer: for (const u of components[cu]) {
          for (const v of components[cv]) {
            if (hasFiniteEdge(adj[u][v])) {
              uRep = u;
              vRep = v;
              break outer;
            }
          }
        }
        reducedEdges.push([uRep, vRep]);
      }
    }
  }

  if (extracted.graph !== null) {
    const edges: GraphEdge[] = reducedEdges.map(([from, to]) => ({ from, to, weight: 1 }));
    return new Digraph(extracted.graph.nodes, edges, extracted.graph.annotations);
  }

  const out: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const [u, v] of reducedEdges) {
    out[u][v] = 1;
  }
  return out;
}

// =============================================================================
// incidence / incidenceMatrix
// =============================================================================

/** Options for {@link incidence} and {@link incidenceMatrix}. */
export interface IncidenceMatrixOptions {
  /**
   * When `true`, writes `-1` at `edge.from` and `+1` at `edge.to` (`0` for
   * self-loops), satisfying `B * B^T = L` for simple graphs. When `false`,
   * writes `+1` at both endpoints (`2` for self-loops).
   */
  readonly oriented?: boolean;
}

function buildIncidence(g: Graph, oriented: boolean): number[][] {
  const n = g.nodes.length;
  const m = g.edges.length;
  assertAllocSize('incidenceMatrix', [n, m]);
  const mat: number[][] = Array.from({ length: n }, () => new Array<number>(m).fill(0));
  for (let j = 0; j < m; j++) {
    const e = g.edges[j];
    if (e.from === e.to) {
      mat[e.from][j] = oriented ? 0 : 2;
    } else if (oriented) {
      mat[e.from][j] = -1;
      mat[e.to][j] = 1;
    } else {
      mat[e.from][j] = 1;
      mat[e.to][j] = 1;
    }
  }
  return mat;
}

/**
 * Node-edge incidence matrix following MATLAB `incidence(G)` conventions
 * (`n x m` matrix with `-1` at source and `+1` at target, `0` on self-loops,
 * so `B * B^T` equals the combinatorial Laplacian for simple undirected graphs).
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Optional `{ oriented }` override (default `true`)
 * @returns `n x m` incidence matrix
 */
export function incidence(input: GraphInput, options: IncidenceMatrixOptions = {}): number[][] {
  const g = asGraphObject('incidence', input);
  return buildIncidence(g, options.oriented ?? true);
}

/**
 * Vertex-edge incidence matrix following Mathematica `IncidenceMatrix[g]`
 * conventions: unoriented (`+1` at both endpoints, `2` on self-loops) for
 * undirected graphs, and oriented (`-1` outgoing, `+1` incoming, `0` on
 * self-loops) for directed graphs.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Optional `{ oriented }` override (defaults to `g.directed`)
 * @returns `n x m` incidence matrix
 */
export function incidenceMatrix(
  input: GraphInput,
  options: IncidenceMatrixOptions = {}
): number[][] {
  const g = asGraphObject('incidenceMatrix', input);
  return buildIncidence(g, options.oriented ?? g.directed);
}

// =============================================================================
// edgeConnectivity (Edmonds-Karp unit-capacity max-flow)
// =============================================================================

function unitMaxFlow(
  n: number,
  baseCap: readonly Int32Array[],
  source: number,
  sink: number
): number {
  if (source === sink) return 0;
  const residual = baseCap.map((row) => new Int32Array(row));
  const parent = new Int32Array(n);
  const queue = new Int32Array(n);
  let flow = 0;

  for (;;) {
    parent.fill(-1);
    parent[source] = source;
    let head = 0;
    let tail = 0;
    queue[tail++] = source;

    while (head < tail && parent[sink] === -1) {
      const u = queue[head++];
      const row = residual[u];
      for (let v = 0; v < n; v++) {
        if (parent[v] === -1 && row[v] > 0) {
          parent[v] = u;
          queue[tail++] = v;
          if (v === sink) break;
        }
      }
    }

    if (parent[sink] === -1) break;

    let bottleneck = Infinity;
    for (let v = sink; v !== source; v = parent[v]) {
      const u = parent[v];
      if (residual[u][v] < bottleneck) bottleneck = residual[u][v];
    }
    for (let v = sink; v !== source; v = parent[v]) {
      const u = parent[v];
      residual[u][v] -= bottleneck;
      residual[v][u] += bottleneck;
    }
    flow += bottleneck;
  }

  return flow;
}

/**
 * Compute the global edge connectivity $\lambda(G)$, or local `s-t` edge
 * connectivity when endpoints `s` and `t` are specified (Mathematica `EdgeConnectivity`).
 *
 * Respects edge multiplicities on multigraphs. Returns `0` for empty,
 * single-vertex, or disconnected graphs.
 *
 * @param input - Graph object or square adjacency matrix
 * @param s - Optional source vertex ref for local edge connectivity
 * @param t - Optional target vertex ref for local edge connectivity
 * @returns Minimum number of edges whose removal disconnects the graph (or `s` from `t`)
 */
export function edgeConnectivity(input: GraphInput, s?: GraphNodeRef, t?: GraphNodeRef): number {
  const g = asGraphObject('edgeConnectivity', input);
  const n = g.nodes.length;
  if (s !== undefined || t !== undefined) {
    if (s === undefined || t === undefined) {
      throw new TypeError('edgeConnectivity: both s and t must be provided for local connectivity');
    }
    const u = resolveNodeIndex('edgeConnectivity', g, s);
    const v = resolveNodeIndex('edgeConnectivity', g, t);
    if (u === v) return 0;
    const cap = Array.from({ length: n }, () => new Int32Array(n));
    for (const e of g.edges) {
      if (e.from === e.to) continue;
      cap[e.from][e.to]++;
      if (!g.directed) cap[e.to][e.from]++;
    }
    return unitMaxFlow(n, cap, u, v);
  }

  if (n <= 1) return 0;

  const cap = Array.from({ length: n }, () => new Int32Array(n));
  for (const e of g.edges) {
    if (e.from === e.to) continue;
    cap[e.from][e.to]++;
    if (!g.directed) cap[e.to][e.from]++;
  }

  let best = Infinity;
  for (let v = 1; v < n; v++) {
    const f1 = unitMaxFlow(n, cap, 0, v);
    if (f1 < best) best = f1;
    if (best === 0) return 0;
    if (g.directed) {
      const f2 = unitMaxFlow(n, cap, v, 0);
      if (f2 < best) best = f2;
      if (best === 0) return 0;
    }
  }
  return Number.isFinite(best) ? best : 0;
}

// =============================================================================
// globalClusteringCoefficient, graphAssortativity, graphDiameter
// =============================================================================

/**
 * Global clustering coefficient (transitivity) of a graph:
 * `3 * triangles / connectedTriples` on the underlying simple undirected graph
 * (Mathematica `GlobalClusteringCoefficient`).
 *
 * Returns `0` when the graph contains no connected triples (wedges).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns Global clustering coefficient in `[0, 1]`
 */
export function globalClusteringCoefficient(input: GraphInput): number {
  const { adj } = extractSquareAdjacency('globalClusteringCoefficient', input);
  const n = adj.length;
  const nbrs: number[][] = Array.from({ length: n }, () => []);
  const hasUndir: Uint8Array[] = Array.from({ length: n }, () => new Uint8Array(n));

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (hasFiniteEdge(adj[i][j]) || hasFiniteEdge(adj[j][i])) {
        nbrs[i].push(j);
        nbrs[j].push(i);
        hasUndir[i][j] = 1;
        hasUndir[j][i] = 1;
      }
    }
  }

  let wedges = 0;
  let closedWedges = 0;
  for (let u = 0; u < n; u++) {
    const list = nbrs[u];
    const deg = list.length;
    if (deg < 2) continue;
    wedges += (deg * (deg - 1)) / 2;
    for (let a = 0; a < deg; a++) {
      const va = list[a];
      for (let b = a + 1; b < deg; b++) {
        if (hasUndir[va][list[b]] === 1) {
          closedWedges++;
        }
      }
    }
  }

  return wedges === 0 ? 0 : closedWedges / wedges;
}

/**
 * Degree assortativity coefficient $r \in [-1, 1]$ (Newman 2002 / Mathematica
 * `GraphAssortativity`): Pearson correlation of degrees at endpoints of edges.
 *
 * For undirected graphs uses symmetric half-edges `{ (deg(u), deg(v)), (deg(v), deg(u)) }`.
 * For directed graphs correlates `(outDegree(u), inDegree(v))` along each directed edge `u -> v`.
 * Returns `NaN` when the graph has no edges or zero degree variance (e.g. regular graphs).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns Assortativity coefficient in `[-1, 1]`, or `NaN` when undefined
 */
export function graphAssortativity(input: GraphInput): number {
  const g = asGraphObject('graphAssortativity', input);
  const edges = g.edges;
  if (edges.length === 0) return Number.NaN;

  if (!g.directed) {
    const deg = g.degree();
    const xs: number[] = [];
    const ys: number[] = [];
    for (const e of edges) {
      xs.push(deg[e.from]);
      ys.push(deg[e.to]);
      if (e.from !== e.to) {
        xs.push(deg[e.to]);
        ys.push(deg[e.from]);
      }
    }
    return pearsonCorrelation(xs, ys);
  }

  const outDeg = g.outDegree();
  const inDeg = g.inDegree();
  const xs = edges.map((e) => outDeg[e.from]);
  const ys = edges.map((e) => inDeg[e.to]);
  return pearsonCorrelation(xs, ys);
}

function pearsonCorrelation(xs: readonly number[], ys: readonly number[]): number {
  const m = xs.length;
  if (m === 0) return Number.NaN;
  let meanX = 0;
  let meanY = 0;
  for (let i = 0; i < m; i++) {
    meanX += xs[i];
    meanY += ys[i];
  }
  meanX /= m;
  meanY /= m;

  let cov = 0;
  let varX = 0;
  let varY = 0;
  for (let i = 0; i < m; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    cov += dx * dy;
    varX += dx * dx;
    varY += dy * dy;
  }
  const denom = Math.sqrt(varX * varY);
  if (denom === 0) return Number.NaN;
  return cov / denom;
}

/** Options for {@link graphDiameter}. */
export interface GraphDiameterOptions {
  /** Override directedness (defaults to graph's `directed` flag or `!isSymmetric(adj)`). */
  readonly directed?: boolean;
  /** When `false`, computes unweighted hop-count diameter. Default `true`. */
  readonly weighted?: boolean;
}

/**
 * Compute the diameter of a graph: the maximum shortest-path distance over all
 * ordered vertex pairs (Mathematica `GraphDiameter`).
 *
 * Returns `0` for `<= 1` vertices and `Infinity` if any pair is unreachable.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Optional `{ directed, weighted }`
 * @returns Graph diameter
 */
export function graphDiameter(input: GraphInput, options: GraphDiameterOptions = {}): number {
  const extracted = extractSquareAdjacency('graphDiameter', input);
  const { adj } = extracted;
  const n = adj.length;
  if (n <= 1) return 0;

  const directed = resolveDirected(extracted, options.directed, 'auto');
  const weighted = options.weighted ?? true;
  const dist = csgraphShortestPath(adj, {
    directed,
    unweighted: !weighted,
    returnPredecessors: false,
  }) as number[][];

  let diam = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      if (dist[i][j] === Infinity) return Infinity;
      if (dist[i][j] > diam) diam = dist[i][j];
    }
  }
  return diam;
}

// =============================================================================
// isomorphism (returns vertex mapping permutation, MATLAB convention)
// =============================================================================

/**
 * Find a graph isomorphism mapping between `g1` and `g2` (MATLAB `isomorphism`).
 *
 * Returns a permutation `p: number[]` of `0..n-1` such that vertex `i` of `g1`
 * corresponds to vertex `p[i]` of `g2` (equivalently, `reorderNodes(g2, p)`
 * has the exact same adjacency structure as `g1`), or `[]` if the graphs are
 * not isomorphic.
 *
 * @param g1Input - First graph or square adjacency matrix
 * @param g2Input - Second graph or square adjacency matrix
 * @returns Vertex permutation `p` (length `n`), or `[]` if not isomorphic
 */
export function isomorphism(g1Input: GraphInput, g2Input: GraphInput): number[] {
  const ext1 = extractSquareAdjacency('isomorphism', g1Input);
  const ext2 = extractSquareAdjacency('isomorphism', g2Input);
  const adj1 = ext1.adj;
  const adj2 = ext2.adj;
  const n = adj1.length;
  if (adj2.length !== n) return [];
  if (n === 0) return [];

  const dir1 = resolveDirected(ext1, undefined, 'auto');
  const dir2 = resolveDirected(ext2, undefined, 'auto');
  if (ext1.graphDirected !== null && ext2.graphDirected !== null && dir1 !== dir2) {
    return [];
  }
  const directed = dir1 || dir2;

  const bitAdj = (adj: readonly (readonly number[])[]): Uint8Array[] => {
    const mat = Array.from({ length: n }, () => new Uint8Array(n));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (hasFiniteEdge(adj[i][j])) {
          mat[i][j] = 1;
          if (!directed) mat[j][i] = 1;
        }
      }
    }
    return mat;
  };

  const A = bitAdj(adj1);
  const B = bitAdj(adj2);

  // 1-WL color refinement on A and B simultaneously to prune candidates
  const colorA = new Array<string>(n);
  const colorB = new Array<string>(n);
  for (let i = 0; i < n; i++) {
    let outA = 0;
    let inA = 0;
    let outB = 0;
    let inB = 0;
    for (let j = 0; j < n; j++) {
      if (A[i][j]) outA++;
      if (A[j][i]) inA++;
      if (B[i][j]) outB++;
      if (B[j][i]) inB++;
    }
    colorA[i] = `${A[i][i]}:${outA}:${inA}`;
    colorB[i] = `${B[i][i]}:${outB}:${inB}`;
  }

  const refineColors = (): boolean => {
    for (let iter = 0; iter < n; iter++) {
      const countsA = new Map<string, number>();
      const countsB = new Map<string, number>();
      for (let i = 0; i < n; i++) {
        countsA.set(colorA[i], (countsA.get(colorA[i]) ?? 0) + 1);
        countsB.set(colorB[i], (countsB.get(colorB[i]) ?? 0) + 1);
      }
      if (countsA.size !== countsB.size) return false;
      for (const [k, cnt] of countsA) {
        if (countsB.get(k) !== cnt) return false;
      }

      const nextA = new Array<string>(n);
      const nextB = new Array<string>(n);
      const idMap = new Map<string, string>();
      const intern = (sig: string): string => {
        const existing = idMap.get(sig);
        if (existing !== undefined) return existing;
        const id = String(idMap.size);
        idMap.set(sig, id);
        return id;
      };

      for (let i = 0; i < n; i++) {
        const outSig: string[] = [];
        const inSig: string[] = [];
        for (let j = 0; j < n; j++) {
          if (i !== j && A[i][j]) outSig.push(colorA[j]);
          if (directed && i !== j && A[j][i]) inSig.push(colorA[j]);
        }
        outSig.sort();
        inSig.sort();
        nextA[i] = intern(`${colorA[i]}|${outSig.join(',')}|${inSig.join(',')}`);
      }
      for (let i = 0; i < n; i++) {
        const outSig: string[] = [];
        const inSig: string[] = [];
        for (let j = 0; j < n; j++) {
          if (i !== j && B[i][j]) outSig.push(colorB[j]);
          if (directed && i !== j && B[j][i]) inSig.push(colorB[j]);
        }
        outSig.sort();
        inSig.sort();
        nextB[i] = intern(`${colorB[i]}|${outSig.join(',')}|${inSig.join(',')}`);
      }

      const prevCount = countsA.size;
      for (let i = 0; i < n; i++) {
        colorA[i] = nextA[i];
        colorB[i] = nextB[i];
      }
      if (idMap.size === prevCount) break;
    }

    const finalA = new Map<string, number>();
    const finalB = new Map<string, number>();
    for (let i = 0; i < n; i++) {
      finalA.set(colorA[i], (finalA.get(colorA[i]) ?? 0) + 1);
      finalB.set(colorB[i], (finalB.get(colorB[i]) ?? 0) + 1);
    }
    if (finalA.size !== finalB.size) return false;
    for (const [k, cnt] of finalA) {
      if (finalB.get(k) !== cnt) return false;
    }
    return true;
  };

  if (!refineColors()) return [];

  // Group B candidates by refined color and order A vertices by smallest candidate set first (MRV)
  const candByColor = new Map<string, number[]>();
  for (let b = 0; b < n; b++) {
    const list = candByColor.get(colorB[b]);
    if (list) list.push(b);
    else candByColor.set(colorB[b], [b]);
  }
  const order = Array.from({ length: n }, (_, i) => i).sort(
    (u, v) => (candByColor.get(colorA[u])?.length ?? 0) - (candByColor.get(colorA[v])?.length ?? 0)
  );

  const mapAtoB = new Array<number>(n).fill(-1);
  const usedB = new Uint8Array(n);

  const backtrack = (pos: number): boolean => {
    if (pos === n) return true;
    const a = order[pos];
    const candidates = candByColor.get(colorA[a]);
    if (!candidates) return false;

    for (const b of candidates) {
      if (usedB[b]) continue;
      if (A[a][a] !== B[b][b]) continue;
      let ok = true;
      for (let k = 0; k < pos; k++) {
        const a2 = order[k];
        const b2 = mapAtoB[a2];
        if (A[a][a2] !== B[b][b2] || A[a2][a] !== B[b2][b]) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;

      mapAtoB[a] = b;
      usedB[b] = 1;
      if (backtrack(pos + 1)) return true;
      usedB[b] = 0;
      mapAtoB[a] = -1;
    }
    return false;
  };

  return backtrack(0) ? mapAtoB : [];
}

// =============================================================================
// nearest & shortestPathTree (MATLAB conventions)
// =============================================================================

/** Options for {@link nearest} and {@link shortestPathTree}. */
export interface ShortestPathTreeOptions {
  /** Override directedness (defaults to graph's `directed` flag or `!isSymmetric(adj)`). */
  readonly directed?: boolean;
  /** Weighting / algorithm mode (`'auto'` default, `'unweighted'`, `'positive'`, `'mixed'`). */
  readonly method?: 'auto' | 'unweighted' | 'positive' | 'mixed';
}

/** Result of {@link nearest}. */
export interface NearestResult {
  /** Reachable node indices within `maxDist` (excluding `source`), sorted by distance then index. */
  readonly nodes: number[];
  /** Corresponding shortest-path distances. */
  readonly distances: number[];
}

/**
 * Find all vertices within shortest-path distance `<= maxDist` from `source`,
 * excluding `source` itself (MATLAB `nearest(G, s, d)`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param source - Source vertex index or name
 * @param maxDist - Maximum distance threshold (`>= 0`, may be `Infinity`)
 * @param options - Optional `{ directed, method }`
 * @returns `{ nodes, distances }` sorted by ascending distance then vertex index
 */
export function nearest(
  input: GraphInput,
  source: GraphNodeRef,
  maxDist: number,
  options: ShortestPathTreeOptions = {}
): NearestResult {
  const g = asGraphObject('nearest', input);
  const src = resolveNodeIndex('nearest', g, source);
  if (typeof maxDist !== 'number' || Number.isNaN(maxDist) || maxDist < 0) {
    throw new RangeError('nearest: maxDist must be a non-negative number');
  }
  const directed = options.directed ?? g.directed;
  const method = options.method ?? 'auto';
  const adj = g.toAdjacency();
  const unweighted = method === 'unweighted';

  let dist: number[];
  if (method === 'mixed') {
    dist = csgraphBellmanFord(adj, {
      directed,
      indices: src,
      unweighted: false,
      returnPredecessors: false,
    }) as number[];
  } else if (method === 'positive' || unweighted) {
    dist = dijkstra(adj, {
      directed,
      indices: src,
      unweighted,
      limit: maxDist,
      returnPredecessors: false,
    }) as number[];
  } else {
    dist = csgraphShortestPath(adj, {
      method: 'auto',
      directed,
      indices: src,
      unweighted: false,
      returnPredecessors: false,
    }) as number[];
  }

  const pairs: Array<{ node: number; dist: number }> = [];
  for (let v = 0; v < dist.length; v++) {
    if (v === src) continue;
    if (dist[v] <= maxDist) {
      pairs.push({ node: v, dist: dist[v] });
    }
  }
  pairs.sort((a, b) => a.dist - b.dist || a.node - b.node);
  return {
    nodes: pairs.map((p) => p.node),
    distances: pairs.map((p) => p.dist),
  };
}

/** Result of {@link shortestPathTree}. */
export interface ShortestPathTreeResult {
  /** Shortest-path spanning tree (or pruned subtree for `targets`) as a {@link Graph} or {@link Digraph}. */
  readonly tree: Graph;
  /** Shortest-path distance from `source` to every vertex (`Infinity` if unreachable). */
  readonly distances: number[];
  /** Predecessor of each vertex in the tree (`-9999` for `source` and excluded/unreachable nodes). */
  readonly predecessors: number[];
}

/**
 * Compute the shortest-path tree rooted at `source` (MATLAB `shortestpathtree`).
 *
 * When `targets` is supplied, keeps only the edges on shortest paths from
 * `source` to the requested target vertices.
 *
 * @param input - Graph object or square adjacency matrix
 * @param source - Root vertex index or name
 * @param targets - Optional target vertex ref or array of target vertex refs
 * @param options - Optional `{ directed, method }`
 * @returns `{ tree, distances, predecessors }`
 */
export function shortestPathTree(
  input: GraphInput,
  source: GraphNodeRef,
  targets?: GraphNodeRef | readonly GraphNodeRef[],
  options: ShortestPathTreeOptions = {}
): ShortestPathTreeResult {
  const g = asGraphObject('shortestPathTree', input);
  const n = g.nodes.length;
  const src = resolveNodeIndex('shortestPathTree', g, source);
  const directed = options.directed ?? g.directed;
  const method = options.method ?? 'auto';
  const adj = g.toAdjacency();
  const unweighted = method === 'unweighted';

  const sp = csgraphShortestPath(adj, {
    method: method === 'mixed' ? 'BF' : method === 'positive' || unweighted ? 'D' : 'auto',
    directed,
    indices: src,
    unweighted,
    returnPredecessors: true,
  });

  const distances = sp.distances as number[];
  const fullPred = sp.predecessors as number[];

  let keepVertices: Set<number> | null = null;
  if (targets !== undefined) {
    const targetRefs = Array.isArray(targets) ? targets : [targets];
    keepVertices = new Set<number>([src]);
    for (const ref of targetRefs) {
      const t = resolveNodeIndex('shortestPathTree', g, ref);
      if (distances[t] === Infinity) continue;
      let cur = t;
      while (cur >= 0 && !keepVertices.has(cur)) {
        keepVertices.add(cur);
        cur = fullPred[cur];
      }
    }
  }

  const predecessors = fullPred.map((p, v) =>
    keepVertices === null || keepVertices.has(v) ? p : -9999
  );
  const treeEdges: GraphEdge[] = [];
  for (let v = 0; v < n; v++) {
    const p = predecessors[v];
    if (p >= 0) {
      const w = unweighted
        ? 1
        : directed
          ? adj[p][v]
          : Math.min(
              hasFiniteEdge(adj[p][v]) ? adj[p][v] : Infinity,
              hasFiniteEdge(adj[v][p]) ? adj[v][p] : Infinity
            );
      treeEdges.push({ from: p, to: v, weight: w });
    }
  }

  const tree = directed
    ? new Digraph(g.nodes, treeEdges, g.annotations)
    : new Graph(g.nodes, treeEdges, false, g.annotations);

  return { tree, distances, predecessors };
}

// =============================================================================
// connectedGraphComponents
// =============================================================================

/**
 * Decompose a graph into its connected-component subgraphs (Mathematica
 * `ConnectedGraphComponents`).
 *
 * Undirected graphs are split into connected components; directed graphs are
 * split into strongly connected components (matching Mathematica). Components
 * are ordered by descending vertex count, then ascending smallest vertex index.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns Array of induced component {@link Graph}/{@link Digraph} objects
 */
export function connectedGraphComponents(input: GraphInput): Graph[] {
  const g = asGraphObject('connectedGraphComponents', input);
  const n = g.nodes.length;
  if (n === 0) return [];
  const adj = g.toAdjacency();
  const { nComponents, labels } = csgraphConnectedComponents(adj, {
    directed: g.directed,
    connection: g.directed ? 'strong' : 'weak',
  });
  const groups: number[][] = Array.from({ length: nComponents }, () => []);
  for (let v = 0; v < n; v++) {
    groups[labels[v]].push(v);
  }
  groups.sort((a, b) => b.length - a.length || a[0] - b[0]);
  return groups.map((verts) => g.subgraph(verts));
}

// =============================================================================
// Centralities: degreeCentrality, eccentricityCentrality, edgeBetweennessCentrality
// =============================================================================

/** Options for {@link degreeCentrality}. */
export interface DegreeCentralityOptions {
  /** Which degree to measure for directed graphs: `'total'` (default), `'in'`, or `'out'`. */
  readonly mode?: 'total' | 'in' | 'out';
  /** When `true`, normalize by `n - 1` (NetworkX convention). Default `false` (Mathematica convention). */
  readonly normalized?: boolean;
}

/**
 * Degree centrality for each vertex (Mathematica `DegreeCentrality`).
 *
 * Returns raw vertex degrees by default (matching Mathematica), or divides by
 * `n - 1` when `normalized: true`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Optional `{ mode, normalized }`
 * @returns Degree centrality array of length `n`
 */
export function degreeCentrality(
  input: GraphInput,
  options: DegreeCentralityOptions = {}
): number[] {
  const g = asGraphObject('degreeCentrality', input);
  const n = g.nodes.length;
  if (n === 0) return [];
  const mode = options.mode ?? 'total';
  const normalized = options.normalized ?? false;

  let deg: number[];
  if (mode === 'in') deg = g.inDegree();
  else if (mode === 'out') deg = g.outDegree();
  else if (mode === 'total') deg = g.degree();
  else throw new TypeError(`degreeCentrality: unknown mode "${String(mode)}"`);

  if (!normalized) return deg;
  const scale = n > 1 ? n - 1 : 1;
  return deg.map((d) => d / scale);
}

/** Options for {@link eccentricityCentrality}. */
export interface EccentricityCentralityOptions {
  /** Override directedness. */
  readonly directed?: boolean;
  /** When `false`, compute unweighted hop eccentricity. Default `true`. */
  readonly weighted?: boolean;
}

/**
 * Eccentricity centrality of each vertex: `1 / eccentricity(v)` where
 * `eccentricity(v) = max_{u} d(v, u)` (Mathematica `EccentricityCentrality`).
 *
 * Returns `0` for disconnected vertices (`eccentricity === Infinity`) or
 * single-vertex graphs.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Optional `{ directed, weighted }`
 * @returns Eccentricity centrality array of length `n`
 */
export function eccentricityCentrality(
  input: GraphInput,
  options: EccentricityCentralityOptions = {}
): number[] {
  const extracted = extractSquareAdjacency('eccentricityCentrality', input);
  const { adj } = extracted;
  const n = adj.length;
  if (n === 0) return [];
  if (n === 1) return [0];

  const directed = resolveDirected(extracted, options.directed, 'auto');
  const weighted = options.weighted ?? true;
  const dist = csgraphShortestPath(adj, {
    directed,
    unweighted: !weighted,
    returnPredecessors: false,
  }) as number[][];

  const result = new Array<number>(n).fill(0);
  for (let v = 0; v < n; v++) {
    let ecc = 0;
    for (let u = 0; u < n; u++) {
      if (u === v) continue;
      if (dist[v][u] > ecc) ecc = dist[v][u];
    }
    result[v] = ecc > 0 && Number.isFinite(ecc) ? 1 / ecc : 0;
  }
  return result;
}

/** Options for {@link edgeBetweennessCentrality}. */
export interface EdgeBetweennessOptions {
  /** When `true`, normalize by `2 / (n * (n - 1))` (undirected) or `1 / (n * (n - 1))` (directed). Default `false` (Mathematica). */
  readonly normalized?: boolean;
  /** When `true`, use edge weights via Dijkstra Brandes instead of unweighted BFS. Default `false`. */
  readonly weighted?: boolean;
}

/**
 * Edge betweenness centrality for every edge of a graph using Brandes'
 * algorithm (Mathematica `EdgeBetweennessCentrality`).
 *
 * Returns an array aligned with `asGraphObject(input).edges`. For undirected
 * graphs each unordered vertex pair `{s, t}` is counted once (raw sum divided
 * by 2).
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Optional `{ normalized, weighted }`
 * @returns Edge betweenness centrality per edge
 */
export function edgeBetweennessCentrality(
  input: GraphInput,
  options: EdgeBetweennessOptions = {}
): number[] {
  const g = asGraphObject('edgeBetweennessCentrality', input);
  const n = g.nodes.length;
  const m = g.edges.length;
  if (m === 0) return [];

  const weighted = options.weighted ?? false;
  const normalized = options.normalized ?? false;

  // Build adjacency with edge indices (ignore self-loops, keep edge index for each edge)
  interface IndexedEdge {
    readonly to: number;
    readonly edgeIdx: number;
    readonly weight: number;
  }
  const adj: IndexedEdge[][] = Array.from({ length: n }, () => []);
  for (let ei = 0; ei < m; ei++) {
    const e = g.edges[ei];
    if (e.from === e.to) continue;
    const w = weighted ? e.weight : 1;
    if (weighted) {
      assertGraphFiniteNumber('edgeBetweennessCentrality', 'edge.weight', w);
      if (w <= 0) {
        throw new RangeError(
          'edgeBetweennessCentrality: weighted mode requires positive edge weights'
        );
      }
    }
    adj[e.from].push({ to: e.to, edgeIdx: ei, weight: w });
    if (!g.directed) {
      adj[e.to].push({ to: e.from, edgeIdx: ei, weight: w });
    }
  }

  const cb = new Float64Array(m);
  const TOL = 1e-12;

  for (let s = 0; s < n; s++) {
    const stack: number[] = [];
    const preds: Array<Array<{ node: number; edgeIdx: number }>> = Array.from(
      { length: n },
      () => []
    );
    const sigma = new Float64Array(n);
    const dist = new Float64Array(n).fill(Infinity);
    sigma[s] = 1;
    dist[s] = 0;

    if (!weighted) {
      const queue: number[] = [s];
      for (let head = 0; head < queue.length; head++) {
        const v = queue[head];
        stack.push(v);
        const dv = dist[v];
        for (const { to: w, edgeIdx } of adj[v]) {
          if (dist[w] === Infinity) {
            dist[w] = dv + 1;
            queue.push(w);
          }
          if (dist[w] === dv + 1) {
            sigma[w] += sigma[v];
            preds[w].push({ node: v, edgeIdx });
          }
        }
      }
    } else {
      const settled = new Uint8Array(n);
      for (;;) {
        let v = -1;
        let best = Infinity;
        for (let i = 0; i < n; i++) {
          if (!settled[i] && dist[i] < best) {
            best = dist[i];
            v = i;
          }
        }
        if (v === -1) break;
        settled[v] = 1;
        stack.push(v);
        for (const { to: w, edgeIdx, weight } of adj[v]) {
          const cand = dist[v] + weight;
          if (cand + TOL < dist[w]) {
            dist[w] = cand;
            sigma[w] = sigma[v];
            preds[w] = [{ node: v, edgeIdx }];
          } else if (Math.abs(cand - dist[w]) <= TOL) {
            sigma[w] += sigma[v];
            preds[w].push({ node: v, edgeIdx });
          }
        }
      }
    }

    const delta = new Float64Array(n);
    while (stack.length > 0) {
      const w = stack.pop()!;
      for (const { node: v, edgeIdx } of preds[w]) {
        const c = (sigma[v] / sigma[w]) * (1 + delta[w]);
        cb[edgeIdx] += c;
        delta[v] += c;
      }
    }
  }

  const out = Array.from(cb);
  if (!g.directed) {
    for (let i = 0; i < m; i++) out[i] /= 2;
  }
  if (normalized && n >= 2) {
    const denom = g.directed ? n * (n - 1) : (n * (n - 1)) / 2;
    for (let i = 0; i < m; i++) out[i] /= denom;
  }
  return out;
}

/**
 * Helper checking whether `input` is a `GraphLike` object (re-exported for convenience).
 */
export { isGraphLike };
