/**
 * Graph predicates, exact planar embedding (`PlanarGraph`, `PlanarFaceList`),
 * and exact bivariate `TuttePolynomial` (Wolfram Language parity, #1661):
 * - Predicates: `MixedGraphQ`, `MultigraphQ`, `PathGraphQ`, `SimpleGraphQ`,
 *   `TreeGraphQ`, `UndirectedGraphQ`, `VertexQ`, `VertexTransitiveGraphQ`,
 *   `VertexWeightedGraphQ`, `WeaklyConnectedGraphQ`, `WeightedGraphQ`
 * - Planarity: `PlanarGraph`, `PlanarFaceList`
 * - Polynomials: `TuttePolynomial`
 *
 * @packageDocumentation
 */

import {
  p3AssertFiniteNumber,
  p3BuildAdjLists,
  p3BuildGraph,
  p3IsEdgeDirected,
  p3NormalizeGraph,
  type P3Graph,
  type P3GraphInput,
  type P3GraphNode,
  type P3VertexRef,
} from './p3-core.js';

/** Maximum non-bridge, non-loop edges allowed for exact exponential `TuttePolynomial`. */
const MAX_TUTTE_ACTIVE_EDGES = 22;

/** Maximum vertices allowed for exact backtracking in `VertexTransitiveGraphQ`. */
const MAX_VERTEX_TRANSITIVE_NODES = 24;

/** Single monomial term `coeff * x^xExp * y^yExp` of a Tutte polynomial. */
export interface TuttePolynomialTerm {
  /** Exponent of `x`. */
  readonly xExp: number;
  /** Exponent of `y`. */
  readonly yExp: number;
  /** Exact integer coefficient. */
  readonly coeff: number;
}

/** Symbolic & callable representation returned by {@link TuttePolynomial}. */
export interface TuttePolynomialResult {
  /** Canonical formatted polynomial string (e.g. `'x^2 + x + y'`). */
  readonly polynomial: string;
  /** Nonzero monomial terms sorted by descending total degree, descending `xExp`. */
  readonly terms: readonly TuttePolynomialTerm[];
  /** Evaluate `T_G(x, y)` at numeric `(x, y)`. */
  readonly evaluate: (x: number, y: number) => number;
}

// =============================================================================
// Graph Predicates
// =============================================================================

/**
 * Test whether a graph contains both directed and undirected edges.
 *
 * Mirrors Mathematica `MixedGraphQ[g]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` if the graph has at least one directed edge and at least one undirected edge
 */
export function MixedGraphQ(input: P3GraphInput): boolean {
  const graph = p3NormalizeGraph(input, 'MixedGraphQ');
  let hasDirected = false;
  let hasUndirected = false;
  for (const edge of graph.edges) {
    if (p3IsEdgeDirected(graph, edge)) {
      hasDirected = true;
    } else {
      hasUndirected = true;
    }
    if (hasDirected && hasUndirected) return true;
  }
  return false;
}

/**
 * Test whether a graph contains parallel edges (multiple edges with the same endpoints).
 *
 * Mirrors Mathematica `MultigraphQ[g]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` if at least two edges share identical endpoints and directionality
 */
export function MultigraphQ(input: P3GraphInput): boolean {
  const graph = p3NormalizeGraph(input, 'MultigraphQ');
  const seen = new Set<string>();
  for (const edge of graph.edges) {
    const isDir = p3IsEdgeDirected(graph, edge);
    const key = isDir
      ? `D:${edge.from}:${edge.to}`
      : `U:${Math.min(edge.from, edge.to)}:${Math.max(edge.from, edge.to)}`;
    if (seen.has(key)) return true;
    seen.add(key);
  }
  return false;
}

/**
 * Test whether a graph is simple (no self-loops and no parallel edges).
 *
 * Mirrors Mathematica `SimpleGraphQ[g]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` if the graph has no self-loops and no parallel edges
 */
export function SimpleGraphQ(input: P3GraphInput): boolean {
  const graph = p3NormalizeGraph(input, 'SimpleGraphQ');
  const seen = new Set<string>();
  for (const edge of graph.edges) {
    if (edge.from === edge.to) return false;
    const isDir = p3IsEdgeDirected(graph, edge);
    const key = isDir
      ? `D:${edge.from}:${edge.to}`
      : `U:${Math.min(edge.from, edge.to)}:${Math.max(edge.from, edge.to)}`;
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

/**
 * Test whether a graph is purely undirected (no directed edges).
 *
 * Mirrors Mathematica `UndirectedGraphQ[g]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` if the graph is undirected and contains no directed edges
 */
export function UndirectedGraphQ(input: P3GraphInput): boolean {
  const graph = p3NormalizeGraph(input, 'UndirectedGraphQ');
  if (graph.edges.length === 0) {
    return !graph.directed;
  }
  for (const edge of graph.edges) {
    if (p3IsEdgeDirected(graph, edge)) return false;
  }
  return true;
}

/**
 * Test whether a graph is weakly connected (its underlying undirected graph is connected).
 *
 * Mirrors Mathematica `WeaklyConnectedGraphQ[g]`. An empty graph (`n === 0`)
 * returns `false`; a single-vertex graph (`n === 1`) returns `true`.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` if every pair of vertices is connected ignoring edge direction
 */
export function WeaklyConnectedGraphQ(input: P3GraphInput): boolean {
  const graph = p3NormalizeGraph(input, 'WeaklyConnectedGraphQ');
  const n = graph.nodes.length;
  if (n === 0) return false;
  if (n === 1) return true;

  const { undirected } = p3BuildAdjLists(graph);
  const visited = new Uint8Array(n);
  const queue: number[] = [0];
  visited[0] = 1;
  let head = 0;
  let count = 0;
  while (head < queue.length) {
    const u = queue[head++];
    count++;
    for (const edge of undirected[u]) {
      if (visited[edge.to] === 0) {
        visited[edge.to] = 1;
        queue.push(edge.to);
      }
    }
  }
  return count === n;
}

/**
 * Test whether a graph is a tree (connected and acyclic).
 *
 * Mirrors Mathematica `TreeGraphQ[g]`: for undirected graphs requires a simple
 * connected graph with `n - 1` edges (`n >= 1`); for directed graphs checks
 * that the underlying undirected graph is a tree and every vertex has in-degree
 * `<= 1` (rooted arborescence) OR the underlying undirected graph is a simple tree
 * (Wolfram `TreeGraphQ` checks that the graph is a simple connected acyclic graph
 * with `n - 1` edges and no self-loops/parallel edges).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` if `graph` is a tree
 */
export function TreeGraphQ(input: P3GraphInput): boolean {
  const graph = p3NormalizeGraph(input, 'TreeGraphQ');
  const n = graph.nodes.length;
  if (n === 0) return false;
  if (graph.edges.length !== n - 1) return false;

  // Reject self-loops and duplicate underlying undirected edges.
  const seenUndirected = new Set<string>();
  for (const edge of graph.edges) {
    if (edge.from === edge.to) return false;
    const key = `${Math.min(edge.from, edge.to)}:${Math.max(edge.from, edge.to)}`;
    if (seenUndirected.has(key)) return false;
    seenUndirected.add(key);
  }
  return WeaklyConnectedGraphQ(graph);
}

/**
 * Test whether a graph is a path graph `P_n`.
 *
 * Mirrors Mathematica `PathGraphQ[g]`:
 * - Undirected: simple connected graph with `n - 1` edges where every vertex has
 *   degree `<= 2` (for `n >= 2`, exactly two endpoints of degree 1 and `n - 2`
 *   internal vertices of degree 2; `n = 1` with 0 edges is `P_1`).
 * - Directed: simple weakly connected graph with `n - 1` directed edges forming
 *   a single directed chain (one source with `in=0, out=1`, one sink with
 *   `in=1, out=0`, all others `in=1, out=1`).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` if `graph` is isomorphic to `P_n`
 */
export function PathGraphQ(input: P3GraphInput): boolean {
  const graph = p3NormalizeGraph(input, 'PathGraphQ');
  const n = graph.nodes.length;
  if (n === 0) return false;
  if (n === 1) return graph.edges.length === 0;
  if (!TreeGraphQ(graph)) return false;

  const isMixed = MixedGraphQ(graph);
  if (isMixed) return false;

  const allDirected = graph.edges.every((e) => p3IsEdgeDirected(graph, e));
  if (allDirected) {
    const inDeg = new Int32Array(n);
    const outDeg = new Int32Array(n);
    for (const edge of graph.edges) {
      outDeg[edge.from]++;
      inDeg[edge.to]++;
    }
    let sources = 0;
    let sinks = 0;
    for (let i = 0; i < n; i++) {
      if (inDeg[i] === 0 && outDeg[i] === 1) {
        sources++;
      } else if (inDeg[i] === 1 && outDeg[i] === 0) {
        sinks++;
      } else if (!(inDeg[i] === 1 && outDeg[i] === 1)) {
        return false;
      }
    }
    return sources === 1 && sinks === 1;
  }

  const deg = new Int32Array(n);
  for (const edge of graph.edges) {
    deg[edge.from]++;
    deg[edge.to]++;
  }
  let deg1 = 0;
  for (let i = 0; i < n; i++) {
    if (deg[i] === 1) deg1++;
    else if (deg[i] !== 2) return false;
  }
  return deg1 === 2;
}

/**
 * Test whether `v` is a vertex of `graph`.
 *
 * Mirrors Mathematica `VertexQ[g, v]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param v - Candidate vertex index or name
 * @returns `true` if `v` belongs to `graph`
 */
export function VertexQ(input: P3GraphInput, v: P3VertexRef): boolean {
  const graph = p3NormalizeGraph(input, 'VertexQ');
  if (typeof v === 'number') {
    return Number.isInteger(v) && v >= 0 && v < graph.nodes.length;
  }
  if (typeof v === 'string') {
    return graph.nodes.some((nd) => nd.name === v);
  }
  return false;
}

/**
 * Test whether a graph has explicit edge weights (or any non-unit edge weight).
 *
 * Mirrors Mathematica `WeightedGraphQ[g]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` if the graph is marked weighted or has any edge weight `!== 1`
 */
export function WeightedGraphQ(input: P3GraphInput): boolean {
  const graph = p3NormalizeGraph(input, 'WeightedGraphQ');
  if (graph.annotations.weighted === true) return true;
  if (graph.annotations.vertexWeighted === true) return true;
  for (const edge of graph.edges) {
    if (edge.weight !== 1) return true;
  }
  for (const node of graph.nodes) {
    if (node.attributes !== undefined && typeof node.attributes.weight === 'number') {
      return true;
    }
  }
  return false;
}

/**
 * Test whether a graph has explicit vertex weights.
 *
 * Mirrors Mathematica `VertexWeightedGraphQ[g]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` if vertex weights have been assigned on `graph`
 */
export function VertexWeightedGraphQ(input: P3GraphInput): boolean {
  const graph = p3NormalizeGraph(input, 'VertexWeightedGraphQ');
  if (graph.annotations.vertexWeighted === true) return true;
  return graph.nodes.some(
    (node) => node.attributes !== undefined && typeof node.attributes.weight === 'number'
  );
}

/**
 * Test whether a graph is vertex-transitive (its automorphism group acts
 * transitively on vertices: for every `v`, there exists an automorphism mapping
 * vertex `0` to `v`).
 *
 * Mirrors Mathematica `VertexTransitiveGraphQ[g]`. Uses fast degree, BFS
 * distance-profile, and 1-WL color refinement necessary checks before exact
 * automorphism backtracking (capped at `n <= 24` when invariants cannot refute).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` if `graph` is vertex-transitive
 */
export function VertexTransitiveGraphQ(input: P3GraphInput): boolean {
  const graph = p3NormalizeGraph(input, 'VertexTransitiveGraphQ');
  const n = graph.nodes.length;
  if (n <= 1) return true;

  // Multiplicity adjacency matrix preserving directionality.
  const adj = graph.toAdjacency({ weighted: false, multiEdge: 'sum' });

  // Fast invariant 1: every vertex must have identical (selfLoop, inDeg, outDeg).
  const degSig = (u: number): string => {
    let outD = 0;
    let inD = 0;
    for (let v = 0; v < n; v++) {
      outD += adj[u][v];
      inD += adj[v][u];
    }
    return `${adj[u][u]}:${outD}:${inD}`;
  };
  const baseDeg = degSig(0);
  for (let u = 1; u < n; u++) {
    if (degSig(u) !== baseDeg) return false;
  }

  // Fast invariant 2: BFS distance-layer histograms (forward and reverse).
  const distProfile = (start: number, reverse: boolean): string => {
    const dist = new Int32Array(n).fill(-1);
    const queue = new Int32Array(n);
    let head = 0;
    let tail = 0;
    dist[start] = 0;
    queue[tail++] = start;
    const hist = new Int32Array(n + 1);
    while (head < tail) {
      const u = queue[head++];
      hist[dist[u]]++;
      for (let v = 0; v < n; v++) {
        const hasEdge = reverse ? adj[v][u] > 0 : adj[u][v] > 0;
        if (hasEdge && dist[v] === -1) {
          dist[v] = dist[u] + 1;
          queue[tail++] = v;
        }
      }
    }
    let unreached = 0;
    for (let i = 0; i < n; i++) {
      if (dist[i] === -1) unreached++;
    }
    return `${hist.join(',')}|${unreached}`;
  };

  const baseFwd = distProfile(0, false);
  const baseRev = distProfile(0, true);
  for (let u = 1; u < n; u++) {
    if (distProfile(u, false) !== baseFwd || distProfile(u, true) !== baseRev) {
      return false;
    }
  }

  // Fast invariant 3: 1-WL color refinement must remain uniform across all vertices.
  let colors = new Int32Array(n).fill(0);
  for (let round = 0; round < n; round++) {
    const sigs: string[] = new Array<string>(n);
    for (let u = 0; u < n; u++) {
      const outS: string[] = [];
      const inS: string[] = [];
      for (let v = 0; v < n; v++) {
        if (adj[u][v] > 0) outS.push(`${adj[u][v]}:${colors[v]}`);
        if (adj[v][u] > 0) inS.push(`${adj[v][u]}:${colors[v]}`);
      }
      outS.sort();
      inS.sort();
      sigs[u] = `${colors[u]}|${outS.join(',')}|${inS.join(',')}`;
    }
    const palette = new Map<string, number>();
    const nextColors = new Int32Array(n);
    for (let u = 0; u < n; u++) {
      let c = palette.get(sigs[u]);
      if (c === undefined) {
        c = palette.size;
        palette.set(sigs[u], c);
      }
      nextColors[u] = c;
    }
    if (palette.size > 1) return false;
    if (palette.size === 1) break;
    colors = nextColors;
  }

  if (n > MAX_VERTEX_TRANSITIVE_NODES) {
    throw new RangeError(
      `VertexTransitiveGraphQ: exact automorphism verification is capped at ${MAX_VERTEX_TRANSITIVE_NODES} vertices (got ${n})`
    );
  }

  // Precompute BFS traversal order from vertex 0 so backtracking checks adjacency early.
  const order: number[] = [];
  const inOrder = new Uint8Array(n);
  for (let seed = 0; seed < n; seed++) {
    if (inOrder[seed] === 1) continue;
    const q = [seed];
    inOrder[seed] = 1;
    let h = 0;
    while (h < q.length) {
      const u = q[h++];
      order.push(u);
      for (let v = 0; v < n; v++) {
        if (inOrder[v] === 0 && (adj[u][v] > 0 || adj[v][u] > 0)) {
          inOrder[v] = 1;
          q.push(v);
        }
      }
    }
  }

  // Precompute exact unweighted shortest-path distances for fast pruning.
  const allDist: Int32Array[] = Array.from({ length: n }, (_, s) => {
    const d = new Int32Array(n).fill(-1);
    const q = new Int32Array(n);
    let h = 0;
    let t = 0;
    d[s] = 0;
    q[t++] = s;
    while (h < t) {
      const u = q[h++];
      for (let v = 0; v < n; v++) {
        if (d[v] === -1 && adj[u][v] > 0) {
          d[v] = d[u] + 1;
          q[t++] = v;
        }
      }
    }
    return d;
  });

  const findAutomorphism = (targetForZero: number): number[] | null => {
    const mapping = new Int32Array(n).fill(-1);
    const used = new Uint8Array(n);
    mapping[0] = targetForZero;
    used[targetForZero] = 1;

    const dfs = (pos: number): boolean => {
      if (pos === n) return true;
      const u = order[pos];
      for (let cand = 0; cand < n; cand++) {
        if (used[cand] === 1) continue;
        // Must match distance from vertex 0 to u with distance from targetForZero to cand.
        if (allDist[0][u] !== allDist[targetForZero][cand]) continue;
        if (allDist[u][0] !== allDist[cand][targetForZero]) continue;
        // Must preserve exact adjacency (including multiplicities) with all previously placed nodes.
        let ok = true;
        for (let k = 0; k < pos; k++) {
          const prev = order[k];
          const prevImg = mapping[prev];
          if (adj[u][prev] !== adj[cand][prevImg] || adj[prev][u] !== adj[prevImg][cand]) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;
        mapping[u] = cand;
        used[cand] = 1;
        if (dfs(pos + 1)) return true;
        mapping[u] = -1;
        used[cand] = 0;
      }
      return false;
    };

    return dfs(1) ? Array.from(mapping) : null;
  };

  // Orbit closure under discovered automorphisms avoids redundant searches.
  const orbit = new Set<number>([0]);
  const generators: number[][] = [];
  for (let target = 1; target < n; target++) {
    if (orbit.has(target)) continue;
    const auto = findAutomorphism(target);
    if (auto === null) return false;
    generators.push(auto);
    const queue = Array.from(orbit);
    let h = 0;
    while (h < queue.length) {
      const curr = queue[h++];
      for (const g of generators) {
        const next = g[curr];
        if (!orbit.has(next)) {
          orbit.add(next);
          queue.push(next);
        }
      }
    }
  }
  return orbit.size === n;
}

// =============================================================================
// Exact Planar Embedding (Demoucron-Malgrange-Pertuiset + Rotation System)
// =============================================================================

interface BlockEmbedding {
  readonly vertices: number[];
  readonly localFaces: number[][];
}

function edgePairKey(u: number, v: number): string {
  return u < v ? `${u}:${v}` : `${v}:${u}`;
}

/**
 * Find all biconnected components (blocks) of a simple undirected graph via Tarjan DFS.
 */
function findBiconnectedBlocks(
  n: number,
  adj: readonly (readonly number[])[]
): [number, number][][] {
  const disc = new Int32Array(n).fill(-1);
  const low = new Int32Array(n).fill(-1);
  const parent = new Int32Array(n).fill(-1);
  let timer = 0;
  const edgeStack: [number, number][] = [];
  const blocks: [number, number][][] = [];

  const dfs = (u: number): void => {
    disc[u] = low[u] = timer++;
    for (const v of adj[u]) {
      if (disc[v] === -1) {
        parent[v] = u;
        edgeStack.push([u, v]);
        dfs(v);
        if (low[v] < low[u]) low[u] = low[v];
        if (low[v] >= disc[u]) {
          const block: [number, number][] = [];
          while (edgeStack.length > 0) {
            const top = edgeStack.pop()!;
            block.push(top);
            if ((top[0] === u && top[1] === v) || (top[0] === v && top[1] === u)) {
              break;
            }
          }
          blocks.push(block);
        }
      } else if (v !== parent[u] && disc[v] < disc[u]) {
        edgeStack.push([u, v]);
        if (disc[v] < low[u]) low[u] = disc[v];
      }
    }
  };

  for (let i = 0; i < n; i++) {
    if (disc[i] === -1) {
      dfs(i);
    }
  }
  return blocks;
}

/**
 * Exact Demoucron-Malgrange-Pertuiset (DMP) planar embedding of a single
 * 2-connected simple block with `>= 3` vertices. Returns `null` iff non-planar.
 */
function embedBiconnectedBlockDMP(blockEdges: readonly [number, number][]): BlockEmbedding | null {
  const vertexSet = new Set<number>();
  for (const [u, v] of blockEdges) {
    vertexSet.add(u);
    vertexSet.add(v);
  }
  const vertices = Array.from(vertexSet).sort((a, b) => a - b);
  const k = vertices.length;
  const m = blockEdges.length;

  // Euler's bound for simple planar graphs with k >= 3.
  if (m > 3 * k - 6) return null;

  const globalToLocal = new Map<number, number>();
  for (let i = 0; i < k; i++) globalToLocal.set(vertices[i], i);

  const adj: number[][] = Array.from({ length: k }, () => []);
  const localEdges: [number, number][] = [];
  for (const [gu, gv] of blockEdges) {
    const u = globalToLocal.get(gu)!;
    const v = globalToLocal.get(gv)!;
    adj[u].push(v);
    adj[v].push(u);
    localEdges.push([u, v]);
  }

  // Find an initial simple cycle via DFS.
  const state = new Int8Array(k);
  const parent = new Int32Array(k).fill(-1);
  let cycle: number[] = [];

  const findCycle = (u: number): boolean => {
    state[u] = 1;
    for (const v of adj[u]) {
      if (v === parent[u]) continue;
      if (state[v] === 1) {
        // Reconstruct cycle from v to u.
        const c: number[] = [v];
        let curr = u;
        while (curr !== v && curr !== -1) {
          c.push(curr);
          curr = parent[curr];
        }
        c.reverse();
        cycle = c;
        return true;
      }
      if (state[v] === 0) {
        parent[v] = u;
        if (findCycle(v)) return true;
      }
    }
    state[u] = 2;
    return false;
  };
  findCycle(0);
  if (cycle.length < 3) return null;

  const embeddedV = new Uint8Array(k);
  const embeddedE = new Set<string>();
  for (let i = 0; i < cycle.length; i++) {
    const u = cycle[i];
    const v = cycle[(i + 1) % cycle.length];
    embeddedV[u] = 1;
    embeddedE.add(edgePairKey(u, v));
  }

  const faces: number[][] = [cycle.slice(), cycle.slice().reverse()];

  interface Fragment {
    readonly attachments: number[];
    readonly isChord: boolean;
    readonly compSet: ReadonlySet<number> | null;
  }

  while (embeddedE.size < m) {
    const fragments: Fragment[] = [];

    // Type 1: chord fragments (unembedded edge between two embedded vertices).
    for (const [u, v] of localEdges) {
      if (embeddedV[u] === 1 && embeddedV[v] === 1 && !embeddedE.has(edgePairKey(u, v))) {
        fragments.push({ attachments: [u, v], isChord: true, compSet: null });
      }
    }

    // Type 2: component fragments (connected components of B - V(H)).
    const seenOut = new Uint8Array(k);
    for (let start = 0; start < k; start++) {
      if (embeddedV[start] === 1 || seenOut[start] === 1) continue;
      const comp = new Set<number>([start]);
      const attach = new Set<number>();
      const q = [start];
      seenOut[start] = 1;
      let h = 0;
      while (h < q.length) {
        const u = q[h++];
        for (const v of adj[u]) {
          if (embeddedV[v] === 1) {
            attach.add(v);
          } else if (seenOut[v] === 0) {
            seenOut[v] = 1;
            comp.add(v);
            q.push(v);
          }
        }
      }
      fragments.push({
        attachments: Array.from(attach).sort((a, b) => a - b),
        isChord: false,
        compSet: comp,
      });
    }

    if (fragments.length === 0) break;

    // Build face vertex sets once per iteration.
    const faceSets = faces.map((f) => new Set<number>(f));

    let chosenFrag: Fragment | null = null;
    let chosenFaceIdx = -1;
    let minAdmCount = Infinity;

    for (const frag of fragments) {
      let admCount = 0;
      let firstAdm = -1;
      for (let fIdx = 0; fIdx < faceSets.length; fIdx++) {
        const fSet = faceSets[fIdx];
        let allIn = true;
        for (const a of frag.attachments) {
          if (!fSet.has(a)) {
            allIn = false;
            break;
          }
        }
        if (allIn) {
          if (firstAdm === -1) firstAdm = fIdx;
          admCount++;
        }
      }
      if (admCount === 0) {
        return null; // Non-planar certificate!
      }
      if (admCount < minAdmCount) {
        minAdmCount = admCount;
        chosenFrag = frag;
        chosenFaceIdx = firstAdm;
        if (admCount === 1) break;
      }
    }

    if (chosenFrag === null || chosenFaceIdx === -1) return null;

    // Construct simple path P = [a, ..., b] inside chosenFrag between two distinct attachments.
    const a = chosenFrag.attachments[0];
    const b = chosenFrag.attachments[1];
    let path: number[];
    if (chosenFrag.isChord || chosenFrag.compSet === null) {
      path = [a, b];
    } else {
      const compSet = chosenFrag.compSet;
      const bfsParent = new Int32Array(k).fill(-1);
      const bfsVisited = new Uint8Array(k);
      const q: number[] = [];
      for (const v of adj[a]) {
        if (compSet.has(v)) {
          bfsVisited[v] = 1;
          bfsParent[v] = a;
          q.push(v);
        }
      }
      let endNode = -1;
      let h = 0;
      while (h < q.length && endNode === -1) {
        const u = q[h++];
        for (const v of adj[u]) {
          if (v === b) {
            endNode = u;
            break;
          }
          if (compSet.has(v) && bfsVisited[v] === 0) {
            bfsVisited[v] = 1;
            bfsParent[v] = u;
            q.push(v);
          }
        }
      }
      if (endNode === -1) return null;
      const rev: number[] = [b];
      let curr = endNode;
      while (curr !== -1) {
        rev.push(curr);
        curr = bfsParent[curr];
      }
      rev.reverse();
      path = rev;
    }

    // Split face `faces[chosenFaceIdx]` along `path`.
    const f = faces[chosenFaceIdx];
    const ia = f.indexOf(a);
    const rot = f.slice(ia).concat(f.slice(0, ia));
    const posB = rot.indexOf(b);
    const seg1 = rot.slice(0, posB + 1); // [a, ..., b]
    const mid = path.slice(1, -1); // internal vertices of P
    const face1 = seg1.concat(mid.slice().reverse());
    const face2 = [a].concat(mid, rot.slice(posB));

    faces[chosenFaceIdx] = face1;
    faces.push(face2);

    for (let i = 0; i < path.length; i++) {
      embeddedV[path[i]] = 1;
      if (i > 0) {
        embeddedE.add(edgePairKey(path[i - 1], path[i]));
      }
    }
  }

  return { vertices, localFaces: faces };
}

/**
 * Compute full planar combinatorial embedding (rotation system + facial walks)
 * for any simple graph. Returns `null` if non-planar.
 */
function computePlanarEmbedding(graph: P3Graph): {
  readonly faces: number[][];
  readonly rotation: number[][];
  readonly simpleAdj: number[][];
} | null {
  const n = graph.nodes.length;
  const simpleAdj: number[][] = Array.from({ length: n }, () => []);
  const edgeSeen = new Set<string>();
  for (const edge of graph.edges) {
    if (edge.from === edge.to) continue;
    const key = edgePairKey(edge.from, edge.to);
    if (edgeSeen.has(key)) continue;
    edgeSeen.add(key);
    simpleAdj[edge.from].push(edge.to);
    simpleAdj[edge.to].push(edge.from);
  }
  for (let i = 0; i < n; i++) simpleAdj[i].sort((a, b) => a - b);

  const blocks = findBiconnectedBlocks(n, simpleAdj);
  const rotation: number[][] = Array.from({ length: n }, () => []);

  for (const block of blocks) {
    if (block.length === 1) {
      const [u, v] = block[0];
      rotation[u].push(v);
      rotation[v].push(u);
      continue;
    }
    const embedded = embedBiconnectedBlockDMP(block);
    if (embedded === null) return null;

    // Extract per-vertex CCW cyclic order inside this block from its DMP faces.
    const { vertices, localFaces } = embedded;
    const k = vertices.length;
    const nextCCW: Map<number, number>[] = Array.from(
      { length: k },
      () => new Map<number, number>()
    );
    for (const face of localFaces) {
      const L = face.length;
      for (let i = 0; i < L; i++) {
        const u = face[i];
        const vNext = face[(i + 1) % L];
        const vPrev = face[(i - 1 + L) % L];
        nextCCW[u].set(vNext, vPrev);
      }
    }

    for (let u = 0; u < k; u++) {
      const map = nextCCW[u];
      const deg = map.size;
      if (deg === 0) continue;
      const firstKey = map.keys().next().value;
      if (firstKey === undefined) continue;
      let curr = firstKey;
      for (let step = 0; step < deg; step++) {
        rotation[vertices[u]].push(vertices[curr]);
        const nxt = map.get(curr);
        if (nxt === undefined) break;
        curr = nxt;
      }
    }
  }

  // Trace all facial walks from the global rotation system.
  const visitedHalf = new Set<string>();
  const faces: number[][] = [];
  for (let u = 0; u < n; u++) {
    for (const v of rotation[u]) {
      const startKey = `${u}->${v}`;
      if (visitedHalf.has(startKey)) continue;
      const face: number[] = [];
      let currU = u;
      let currV = v;
      for (;;) {
        const hk = `${currU}->${currV}`;
        if (visitedHalf.has(hk)) break;
        visitedHalf.add(hk);
        face.push(currU);
        const rotV = rotation[currV];
        const idx = rotV.indexOf(currU);
        const prevIdx = (idx - 1 + rotV.length) % rotV.length;
        currU = currV;
        currV = rotV[prevIdx];
      }
      if (face.length > 0) {
        // Canonically rotate face so smallest vertex index starts first.
        let minIdx = 0;
        for (let i = 1; i < face.length; i++) {
          if (face[i] < face[minIdx]) minIdx = i;
        }
        faces.push(face.slice(minIdx).concat(face.slice(0, minIdx)));
      }
    }
  }

  // Sort faces canonically by length then lexicographically.
  faces.sort((a, b) => {
    if (a.length !== b.length) return a.length - b.length;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return a[i] - b[i];
    }
    return 0;
  });

  return { faces, rotation, simpleAdj };
}

/**
 * Compute straight-line 2D planar vertex coordinates via Tutte barycentric
 * spring embedding per connected component.
 */
function computePlanarCoordinates(
  n: number,
  simpleAdj: readonly (readonly number[])[],
  faces: readonly (readonly number[])[]
): number[][] {
  const coords: number[][] = Array.from({ length: n }, () => [0, 0]);
  if (n === 0) return coords;

  // Partition vertices into connected components.
  const compId = new Int32Array(n).fill(-1);
  const components: number[][] = [];
  for (let s = 0; s < n; s++) {
    if (compId[s] !== -1) continue;
    const cid = components.length;
    const comp: number[] = [];
    const q = [s];
    compId[s] = cid;
    let h = 0;
    while (h < q.length) {
      const u = q[h++];
      comp.push(u);
      for (const v of simpleAdj[u]) {
        if (compId[v] === -1) {
          compId[v] = cid;
          q.push(v);
        }
      }
    }
    components.push(comp);
  }

  let xOffset = 0;
  for (let cid = 0; cid < components.length; cid++) {
    const comp = components[cid];
    if (comp.length === 1) {
      coords[comp[0]] = [xOffset, 0];
      xOffset += 3;
      continue;
    }
    if (comp.length === 2) {
      coords[comp[0]] = [xOffset, 0];
      coords[comp[1]] = [xOffset + 1, 0];
      xOffset += 4;
      continue;
    }

    // Choose longest simple boundary cycle in this component as the outer face.
    let outerCycle: number[] = [];
    for (const face of faces) {
      if (compId[face[0]] !== cid) continue;
      const uniq = Array.from(new Set(face));
      if (uniq.length > outerCycle.length) {
        outerCycle = uniq;
      }
    }
    if (outerCycle.length < 3) {
      // Tree or bridge-only component: place vertices cleanly on concentric BFS circles.
      for (let i = 0; i < comp.length; i++) {
        const angle = (2 * Math.PI * i) / comp.length;
        coords[comp[i]] = [xOffset + Math.cos(angle), Math.sin(angle)];
      }
      xOffset += 4;
      continue;
    }

    const pinned = new Map<number, [number, number]>();
    const radius = 1;
    for (let i = 0; i < outerCycle.length; i++) {
      const angle = (2 * Math.PI * i) / outerCycle.length;
      pinned.set(outerCycle[i], [xOffset + radius * Math.cos(angle), radius * Math.sin(angle)]);
    }

    const interior = comp.filter((v) => !pinned.has(v));
    for (const [v, pt] of pinned.entries()) {
      coords[v] = [pt[0], pt[1]];
    }

    if (interior.length > 0) {
      // Tutte barycentric coordinates via Gauss-Seidel relaxation (strictly convergent).
      for (const v of interior) {
        coords[v] = [xOffset, 0];
      }
      for (let iter = 0; iter < 400; iter++) {
        let maxDiff = 0;
        for (const v of interior) {
          const deg = simpleAdj[v].length;
          if (deg === 0) continue;
          let sx = 0;
          let sy = 0;
          for (const u of simpleAdj[v]) {
            sx += coords[u][0];
            sy += coords[u][1];
          }
          const nx = sx / deg;
          const ny = sy / deg;
          const diff = Math.abs(nx - coords[v][0]) + Math.abs(ny - coords[v][1]);
          if (diff > maxDiff) maxDiff = diff;
          coords[v][0] = nx;
          coords[v][1] = ny;
        }
        if (maxDiff < 1e-12) break;
      }
    }
    xOffset += 4;
  }

  return coords;
}

/**
 * Compute the cyclic facial walks of a planar embedding of `graph`.
 *
 * Mirrors Mathematica `PlanarFaceList[g]`. Uses the exact
 * Demoucron-Malgrange-Pertuiset (DMP) algorithm on each biconnected component
 * combined into a global rotation system. For every connected planar graph,
 * Euler's formula `V - E + F = 2` holds (with `F = 1` for trees). Throws
 * `RangeError` if `graph` is non-planar (e.g. `K_5`, `K_{3,3}`, Petersen).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns Array of cyclic vertex-index walks representing the planar faces
 */
export function PlanarFaceList(input: P3GraphInput): number[][] {
  const graph = p3NormalizeGraph(input, 'PlanarFaceList');
  const embedded = computePlanarEmbedding(graph);
  if (embedded === null) {
    throw new RangeError('PlanarFaceList: graph is not planar');
  }
  return embedded.faces;
}

/**
 * Construct a planar graph with an exact planar embedding and 2D straight-line
 * Tutte vertex coordinates stored in `VertexCoordinates`.
 *
 * Mirrors Mathematica `PlanarGraph[g]`. Throws `RangeError` if `graph` is
 * non-planar.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns Planar {@link P3Graph} with `annotations.planar = true` and embedded coordinates
 */
export function PlanarGraph(input: P3GraphInput): P3Graph {
  const graph = p3NormalizeGraph(input, 'PlanarGraph');
  const embedded = computePlanarEmbedding(graph);
  if (embedded === null) {
    throw new RangeError('PlanarGraph: graph is not planar');
  }
  const coords = computePlanarCoordinates(graph.nodes.length, embedded.simpleAdj, embedded.faces);
  const newNodes: P3GraphNode[] = graph.nodes.map((node, i) => ({
    ...node,
    attributes: {
      ...(node.attributes ?? {}),
      coordinates: coords[i],
    },
  }));
  return p3BuildGraph({
    directed: graph.directed,
    nodes: newNodes,
    edges: graph.edges,
    annotations: {
      ...graph.annotations,
      planar: true,
    },
  });
}

// =============================================================================
// Exact Bivariate TuttePolynomial via Deletion-Contraction
// =============================================================================

type BivariatePoly = Map<string, number>;

function polyOne(): BivariatePoly {
  return new Map<string, number>([['0,0', 1]]);
}

function polyAddInPlace(target: BivariatePoly, other: BivariatePoly): void {
  for (const [k, v] of other.entries()) {
    const next = (target.get(k) ?? 0) + v;
    if (next === 0) target.delete(k);
    else target.set(k, next);
  }
}

function polyMul(a: BivariatePoly, b: BivariatePoly): BivariatePoly {
  const out: BivariatePoly = new Map<string, number>();
  for (const [ka, va] of a.entries()) {
    const [xa, ya] = ka.split(',').map(Number);
    for (const [kb, vb] of b.entries()) {
      const [xb, yb] = kb.split(',').map(Number);
      const key = `${xa + xb},${ya + yb}`;
      const next = (out.get(key) ?? 0) + va * vb;
      if (next === 0) out.delete(key);
      else out.set(key, next);
    }
  }
  return out;
}

function polyShift(p: BivariatePoly, dx: number, dy: number): BivariatePoly {
  if (dx === 0 && dy === 0) return p;
  const out: BivariatePoly = new Map<string, number>();
  for (const [k, v] of p.entries()) {
    const [x, y] = k.split(',').map(Number);
    out.set(`${x + dx},${y + dy}`, v);
  }
  return out;
}

/**
 * Find indices of all bridge edges in an undirected multigraph (parallel edges
 * are never bridges).
 */
function findBridgeIndices(numV: number, edges: readonly [number, number][]): Uint8Array {
  const m = edges.length;
  const isBridge = new Uint8Array(m);
  const adj: { to: number; edgeIdx: number }[][] = Array.from({ length: numV }, () => []);
  for (let i = 0; i < m; i++) {
    const [u, v] = edges[i];
    adj[u].push({ to: v, edgeIdx: i });
    adj[v].push({ to: u, edgeIdx: i });
  }
  const disc = new Int32Array(numV).fill(-1);
  const low = new Int32Array(numV).fill(-1);
  let timer = 0;

  const dfs = (u: number, parentEdge: number): void => {
    disc[u] = low[u] = timer++;
    for (const { to: v, edgeIdx } of adj[u]) {
      if (edgeIdx === parentEdge) continue;
      if (disc[v] === -1) {
        dfs(v, edgeIdx);
        if (low[v] < low[u]) low[u] = low[v];
        if (low[v] > disc[u]) {
          isBridge[edgeIdx] = 1;
        }
      } else if (disc[v] < low[u]) {
        low[u] = disc[v];
      }
    }
  };

  for (let i = 0; i < numV; i++) {
    if (disc[i] === -1 && adj[i].length > 0) {
      dfs(i, -1);
    }
  }
  return isBridge;
}

function tutteRecurse(numV: number, rawEdges: readonly [number, number][]): BivariatePoly {
  // Step 1: peel all self-loops (each contributes a factor of y).
  let loops = 0;
  const nonLoops: [number, number][] = [];
  for (const [u, v] of rawEdges) {
    if (u === v) loops++;
    else nonLoops.push([u, v]);
  }
  if (nonLoops.length === 0) {
    return polyShift(polyOne(), 0, loops);
  }

  // Step 2: peel all bridges (each contributes a factor of x).
  const bridgeFlags = findBridgeIndices(numV, nonLoops);
  let bridges = 0;
  const active: [number, number][] = [];
  for (let i = 0; i < nonLoops.length; i++) {
    if (bridgeFlags[i] === 1) bridges++;
    else active.push(nonLoops[i]);
  }
  if (active.length === 0) {
    return polyShift(polyOne(), bridges, loops);
  }

  // Step 3: decompose into connected components of active edges and multiply.
  const adj: number[][] = Array.from({ length: numV }, () => []);
  for (const [u, v] of active) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const compId = new Int32Array(numV).fill(-1);
  let numComps = 0;
  for (let s = 0; s < numV; s++) {
    if (adj[s].length === 0 || compId[s] !== -1) continue;
    const cid = numComps++;
    const q = [s];
    compId[s] = cid;
    let h = 0;
    while (h < q.length) {
      const u = q[h++];
      for (const v of adj[u]) {
        if (compId[v] === -1) {
          compId[v] = cid;
          q.push(v);
        }
      }
    }
  }

  if (numComps > 1) {
    const compEdges: [number, number][][] = Array.from({ length: numComps }, () => []);
    for (const e of active) {
      compEdges[compId[e[0]]].push(e);
    }
    let prod = polyOne();
    for (const ce of compEdges) {
      // Compact vertex IDs within component.
      const vMap = new Map<number, number>();
      const remapped: [number, number][] = ce.map(([u, v]) => {
        let lu = vMap.get(u);
        if (lu === undefined) {
          lu = vMap.size;
          vMap.set(u, lu);
        }
        let lv = vMap.get(v);
        if (lv === undefined) {
          lv = vMap.size;
          vMap.set(v, lv);
        }
        return [lu, lv];
      });
      prod = polyMul(prod, tutteRecurse(vMap.size, remapped));
    }
    return polyShift(prod, bridges, loops);
  }

  // Step 4: deletion-contraction on one active edge (prefer parallel edge for fast collapse).
  const pairCounts = new Map<string, number>();
  let pickIdx = 0;
  for (let i = 0; i < active.length; i++) {
    const key = edgePairKey(active[i][0], active[i][1]);
    const c = (pairCounts.get(key) ?? 0) + 1;
    pairCounts.set(key, c);
    if (c >= 2) {
      pickIdx = i;
      break;
    }
  }

  const [eu, ev] = active[pickIdx];
  const deleted: [number, number][] = [];
  const contracted: [number, number][] = [];
  for (let i = 0; i < active.length; i++) {
    if (i === pickIdx) continue;
    const [a, b] = active[i];
    deleted.push([a, b]);
    const ca = a === ev ? eu : a;
    const cb = b === ev ? eu : b;
    contracted.push([ca, cb]);
  }

  const res = tutteRecurse(numV, deleted);
  polyAddInPlace(res, tutteRecurse(numV, contracted));
  return polyShift(res, bridges, loops);
}

function formatTuttePolynomial(
  terms: readonly TuttePolynomialTerm[],
  xVar: string,
  yVar: string
): string {
  if (terms.length === 0) return '0';
  const parts: string[] = [];
  for (const { xExp, yExp, coeff } of terms) {
    const vars: string[] = [];
    if (xExp === 1) vars.push(xVar);
    else if (xExp > 1) vars.push(`${xVar}^${xExp}`);
    if (yExp === 1) vars.push(yVar);
    else if (yExp > 1) vars.push(`${yVar}^${yExp}`);

    const varPart = vars.join('*');
    if (varPart === '') {
      parts.push(String(coeff));
    } else if (coeff === 1) {
      parts.push(varPart);
    } else {
      parts.push(`${coeff}*${varPart}`);
    }
  }
  return parts.join(' + ');
}

function evaluateTutteTerms(terms: readonly TuttePolynomialTerm[], x: number, y: number): number {
  let sum = 0;
  for (const { xExp, yExp, coeff } of terms) {
    sum += coeff * Math.pow(x, xExp) * Math.pow(y, yExp);
  }
  return sum === 0 ? 0 : sum;
}

/**
 * Compute the exact bivariate Tutte polynomial `T_G(x, y)` of a graph via
 * deletion-contraction with bridge/loop peeling and component factorization.
 *
 * Mirrors Mathematica `TuttePolynomial[g, {x, y}]`:
 * - `TuttePolynomial(g)` returns `{ polynomial, terms, evaluate }` with `'x'`, `'y'`
 * - `TuttePolynomial(g, 'u', 'v')` formats with custom variable names
 * - `TuttePolynomial(g, xNum, yNum)` evaluates `T_G(xNum, yNum)` directly
 *
 * Notable evaluations: `T_G(1, 1)` = spanning trees, `T_G(2, 1)` = spanning
 * forests, `T_G(1, 2)` = connected spanning subgraphs, `T_G(2, 0)` = acyclic
 * orientations. Throws `RangeError` if the graph has more than `22` non-bridge,
 * non-loop edges.
 *
 * @param input - Graph object or square adjacency matrix
 * @param x - Optional numeric value or variable name for `x`
 * @param y - Optional numeric value or variable name for `y`
 * @returns Evaluated number when `(x, y)` are numeric, else {@link TuttePolynomialResult}
 */
export function TuttePolynomial(input: P3GraphInput): TuttePolynomialResult;
export function TuttePolynomial(input: P3GraphInput, x: number, y: number): number;
export function TuttePolynomial(
  input: P3GraphInput,
  xVar: string,
  yVar: string
): TuttePolynomialResult;
export function TuttePolynomial(
  input: P3GraphInput,
  x?: number | string,
  y?: number | string
): number | TuttePolynomialResult {
  const graph = p3NormalizeGraph(input, 'TuttePolynomial');
  if ((x === undefined) !== (y === undefined)) {
    throw new TypeError('TuttePolynomial: provide both x and y, or neither');
  }
  const numericMode = typeof x === 'number' && typeof y === 'number';
  if (x !== undefined && y !== undefined && !numericMode) {
    if (typeof x !== 'string' || typeof y !== 'string') {
      throw new TypeError('TuttePolynomial: x and y must both be numbers or both be strings');
    }
  }
  const xNum = numericMode ? p3AssertFiniteNumber(x, 'TuttePolynomial x') : 0;
  const yNum = numericMode ? p3AssertFiniteNumber(y, 'TuttePolynomial y') : 0;

  const numV = graph.nodes.length;
  const edges: [number, number][] = graph.edges.map((e) => [e.from, e.to]);

  // Enforce exponential cap on non-loop, non-bridge active edges.
  const nonLoops = edges.filter(([u, v]) => u !== v);
  const bridgeFlags = findBridgeIndices(numV, nonLoops);
  let activeCount = 0;
  for (let i = 0; i < nonLoops.length; i++) {
    if (bridgeFlags[i] === 0) activeCount++;
  }
  if (activeCount > MAX_TUTTE_ACTIVE_EDGES) {
    throw new RangeError(
      `TuttePolynomial: exceeds maximum ${MAX_TUTTE_ACTIVE_EDGES} non-bridge, non-loop edges (got ${activeCount})`
    );
  }

  const polyMap = tutteRecurse(numV, edges);
  const terms: TuttePolynomialTerm[] = [];
  for (const [k, coeff] of polyMap.entries()) {
    const [xExp, yExp] = k.split(',').map(Number);
    terms.push({ xExp, yExp, coeff });
  }
  terms.sort((a, b) => b.xExp + b.yExp - (a.xExp + a.yExp) || b.xExp - a.xExp || b.yExp - a.yExp);

  if (numericMode) {
    return evaluateTutteTerms(terms, xNum, yNum);
  }

  const xVar = typeof x === 'string' ? x : 'x';
  const yVar = typeof y === 'string' ? y : 'y';
  return {
    polynomial: formatTuttePolynomial(terms, xVar, yVar),
    terms,
    evaluate: (xv: number, yv: number): number =>
      evaluateTutteTerms(
        terms,
        p3AssertFiniteNumber(xv, 'TuttePolynomial.evaluate x'),
        p3AssertFiniteNumber(yv, 'TuttePolynomial.evaluate y')
      ),
  };
}
