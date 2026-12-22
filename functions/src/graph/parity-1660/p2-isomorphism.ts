/**
 * Exact subgraph isomorphism, graph automorphism group computation, and edge-transitivity
 * testing for `#1660`:
 * - `FindSubgraphIsomorphism` (`findSubgraphIsomorphism`)
 * - `FindIsomorphicSubgraph` (`findIsomorphicSubgraph`)
 * - `IsomorphicSubgraphQ` (`isomorphicSubgraphQ`)
 * - `GraphAutomorphismGroup` (`graphAutomorphismGroup`)
 * - `EdgeTransitiveGraphQ` (`edgeTransitiveGraphQ`)
 *
 * @packageDocumentation
 */
import {
  p2AssertIntInRange,
  p2CreateGraph,
  p2NormalizeGraph,
  type GraphP2Edge,
  type GraphP2Input,
  type GraphP2Node,
  type GraphP2Object,
  type NormalizedGraphP2,
} from './p2-core.js';

/** Options controlling subgraph isomorphism search. */
export interface SubgraphIsomorphismOptions {
  /** Require an *induced* subgraph isomorphism (non-edges must map to non-edges). Default `false` (Wolfram `IsomorphicSubgraphQ` / `FindSubgraphIsomorphism` default). */
  readonly induced?: boolean;
  /** Maximum number of mappings/subgraphs to return (default `1`, or `Infinity` for all). */
  readonly maxCount?: number;
}

/** Options controlling {@link graphAutomorphismGroup}. */
export interface GraphAutomorphismOptions {
  /** Maximum number of automorphisms to enumerate (default `10000`). */
  readonly maxAutomorphisms?: number;
}

/** Result returned by {@link graphAutomorphismGroup}. */
export interface GraphAutomorphismGroupResult {
  /** Order `|Aut(G)|` of the enumerated automorphism group (capped if `truncated` is `true`). */
  readonly order: number;
  /** Whether enumeration stopped at `maxAutomorphisms`. */
  readonly truncated: boolean;
  /** All enumerated vertex permutations (`perm[u] = image of u`). */
  readonly permutations: number[][];
  /** Non-identity generating subset (pruned via Schreier-Sims-style orbit closure). */
  readonly generators: number[][];
  /** Vertex orbits under `Aut(G)`, sorted canonically. */
  readonly orbits: number[][];
}

/** Build fast binary adjacency matrix + out/in degree vectors. */
function p2BuildBinaryMatrix(
  g: NormalizedGraphP2,
  directed: boolean
): {
  readonly n: number;
  readonly mat: Uint8Array[];
  readonly outDeg: Int32Array;
  readonly inDeg: Int32Array;
  readonly loops: Uint8Array;
} {
  const n = g.n;
  const mat = Array.from({ length: n }, () => new Uint8Array(n));
  const loops = new Uint8Array(n);
  for (let i = 0; i < g.edges.length; i++) {
    const e = g.edges[i];
    if (e.from === e.to) {
      loops[e.from] = 1;
      mat[e.from][e.from] = 1;
    } else {
      mat[e.from][e.to] = 1;
      if (!directed) mat[e.to][e.from] = 1;
    }
  }
  const outDeg = new Int32Array(n);
  const inDeg = new Int32Array(n);
  for (let u = 0; u < n; u++) {
    for (let v = 0; v < n; v++) {
      if (u !== v && mat[u][v]) {
        outDeg[u]++;
        inDeg[v]++;
      }
    }
  }
  return { n, mat, outDeg, inDeg, loops };
}

/**
 * Find injective mappings `phi: V(pattern) -> V(host)` embedding `pattern` as a subgraph
 * (or induced subgraph when `options.induced === true`) of `host`, matching Wolfram
 * `FindSubgraphIsomorphism[g1, g2]`.
 *
 * Each returned mapping is a length-`|V(pattern)|` array where `mapping[u]` is the vertex
 * index in `host` assigned to vertex `u` of `pattern`.
 *
 * @param patternInput - Pattern graph `g1` to embed.
 * @param hostInput - Host graph `g2` in which to search.
 * @param maxCountOrOptions - Optional max number of mappings (`Infinity` for all) or {@link SubgraphIsomorphismOptions}.
 * @param options - Optional {@link SubgraphIsomorphismOptions} when 3rd arg is `maxCount`.
 * @returns Array of vertex mappings `mapping[u] = hostVertex`.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `maxCount < 1` or pattern exceeds backtracking size guard (`n > 20`).
 */
export function findSubgraphIsomorphism(
  patternInput: GraphP2Input,
  hostInput: GraphP2Input,
  maxCountOrOptions: number | SubgraphIsomorphismOptions = 1,
  options: SubgraphIsomorphismOptions = {}
): number[][] {
  const pat = p2NormalizeGraph('findSubgraphIsomorphism', patternInput);
  const host = p2NormalizeGraph('findSubgraphIsomorphism', hostInput);

  let maxCount = 1;
  let induced = false;
  if (typeof maxCountOrOptions === 'number') {
    maxCount =
      maxCountOrOptions === Infinity
        ? 100_000
        : p2AssertIntInRange('findSubgraphIsomorphism', 'maxCount', maxCountOrOptions, 1, 100_000);
    induced = options.induced ?? false;
  } else if (typeof maxCountOrOptions === 'object' && maxCountOrOptions !== null) {
    const mc = maxCountOrOptions.maxCount ?? 1;
    maxCount =
      mc === Infinity
        ? 100_000
        : p2AssertIntInRange('findSubgraphIsomorphism', 'maxCount', mc, 1, 100_000);
    induced = maxCountOrOptions.induced ?? false;
  } else {
    throw new TypeError(
      'findSubgraphIsomorphism: maxCountOrOptions must be a number or options object'
    );
  }

  const np = pat.n;
  const nh = host.n;
  if (np === 0) return [[]];
  if (np > nh) return [];
  if (np > 20) {
    throw new RangeError(
      `findSubgraphIsomorphism: pattern vertex count (${np}) exceeds exact search guard (20)`
    );
  }

  const directed = pat.directed || host.directed;
  const P = p2BuildBinaryMatrix(pat, directed);
  const H = p2BuildBinaryMatrix(host, directed);

  // Order pattern vertices by descending degree + connectivity to already-ordered vertices
  // to maximize immediate pruning during VF2-style backtracking.
  const order: number[] = [];
  const chosen = new Uint8Array(np);
  for (let step = 0; step < np; step++) {
    let best = -1;
    let bestScore = -1;
    for (let u = 0; u < np; u++) {
      if (chosen[u]) continue;
      let conn = 0;
      for (let k = 0; k < order.length; k++) {
        const w = order[k];
        if (P.mat[u][w] || P.mat[w][u]) conn++;
      }
      const score = conn * 1000 + P.outDeg[u] + P.inDeg[u];
      if (score > bestScore) {
        bestScore = score;
        best = u;
      }
    }
    chosen[best] = 1;
    order.push(best);
  }

  // Precompute candidate host vertices for each pattern vertex by degree/loop compatibility.
  const candidates: number[][] = Array.from({ length: np }, (_, u) => {
    const list: number[] = [];
    for (let v = 0; v < nh; v++) {
      if (P.loops[u] && !H.loops[v]) continue;
      if (induced && P.loops[u] !== H.loops[v]) continue;
      if (H.outDeg[v] < P.outDeg[u] || H.inDeg[v] < P.inDeg[u]) continue;
      list.push(v);
    }
    return list;
  });

  const mapping = new Int32Array(np).fill(-1);
  const usedHost = new Uint8Array(nh);
  const results: number[][] = [];

  const backtrack = (depth: number): void => {
    if (results.length >= maxCount) return;
    if (depth === np) {
      results.push(Array.from(mapping));
      return;
    }
    const u = order[depth];
    const cands = candidates[u];
    for (let ci = 0; ci < cands.length; ci++) {
      const v = cands[ci];
      if (usedHost[v]) continue;
      let ok = true;
      for (let k = 0; k < depth; k++) {
        const pu = order[k];
        const hv = mapping[pu];
        if (P.mat[u][pu] && !H.mat[v][hv]) {
          ok = false;
          break;
        }
        if (P.mat[pu][u] && !H.mat[hv][v]) {
          ok = false;
          break;
        }
        if (induced) {
          if (!P.mat[u][pu] && H.mat[v][hv]) {
            ok = false;
            break;
          }
          if (!P.mat[pu][u] && H.mat[hv][v]) {
            ok = false;
            break;
          }
        }
      }
      if (!ok) continue;
      mapping[u] = v;
      usedHost[v] = 1;
      backtrack(depth + 1);
      usedHost[v] = 0;
      mapping[u] = -1;
      if (results.length >= maxCount) return;
    }
  };

  backtrack(0);
  return results;
}

/**
 * Find subgraph(s) of `host` isomorphic to `pattern`, matching Wolfram
 * `FindIsomorphicSubgraph[g1, g2]` (where `g1` is the host graph and `g2` is the pattern).
 *
 * Returns an array of {@link GraphP2Object} subgraphs (preserving original host vertex
 * IDs in `node.attributes.hostVertex` and `node.name`).
 *
 * @param hostInput - Host graph `g1` to search inside.
 * @param patternInput - Pattern graph `g2` to match.
 * @param maxCountOrOptions - Optional maximum number of subgraphs (`1` default) or {@link SubgraphIsomorphismOptions}.
 * @param options - Optional {@link SubgraphIsomorphismOptions}.
 * @returns Array of matching {@link GraphP2Object} subgraphs of `host`.
 */
export function findIsomorphicSubgraph(
  hostInput: GraphP2Input,
  patternInput: GraphP2Input,
  maxCountOrOptions: number | SubgraphIsomorphismOptions = 1,
  options: SubgraphIsomorphismOptions = {}
): GraphP2Object[] {
  const host = p2NormalizeGraph('findIsomorphicSubgraph', hostInput);
  const pat = p2NormalizeGraph('findIsomorphicSubgraph', patternInput);
  const mappings = findSubgraphIsomorphism(patternInput, hostInput, maxCountOrOptions, options);
  const directed = pat.directed || host.directed;

  return mappings.map((map) => {
    const nodes: GraphP2Node[] = map.map((hv, idx) => ({
      id: idx,
      name: host.nodes[hv]?.name ?? String(hv),
      attributes: { hostVertex: hv },
    }));
    const edges: GraphP2Edge[] = pat.edges.map((e) => ({
      from: e.from,
      to: e.to,
      weight: host.adj[map[e.from]][map[e.to]] || e.weight,
    }));
    return p2CreateGraph(nodes, edges, directed, { hostMapping: map });
  });
}

/**
 * Test whether `pattern` is isomorphic to a subgraph (or induced subgraph when `options.induced: true`)
 * of `host`, matching Wolfram `IsomorphicSubgraphQ[g1, g2]`.
 *
 * @param patternInput - Pattern graph `g1`.
 * @param hostInput - Host graph `g2`.
 * @param options - Optional `{ induced?: boolean }`.
 * @returns `true` if an embedding of `pattern` into `host` exists.
 */
export function isomorphicSubgraphQ(
  patternInput: GraphP2Input,
  hostInput: GraphP2Input,
  options: { readonly induced?: boolean } = {}
): boolean {
  return findSubgraphIsomorphism(patternInput, hostInput, 1, options).length > 0;
}

/**
 * Compute the automorphism group `Aut(G)` of a graph `input`, returning its order,
 * full permutation list, generating set, and vertex orbits, matching Wolfram
 * `GraphAutomorphismGroup[g]`.
 *
 * Uses iterative degree/neighbor-color refinement (1-WL / Weisfeiler-Leman partition)
 * to prune non-equivalent vertices before backtracking, giving fast exact results on
 * symmetric graphs (e.g., `|Aut(Q_3)| = 48`, `|Aut(Petersen)| = 120`, `|Aut(C_n)| = 2n`).
 *
 * @param input - Graph object or square adjacency matrix.
 * @param options - Optional `{ maxAutomorphisms?: number }` (default `10000`).
 * @returns A {@link GraphAutomorphismGroupResult} containing `{ order, truncated, permutations, generators, orbits }`.
 * @throws RangeError if vertex count exceeds guard (`n > 18`) or `maxAutomorphisms < 1`.
 */
export function graphAutomorphismGroup(
  input: GraphP2Input,
  options: GraphAutomorphismOptions = {}
): GraphAutomorphismGroupResult {
  const g = p2NormalizeGraph('graphAutomorphismGroup', input);
  const n = g.n;
  const maxAut = p2AssertIntInRange(
    'graphAutomorphismGroup',
    'maxAutomorphisms',
    options.maxAutomorphisms ?? 10_000,
    1,
    100_000
  );
  if (n > 18) {
    throw new RangeError(
      `graphAutomorphismGroup: vertex count (${n}) exceeds exact enumeration guard (18)`
    );
  }
  if (n === 0) {
    return { order: 1, truncated: false, permutations: [[]], generators: [], orbits: [] };
  }

  const G = p2BuildBinaryMatrix(g, g.directed);

  // 1-WL color refinement to partition vertices into invariant color classes.
  const color = new Int32Array(n);
  const initSigs = Array.from(
    { length: n },
    (_, u) => `${G.loops[u]}:${G.outDeg[u]}:${G.inDeg[u]}`
  );
  const assignColors = (sigs: string[]): number => {
    const uniqueSigs = Array.from(new Set(sigs)).sort();
    const map = new Map<string, number>();
    for (let i = 0; i < uniqueSigs.length; i++) {
      map.set(uniqueSigs[i], i);
    }
    for (let u = 0; u < n; u++) {
      color[u] = map.get(sigs[u]) ?? 0;
    }
    return uniqueSigs.length;
  };
  let numColors = assignColors(initSigs);
  for (let round = 0; round < n; round++) {
    const nextSigs = new Array<string>(n);
    for (let u = 0; u < n; u++) {
      const outC: number[] = [];
      const inC: number[] = [];
      for (let v = 0; v < n; v++) {
        if (u === v) continue;
        if (G.mat[u][v]) outC.push(color[v]);
        if (g.directed && G.mat[v][u]) inC.push(color[v]);
      }
      outC.sort((a, b) => a - b);
      inC.sort((a, b) => a - b);
      nextSigs[u] = g.directed
        ? `${color[u]}|${outC.join(',')}|${inC.join(',')}`
        : `${color[u]}|${outC.join(',')}`;
    }
    const nextNum = assignColors(nextSigs);
    if (nextNum === numColors) break;
    numColors = nextNum;
  }

  // Group vertices by color class.
  const classes: number[][] = Array.from({ length: numColors }, () => []);
  for (let u = 0; u < n; u++) classes[color[u]].push(u);

  // Order vertices: smallest color class first, then highest degree.
  const order = Array.from({ length: n }, (_, u) => u).sort(
    (a, b) =>
      classes[color[a]].length - classes[color[b]].length || G.outDeg[b] - G.outDeg[a] || a - b
  );

  const perm = new Int32Array(n).fill(-1);
  const used = new Uint8Array(n);
  const permutations: number[][] = [];
  let truncated = false;

  const search = (depth: number): void => {
    if (permutations.length >= maxAut) {
      truncated = true;
      return;
    }
    if (depth === n) {
      permutations.push(Array.from(perm));
      return;
    }
    const u = order[depth];
    const cands = classes[color[u]];
    for (let ci = 0; ci < cands.length; ci++) {
      const v = cands[ci];
      if (used[v]) continue;
      let ok = true;
      for (let k = 0; k < depth; k++) {
        const pu = order[k];
        const pv = perm[pu];
        if (G.mat[u][pu] !== G.mat[v][pv] || G.mat[pu][u] !== G.mat[pv][v]) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      perm[u] = v;
      used[v] = 1;
      search(depth + 1);
      used[v] = 0;
      perm[u] = -1;
      if (truncated) return;
    }
  };
  search(0);

  // Compute vertex orbits via union-find across all enumerated automorphisms.
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const unite = (a: number, b: number): void => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) {
      if (ra < rb) parent[rb] = ra;
      else parent[ra] = rb;
    }
  };
  for (let p = 0; p < permutations.length; p++) {
    const cur = permutations[p];
    for (let u = 0; u < n; u++) unite(u, cur[u]);
  }
  const orbitMap = new Map<number, number[]>();
  for (let u = 0; u < n; u++) {
    const r = find(u);
    const list = orbitMap.get(r);
    if (list !== undefined) list.push(u);
    else orbitMap.set(r, [u]);
  }
  const orbits = [...orbitMap.values()].sort((a, b) => a[0] - b[0]);

  // Extract a compact generating set by greedy subgroup closure (skipping identity).
  const isIdentity = (p: readonly number[]): boolean => {
    for (let i = 0; i < n; i++) if (p[i] !== i) return false;
    return true;
  };
  const generators: number[][] = [];
  if (permutations.length <= 512) {
    const keyOf = (p: readonly number[]): string => p.join(',');
    const generated = new Map<string, number[]>();
    const idPerm = Array.from({ length: n }, (_, i) => i);
    generated.set(keyOf(idPerm), idPerm);
    const compose = (a: readonly number[], b: readonly number[]): number[] =>
      Array.from({ length: n }, (_, i) => a[b[i]]);

    for (let i = 0; i < permutations.length; i++) {
      const cand = permutations[i];
      if (isIdentity(cand) || generated.has(keyOf(cand))) continue;
      generators.push(cand);
      const queue: number[][] = [cand];
      generated.set(keyOf(cand), cand);
      while (queue.length > 0 && generated.size < permutations.length) {
        const cur = queue.shift();
        if (cur === undefined) break;
        for (let gIdx = 0; gIdx < generators.length; gIdx++) {
          const prod = compose(cur, generators[gIdx]);
          const k = keyOf(prod);
          if (!generated.has(k)) {
            generated.set(k, prod);
            queue.push(prod);
          }
          const prod2 = compose(generators[gIdx], cur);
          const k2 = keyOf(prod2);
          if (!generated.has(k2)) {
            generated.set(k2, prod2);
            queue.push(prod2);
          }
        }
      }
      if (generated.size === permutations.length) break;
    }
  } else {
    // Large group: pick one non-identity witness per distinct action on the first moved point.
    const seenMoved = new Set<string>();
    for (let i = 0; i < permutations.length; i++) {
      const p = permutations[i];
      if (isIdentity(p)) continue;
      let first = 0;
      while (first < n && p[first] === first) first++;
      const tag = `${first}:${p[first]}`;
      if (!seenMoved.has(tag)) {
        seenMoved.add(tag);
        generators.push(p);
      }
    }
  }

  return {
    order: permutations.length,
    truncated,
    permutations,
    generators,
    orbits,
  };
}

/**
 * Test whether `input` is edge-transitive (for every pair of edges `e1, e2`, there exists
 * an automorphism of `input` mapping `e1` to `e2`), matching Wolfram `EdgeTransitiveGraphQ[g]`.
 *
 * Returns `true` for graphs with 0 or 1 edge, complete graphs `K_n`, cycles `C_n`,
 * complete bipartite graphs `K_{m,n}` (including stars `K_{1,n}`), hypercubes `Q_n`,
 * and the Petersen graph.
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns `true` if `Aut(G)` acts transitively on the edge set of `G`.
 */
export function edgeTransitiveGraphQ(input: GraphP2Input): boolean {
  const g = p2NormalizeGraph('edgeTransitiveGraphQ', input);
  const simpleEdges: [number, number][] = [];
  const seen = new Set<string>();
  for (let i = 0; i < g.edges.length; i++) {
    const e = g.edges[i];
    const u = !g.directed && e.from > e.to ? e.to : e.from;
    const v = !g.directed && e.from > e.to ? e.from : e.to;
    const key = `${u}:${v}`;
    if (!seen.has(key)) {
      seen.add(key);
      simpleEdges.push([u, v]);
    }
  }
  if (simpleEdges.length <= 1) return true;

  const aut = graphAutomorphismGroup(input, { maxAutomorphisms: 50_000 });
  const base = simpleEdges[0];
  const reached = new Set<string>();
  for (let i = 0; i < aut.permutations.length; i++) {
    const p = aut.permutations[i];
    const pu = p[base[0]];
    const pv = p[base[1]];
    const a = !g.directed && pu > pv ? pv : pu;
    const b = !g.directed && pu > pv ? pu : pv;
    reached.add(`${a}:${b}`);
    if (reached.size === simpleEdges.length) return true;
  }
  return reached.size === simpleEdges.length;
}
