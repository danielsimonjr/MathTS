/**
 * Combinatorial graph search, cycles, partitioning, coloring, cohesive subgroups,
 * and algebraic polynomials for `#1660`:
 *
 * - `FindFundamentalCycles` (`findFundamentalCycles`)
 * - `EdgeCycleMatrix` (`edgeCycleMatrix`)
 * - `FindHamiltonianPath` (`findHamiltonianPath`)
 * - `FindMaximumCut` (`findMaximumCut`)
 * - `FindGraphPartition` (`findGraphPartition`)
 * - `EdgeChromaticNumber` (`edgeChromaticNumber`)
 * - `FindKPlex` (`findKPlex`), `FindKClub` (`findKClub`), `FindKClan` (`findKClan`)
 * - `FlowPolynomial` (`flowPolynomial`)
 *
 * @packageDocumentation
 */
import {
  p2AllPairsDistances,
  p2AssertIntInRange,
  p2NormalizeGraph,
  p2ResolveVertex,
  p2SimpleAdjLists,
  p2WeakComponents,
  type GraphP2Input,
  type GraphP2VertexRef,
} from './p2-core.js';

/** Result returned by {@link findMaximumCut}. */
export interface FindMaximumCutResult {
  /** Maximum cut weight (or edge count for unweighted graphs). */
  readonly value: number;
  /** Two-way vertex partition `[S, T]` achieving `value`. */
  readonly partition: [number[], number[]];
  /** Edges `[u, v]` crossing between `S` and `T`. */
  readonly cutEdges: Array<[number, number]>;
}

/** Options for {@link findMaximumCut}. */
export interface FindMaximumCutOptions {
  /** Require exact global optimum (`n <= 22`; throws `RangeError` if `true` and `n > 22`). Default: exact when `n <= 20`, local-search refinement otherwise. */
  readonly exact?: boolean;
}

/** Result returned by {@link findGraphPartition}. */
export interface FindGraphPartitionResult {
  /** `k` disjoint non-empty (when `n >= k`) sorted vertex partitions covering `0..n-1`. */
  readonly partitions: number[][];
  /** Total weight of edges whose endpoints lie in different parts. */
  readonly cutWeight: number;
}

/** Options for {@link findGraphPartition}. */
export interface FindGraphPartitionOptions {
  /** Target relative weights / sizes for the `k` parts (defaults to balanced equal sizes). */
  readonly partWeights?: readonly number[];
}

/** Options for cohesive subgroup search (`findKPlex`, `findKClub`, `findKClan`). */
export interface CohesiveSubgroupOptions {
  /** Maximum number of largest subgroups to return (default `1`). */
  readonly maxCount?: number;
}

/**
 * Compute a fundamental cycle basis of `input` from a BFS spanning forest, matching
 * Wolfram `FindFundamentalCycles[g]`.
 *
 * Every non-tree edge `(u, v)` induces one fundamental cycle consisting of `(u, v)`
 * together with the unique spanning-tree path between `u` and `v`. The basis has exact
 * cyclomatic number `|E| - |V| + c` (including self-loops and parallel edges).
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns Array of fundamental cycles, each represented as a list of edges `[u, v]`.
 */
export function findFundamentalCycles(input: GraphP2Input): Array<Array<[number, number]>> {
  const g = p2NormalizeGraph('findFundamentalCycles', input);
  const n = g.n;
  const m = g.edges.length;
  if (n === 0 || m === 0) return [];

  // Build undirected edge adjacency with edge indices so parallel edges & self-loops work!
  const inc: { to: number; edgeIdx: number }[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < m; i++) {
    const e = g.edges[i];
    if (e.from !== e.to) {
      inc[e.from].push({ to: e.to, edgeIdx: i });
      inc[e.to].push({ to: e.from, edgeIdx: i });
    }
  }

  const visited = new Uint8Array(n);
  const parent = new Int32Array(n).fill(-1);
  const depth = new Int32Array(n).fill(0);
  const isTreeEdge = new Uint8Array(m);

  for (let s = 0; s < n; s++) {
    if (visited[s]) continue;
    visited[s] = 1;
    const q: number[] = [s];
    let qh = 0;
    while (qh < q.length) {
      const u = q[qh++];
      for (const { to: v, edgeIdx } of inc[u]) {
        if (!visited[v]) {
          visited[v] = 1;
          parent[v] = u;
          depth[v] = depth[u] + 1;
          isTreeEdge[edgeIdx] = 1;
          q.push(v);
        }
      }
    }
  }

  const cycles: Array<Array<[number, number]>> = [];
  for (let i = 0; i < m; i++) {
    if (isTreeEdge[i]) continue;
    const e = g.edges[i];
    if (e.from === e.to) {
      cycles.push([[e.from, e.to]]);
      continue;
    }
    // Walk up from `u = e.from` and `v = e.to` to their LCA in the spanning tree.
    let u = e.from;
    let v = e.to;
    const pathU: number[] = [u];
    const pathV: number[] = [v];
    while (depth[u] > depth[v]) {
      u = parent[u];
      pathU.push(u);
    }
    while (depth[v] > depth[u]) {
      v = parent[v];
      pathV.push(v);
    }
    while (u !== v) {
      u = parent[u];
      v = parent[v];
      pathU.push(u);
      pathV.push(v);
    }
    pathV.pop(); // drop duplicate LCA
    pathV.reverse();
    const verts = [...pathU, ...pathV]; // e.from -> ... -> lca -> ... -> e.to
    const cyc: Array<[number, number]> = [];
    for (let k = 0; k + 1 < verts.length; k++) {
      cyc.push([verts[k], verts[k + 1]]);
    }
    cyc.push([e.to, e.from]);
    cycles.push(cyc);
  }

  return cycles;
}

/**
 * Compute the fundamental edge-cycle incidence matrix of `input`, matching Wolfram
 * `EdgeCycleMatrix[g]`.
 *
 * Rows correspond to the fundamental cycles returned by {@link findFundamentalCycles},
 * and columns correspond to `edgeList(g)` (`0..|E|-1`).
 * - Undirected: `1` if edge `j` lies on cycle `i`, `0` otherwise (`B * C^T = 0 mod 2`).
 * - Directed: `+1` if cycle `i` traverses edge `j` in its forward direction, `-1` if reversed, `0` otherwise (`B * C^T = 0`).
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns `(m - n + c) x m` integer cycle matrix.
 */
export function edgeCycleMatrix(input: GraphP2Input): number[][] {
  const g = p2NormalizeGraph('edgeCycleMatrix', input);
  const n = g.n;
  const m = g.edges.length;
  if (n === 0 || m === 0) return [];

  // Re-run BFS spanning forest tracking exact tree edge index per vertex so parallel edges map cleanly!
  const inc: { to: number; edgeIdx: number }[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < m; i++) {
    const e = g.edges[i];
    if (e.from !== e.to) {
      inc[e.from].push({ to: e.to, edgeIdx: i });
      inc[e.to].push({ to: e.from, edgeIdx: i });
    }
  }
  const visited = new Uint8Array(n);
  const parent = new Int32Array(n).fill(-1);
  const parentEdge = new Int32Array(n).fill(-1);
  const depth = new Int32Array(n).fill(0);
  const isTreeEdge = new Uint8Array(m);

  for (let s = 0; s < n; s++) {
    if (visited[s]) continue;
    visited[s] = 1;
    const q: number[] = [s];
    let qh = 0;
    while (qh < q.length) {
      const u = q[qh++];
      for (const { to: v, edgeIdx } of inc[u]) {
        if (!visited[v]) {
          visited[v] = 1;
          parent[v] = u;
          parentEdge[v] = edgeIdx;
          depth[v] = depth[u] + 1;
          isTreeEdge[edgeIdx] = 1;
          q.push(v);
        }
      }
    }
  }

  const rows: number[][] = [];
  for (let i = 0; i < m; i++) {
    if (isTreeEdge[i]) continue;
    const row = new Array<number>(m).fill(0);
    const e = g.edges[i];
    row[i] = 1;
    if (e.from === e.to) {
      rows.push(row);
      continue;
    }
    // Walk from e.to -> lca -> e.from (closing the cycle started by chord e.from -> e.to).
    const markStep = (fromV: number, toV: number, edgeIdx: number): void => {
      if (!g.directed) {
        row[edgeIdx] = 1;
      } else {
        const te = g.edges[edgeIdx];
        row[edgeIdx] = te.from === fromV && te.to === toV ? 1 : -1;
      }
    };

    let u = e.to;
    let v = e.from;
    const upU: { fromV: number; toV: number; edgeIdx: number }[] = [];
    const upV: { fromV: number; toV: number; edgeIdx: number }[] = [];
    while (depth[u] > depth[v]) {
      upU.push({ fromV: u, toV: parent[u], edgeIdx: parentEdge[u] });
      u = parent[u];
    }
    while (depth[v] > depth[u]) {
      upV.push({ fromV: parent[v], toV: v, edgeIdx: parentEdge[v] });
      v = parent[v];
    }
    while (u !== v) {
      upU.push({ fromV: u, toV: parent[u], edgeIdx: parentEdge[u] });
      upV.push({ fromV: parent[v], toV: v, edgeIdx: parentEdge[v] });
      u = parent[u];
      v = parent[v];
    }
    for (const s of upU) markStep(s.fromV, s.toV, s.edgeIdx);
    for (let k = upV.length - 1; k >= 0; k--) {
      markStep(upV[k].fromV, upV[k].toV, upV[k].edgeIdx);
    }
    rows.push(row);
  }
  return rows;
}

/**
 * Find a Hamiltonian path visiting every vertex of `input` exactly once (optionally
 * constrained to start at `s` and/or end at `t`), matching Wolfram `FindHamiltonianPath[g, s?, t?]`.
 *
 * Uses exact Held-Karp bitmask DP for `n <= 20` and Warnsdorff-ordered backtracking up to
 * `n <= 24`. Returns `[]` if no Hamiltonian path exists.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param s - Optional fixed start vertex.
 * @param t - Optional fixed end vertex.
 * @returns Hamiltonian vertex sequence of length `n`, or `[]` if none exists.
 * @throws RangeError if `n > 24` (NP-complete size guard).
 */
export function findHamiltonianPath(
  input: GraphP2Input,
  s?: GraphP2VertexRef,
  t?: GraphP2VertexRef
): number[] {
  const g = p2NormalizeGraph('findHamiltonianPath', input);
  const n = g.n;
  if (n === 0) return [];
  if (n === 1) {
    if (s !== undefined) p2ResolveVertex('findHamiltonianPath', g, s, 's');
    if (t !== undefined) p2ResolveVertex('findHamiltonianPath', g, t, 't');
    return [0];
  }
  if (n > 24) {
    throw new RangeError(
      `findHamiltonianPath: vertex count (${n}) exceeds exact search guard (24)`
    );
  }

  const startFixed = s !== undefined ? p2ResolveVertex('findHamiltonianPath', g, s, 's') : -1;
  const endFixed = t !== undefined ? p2ResolveVertex('findHamiltonianPath', g, t, 't') : -1;
  if (startFixed !== -1 && startFixed === endFixed) return [];

  const adj = p2SimpleAdjLists(g);
  const adjMask = new Int32Array(n);
  for (let u = 0; u < n; u++) {
    let m = 0;
    for (const v of adj[u]) m |= 1 << v;
    adjMask[u] = m;
  }

  // Exact Held-Karp DP for n <= 18 (fast, deterministic, guaranteed exact).
  if (n <= 18) {
    const full = (1 << n) - 1;
    // dp[mask] is a bitmask of vertices v that can end a Hamiltonian path visiting `mask`.
    const dp = new Int32Array(1 << n);
    const starts = startFixed !== -1 ? [startFixed] : Array.from({ length: n }, (_, i) => i);
    for (const st of starts) dp[1 << st] = 1 << st;

    for (let mask = 1; mask < full; mask++) {
      let ends = dp[mask];
      if (ends === 0) continue;
      const unvisited = full ^ mask;
      while (ends !== 0) {
        const bit = ends & -ends;
        const u = 31 - Math.clz32(bit);
        ends ^= bit;
        let nexts = adjMask[u] & unvisited;
        while (nexts !== 0) {
          const nbit = nexts & -nexts;
          dp[mask | nbit] |= nbit;
          nexts ^= nbit;
        }
      }
    }

    let finalEnds = dp[full];
    if (endFixed !== -1) finalEnds &= 1 << endFixed;
    if (finalEnds === 0) return [];

    // Reconstruct path backwards from the chosen final vertex.
    const endBit = finalEnds & -finalEnds;
    let cur = 31 - Math.clz32(endBit);
    let mask = full;
    const path = new Array<number>(n);
    path[n - 1] = cur;
    for (let pos = n - 2; pos >= 0; pos--) {
      const prevMask = mask ^ (1 << cur);
      const prevCandidates = dp[prevMask];
      let found = -1;
      for (let u = 0; u < n; u++) {
        if ((prevCandidates & (1 << u)) !== 0 && (adjMask[u] & (1 << cur)) !== 0) {
          found = u;
          break;
        }
      }
      path[pos] = found;
      cur = found;
      mask = prevMask;
    }
    return path;
  }

  // Warnsdorff-ordered backtracking for 19 <= n <= 24.
  const visited = new Uint8Array(n);
  const path = new Array<number>(n);
  const starts =
    startFixed !== -1
      ? [startFixed]
      : Array.from({ length: n }, (_, i) => i).sort((a, b) => adj[a].length - adj[b].length);

  const dfs = (u: number, depth: number): boolean => {
    if (depth === n - 1) {
      return endFixed === -1 || u === endFixed;
    }
    const nbrs: number[] = [];
    for (const v of adj[u]) {
      if (!visited[v]) {
        if (v === endFixed && depth + 1 < n - 1) continue;
        nbrs.push(v);
      }
    }
    // Sort by fewest onward unvisited neighbors (Warnsdorff heuristic).
    nbrs.sort((a, b) => {
      let ca = 0;
      let cb = 0;
      for (const x of adj[a]) if (!visited[x]) ca++;
      for (const x of adj[b]) if (!visited[x]) cb++;
      return ca - cb;
    });
    for (const v of nbrs) {
      visited[v] = 1;
      path[depth + 1] = v;
      if (dfs(v, depth + 1)) return true;
      visited[v] = 0;
    }
    return false;
  };

  for (const st of starts) {
    visited.fill(0);
    visited[st] = 1;
    path[0] = st;
    if (dfs(st, 0)) return path.slice();
  }
  return [];
}

/**
 * Compute a maximum cut `(S, T)` maximizing the total weight of edges with one endpoint
 * in `S` and one endpoint in `T`, matching Wolfram `FindMaximumCut[g]`.
 *
 * Uses exact Gray-code bitmask enumeration for `n <= 20` (fixing vertex `0 in S` by
 * symmetry -> `2^{n-1}` states in `O(1)` incremental update per step!), and deterministic
 * multi-start 1-flip local search for larger graphs (`n > 20`).
 *
 * @param input - Graph object or square adjacency matrix.
 * @param options - Optional `{ exact?: boolean }`.
 * @returns A {@link FindMaximumCutResult} `{ value, partition, cutEdges }`.
 * @throws RangeError if `options.exact === true` and `n > 22`.
 */
export function findMaximumCut(
  input: GraphP2Input,
  options: FindMaximumCutOptions = {}
): FindMaximumCutResult {
  const g = p2NormalizeGraph('findMaximumCut', input);
  const n = g.n;
  if (n <= 1) {
    return { value: 0, partition: [n === 1 ? [0] : [], []], cutEdges: [] };
  }
  const wantExact = options.exact ?? n <= 20;
  if (wantExact && n > 22) {
    throw new RangeError(`findMaximumCut: exact mode supports at most 22 vertices (got ${n})`);
  }

  // Symmetrized weight matrix (ignoring self-loops).
  const W: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const e of g.edges) {
    if (e.from === e.to) continue;
    W[e.from][e.to] += e.weight;
    W[e.to][e.from] += e.weight;
  }

  const side = new Uint8Array(n); // 0 = S, 1 = T; fix vertex 0 in S.
  let bestVal = -Infinity;
  let bestSide = new Uint8Array(n);

  if (wantExact) {
    // Exact Gray-code scan over bits 1..n-1 (2^{n-1} states, O(n) delta per flip).
    const mBits = n - 1;
    const totalStates = 1 << mBits;
    let curVal = 0;
    bestVal = 0;
    bestSide = side.slice();

    let prevGray = 0;
    for (let step = 1; step < totalStates; step++) {
      const gray = step ^ (step >> 1);
      const diff = gray ^ prevGray;
      const bitIdx = 31 - Math.clz32(diff);
      const v = bitIdx + 1;
      const oldS = side[v];
      const newS = oldS ^ 1;
      side[v] = newS;
      const row = W[v];
      let delta = 0;
      for (let u = 0; u < n; u++) {
        const wuv = row[u];
        if (wuv === 0) continue;
        delta += side[u] === newS ? -wuv : wuv;
      }
      curVal += delta;
      if (curVal > bestVal) {
        bestVal = curVal;
        bestSide = side.slice();
      }
      prevGray = gray;
    }
  } else {
    // Deterministic multi-start greedy + 1-flip local search.
    const evalCut = (assign: Uint8Array): number => {
      let val = 0;
      for (let u = 0; u < n; u++) {
        for (let v = u + 1; v < n; v++) {
          if (assign[u] !== assign[v]) val += W[u][v];
        }
      }
      return val;
    };

    const seeds = Math.min(16, n);
    for (let trial = 0; trial < seeds; trial++) {
      const assign = new Uint8Array(n);
      let st = ((trial + 1) * 2654435761) >>> 0;
      for (let i = 1; i < n; i++) {
        st = (Math.imul(st, 1664525) + 1013904223) >>> 0;
        assign[i] = (st >>> 31) & 1;
      }
      let cur = evalCut(assign);
      let improved = true;
      while (improved) {
        improved = false;
        for (let v = 1; v < n; v++) {
          let delta = 0;
          const row = W[v];
          for (let u = 0; u < n; u++) {
            if (row[u] !== 0) delta += assign[u] === assign[v] ? row[u] : -row[u];
          }
          if (delta > 1e-12) {
            assign[v] ^= 1;
            cur += delta;
            improved = true;
          }
        }
      }
      if (cur > bestVal) {
        bestVal = cur;
        bestSide = assign.slice();
      }
    }
  }

  const partS: number[] = [];
  const partT: number[] = [];
  for (let i = 0; i < n; i++) {
    if (bestSide[i] === 0) partS.push(i);
    else partT.push(i);
  }
  const cutEdges: Array<[number, number]> = [];
  for (const e of g.edges) {
    if (e.from !== e.to && bestSide[e.from] !== bestSide[e.to]) {
      cutEdges.push([e.from, e.to]);
    }
  }
  return { value: bestVal, partition: [partS, partT], cutEdges };
}

/**
 * Partition the vertices of `input` into `k` balanced parts (or parts with target sizes/weights)
 * minimizing cut edge weight, matching Wolfram `FindGraphPartition[g, k?]` and
 * `FindGraphPartition[g, {n1, n2, ...}]`.
 *
 * Uses exact balanced enumeration for small 2-way partitions (`n <= 16, k === 2`) and
 * Kernighan-Lin swap refinement initialized from Fiedler / BFS ordering for general `(n, k)`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param k - Number of partitions (`1 <= k <= max(1, n)`, default `2`) or array of positive target part sizes/weights.
 * @param options - Optional `{ partWeights? }`.
 * @returns A {@link FindGraphPartitionResult} `{ partitions, cutWeight }`.
 */
export function findGraphPartition(
  input: GraphP2Input,
  k: number | readonly number[] = 2,
  options: FindGraphPartitionOptions = {}
): FindGraphPartitionResult {
  const g = p2NormalizeGraph('findGraphPartition', input);
  const n = g.n;
  const effectiveWeights = Array.isArray(k) ? k : options.partWeights;
  const kCount = Array.isArray(k) ? k.length : k;
  const kk = p2AssertIntInRange('findGraphPartition', 'k', kCount, 1, Math.max(1, n));
  if (n === 0) return { partitions: [], cutWeight: 0 };
  if (kk === 1) {
    return { partitions: [Array.from({ length: n }, (_, i) => i)], cutWeight: 0 };
  }

  // Target sizes per part.
  const sizes = new Array<number>(kk).fill(0);
  if (effectiveWeights !== undefined) {
    if (!Array.isArray(effectiveWeights) || effectiveWeights.length !== kk) {
      throw new RangeError(`findGraphPartition: partWeights must have length ${kk}`);
    }
    let wSum = 0;
    for (let i = 0; i < kk; i++) {
      const w = effectiveWeights[i];
      if (typeof w !== 'number' || !Number.isFinite(w) || w <= 0) {
        throw new RangeError(
          'findGraphPartition: partWeights entries must be positive finite numbers'
        );
      }
      wSum += w;
    }
    let assigned = 0;
    for (let i = 0; i < kk; i++) {
      sizes[i] = Math.max(1, Math.floor((n * effectiveWeights[i]) / wSum));
      assigned += sizes[i];
    }
    while (assigned < n) {
      let bestI = 0;
      for (let i = 1; i < kk; i++) if (sizes[i] < sizes[bestI]) bestI = i;
      sizes[bestI]++;
      assigned++;
    }
    while (assigned > n) {
      let bestI = 0;
      for (let i = 1; i < kk; i++) if (sizes[i] > sizes[bestI]) bestI = i;
      sizes[bestI]--;
      assigned--;
    }
  } else {
    const base = Math.floor(n / kk);
    const rem = n % kk;
    for (let i = 0; i < kk; i++) sizes[i] = base + (i < rem ? 1 : 0);
  }

  const W: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const e of g.edges) {
    if (e.from === e.to) continue;
    W[e.from][e.to] += e.weight;
    W[e.to][e.from] += e.weight;
  }

  const computeCut = (partOf: Int32Array): number => {
    let c = 0;
    for (let u = 0; u < n; u++) {
      for (let v = u + 1; v < n; v++) {
        if (partOf[u] !== partOf[v]) c += W[u][v];
      }
    }
    return c;
  };

  let bestPart = new Int32Array(n);
  let bestCut = Infinity;

  // Exact optimal balanced bisection when k === 2 and n <= 16.
  if (kk === 2 && n <= 16) {
    const targetA = sizes[0];
    const partOf = new Int32Array(n).fill(1);
    const choose = (idx: number, left: number): void => {
      if (left === 0) {
        const c = computeCut(partOf);
        if (c < bestCut) {
          bestCut = c;
          bestPart = partOf.slice();
        }
        return;
      }
      if (n - idx < left) return;
      partOf[idx] = 0;
      choose(idx + 1, left - 1);
      partOf[idx] = 1;
      choose(idx + 1, left);
    };
    choose(0, targetA);
  } else {
    // BFS ordering initialization + pairwise Kernighan-Lin swap refinement.
    const adj = p2SimpleAdjLists(g, true);
    const seen = new Uint8Array(n);
    const bfsOrder: number[] = [];
    for (let s = 0; s < n; s++) {
      if (seen[s]) continue;
      seen[s] = 1;
      const q: number[] = [s];
      let qh = 0;
      while (qh < q.length) {
        const u = q[qh++];
        bfsOrder.push(u);
        for (const v of adj[u]) {
          if (!seen[v]) {
            seen[v] = 1;
            q.push(v);
          }
        }
      }
    }
    const partOf = new Int32Array(n);
    let cursor = 0;
    for (let p = 0; p < kk; p++) {
      for (let c = 0; c < sizes[p]; c++) {
        partOf[bfsOrder[cursor++]] = p;
      }
    }
    // Greedy pairwise swap hill-climbing preserving exact part sizes.
    for (let pass = 0; pass < 50; pass++) {
      let bestGain = 1e-12;
      let swapU = -1;
      let swapV = -1;
      for (let u = 0; u < n; u++) {
        for (let v = u + 1; v < n; v++) {
          if (partOf[u] === partOf[v]) continue;
          const pu = partOf[u];
          const pv = partOf[v];
          let gain = 0;
          for (let w = 0; w < n; w++) {
            if (w === u || w === v) continue;
            if (W[u][w] !== 0) {
              if (partOf[w] === pv) gain += W[u][w];
              else if (partOf[w] === pu) gain -= W[u][w];
            }
            if (W[v][w] !== 0) {
              if (partOf[w] === pu) gain += W[v][w];
              else if (partOf[w] === pv) gain -= W[v][w];
            }
          }
          if (gain > bestGain) {
            bestGain = gain;
            swapU = u;
            swapV = v;
          }
        }
      }
      if (swapU === -1) break;
      const tmp = partOf[swapU];
      partOf[swapU] = partOf[swapV];
      partOf[swapV] = tmp;
    }
    bestPart = partOf;
    bestCut = computeCut(partOf);
  }

  const partitions: number[][] = Array.from({ length: kk }, () => []);
  for (let v = 0; v < n; v++) partitions[bestPart[v]].push(v);
  partitions.sort((a, b) => a[0] - b[0]);
  return { partitions, cutWeight: bestCut };
}

/**
 * Compute the exact edge chromatic number (chromatic index `chi'(G)`) of an undirected
 * graph, matching Wolfram `EdgeChromaticNumber[g]`.
 *
 * Uses König's theorem (`chi'(G) = Delta(G)`) in `O(V + E)` for bipartite graphs,
 * overfullness screening, and exact backtracking over Vizing's `{Delta, Delta + 1}`
 * range for non-bipartite simple graphs (and exact search for multigraphs).
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns Exact chromatic index `chi'(G)` (`0` when `|E| === 0`).
 * @throws RangeError if a self-loop is present or non-bipartite graph exceeds search guard (`|E| > 45`).
 */
export function edgeChromaticNumber(input: GraphP2Input): number {
  const g = p2NormalizeGraph('edgeChromaticNumber', input);
  const n = g.n;
  const m = g.edges.length;
  if (m === 0) return 0;

  const deg = new Int32Array(n);
  let isMultigraph = false;
  const seenPairs = new Set<string>();
  const edgeList: [number, number][] = [];

  for (let i = 0; i < m; i++) {
    const e = g.edges[i];
    if (e.from === e.to) {
      throw new RangeError('edgeChromaticNumber: self-loops cannot be properly edge-colored');
    }
    const u = e.from < e.to ? e.from : e.to;
    const v = e.from < e.to ? e.to : e.from;
    const key = `${u}:${v}`;
    if (seenPairs.has(key)) isMultigraph = true;
    else seenPairs.add(key);
    deg[u]++;
    deg[v]++;
    edgeList.push([u, v]);
  }

  let delta = 0;
  for (let i = 0; i < n; i++) if (deg[i] > delta) delta = deg[i];

  // Check bipartiteness -> König's line coloring theorem (exact even for multigraphs!): chi'(G) = Delta(G).
  const adj = p2SimpleAdjLists(g, true);
  const side = new Int8Array(n).fill(-1);
  let isBipartite = true;
  for (let s = 0; s < n && isBipartite; s++) {
    if (side[s] !== -1) continue;
    side[s] = 0;
    const q: number[] = [s];
    let qh = 0;
    while (qh < q.length && isBipartite) {
      const u = q[qh++];
      for (const v of adj[u]) {
        if (side[v] === -1) {
          side[v] = side[u] ^ 1;
          q.push(v);
        } else if (side[v] === side[u]) {
          isBipartite = false;
          break;
        }
      }
    }
  }
  if (isBipartite) return delta;

  // Overfull simple-graph shortcut: if m > delta * floor(n / 2), Class 2 => delta + 1.
  if (!isMultigraph && m > delta * Math.floor(n / 2)) {
    return delta + 1;
  }

  if (m > 45) {
    throw new RangeError(
      `edgeChromaticNumber: non-bipartite edge count (${m}) exceeds exact backtracking guard (45)`
    );
  }

  // Exact k-edge-colorability test via MRV backtracking with bitmask color availability.
  const canColorWith = (kColors: number): boolean => {
    const usedAt = new Uint32Array(n); // supports up to 31 colors directly; fallback to boolean array otherwise
    const useBitmask = kColors <= 31;
    const usedMat = useBitmask ? null : Array.from({ length: n }, () => new Uint8Array(kColors));
    const colored = new Uint8Array(m);
    const fullMask = useBitmask ? ((1 << kColors) - 1) >>> 0 : 0;

    // Order edges by sum of endpoint degrees descending (and break symmetry on first edge -> color 0).
    const edgeOrder = Array.from({ length: m }, (_, i) => i).sort(
      (a, b) =>
        deg[edgeList[b][0]] + deg[edgeList[b][1]] - (deg[edgeList[a][0]] + deg[edgeList[a][1]])
    );

    const backtrack = (placed: number): boolean => {
      if (placed === m) return true;
      // Pick uncolored edge with fewest available colors (MRV).
      let bestEdge = -1;
      let bestCount = kColors + 1;
      let bestAvail = 0;
      for (let idx = 0; idx < m; idx++) {
        const ei = edgeOrder[idx];
        if (colored[ei]) continue;
        const [u, v] = edgeList[ei];
        if (useBitmask) {
          const avail = (fullMask & ~(usedAt[u] | usedAt[v])) >>> 0;
          if (avail === 0) return false;
          // popcount
          let tmp = avail;
          let cnt = 0;
          while (tmp !== 0) {
            tmp &= tmp - 1;
            cnt++;
          }
          if (cnt < bestCount) {
            bestCount = cnt;
            bestEdge = ei;
            bestAvail = avail;
            if (cnt === 1) break;
          }
        } else if (usedMat !== null) {
          let cnt = 0;
          const um = usedMat[u];
          const vm = usedMat[v];
          for (let c = 0; c < kColors; c++) if (!um[c] && !vm[c]) cnt++;
          if (cnt === 0) return false;
          if (cnt < bestCount) {
            bestCount = cnt;
            bestEdge = ei;
            if (cnt === 1) break;
          }
        }
      }

      const [u, v] = edgeList[bestEdge];
      colored[bestEdge] = 1;
      const maxColorLimit = placed === 0 ? 1 : kColors;
      if (useBitmask) {
        let avail = bestAvail;
        while (avail !== 0) {
          const bit = (avail & -avail) >>> 0;
          const c = 31 - Math.clz32(bit);
          avail = (avail ^ bit) >>> 0;
          if (c >= maxColorLimit) break;
          usedAt[u] |= bit;
          usedAt[v] |= bit;
          if (backtrack(placed + 1)) return true;
          usedAt[u] ^= bit;
          usedAt[v] ^= bit;
        }
      } else if (usedMat !== null) {
        const um = usedMat[u];
        const vm = usedMat[v];
        for (let c = 0; c < maxColorLimit; c++) {
          if (um[c] || vm[c]) continue;
          um[c] = 1;
          vm[c] = 1;
          if (backtrack(placed + 1)) return true;
          um[c] = 0;
          vm[c] = 0;
        }
      }
      colored[bestEdge] = 0;
      return false;
    };

    return backtrack(0);
  };

  if (!isMultigraph) {
    return canColorWith(delta) ? delta : delta + 1;
  }
  // Multigraph: increment from max(delta, ceil(m / floor(n / 2))).
  let k = Math.max(delta, Math.ceil(m / Math.max(1, Math.floor(n / 2))));
  while (!canColorWith(k)) k++;
  return k;
}

/**
 * Find largest `k`-plex(es) of `input`: vertex subsets `S` in which every vertex `v in S`
 * is adjacent to at least `|S| - k` other vertices in `S` (equivalently misses at most
 * `k - 1` other vertices in `S`; `1`-plex = clique), matching Wolfram `FindKPlex[g, k]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param k - Positive integer plex parameter (`k >= 1`).
 * @param options - Optional `{ maxCount?: number }` (default `1`).
 * @returns Array of sorted maximum-size `k`-plex vertex lists.
 * @throws RangeError if `k < 1` or `n > 36`.
 */
export function findKPlex(
  input: GraphP2Input,
  k: number,
  options: CohesiveSubgroupOptions = {}
): number[][] {
  const g = p2NormalizeGraph('findKPlex', input);
  const kk = p2AssertIntInRange('findKPlex', 'k', k, 1);
  const maxCount = p2AssertIntInRange('findKPlex', 'maxCount', options.maxCount ?? 1, 1, 1000);
  const n = g.n;
  if (n === 0) return [];
  if (n > 36) {
    throw new RangeError(`findKPlex: vertex count (${n}) exceeds exact search guard (36)`);
  }

  const adj = p2SimpleAdjLists(g, true);
  const isAdj = Array.from({ length: n }, () => new Uint8Array(n));
  for (let u = 0; u < n; u++) {
    for (const v of adj[u]) isAdj[u][v] = 1;
  }

  const current: number[] = [];
  const nonNbrCount = new Int32Array(n); // number of non-neighbors of v inside `current`
  let bestSize = 0;
  let bestSets: number[][] = [];

  const search = (candidates: number[]): void => {
    if (current.length + candidates.length < bestSize) return;
    if (candidates.length === 0) {
      if (current.length > bestSize) {
        bestSize = current.length;
        bestSets = [current.slice().sort((a, b) => a - b)];
      } else if (current.length === bestSize && bestSets.length < maxCount) {
        bestSets.push(current.slice().sort((a, b) => a - b));
      }
      return;
    }

    for (let i = 0; i < candidates.length; i++) {
      if (current.length + (candidates.length - i) < bestSize) return;
      const v = candidates[i];
      // Check if adding `v` keeps all existing vertices in `current` valid (<= kk - 1 non-neighbors).
      let valid = nonNbrCount[v] <= kk - 1;
      if (valid) {
        for (let j = 0; j < current.length; j++) {
          const u = current[j];
          if (!isAdj[u][v] && nonNbrCount[u] + 1 > kk - 1) {
            valid = false;
            break;
          }
        }
      }
      if (!valid) continue;

      // Add `v`
      current.push(v);
      for (let j = 0; j < current.length - 1; j++) {
        const u = current[j];
        if (!isAdj[u][v]) nonNbrCount[u]++;
      }
      // Filter remaining candidates
      const nextCands: number[] = [];
      for (let j = i + 1; j < candidates.length; j++) {
        const w = candidates[j];
        if (!isAdj[v][w]) nonNbrCount[w]++;
        if (nonNbrCount[w] <= kk - 1) nextCands.push(w);
      }

      search(nextCands);

      // Undo `v`
      for (let j = i + 1; j < candidates.length; j++) {
        const w = candidates[j];
        if (!isAdj[v][w]) nonNbrCount[w]--;
      }
      current.pop();
      for (let j = 0; j < current.length; j++) {
        const u = current[j];
        if (!isAdj[u][v]) nonNbrCount[u]--;
      }
    }
  };

  const initCands = Array.from({ length: n }, (_, i) => i).sort(
    (a, b) => adj[b].length - adj[a].length
  );
  search(initCands);
  return bestSets;
}

/** Check whether the induced subgraph on `subset` has diameter `<= k`. */
function p2InducedDiameterAtMostK(
  fullAdj: readonly (readonly number[])[],
  subset: readonly number[],
  k: number
): boolean {
  const m = subset.length;
  if (m <= 1) return true;
  const inSub = new Int32Array(fullAdj.length).fill(-1);
  for (let i = 0; i < m; i++) inSub[subset[i]] = i;
  const dist = new Int32Array(m);
  const q = new Int32Array(m);

  for (let s = 0; s < m; s++) {
    dist.fill(-1);
    dist[s] = 0;
    let qh = 0;
    let qt = 0;
    q[qt++] = s;
    let reached = 1;
    while (qh < qt) {
      const lu = q[qh++];
      if (dist[lu] >= k) continue;
      const u = subset[lu];
      for (const v of fullAdj[u]) {
        const lv = inSub[v];
        if (lv !== -1 && dist[lv] === -1) {
          dist[lv] = dist[lu] + 1;
          reached++;
          q[qt++] = lv;
        }
      }
    }
    if (reached < m) return false;
  }
  return true;
}

/**
 * Find largest `k`-club(s) of `input`: vertex subsets `S` whose *induced subgraph* `G[S]`
 * has diameter at most `k` (`1`-club = clique), matching Wolfram `FindKClub[g, k]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param k - Positive integer diameter bound (`k >= 1`).
 * @param options - Optional `{ maxCount?: number }` (default `1`).
 * @returns Array of sorted maximum-size `k`-club vertex lists.
 * @throws RangeError if `k < 1` or `n > 28`.
 */
export function findKClub(
  input: GraphP2Input,
  k: number,
  options: CohesiveSubgroupOptions = {}
): number[][] {
  const g = p2NormalizeGraph('findKClub', input);
  const kk = p2AssertIntInRange('findKClub', 'k', k, 1);
  const maxCount = p2AssertIntInRange('findKClub', 'maxCount', options.maxCount ?? 1, 1, 1000);
  const n = g.n;
  if (n === 0) return [];
  if (n > 28) {
    throw new RangeError(`findKClub: vertex count (${n}) exceeds exact search guard (28)`);
  }

  const adj = p2SimpleAdjLists(g, true);
  const dist = p2AllPairsDistances(g, false);
  // Every k-club must be a subset of a k-clique (all pairs at distance <= k in G).
  let bestSize = 0;
  let bestSets: number[][] = [];
  const chosen: number[] = [];

  const search = (cands: number[]): void => {
    if (chosen.length + cands.length < bestSize) return;
    if (chosen.length >= bestSize && chosen.length > 0) {
      if (p2InducedDiameterAtMostK(adj, chosen, kk)) {
        const sorted = chosen.slice().sort((a, b) => a - b);
        if (chosen.length > bestSize) {
          bestSize = chosen.length;
          bestSets = [sorted];
        } else if (
          bestSets.length < maxCount &&
          !bestSets.some(
            (s) => s.length === sorted.length && s.every((v, idx) => v === sorted[idx])
          )
        ) {
          bestSets.push(sorted);
        }
      }
    }
    for (let i = 0; i < cands.length; i++) {
      if (chosen.length + (cands.length - i) < bestSize) return;
      const v = cands[i];
      chosen.push(v);
      const next: number[] = [];
      for (let j = i + 1; j < cands.length; j++) {
        const w = cands[j];
        if (dist[v][w] <= kk) next.push(w);
      }
      search(next);
      chosen.pop();
    }
  };

  // Start from vertices ordered by size of their k-hop ball descending.
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => {
    let ba = 0;
    let bb = 0;
    for (let j = 0; j < n; j++) {
      if (dist[a][j] <= kk) ba++;
      if (dist[b][j] <= kk) bb++;
    }
    return bb - ba || a - b;
  });
  search(order);
  return bestSets;
}

/**
 * Find largest `k`-clan(s) of `input`: maximal `k`-cliques (maximal subsets where every
 * pair has distance `<= k` in `G`) whose induced subgraph `G[S]` ALSO has diameter `<= k`
 * (Mokken 1979), matching Wolfram `FindKClan[g, k]`.
 *
 * Computed exactly via Bron-Kerbosch maximal cliques of `G^k` filtered by `diameter(G[S]) <= k`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param k - Positive integer distance/diameter bound (`k >= 1`).
 * @param options - Optional `{ maxCount?: number }` (default `1`).
 * @returns Array of sorted maximum-size `k`-clan vertex lists.
 * @throws RangeError if `k < 1` or `n > 32`.
 */
export function findKClan(
  input: GraphP2Input,
  k: number,
  options: CohesiveSubgroupOptions = {}
): number[][] {
  const g = p2NormalizeGraph('findKClan', input);
  const kk = p2AssertIntInRange('findKClan', 'k', k, 1);
  const maxCount = p2AssertIntInRange('findKClan', 'maxCount', options.maxCount ?? 1, 1, 1000);
  const n = g.n;
  if (n === 0) return [];
  if (n > 32) {
    throw new RangeError(`findKClan: vertex count (${n}) exceeds exact search guard (32)`);
  }

  const adj = p2SimpleAdjLists(g, true);
  const dist = p2AllPairsDistances(g, false);
  const powerNbrs: Set<number>[] = Array.from({ length: n }, () => new Set<number>());
  for (let u = 0; u < n; u++) {
    for (let v = u + 1; v < n; v++) {
      if (dist[u][v] <= kk) {
        powerNbrs[u].add(v);
        powerNbrs[v].add(u);
      }
    }
  }

  // Bron-Kerbosch with pivoting to enumerate all maximal k-cliques (cliques of G^k).
  const clans: number[][] = [];
  const bk = (R: number[], P: number[], X: number[]): void => {
    if (P.length === 0 && X.length === 0) {
      if (p2InducedDiameterAtMostK(adj, R, kk)) {
        clans.push(R.slice().sort((a, b) => a - b));
      }
      return;
    }
    // Choose pivot u in P U X maximizing |P ∩ N(u)|.
    let pivot = P.length > 0 ? P[0] : X[0];
    let bestHits = -1;
    const union = [...P, ...X];
    for (const u of union) {
      let hits = 0;
      const nu = powerNbrs[u];
      for (const v of P) if (nu.has(v)) hits++;
      if (hits > bestHits) {
        bestHits = hits;
        pivot = u;
      }
    }
    const pivotNbrs = powerNbrs[pivot];
    const pWork = P.slice();
    const xWork = X.slice();
    for (const v of P) {
      if (pivotNbrs.has(v)) continue;
      const nv = powerNbrs[v];
      const nextP = pWork.filter((w) => nv.has(w));
      const nextX = xWork.filter((w) => nv.has(w));
      bk([...R, v], nextP, nextX);
      const idx = pWork.indexOf(v);
      if (idx !== -1) pWork.splice(idx, 1);
      xWork.push(v);
    }
  };
  bk(
    [],
    Array.from({ length: n }, (_, i) => i),
    []
  );

  if (clans.length === 0) return [];
  let maxSize = 0;
  for (const c of clans) if (c.length > maxSize) maxSize = c.length;
  return clans
    .filter((c) => c.length === maxSize)
    .sort((a, b) => a[0] - b[0])
    .slice(0, maxCount);
}

/** Add two ascending-degree integer polynomials `a + b`. */
function p2PolyAdd(a: readonly number[], b: readonly number[]): number[] {
  const len = Math.max(a.length, b.length);
  const out = new Array<number>(len).fill(0);
  for (let i = 0; i < a.length; i++) out[i] += a[i];
  for (let i = 0; i < b.length; i++) out[i] += b[i];
  while (out.length > 1 && out[out.length - 1] === 0) out.pop();
  return out;
}

/** Subtract `a - b` on ascending-degree integer polynomials. */
function p2PolySub(a: readonly number[], b: readonly number[]): number[] {
  const len = Math.max(a.length, b.length);
  const out = new Array<number>(len).fill(0);
  for (let i = 0; i < a.length; i++) out[i] += a[i];
  for (let i = 0; i < b.length; i++) out[i] -= b[i];
  while (out.length > 1 && out[out.length - 1] === 0) out.pop();
  return out;
}

/** Multiply polynomial `p` by `(k - 1)` in ascending power representation. */
function p2PolyMulKMinus1(p: readonly number[]): number[] {
  if (p.length === 1 && p[0] === 0) return [0];
  const out = new Array<number>(p.length + 1).fill(0);
  for (let i = 0; i < p.length; i++) {
    out[i] -= p[i];
    out[i + 1] += p[i];
  }
  while (out.length > 1 && out[out.length - 1] === 0) out.pop();
  return out;
}

/** Check whether edge `idx` in multigraph `(n, edges)` is a bridge (cut-edge). */
function p2IsBridgeEdge(
  n: number,
  edges: readonly (readonly [number, number])[],
  idx: number
): boolean {
  const [u, v] = edges[idx];
  if (u === v) return false;
  // BFS from u to v skipping edge `idx`.
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < edges.length; i++) {
    if (i === idx) continue;
    const [a, b] = edges[i];
    if (a !== b) {
      adj[a].push(b);
      adj[b].push(a);
    }
  }
  const seen = new Uint8Array(n);
  const q: number[] = [u];
  seen[u] = 1;
  let qh = 0;
  while (qh < q.length) {
    const cur = q[qh++];
    if (cur === v) return false;
    for (const nxt of adj[cur]) {
      if (!seen[nxt]) {
        seen[nxt] = 1;
        q.push(nxt);
      }
    }
  }
  return true;
}

/**
 * Compute the exact Tutte flow polynomial `F(G, k)` counting nowhere-zero `Z_k`-flows
 * on `input` via deletion-contraction, matching Wolfram `FlowPolynomial[g, k]`.
 *
 * - When `k` is omitted: returns exact polynomial coefficients `[c_0, c_1, ..., c_d]`
 *   in ascending powers of `k` (`F(G, k) = sum_{i=0}^d c_i k^i`).
 * - When `k` is supplied: evaluates and returns `F(G, k)`.
 *
 * Recurrence:
 * - If `G` has any bridge (isthmus): `F(G, k) = 0`.
 * - If `G` has 0 edges: `F(G, k) = 1`.
 * - If `e` is a self-loop: `F(G, k) = (k - 1) * F(G \ e, k)`.
 * - Otherwise: `F(G, k) = F(G / e, k) - F(G \ e, k)`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param k - Optional numeric evaluation point.
 * @returns Ascending-power coefficient array `number[]` (when `k` omitted) or evaluated number `F(G, k)`.
 * @throws RangeError if `|E| > 22` (exponential recurrence guard).
 */
export function flowPolynomial(input: GraphP2Input): number[];
export function flowPolynomial(input: GraphP2Input, k: number): number;
export function flowPolynomial(input: GraphP2Input, k?: number): number[] | number {
  const g = p2NormalizeGraph('flowPolynomial', input);
  if (k !== undefined && (typeof k !== 'number' || !Number.isFinite(k))) {
    if (typeof k !== 'number') throw new TypeError('flowPolynomial: k must be a number');
    throw new RangeError('flowPolynomial: k must be finite');
  }
  const m = g.edges.length;
  if (m > 22) {
    throw new RangeError(
      `flowPolynomial: edge count (${m}) exceeds exact deletion-contraction guard (22)`
    );
  }

  const initEdges: Array<[number, number]> = g.edges.map((e) =>
    e.from <= e.to ? [e.from, e.to] : [e.to, e.from]
  );

  const solve = (n: number, edges: Array<[number, number]>): number[] => {
    if (edges.length === 0) return [1];
    // 1. Check for bridges first (fast short-circuit -> 0!).
    for (let i = 0; i < edges.length; i++) {
      if (p2IsBridgeEdge(n, edges, i)) return [0];
    }
    // 2. Peel all self-loops: each multiplies by (k - 1).
    let loopCount = 0;
    const nonLoops: Array<[number, number]> = [];
    for (let i = 0; i < edges.length; i++) {
      if (edges[i][0] === edges[i][1]) loopCount++;
      else nonLoops.push(edges[i]);
    }
    if (loopCount > 0) {
      let poly = solve(n, nonLoops);
      for (let c = 0; c < loopCount; c++) poly = p2PolyMulKMinus1(poly);
      return poly;
    }

    // 3. Pick first edge e = (u, v); compute F(G / e) - F(G \ e).
    const [u, v] = nonLoops[0];
    const deleted = nonLoops.slice(1);
    const contracted: Array<[number, number]> = [];
    for (let i = 1; i < nonLoops.length; i++) {
      let a = nonLoops[i][0];
      let b = nonLoops[i][1];
      if (a === v) a = u;
      if (b === v) b = u;
      if (a > v) a--;
      if (b > v) b--;
      contracted.push(a <= b ? [a, b] : [b, a]);
    }
    const pContract = solve(n - 1, contracted);
    const pDelete = solve(n, deleted);
    // Notice p2PolySub computes pContract - pDelete (exact Tutte flow recurrence!).
    return p2PolySub(pContract, pDelete);
  };

  // Keep p2PolyAdd referenced only if needed; avoid unused helper by handling disconnected graphs component-wise!
  const adj = p2SimpleAdjLists(g, true);
  const comps = p2WeakComponents(g.n, adj);
  let poly: number[];
  if (comps.length <= 1) {
    poly = solve(g.n, initEdges);
  } else {
    // Multiplicative across connected components: F(G1 U G2, k) = F(G1, k) * F(G2, k).
    poly = [1];
    for (const comp of comps) {
      const map = new Map<number, number>();
      for (let i = 0; i < comp.length; i++) map.set(comp[i], i);
      const subEdges: Array<[number, number]> = [];
      for (const [a, b] of initEdges) {
        const la = map.get(a);
        const lb = map.get(b);
        if (la !== undefined && lb !== undefined) {
          subEdges.push(la <= lb ? [la, lb] : [lb, la]);
        }
      }
      const subPoly = solve(comp.length, subEdges);
      // Multiply polynomials `poly * subPoly`
      let prod = [0];
      for (let i = 0; i < subPoly.length; i++) {
        if (subPoly[i] === 0) continue;
        const shifted = new Array<number>(i + poly.length).fill(0);
        for (let j = 0; j < poly.length; j++) shifted[i + j] = poly[j] * subPoly[i];
        prod = p2PolyAdd(prod, shifted);
      }
      poly = prod;
      if (poly.length === 1 && poly[0] === 0) break;
    }
  }

  if (k === undefined) return poly;
  let acc = 0;
  let pow = 1;
  for (let i = 0; i < poly.length; i++) {
    acc += poly[i] * pow;
    pow *= k;
  }
  return acc;
}
