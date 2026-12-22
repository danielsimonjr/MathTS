/**
 * SciPy `scipy.sparse.csgraph` parity routines for `#1660`:
 * - `johnson` (`csgraphJohnson as johnson`): Johnson's all-pairs / multi-source
 *   shortest-path algorithm supporting negative edge weights via Bellman-Ford
 *   reweighting + binary-heap Dijkstra.
 * - `maximumBipartiteMatching` / `maximum_bipartite_matching`: Hopcroft-Karp
 *   `O(E sqrt(V))` maximum cardinality matching on rectangular biadjacency matrices.
 *
 * @packageDocumentation
 */
import type { NativeMatrixInput } from '../../matrix-functions/acceleration/native-matrix-rows.js';
import {
  p2AssertIntInRange,
  p2ExtractRectMatrix,
  p2NormalizeGraph,
  type GraphP2Input,
} from './p2-core.js';

/** Options for {@link csgraphJohnson} matching `scipy.sparse.csgraph.johnson`. */
export interface GraphP2JohnsonOptions {
  /** Treat graph as directed (default `true` for raw matrices matching SciPy, or graph's `.directed`). */
  readonly directed?: boolean;
  /** Source vertex index or array of source indices (`undefined` = all vertices). */
  readonly indices?: number | readonly number[];
  /** Return `{ distMatrix, predecessors }` instead of distances alone (camelCase). */
  readonly returnPredecessors?: boolean;
  /** SciPy snake_case alias for `returnPredecessors`. */
  readonly return_predecessors?: boolean;
  /** Ignore edge weights and treat every nonzero finite edge as weight `1`. Default `false`. */
  readonly unweighted?: boolean;
}

/** Result returned by {@link csgraphJohnson} when `returnPredecessors` is `true`. */
export interface GraphP2JohnsonResult {
  /** Shortest-path distance vector (`number[]` for scalar `indices`) or matrix (`number[][]`). */
  readonly distMatrix: number[] | number[][];
  /** Predecessor index vector/matrix (`-9999` where no path exists, matching SciPy). */
  readonly predecessors: number[] | number[][];
}

/** Output permutation orientation for {@link maximumBipartiteMatching}. */
export type BipartiteMatchingPermType = 'column' | 'row';

/** Options for {@link maximumBipartiteMatching} matching `scipy.sparse.csgraph.maximum_bipartite_matching`. */
export interface MaximumBipartiteMatchingOptions {
  /**
   * Output orientation:
   * - `'column'` (default): array of length `rows` mapping each row `i` to its matched column `j` (or `-1`).
   * - `'row'`: array of length `cols` mapping each column `j` to its matched row `i` (or `-1`).
   */
  readonly permType?: BipartiteMatchingPermType;
  /** SciPy snake_case alias for `permType`. */
  readonly perm_type?: BipartiteMatchingPermType;
}

const SCIPY_NO_PRED = -9999;

interface NeighborArc {
  readonly to: number;
  readonly weight: number;
}

/** Binary min-heap Dijkstra from a single source on non-negative edge weights. */
function p2DijkstraSingle(
  adj: readonly (readonly NeighborArc[])[],
  source: number
): { readonly dist: number[]; readonly pred: number[] } {
  const n = adj.length;
  const dist = new Array<number>(n).fill(Infinity);
  const pred = new Array<number>(n).fill(SCIPY_NO_PRED);
  dist[source] = 0;

  const heapNode: number[] = [source];
  const heapDist: number[] = [0];

  const push = (node: number, d: number): void => {
    let idx = heapNode.length;
    heapNode.push(node);
    heapDist.push(d);
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (heapDist[parent] <= heapDist[idx]) break;
      const tn = heapNode[parent];
      heapNode[parent] = heapNode[idx];
      heapNode[idx] = tn;
      const td = heapDist[parent];
      heapDist[parent] = heapDist[idx];
      heapDist[idx] = td;
      idx = parent;
    }
  };

  const pop = (): { node: number; d: number } => {
    const node = heapNode[0];
    const d = heapDist[0];
    const lastIdx = heapNode.length - 1;
    const lastN = heapNode[lastIdx];
    const lastD = heapDist[lastIdx];
    heapNode.pop();
    heapDist.pop();
    if (heapNode.length > 0) {
      heapNode[0] = lastN;
      heapDist[0] = lastD;
      let idx = 0;
      const len = heapNode.length;
      while (true) {
        const left = (idx << 1) + 1;
        const right = left + 1;
        let smallest = idx;
        if (left < len && heapDist[left] < heapDist[smallest]) smallest = left;
        if (right < len && heapDist[right] < heapDist[smallest]) smallest = right;
        if (smallest === idx) break;
        const tn = heapNode[idx];
        heapNode[idx] = heapNode[smallest];
        heapNode[smallest] = tn;
        const td = heapDist[idx];
        heapDist[idx] = heapDist[smallest];
        heapDist[smallest] = td;
        idx = smallest;
      }
    }
    return { node, d };
  };

  while (heapNode.length > 0) {
    const { node: u, d } = pop();
    if (d > dist[u]) continue;
    const edges = adj[u];
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const nd = d + e.weight;
      if (nd < dist[e.to]) {
        dist[e.to] = nd;
        pred[e.to] = u;
        push(e.to, nd);
      }
    }
  }
  return { dist, pred };
}

/**
 * Compute shortest paths using Johnson's algorithm (Bellman-Ford vertex potentials +
 * Dijkstra), matching `scipy.sparse.csgraph.johnson`.
 *
 * Handles negative edge weights in sparse graphs efficiently and throws `RangeError`
 * if a negative-weight cycle is reachable. Unreachable pairs have distance `Infinity`
 * and predecessor `-9999` (exact SciPy convention).
 *
 * Exported publicly as `johnson`.
 *
 * @param input - Graph object or square `n x n` weighted adjacency matrix (`0` or `Infinity` = no edge).
 * @param options - Optional `{ directed, indices, returnPredecessors, return_predecessors, unweighted }`.
 * @returns Distance matrix/vector, or `{ distMatrix, predecessors }` when `returnPredecessors: true`.
 * @throws TypeError if `input` or `options` has an invalid type.
 * @throws RangeError if matrix is non-square, `indices` is out of bounds, or a negative cycle exists.
 */
export function csgraphJohnson(
  input: GraphP2Input,
  options?: GraphP2JohnsonOptions & {
    readonly returnPredecessors?: false;
    readonly return_predecessors?: false;
  }
): number[] | number[][];
export function csgraphJohnson(
  input: GraphP2Input,
  options: GraphP2JohnsonOptions &
    ({ readonly returnPredecessors: true } | { readonly return_predecessors: true })
): GraphP2JohnsonResult;
export function csgraphJohnson(
  input: GraphP2Input,
  options: GraphP2JohnsonOptions = {}
): number[] | number[][] | GraphP2JohnsonResult {
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError('johnson: options must be an object');
  }
  const g = p2NormalizeGraph('johnson', input, options.directed, {
    defaultDirectedForMatrix: true,
    allowNonFiniteAdj: true,
  });
  const n = g.n;
  const directed = g.directed;
  const unweighted = options.unweighted ?? false;
  const returnPred = options.returnPredecessors ?? options.return_predecessors ?? false;

  let sources: number[];
  let single = false;
  if (options.indices === undefined) {
    sources = Array.from({ length: n }, (_, i) => i);
  } else if (typeof options.indices === 'number') {
    single = true;
    sources = [p2AssertIntInRange('johnson', 'indices', options.indices, 0, Math.max(0, n - 1))];
  } else if (Array.isArray(options.indices)) {
    sources = options.indices.map((idx, pos) =>
      p2AssertIntInRange('johnson', `indices[${pos}]`, idx, 0, Math.max(0, n - 1))
    );
  } else {
    throw new TypeError('johnson: indices must be an integer or array of integers');
  }

  // Build adjacency matching SciPy csgraph convention:
  // for undirected raw matrices, SciPy takes the minimum nonzero entry of (i,j) and (j,i).
  const neighbors: NeighborArc[][] = Array.from({ length: n }, () => []);
  const arcList: { readonly u: number; readonly v: number; readonly w: number }[] = [];
  let hasNegative = false;

  if (directed) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const raw = g.adj[i][j];
        if (raw !== 0 && Number.isFinite(raw)) {
          const w = unweighted ? 1 : raw;
          if (w < 0) hasNegative = true;
          neighbors[i].push({ to: j, weight: w });
          arcList.push({ u: i, v: j, w });
        }
      }
    }
  } else {
    for (let i = 0; i < n; i++) {
      for (let j = i; j < n; j++) {
        const a = g.adj[i][j];
        const b = g.adj[j][i];
        const aOk = a !== 0 && Number.isFinite(a);
        const bOk = b !== 0 && Number.isFinite(b);
        if (!aOk && !bOk) continue;
        const raw = aOk && bOk ? Math.min(a, b) : aOk ? a : b;
        const w = unweighted ? 1 : raw;
        if (w < 0) hasNegative = true;
        neighbors[i].push({ to: j, weight: w });
        arcList.push({ u: i, v: j, w });
        if (i !== j) {
          neighbors[j].push({ to: i, weight: w });
          arcList.push({ u: j, v: i, w });
        }
      }
    }
  }

  let reweighted: NeighborArc[][] = neighbors;
  const h = new Float64Array(n);

  if (hasNegative) {
    for (let iter = 0; iter < n; iter++) {
      let updated = false;
      for (let i = 0; i < arcList.length; i++) {
        const { u, v, w } = arcList[i];
        if (h[u] + w < h[v]) {
          h[v] = h[u] + w;
          updated = true;
        }
      }
      if (!updated) break;
    }
    for (let i = 0; i < arcList.length; i++) {
      const { u, v, w } = arcList[i];
      if (h[u] + w < h[v]) {
        throw new RangeError(`johnson: negative cycle detected on node ${u}`);
      }
    }
    reweighted = Array.from({ length: n }, (_, u) =>
      neighbors[u].map((e) => ({ to: e.to, weight: e.weight + h[u] - h[e.to] }))
    );
  }

  const runFrom = (s: number): { readonly dist: number[]; readonly pred: number[] } => {
    const res = p2DijkstraSingle(reweighted, s);
    if (hasNegative) {
      const hs = h[s];
      for (let v = 0; v < n; v++) {
        if (res.dist[v] < Infinity) {
          res.dist[v] = res.dist[v] - hs + h[v];
        }
      }
    }
    return res;
  };

  if (single) {
    const { dist, pred } = runFrom(sources[0]);
    return returnPred ? { distMatrix: dist, predecessors: pred } : dist;
  }
  const distMatrix: number[][] = new Array(sources.length);
  const predecessors: number[][] = new Array(sources.length);
  for (let i = 0; i < sources.length; i++) {
    const { dist, pred } = runFrom(sources[i]);
    distMatrix[i] = dist;
    predecessors[i] = pred;
  }
  return returnPred ? { distMatrix, predecessors } : distMatrix;
}

/**
 * Compute a maximum-cardinality matching of a bipartite graph represented by a
 * rectangular `m x n` biadjacency matrix using the Hopcroft-Karp algorithm
 * (`O(E sqrt(V))`), matching `scipy.sparse.csgraph.maximum_bipartite_matching`.
 *
 * Nonzero entries in `biadjacency[i][j]` represent edges between left (row) vertex `i`
 * and right (column) vertex `j`. Unlike `hungarian`, supports arbitrary rectangular
 * `m x n` matrices (including `m === 0` or `n === 0`).
 *
 * Also exported as `maximum_bipartite_matching` for exact SciPy name parity.
 *
 * @param biadjacency - Rectangular `m x n` numeric matrix (`0` = no edge, nonzero = edge).
 * @param permTypeOrOptions - `'column'` (default), `'row'`, or `{ permType?, perm_type? }`.
 * @returns Array of matched partner indices (`-1` for unmatched vertices).
 * @throws TypeError if `biadjacency` or `permTypeOrOptions` has an invalid type.
 * @throws RangeError if matrix is ragged, contains `NaN`, or `permType` is invalid.
 */
export function maximumBipartiteMatching(
  biadjacency: NativeMatrixInput<number[][]>,
  permTypeOrOptions: BipartiteMatchingPermType | MaximumBipartiteMatchingOptions = 'column'
): number[] {
  let permType: BipartiteMatchingPermType = 'column';
  if (typeof permTypeOrOptions === 'string') {
    if (permTypeOrOptions !== 'column' && permTypeOrOptions !== 'row') {
      throw new RangeError(
        `maximumBipartiteMatching: permType must be 'column' or 'row' (got '${permTypeOrOptions}')`
      );
    }
    permType = permTypeOrOptions;
  } else if (
    typeof permTypeOrOptions === 'object' &&
    permTypeOrOptions !== null &&
    !Array.isArray(permTypeOrOptions)
  ) {
    const raw = permTypeOrOptions.permType ?? permTypeOrOptions.perm_type ?? 'column';
    if (raw !== 'column' && raw !== 'row') {
      throw new RangeError(
        `maximumBipartiteMatching: permType must be 'column' or 'row' (got '${String(raw)}')`
      );
    }
    permType = raw;
  } else {
    throw new TypeError('maximumBipartiteMatching: permType must be "column", "row", or options');
  }

  const mat = p2ExtractRectMatrix('maximumBipartiteMatching', biadjacency, false);
  const rows = mat.length;
  const cols = rows === 0 ? 0 : mat[0].length;
  if (rows === 0 || cols === 0) {
    return new Array<number>(permType === 'column' ? rows : cols).fill(-1);
  }

  const adj: number[][] = Array.from({ length: rows }, (_, r) => {
    const list: number[] = [];
    const row = mat[r];
    for (let c = 0; c < cols; c++) {
      if (row[c] !== 0) list.push(c);
    }
    return list;
  });

  // Hopcroft-Karp algorithm
  const pairU = new Int32Array(rows).fill(-1);
  const pairV = new Int32Array(cols).fill(-1);
  const dist = new Int32Array(rows);
  const queue = new Int32Array(rows);
  const INF_DIST = 0x3fffffff;

  const bfs = (): boolean => {
    let head = 0;
    let tail = 0;
    let foundAugmenting = false;
    for (let u = 0; u < rows; u++) {
      if (pairU[u] === -1) {
        dist[u] = 0;
        queue[tail++] = u;
      } else {
        dist[u] = INF_DIST;
      }
    }
    while (head < tail) {
      const u = queue[head++];
      const du = dist[u];
      const nbrs = adj[u];
      for (let i = 0; i < nbrs.length; i++) {
        const v = nbrs[i];
        const nextU = pairV[v];
        if (nextU === -1) {
          foundAugmenting = true;
        } else if (dist[nextU] === INF_DIST) {
          dist[nextU] = du + 1;
          queue[tail++] = nextU;
        }
      }
    }
    return foundAugmenting;
  };

  const dfs = (u: number): boolean => {
    const du = dist[u];
    const nbrs = adj[u];
    for (let i = 0; i < nbrs.length; i++) {
      const v = nbrs[i];
      const nextU = pairV[v];
      if (nextU === -1 || (dist[nextU] === du + 1 && dfs(nextU))) {
        pairU[u] = v;
        pairV[v] = u;
        return true;
      }
    }
    dist[u] = INF_DIST;
    return false;
  };

  while (bfs()) {
    for (let u = 0; u < rows; u++) {
      if (pairU[u] === -1) {
        dfs(u);
      }
    }
  }

  return permType === 'column' ? Array.from(pairU) : Array.from(pairV);
}
