/**
 * Sparse Structural Ordering & Graph Analysis
 *
 * Implements MATLAB and SciPy sparse graph/structural algorithms operating
 * directly on CSR/CSC sparsity patterns without densifying:
 * {@link symrcm}, {@link symamd}, {@link colamd}, {@link colperm},
 * {@link dissect}, {@link etree}, {@link symbfact}, {@link sprank},
 * {@link dmperm}, {@link spbandwidth}, {@link isSptriangular},
 * {@link equilibrate}, {@link spaugment}, {@link unmesh}, and
 * {@link sparseConnectedComponents}.
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { SparseMatrix } from '../../types/SparseMatrix.js';
import {
  csrComponentsToCsc,
  tripletsToCsrComponents,
  type CsrComponents,
} from '../../types/sparse-formats/format-types.js';
import {
  inputToCsrComponents,
  type SparseMatrixInput,
} from '../../types/sparse-formats/formats.js';

/** Elimination tree mode: symmetric pattern (`'sym'`) or column `A^T A` (`'col'`). */
export type EtreeMode = 'sym' | 'col';

/** Result returned by {@link symbfact}. */
export interface SymbfactResult {
  /** Number of non-zeros in each column of the symbolic Cholesky factor `L`. */
  count: number[];
  /** Height (maximum root-to-leaf node count) of the elimination tree. */
  height: number;
  /** 0-based elimination tree parent array (`-1` for roots). */
  parent: number[];
  /** Postorder traversal of the elimination tree. */
  post: number[];
  /** Symbolic lower-triangular Cholesky factor pattern (`1` at every structural non-zero). */
  L: SparseMatrix;
}

/** Result returned by {@link dmperm} (Dulmage–Mendelsohn block-upper-triangular decomposition). */
export interface DmpermResult {
  /** Row permutation `p` (0-based) such that `A[p, q]` is block upper triangular. */
  p: number[];
  /** Column permutation `q` (0-based) such that `A[p, q]` is block upper triangular. */
  q: number[];
  /** Fine block row boundaries of length `numBlocks + 1`. */
  r: number[];
  /** Fine block column boundaries of length `numBlocks + 1`. */
  s: number[];
  /** Coarse column boundaries of length 5 `[0, c_unmatched, c_under, c_sq, cols]`. */
  cc: number[];
  /** Coarse row boundaries of length 5 `[0, r_under, r_sq, r_over_matched, rows]`. */
  rr: number[];
}

/** Bandwidth result returned by {@link spbandwidth}. */
export interface SpbandwidthResult {
  /** Lower bandwidth `max(0, row - col)` over all non-zero entries. */
  lower: number;
  /** Upper bandwidth `max(0, col - row)` over all non-zero entries. */
  upper: number;
}

/** Triangularity test result returned by {@link isSptriangular}. */
export interface IsSptriangularResult {
  /** `true` if every non-zero satisfies `row >= col`. */
  lower: boolean;
  /** `true` if every non-zero satisfies `row <= col`. */
  upper: boolean;
}

/** Result returned by {@link equilibrate}: `B = R * P * A * C` with unit-magnitude diagonal and `|B_ij| <= 1`. */
export interface EquilibrateResult {
  /** Row permutation `p` (0-based) mapping output row `i` to original row `p[i]`. */
  p: number[];
  /** Positive row scaling factors `r` (diagonal of `R`). */
  r: number[];
  /** Positive column scaling factors `c` (diagonal of `C`). */
  c: number[];
  /** Sparse permutation matrix `P` (`(P * A)[i, :] = A[p[i], :]`). */
  P: SparseMatrix;
  /** Sparse diagonal row-scaling matrix `R = diag(r)`. */
  R: SparseMatrix;
  /** Sparse diagonal column-scaling matrix `C = diag(c)`. */
  C: SparseMatrix;
}

/** Result returned by {@link unmesh}. */
export interface UnmeshResult {
  /** Symmetric graph Laplacian `L = M^T * M`. */
  L: SparseMatrix;
  /** Oriented edge-node incidence matrix `M` (`numEdges × numNodes`). */
  M: SparseMatrix;
}

/** Options for {@link sparseConnectedComponents}. */
export interface ConnectedComponentsOptions {
  /** Treat the matrix as a directed graph (default `true`, matching SciPy). */
  directed?: boolean;
  /** For directed graphs, `'weak'` (default) or `'strong'` connectivity. */
  connection?: 'weak' | 'strong';
}

/** Result returned by {@link sparseConnectedComponents}. */
export interface ConnectedComponentsResult {
  /** Number of connected components. */
  count: number;
  /** Component label `0..count-1` for each vertex. */
  labels: number[];
}

// ============================================================================
// Internal graph & permutation helpers
// ============================================================================

/** Build deduplicated, sorted symmetric adjacency list of `A + A^T` (excluding diagonal). */
function buildSymmetricAdjacency(csr: CsrComponents): number[][] {
  const n = csr.rows;
  const sets: Array<Set<number>> = Array.from({ length: n }, () => new Set<number>());
  for (let i = 0; i < n; i++) {
    for (let p = csr.rowPointers[i]; p < csr.rowPointers[i + 1]; p++) {
      if (csr.values[p] === 0) continue;
      const j = csr.colIndices[p];
      if (i !== j) {
        sets[i].add(j);
        sets[j].add(i);
      }
    }
  }
  return sets.map((s) => Array.from(s).sort((a, b) => a - b));
}

/**
 * George-Liu pseudo-peripheral vertex finder on a connected component defined by `inSubgraph`.
 * Returns a peripheral vertex together with its BFS level structure.
 */
function findPseudoPeripheral(
  adj: readonly (readonly number[])[],
  start: number,
  inSubgraph: Uint8Array,
  degrees: Int32Array
): { node: number; levels: number[][] } {
  const n = adj.length;
  const visited = new Uint8Array(n);

  const bfsLevels = (root: number): number[][] => {
    visited.fill(0);
    visited[root] = 1;
    const levels: number[][] = [[root]];
    let current = [root];
    while (current.length > 0) {
      const next: number[] = [];
      for (const u of current) {
        for (const v of adj[u]) {
          if (inSubgraph[v] && !visited[v]) {
            visited[v] = 1;
            next.push(v);
          }
        }
      }
      if (next.length > 0) levels.push(next);
      current = next;
    }
    return levels;
  };

  let cur = start;
  let levels = bfsLevels(cur);
  for (let iter = 0; iter < 16; iter++) {
    const last = levels[levels.length - 1];
    let candidate = last[0];
    let bestDeg = degrees[candidate];
    for (let k = 1; k < last.length; k++) {
      const v = last[k];
      if (degrees[v] < bestDeg || (degrees[v] === bestDeg && v < candidate)) {
        bestDeg = degrees[v];
        candidate = v;
      }
    }
    const nextLevels = bfsLevels(candidate);
    if (nextLevels.length > levels.length) {
      cur = candidate;
      levels = nextLevels;
    } else {
      break;
    }
  }
  return { node: cur, levels };
}

/** Exact minimum-degree ordering on a symmetric adjacency graph `adj` of size `n`. */
function minimumDegreeOrdering(adj: number[][]): number[] {
  const n = adj.length;
  if (n === 0) return [];
  const neighbors: Array<Set<number>> = adj.map((list) => new Set<number>(list));
  const eliminated = new Uint8Array(n);
  const order = new Array<number>(n);

  for (let step = 0; step < n; step++) {
    // Pick uneliminated vertex with minimum current degree (tie-break by smallest index).
    let best = -1;
    let bestDeg = Infinity;
    for (let i = 0; i < n; i++) {
      if (eliminated[i]) continue;
      const deg = neighbors[i].size;
      if (deg < bestDeg) {
        bestDeg = deg;
        best = i;
        if (deg === 0) break;
      }
    }
    order[step] = best;
    eliminated[best] = 1;
    const nbrs = Array.from(neighbors[best]);
    neighbors[best].clear();
    // Remove `best` from its neighbors and connect every pair of its neighbors (elimination clique).
    for (const u of nbrs) {
      neighbors[u].delete(best);
    }
    for (let a = 0; a < nbrs.length; a++) {
      const u = nbrs[a];
      const setU = neighbors[u];
      for (let b = a + 1; b < nbrs.length; b++) {
        const v = nbrs[b];
        setU.add(v);
        neighbors[v].add(u);
      }
    }
  }
  return order;
}

/** Iterative postorder traversal of an elimination tree `parent` (`-1` for roots). */
export function etreePostorder(parent: readonly number[]): number[] {
  const n = parent.length;
  if (n === 0) return [];
  const head = new Int32Array(n).fill(-1);
  const next = new Int32Array(n).fill(-1);
  for (let j = n - 1; j >= 0; j--) {
    const p = parent[j];
    if (p >= 0 && p < n) {
      next[j] = head[p];
      head[p] = j;
    }
  }
  const post: number[] = [];
  const stack = new Int32Array(n);
  for (let root = 0; root < n; root++) {
    if (parent[root] !== -1) continue;
    let top = 0;
    stack[0] = root;
    while (top >= 0) {
      const p = stack[top];
      const child = head[p];
      if (child === -1) {
        top--;
        post.push(p);
      } else {
        head[p] = next[child];
        stack[++top] = child;
      }
    }
  }
  return post;
}

/**
 * Hopcroft–Karp maximum bipartite matching for an `m × n` sparse matrix.
 * Returns `{ size, pairU, pairV }` where `pairU[u] = v` (`-1` if unmatched)
 * and `pairV[v] = u` (`-1` if unmatched).
 */
function hopcroftKarp(csr: CsrComponents): {
  size: number;
  pairU: Int32Array;
  pairV: Int32Array;
} {
  const m = csr.rows;
  const n = csr.cols;
  const pairU = new Int32Array(m).fill(-1);
  const pairV = new Int32Array(n).fill(-1);
  if (m === 0 || n === 0 || csr.values.length === 0) {
    return { size: 0, pairU, pairV };
  }

  // Filter structural non-zeros per row
  const rowAdj: number[][] = Array.from({ length: m }, (_, i) => {
    const cols: number[] = [];
    for (let p = csr.rowPointers[i]; p < csr.rowPointers[i + 1]; p++) {
      if (csr.values[p] !== 0) cols.push(csr.colIndices[p]);
    }
    return cols;
  });

  // Greedy initial matching for speed
  let matching = 0;
  for (let u = 0; u < m; u++) {
    for (const v of rowAdj[u]) {
      if (pairV[v] === -1) {
        pairU[u] = v;
        pairV[v] = u;
        matching++;
        break;
      }
    }
  }

  const dist = new Int32Array(m);
  const queue = new Int32Array(m);
  const iterPtr = new Int32Array(m);
  const INF = 0x3fffffff;

  const bfs = (): boolean => {
    let qHead = 0;
    let qTail = 0;
    let foundAug = false;
    for (let u = 0; u < m; u++) {
      if (pairU[u] === -1) {
        dist[u] = 0;
        queue[qTail++] = u;
      } else {
        dist[u] = INF;
      }
    }
    while (qHead < qTail) {
      const u = queue[qHead++];
      const du = dist[u];
      for (const v of rowAdj[u]) {
        const nextU = pairV[v];
        if (nextU === -1) {
          foundAug = true;
        } else if (dist[nextU] === INF) {
          dist[nextU] = du + 1;
          queue[qTail++] = nextU;
        }
      }
    }
    return foundAug;
  };

  // Iterative DFS augmenting-path search (avoids call-stack overflow on large graphs)
  const pathU = new Int32Array(m);
  const pathV = new Int32Array(m);

  const dfs = (startU: number): boolean => {
    let depth = 0;
    pathU[0] = startU;
    while (depth >= 0) {
      const u = pathU[depth];
      const adj = rowAdj[u];
      let advanced = false;
      while (iterPtr[u] < adj.length) {
        const v = adj[iterPtr[u]++];
        const nextU = pairV[v];
        if (nextU === -1) {
          // Found augmenting path — flip all edges along path
          pathV[depth] = v;
          for (let d = depth; d >= 0; d--) {
            pairU[pathU[d]] = pathV[d];
            pairV[pathV[d]] = pathU[d];
          }
          return true;
        }
        if (dist[nextU] === dist[u] + 1) {
          pathV[depth] = v;
          pathU[++depth] = nextU;
          advanced = true;
          break;
        }
      }
      if (!advanced) {
        dist[u] = INF;
        depth--;
      }
    }
    return false;
  };

  while (bfs()) {
    iterPtr.fill(0);
    for (let u = 0; u < m; u++) {
      if (pairU[u] === -1 && dfs(u)) {
        matching++;
      }
    }
  }

  return { size: matching, pairU, pairV };
}

/** Iterative Tarjan's strongly connected components returning SCCs in reverse topological order. */
function tarjanScc(adj: readonly (readonly number[])[]): number[][] {
  const n = adj.length;
  const index = new Int32Array(n).fill(-1);
  const lowlink = new Int32Array(n);
  const onStack = new Uint8Array(n);
  const tarjanStack: number[] = [];
  const sccs: number[][] = [];
  let currentIndex = 0;

  const callNode = new Int32Array(n);
  const callEdge = new Int32Array(n);

  for (let start = 0; start < n; start++) {
    if (index[start] !== -1) continue;
    let top = 0;
    callNode[0] = start;
    callEdge[0] = 0;
    index[start] = lowlink[start] = currentIndex++;
    tarjanStack.push(start);
    onStack[start] = 1;

    while (top >= 0) {
      const v = callNode[top];
      const eIdx = callEdge[top];
      const nbrs = adj[v];
      if (eIdx < nbrs.length) {
        callEdge[top] = eIdx + 1;
        const w = nbrs[eIdx];
        if (index[w] === -1) {
          index[w] = lowlink[w] = currentIndex++;
          tarjanStack.push(w);
          onStack[w] = 1;
          top++;
          callNode[top] = w;
          callEdge[top] = 0;
        } else if (onStack[w]) {
          if (index[w] < lowlink[v]) lowlink[v] = index[w];
        }
      } else {
        if (lowlink[v] === index[v]) {
          const comp: number[] = [];
          while (true) {
            const w = tarjanStack.pop();
            if (w === undefined) break;
            onStack[w] = 0;
            comp.push(w);
            if (w === v) break;
          }
          sccs.push(comp);
        }
        top--;
        if (top >= 0) {
          const parentNode = callNode[top];
          if (lowlink[v] < lowlink[parentNode]) lowlink[parentNode] = lowlink[v];
        }
      }
    }
  }
  return sccs;
}

// ============================================================================
// Public Ordering & Structural Analysis Functions
// ============================================================================

/**
 * Reverse Cuthill–McKee (RCM) bandwidth-reducing symmetric permutation,
 * matching MATLAB `symrcm` and `scipy.sparse.csgraph.reverse_cuthill_mckee`.
 *
 * Returns a 0-based permutation `p` of `0..n-1` such that `A[p, p]` has
 * reduced bandwidth and profile.
 *
 * @param A - Square sparse or dense matrix.
 * @returns 0-based permutation vector `p`.
 * @throws Error when `A` is not square.
 */
export function symrcm(A: SparseMatrixInput): number[] {
  const csr = inputToCsrComponents(A, 'symrcm');
  if (csr.rows !== csr.cols) {
    throw notSquareError(`symrcm: matrix must be square, got ${csr.rows}×${csr.cols}`);
  }
  const n = csr.rows;
  if (n === 0) return [];

  const adj = buildSymmetricAdjacency(csr);
  const degrees = new Int32Array(n);
  for (let i = 0; i < n; i++) degrees[i] = adj[i].length;
  // Pre-sort neighbor lists by ascending degree (tie-break by vertex index)
  for (let i = 0; i < n; i++) {
    adj[i].sort((a, b) => degrees[a] - degrees[b] || a - b);
  }

  const visited = new Uint8Array(n);
  const allActive = new Uint8Array(n).fill(1);
  const order: number[] = [];

  // Process connected components starting from lowest-degree unvisited node
  const nodesByDegree = Array.from({ length: n }, (_, i) => i).sort(
    (a, b) => degrees[a] - degrees[b] || a - b
  );

  for (const seed of nodesByDegree) {
    if (visited[seed]) continue;
    const { node: start } = findPseudoPeripheral(adj, seed, allActive, degrees);
    const compOrder: number[] = [];
    visited[start] = 1;
    compOrder.push(start);
    let head = 0;
    while (head < compOrder.length) {
      const u = compOrder[head++];
      for (const v of adj[u]) {
        if (!visited[v]) {
          visited[v] = 1;
          compOrder.push(v);
        }
      }
    }
    compOrder.reverse();
    for (const v of compOrder) order.push(v);
  }
  return order;
}

/**
 * Symmetric Approximate Minimum Degree (AMD) fill-reducing permutation,
 * matching MATLAB `symamd`.
 *
 * Computes a 0-based permutation `p` of `0..n-1` that reduces fill-in during
 * Cholesky or symmetric LU factorization of `A[p, p]`.
 *
 * @param A - Square sparse or dense matrix.
 * @returns 0-based permutation vector `p`.
 * @throws Error when `A` is not square.
 */
export function symamd(A: SparseMatrixInput): number[] {
  const csr = inputToCsrComponents(A, 'symamd');
  if (csr.rows !== csr.cols) {
    throw notSquareError(`symamd: matrix must be square, got ${csr.rows}×${csr.cols}`);
  }
  return minimumDegreeOrdering(buildSymmetricAdjacency(csr));
}

/**
 * Column Approximate Minimum Degree (COLAMD) fill-reducing column permutation,
 * matching MATLAB `colamd`.
 *
 * Computes a 0-based column permutation `q` of `0..cols-1` minimizing fill-in
 * in the LU or QR factorization of `A[:, q]` by ordering the column-intersection
 * graph `A^T A` (ignoring overly dense rows per Davis's COLAMD heuristic).
 *
 * @param A - Rectangular `m × n` sparse or dense matrix.
 * @returns 0-based column permutation vector `q` of length `cols`.
 */
export function colamd(A: SparseMatrixInput): number[] {
  const csr = inputToCsrComponents(A, 'colamd');
  const n = csr.cols;
  if (n === 0) return [];
  const denseRowLimit = Math.max(16, Math.floor(10 * Math.sqrt(n)));
  const sets: Array<Set<number>> = Array.from({ length: n }, () => new Set<number>());

  for (let i = 0; i < csr.rows; i++) {
    const start = csr.rowPointers[i];
    const end = csr.rowPointers[i + 1];
    const colsInRow: number[] = [];
    for (let p = start; p < end; p++) {
      if (csr.values[p] !== 0) colsInRow.push(csr.colIndices[p]);
    }
    if (colsInRow.length <= 1 || colsInRow.length > denseRowLimit) continue;
    for (let a = 0; a < colsInRow.length; a++) {
      const ca = colsInRow[a];
      const setA = sets[ca];
      for (let b = a + 1; b < colsInRow.length; b++) {
        const cb = colsInRow[b];
        setA.add(cb);
        sets[cb].add(ca);
      }
    }
  }

  return minimumDegreeOrdering(sets.map((s) => Array.from(s).sort((a, b) => a - b)));
}

/**
 * Column count permutation sorting columns in ascending order of non-zero count
 * (MATLAB `colperm`). Ties are broken by ascending column index.
 *
 * @param A - Input sparse or dense matrix.
 * @returns 0-based column permutation vector of length `cols`.
 */
export function colperm(A: SparseMatrixInput): number[] {
  const csr = inputToCsrComponents(A, 'colperm');
  const counts = new Int32Array(csr.cols);
  for (let k = 0; k < csr.values.length; k++) {
    if (csr.values[k] !== 0) {
      counts[csr.colIndices[k]]++;
    }
  }
  return Array.from({ length: csr.cols }, (_, j) => j).sort(
    (a, b) => counts[a] - counts[b] || a - b
  );
}

/**
 * Nested dissection fill-reducing symmetric permutation, matching MATLAB `dissect`.
 *
 * Recursively finds balanced BFS level-set vertex separators on connected
 * components of `A + A^T`, ordering separated subgraphs before their separator.
 *
 * @param A - Square sparse or dense matrix.
 * @returns 0-based permutation vector `p` of length `n`.
 * @throws Error when `A` is not square.
 */
export function dissect(A: SparseMatrixInput): number[] {
  const csr = inputToCsrComponents(A, 'dissect');
  if (csr.rows !== csr.cols) {
    throw notSquareError(`dissect: matrix must be square, got ${csr.rows}×${csr.cols}`);
  }
  const n = csr.rows;
  if (n === 0) return [];

  const adj = buildSymmetricAdjacency(csr);
  const inSubgraph = new Uint8Array(n);
  const degrees = new Int32Array(n);
  const seen = new Uint8Array(n);

  const recurse = (nodes: number[]): number[] => {
    if (nodes.length <= 8) {
      // Base case: order local subgraph by minimum degree
      const localMap = new Map<number, number>();
      nodes.forEach((v, idx) => localMap.set(v, idx));
      const localAdj: number[][] = nodes.map((u) => {
        const list: number[] = [];
        for (const v of adj[u]) {
          const lv = localMap.get(v);
          if (lv !== undefined) list.push(lv);
        }
        return list;
      });
      return minimumDegreeOrdering(localAdj).map((idx) => nodes[idx]);
    }

    for (const u of nodes) {
      inSubgraph[u] = 1;
      seen[u] = 0;
    }
    for (const u of nodes) {
      let d = 0;
      for (const v of adj[u]) if (inSubgraph[v]) d++;
      degrees[u] = d;
    }

    // Split into connected components within `nodes`
    const components: number[][] = [];
    for (const u of nodes) {
      if (seen[u]) continue;
      const comp: number[] = [u];
      seen[u] = 1;
      let head = 0;
      while (head < comp.length) {
        const cur = comp[head++];
        for (const v of adj[cur]) {
          if (inSubgraph[v] && !seen[v]) {
            seen[v] = 1;
            comp.push(v);
          }
        }
      }
      components.push(comp);
    }

    if (components.length > 1) {
      for (const u of nodes) inSubgraph[u] = 0;
      const out: number[] = [];
      for (const comp of components) {
        for (const v of recurse(comp)) out.push(v);
      }
      return out;
    }

    // Single connected component: find pseudo-peripheral BFS level structure
    let seed = nodes[0];
    for (const u of nodes) {
      if (degrees[u] < degrees[seed]) seed = u;
    }
    const { levels } = findPseudoPeripheral(adj, seed, inSubgraph, degrees);
    for (const u of nodes) inSubgraph[u] = 0;

    if (levels.length <= 2) {
      // Cannot separate by levels; order by minimum degree
      const localMap = new Map<number, number>();
      nodes.forEach((v, idx) => localMap.set(v, idx));
      const localAdj: number[][] = nodes.map((u) => {
        const list: number[] = [];
        for (const v of adj[u]) {
          const lv = localMap.get(v);
          if (lv !== undefined) list.push(lv);
        }
        return list;
      });
      return minimumDegreeOrdering(localAdj).map((idx) => nodes[idx]);
    }

    // Choose level closest to half the nodes as the vertex separator
    let sepIdx = Math.floor(levels.length / 2);
    let prefixCount = 0;
    const half = nodes.length / 2;
    let bestDiff = Infinity;
    for (let l = 1; l < levels.length - 1; l++) {
      prefixCount += levels[l - 1].length;
      const diff = Math.abs(prefixCount - half);
      if (diff < bestDiff) {
        bestDiff = diff;
        sepIdx = l;
      }
    }

    const left: number[] = [];
    const right: number[] = [];
    const sep: number[] = levels[sepIdx];
    for (let l = 0; l < sepIdx; l++) {
      for (const v of levels[l]) left.push(v);
    }
    for (let l = sepIdx + 1; l < levels.length; l++) {
      for (const v of levels[l]) right.push(v);
    }

    return [...recurse(left), ...recurse(right), ...sep];
  };

  return recurse(Array.from({ length: n }, (_, i) => i));
}

/**
 * Compute the elimination tree of a sparse matrix (MATLAB `etree` / CSparse `cs_etree`).
 *
 * Uses Liu's O(nnz · α(n)) path-compressed algorithm:
 * - `mode = 'sym'` (default): elimination tree of the symmetric pattern `A + A^T` (requires square `A`).
 * - `mode = 'col'`: elimination tree of `A^T A` without forming `A^T A` (works for rectangular `A`).
 *
 * Returns a 0-based parent array of length `cols`, where `-1` denotes a tree root.
 *
 * @param A - Input sparse or dense matrix.
 * @param mode - `'sym'` (default) or `'col'`.
 * @returns 0-based elimination tree parent array (`-1` for roots).
 */
export function etree(A: SparseMatrixInput, mode: EtreeMode = 'sym'): number[] {
  const csr = inputToCsrComponents(A, 'etree');
  if (mode !== 'sym' && mode !== 'col') {
    throw new TypeError(`etree: mode must be 'sym' or 'col', got ${String(mode)}`);
  }
  if (mode === 'sym' && csr.rows !== csr.cols) {
    throw notSquareError(
      `etree: symmetric mode requires a square matrix, got ${csr.rows}×${csr.cols}`
    );
  }
  const m = csr.rows;
  const n = csr.cols;
  if (n === 0) return [];

  const parent = new Array<number>(n).fill(-1);
  const ancestor = new Int32Array(n).fill(-1);

  if (mode === 'sym') {
    // Symmetrize upper triangle of A + A^T in CSC order
    const upperCols: number[][] = Array.from({ length: n }, () => []);
    for (let i = 0; i < n; i++) {
      for (let p = csr.rowPointers[i]; p < csr.rowPointers[i + 1]; p++) {
        if (csr.values[p] === 0) continue;
        const j = csr.colIndices[p];
        if (i < j) upperCols[j].push(i);
        else if (j < i) upperCols[i].push(j);
      }
    }
    for (let k = 0; k < n; k++) {
      for (const r of upperCols[k]) {
        let i = r;
        while (i !== -1 && i < k) {
          const next = ancestor[i];
          ancestor[i] = k;
          if (next === -1) parent[i] = k;
          i = next;
        }
      }
    }
    return parent;
  }

  // mode === 'col': elimination tree of A^T A using CSC columns of A
  const csc = csrComponentsToCsc(csr);
  const prev = new Int32Array(m).fill(-1);
  for (let k = 0; k < n; k++) {
    for (let p = csc.colPointers[k]; p < csc.colPointers[k + 1]; p++) {
      if (csc.values[p] === 0) continue;
      const r = csc.rowIndices[p];
      let i = prev[r];
      while (i !== -1 && i < k) {
        const next = ancestor[i];
        ancestor[i] = k;
        if (next === -1) parent[i] = k;
        i = next;
      }
      prev[r] = k;
    }
  }
  return parent;
}

/**
 * Symbolic Cholesky factorization analysis (MATLAB `symbfact`).
 *
 * Computes the elimination tree, postorder, tree height, per-column non-zero
 * counts, and lower-triangular symbolic Cholesky factor pattern `L` of
 * `A + A^T` (`mode = 'sym'`) or `A^T A` (`mode = 'col'`).
 *
 * @param A - Input sparse or dense matrix.
 * @param mode - `'sym'` (default, requires square `A`) or `'col'` (factor of `A^T A`).
 * @returns `{ count, height, parent, post, L }`.
 */
export function symbfact(A: SparseMatrixInput, mode: EtreeMode = 'sym'): SymbfactResult {
  const csr = inputToCsrComponents(A, 'symbfact');
  const parent = etree(A, mode);
  const n = csr.cols;
  if (n === 0) {
    return { count: [], height: 0, parent: [], post: [], L: SparseMatrix.zeros(0, 0) };
  }

  const post = etreePostorder(parent);

  // Tree height (depth of deepest node, 1-based node count from root)
  const depth = new Int32Array(n);
  let height = 0;
  for (let idx = post.length - 1; idx >= 0; idx--) {
    const u = post[idx];
    const p = parent[u];
    depth[u] = p === -1 ? 1 : depth[p] + 1;
    if (depth[u] > height) height = depth[u];
  }

  // Build lower-triangular adjacency of target symmetric matrix M (either A+A^T or A^T A)
  const lowerRows: number[][] = Array.from({ length: n }, () => []);
  if (mode === 'sym') {
    const rowSets: Array<Set<number>> = Array.from({ length: n }, () => new Set<number>());
    for (let i = 0; i < n; i++) {
      for (let p = csr.rowPointers[i]; p < csr.rowPointers[i + 1]; p++) {
        if (csr.values[p] === 0) continue;
        const j = csr.colIndices[p];
        if (j < i) rowSets[i].add(j);
        else if (i < j) rowSets[j].add(i);
      }
    }
    for (let i = 0; i < n; i++) {
      lowerRows[i] = Array.from(rowSets[i]);
    }
  } else {
    // Pattern of lower triangle of A^T A
    const rowSets: Array<Set<number>> = Array.from({ length: n }, () => new Set<number>());
    for (let r = 0; r < csr.rows; r++) {
      const cols: number[] = [];
      for (let p = csr.rowPointers[r]; p < csr.rowPointers[r + 1]; p++) {
        if (csr.values[p] !== 0) cols.push(csr.colIndices[p]);
      }
      for (let a = 0; a < cols.length; a++) {
        for (let b = a + 1; b < cols.length; b++) {
          const lo = cols[a] < cols[b] ? cols[a] : cols[b];
          const hi = cols[a] < cols[b] ? cols[b] : cols[a];
          rowSets[hi].add(lo);
        }
      }
    }
    for (let i = 0; i < n; i++) {
      lowerRows[i] = Array.from(rowSets[i]);
    }
  }

  // Row-by-row reachability along elimination tree computes exact pattern of L
  const mark = new Int32Array(n).fill(-1);
  const count = new Array<number>(n).fill(0);
  const lRowIdx: number[] = [];
  const lColIdx: number[] = [];
  const lVals: number[] = [];

  for (let i = 0; i < n; i++) {
    mark[i] = i;
    const rowCols: number[] = [i];
    for (const j0 of lowerRows[i]) {
      let j = j0;
      while (j !== -1 && mark[j] !== i) {
        mark[j] = i;
        rowCols.push(j);
        j = parent[j];
      }
    }
    rowCols.sort((a, b) => a - b);
    for (const c of rowCols) {
      lRowIdx.push(i);
      lColIdx.push(c);
      lVals.push(1);
      count[c]++;
    }
  }

  const Lcsr = tripletsToCsrComponents(n, n, lRowIdx, lColIdx, lVals);
  const L = new SparseMatrix(n, n, Lcsr.values, Lcsr.colIndices, Lcsr.rowPointers);
  return { count, height, parent, post, L };
}

/**
 * Compute the structural rank of a sparse or dense matrix via exact maximum
 * bipartite matching (Hopcroft–Karp algorithm), matching MATLAB `sprank`.
 *
 * @param A - Input `m × n` sparse or dense matrix.
 * @returns Structural rank (maximum number of non-zeros with distinct rows and columns).
 */
export function sprank(A: SparseMatrixInput): number {
  const csr = inputToCsrComponents(A, 'sprank');
  return hopcroftKarp(csr).size;
}

/**
 * Dulmage–Mendelsohn block-upper-triangular decomposition (MATLAB `dmperm` / CSparse `cs_dmperm`).
 *
 * Permutes rows by `p` and columns by `q` so that `A[p, q]` is block upper triangular:
 * - Coarse boundaries `rr` (length 5) and `cc` (length 5) partition the matrix into
 *   underdetermined, well-determined (square with zero-free diagonal), and overdetermined parts.
 * - Fine boundaries `r` and `s` refine the square well-determined core into irreducible
 *   strongly connected diagonal blocks.
 *
 * @param A - Input `m × n` sparse or dense matrix.
 * @returns `{ p, q, r, s, cc, rr }`.
 */
export function dmperm(A: SparseMatrixInput): DmpermResult {
  const csr = inputToCsrComponents(A, 'dmperm');
  const m = csr.rows;
  const n = csr.cols;
  if (m === 0 || n === 0) {
    const p = Array.from({ length: m }, (_, i) => i);
    const q = Array.from({ length: n }, (_, j) => j);
    return {
      p,
      q,
      r: [0, m],
      s: [0, n],
      cc: [0, n, n, n, n],
      rr: [0, 0, 0, 0, m],
    };
  }

  const { pairU, pairV } = hopcroftKarp(csr);
  const csc = csrComponentsToCsc(csr);

  // 1. Underdetermined part (reachable via alternating paths from unmatched columns):
  //    col c (unmatched) -> row r adjacent to c -> matched col pairU[r] -> ...
  const inRowUn = new Uint8Array(m);
  const inColUn = new Uint8Array(n);
  const unmatchedCols: number[] = [];
  const colQueue: number[] = [];
  for (let j = 0; j < n; j++) {
    if (pairV[j] === -1) {
      inColUn[j] = 1;
      unmatchedCols.push(j);
      colQueue.push(j);
    }
  }
  const matchedColsUn: number[] = [];
  const rowsUn: number[] = [];
  let qHead = 0;
  while (qHead < colQueue.length) {
    const j = colQueue[qHead++];
    for (let ptr = csc.colPointers[j]; ptr < csc.colPointers[j + 1]; ptr++) {
      if (csc.values[ptr] === 0) continue;
      const r = csc.rowIndices[ptr];
      if (!inRowUn[r]) {
        inRowUn[r] = 1;
        rowsUn.push(r);
        const mj = pairU[r];
        if (mj !== -1 && !inColUn[mj]) {
          inColUn[mj] = 1;
          matchedColsUn.push(mj);
          colQueue.push(mj);
        }
      }
    }
  }

  // 2. Overdetermined part (reachable via alternating paths from unmatched rows):
  //    row r (unmatched) -> col c adjacent to r -> matched row pairV[c] -> ...
  const inRowOv = new Uint8Array(m);
  const inColOv = new Uint8Array(n);
  const unmatchedRows: number[] = [];
  const rowQueue: number[] = [];
  for (let i = 0; i < m; i++) {
    if (pairU[i] === -1) {
      inRowOv[i] = 1;
      unmatchedRows.push(i);
      rowQueue.push(i);
    }
  }
  const matchedRowsOv: number[] = [];
  const colsOv: number[] = [];
  qHead = 0;
  while (qHead < rowQueue.length) {
    const i = rowQueue[qHead++];
    for (let ptr = csr.rowPointers[i]; ptr < csr.rowPointers[i + 1]; ptr++) {
      if (csr.values[ptr] === 0) continue;
      const c = csr.colIndices[ptr];
      if (!inColOv[c]) {
        inColOv[c] = 1;
        colsOv.push(c);
        const mi = pairV[c];
        if (mi !== -1 && !inRowOv[mi]) {
          inRowOv[mi] = 1;
          matchedRowsOv.push(mi);
          rowQueue.push(mi);
        }
      }
    }
  }

  // 3. Well-determined square core (remaining matched pairs)
  const sqRows: number[] = [];
  const sqCols: number[] = [];
  const colToSqIdx = new Int32Array(n).fill(-1);
  for (let i = 0; i < m; i++) {
    if (!inRowUn[i] && !inRowOv[i]) {
      const idx = sqRows.length;
      const j = pairU[i];
      sqRows.push(i);
      sqCols.push(j);
      colToSqIdx[j] = idx;
    }
  }

  const kSq = sqRows.length;
  const sqAdj: number[][] = Array.from({ length: kSq }, (_, idx) => {
    const r = sqRows[idx];
    const nbrs: number[] = [];
    for (let ptr = csr.rowPointers[r]; ptr < csr.rowPointers[r + 1]; ptr++) {
      if (csr.values[ptr] === 0) continue;
      const target = colToSqIdx[csr.colIndices[ptr]];
      if (target !== -1 && target !== idx) nbrs.push(target);
    }
    return nbrs;
  });

  // Tarjan returns reverse topological order; reverse so i -> j gives pos(i) <= pos(j) (block upper triangular).
  const sccs = tarjanScc(sqAdj).reverse();

  // Assemble fine permutations p, q and fine block boundaries r, s
  const p: number[] = [];
  const q: number[] = [];
  const r: number[] = [0];
  const s: number[] = [0];

  // Coarse block 1 (underdetermined): rowsUn x (unmatchedCols + matchedColsUn)
  if (rowsUn.length > 0 || unmatchedCols.length > 0 || matchedColsUn.length > 0) {
    for (const row of rowsUn) p.push(row);
    for (const col of unmatchedCols) q.push(col);
    for (const col of matchedColsUn) q.push(col);
    r.push(p.length);
    s.push(q.length);
  }

  const rUnderEnd = p.length;
  const cUnmatchedEnd = unmatchedCols.length;
  const cUnderEnd = q.length;

  // Coarse block 2 (well-determined square core split by fine SCC blocks)
  for (const comp of sccs) {
    comp.sort((a, b) => a - b);
    for (const idx of comp) {
      p.push(sqRows[idx]);
      q.push(sqCols[idx]);
    }
    r.push(p.length);
    s.push(q.length);
  }

  const rSqEnd = p.length;
  const cSqEnd = q.length;

  // Coarse block 3 (overdetermined): (matchedRowsOv + unmatchedRows) x colsOv
  if (matchedRowsOv.length > 0 || unmatchedRows.length > 0 || colsOv.length > 0) {
    for (const row of matchedRowsOv) p.push(row);
    for (const row of unmatchedRows) p.push(row);
    for (const col of colsOv) q.push(col);
    r.push(p.length);
    s.push(q.length);
  }

  const rr = [0, rUnderEnd, rSqEnd, rSqEnd + matchedRowsOv.length, m];
  const cc = [0, cUnmatchedEnd, cUnderEnd, cSqEnd, n];

  return { p, q, r, s, cc, rr };
}

/**
 * Compute the lower and upper bandwidth of a sparse matrix without densifying,
 * matching `scipy.sparse.linalg.spbandwidth`.
 *
 * Returns `{ lower: 0, upper: 0 }` for zero or empty matrices.
 *
 * @param A - Input sparse or dense matrix.
 * @returns `{ lower, upper }` non-negative integer bandwidths.
 */
export function spbandwidth(A: SparseMatrixInput): SpbandwidthResult {
  const csr = inputToCsrComponents(A, 'spbandwidth');
  let lower = 0;
  let upper = 0;
  for (let i = 0; i < csr.rows; i++) {
    for (let p = csr.rowPointers[i]; p < csr.rowPointers[i + 1]; p++) {
      if (csr.values[p] === 0) continue;
      const gap = csr.colIndices[p] - i;
      if (gap > upper) upper = gap;
      else if (-gap > lower) lower = -gap;
    }
  }
  return { lower, upper };
}

/**
 * Test whether a sparse matrix is lower triangular and/or upper triangular,
 * matching `scipy.sparse.linalg.is_sptriangular`.
 *
 * @param A - Input sparse or dense matrix.
 * @returns `{ lower, upper }` booleans (`true` for both on diagonal/zero/empty matrices).
 */
export function isSptriangular(A: SparseMatrixInput): IsSptriangularResult {
  const csr = inputToCsrComponents(A, 'isSptriangular');
  let lower = true;
  let upper = true;
  for (let i = 0; i < csr.rows; i++) {
    for (let p = csr.rowPointers[i]; p < csr.rowPointers[i + 1]; p++) {
      if (csr.values[p] === 0) continue;
      const j = csr.colIndices[p];
      if (j > i) lower = false;
      else if (i > j) upper = false;
      if (!lower && !upper) return { lower: false, upper: false };
    }
  }
  return { lower, upper };
}

/**
 * Equilibrate a square matrix `A` by finding a row permutation `P` and positive
 * diagonal scalings `R`, `C` so that `B = R * P * A * C` has unit-magnitude diagonal
 * entries `|B_ii| = 1` and all off-diagonal entries `|B_ij| <= 1` (MATLAB `equilibrate`,
 * Duff & Koster MC64 maximum-product transversal + dual scaling).
 *
 * Falls back gracefully to Ruiz `∞`-norm equilibration when `A` is structurally singular.
 *
 * @param A - Square `n × n` sparse or dense matrix.
 * @returns `{ p, r, c, P, R, C }`.
 * @throws Error when `A` is not square.
 */
export function equilibrate(A: SparseMatrixInput): EquilibrateResult {
  const csr = inputToCsrComponents(A, 'equilibrate');
  if (csr.rows !== csr.cols) {
    throw notSquareError(`equilibrate: matrix must be square, got ${csr.rows}×${csr.cols}`);
  }
  const n = csr.rows;
  if (n === 0) {
    return {
      p: [],
      r: [],
      c: [],
      P: SparseMatrix.zeros(0, 0),
      R: SparseMatrix.zeros(0, 0),
      C: SparseMatrix.zeros(0, 0),
    };
  }

  // Row maximums for log-cost transformation: cost(i, j) = log(rowMax[i]) - log(|A_ij|) >= 0
  const rowMax = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let mx = 0;
    for (let ptr = csr.rowPointers[i]; ptr < csr.rowPointers[i + 1]; ptr++) {
      const av = Math.abs(csr.values[ptr]);
      if (av > mx) mx = av;
    }
    rowMax[i] = mx;
  }

  const structurallyFull = hopcroftKarp(csr).size === n;

  if (structurallyFull) {
    // Shortest-augmenting-path (Jonker-Volgenant / Dijkstra with potentials) for exact MC64!
    // Minimizes sum_i (log(rowMax[i]) - log(|A[i, match[i]]|)) subject to duals:
    // u[i] + v[j] <= cost(i, j) = log(rowMax[i]) - log(|A[i, j]|)
    // => (u[i] - log(rowMax[i])) + v[j] <= -log(|A[i, j]|), equality on matched edges!
    const rowEntries: Array<Array<{ col: number; cost: number }>> = Array.from(
      { length: n },
      (_, i) => {
        const logMax = Math.log(rowMax[i]);
        const list: Array<{ col: number; cost: number }> = [];
        for (let ptr = csr.rowPointers[i]; ptr < csr.rowPointers[i + 1]; ptr++) {
          const av = Math.abs(csr.values[ptr]);
          if (av > 0) {
            list.push({ col: csr.colIndices[ptr], cost: logMax - Math.log(av) });
          }
        }
        return list;
      }
    );

    const u = new Float64Array(n);
    const v = new Float64Array(n);
    const matchRow = new Int32Array(n).fill(-1); // matchRow[i] = j
    const matchCol = new Int32Array(n).fill(-1); // matchCol[j] = i

    const dist = new Float64Array(n);
    const prevCol = new Int32Array(n);
    const visitedCol = new Uint8Array(n);

    for (let startRow = 0; startRow < n; startRow++) {
      dist.fill(Infinity);
      prevCol.fill(-1);
      visitedCol.fill(0);

      // Dijkstra from startRow
      for (const e of rowEntries[startRow]) {
        const rc = e.cost - u[startRow] - v[e.col];
        if (rc < dist[e.col]) {
          dist[e.col] = rc;
          prevCol[e.col] = startRow;
        }
      }

      let endCol = -1;
      let minDist = Infinity;
      const settledCols: number[] = [];

      while (true) {
        let bestCol = -1;
        let bestD = Infinity;
        for (let j = 0; j < n; j++) {
          if (!visitedCol[j] && dist[j] < bestD) {
            bestD = dist[j];
            bestCol = j;
          }
        }
        if (bestCol === -1) break;
        visitedCol[bestCol] = 1;
        settledCols.push(bestCol);

        if (matchCol[bestCol] === -1) {
          endCol = bestCol;
          minDist = bestD;
          break;
        }

        const nextRow = matchCol[bestCol];
        for (const e of rowEntries[nextRow]) {
          if (visitedCol[e.col]) continue;
          const cand = bestD + (e.cost - u[nextRow] - v[e.col]);
          if (cand < dist[e.col]) {
            dist[e.col] = cand;
            prevCol[e.col] = nextRow;
          }
        }
      }

      if (endCol !== -1) {
        // Update dual potentials
        u[startRow] += minDist;
        for (const j of settledCols) {
          if (j === endCol) continue;
          const delta = minDist - dist[j];
          v[j] -= delta;
          const rIdx = matchCol[j];
          if (rIdx !== -1) u[rIdx] += delta;
        }
        // Augment along path
        let curCol = endCol;
        while (curCol !== -1) {
          const rIdx = prevCol[curCol];
          const oldCol = matchRow[rIdx];
          matchRow[rIdx] = curCol;
          matchCol[curCol] = rIdx;
          curCol = oldCol;
        }
      }
    }

    // Output row `k` corresponds to original row `p[k] = matchCol[k]` (so diagonal entry is A[p[k], k])!
    const p = Array.from(matchCol);
    const r = new Array<number>(n);
    const c = new Array<number>(n);
    for (let k = 0; k < n; k++) {
      const origRow = p[k];
      r[k] = Math.exp(u[origRow] - Math.log(rowMax[origRow]));
      c[k] = Math.exp(v[k]);
    }
    const pRowIdx = Array.from({ length: n }, (_, k) => k);
    const pVals = new Array<number>(n).fill(1);
    const pCsr = tripletsToCsrComponents(n, n, pRowIdx, p, pVals);
    const P = new SparseMatrix(n, n, pCsr.values, pCsr.colIndices, pCsr.rowPointers);
    const R = SparseMatrix.diag(r);
    const C = SparseMatrix.diag(c);
    return { p, r, c, P, R, C };
  }

  // Fallback for structurally singular matrices: Ruiz ∞-norm equilibration with identity P
  const r = new Array<number>(n).fill(1);
  const c = new Array<number>(n).fill(1);
  for (let iter = 0; iter < 20; iter++) {
    const dr = new Float64Array(n);
    const dc = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      for (let ptr = csr.rowPointers[i]; ptr < csr.rowPointers[i + 1]; ptr++) {
        const j = csr.colIndices[ptr];
        const vScaled = Math.abs(csr.values[ptr]) * r[i] * c[j];
        if (vScaled > dr[i]) dr[i] = vScaled;
        if (vScaled > dc[j]) dc[j] = vScaled;
      }
    }
    let maxDev = 0;
    for (let i = 0; i < n; i++) {
      if (dr[i] > 0) {
        maxDev = Math.max(maxDev, Math.abs(1 - dr[i]));
        r[i] /= Math.sqrt(dr[i]);
      }
      if (dc[i] > 0) {
        maxDev = Math.max(maxDev, Math.abs(1 - dc[i]));
        c[i] /= Math.sqrt(dc[i]);
      }
    }
    if (maxDev < 1e-12) break;
  }
  const p = Array.from({ length: n }, (_, i) => i);
  return { p, r, c, P: SparseMatrix.identity(n), R: SparseMatrix.diag(r), C: SparseMatrix.diag(c) };
}

/**
 * Form the `(m + n) × (m + n)` symmetric indefinite augmented least-squares matrix
 * `[[c * I_m, A], [A^T, 0]]` as a {@link SparseMatrix} (MATLAB `spaugment`).
 *
 * @param A - Input `m × n` sparse or dense matrix.
 * @param c - Positive diagonal scaling factor (defaults to `max(|A_ij|) / 1000`, or `1` if `A` is zero).
 * @returns Symmetric `(m + n) × (m + n)` CSR {@link SparseMatrix}.
 */
export function spaugment(A: SparseMatrixInput, c?: number): SparseMatrix {
  const csr = inputToCsrComponents(A, 'spaugment');
  const m = csr.rows;
  const n = csr.cols;
  let scale = c;
  if (scale === undefined) {
    let maxAbs = 0;
    for (let k = 0; k < csr.values.length; k++) {
      const av = Math.abs(csr.values[k]);
      if (av > maxAbs) maxAbs = av;
    }
    scale = maxAbs > 0 ? maxAbs / 1000 : 1;
  } else if (typeof scale !== 'number' || Number.isNaN(scale)) {
    throw new TypeError(`spaugment: scaling parameter c must be a number, got ${String(scale)}`);
  }

  const rIdx: number[] = [];
  const cIdx: number[] = [];
  const vals: number[] = [];
  if (scale !== 0) {
    for (let i = 0; i < m; i++) {
      rIdx.push(i);
      cIdx.push(i);
      vals.push(scale);
    }
  }
  for (let i = 0; i < m; i++) {
    for (let p = csr.rowPointers[i]; p < csr.rowPointers[i + 1]; p++) {
      const v = csr.values[p];
      if (v === 0) continue;
      const j = csr.colIndices[p];
      rIdx.push(i, m + j);
      cIdx.push(m + j, i);
      vals.push(v, v);
    }
  }
  const outCsr = tripletsToCsrComponents(m + n, m + n, rIdx, cIdx, vals);
  return new SparseMatrix(m + n, m + n, outCsr.values, outCsr.colIndices, outCsr.rowPointers);
}

/**
 * Convert an edge list (`numEdges × 2` array of `[u, v]` vertex pairs) or an
 * edge-node incidence matrix into its oriented incidence matrix `M` and sparse
 * symmetric graph Laplacian `L = M^T * M` (MATLAB `unmesh`).
 *
 * @param edges - Either an `e × 2` list of 0-based vertex index pairs `[u, v]` or an `e × n` incidence matrix.
 * @param numNodes - Optional node count (inferred as `max(vertex) + 1` for edge lists).
 * @returns `{ L, M }`.
 */
export function unmesh(
  edges: ReadonlyArray<readonly [number, number]> | SparseMatrixInput,
  numNodes?: number
): UnmeshResult {
  // Detect edge list: array of 2-element non-negative integer pairs when caller didn't pass a SparseMatrix
  if (
    Array.isArray(edges) &&
    edges.length > 0 &&
    Array.isArray(edges[0]) &&
    edges[0].length === 2 &&
    edges.every(
      (row) =>
        Array.isArray(row) &&
        row.length === 2 &&
        Number.isInteger(row[0]) &&
        Number.isInteger(row[1]) &&
        row[0] >= 0 &&
        row[1] >= 0
    )
  ) {
    const eCount = edges.length;
    let maxNode = -1;
    for (let e = 0; e < eCount; e++) {
      const u = edges[e][0];
      const v = edges[e][1];
      if (u > maxNode) maxNode = u;
      if (v > maxNode) maxNode = v;
    }
    const n = numNodes ?? maxNode + 1;
    if (!Number.isInteger(n) || n < maxNode + 1) {
      throw new RangeError(`unmesh: numNodes (${n}) must be an integer >= ${maxNode + 1}`);
    }
    const rIdx: number[] = [];
    const cIdx: number[] = [];
    const vals: number[] = [];
    for (let e = 0; e < eCount; e++) {
      const u = edges[e][0];
      const v = edges[e][1];
      if (u === v) continue;
      rIdx.push(e, e);
      cIdx.push(u, v);
      vals.push(1, -1);
    }
    const mCsr = tripletsToCsrComponents(eCount, n, rIdx, cIdx, vals);
    const M = new SparseMatrix(eCount, n, mCsr.values, mCsr.colIndices, mCsr.rowPointers);
    const L = M.transpose().multiply(M);
    return { L, M };
  }

  // Otherwise treat input as an incidence matrix M and return L = M^T * M
  const csr = inputToCsrComponents(edges, 'unmesh');
  const M = new SparseMatrix(csr.rows, csr.cols, csr.values, csr.colIndices, csr.rowPointers);
  const L = M.transpose().multiply(M);
  return { L, M };
}

/**
 * Analyze connected components of a sparse graph adjacency matrix, matching
 * `scipy.sparse.csgraph.connected_components`.
 *
 * @param A - Square `n × n` adjacency matrix (non-zero entries represent edges).
 * @param opts - `{ directed?: boolean, connection?: 'weak' | 'strong' }`.
 * @returns `{ count, labels }` where `labels[i] ∈ [0, count)` is vertex `i`'s component ID.
 * @throws Error when `A` is not square.
 */
export function sparseConnectedComponents(
  A: SparseMatrixInput,
  opts?: ConnectedComponentsOptions
): ConnectedComponentsResult {
  const csr = inputToCsrComponents(A, 'sparseConnectedComponents');
  if (csr.rows !== csr.cols) {
    throw notSquareError(
      `sparseConnectedComponents: matrix must be square, got ${csr.rows}×${csr.cols}`
    );
  }
  const n = csr.rows;
  if (n === 0) return { count: 0, labels: [] };

  const directed = opts?.directed ?? true;
  const connection = opts?.connection ?? 'weak';
  if (connection !== 'weak' && connection !== 'strong') {
    throw new TypeError(
      `sparseConnectedComponents: connection must be 'weak' or 'strong', got ${String(connection)}`
    );
  }

  if (directed && connection === 'strong') {
    const dirAdj: number[][] = Array.from({ length: n }, (_, i) => {
      const nbrs: number[] = [];
      for (let p = csr.rowPointers[i]; p < csr.rowPointers[i + 1]; p++) {
        if (csr.values[p] !== 0) nbrs.push(csr.colIndices[p]);
      }
      return nbrs;
    });
    const sccs = tarjanScc(dirAdj);
    // Assign deterministic labels sorted by smallest vertex in each component
    const withMin = sccs.map((comp) => ({
      minVertex: Math.min(...comp),
      comp,
    }));
    withMin.sort((a, b) => a.minVertex - b.minVertex);
    const labels = new Array<number>(n).fill(0);
    for (let id = 0; id < withMin.length; id++) {
      for (const v of withMin[id].comp) labels[v] = id;
    }
    return { count: withMin.length, labels };
  }

  // Undirected or weak connectivity: BFS on symmetrized adjacency
  const adj = buildSymmetricAdjacency(csr);
  const labels = new Array<number>(n).fill(-1);
  let count = 0;
  const queue = new Int32Array(n);
  for (let start = 0; start < n; start++) {
    if (labels[start] !== -1) continue;
    labels[start] = count;
    let head = 0;
    let tail = 0;
    queue[tail++] = start;
    while (head < tail) {
      const u = queue[head++];
      for (const v of adj[u]) {
        if (labels[v] === -1) {
          labels[v] = count;
          queue[tail++] = v;
        }
      }
    }
    count++;
  }
  return { count, labels };
}
