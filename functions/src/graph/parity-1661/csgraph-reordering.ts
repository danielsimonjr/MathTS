/**
 * `scipy.sparse.csgraph` functions of part 3 (#1661): K shortest paths, bandwidth reduction,
 * structural rank and minimum-weight bipartite matching.
 *
 * @packageDocumentation
 */

import {
  extractSquareAdjacency,
  assertGraphPositiveInt,
  hasFiniteEdge,
  resolveDirected,
  resolveNodeIndex,
  type GraphInput,
  type GraphNodeRef,
} from '../parity-1659/types.js';
import { compareLexicographic } from '../parity-1660/graph-internals.js';
import { finiteMatrixRows } from '../parity-1660/graph-families.js';
import { biadjacencyLists, hopcroftKarp } from '../parity-1660/matching-tours.js';
import { minimumCostTransport, type TransportArc } from '../parity-1660/min-cost-flow.js';
import type { NativeMatrixInput } from '../../matrix-functions/acceleration/native-matrix-rows.js';

/** Predecessor entry of a vertex that is not on the path, as in SciPy. */
const NO_PREDECESSOR = -9999;

// ---------------------------------------------------------------------------
// K shortest paths
// ---------------------------------------------------------------------------

/** Options for {@link yen}. */
export interface YenOptions {
  /** Follow edge direction. Default: the kind of a graph object, and `true` for a matrix. */
  readonly directed?: boolean;
  /** `true` counts edges instead of adding weights. Default `false`. */
  readonly unweighted?: boolean;
  /** `true` also returns the predecessor matrix. Default `false`. */
  readonly returnPredecessors?: boolean;
}

/** Result of {@link yen} with `returnPredecessors: true`. */
export interface YenResult {
  /** Path lengths, ascending. */
  readonly distances: number[];
  /**
   * One row per path. Entry `j` is the vertex before `j` on the path, or -9999 when the path does
   * not enter `j`.
   */
  readonly predecessors: number[][];
}

interface Arc {
  readonly to: number;
  /** Weight of the edge. */
  readonly weight: number;
  /** Non-negative weight after the potential shift. */
  readonly reduced: number;
}

function sparseArcs(
  adj: readonly (readonly number[])[],
  directed: boolean,
  unweighted: boolean
): { to: number; weight: number }[][] {
  return adj.map((row, u) =>
    row.flatMap((w, v) => {
      const candidates = (directed ? [w] : [w, adj[v][u]]).filter(hasFiniteEdge);
      if (candidates.length === 0) return [];
      return [{ to: v, weight: unweighted ? 1 : Math.min(...candidates) }];
    })
  );
}

/** Shift the weights by vertex potentials, so that none is negative (Johnson). */
function reduceWeights(arcs: readonly (readonly { to: number; weight: number }[])[]): Arc[][] {
  const n = arcs.length;
  const h = new Array<number>(n).fill(0);
  if (arcs.some((list) => list.some((a) => a.weight < 0))) {
    for (let round = 0; ; round++) {
      let changed = -1;
      arcs.forEach((list, u) => {
        for (const { to, weight } of list) {
          if (h[u] + weight < h[to]) {
            h[to] = h[u] + weight;
            changed = to;
          }
        }
      });
      if (changed === -1) break;
      if (round >= n) throw new RangeError(`Negative cycle detected on node ${changed}`);
    }
  }
  return arcs.map((list, u) =>
    list.map(({ to, weight }) => ({ to, weight, reduced: Math.max(0, weight + h[u] - h[to]) }))
  );
}

/** Shortest path that avoids blocked vertices and blocked first steps; `null` when none exists. */
function shortestDetour(
  arcs: readonly (readonly Arc[])[],
  source: number,
  sink: number,
  blocked: Uint8Array,
  firstSteps: ReadonlySet<number>
): number[] | null {
  const n = arcs.length;
  const dist = new Float64Array(n).fill(Infinity);
  const previous = new Int32Array(n).fill(-1);
  const done = blocked.slice();
  dist[source] = 0;
  for (;;) {
    let u = -1;
    for (let v = 0; v < n; v++) {
      if (done[v] === 0 && dist[v] < Infinity && (u === -1 || dist[v] < dist[u])) u = v;
    }
    if (u === -1) return null;
    if (u === sink) break;
    done[u] = 1;
    for (const { to, reduced } of arcs[u]) {
      if (done[to] === 1 || (u === source && firstSteps.has(to))) continue;
      if (dist[u] + reduced < dist[to]) {
        dist[to] = dist[u] + reduced;
        previous[to] = u;
      }
    }
  }
  const path = [sink];
  while (path[path.length - 1] !== source) path.push(previous[path[path.length - 1]]);
  return path.reverse();
}

/**
 * The `k` shortest paths without repeated vertices from a source to a sink, by the algorithm of Yen
 * (`scipy.sparse.csgraph.yen`).
 *
 * @param input - Graph object or square matrix of edge lengths, where 0 is no edge
 * @param source - Start vertex
 * @param sink - End vertex
 * @param k - Largest number of paths
 * @param options - Direction, weights and predecessors
 * @returns The path lengths in ascending order, fewer than `k` when there are fewer paths, or the
 *   lengths with predecessors. Paths of equal length are in no particular order.
 * @throws RangeError if the graph has a negative cycle
 *
 * @example
 * yen([[0, 1, 2, 0], [0, 0, 0, 1], [2, 0, 0, 3], [0, 0, 0, 0]], 0, 3, 2); // [2, 5]
 */
export function yen(
  input: GraphInput,
  source: GraphNodeRef,
  sink: GraphNodeRef,
  k: number,
  options: YenOptions & { readonly returnPredecessors: true }
): YenResult;
export function yen(
  input: GraphInput,
  source: GraphNodeRef,
  sink: GraphNodeRef,
  k: number,
  options?: YenOptions
): number[];
export function yen(
  input: GraphInput,
  source: GraphNodeRef,
  sink: GraphNodeRef,
  k: number,
  options: YenOptions = {}
): number[] | YenResult {
  const fn = 'yen';
  const extracted = extractSquareAdjacency(fn, input);
  const n = extracted.adj.length;
  const place = extracted.graph ?? n;
  const s = resolveNodeIndex(fn, place, source);
  const t = resolveNodeIndex(fn, place, sink);
  assertGraphPositiveInt(fn, 'k', k);
  const directed = resolveDirected(extracted, options.directed, true);
  const arcs = reduceWeights(sparseArcs(extracted.adj, directed, options.unweighted ?? false));
  const weightOf = arcs.map((list) => new Map(list.map((a) => [a.to, a.weight])));
  const lengthOf = (path: readonly number[]): number =>
    path.slice(1).reduce((acc, v, i) => acc + weightOf[path[i]].get(v)!, 0);

  const found: { path: number[]; length: number }[] = [];
  const waiting = new Map<string, { path: number[]; length: number }>();
  const first = shortestDetour(arcs, s, t, new Uint8Array(n), new Set());
  if (first !== null) found.push({ path: first, length: lengthOf(first) });
  while (found.length > 0 && found.length < k) {
    const last = found[found.length - 1].path;
    const blocked = new Uint8Array(n);
    for (let i = 0; i + 1 < last.length; i++) {
      const root = last.slice(0, i + 1);
      const taken = new Set<number>();
      for (const { path } of found) {
        if (path.length > i + 1 && root.every((v, j) => v === path[j])) taken.add(path[i + 1]);
      }
      const spur = shortestDetour(arcs, last[i], t, blocked, taken);
      if (spur !== null) {
        const path = [...root.slice(0, -1), ...spur];
        waiting.set(path.join(), { path, length: lengthOf(path) });
      }
      blocked[last[i]] = 1;
    }
    let next: { path: number[]; length: number } | null = null;
    for (const candidate of waiting.values()) {
      if (
        next === null ||
        candidate.length < next.length ||
        (candidate.length === next.length && compareLexicographic(candidate.path, next.path) < 0)
      ) {
        next = candidate;
      }
    }
    if (next === null) break;
    waiting.delete(next.path.join());
    found.push(next);
  }
  const distances = found.map((p) => p.length);
  if (options.returnPredecessors !== true) return distances;
  const predecessors = found.map(({ path }) => {
    const row = new Array<number>(n).fill(NO_PREDECESSOR);
    for (let i = 1; i < path.length; i++) row[path[i]] = path[i - 1];
    return row;
  });
  return { distances, predecessors };
}

// ---------------------------------------------------------------------------
// Reverse Cuthill-McKee
// ---------------------------------------------------------------------------

/** Options for {@link reverseCuthillMckee}. */
export interface ReverseCuthillMckeeOptions {
  /** `true` skips the symmetrization of a matrix that is known to be symmetric. Default `false`. */
  readonly symmetricMode?: boolean;
}

/**
 * Reverse Cuthill-McKee ordering (`scipy.sparse.csgraph.reverse_cuthill_mckee`): a permutation that
 * gives a sparse symmetric matrix a small bandwidth.
 *
 * @param input - Graph object or square matrix. A matrix that is not symmetric is ordered by the
 *   pattern of `A + A^T`.
 * @param options - Symmetric mode
 * @returns `p`, where row and column `i` of the reordered matrix are row and column `p[i]` of the
 *   input: `A.map((_, i) => A.map((_, j) => A[p[i]][p[j]]))`. Vertices of equal degree are taken
 *   in index order.
 */
export function reverseCuthillMckee(
  input: GraphInput,
  options: ReverseCuthillMckeeOptions = {}
): number[] {
  const { adj } = extractSquareAdjacency('reverseCuthillMckee', input);
  const n = adj.length;
  const both = options.symmetricMode !== true;
  const lists = adj.map((row, u) =>
    [...row.keys()].filter((v) => row[v] !== 0 || (both && adj[v][u] !== 0))
  );
  // SciPy counts a diagonal entry twice.
  const degree = lists.map((list, u) => list.length + (list.includes(u) ? 1 : 0));
  const byDegree = (a: number, b: number): number => degree[a] - degree[b] || a - b;
  const seen = new Uint8Array(n);
  const order: number[] = [];
  for (const seed of [...lists.keys()].sort(byDegree)) {
    if (seen[seed] === 1) continue;
    seen[seed] = 1;
    order.push(seed);
    for (let head = order.length - 1; head < order.length; head++) {
      const fresh = lists[order[head]].filter((v) => seen[v] === 0);
      for (const v of fresh) seen[v] = 1;
      order.push(...fresh.sort(byDegree));
    }
  }
  return order.reverse();
}

// ---------------------------------------------------------------------------
// Bipartite matchings of a sparse matrix
// ---------------------------------------------------------------------------

/**
 * Structural rank (`scipy.sparse.csgraph.structural_rank`): the largest rank that a matrix with
 * this pattern of non-zero entries can have. It is the size of a maximum matching of rows and
 * columns, and an upper bound of the numeric rank.
 *
 * @param matrix - Matrix of any shape
 * @returns The structural rank
 *
 * @example
 * structuralRank([[1, 1], [1, 1]]); // 2, though the numeric rank is 1
 */
export function structuralRank(matrix: NativeMatrixInput<number[][]>): number {
  const { lists, columns } = biadjacencyLists('structuralRank', matrix);
  return hopcroftKarp(lists, columns).filter((j) => j !== -1).length;
}

/** Options for {@link minWeightFullBipartiteMatching}. */
export interface FullBipartiteMatchingOptions {
  /** `true` finds the matching of largest total weight. Default `false`. */
  readonly maximize?: boolean;
}

/** Result of {@link minWeightFullBipartiteMatching}. */
export interface FullBipartiteMatchingResult {
  /** Matched rows, ascending. */
  readonly rowInd: number[];
  /** `colInd[i]` is the column matched with row `rowInd[i]`. */
  readonly colInd: number[];
}

/**
 * Full matching of smallest total weight in a weighted bipartite graph
 * (`scipy.sparse.csgraph.min_weight_full_bipartite_matching`).
 *
 * Every row or every column, whichever are fewer, gets a partner. Unlike `hungarian`, the matrix is
 * sparse: an entry 0 is no edge.
 *
 * @param matrix - `rows x columns` matrix of weights
 * @param options - Maximization
 * @returns The matched pairs
 * @throws RangeError if no full matching exists
 *
 * @example
 * minWeightFullBipartiteMatching([[3, 1], [2, 0]]); // { rowInd: [0, 1], colInd: [1, 0] }
 */
export function minWeightFullBipartiteMatching(
  matrix: NativeMatrixInput<number[][]>,
  options: FullBipartiteMatchingOptions = {}
): FullBipartiteMatchingResult {
  const fn = 'minWeightFullBipartiteMatching';
  const rows = finiteMatrixRows(fn, matrix);
  const m = rows.length;
  const n = m === 0 ? 0 : rows[0].length;
  const size = Math.min(m, n);
  if (size === 0) return { rowInd: [], colInd: [] };
  const sign = options.maximize === true ? -1 : 1;
  const cells = rows.flatMap((row, i) =>
    row.flatMap((w, j) => (w === 0 ? [] : [{ i, j, cost: sign * w }]))
  );
  // Every full matching has `size` edges, so a constant shift of all costs changes nothing.
  const least = cells.reduce((acc, c) => Math.min(acc, c.cost), Infinity);
  const hub = m + n;
  const arcs: TransportArc[] = cells.map(({ i, j, cost }) => ({
    from: i,
    to: m + j,
    capacity: 1,
    cost: cost - least,
  }));
  const supply = new Array<number>(m + n + 1).fill(0);
  if (m <= n) {
    for (let i = 0; i < m; i++) supply[i] = 1;
    for (let j = 0; j < n; j++) arcs.push({ from: m + j, to: hub, capacity: 1, cost: 0 });
    supply[hub] = -size;
  } else {
    for (let j = 0; j < n; j++) supply[m + j] = -1;
    for (let i = 0; i < m; i++) arcs.push({ from: hub, to: i, capacity: 1, cost: 0 });
    supply[hub] = size;
  }
  const flows = minimumCostTransport(hub + 1, arcs, supply);
  if (flows === null) throw new RangeError(`${fn}: no full matching exists`);
  const pairs = cells.filter((_, e) => flows[e] === 1).sort((a, b) => a.i - b.i);
  return { rowInd: pairs.map((p) => p.i), colInd: pairs.map((p) => p.j) };
}
