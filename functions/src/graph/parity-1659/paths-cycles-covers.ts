/**
 * Combinatorial search and exact graph-invariant algorithms (#1659):
 * - {@link allCycles} (Johnson's directed algorithm & canonical undirected DFS)
 * - {@link allPaths}
 * - {@link findEulerianCycle} (Hierholzer's O(V+E) algorithm)
 * - {@link findHamiltonianCycle} & {@link isHamiltonianGraph} (Held-Karp DP + MRV backtracking)
 * - {@link findIndependentVertexSet} & {@link findVertexCover} (branch-and-bound + Gallai's identity)
 * - {@link canonicalGraph} (individualization-refinement canonical labeling)
 * - {@link chromaticPolynomial} (component-factored deletion-contraction)
 *
 * Every exponential routine enforces a configurable work/output cap and throws
 * a descriptive `RangeError` when exceeded.
 *
 * @packageDocumentation
 */

import { biconnectedComponents } from './biconnected-dominators.js';
import { csgraphConnectedComponents } from './csgraph.js';
import { Digraph, Graph } from './graph-object.js';
import { asGraphObject } from './graph-ops.js';
import {
  assertGraphNonNegativeInt,
  assertGraphPositiveInt,
  extractSquareAdjacency,
  hasFiniteEdge,
  resolveDirected,
  resolveNodeIndex,
  type GraphEdge,
  type GraphInput,
  type GraphNode,
  type GraphNodeRef,
} from './types.js';

const DEFAULT_MAX_CYCLES = 10_000;
const DEFAULT_MAX_PATHS = 50_000;
const DEFAULT_MAX_SEARCH_STEPS = 500_000;
const DEFAULT_MAX_CANONICAL_NODES = 100_000;
const DEFAULT_MAX_CHROMATIC_STEPS = 50_000;

// =============================================================================
// allCycles (MATLAB `allcycles`)
// =============================================================================

/** Options for {@link allCycles}. */
export interface AllCyclesOptions {
  /** Override directedness. */
  readonly directed?: boolean;
  /** Minimum cycle length (number of edges). Default `1`. */
  readonly minCycleLength?: number;
  /** Maximum cycle length (number of edges). Default `Infinity`. */
  readonly maxCycleLength?: number;
  /**
   * Maximum number of cycles to return. When supplied, enumeration stops
   * cleanly once this count is reached; when omitted, an internal safety cap
   * of 10,000 throws `RangeError` to guard against exponential blowup.
   */
  readonly maxNumCycles?: number;
}

/**
 * Enumerate all simple cycles in a directed or undirected graph (MATLAB `allcycles`).
 *
 * Each cycle is returned as a vertex sequence `[v0, v1, ..., v_{k-1}]` starting
 * at its smallest vertex index (`v0` is not repeated at the end, matching MATLAB).
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Length bounds and output cap
 * @returns Array of simple cycles
 */
export function allCycles(input: GraphInput, options: AllCyclesOptions = {}): number[][] {
  const extracted = extractSquareAdjacency('allCycles', input);
  const { adj } = extracted;
  const n = adj.length;
  const directed = resolveDirected(extracted, options.directed, 'auto');

  const minLen = options.minCycleLength ?? 1;
  const maxLen = options.maxCycleLength ?? Infinity;
  assertGraphPositiveInt('allCycles', 'minCycleLength', minLen);
  if (maxLen !== Infinity) assertGraphPositiveInt('allCycles', 'maxCycleLength', maxLen);
  if (options.maxNumCycles !== undefined) {
    assertGraphNonNegativeInt('allCycles', 'maxNumCycles', options.maxNumCycles);
  }
  const hasExplicitCap = options.maxNumCycles !== undefined;
  const cap = options.maxNumCycles ?? DEFAULT_MAX_CYCLES;
  if (n === 0 || cap === 0 || minLen > maxLen) return [];

  const cycles: number[][] = [];
  const pushCycle = (cycle: number[]): boolean => {
    if (cycle.length < minLen || cycle.length > maxLen) return false;
    if (cycles.length >= cap) {
      if (!hasExplicitCap) {
        throw new RangeError(
          `allCycles: cycle count exceeded safety cap (${DEFAULT_MAX_CYCLES}); pass maxNumCycles or maxCycleLength`
        );
      }
      return true;
    }
    cycles.push(cycle);
    return hasExplicitCap && cycles.length >= cap;
  };

  // Self-loops
  if (minLen <= 1 && maxLen >= 1) {
    for (let u = 0; u < n; u++) {
      if (hasFiniteEdge(adj[u][u])) {
        if (pushCycle([u])) return cycles;
      }
    }
  }

  if (directed) {
    // Johnson's algorithm for directed simple cycles
    const out: number[][] = Array.from({ length: n }, () => []);
    for (let u = 0; u < n; u++) {
      for (let v = 0; v < n; v++) {
        if (u !== v && hasFiniteEdge(adj[u][v])) out[u].push(v);
      }
    }

    const blocked = new Uint8Array(n);
    const bMap: Set<number>[] = Array.from({ length: n }, () => new Set<number>());
    const stack: number[] = [];
    let stopped = false;

    const unblock = (u: number): void => {
      const q: number[] = [u];
      blocked[u] = 0;
      for (let h = 0; h < q.length; h++) {
        const cur = q[h];
        for (const w of bMap[cur]) {
          if (blocked[w]) {
            blocked[w] = 0;
            q.push(w);
          }
        }
        bMap[cur].clear();
      }
    };

    const circuit = (v: number, start: number): boolean => {
      let foundCycle = false;
      stack.push(v);
      blocked[v] = 1;

      for (const w of out[v]) {
        if (stopped) break;
        if (w < start) continue;
        if (w === start) {
          if (pushCycle(stack.slice())) {
            stopped = true;
            break;
          }
          foundCycle = true;
        } else if (!blocked[w] && stack.length < maxLen) {
          if (circuit(w, start)) {
            foundCycle = true;
          }
        }
      }

      if (foundCycle) {
        unblock(v);
      } else {
        for (const w of out[v]) {
          if (w >= start) bMap[w].add(v);
        }
      }
      stack.pop();
      return foundCycle;
    };

    for (let s = 0; s < n && !stopped; s++) {
      blocked.fill(0);
      for (let i = s; i < n; i++) bMap[i].clear();
      circuit(s, s);
    }
    return cycles;
  }

  // Undirected simple cycles
  // Handle parallel edges in multigraphs as length-2 cycles when allowed
  if (extracted.graph !== null && minLen <= 2 && maxLen >= 2) {
    const pairCounts = new Map<string, number>();
    for (const e of extracted.graph.edges) {
      if (e.from === e.to) continue;
      const a = Math.min(e.from, e.to);
      const b = Math.max(e.from, e.to);
      const key = `${a}:${b}`;
      pairCounts.set(key, (pairCounts.get(key) ?? 0) + 1);
    }
    for (const [key, count] of pairCounts) {
      if (count >= 2) {
        const sep = key.indexOf(':');
        const a = Number(key.slice(0, sep));
        const b = Number(key.slice(sep + 1));
        if (pushCycle([a, b])) return cycles;
      }
    }
  }

  const nbrs: number[][] = Array.from({ length: n }, () => []);
  for (let u = 0; u < n; u++) {
    for (let v = u + 1; v < n; v++) {
      if (hasFiniteEdge(adj[u][v]) || hasFiniteEdge(adj[v][u])) {
        nbrs[u].push(v);
        nbrs[v].push(u);
      }
    }
  }

  const visited = new Uint8Array(n);
  const path: number[] = [];
  let stopped = false;

  const dfsUndir = (start: number, u: number): void => {
    if (stopped) return;
    for (const v of nbrs[u]) {
      if (stopped) return;
      if (v < start) continue;
      if (v === start) {
        // Canonical undirected orientation: path[1] < path[path.length - 1]
        if (path.length >= 3 && path[1] < path[path.length - 1]) {
          if (pushCycle(path.slice())) stopped = true;
        }
      } else if (!visited[v] && path.length < maxLen) {
        visited[v] = 1;
        path.push(v);
        dfsUndir(start, v);
        path.pop();
        visited[v] = 0;
      }
    }
  };

  for (let s = 0; s < n && !stopped; s++) {
    visited[s] = 1;
    path.push(s);
    dfsUndir(s, s);
    path.pop();
    visited[s] = 0;
  }

  return cycles;
}

// =============================================================================
// allPaths (MATLAB `allpaths`)
// =============================================================================

/** Options for {@link allPaths}. */
export interface AllPathsOptions {
  /** Override directedness. */
  readonly directed?: boolean;
  /** Minimum path length in edges (default `0`). */
  readonly minPathLength?: number;
  /** Maximum path length in edges (default `Infinity`). */
  readonly maxPathLength?: number;
  /**
   * Maximum number of simple paths to return. When omitted, throws `RangeError`
   * if more than 50,000 simple paths exist.
   */
  readonly maxNumPaths?: number;
}

/**
 * Enumerate all simple paths from `source` to `target` (MATLAB `allpaths`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param source - Starting vertex index or name
 * @param target - Destination vertex index or name
 * @param options - Path-length bounds and output cap
 * @returns Array of simple paths (each a vertex index sequence starting at `source` and ending at `target`)
 */
export function allPaths(
  input: GraphInput,
  source: GraphNodeRef,
  target: GraphNodeRef,
  options: AllPathsOptions = {}
): number[][] {
  const extracted = extractSquareAdjacency('allPaths', input);
  const { adj } = extracted;
  const n = adj.length;
  const src =
    extracted.graph !== null
      ? resolveNodeIndex('allPaths', extracted.graph, source)
      : resolveNodeIndex('allPaths', n, source);
  const dst =
    extracted.graph !== null
      ? resolveNodeIndex('allPaths', extracted.graph, target)
      : resolveNodeIndex('allPaths', n, target);

  const directed = resolveDirected(extracted, options.directed, 'auto');
  const minLen = options.minPathLength ?? 0;
  const maxLen = options.maxPathLength ?? Infinity;
  assertGraphNonNegativeInt('allPaths', 'minPathLength', minLen);
  if (maxLen !== Infinity) assertGraphNonNegativeInt('allPaths', 'maxPathLength', maxLen);
  if (options.maxNumPaths !== undefined) {
    assertGraphNonNegativeInt('allPaths', 'maxNumPaths', options.maxNumPaths);
  }
  const hasExplicitCap = options.maxNumPaths !== undefined;
  const cap = options.maxNumPaths ?? DEFAULT_MAX_PATHS;
  if (cap === 0 || minLen > maxLen) return [];

  if (src === dst) {
    return minLen === 0 ? [[src]] : [];
  }

  const out: number[][] = Array.from({ length: n }, () => []);
  for (let u = 0; u < n; u++) {
    for (let v = 0; v < n; v++) {
      if (u === v) continue;
      if (
        directed ? hasFiniteEdge(adj[u][v]) : hasFiniteEdge(adj[u][v]) || hasFiniteEdge(adj[v][u])
      ) {
        out[u].push(v);
      }
    }
  }

  const paths: number[][] = [];
  const visited = new Uint8Array(n);
  const current: number[] = [src];
  visited[src] = 1;
  let stopped = false;

  const dfs = (u: number): void => {
    if (stopped) return;
    const edgeLen = current.length - 1;
    if (edgeLen >= maxLen) return;

    for (const v of out[u]) {
      if (stopped) return;
      if (visited[v]) continue;
      current.push(v);
      if (v === dst) {
        if (current.length - 1 >= minLen) {
          if (paths.length >= cap) {
            if (!hasExplicitCap) {
              throw new RangeError(
                `allPaths: path count exceeded safety cap (${DEFAULT_MAX_PATHS}); pass maxNumPaths or maxPathLength`
              );
            }
            stopped = true;
            current.pop();
            return;
          }
          paths.push(current.slice());
          if (hasExplicitCap && paths.length >= cap) stopped = true;
        }
      } else {
        visited[v] = 1;
        dfs(v);
        visited[v] = 0;
      }
      current.pop();
    }
  };

  dfs(src);
  return paths;
}

// =============================================================================
// findEulerianCycle (Hierholzer's algorithm, Mathematica `FindEulerianCycle`)
// =============================================================================

/**
 * Find an Eulerian cycle (a closed trail traversing every edge of the graph
 * exactly once) via Hierholzer's $O(V + E)$ algorithm (Mathematica `FindEulerianCycle`).
 *
 * Returns the vertex sequence `[v0, v1, ..., v_m]` with `v0 === v_m` (length
 * `|E| + 1`), or `[]` if the graph has no edges or is not Eulerian.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns Eulerian cycle vertex sequence, or `[]` if none exists
 */
export function findEulerianCycle(input: GraphInput): number[] {
  const g = asGraphObject('findEulerianCycle', input);
  const n = g.nodes.length;
  const m = g.edges.length;
  if (n === 0 || m === 0) return [];

  if (g.directed) {
    const inDeg = new Int32Array(n);
    const outDeg = new Int32Array(n);
    const adj: number[][] = Array.from({ length: n }, () => []);
    for (const e of g.edges) {
      outDeg[e.from]++;
      inDeg[e.to]++;
      adj[e.from].push(e.to);
    }
    let start = -1;
    for (let i = 0; i < n; i++) {
      if (inDeg[i] !== outDeg[i]) return [];
      if (start === -1 && outDeg[i] > 0) start = i;
    }
    if (start === -1) return [];
    // Sort neighbor lists so traversal is deterministic
    for (const list of adj) list.sort((a, b) => b - a); // pop() takes smallest

    const stack: number[] = [start];
    const circuit: number[] = [];
    while (stack.length > 0) {
      const u = stack[stack.length - 1];
      if (adj[u].length > 0) {
        stack.push(adj[u].pop()!);
      } else {
        circuit.push(stack.pop()!);
      }
    }
    circuit.reverse();
    return circuit.length === m + 1 ? circuit : [];
  }

  // Undirected Hierholzer
  const deg = new Int32Array(n);
  const adj: Array<Array<{ to: number; edgeIdx: number }>> = Array.from({ length: n }, () => []);
  for (let ei = 0; ei < m; ei++) {
    const e = g.edges[ei];
    deg[e.from]++;
    deg[e.to]++;
    adj[e.from].push({ to: e.to, edgeIdx: ei });
    if (e.from !== e.to) {
      adj[e.to].push({ to: e.from, edgeIdx: ei });
    }
  }

  let start = -1;
  for (let i = 0; i < n; i++) {
    if (deg[i] % 2 !== 0) return [];
    if (start === -1 && deg[i] > 0) start = i;
  }
  if (start === -1) return [];

  for (const list of adj) list.sort((a, b) => a.to - b.to || a.edgeIdx - b.edgeIdx);
  const edgeUsed = new Uint8Array(m);
  const cursor = new Int32Array(n);
  const stack: number[] = [start];
  const circuit: number[] = [];

  while (stack.length > 0) {
    const u = stack[stack.length - 1];
    const list = adj[u];
    while (cursor[u] < list.length && edgeUsed[list[cursor[u]].edgeIdx]) {
      cursor[u]++;
    }
    if (cursor[u] < list.length) {
      const { to, edgeIdx } = list[cursor[u]++];
      edgeUsed[edgeIdx] = 1;
      stack.push(to);
    } else {
      circuit.push(stack.pop()!);
    }
  }

  circuit.reverse();
  return circuit.length === m + 1 ? circuit : [];
}

// =============================================================================
// findHamiltonianCycle & isHamiltonianGraph
// =============================================================================

/** Options for {@link findHamiltonianCycle} and {@link isHamiltonianGraph}. */
export interface HamiltonianOptions {
  /** Override directedness. */
  readonly directed?: boolean;
  /** Maximum backtracking steps for `n > 20` (default `500_000`). */
  readonly maxSteps?: number;
}

/**
 * Find a Hamiltonian cycle visiting every vertex of the graph exactly once and
 * returning to the start (Mathematica `FindHamiltonianCycle`).
 *
 * Uses exact Held-Karp bitmask DP for `n <= 20` and Warnsdorff/MRV-ordered
 * backtracking with a step budget for `n > 20`. Returns `[v0, v1, ..., v_{n-1}, v0]`,
 * or `[]` if no Hamiltonian cycle exists.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Optional `{ directed, maxSteps }`
 * @returns Hamiltonian cycle vertex sequence, or `[]` if none exists
 */
export function findHamiltonianCycle(
  input: GraphInput,
  options: HamiltonianOptions = {}
): number[] {
  const extracted = extractSquareAdjacency('findHamiltonianCycle', input);
  const { adj } = extracted;
  const n = adj.length;
  const directed = resolveDirected(extracted, options.directed, 'auto');
  const maxSteps = options.maxSteps ?? DEFAULT_MAX_SEARCH_STEPS;
  assertGraphPositiveInt('findHamiltonianCycle', 'maxSteps', maxSteps);

  if (n === 0) return [];
  if (n === 1) {
    return hasFiniteEdge(adj[0][0]) ? [0, 0] : [];
  }

  // Build simple adjacency (excluding self-loops)
  const out: number[][] = Array.from({ length: n }, () => []);
  const inDeg = new Int32Array(n);
  const hasEdge: Uint8Array[] = Array.from({ length: n }, () => new Uint8Array(n));

  for (let u = 0; u < n; u++) {
    for (let v = 0; v < n; v++) {
      if (u === v) continue;
      const present = directed
        ? hasFiniteEdge(adj[u][v])
        : hasFiniteEdge(adj[u][v]) || hasFiniteEdge(adj[v][u]);
      if (present) {
        out[u].push(v);
        inDeg[v]++;
        hasEdge[u][v] = 1;
      }
    }
  }

  if (n === 2) {
    if (directed) {
      return hasEdge[0][1] && hasEdge[1][0] ? [0, 1, 0] : [];
    }
    // Undirected simple graph on 2 vertices has no Hamiltonian cycle unless multigraph has >= 2 parallel edges
    if (extracted.graph !== null) {
      let parallel = 0;
      for (const e of extracted.graph.edges) {
        if ((e.from === 0 && e.to === 1) || (e.from === 1 && e.to === 0)) parallel++;
      }
      return parallel >= 2 ? [0, 1, 0] : [];
    }
    return [];
  }

  // Fast necessary conditions
  if (!directed) {
    for (let i = 0; i < n; i++) {
      if (out[i].length < 2) return [];
    }
    const { nComponents } = csgraphConnectedComponents(adj, { directed: false });
    if (nComponents > 1) return [];
    const { cutVertices } = biconnectedComponents(adj);
    if (cutVertices.length > 0) return [];
  } else {
    for (let i = 0; i < n; i++) {
      if (out[i].length < 1 || inDeg[i] < 1) return [];
    }
    const { nComponents } = csgraphConnectedComponents(adj, {
      directed: true,
      connection: 'strong',
    });
    if (nComponents > 1) return [];
  }

  // Exact Held-Karp bitmask DP for n <= 20 (bitmask of vertices 1..n-1, anchored at 0)
  if (n <= 20) {
    const m = n - 1;
    const totalMasks = 1 << m;
    const outMask = new Int32Array(n);
    const inMask = new Int32Array(n);
    for (let u = 0; u < n; u++) {
      let om = 0;
      let im = 0;
      for (let v = 1; v < n; v++) {
        if (hasEdge[u][v]) om |= 1 << (v - 1);
        if (hasEdge[v][u]) im |= 1 << (v - 1);
      }
      outMask[u] = om;
      inMask[u] = im;
    }

    // dp[mask] = bitmask of vertices v in 1..n-1 reachable from 0 visiting exactly {0} U mask and ending at v
    const dp = new Int32Array(totalMasks);
    for (let v = 1; v < n; v++) {
      if (hasEdge[0][v]) {
        dp[1 << (v - 1)] |= 1 << (v - 1);
      }
    }

    const fullMask = totalMasks - 1;
    for (let mask = 1; mask < fullMask; mask++) {
      let ends = dp[mask];
      if (ends === 0) continue;
      const unvisited = fullMask ^ mask;
      while (ends !== 0) {
        const lsb = ends & -ends;
        ends ^= lsb;
        const uBit = 31 - Math.clz32(lsb);
        const u = uBit + 1;
        let nexts = outMask[u] & unvisited;
        while (nexts !== 0) {
          const nlsb = nexts & -nexts;
          nexts ^= nlsb;
          dp[mask | nlsb] |= nlsb;
        }
      }
    }

    const validLast = dp[fullMask] & inMask[0];
    if (validLast === 0) return [];

    // Reconstruct Hamiltonian cycle backwards
    const cycle = new Array<number>(n + 1);
    cycle[0] = 0;
    cycle[n] = 0;
    let curBit = 31 - Math.clz32(validLast & -validLast);
    let cur = curBit + 1;
    let mask = fullMask;
    for (let pos = n - 1; pos >= 1; pos--) {
      cycle[pos] = cur;
      const prevMask = mask ^ (1 << curBit);
      if (pos === 1) break;
      const prevCandidates = dp[prevMask] & inMask[cur];
      const pLsb = prevCandidates & -prevCandidates;
      curBit = 31 - Math.clz32(pLsb);
      cur = curBit + 1;
      mask = prevMask;
    }
    return cycle;
  }

  // n > 20 undirected fast-path: deterministic Posa rotation-extension heuristic
  // Finds Hamiltonian cycles in milliseconds on large Hamiltonian graphs (e.g. Buckyball C60, K_n).
  if (!directed) {
    const posaCycle = tryPosaHamiltonianCycle(n, out, hasEdge);
    if (posaCycle !== null) return posaCycle;
  }

  // n > 20: Warnsdorff / MRV backtracking with degree-2 dead-end & forced-move pruning
  const visited = new Uint8Array(n);
  const availDeg = new Int32Array(n);
  for (let i = 0; i < n; i++) availDeg[i] = out[i].length;
  const path = new Array<number>(n + 1);
  path[0] = 0;
  visited[0] = 1;
  for (let u = 0; u < n; u++) {
    if (hasEdge[u][0]) availDeg[u]--;
  }

  let steps = 0;
  let exceeded = false;

  const backtrack = (depth: number, u: number): boolean => {
    if (++steps > maxSteps) {
      exceeded = true;
      return false;
    }
    if (depth === n) {
      if (hasEdge[u][0]) {
        path[n] = 0;
        return true;
      }
      return false;
    }

    const cands: number[] = [];
    let forced = -1;
    let forcedCount = 0;
    for (const v of out[u]) {
      if (visited[v]) continue;
      cands.push(v);
      // In undirected graphs, if an unvisited neighbor v is not adjacent to 0 and has
      // only 1 remaining unvisited neighbor (availDeg[v] === 1), skipping v leaves it
      // with degree 1 (cannot be entered and exited), so v MUST be visited next.
      if (!directed && depth + 1 < n && !hasEdge[v][0] && availDeg[v] === 1) {
        forced = v;
        forcedCount++;
      }
    }
    if (cands.length === 0 || forcedCount > 1) return false;
    const orderedCands =
      forcedCount === 1 ? [forced] : cands.sort((a, b) => availDeg[a] - availDeg[b] || a - b);

    for (const v of orderedCands) {
      visited[v] = 1;
      path[depth] = v;
      const touched: number[] = [];
      let deadEnd = false;

      for (const w of out[v]) {
        if (!visited[w] && hasEdge[w][v]) {
          availDeg[w]--;
          touched.push(w);
          if (depth + 1 < n) {
            if (!directed) {
              // Every unvisited vertex w not adjacent to 0 or next endpoint v needs >= 2 unvisited neighbors
              const bonus = (hasEdge[w][0] ? 1 : 0) + (hasEdge[w][v] ? 1 : 0);
              if (availDeg[w] + bonus < 2 || availDeg[w] < (hasEdge[w][v] ? 0 : 1)) {
                deadEnd = true;
              }
            } else if (availDeg[w] === 0 && !hasEdge[w][0]) {
              deadEnd = true;
            }
          }
        }
      }

      if (!deadEnd && backtrack(depth + 1, v)) {
        return true;
      }

      for (const w of touched) availDeg[w]++;
      visited[v] = 0;
      if (exceeded) return false;
    }
    return false;
  };

  if (backtrack(1, 0)) return path;
  if (exceeded) {
    throw new RangeError(
      `findHamiltonianCycle: step cap (${maxSteps}) exceeded for n=${n}; pass a larger maxSteps`
    );
  }
  return [];
}

/**
 * Deterministic Posa rotation-extension search for undirected Hamiltonian cycles
 * (Ham algorithm). Returns a verified `[v0, ..., v_{n-1}, v0]` cycle or `null`
 * if the rotation budget does not close one (caller falls back to exact search).
 */
function tryPosaHamiltonianCycle(
  n: number,
  out: readonly (readonly number[])[],
  hasEdge: readonly Uint8Array[]
): number[] | null {
  let rngState = 0x9e3779b9;
  const nextRand = (): number => {
    rngState = (rngState + 0x6d2b79f5) | 0;
    let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const maxRestarts = 12;
  const maxRotations = 40 * n;

  for (let attempt = 0; attempt < maxRestarts; attempt++) {
    const start = attempt % n;
    const path: number[] = [start];
    const onPath = new Uint8Array(n);
    const pos = new Int32Array(n).fill(-1);
    onPath[start] = 1;
    pos[start] = 0;

    const reverseSuffix = (fromIdx: number): void => {
      let l = fromIdx;
      let r = path.length - 1;
      while (l < r) {
        const tmp = path[l];
        path[l] = path[r];
        path[r] = tmp;
        pos[path[l]] = l;
        pos[path[r]] = r;
        l++;
        r--;
      }
    };

    const reverseAll = (): void => reverseSuffix(0);

    for (let rot = 0; rot < maxRotations; rot++) {
      // Greedily extend from either end whenever possible
      let extended = true;
      while (extended && path.length < n) {
        extended = false;
        const tail = path[path.length - 1];
        const unvisTail = out[tail].filter((w) => !onPath[w]);
        if (unvisTail.length > 0) {
          // Pick unvisited neighbor with fewest unvisited neighbors (Warnsdorff) with random tie-break
          let bestW = unvisTail[0];
          let bestScore = Infinity;
          for (const w of unvisTail) {
            let deg = 0;
            for (const z of out[w]) if (!onPath[z]) deg++;
            const score = deg + nextRand() * 0.5;
            if (score < bestScore) {
              bestScore = score;
              bestW = w;
            }
          }
          pos[bestW] = path.length;
          onPath[bestW] = 1;
          path.push(bestW);
          extended = true;
          continue;
        }
        const head = path[0];
        if (out[head].some((w) => !onPath[w])) {
          reverseAll();
          extended = true;
        }
      }

      // Check if full path closes into a Hamiltonian cycle
      if (path.length === n && hasEdge[path[n - 1]][path[0]]) {
        return [...path, path[0]];
      }

      // If path forms a cycle of length < n, break it at a vertex adjacent to an unvisited vertex
      if (path.length < n && hasEdge[path[path.length - 1]][path[0]]) {
        let broke = false;
        for (let i = 0; i < path.length; i++) {
          const v = path[i];
          const w = out[v].find((z) => !onPath[z]);
          if (w !== undefined) {
            // Rotate cycle so v is at the end, then append w
            const rotated = [...path.slice(i + 1), ...path.slice(0, i + 1)];
            for (let idx = 0; idx < rotated.length; idx++) {
              path[idx] = rotated[idx];
              pos[path[idx]] = idx;
            }
            pos[w] = path.length;
            onPath[w] = 1;
            path.push(w);
            broke = true;
            break;
          }
        }
        if (broke) continue;
      }

      // Posa rotation from the tail (occasionally flip path first to diversify)
      if (nextRand() < 0.3) reverseAll();
      const tail = path[path.length - 1];
      const pivots: number[] = [];
      for (const nbr of out[tail]) {
        const pi = pos[nbr];
        if (pi >= 0 && pi < path.length - 2) {
          pivots.push(pi);
        }
      }
      if (pivots.length === 0) break;

      // Prefer a pivot whose new endpoint `path[pi + 1]` closes the cycle or has unvisited neighbors
      let chosenPi = pivots[Math.floor(nextRand() * pivots.length)];
      for (const pi of pivots) {
        const newEnd = path[pi + 1];
        if (path.length === n && hasEdge[newEnd][path[0]]) {
          chosenPi = pi;
          break;
        }
        if (path.length < n && out[newEnd].some((z) => !onPath[z])) {
          chosenPi = pi;
          break;
        }
      }
      reverseSuffix(chosenPi + 1);
    }
  }
  return null;
}

/**
 * Test whether a graph contains a Hamiltonian cycle (Mathematica `HamiltonianGraphQ`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Optional `{ directed, maxSteps }`
 * @returns `true` if a Hamiltonian cycle exists
 */
export function isHamiltonianGraph(input: GraphInput, options: HamiltonianOptions = {}): boolean {
  return findHamiltonianCycle(input, options).length > 0;
}

// =============================================================================
// findIndependentVertexSet & findVertexCover (exact branch-and-bound)
// =============================================================================

/** Options for {@link findIndependentVertexSet} and {@link findVertexCover}. */
export interface CombinatorialSearchOptions {
  /** Maximum recursive search steps before throwing `RangeError` (default `500_000`). */
  readonly maxSteps?: number;
}

/**
 * Exact maximum clique on an undirected graph given by adjacency bitsets
 * (Tomita-style greedy coloring upper bound + branch-and-bound).
 */
function maxCliqueExact(
  n: number,
  adj: readonly Uint8Array[],
  maxSteps: number,
  fnName: string
): number[] {
  if (n === 0) return [];
  let best: number[] = [];
  let steps = 0;

  const current: number[] = [];

  const expand = (candidates: number[]): void => {
    if (++steps > maxSteps) {
      throw new RangeError(
        `${fnName}: search budget (${maxSteps}) exceeded for n=${n}; pass a larger maxSteps`
      );
    }
    if (candidates.length === 0) {
      if (current.length > best.length) best = current.slice();
      return;
    }

    // Greedy sequential coloring of `candidates` to compute upper-bound color numbers
    const colorClasses: number[][] = [];
    const ordered: number[] = [];
    const colorOf: number[] = [];

    for (const v of candidates) {
      let placed = false;
      for (let c = 0; c < colorClasses.length; c++) {
        const cls = colorClasses[c];
        let conflict = false;
        for (const u of cls) {
          if (adj[v][u]) {
            conflict = true;
            break;
          }
        }
        if (!conflict) {
          cls.push(v);
          placed = true;
          break;
        }
      }
      if (!placed) colorClasses.push([v]);
    }

    for (let c = 0; c < colorClasses.length; c++) {
      for (const v of colorClasses[c]) {
        ordered.push(v);
        colorOf.push(c + 1);
      }
    }

    for (let i = ordered.length - 1; i >= 0; i--) {
      if (current.length + colorOf[i] <= best.length) return;
      const v = ordered[i];
      current.push(v);
      const nextCands: number[] = [];
      for (let j = 0; j < i; j++) {
        const u = ordered[j];
        if (adj[v][u]) nextCands.push(u);
      }
      if (nextCands.length === 0) {
        if (current.length > best.length) best = current.slice();
      } else if (current.length + nextCands.length > best.length) {
        expand(nextCands);
      }
      current.pop();
    }
  };

  // Order initial candidates by descending degree in complement graph
  const deg = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    let d = 0;
    for (let j = 0; j < n; j++) if (adj[i][j]) d++;
    deg[i] = d;
  }
  const initial = Array.from({ length: n }, (_, i) => i).sort((a, b) => deg[b] - deg[a] || a - b);
  expand(initial);
  return best.sort((a, b) => a - b);
}

/**
 * Find a maximum independent vertex set (largest subset of pairwise
 * non-adjacent vertices) (Mathematica `FindIndependentVertexSet`).
 *
 * Uses exact branch-and-bound with greedy coloring bounds on the complement
 * graph.
 *
 * @param input - Graph object or square adjacency matrix (undirected reading)
 * @param options - Optional `{ maxSteps }`
 * @returns Ascending vertex indices of a maximum independent set
 */
export function findIndependentVertexSet(
  input: GraphInput,
  options: CombinatorialSearchOptions = {}
): number[] {
  const { adj } = extractSquareAdjacency('findIndependentVertexSet', input);
  const n = adj.length;
  const maxSteps = options.maxSteps ?? DEFAULT_MAX_SEARCH_STEPS;
  assertGraphPositiveInt('findIndependentVertexSet', 'maxSteps', maxSteps);
  if (n === 0) return [];

  // Complement adjacency matrix (undirected, loopless)
  const comp: Uint8Array[] = Array.from({ length: n }, () => new Uint8Array(n));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (!hasFiniteEdge(adj[i][j]) && !hasFiniteEdge(adj[j][i])) {
        comp[i][j] = 1;
        comp[j][i] = 1;
      }
    }
  }
  return maxCliqueExact(n, comp, maxSteps, 'findIndependentVertexSet');
}

/**
 * Find a minimum vertex cover (smallest vertex subset touching every edge)
 * (Mathematica `FindVertexCover`).
 *
 * Vertices with self-loops are included unconditionally; on the remaining
 * loopless subgraph, takes the exact complement of a maximum independent set
 * (Gallai's theorem).
 *
 * @param input - Graph object or square adjacency matrix (undirected reading)
 * @param options - Optional `{ maxSteps }`
 * @returns Ascending vertex indices of a minimum vertex cover
 */
export function findVertexCover(
  input: GraphInput,
  options: CombinatorialSearchOptions = {}
): number[] {
  const { adj } = extractSquareAdjacency('findVertexCover', input);
  const n = adj.length;
  const maxSteps = options.maxSteps ?? DEFAULT_MAX_SEARCH_STEPS;
  assertGraphPositiveInt('findVertexCover', 'maxSteps', maxSteps);
  if (n === 0) return [];

  const forcedCover = new Set<number>();
  const remaining: number[] = [];
  for (let i = 0; i < n; i++) {
    if (hasFiniteEdge(adj[i][i])) {
      forcedCover.add(i);
    } else {
      remaining.push(i);
    }
  }

  const m = remaining.length;
  const comp: Uint8Array[] = Array.from({ length: m }, () => new Uint8Array(m));
  for (let a = 0; a < m; a++) {
    const u = remaining[a];
    for (let b = a + 1; b < m; b++) {
      const v = remaining[b];
      if (!hasFiniteEdge(adj[u][v]) && !hasFiniteEdge(adj[v][u])) {
        comp[a][b] = 1;
        comp[b][a] = 1;
      }
    }
  }

  const maxIndepLocal = new Set(maxCliqueExact(m, comp, maxSteps, 'findVertexCover'));
  const cover: number[] = [...forcedCover];
  for (let a = 0; a < m; a++) {
    if (!maxIndepLocal.has(a)) cover.push(remaining[a]);
  }
  return cover.sort((a, b) => a - b);
}

// =============================================================================
// canonicalGraph (individualization-refinement, Mathematica `CanonicalGraph`)
// =============================================================================

/** Options for {@link canonicalGraph}. */
export interface CanonicalGraphOptions {
  /** Maximum individualization search tree nodes before throwing `RangeError` (default `100_000`). */
  readonly maxSearchNodes?: number;
}

/**
 * Compute a canonical isomorphic form of a graph (Mathematica `CanonicalGraph`).
 *
 * Any two isomorphic unweighted graphs produce identical canonical adjacency
 * matrices. Uses McKay-style equitable partition refinement with prefix-pruned
 * individualization search.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Optional `{ maxSearchNodes }`
 * @returns Canonical {@link Graph} or {@link Digraph} isomorphic to `input`
 */
export function canonicalGraph(input: GraphInput, options: CanonicalGraphOptions = {}): Graph {
  const g = asGraphObject('canonicalGraph', input);
  const n = g.nodes.length;
  const maxNodes = options.maxSearchNodes ?? DEFAULT_MAX_CANONICAL_NODES;
  assertGraphPositiveInt('canonicalGraph', 'maxSearchNodes', maxNodes);

  if (n <= 1) return g.clone();

  const directed = g.directed;
  const adj = g.toAdjacency({ weighted: false });
  const A: Uint8Array[] = Array.from({ length: n }, (_, i) => {
    const row = new Uint8Array(n);
    for (let j = 0; j < n; j++) {
      if (hasFiniteEdge(adj[i][j])) row[j] = 1;
    }
    return row;
  });

  // Fast-path for empty or complete simple graphs (every permutation is identical)
  let edgeCount = 0;
  let hasLoop = false;
  for (let i = 0; i < n; i++) {
    if (A[i][i]) hasLoop = true;
    for (let j = directed ? 0 : i + 1; j < n; j++) {
      if (i !== j && A[i][j]) edgeCount++;
    }
  }
  const maxSimpleEdges = directed ? n * (n - 1) : (n * (n - 1)) / 2;
  if (!hasLoop && (edgeCount === 0 || edgeCount === maxSimpleEdges)) {
    const nodes: GraphNode[] = Array.from({ length: n }, (_, id) => ({ id }));
    const edges: GraphEdge[] = [];
    for (let i = 0; i < n; i++) {
      for (let j = directed ? 0 : i + 1; j < n; j++) {
        if (i !== j && A[i][j]) edges.push({ from: i, to: j, weight: 1 });
      }
    }
    return directed ? new Digraph(nodes, edges) : new Graph(nodes, edges, false);
  }

  // Equitable partition refinement (strictly isomorphism-invariant)
  const refine = (initial: number[][]): number[][] => {
    let cells = initial.map((c) => c.slice());
    let changed = true;
    while (changed) {
      changed = false;
      const nextCells: number[][] = [];
      for (const cell of cells) {
        if (cell.length <= 1) {
          nextCells.push(cell);
          continue;
        }
        const sigs = new Map<string, number[]>();
        for (const v of cell) {
          const parts: number[] = [A[v][v]];
          for (const target of cells) {
            let outCnt = 0;
            let inCnt = 0;
            for (const w of target) {
              if (A[v][w]) outCnt++;
              if (directed && A[w][v]) inCnt++;
            }
            parts.push(outCnt);
            if (directed) parts.push(inCnt);
          }
          const key = parts.join(',');
          const bucket = sigs.get(key);
          if (bucket) bucket.push(v);
          else sigs.set(key, [v]);
        }
        if (sigs.size > 1) {
          changed = true;
          const sortedKeys = [...sigs.keys()].sort();
          for (const k of sortedKeys) nextCells.push(sigs.get(k)!);
        } else {
          nextCells.push(cell);
        }
      }
      cells = nextCells;
    }
    return cells;
  };

  // Compare adjacency matrix under discrete permutation `perm` (new -> old)
  // Code order: row-major upper triangle (including diagonal) for undirected, or full n x n for directed
  let bestPerm: number[] | null = null;
  let searchNodes = 0;

  const comparePrefix = (permPrefix: readonly number[], k: number): number => {
    if (bestPerm === null) return 1;
    for (let i = 0; i < k; i++) {
      const ui = permPrefix[i];
      const bi = bestPerm[i];
      const startJ = directed ? 0 : i;
      for (let j = startJ; j < k; j++) {
        const aVal = A[ui][permPrefix[j]];
        const bVal = A[bi][bestPerm[j]];
        if (aVal !== bVal) return aVal - bVal;
      }
    }
    return 0;
  };

  const search = (rawCells: number[][]): void => {
    if (++searchNodes > maxNodes) {
      throw new RangeError(
        `canonicalGraph: search node cap (${maxNodes}) exceeded for n=${n}; pass a larger maxSearchNodes`
      );
    }
    const cells = refine(rawCells);

    // Count leading singleton cells for prefix pruning
    let prefixLen = 0;
    const prefix: number[] = [];
    while (prefixLen < cells.length && cells[prefixLen].length === 1) {
      prefix.push(cells[prefixLen][0]);
      prefixLen++;
    }

    if (prefixLen === n) {
      if (bestPerm === null || comparePrefix(prefix, n) > 0) {
        bestPerm = prefix.slice();
      }
      return;
    }

    if (bestPerm !== null && prefixLen >= 2) {
      const cmp = comparePrefix(prefix, prefixLen);
      if (cmp < 0) return; // strictly worse prefix: prune entire subtree
    }

    // Pick first non-singleton cell (smallest size > 1, ties broken by earliest index)
    let targetIdx = -1;
    let bestSize = Infinity;
    for (let i = prefixLen; i < cells.length; i++) {
      const sz = cells[i].length;
      if (sz > 1 && sz < bestSize) {
        bestSize = sz;
        targetIdx = i;
      }
    }

    const targetCell = cells[targetIdx];
    for (const chosen of targetCell) {
      const rest = targetCell.filter((v) => v !== chosen);
      const next = [...cells.slice(0, targetIdx), [chosen], rest, ...cells.slice(targetIdx + 1)];
      search(next);
    }
  };

  search([Array.from({ length: n }, (_, i) => i)]);

  const perm = bestPerm!;
  const nodes: GraphNode[] = Array.from({ length: n }, (_, id) => ({ id }));
  const edges: GraphEdge[] = [];
  for (let i = 0; i < n; i++) {
    const startJ = directed ? 0 : i;
    for (let j = startJ; j < n; j++) {
      if (A[perm[i]][perm[j]]) {
        edges.push({ from: i, to: j, weight: 1 });
      }
    }
  }
  return directed ? new Digraph(nodes, edges) : new Graph(nodes, edges, false);
}

// =============================================================================
// chromaticPolynomial (Mathematica `ChromaticPolynomial`)
// =============================================================================

function polyMul(a: readonly number[], b: readonly number[]): number[] {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    if (a[i] === 0) continue;
    for (let j = 0; j < b.length; j++) {
      out[i + j] += a[i] * b[j];
    }
  }
  return out;
}

function polySub(a: readonly number[], b: readonly number[]): number[] {
  const len = Math.max(a.length, b.length);
  const out = new Array<number>(len).fill(0);
  for (let i = 0; i < len; i++) {
    out[i] = (a[i] ?? 0) - (b[i] ?? 0);
  }
  while (out.length > 1 && out[out.length - 1] === 0) out.pop();
  return out;
}

function polyPowerBinomialMinus1(exp: number): number[] {
  // (k - 1)^exp in ascending powers of k
  let res = [1];
  const base = [-1, 1];
  for (let i = 0; i < exp; i++) {
    res = polyMul(res, base);
  }
  return res;
}

function fallingFactorialPoly(n: number): number[] {
  // k * (k - 1) * ... * (k - n + 1)
  let res = [1];
  for (let i = 0; i < n; i++) {
    res = polyMul(res, [-i, 1]);
  }
  return res;
}

function evalPolyAscending(coeffs: readonly number[], k: number): number {
  let acc = 0;
  for (let i = coeffs.length - 1; i >= 0; i--) {
    acc = acc * k + coeffs[i];
  }
  return acc;
}

function chromaticPolySimple(
  n: number,
  adj: readonly Uint8Array[],
  state: { steps: number; maxSteps: number }
): number[] {
  if (++state.steps > state.maxSteps) {
    throw new RangeError(
      `chromaticPolynomial: recursion budget (${state.maxSteps}) exceeded; graph is too large/dense`
    );
  }
  if (n === 0) return [1];

  // Count edges and degrees
  let m = 0;
  const deg = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (adj[i][j]) {
        m++;
        deg[i]++;
        deg[j]++;
      }
    }
  }

  // Base case: edgeless graph -> k^n
  if (m === 0) {
    const p = new Array<number>(n + 1).fill(0);
    p[n] = 1;
    return p;
  }

  // Base case: complete graph K_n -> k(k-1)...(k-n+1)
  if (m === (n * (n - 1)) / 2) {
    return fallingFactorialPoly(n);
  }

  // Factor disconnected components: P(G1 U G2, k) = P(G1, k) * P(G2, k)
  const visited = new Uint8Array(n);
  const comps: number[][] = [];
  for (let s = 0; s < n; s++) {
    if (visited[s]) continue;
    const comp: number[] = [s];
    visited[s] = 1;
    for (let h = 0; h < comp.length; h++) {
      const u = comp[h];
      for (let v = 0; v < n; v++) {
        if (adj[u][v] && !visited[v]) {
          visited[v] = 1;
          comp.push(v);
        }
      }
    }
    comps.push(comp);
  }

  if (comps.length > 1) {
    let prod = [1];
    for (const comp of comps) {
      const k = comp.length;
      const subAdj = Array.from({ length: k }, (_, a) => {
        const row = new Uint8Array(k);
        for (let b = 0; b < k; b++) row[b] = adj[comp[a]][comp[b]];
        return row;
      });
      prod = polyMul(prod, chromaticPolySimple(k, subAdj, state));
    }
    return prod;
  }

  // Connected component base cases:
  // Tree: m === n - 1 -> k * (k - 1)^(n - 1)
  if (m === n - 1) {
    const p = polyPowerBinomialMinus1(n - 1);
    return [0, ...p];
  }

  // Cycle C_n: every vertex has degree 2 -> (k - 1)^n + (-1)^n * (k - 1)
  if (m === n && deg.every((d) => d === 2)) {
    const p = polyPowerBinomialMinus1(n);
    const sign = n % 2 === 0 ? 1 : -1;
    p[0] += -sign;
    p[1] += sign;
    return p;
  }

  // Simplicial vertex elimination (covers all chordal graphs and leaves):
  // If N(v) is a clique of size d, P(G, k) = (k - d) * P(G - v, k)
  for (let v = 0; v < n; v++) {
    const nbrs: number[] = [];
    for (let u = 0; u < n; u++) if (adj[v][u]) nbrs.push(u);
    let isClique = true;
    for (let a = 0; a < nbrs.length && isClique; a++) {
      for (let b = a + 1; b < nbrs.length; b++) {
        if (!adj[nbrs[a]][nbrs[b]]) {
          isClique = false;
          break;
        }
      }
    }
    if (isClique) {
      const keep: number[] = [];
      for (let u = 0; u < n; u++) if (u !== v) keep.push(u);
      const sub = Array.from({ length: n - 1 }, (_, a) => {
        const row = new Uint8Array(n - 1);
        for (let b = 0; b < n - 1; b++) row[b] = adj[keep[a]][keep[b]];
        return row;
      });
      return polyMul([-nbrs.length, 1], chromaticPolySimple(n - 1, sub, state));
    }
  }

  // Deletion-contraction on an edge (u, v) maximizing deg[u] + deg[v]
  let bestU = -1;
  let bestV = -1;
  let bestScore = -1;
  for (let u = 0; u < n; u++) {
    for (let v = u + 1; v < n; v++) {
      if (adj[u][v]) {
        const score = deg[u] + deg[v];
        if (score > bestScore) {
          bestScore = score;
          bestU = u;
          bestV = v;
        }
      }
    }
  }

  // G - e
  const delAdj = adj.map((row) => new Uint8Array(row));
  delAdj[bestU][bestV] = 0;
  delAdj[bestV][bestU] = 0;

  // G / e (merge bestV into bestU and remove bestV)
  const keep: number[] = [];
  for (let i = 0; i < n; i++) if (i !== bestV) keep.push(i);
  const newUIdx = keep.indexOf(bestU);
  const conAdj = Array.from({ length: n - 1 }, () => new Uint8Array(n - 1));
  for (let a = 0; a < n - 1; a++) {
    const oa = keep[a];
    for (let b = a + 1; b < n - 1; b++) {
      const ob = keep[b];
      let edge = adj[oa][ob];
      if (a === newUIdx && adj[bestV][ob]) edge = 1;
      if (b === newUIdx && adj[oa][bestV]) edge = 1;
      if (edge) {
        conAdj[a][b] = 1;
        conAdj[b][a] = 1;
      }
    }
  }

  const pDel = chromaticPolySimple(n, delAdj, state);
  const pCon = chromaticPolySimple(n - 1, conAdj, state);
  return polySub(pDel, pCon);
}

/**
 * Compute the chromatic polynomial $P(G, k)$ of a graph (Mathematica
 * `ChromaticPolynomial[g, k]`).
 *
 * When `k` is omitted, returns the exact polynomial coefficients in ascending
 * power order `[c_0, c_1, ..., c_n]` (compatible with MathTS `polyval`, where
 * `P(G, k) = sum_i c_i k^i`). When `k` is provided, evaluates and returns
 * $P(G, k)$ directly. A graph containing a self-loop has chromatic polynomial `0`.
 */
export function chromaticPolynomial(input: GraphInput): number[];
export function chromaticPolynomial(input: GraphInput, k: number): number;
export function chromaticPolynomial(input: GraphInput, k?: number): number[] | number {
  const { adj } = extractSquareAdjacency('chromaticPolynomial', input);
  const n = adj.length;

  // Self-loop makes any proper coloring impossible: P(G, k) = 0
  for (let i = 0; i < n; i++) {
    if (hasFiniteEdge(adj[i][i])) {
      return k === undefined ? [0] : Number.isNaN(k) ? Number.NaN : 0;
    }
  }

  const simple = Array.from({ length: n }, () => new Uint8Array(n));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (hasFiniteEdge(adj[i][j]) || hasFiniteEdge(adj[j][i])) {
        simple[i][j] = 1;
        simple[j][i] = 1;
      }
    }
  }

  const coeffs = chromaticPolySimple(n, simple, {
    steps: 0,
    maxSteps: DEFAULT_MAX_CHROMATIC_STEPS,
  });

  if (k !== undefined) {
    if (typeof k !== 'number') {
      throw new TypeError('chromaticPolynomial: k must be a number');
    }
    return evalPolyAscending(coeffs, k);
  }
  return coeffs;
}
