/**
 * Matchings, edge covers and the postman tour (#1660).
 *
 * @packageDocumentation
 */

import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import type { Graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import { findEulerianCycle } from '../parity-1659/paths-cycles-covers.js';
import { hasFiniteEdge, type GraphEdge, type GraphInput } from '../parity-1659/types.js';
import { maximumWeightMatching, type WeightedPair } from './blossom-matching.js';
import { reachFrom, rebuildGraph, successorSets, type EdgePair } from './graph-internals.js';
import { minimumCostTransport } from './min-cost-flow.js';

/** Options for {@link findIndependentEdgeSet}. */
export interface IndependentEdgeSetOptions {
  /**
   * `false` (default) finds the most edges. `true` finds the largest total edge weight, which can
   * use fewer edges.
   */
  readonly weighted?: boolean;
}

/** Edge between every matched pair, as `[from, to]`, sorted by `from`. */
function matchedEdges(mate: readonly number[]): EdgePair[] {
  const out: EdgePair[] = [];
  mate.forEach((v, u) => {
    if (v > u) out.push([u, v]);
  });
  return out;
}

/**
 * Maximum independent edge set, that is, a maximum matching: edges that share no vertex (Wolfram
 * `FindIndependentEdgeSet`). Works for every graph, bipartite or not (Edmonds' blossom algorithm).
 * Direction and loops are ignored.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Cardinality or weight objective
 * @returns `[u, v]` pairs with `u < v`, sorted by `u`
 *
 * @example
 * findIndependentEdgeSet(petersenGraph()).length; // 5
 */
export function findIndependentEdgeSet(
  input: GraphInput,
  options: IndependentEdgeSetOptions = {}
): EdgePair[] {
  const g = asGraphObject('findIndependentEdgeSet', input);
  const weighted = options.weighted ?? false;
  const edges: WeightedPair[] = g.edges
    .filter((e) => e.from !== e.to)
    .map((e) => [e.from, e.to, weighted ? e.weight : 1]);
  return matchedEdges(maximumWeightMatching(g.nodes.length, edges, false));
}

/**
 * Minimum edge cover: the fewest edges that touch every vertex (Wolfram `FindEdgeCover`). By
 * Gallai's theorem it has `n - m` edges, where `m` is the size of a maximum matching.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `[from, to]` pairs; `[]` when a vertex has no edge, because then no cover exists
 */
export function findEdgeCover(input: GraphInput): EdgePair[] {
  const g = asGraphObject('findEdgeCover', input);
  const cover = findIndependentEdgeSet(g);
  const covered = new Set(cover.flat());
  for (const nd of g.nodes) {
    if (covered.has(nd.id)) continue;
    const e = g.edges.find((x) => x.from === nd.id || x.to === nd.id);
    if (e === undefined) return [];
    covered.add(nd.id);
    cover.push([e.from, e.to]);
  }
  // Report the stored orientation of directed edges.
  return cover.map(([u, v]) => (g.findEdge(u, v).length > 0 ? [u, v] : [v, u]));
}

/** Options for {@link maximumBipartiteMatching}. */
export interface MaximumBipartiteMatchingOptions {
  /**
   * `'row'` (default) gives for each column the matched row; `'column'` gives for each row the
   * matched column. The names are those of `perm_type` in SciPy.
   */
  readonly permType?: 'row' | 'column';
}

/**
 * Validate a biadjacency matrix (rows are one side, columns the other) and return the columns
 * with a finite, non-zero entry for each row.
 */
export function biadjacencyLists(
  fn: string,
  input: NativeMatrixInput<number[][]>
): { rows: number[][]; lists: number[][]; columns: number } {
  let rows: unknown;
  try {
    rows = nativeMatrixRows(input);
  } catch {
    throw new TypeError(`${fn}: expected a matrix`);
  }
  if (!Array.isArray(rows) || !rows.every((r) => Array.isArray(r))) {
    throw new TypeError(`${fn}: expected a matrix`);
  }
  const mat = rows as unknown[][];
  const columns = mat.length === 0 ? 0 : mat[0].length;
  const lists = mat.map((row, i) => {
    if (row.length !== columns) throw new RangeError(`${fn}: row ${i} has a different length`);
    const list: number[] = [];
    row.forEach((x, j) => {
      if (typeof x !== 'number') throw new TypeError(`${fn}: entry [${i}][${j}] must be a number`);
      if (Number.isNaN(x)) throw new RangeError(`${fn}: entry [${i}][${j}] must not be NaN`);
      if (hasFiniteEdge(x)) list.push(j);
    });
    return list;
  });
  return { rows: mat as number[][], lists, columns };
}

/** Hopcroft-Karp maximum matching; returns the column of each row, or -1. */
export function hopcroftKarp(lists: readonly (readonly number[])[], columns: number): number[] {
  const m = lists.length;
  const columnOf = new Array<number>(m).fill(-1);
  const rowOf = new Array<number>(columns).fill(-1);
  const level = new Int32Array(m);
  for (;;) {
    // Breadth-first phase: alternating distance of each row from a free row.
    level.fill(-1);
    const queue: number[] = [];
    for (let r = 0; r < m; r++) {
      if (columnOf[r] === -1) {
        level[r] = 0;
        queue.push(r);
      }
    }
    let augmentable = false;
    for (let h = 0; h < queue.length; h++) {
      const r = queue[h];
      for (const c of lists[r]) {
        const next = rowOf[c];
        if (next === -1) augmentable = true;
        else if (level[next] === -1) {
          level[next] = level[r] + 1;
          queue.push(next);
        }
      }
    }
    if (!augmentable) return columnOf;
    // Depth-first phase with an explicit stack: vertex-disjoint shortest augmenting paths.
    const cursor = new Int32Array(m);
    for (let start = 0; start < m; start++) {
      if (columnOf[start] !== -1) continue;
      const stack = [start];
      while (stack.length > 0) {
        const r = stack[stack.length - 1];
        if (cursor[r] === lists[r].length) {
          level[r] = -1;
          stack.pop();
          if (stack.length > 0) cursor[stack[stack.length - 1]]++;
          continue;
        }
        const next = rowOf[lists[r][cursor[r]]];
        if (next === -1) {
          for (const x of stack) {
            const c = lists[x][cursor[x]];
            columnOf[x] = c;
            rowOf[c] = x;
            level[x] = -1;
          }
          break;
        }
        if (level[next] === level[r] + 1) stack.push(next);
        else cursor[r]++;
      }
    }
  }
}

/**
 * Maximum matching of a bipartite graph given by its biadjacency matrix, as in
 * `scipy.sparse.csgraph.maximum_bipartite_matching`.
 *
 * Rows and columns are the two sides; every finite non-zero entry is an edge, and its value does
 * not matter. The matrix can be rectangular or a sparse MathTS matrix.
 *
 * @param input - Biadjacency matrix
 * @param options - Which side the result describes
 * @returns For each column its row (`'row'`) or for each row its column (`'column'`); -1 when
 *   unmatched. The size is maximal; which maximum matching is returned can differ from SciPy.
 *
 * @example
 * maximumBipartiteMatching([[1, 1], [1, 0]]); // [1, 0]
 */
export function maximumBipartiteMatching(
  input: NativeMatrixInput<number[][]>,
  options: MaximumBipartiteMatchingOptions = {}
): number[] {
  const fn = 'maximumBipartiteMatching';
  const permType = options.permType ?? 'row';
  if (permType !== 'row' && permType !== 'column') {
    throw new TypeError(`${fn}: permType must be 'row' or 'column'`);
  }
  const { lists, columns } = biadjacencyLists(fn, input);
  const columnOf = hopcroftKarp(lists, columns);
  if (permType === 'column') return columnOf;
  const rowOf = new Array<number>(columns).fill(-1);
  columnOf.forEach((c, r) => {
    if (c !== -1) rowOf[c] = r;
  });
  return rowOf;
}

/**
 * Postman tour: a shortest closed walk that uses every edge at least once (Wolfram
 * `FindPostmanTour`, the Chinese postman problem).
 *
 * For an undirected graph the odd vertices are paired by a minimum-weight perfect matching of their
 * distances, and for a directed graph the degree imbalances are removed by a minimum-cost flow. An
 * Eulerian cycle of the graph with the repeated edges is the tour.
 *
 * @param input - Graph object or square adjacency matrix. Edge weights are lengths.
 * @returns Vertex list with the first vertex repeated at the end; `[]` when no tour exists (no
 *   edges, or edges in different components; for a directed graph, not strongly connected)
 * @throws RangeError if an edge weight is negative
 *
 * @example
 * findPostmanTour(pathGraph(3)); // [0, 1, 2, 1, 0]
 */
export function findPostmanTour(input: GraphInput): number[] {
  const fn = 'findPostmanTour';
  const g = asGraphObject(fn, input);
  if (g.edges.length === 0) return [];
  if (g.edges.some((e) => e.weight < 0)) {
    throw new RangeError(`${fn}: edge weights must be non-negative`);
  }
  const start = g.edges[0].from;
  const reached = reachFrom(successorSets(g), [start]);
  if (g.edges.some((e) => !reached.has(e.from) || !reached.has(e.to))) return [];
  const extra = g.directed ? repeatedArcs(g) : repeatedEdges(g);
  if (extra === null) return [];
  return findEulerianCycle(rebuildGraph(g, g.nodes, [...g.edges, ...extra.map((i) => g.edges[i])]));
}

/** Edges to repeat so that every degree is even, at the smallest total length. */
function repeatedEdges(g: Graph): number[] {
  const odd = g
    .degree()
    .map((d, v) => (d % 2 === 1 ? v : -1))
    .filter((v) => v !== -1);
  if (odd.length === 0) return [];
  // Shortest paths over cheapest parallel edges, found by index so that a zero length works too.
  const n = g.nodes.length;
  const cheapest = new Map<number, number>();
  g.edges.forEach((e, i) => {
    if (e.from === e.to) return;
    for (const key of [e.from * n + e.to, e.to * n + e.from]) {
      const known = cheapest.get(key);
      if (known === undefined || g.edges[known].weight > e.weight) cheapest.set(key, i);
    }
  });
  const trees = odd.map((s) => shortestTree(g, s, cheapest));
  const pairs: WeightedPair[] = [];
  for (let a = 0; a < odd.length; a++) {
    for (let b = a + 1; b < odd.length; b++) pairs.push([a, b, -trees[a].distance[odd[b]]]);
  }
  const mate = maximumWeightMatching(odd.length, pairs, true);
  const out: number[] = [];
  mate.forEach((b, a) => {
    if (b <= a) return;
    for (let v = odd[b]; v !== odd[a]; v = trees[a].parent[v]) {
      out.push(cheapest.get(trees[a].parent[v] * n + v)!);
    }
  });
  return out;
}

/** Dijkstra from `s` over the cheapest edge of each vertex pair. */
function shortestTree(
  g: Graph,
  s: number,
  cheapest: ReadonlyMap<number, number>
): { distance: number[]; parent: number[] } {
  const n = g.nodes.length;
  const next = successorSets(g);
  const distance = new Array<number>(n).fill(Infinity);
  const parent = new Array<number>(n).fill(-1);
  const done = new Uint8Array(n);
  distance[s] = 0;
  for (;;) {
    let u = -1;
    for (let v = 0; v < n; v++) {
      if (done[v] === 0 && distance[v] < (u === -1 ? Infinity : distance[u])) u = v;
    }
    if (u === -1) return { distance, parent };
    done[u] = 1;
    for (const v of next[u]) {
      const d = distance[u] + g.edges[cheapest.get(u * n + v)!].weight;
      if (d < distance[v]) {
        distance[v] = d;
        parent[v] = u;
      }
    }
  }
}

/** Arcs to repeat so that in-degree equals out-degree, or `null` without strong connectivity. */
function repeatedArcs(g: Graph): number[] | null {
  const indeg = g.inDegree();
  const outdeg = g.outDegree();
  const supply = indeg.map((d, v) => d - outdeg[v]);
  const need = supply.reduce((acc, x) => acc + Math.max(x, 0), 0);
  const active = new Set(g.edges.flatMap((e) => [e.from, e.to]));
  const start = g.edges[0].from;
  const back = g.edges.map((e): GraphEdge => ({ ...e, from: e.to, to: e.from }));
  if (reachFrom(successorSets(rebuildGraph(g, g.nodes, back)), [start]).size !== active.size) {
    return null;
  }
  if (need === 0) return [];
  const flow = minimumCostTransport(
    g.nodes.length,
    g.edges.map((e) => ({ from: e.from, to: e.to, capacity: need, cost: e.weight })),
    supply
  );
  if (flow === null) return null;
  return flow.flatMap((f, i) => new Array<number>(Math.round(f)).fill(i));
}
