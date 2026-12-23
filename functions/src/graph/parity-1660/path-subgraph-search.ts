/**
 * Path searches and subgraph isomorphism (#1660).
 *
 * @packageDocumentation
 */

import type { Graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import {
  allPaths,
  findHamiltonianCycle,
  type CombinatorialSearchOptions,
} from '../parity-1659/paths-cycles-covers.js';
import {
  assertGraphNonNegativeInt,
  assertGraphPositiveInt,
  resolveNodeIndex,
  type GraphEdge,
  type GraphInput,
  type GraphNodeRef,
} from '../parity-1659/types.js';
import {
  makeGraph,
  predecessorSets,
  reachFrom,
  rebuildGraph,
  resolveMaxSteps,
  searchBudget,
  successorSets,
  unnamedNodes,
} from './graph-internals.js';

// ---------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------

/** Options for {@link findPath}. */
export interface FindPathOptions {
  /** Smallest number of edges (default 0). */
  readonly minLength?: number;
  /** Largest number of edges (default `Infinity`). */
  readonly maxLength?: number;
  /** Largest number of paths to return (default 1); `Infinity` for all. */
  readonly maxPaths?: number;
}

/**
 * Find paths without repeated vertices from `s` to `t` (Wolfram `FindPath`).
 *
 * With the default options the result is one path with the fewest edges. `allPaths` lists every
 * path.
 *
 * @param input - Graph object or square adjacency matrix. Edge weights are ignored.
 * @param s - Start vertex
 * @param t - End vertex
 * @param options - Length bounds and number of paths
 * @returns Up to `maxPaths` vertex lists; `[]` when there is no such path
 *
 * @example
 * findPath(cycleGraph(5), 0, 2); // [[0, 1, 2]]
 * findPath(cycleGraph(5), 0, 2, { minLength: 3 }); // [[0, 4, 3, 2]]
 */
export function findPath(
  input: GraphInput,
  s: GraphNodeRef,
  t: GraphNodeRef,
  options: FindPathOptions = {}
): number[][] {
  const fn = 'findPath';
  const g = asGraphObject(fn, input);
  const from = resolveNodeIndex(fn, g, s);
  const to = resolveNodeIndex(fn, g, t);
  const minLength = options.minLength ?? 0;
  const maxLength = options.maxLength ?? Infinity;
  const maxPaths = options.maxPaths ?? 1;
  assertGraphNonNegativeInt(fn, 'minLength', minLength);
  if (maxLength !== Infinity) assertGraphNonNegativeInt(fn, 'maxLength', maxLength);
  if (maxPaths !== Infinity) assertGraphPositiveInt(fn, 'maxPaths', maxPaths);
  if (from === to) return minLength === 0 ? [[from]] : [];

  const next = successorSets(g);
  const ahead = reachFrom(next, [from]);
  const back = reachFrom(predecessorSets(g), [to]);
  const shortest = ahead.get(to);
  if (shortest === undefined || shortest > maxLength) return [];
  if (maxPaths === 1 && shortest >= minLength) {
    const path = [from];
    for (let u = from; u !== to;) {
      const left = back.get(u)!;
      u = [...next[u]].filter((v) => back.get(v) === left - 1).reduce((a, b) => Math.min(a, b));
      path.push(u);
    }
    return [path];
  }
  // Only vertices on some walk from s to t can be on a path.
  const keep = g.nodes.map((nd) => nd.id).filter((v) => ahead.has(v) && back.has(v));
  const edges: GraphEdge[] = [];
  const local = new Map(keep.map((v, i) => [v, i]));
  for (const u of keep) {
    for (const v of next[u]) {
      const j = local.get(v);
      if (j !== undefined) edges.push({ from: local.get(u)!, to: j, weight: 1 });
    }
  }
  return allPaths(
    makeGraph(true, unnamedNodes(keep.length), edges),
    local.get(from)!,
    local.get(to)!,
    {
      minPathLength: minLength,
      maxPathLength: maxLength,
      ...(maxPaths === Infinity ? {} : { maxNumPaths: maxPaths }),
    }
  ).map((path) => path.map((i) => keep[i]));
}

/** Options for {@link findHamiltonianPath}. */
export interface HamiltonianPathOptions extends CombinatorialSearchOptions {
  /** First vertex of the path. */
  readonly start?: GraphNodeRef;
  /** Last vertex of the path. Needs `start`. */
  readonly end?: GraphNodeRef;
}

/**
 * Hamiltonian path: a path that visits every vertex once (Wolfram `FindHamiltonianPath`).
 *
 * A Hamiltonian path of the graph is a Hamiltonian cycle of the graph with one more vertex that is
 * joined to the possible ends, so this function has the limits of `findHamiltonianCycle`: exact up
 * to 19 vertices without a budget, and a search with `maxSteps` above that.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Fixed ends and search budget
 * @returns Vertex list, or `[]` when there is no Hamiltonian path
 * @throws RangeError if the search exceeds `maxSteps`
 *
 * @example
 * findHamiltonianPath(pathGraph(4)); // [0, 1, 2, 3]
 */
export function findHamiltonianPath(
  input: GraphInput,
  options: HamiltonianPathOptions = {}
): number[] {
  const fn = 'findHamiltonianPath';
  const g = asGraphObject(fn, input);
  const n = g.nodes.length;
  if (n === 0) return [];
  if (options.end !== undefined && options.start === undefined) {
    throw new TypeError(`${fn}: end needs a start`);
  }
  const start = options.start === undefined ? -1 : resolveNodeIndex(fn, g, options.start);
  const end = options.end === undefined ? -1 : resolveNodeIndex(fn, g, options.end);
  if (n === 1) return [0];
  if (start !== -1 && start === end) return [];

  // hub -> start and end -> hub. A free end is reached through a second hub in an undirected
  // graph, because there an edge to every vertex could be used at both ends of the path.
  const hub = n;
  const all = g.nodes.map((nd) => nd.id);
  const edges: GraphEdge[] = g.edges.filter((e) => e.from !== e.to);
  const join = (from: number, to: number): void => {
    edges.push({ from, to, weight: 1 });
  };
  let size = n + 1;
  if (g.directed) {
    for (const v of start === -1 ? all : [start]) join(hub, v);
    for (const v of end === -1 ? all : [end]) join(v, hub);
  } else if (start === -1) {
    for (const v of all) join(hub, v);
  } else {
    join(hub, start);
    if (end === -1) {
      size = n + 2;
      join(hub, n + 1);
      for (const v of all) join(n + 1, v);
    } else {
      join(hub, end);
    }
  }
  const cycle = findHamiltonianCycle(
    // Unit weights: a zero-weight edge would vanish from the adjacency matrix.
    makeGraph(
      g.directed,
      unnamedNodes(size),
      edges.map(({ from, to }) => ({ from, to, weight: 1 }))
    ).simplify(),
    options.maxSteps === undefined ? {} : { maxSteps: options.maxSteps }
  );
  if (cycle.length === 0) return [];
  const open = cycle.slice(0, -1);
  const at = open.indexOf(hub);
  const path = [...open.slice(at + 1), ...open.slice(0, at)].filter((v) => v < n);
  const reversed = start !== -1 && path[0] !== start;
  return reversed || (start === -1 && !g.directed && path[0] > path[n - 1]) ? path.reverse() : path;
}

// ---------------------------------------------------------------------------
// Subgraph isomorphism
// ---------------------------------------------------------------------------

/** Options for the subgraph isomorphism functions. */
export interface SubgraphIsomorphismOptions {
  /**
   * `true` also requires that non-adjacent vertices of the pattern map to non-adjacent vertices.
   * The default `false` finds subgraphs that need not be induced.
   */
  readonly induced?: boolean;
  /** Largest number of results (default 1). `Infinity` finds all. */
  readonly maxSolutions?: number;
  /** Search steps before a `RangeError` (default `2_000_000`). */
  readonly maxSteps?: number;
}

function flagMatrix(g: Graph): Uint8Array[] {
  const n = g.nodes.length;
  const flags = Array.from({ length: n }, () => new Uint8Array(n));
  for (const e of g.edges) {
    flags[e.from][e.to] = 1;
    if (!g.directed) flags[e.to][e.from] = 1;
  }
  return flags;
}

/**
 * Backtracking over the pattern vertices. Each pattern vertex after the first of its component is
 * adjacent to an earlier one, so candidates come from the neighbours of a mapped vertex.
 * `found` returns `false` to stop the search.
 */
function searchMappings(
  pattern: Graph,
  host: Graph,
  induced: boolean,
  spend: () => void,
  found: (mapping: readonly number[]) => boolean
): void {
  const k = pattern.nodes.length;
  const n = host.nodes.length;
  if (pattern.directed !== host.directed) return;
  if (k > n) return;
  if (k === 0) {
    found([]);
    return;
  }
  const p = flagMatrix(pattern);
  const h = flagMatrix(host);
  const pNext = successorSets(pattern);
  const pPrev = predecessorSets(pattern);
  const hNext = successorSets(host);
  const hPrev = predecessorSets(host);

  const order: number[] = [];
  const placed = new Uint8Array(k);
  while (order.length < k) {
    // Most links to placed vertices first, then the highest degree.
    let pick = -1;
    let pickKey = -1;
    for (let v = 0; v < k; v++) {
      if (placed[v] === 1) continue;
      let links = 0;
      for (const u of order) if (p[u][v] === 1 || p[v][u] === 1) links++;
      const key = links * (2 * k + 1) + pNext[v].size + pPrev[v].size;
      if (key > pickKey) {
        pick = v;
        pickKey = key;
      }
    }
    placed[pick] = 1;
    order.push(pick);
  }
  const mapping = new Array<number>(k).fill(-1);
  const used = new Uint8Array(n);
  const fits = (v: number, x: number, depth: number): boolean => {
    if (used[x] === 1) return false;
    if (hNext[x].size < pNext[v].size || hPrev[x].size < pPrev[v].size) return false;
    if (p[v][v] === 1 ? h[x][x] === 0 : induced && h[x][x] === 1) return false;
    for (let i = 0; i < depth; i++) {
      const u = order[i];
      const y = mapping[u];
      if (p[u][v] === 1 ? h[y][x] === 0 : induced && h[y][x] === 1) return false;
      if (p[v][u] === 1 ? h[x][y] === 0 : induced && h[x][y] === 1) return false;
    }
    return true;
  };
  const visit = (depth: number): boolean => {
    spend();
    if (depth === k) return found(mapping);
    const v = order[depth];
    let candidates: Iterable<number> = host.nodes.map((nd) => nd.id);
    for (let i = 0; i < depth; i++) {
      const u = order[i];
      if (p[u][v] === 1) candidates = sorted(hNext[mapping[u]]);
      else if (p[v][u] === 1) candidates = sorted(hPrev[mapping[u]]);
      else continue;
      break;
    }
    for (const x of candidates) {
      if (!fits(v, x, depth)) continue;
      mapping[v] = x;
      used[x] = 1;
      const go = visit(depth + 1);
      used[x] = 0;
      mapping[v] = -1;
      if (!go) return false;
    }
    return true;
  };
  visit(0);
}

const sorted = (set: ReadonlySet<number>): number[] => [...set].sort((a, b) => a - b);

function resolveMaxSolutions(fn: string, value: number | undefined): number {
  const max = value ?? 1;
  if (max !== Infinity) assertGraphPositiveInt(fn, 'maxSolutions', max);
  return max;
}

/**
 * Find maps of one graph into another that keep adjacency (Wolfram `FindSubgraphIsomorphism`).
 *
 * Note the argument order, which is that of Wolfram: the first graph is the smaller one, the
 * pattern, and the second graph contains the copy. {@link findIsomorphicSubgraph} has the opposite
 * order. Weights, names and multiplicities are ignored. A directed and an undirected graph never
 * match.
 *
 * @param pattern - Graph to embed
 * @param host - Graph that receives the pattern
 * @param options - Induced matching, number of results and search budget
 * @returns Mappings `m`, where vertex `i` of the pattern corresponds to vertex `m[i]` of the host
 * @throws RangeError if the search exceeds `maxSteps`
 *
 * @example
 * findSubgraphIsomorphism(cycleGraph(3), completeGraph(4), { maxSolutions: Infinity }).length; // 24
 */
export function findSubgraphIsomorphism(
  pattern: GraphInput,
  host: GraphInput,
  options: SubgraphIsomorphismOptions = {}
): number[][] {
  const fn = 'findSubgraphIsomorphism';
  const small = asGraphObject(fn, pattern);
  const large = asGraphObject(fn, host);
  const max = resolveMaxSolutions(fn, options.maxSolutions);
  const spend = searchBudget(fn, resolveMaxSteps(fn, options));
  const out: number[][] = [];
  searchMappings(small, large, options.induced ?? false, spend, (m) => {
    out.push(m.slice());
    return out.length < max;
  });
  return out;
}

/**
 * Find subgraphs of a graph that are isomorphic to a pattern (Wolfram `FindIsomorphicSubgraph`).
 *
 * @param host - Graph to search in
 * @param pattern - Graph to look for
 * @param options - Induced matching, number of results and search budget. Two results never have
 *   the same vertices and edges, so one subgraph with many symmetries counts once.
 * @returns Subgraphs of the host. The vertices keep their host names and attributes, are in
 *   ascending host order and have the host index in the attribute `hostVertex`.
 * @throws RangeError if the search exceeds `maxSteps`
 */
export function findIsomorphicSubgraph(
  host: GraphInput,
  pattern: GraphInput,
  options: SubgraphIsomorphismOptions = {}
): Graph[] {
  const fn = 'findIsomorphicSubgraph';
  const large = asGraphObject(fn, host);
  const small = asGraphObject(fn, pattern);
  const max = resolveMaxSolutions(fn, options.maxSolutions);
  const spend = searchBudget(fn, resolveMaxSteps(fn, options));
  const seen = new Set<string>();
  const out: Graph[] = [];
  const patternPairs = new Map(
    small.edges.map((e) => [`${e.from}:${e.to}`, [e.from, e.to] as const])
  );
  searchMappings(small, large, options.induced ?? false, spend, (m) => {
    const verts = [...m].sort((a, b) => a - b);
    const hostEdges = [...patternPairs.values()]
      .map(([u, v]) => large.findEdge(m[u], m[v])[0])
      .sort((a, b) => a - b);
    const key = `${verts.join()}|${hostEdges.join()}`;
    if (seen.has(key)) return true;
    seen.add(key);
    const local = new Map(verts.map((v, i) => [v, i]));
    out.push(
      rebuildGraph(
        large,
        verts.map((v, id) => ({
          ...large.nodes[v],
          id,
          attributes: { ...large.nodes[v].attributes, hostVertex: v },
        })),
        hostEdges.map((i) => {
          const e = large.edges[i];
          return { ...e, from: local.get(e.from)!, to: local.get(e.to)! };
        }),
        {}
      )
    );
    return out.length < max;
  });
  return out;
}

/**
 * Test whether the first graph is isomorphic to a subgraph of the second one (Wolfram
 * `IsomorphicSubgraphQ`).
 *
 * @param pattern - Graph to embed
 * @param host - Graph that may contain it
 * @param options - Induced matching and search budget
 * @returns `true` when an embedding exists
 * @throws RangeError if the search exceeds `maxSteps`
 */
export function isIsomorphicSubgraph(
  pattern: GraphInput,
  host: GraphInput,
  options: Omit<SubgraphIsomorphismOptions, 'maxSolutions'> = {}
): boolean {
  return findSubgraphIsomorphism(pattern, host, { ...options, maxSolutions: 1 }).length > 0;
}
