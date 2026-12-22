/**
 * SciPy `scipy.sparse.csgraph` parity routines for #1661:
 * - `min_weight_full_bipartite_matching`
 * - `reconstruct_path`
 * - `reverse_cuthill_mckee`
 * - `structural_rank`
 * - `yen`
 *
 * All five routines accept dense 2D arrays, MathTS Matrix objects, or CSR
 * sparse descriptors (`{ indptr, indices, data, shape }`) and follow SciPy 1.18.1
 * conventions (zero = absent edge in csgraph matrices, `-9999` predecessor
 * sentinel, ascending `rowInd` in matching results).
 *
 * @packageDocumentation
 */

import {
  p3AssertPositiveInt,
  p3ExtractRectMatrix,
  p3ExtractSquareMatrix,
  p3IsGraphObject,
  type P3Graph,
  type P3MatrixInput,
} from './p3-core.js';

/** Sentinel used by SciPy `csgraph` predecessor arrays to indicate no predecessor. */
const NO_PREDECESSOR = -9999;

/** Options for {@link min_weight_full_bipartite_matching}. */
export interface MinWeightFullBipartiteMatchingOptions {
  /** If `true`, compute a maximum-weight full matching instead of minimum-weight. Default `false`. */
  readonly maximize?: boolean;
}

/** Result returned by {@link min_weight_full_bipartite_matching}. */
export interface BipartiteMatchingResult {
  /** Matched row indices, sorted in ascending order (length `min(rows, cols)`). */
  readonly rowInd: number[];
  /** Matched column indices corresponding to each entry in `rowInd`. */
  readonly colInd: number[];
  /** Sum of weights of the selected edges in the input biadjacency matrix. */
  readonly totalWeight: number;
}

/** Options for {@link yen}. */
export interface YenOptions {
  /** If `true` (default), treat the adjacency matrix as directed. */
  readonly directed?: boolean;
  /** If `true`, include the `(M x N)` SciPy-style predecessor matrix (`-9999` sentinel). Default `false`. */
  readonly returnPredecessors?: boolean;
  /** If `true`, treat every nonzero finite edge weight as `1`. Default `false`. */
  readonly unweighted?: boolean;
}

/** Result returned by {@link yen}. */
export interface YenResult {
  /** Total path lengths of the found shortest loopless paths, in non-decreasing order. */
  readonly distances: number[];
  /** Sequence of 0-based vertex indices for each shortest path from `source` to `sink`. */
  readonly paths: number[][];
  /** Optional SciPy-compatible predecessor matrix (`-9999` sentinel) when `returnPredecessors` is `true`. */
  readonly predecessors?: number[][];
}

function toSquareInput(
  input: P3MatrixInput | P3Graph,
  label: string,
  allowInfinity = false
): { readonly n: number; readonly matrix: number[][] } {
  if (p3IsGraphObject(input)) {
    const matrix = input.toAdjacency({ weighted: true, multiEdge: 'min' });
    return { n: matrix.length, matrix };
  }
  return p3ExtractSquareMatrix(input, label, { allowInfinity });
}

/**
 * Exact Hopcroft-Karp maximum-cardinality bipartite matching on an adjacency
 * list `adj[u]` (`0 <= u < leftCount`, neighbors in `0..rightCount - 1`).
 */
function hopcroftKarpSize(
  leftCount: number,
  rightCount: number,
  adj: readonly (readonly number[])[]
): number {
  const pairU = new Int32Array(leftCount).fill(-1);
  const pairV = new Int32Array(rightCount).fill(-1);
  const dist = new Int32Array(leftCount);
  const queue = new Int32Array(leftCount);

  const bfs = (): boolean => {
    let head = 0;
    let tail = 0;
    let foundFree = false;
    for (let u = 0; u < leftCount; u++) {
      if (pairU[u] === -1) {
        dist[u] = 0;
        queue[tail++] = u;
      } else {
        dist[u] = -1;
      }
    }
    while (head < tail) {
      const u = queue[head++];
      const nextDist = dist[u] + 1;
      for (const v of adj[u]) {
        const matchedU = pairV[v];
        if (matchedU === -1) {
          foundFree = true;
        } else if (dist[matchedU] === -1) {
          dist[matchedU] = nextDist;
          queue[tail++] = matchedU;
        }
      }
    }
    return foundFree;
  };

  const dfs = (u: number): boolean => {
    const nextDist = dist[u] + 1;
    for (const v of adj[u]) {
      const matchedU = pairV[v];
      if (matchedU === -1 || (dist[matchedU] === nextDist && dfs(matchedU))) {
        pairU[u] = v;
        pairV[v] = u;
        return true;
      }
    }
    dist[u] = -1;
    return false;
  };

  let matching = 0;
  while (bfs()) {
    for (let u = 0; u < leftCount; u++) {
      if (pairU[u] === -1 && dfs(u)) {
        matching++;
      }
    }
  }
  return matching;
}

/**
 * Compute the structural rank of a rectangular or square graph / matrix.
 *
 * The structural rank equals the maximum cardinality matching of the bipartite
 * graph induced by the nonzero entries of `graph` (an upper bound on the
 * numerical matrix rank). Matches `scipy.sparse.csgraph.structural_rank`.
 *
 * @param graph - Dense 2D array, MathTS Matrix, CSR matrix, or graph object
 * @returns Integer structural rank in `[0, min(rows, cols)]`
 *
 * @example
 * structural_rank([[1, 0, 0], [0, 0, 1], [1, 0, 1], [0, 0, 0]]) // => 2
 */
export function structural_rank(graph: P3MatrixInput | P3Graph): number {
  const { rows, cols, matrix } = p3IsGraphObject(graph)
    ? (() => {
        const m = graph.toAdjacency({ weighted: false });
        return { rows: m.length, cols: m.length, matrix: m };
      })()
    : p3ExtractRectMatrix(graph, 'structural_rank');

  if (rows === 0 || cols === 0) return 0;

  // Build adjacency on the smaller side for optimal Hopcroft-Karp performance.
  if (rows <= cols) {
    const adj = matrix.map((row) => {
      const neighbors: number[] = [];
      for (let c = 0; c < cols; c++) {
        if (row[c] !== 0) neighbors.push(c);
      }
      return neighbors;
    });
    return hopcroftKarpSize(rows, cols, adj);
  }
  const adj: number[][] = [];
  for (let c = 0; c < cols; c++) {
    const neighbors: number[] = [];
    for (let r = 0; r < rows; r++) {
      if (matrix[r][c] !== 0) neighbors.push(r);
    }
    adj.push(neighbors);
  }
  return hopcroftKarpSize(cols, rows, adj);
}

/**
 * Solve exact minimum-weight full matching on a sparse/present-edge bipartite
 * cost matrix with `rows <= cols`, where `present[r][c]` indicates edge presence.
 */
function solveSparseRectangularMatching(
  cost: readonly (readonly number[])[],
  present: readonly Uint8Array[],
  rows: number,
  cols: number
): number[] {
  // Shift all present edge weights so every present weight is >= 0.
  // Every full matching selects exactly `rows` edges, so adding a constant
  // preserves exact optimality while maintaining non-negative Hungarian potentials.
  let minWeight = Infinity;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (present[r][c] === 1 && cost[r][c] < minWeight) {
        minWeight = cost[r][c];
      }
    }
  }
  const shift = minWeight < 0 ? -minWeight : 0;

  const u = new Float64Array(rows + 1);
  const v = new Float64Array(cols + 1);
  const p = new Int32Array(cols + 1); // p[j]: 1-based row matched to 1-based column j
  const way = new Int32Array(cols + 1);

  for (let i = 1; i <= rows; i++) {
    p[0] = i;
    let j0 = 0;
    const minv = new Float64Array(cols + 1).fill(Infinity);
    const used = new Uint8Array(cols + 1);

    do {
      used[j0] = 1;
      const i0 = p[j0];
      let delta = Infinity;
      let j1 = -1;
      const rowPresent = present[i0 - 1];
      const rowCost = cost[i0 - 1];

      for (let j = 1; j <= cols; j++) {
        if (used[j] === 1) continue;
        if (rowPresent[j - 1] === 1) {
          const cur = rowCost[j - 1] + shift - u[i0] - v[j];
          if (cur < minv[j]) {
            minv[j] = cur;
            way[j] = j0;
          }
        }
        if (minv[j] < delta) {
          delta = minv[j];
          j1 = j;
        }
      }

      if (j1 === -1 || !Number.isFinite(delta)) {
        throw new RangeError('min_weight_full_bipartite_matching: no full matching exists');
      }

      for (let j = 0; j <= cols; j++) {
        if (used[j] === 1) {
          u[p[j]] += delta;
          v[j] -= delta;
        } else if (Number.isFinite(minv[j])) {
          minv[j] -= delta;
        }
      }
      j0 = j1;
    } while (p[j0] !== 0);

    while (j0 !== 0) {
      const j1 = way[j0];
      p[j0] = p[j1];
      j0 = j1;
    }
  }

  const assignment = new Array<number>(rows).fill(-1);
  for (let j = 1; j <= cols; j++) {
    if (p[j] > 0) {
      assignment[p[j] - 1] = j - 1;
    }
  }
  return assignment;
}

/**
 * Find a minimum-weight (or maximum-weight) full matching of a bipartite graph.
 *
 * Matches `scipy.sparse.csgraph.min_weight_full_bipartite_matching`: zero
 * entries denote absent edges (matching sparse CSR convention), rectangular
 * `m x n` biadjacency matrices match `min(m, n)` pairs, and infeasible inputs
 * throw `RangeError('min_weight_full_bipartite_matching: no full matching exists')`.
 *
 * @param biadjacency - Rectangular or square biadjacency matrix (dense, Matrix, or CSR)
 * @param options - Optional `{ maximize?: boolean }` or boolean `maximize` flag
 * @returns `{ rowInd, colInd, totalWeight }` with `rowInd` sorted ascending
 *
 * @example
 * min_weight_full_bipartite_matching([[0, 1, 2], [3, 0, 4]])
 * // => { rowInd: [0, 1], colInd: [1, 0], totalWeight: 4 }
 */
export function min_weight_full_bipartite_matching(
  biadjacency: P3MatrixInput | P3Graph,
  options?: boolean | MinWeightFullBipartiteMatchingOptions
): BipartiteMatchingResult {
  const maximize =
    typeof options === 'boolean'
      ? options
      : options !== undefined && typeof options === 'object'
        ? (options.maximize ?? false)
        : false;
  if (
    options !== undefined &&
    typeof options !== 'boolean' &&
    (typeof options !== 'object' || options === null)
  ) {
    throw new TypeError('min_weight_full_bipartite_matching: options must be a boolean or object');
  }

  const { rows, cols, matrix } = p3IsGraphObject(biadjacency)
    ? (() => {
        const m = biadjacency.toAdjacency({ weighted: true, multiEdge: 'min' });
        return { rows: m.length, cols: m.length, matrix: m };
      })()
    : p3ExtractRectMatrix(biadjacency, 'min_weight_full_bipartite_matching');

  if (rows === 0 || cols === 0) {
    return { rowInd: [], colInd: [], totalWeight: 0 };
  }

  const targetSize = Math.min(rows, cols);
  if (rows <= cols) {
    const adj: number[][] = Array.from({ length: rows }, () => []);
    const present: Uint8Array[] = Array.from({ length: rows }, () => new Uint8Array(cols));
    const effCost: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const val = matrix[r][c];
        if (val !== 0) {
          adj[r].push(c);
          present[r][c] = 1;
          effCost[r][c] = maximize ? -val : val;
        }
      }
    }
    if (hopcroftKarpSize(rows, cols, adj) < targetSize) {
      throw new RangeError('min_weight_full_bipartite_matching: no full matching exists');
    }
    const colForRow = solveSparseRectangularMatching(effCost, present, rows, cols);
    const rowInd: number[] = [];
    const colInd: number[] = [];
    let totalWeight = 0;
    for (let r = 0; r < rows; r++) {
      const c = colForRow[r];
      rowInd.push(r);
      colInd.push(c);
      totalWeight += matrix[r][c];
    }
    return { rowInd, colInd, totalWeight };
  }

  // Transpose when rows > cols so cols <= rows.
  const adj: number[][] = Array.from({ length: cols }, () => []);
  const present: Uint8Array[] = Array.from({ length: cols }, () => new Uint8Array(rows));
  const effCost: number[][] = Array.from({ length: cols }, () => new Array<number>(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const val = matrix[r][c];
      if (val !== 0) {
        adj[c].push(r);
        present[c][r] = 1;
        effCost[c][r] = maximize ? -val : val;
      }
    }
  }
  if (hopcroftKarpSize(cols, rows, adj) < targetSize) {
    throw new RangeError('min_weight_full_bipartite_matching: no full matching exists');
  }
  const rowForCol = solveSparseRectangularMatching(effCost, present, cols, rows);
  const pairs: { r: number; c: number }[] = [];
  for (let c = 0; c < cols; c++) {
    pairs.push({ r: rowForCol[c], c });
  }
  pairs.sort((a, b) => a.r - b.r);

  const rowInd: number[] = [];
  const colInd: number[] = [];
  let totalWeight = 0;
  for (const pair of pairs) {
    rowInd.push(pair.r);
    colInd.push(pair.c);
    totalWeight += matrix[pair.r][pair.c];
  }
  return { rowInd, colInd, totalWeight };
}

/**
 * Reconstruct a shortest-path tree adjacency matrix from a predecessor array.
 *
 * Matches `scipy.sparse.csgraph.reconstruct_path(csgraph, predecessors, directed=True)`:
 * given an `n x n` graph matrix and a 1D predecessor array (length `n`, with
 * negative entries such as `-9999` meaning no predecessor), returns an `n x n`
 * matrix containing only the edges `(predecessors[j], j)` weighted by `csgraph`.
 * When `directed` is `false` and `csgraph[p][j] === 0`, falls back to `csgraph[j][p]`.
 *
 * @param csgraph - Square `n x n` graph matrix (dense, Matrix, CSR, or graph object)
 * @param predecessors - 1D predecessor array of length `n` (or 2D `m x n` predecessor matrix)
 * @param directed - If `true` (default), read edge weights directionally as `csgraph[p][j]`
 * @returns `n x n` reconstructed path-tree weighted matrix
 *
 * @example
 * reconstruct_path([[0, 1, 2], [0, 0, 3], [0, 0, 0]], [-9999, 0, 0])
 * // => [[0, 1, 2], [0, 0, 0], [0, 0, 0]]
 */
export function reconstruct_path(
  csgraph: P3MatrixInput | P3Graph,
  predecessors: readonly number[] | readonly (readonly number[])[],
  directed = true
): number[][] {
  if (typeof directed !== 'boolean') {
    throw new TypeError('reconstruct_path: directed must be a boolean');
  }
  const { n, matrix } = toSquareInput(csgraph, 'reconstruct_path');

  if (!Array.isArray(predecessors)) {
    throw new TypeError('reconstruct_path: predecessors must be a 1D or 2D array of integers');
  }

  const out: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  if (n === 0) {
    if (predecessors.length !== 0) {
      throw new RangeError('reconstruct_path: predecessors length mismatch for empty graph');
    }
    return out;
  }

  const applyRow = (row: readonly number[]): void => {
    if (row.length !== n) {
      throw new RangeError(
        `reconstruct_path: predecessor row must have length ${n}, got ${row.length}`
      );
    }
    for (let j = 0; j < n; j++) {
      const p = row[j];
      if (typeof p !== 'number' || !Number.isInteger(p)) {
        throw new TypeError(`reconstruct_path: predecessor at index ${j} must be an integer`);
      }
      if (p < 0) continue; // sentinel (-9999 or -1)
      if (p >= n) {
        throw new RangeError(`reconstruct_path: predecessor ${p} out of range [0, ${n})`);
      }
      let w = matrix[p][j];
      if (!directed && w === 0) {
        w = matrix[j][p];
      }
      out[p][j] = w;
    }
  };

  if (predecessors.length > 0 && Array.isArray(predecessors[0])) {
    for (const row of predecessors) {
      if (!Array.isArray(row)) {
        throw new TypeError('reconstruct_path: mixed 1D/2D predecessors array');
      }
      applyRow(row);
    }
  } else {
    const flatRow: number[] = [];
    for (const item of predecessors) {
      if (typeof item !== 'number') {
        throw new TypeError('reconstruct_path: predecessor entries must be integers');
      }
      flatRow.push(item);
    }
    applyRow(flatRow);
  }

  return out;
}

/**
 * Compute the Reverse Cuthill-McKee (RCM) bandwidth-reducing vertex permutation.
 *
 * Matches `scipy.sparse.csgraph.reverse_cuthill_mckee(graph, symmetric_mode=False)`:
 * symmetrizes the nonzero pattern when `symmetricMode` is `false`, locates a
 * pseudo-peripheral starting node per connected component via the George-Liu
 * heuristic, performs ascending-degree breadth-first ordering, and reverses
 * the permutation.
 *
 * @param graph - Square `n x n` matrix (dense, Matrix, CSR) or graph object
 * @param symmetricMode - If `true`, assumes `graph` already has a symmetric sparsity pattern. Default `false`.
 * @returns Permutation array of length `n` containing `0..n-1`
 *
 * @example
 * reverse_cuthill_mckee([[0,1,0,0,1],[1,0,1,0,0],[0,1,0,1,0],[0,0,1,0,1],[1,0,0,1,0]])
 */
export function reverse_cuthill_mckee(
  graph: P3MatrixInput | P3Graph,
  symmetricMode = false
): number[] {
  if (typeof symmetricMode !== 'boolean') {
    throw new TypeError('reverse_cuthill_mckee: symmetricMode must be a boolean');
  }
  const { n, matrix } = toSquareInput(graph, 'reverse_cuthill_mckee');
  if (n === 0) return [];

  // Build undirected neighbor lists (excluding self-loops).
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      if (matrix[i][j] !== 0 || (!symmetricMode && matrix[j][i] !== 0)) {
        adj[i].push(j);
      }
    }
  }
  const deg = new Int32Array(n);
  for (let i = 0; i < n; i++) deg[i] = adj[i].length;
  // Pre-sort each vertex's neighbors by ascending degree (tie-break: vertex index).
  for (let i = 0; i < n; i++) {
    adj[i].sort((a, b) => deg[a] - deg[b] || a - b);
  }

  // Order candidate seeds by ascending degree (matching SciPy's degree sort).
  const orderByDeg = Array.from({ length: n }, (_, i) => i).sort(
    (a, b) => deg[a] - deg[b] || a - b
  );

  const visited = new Uint8Array(n);
  const result: number[] = [];

  // George-Liu pseudo-peripheral vertex finder within an unvisited component.
  const findPseudoPeripheral = (start: number): number => {
    let curr = start;
    const level = new Int32Array(n);
    const bfsQueue = new Int32Array(n);

    const runLevelBfs = (root: number): { maxLevel: number; deepestMinDegNode: number } => {
      level.fill(-1);
      let head = 0;
      let tail = 0;
      level[root] = 0;
      bfsQueue[tail++] = root;
      let maxLevel = 0;
      while (head < tail) {
        const u = bfsQueue[head++];
        const lu = level[u];
        if (lu > maxLevel) maxLevel = lu;
        for (const v of adj[u]) {
          if (level[v] === -1) {
            level[v] = lu + 1;
            bfsQueue[tail++] = v;
          }
        }
      }
      let bestNode = root;
      let bestDeg = Infinity;
      for (let idx = 0; idx < tail; idx++) {
        const u = bfsQueue[idx];
        if (level[u] === maxLevel && deg[u] < bestDeg) {
          bestDeg = deg[u];
          bestNode = u;
        }
      }
      return { maxLevel, deepestMinDegNode: bestNode };
    };

    let { maxLevel, deepestMinDegNode } = runLevelBfs(curr);
    for (let iter = 0; iter < n; iter++) {
      const next = runLevelBfs(deepestMinDegNode);
      if (next.maxLevel > maxLevel) {
        curr = deepestMinDegNode;
        maxLevel = next.maxLevel;
        deepestMinDegNode = next.deepestMinDegNode;
      } else {
        break;
      }
    }
    return curr;
  };

  for (const seed of orderByDeg) {
    if (visited[seed] === 1) continue;
    const start = deg[seed] === 0 ? seed : findPseudoPeripheral(seed);
    const compOrder: number[] = [start];
    visited[start] = 1;

    let head = 0;
    while (head < compOrder.length) {
      const u = compOrder[head++];
      for (const v of adj[u]) {
        if (visited[v] === 0) {
          visited[v] = 1;
          compOrder.push(v);
        }
      }
    }
    // Reverse component order (Reverse Cuthill-McKee).
    for (let k = compOrder.length - 1; k >= 0; k--) {
      result.push(compOrder[k]);
    }
  }

  return result;
}

interface YenPathCandidate {
  readonly cost: number;
  readonly path: number[];
}

function comparePathsLex(a: readonly number[], b: readonly number[]): number {
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return a.length - b.length;
}

function dijkstraConstrained(
  n: number,
  adj: readonly (readonly { readonly to: number; readonly weight: number }[])[],
  source: number,
  sink: number,
  bannedNodes: Uint8Array,
  bannedEdges: ReadonlySet<number>
): YenPathCandidate | null {
  if (bannedNodes[source] === 1 || bannedNodes[sink] === 1) return null;
  if (source === sink) return { cost: 0, path: [source] };

  const dist = new Float64Array(n).fill(Infinity);
  const parent = new Int32Array(n).fill(-1);
  const closed = new Uint8Array(n);
  dist[source] = 0;

  for (let step = 0; step < n; step++) {
    let u = -1;
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      if (closed[i] === 0 && bannedNodes[i] === 0 && dist[i] < best) {
        best = dist[i];
        u = i;
      }
    }
    if (u === -1 || u === sink) break;
    closed[u] = 1;

    const uBase = u * n;
    for (const edge of adj[u]) {
      const v = edge.to;
      if (closed[v] === 1 || bannedNodes[v] === 1) continue;
      if (bannedEdges.has(uBase + v)) continue;
      const cand = dist[u] + edge.weight;
      if (cand < dist[v]) {
        dist[v] = cand;
        parent[v] = u;
      }
    }
  }

  if (!Number.isFinite(dist[sink])) return null;

  const path: number[] = [];
  for (let v = sink; v !== -1; v = parent[v]) {
    path.push(v);
    if (v === source) break;
  }
  path.reverse();
  return { cost: dist[sink], path };
}

/**
 * Find the `K` shortest loopless simple paths from `source` to `sink` using
 * Yen's algorithm.
 *
 * Matches `scipy.sparse.csgraph.yen(csgraph, source, sink, K, directed=True,
 * return_predecessors=False, unweighted=False)`. Zero entries indicate absent
 * edges, negative edge weights throw `RangeError`, and fewer than `K` paths may
 * be returned if fewer distinct loopless paths exist.
 *
 * @param graph - Square `n x n` non-negative weighted graph matrix (dense, Matrix, CSR) or graph object
 * @param source - 0-based source vertex index
 * @param sink - 0-based target vertex index
 * @param K - Maximum number of shortest loopless paths to find (`>= 1`)
 * @param options - Optional `{ directed, returnPredecessors, unweighted }`
 * @returns `{ distances, paths, predecessors? }`
 *
 * @example
 * yen([[0,1,2,0],[0,0,1,3],[0,0,0,1],[0,0,0,0]], 0, 3, 2)
 * // => { distances: [3, 3], paths: [[0, 1, 2, 3], [0, 2, 3]] }
 */
export function yen(
  graph: P3MatrixInput | P3Graph,
  source: number,
  sink: number,
  K: number,
  options?: YenOptions
): YenResult {
  const { n, matrix } = toSquareInput(graph, 'yen', true);
  const kCount = p3AssertPositiveInt(K, 'yen K');

  if (typeof source !== 'number' || !Number.isInteger(source) || source < 0 || source >= n) {
    throw new RangeError(`yen: source ${String(source)} out of range [0, ${n})`);
  }
  if (typeof sink !== 'number' || !Number.isInteger(sink) || sink < 0 || sink >= n) {
    throw new RangeError(`yen: sink ${String(sink)} out of range [0, ${n})`);
  }

  const directed = options?.directed ?? (p3IsGraphObject(graph) ? graph.directed : true);
  const returnPredecessors = options?.returnPredecessors ?? false;
  const unweighted = options?.unweighted ?? false;

  // Build non-negative adjacency list (treating 0 and +Infinity as absent).
  const adj: { to: number; weight: number }[][] = Array.from({ length: n }, () => []);
  const edgeWeight = (u: number, v: number): number => {
    const direct = matrix[u][v];
    if (directed) {
      return Number.isFinite(direct) && direct !== 0 ? (unweighted ? 1 : direct) : Infinity;
    }
    const rev = matrix[v][u];
    const hasD = Number.isFinite(direct) && direct !== 0;
    const hasR = Number.isFinite(rev) && rev !== 0;
    if (!hasD && !hasR) return Infinity;
    if (unweighted) return 1;
    if (hasD && hasR) return Math.min(direct, rev);
    return hasD ? direct : rev;
  };

  for (let u = 0; u < n; u++) {
    for (let v = 0; v < n; v++) {
      if (u === v) continue;
      const w = edgeWeight(u, v);
      if (Number.isFinite(w)) {
        if (w < 0) {
          throw new RangeError(
            `yen: negative edge weight ${w} on edge (${u}, ${v}) is not supported`
          );
        }
        adj[u].push({ to: v, weight: w });
      }
    }
  }

  const emptyBannedNodes = new Uint8Array(n);
  const emptyBannedEdges = new Set<number>();

  const first = dijkstraConstrained(n, adj, source, sink, emptyBannedNodes, emptyBannedEdges);
  if (first === null) {
    return returnPredecessors
      ? { distances: [], paths: [], predecessors: [] }
      : { distances: [], paths: [] };
  }

  const accepted: YenPathCandidate[] = [first];
  const candidates: YenPathCandidate[] = [];
  const seenKeys = new Set<string>([first.path.join(',')]);

  const pathEdgeWeight = (u: number, v: number): number => {
    for (const e of adj[u]) {
      if (e.to === v) return e.weight;
    }
    return Infinity;
  };

  const bannedNodes = new Uint8Array(n);
  const bannedEdges = new Set<number>();

  for (let k = 1; k < kCount; k++) {
    const prevPath = accepted[k - 1].path;
    let rootCost = 0;

    for (let i = 0; i < prevPath.length - 1; i++) {
      const spurNode = prevPath[i];
      if (i > 0) {
        rootCost += pathEdgeWeight(prevPath[i - 1], spurNode);
      }

      bannedNodes.fill(0);
      bannedEdges.clear();

      // Ban nodes strictly before spurNode to guarantee loopless paths.
      for (let r = 0; r < i; r++) {
        bannedNodes[prevPath[r]] = 1;
      }

      // Ban outgoing edges from spurNode shared with any accepted path matching root prefix.
      for (const acc of accepted) {
        if (acc.path.length > i + 1) {
          let samePrefix = true;
          for (let r = 0; r <= i; r++) {
            if (acc.path[r] !== prevPath[r]) {
              samePrefix = false;
              break;
            }
          }
          if (samePrefix) {
            bannedEdges.add(spurNode * n + acc.path[i + 1]);
          }
        }
      }

      const spur = dijkstraConstrained(n, adj, spurNode, sink, bannedNodes, bannedEdges);
      if (spur !== null) {
        const totalPath = prevPath.slice(0, i).concat(spur.path);
        const key = totalPath.join(',');
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          candidates.push({ cost: rootCost + spur.cost, path: totalPath });
        }
      }
    }

    if (candidates.length === 0) break;

    let bestIdx = 0;
    for (let c = 1; c < candidates.length; c++) {
      const a = candidates[c];
      const b = candidates[bestIdx];
      if (a.cost < b.cost || (a.cost === b.cost && comparePathsLex(a.path, b.path) < 0)) {
        bestIdx = c;
      }
    }
    const nextBest = candidates.splice(bestIdx, 1)[0];
    accepted.push(nextBest);
  }

  const distances = accepted.map((p) => p.cost);
  const paths = accepted.map((p) => p.path);

  if (!returnPredecessors) {
    return { distances, paths };
  }

  const predecessors: number[][] = paths.map((path) => {
    const row = new Array<number>(n).fill(NO_PREDECESSOR);
    for (let i = 1; i < path.length; i++) {
      row[path[i]] = path[i - 1];
    }
    return row;
  });

  return { distances, paths, predecessors };
}
