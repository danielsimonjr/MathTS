/**
 * Discrete algorithms, hierarchical clustering trees, shortest tour (TSP),
 * substitution systems, axiomatic algebraic theories, bounded equational theorem proving,
 * and Web Crypto symmetric key generation (#1663).
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';

// =============================================================================
// 1. ClusteringTree (Row 10 — Wolfram ClusteringTree / SciPy linkage)
// =============================================================================

/** Linkage criterion for hierarchical agglomerative clustering. */
export type ClusteringLinkage = 'single' | 'complete' | 'average' | 'ward' | 'centroid';

/** Built-in distance metric name or custom pairwise distance callback. */
export type ClusteringMetric =
  | 'euclidean'
  | 'squaredEuclidean'
  | 'manhattan'
  | 'chebyshev'
  | 'cosine'
  | ((a: readonly number[], b: readonly number[]) => number);

/** Options for {@link clusteringTree}. */
export interface ClusteringTreeOptions {
  /** Linkage criterion (default `'average'`). */
  linkage?: ClusteringLinkage;
  /** Pairwise distance metric (default `'euclidean'`). */
  metric?: ClusteringMetric;
}

/** Node in a hierarchical binary clustering tree. */
export interface ClusteringTreeNode {
  /** Cluster identifier (`0..n-1` for leaves, `n..2n-2` for merged internal nodes). */
  readonly id: number;
  /** `true` for original input observations, `false` for merged clusters. */
  readonly isLeaf: boolean;
  /** Original 0-based observation index (defined only for leaf nodes). */
  readonly index?: number;
  /** Left child cluster (defined only for internal nodes). */
  readonly left?: ClusteringTreeNode;
  /** Right child cluster (defined only for internal nodes). */
  readonly right?: ClusteringTreeNode;
  /** Merge distance (`0` for leaves). */
  readonly distance: number;
  /** Number of leaf observations in this subtree. */
  readonly size: number;
  /** Sorted 0-based leaf indices contained in this subtree. */
  readonly members: readonly number[];
}

/** Single agglomerative merge step matching SciPy `linkage` row `[clusterA, clusterB, distance, size]`. */
export interface ClusteringMerge {
  /** First merged cluster id (`clusterA < clusterB`). */
  readonly clusterA: number;
  /** Second merged cluster id. */
  readonly clusterB: number;
  /** Distance at which the two clusters were merged. */
  readonly distance: number;
  /** Total number of observations in the newly formed cluster. */
  readonly size: number;
}

/** Result returned by {@link clusteringTree}. */
export interface ClusteringTreeResult {
  /** Discriminant tag. */
  readonly type: 'ClusteringTree';
  /** Linkage criterion used. */
  readonly linkage: ClusteringLinkage;
  /** Root node of the hierarchical dendrogram. */
  readonly root: ClusteringTreeNode;
  /** Sequence of `n - 1` merges in agglomerative order. */
  readonly merges: readonly ClusteringMerge[];
  /** Cut the hierarchy into `k` flat clusters (`1 <= k <= n`), returning sorted index lists. */
  cut(k: number): number[][];
}

/** Normalize 1-D or 2-D numeric observation data into validated equal-dimension rows. */
function normalizePointVectors(
  data: readonly number[] | readonly (readonly number[])[],
  fnName: string
): number[][] {
  if (!Array.isArray(data)) {
    throw new TypeError(`${fnName}: data must be an array of numbers or coordinate vectors`);
  }
  if (data.length === 0) return [];
  if (typeof data[0] === 'number') {
    const out: number[][] = [];
    for (let i = 0; i < data.length; i++) {
      const v = data[i];
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        throw new RangeError(`${fnName}: data[${i}] must be a finite number`);
      }
      out.push([v]);
    }
    return out;
  }
  if (!Array.isArray(data[0])) {
    throw new TypeError(`${fnName}: data entries must be numbers or numeric arrays`);
  }
  const dim = (data[0] as readonly unknown[]).length;
  if (dim === 0) {
    throw new RangeError(`${fnName}: point vectors must be non-empty`);
  }
  const out: number[][] = [];
  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    if (!Array.isArray(row)) {
      throw new TypeError(`${fnName}: data[${i}] must be an array`);
    }
    if (row.length !== dim) {
      throw new RangeError(`${fnName}: all points must have equal dimension (${dim})`);
    }
    const clean = new Array<number>(dim);
    for (let d = 0; d < dim; d++) {
      const v = row[d];
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        throw new RangeError(`${fnName}: coordinate [${i}][${d}] must be a finite number`);
      }
      clean[d] = v;
    }
    out.push(clean);
  }
  return out;
}

/** Resolve a distance metric name or callback into a pairwise vector distance function. */
function resolveVectorDistance(
  metric: ClusteringMetric | undefined,
  fnName: string
): (a: readonly number[], b: readonly number[]) => number {
  const m = metric ?? 'euclidean';
  if (typeof m === 'function') return m;
  if (m === 'euclidean') {
    return (a, b) => {
      let s = 0;
      for (let i = 0; i < a.length; i++) {
        const d = (a[i] as number) - (b[i] as number);
        s += d * d;
      }
      return Math.sqrt(s);
    };
  }
  if (m === 'squaredEuclidean') {
    return (a, b) => {
      let s = 0;
      for (let i = 0; i < a.length; i++) {
        const d = (a[i] as number) - (b[i] as number);
        s += d * d;
      }
      return s;
    };
  }
  if (m === 'manhattan') {
    return (a, b) => {
      let s = 0;
      for (let i = 0; i < a.length; i++) {
        s += Math.abs((a[i] as number) - (b[i] as number));
      }
      return s;
    };
  }
  if (m === 'chebyshev') {
    return (a, b) => {
      let best = 0;
      for (let i = 0; i < a.length; i++) {
        const d = Math.abs((a[i] as number) - (b[i] as number));
        if (d > best) best = d;
      }
      return best;
    };
  }
  if (m === 'cosine') {
    return (a, b) => {
      let dot = 0;
      let na = 0;
      let nb = 0;
      for (let i = 0; i < a.length; i++) {
        const ai = a[i] as number;
        const bi = b[i] as number;
        dot += ai * bi;
        na += ai * ai;
        nb += bi * bi;
      }
      const denom = Math.sqrt(na) * Math.sqrt(nb);
      return denom === 0 ? 0 : Math.max(0, 1 - dot / denom);
    };
  }
  throw new RangeError(`${fnName}: unknown distance metric '${String(m)}'`);
}

/**
 * Build a hierarchical agglomerative clustering tree (dendrogram) over observations
 * (Wolfram `ClusteringTree`, Lance-Williams update matching `scipy.cluster.hierarchy.linkage`).
 *
 * Supports `'single'`, `'complete'`, `'average'` (default), `'ward'`, and `'centroid'` linkage.
 *
 * @param data - Non-empty array of scalar values or equal-dimension feature vectors
 * @param options - Optional `{ linkage, metric }`
 * @returns Structured {@link ClusteringTreeResult} with `.root`, `.merges`, and `.cut(k)`
 * @throws {TypeError} If `data` or `options` has an invalid type
 * @throws {RangeError} If `data` is empty, contains non-finite values, or uses non-Euclidean metric with `'ward'`/`'centroid'`
 */
export function clusteringTree(
  data: readonly number[] | readonly (readonly number[])[],
  options?: ClusteringTreeOptions
): ClusteringTreeResult {
  if (options !== undefined && (typeof options !== 'object' || options === null)) {
    throw new TypeError('clusteringTree: options must be an object');
  }
  const points = normalizePointVectors(data, 'clusteringTree');
  const n = points.length;
  if (n === 0) {
    throw new RangeError('clusteringTree: data must contain at least one observation');
  }

  const linkage: ClusteringLinkage = options?.linkage ?? 'average';
  if (
    linkage !== 'single' &&
    linkage !== 'complete' &&
    linkage !== 'average' &&
    linkage !== 'ward' &&
    linkage !== 'centroid'
  ) {
    throw new RangeError(`clusteringTree: unsupported linkage '${String(linkage)}'`);
  }
  if (
    (linkage === 'ward' || linkage === 'centroid') &&
    options?.metric !== undefined &&
    options.metric !== 'euclidean'
  ) {
    throw new RangeError(`clusteringTree: linkage '${linkage}' requires the 'euclidean' metric`);
  }

  const distFn = resolveVectorDistance(options?.metric, 'clusteringTree');

  // Active clusters indexed by cluster id `0..2n-2`
  const nodes: ClusteringTreeNode[] = Array.from({ length: n }, (_, i) => ({
    id: i,
    isLeaf: true,
    index: i,
    distance: 0,
    size: 1,
    members: [i],
  }));

  const active: number[] = Array.from({ length: n }, (_, i) => i);
  // Symmetric distance table stored for active ids in Map<number, Map<number, number>>
  const distMap = new Map<number, Map<number, number>>();
  for (let i = 0; i < n; i++) distMap.set(i, new Map());
  for (let i = 0; i < n; i++) {
    const rowI = distMap.get(i) as Map<number, number>;
    for (let j = i + 1; j < n; j++) {
      const d = distFn(points[i] as number[], points[j] as number[]);
      if (!Number.isFinite(d) || d < 0) {
        throw new RangeError('clusteringTree: pairwise distance must be finite and non-negative');
      }
      rowI.set(j, d);
      (distMap.get(j) as Map<number, number>).set(i, d);
    }
  }

  const merges: ClusteringMerge[] = [];

  for (let step = 0; step < n - 1; step++) {
    let bestI = 0;
    let bestJ = 1;
    let bestD = Infinity;
    for (let aIdx = 0; aIdx < active.length; aIdx++) {
      const idA = active[aIdx] as number;
      const rowA = distMap.get(idA) as Map<number, number>;
      for (let bIdx = aIdx + 1; bIdx < active.length; bIdx++) {
        const idB = active[bIdx] as number;
        const d = rowA.get(idB) as number;
        if (d < bestD) {
          bestD = d;
          bestI = aIdx;
          bestJ = bIdx;
        }
      }
    }

    const idA = active[bestI] as number;
    const idB = active[bestJ] as number;
    const lowId = Math.min(idA, idB);
    const highId = Math.max(idA, idB);
    const nodeA = nodes[lowId] as ClusteringTreeNode;
    const nodeB = nodes[highId] as ClusteringTreeNode;
    const nA = nodeA.size;
    const nB = nodeB.size;
    const newId = n + step;
    const newSize = nA + nB;
    const mergedMembers = [...nodeA.members, ...nodeB.members].sort((x, y) => x - y);

    const newNode: ClusteringTreeNode = {
      id: newId,
      isLeaf: false,
      left: nodeA,
      right: nodeB,
      distance: bestD,
      size: newSize,
      members: mergedMembers,
    };
    nodes.push(newNode);
    merges.push({
      clusterA: lowId,
      clusterB: highId,
      distance: bestD,
      size: newSize,
    });

    // Lance-Williams update against all remaining active clusters
    const rowNew = new Map<number, number>();
    distMap.set(newId, rowNew);
    const rowA = distMap.get(lowId) as Map<number, number>;
    const rowB = distMap.get(highId) as Map<number, number>;

    for (let k = 0; k < active.length; k++) {
      const idC = active[k] as number;
      if (idC === lowId || idC === highId) continue;
      const dAC = rowA.get(idC) as number;
      const dBC = rowB.get(idC) as number;
      const nC = (nodes[idC] as ClusteringTreeNode).size;
      let dNewC: number;
      if (linkage === 'single') {
        dNewC = Math.min(dAC, dBC);
      } else if (linkage === 'complete') {
        dNewC = Math.max(dAC, dBC);
      } else if (linkage === 'average') {
        dNewC = (nA * dAC + nB * dBC) / newSize;
      } else if (linkage === 'ward') {
        const sq =
          ((nA + nC) * dAC * dAC + (nB + nC) * dBC * dBC - nC * bestD * bestD) / (newSize + nC);
        dNewC = Math.sqrt(Math.max(0, sq));
      } else {
        // centroid
        const sq =
          (nA * dAC * dAC + nB * dBC * dBC) / newSize -
          (nA * nB * bestD * bestD) / (newSize * newSize);
        dNewC = Math.sqrt(Math.max(0, sq));
      }
      rowNew.set(idC, dNewC);
      (distMap.get(idC) as Map<number, number>).set(newId, dNewC);
    }

    // Remove idA, idB (higher index first) and insert newId
    active.splice(bestJ, 1);
    active.splice(bestI, 1);
    active.push(newId);
  }

  const root = nodes[nodes.length - 1] as ClusteringTreeNode;

  return {
    type: 'ClusteringTree',
    linkage,
    root,
    merges,
    cut(k: number): number[][] {
      if (typeof k !== 'number' || !Number.isSafeInteger(k) || k < 1 || k > n) {
        throw new RangeError(`clusteringTree.cut: k must be an integer in [1, ${n}]`);
      }
      // Replay the first `n - k` merges to obtain exactly `k` flat clusters
      const current = new Map<number, number[]>();
      for (let i = 0; i < n; i++) current.set(i, [i]);
      for (let step = 0; step < n - k; step++) {
        const m = merges[step] as ClusteringMerge;
        const a = current.get(m.clusterA) as number[];
        const b = current.get(m.clusterB) as number[];
        current.delete(m.clusterA);
        current.delete(m.clusterB);
        current.set(
          n + step,
          [...a, ...b].sort((x, y) => x - y)
        );
      }
      return [...current.values()].sort((a, b) => (a[0] as number) - (b[0] as number));
    },
  };
}

// =============================================================================
// 2. FindShortestTour (Row 14 — Wolfram FindShortestTour / TSP)
// =============================================================================

/** Options for {@link findShortestTour}. */
export interface ShortestTourOptions {
  /** Distance metric for coordinate points (default `'euclidean'`). */
  metric?: 'euclidean' | 'manhattan' | ((a: readonly number[], b: readonly number[]) => number);
  /** Solver strategy: `'auto'` (exact Held-Karp for `n <= 16`, 2-opt for `n > 16`), `'exact'`, or `'twoOpt'`. */
  method?: 'auto' | 'exact' | 'twoOpt';
  /** Set `true` when the input is an `n x n` distance matrix instead of coordinate points. */
  isDistanceMatrix?: boolean;
}

/** Result returned by {@link findShortestTour}. */
export interface ShortestTourResult {
  /** Total length (cost) of the closed tour. */
  readonly length: number;
  /**
   * 0-based vertex visitation order forming a closed cycle (`tour[0] === tour[n]` for `n >= 2`;
   * `[0]` for `n === 1`; `[]` for `n === 0`).
   */
  readonly tour: readonly number[];
  /** `true` if guaranteed globally optimal (exact Held-Karp or `n <= 2`), `false` if heuristic. */
  readonly exact: boolean;
}

/** Exact Held-Karp dynamic programming solver for TSP (`2 <= n <= 18`). */
function solveTspHeldKarp(dist: readonly (readonly number[])[]): {
  length: number;
  tour: number[];
} {
  const n = dist.length;
  if (n === 2) {
    const len =
      ((dist[0] as readonly number[])[1] as number) + ((dist[1] as readonly number[])[0] as number);
    return { length: len, tour: [0, 1, 0] };
  }
  const m = n - 1; // vertices 1..n-1 indexed by bits 0..m-1
  const numMasks = 1 << m;
  const dp = new Float64Array(numMasks * m).fill(Infinity);
  const parent = new Int8Array(numMasks * m).fill(-1);

  for (let i = 0; i < m; i++) {
    dp[(1 << i) * m + i] = (dist[0] as readonly number[])[i + 1] as number;
  }

  for (let mask = 1; mask < numMasks; mask++) {
    const baseOffset = mask * m;
    for (let last = 0; last < m; last++) {
      if (((mask >> last) & 1) === 0) continue;
      const curCost = dp[baseOffset + last] as number;
      if (!Number.isFinite(curCost)) continue;
      const rowLast = dist[last + 1] as readonly number[];
      for (let nxt = 0; nxt < m; nxt++) {
        if (((mask >> nxt) & 1) !== 0) continue;
        const nextMask = mask | (1 << nxt);
        const idx = nextMask * m + nxt;
        const cand = curCost + (rowLast[nxt + 1] as number);
        if (cand < (dp[idx] as number)) {
          dp[idx] = cand;
          parent[idx] = last;
        }
      }
    }
  }

  const fullMask = numMasks - 1;
  let bestCost = Infinity;
  let bestLast = -1;
  for (let last = 0; last < m; last++) {
    const cost =
      (dp[fullMask * m + last] as number) + ((dist[last + 1] as readonly number[])[0] as number);
    if (cost < bestCost) {
      bestCost = cost;
      bestLast = last;
    }
  }

  const rev: number[] = [];
  let mask = fullMask;
  let cur = bestLast;
  while (cur !== -1) {
    rev.push(cur + 1);
    const prev = parent[mask * m + cur] as number;
    mask ^= 1 << cur;
    cur = prev;
  }
  rev.reverse();
  return { length: bestCost, tour: [0, ...rev, 0] };
}

/** Multi-start nearest-neighbor + 2-opt tour improvement for larger instances. */
function solveTspTwoOpt(dist: readonly (readonly number[])[]): { length: number; tour: number[] } {
  const n = dist.length;
  const tourCost = (order: readonly number[]): number => {
    let s = 0;
    for (let i = 0; i < n; i++) {
      const a = order[i] as number;
      const b = order[(i + 1) % n] as number;
      s += (dist[a] as readonly number[])[b] as number;
    }
    return s;
  };

  let bestOrder: number[] = [];
  let bestLen = Infinity;
  const starts = Math.min(n, 16);

  for (let sIdx = 0; sIdx < starts; sIdx++) {
    const start = Math.floor((sIdx * n) / starts);
    const visited = new Uint8Array(n);
    const order: number[] = [start];
    visited[start] = 1;
    let cur = start;
    for (let step = 1; step < n; step++) {
      let bestNext = -1;
      let bestD = Infinity;
      const row = dist[cur] as readonly number[];
      for (let v = 0; v < n; v++) {
        if (visited[v] === 0 && (row[v] as number) < bestD) {
          bestD = row[v] as number;
          bestNext = v;
        }
      }
      visited[bestNext] = 1;
      order.push(bestNext);
      cur = bestNext;
    }

    // 2-opt local improvement
    let improved = true;
    let guard = 0;
    while (improved && guard < 2000) {
      improved = false;
      guard++;
      for (let i = 0; i < n - 1; i++) {
        const a = order[i] as number;
        const b = order[i + 1] as number;
        const dAB = (dist[a] as readonly number[])[b] as number;
        for (let k = i + 2; k < n; k++) {
          if (i === 0 && k === n - 1) continue;
          const c = order[k] as number;
          const d = order[(k + 1) % n] as number;
          const oldEdges = dAB + ((dist[c] as readonly number[])[d] as number);
          const newEdges =
            ((dist[a] as readonly number[])[c] as number) +
            ((dist[b] as readonly number[])[d] as number);
          if (newEdges + 1e-12 < oldEdges) {
            // Reverse segment [i+1 .. k]
            let lo = i + 1;
            let hi = k;
            while (lo < hi) {
              const tmp = order[lo] as number;
              order[lo] = order[hi] as number;
              order[hi] = tmp;
              lo++;
              hi--;
            }
            improved = true;
            break;
          }
        }
        if (improved) break;
      }
    }

    const len = tourCost(order);
    if (len < bestLen) {
      bestLen = len;
      bestOrder = order;
    }
  }

  // Rotate so tour begins and ends at vertex 0
  const zeroIdx = bestOrder.indexOf(0);
  const rotated = [...bestOrder.slice(zeroIdx), ...bestOrder.slice(0, zeroIdx), 0];
  return { length: bestLen, tour: rotated };
}

/**
 * Find a shortest closed tour visiting every point or vertex exactly once (Traveling
 * Salesperson Problem, Wolfram `FindShortestTour`).
 *
 * Uses exact Held-Karp dynamic programming (`O(n^2 * 2^n)`) for `n <= 16` by default
 * (guaranteed globally optimal), and multi-start nearest-neighbor + 2-opt for `n > 16`.
 *
 * @param input - Array of coordinate points or `n x n` distance matrix (when `options.isDistanceMatrix` is `true`)
 * @param options - Optional `{ metric, method, isDistanceMatrix }`
 * @returns {@link ShortestTourResult} with `{ length, tour, exact }`
 * @throws {TypeError} If `input` or `options` has an invalid type
 * @throws {RangeError} If entries are non-finite, matrix is non-square, or `'exact'` is requested for `n > 18`
 */
export function findShortestTour(
  input: readonly number[] | readonly (readonly number[])[],
  options?: ShortestTourOptions
): ShortestTourResult {
  if (options !== undefined && (typeof options !== 'object' || options === null)) {
    throw new TypeError('findShortestTour: options must be an object');
  }
  const method = options?.method ?? 'auto';
  if (method !== 'auto' && method !== 'exact' && method !== 'twoOpt') {
    throw new RangeError(`findShortestTour: invalid method '${String(method)}'`);
  }

  let dist: number[][];
  if (options?.isDistanceMatrix) {
    if (!Array.isArray(input)) {
      throw new TypeError('findShortestTour: distance matrix must be a 2-D array');
    }
    const n = input.length;
    if (n === 0) return { length: 0, tour: [], exact: true };
    dist = new Array(n);
    for (let i = 0; i < n; i++) {
      const row = input[i];
      if (!Array.isArray(row) || row.length !== n) {
        throw notSquareError('findShortestTour: distance matrix must be square');
      }
      const clean = new Array<number>(n);
      for (let j = 0; j < n; j++) {
        const v = row[j];
        if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
          throw new RangeError(
            `findShortestTour: distance matrix entry [${i}][${j}] must be finite and non-negative`
          );
        }
        clean[j] = v;
      }
      dist[i] = clean;
    }
  } else {
    const pts = normalizePointVectors(input, 'findShortestTour');
    const n = pts.length;
    if (n === 0) return { length: 0, tour: [], exact: true };
    if (n === 1) return { length: 0, tour: [0], exact: true };
    const distFn = resolveVectorDistance(options?.metric, 'findShortestTour');
    dist = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const d = distFn(pts[i] as number[], pts[j] as number[]);
        if (!Number.isFinite(d) || d < 0) {
          throw new RangeError('findShortestTour: distance must be finite and non-negative');
        }
        (dist[i] as number[])[j] = d;
        (dist[j] as number[])[i] = d;
      }
    }
  }

  const n = dist.length;
  if (n === 1) return { length: 0, tour: [0], exact: true };
  if (method === 'exact' && n > 18) {
    throw new RangeError('findShortestTour: exact Held-Karp solver supports at most 18 vertices');
  }
  const useExact = method === 'exact' || (method === 'auto' && n <= 16);
  const res = useExact ? solveTspHeldKarp(dist) : solveTspTwoOpt(dist);
  return { length: res.length, tour: res.tour, exact: useExact };
}

// =============================================================================
// 3. SubstitutionSystem (Row 28 — Wolfram SubstitutionSystem)
// =============================================================================

/** Maximum element/character count per step in {@link substitutionSystem}. */
const MAX_SUBSTITUTION_SIZE = 1_000_000;

/**
 * Evolve a deterministic substitution system (L-system, string morphism, 1-D array
 * rewrite, or 2-D tile substitution) for `steps` generations (Wolfram `SubstitutionSystem`).
 *
 * Returns the full evolution history `[state_0, state_1, ..., state_steps]` of length `steps + 1`.
 *
 * @param rules - Substitution map (`Record<string, string>` for strings, `Record`/`Map`/callback for 1-D/2-D arrays)
 * @param init - Initial state (string, 1-D array, or 2-D matrix)
 * @param steps - Non-negative integer number of substitution steps (default `1`)
 * @returns Array of `steps + 1` successive states
 * @throws {TypeError} If `rules` or `init` has an invalid type
 * @throws {RangeError} If `steps < 0`, non-integer, 2-D tiles have inconsistent shapes, or output exceeds `1,000,000`
 */
export function substitutionSystem(
  rules: Readonly<Record<string, string>> | ((ch: string) => string),
  init: string,
  steps?: number
): string[];
export function substitutionSystem<T>(
  rules:
    | Readonly<Record<string, readonly (readonly T[])[]>>
    | ReadonlyMap<T, readonly (readonly T[])[]>
    | ((elem: T) => readonly (readonly T[])[]),
  init: readonly (readonly T[])[],
  steps?: number
): T[][][];
export function substitutionSystem<T>(
  rules:
    | Readonly<Record<string, readonly T[]>>
    | ReadonlyMap<T, readonly T[]>
    | ((elem: T) => readonly T[]),
  init: readonly T[],
  steps?: number
): T[][];
export function substitutionSystem(rules: unknown, init: unknown, steps = 1): unknown[] {
  if (typeof steps !== 'number' || !Number.isSafeInteger(steps) || steps < 0) {
    throw new RangeError('substitutionSystem: steps must be a non-negative safe integer');
  }

  // Case 1: String L-system / morphism
  if (typeof init === 'string') {
    if (typeof rules !== 'function' && (typeof rules !== 'object' || rules === null)) {
      throw new TypeError('substitutionSystem: rules must be a record or function');
    }
    const lookup =
      typeof rules === 'function'
        ? (rules as (ch: string) => string)
        : (ch: string): string => {
            const rec = rules as Readonly<Record<string, string>>;
            return Object.prototype.hasOwnProperty.call(rec, ch) ? (rec[ch] as string) : ch;
          };

    const history: string[] = [init];
    let cur = init;
    for (let t = 0; t < steps; t++) {
      let next = '';
      for (let i = 0; i < cur.length; i++) {
        const rep = lookup(cur[i] as string);
        if (typeof rep !== 'string') {
          throw new TypeError('substitutionSystem: string rule replacement must be a string');
        }
        next += rep;
        if (next.length > MAX_SUBSTITUTION_SIZE) {
          throw new RangeError(
            `substitutionSystem: string length exceeded limit of ${MAX_SUBSTITUTION_SIZE}`
          );
        }
      }
      cur = next;
      history.push(cur);
    }
    return history;
  }

  if (!Array.isArray(init)) {
    throw new TypeError('substitutionSystem: init must be a string, 1-D array, or 2-D array');
  }

  const getRuleVal = (elem: unknown): { found: boolean; value: unknown } => {
    if (typeof rules === 'function') {
      return { found: true, value: (rules as (x: unknown) => unknown)(elem) };
    }
    if (rules instanceof Map) {
      return rules.has(elem)
        ? { found: true, value: rules.get(elem) }
        : { found: false, value: undefined };
    }
    if (typeof rules === 'object' && rules !== null) {
      const rec = rules as Readonly<Record<string, unknown>>;
      const key = String(elem);
      return Object.prototype.hasOwnProperty.call(rec, key)
        ? { found: true, value: rec[key] }
        : { found: false, value: undefined };
    }
    throw new TypeError('substitutionSystem: rules must be an object, Map, or function');
  };

  // Case 2: 2-D matrix / tile substitution (if init is a non-empty 2-D array)
  const is2D = init.length > 0 && Array.isArray(init[0]);
  if (is2D) {
    let curGrid: unknown[][] = (init as readonly (readonly unknown[])[]).map((r, ri) => {
      if (!Array.isArray(r)) {
        throw new TypeError(`substitutionSystem: init[${ri}] must be an array`);
      }
      return r.slice();
    });
    const history: unknown[][][] = [curGrid.map((r) => r.slice())];

    for (let t = 0; t < steps; t++) {
      const rows = curGrid.length;
      const cols = rows > 0 ? (curGrid[0] as unknown[]).length : 0;
      let tileRows = -1;
      let tileCols = -1;
      const tiles: unknown[][][][] = new Array(rows);

      for (let r = 0; r < rows; r++) {
        const rowArr = curGrid[r] as unknown[];
        if (rowArr.length !== cols) {
          throw new RangeError('substitutionSystem: 2-D grid must be rectangular');
        }
        const tileRow: unknown[][][] = new Array(cols);
        for (let c = 0; c < cols; c++) {
          const { found, value } = getRuleVal(rowArr[c]);
          const tile = found ? value : [[rowArr[c]]];
          if (!Array.isArray(tile) || tile.length === 0 || !Array.isArray(tile[0])) {
            throw new TypeError(
              'substitutionSystem: 2-D rule replacement must be a non-empty 2-D array'
            );
          }
          const tr = tile.length;
          const tc = (tile[0] as unknown[]).length;
          if (tileRows === -1) {
            tileRows = tr;
            tileCols = tc;
          } else if (tr !== tileRows || tc !== tileCols) {
            throw new RangeError(
              `substitutionSystem: all 2-D substitution tiles must have uniform dimensions (expected ${tileRows}x${tileCols}, got ${tr}x${tc})`
            );
          }
          tileRow[c] = tile as unknown[][];
        }
        tiles[r] = tileRow;
      }

      const outRows = rows * Math.max(0, tileRows);
      const outCols = cols * Math.max(0, tileCols);
      if (outRows * outCols > MAX_SUBSTITUTION_SIZE) {
        throw new RangeError(
          `substitutionSystem: 2-D grid size (${outRows}x${outCols}) exceeded limit of ${MAX_SUBSTITUTION_SIZE}`
        );
      }

      const nextGrid: unknown[][] = Array.from({ length: outRows }, () => new Array(outCols));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const tile = (tiles[r] as unknown[][][])[c] as unknown[][];
          for (let dr = 0; dr < tileRows; dr++) {
            const targetRow = nextGrid[r * tileRows + dr] as unknown[];
            const srcRow = tile[dr] as unknown[];
            for (let dc = 0; dc < tileCols; dc++) {
              targetRow[c * tileCols + dc] = srcRow[dc];
            }
          }
        }
      }
      curGrid = nextGrid;
      history.push(curGrid.map((r) => r.slice()));
    }
    return history;
  }

  // Case 3: 1-D array substitution
  let cur: unknown[] = init.slice();
  const history: unknown[][] = [cur.slice()];
  for (let t = 0; t < steps; t++) {
    const next: unknown[] = [];
    for (let i = 0; i < cur.length; i++) {
      const { found, value } = getRuleVal(cur[i]);
      if (!found) {
        next.push(cur[i]);
      } else if (Array.isArray(value)) {
        for (let j = 0; j < value.length; j++) next.push(value[j]);
      } else {
        next.push(value);
      }
      if (next.length > MAX_SUBSTITUTION_SIZE) {
        throw new RangeError(
          `substitutionSystem: array length exceeded limit of ${MAX_SUBSTITUTION_SIZE}`
        );
      }
    }
    cur = next;
    history.push(cur.slice());
  }
  return history;
}

// =============================================================================
// 4. AxiomaticTheory (Row 34 — Wolfram AxiomaticTheory)
// =============================================================================

/** Single equational axiom `lhs == rhs` inside an {@link AxiomaticTheoryResult}. */
export interface EquationalAxiom {
  /** Human-readable axiom name (e.g. `'associativity'`, `'leftIdentity'`). */
  readonly name: string;
  /** Left-hand side term string. */
  readonly lhs: string;
  /** Right-hand side term string. */
  readonly rhs: string;
  /** Full equational string `${lhs} == ${rhs}`. */
  readonly equation: string;
}

/** Standard first-order equational theory returned by {@link axiomaticTheory}. */
export interface AxiomaticTheoryResult {
  /** Discriminant tag. */
  readonly type: 'AxiomaticTheory';
  /** Canonical Wolfram theory name. */
  readonly name: string;
  /** Map of declared operator/constant symbols to their arity (`0` for constants). */
  readonly operators: Readonly<Record<string, number>>;
  /** List of equational axioms defining the theory. */
  readonly axioms: readonly EquationalAxiom[];
}

interface TheoryTemplate {
  readonly canonicalName: string;
  readonly operators: Readonly<Record<string, number>>;
  readonly axioms: readonly (readonly [string, string, string])[];
}

const AXIOMATIC_THEORIES: Readonly<Record<string, TheoryTemplate>> = {
  semigrouptheory: {
    canonicalName: 'SemigroupTheory',
    operators: { mul: 2 },
    axioms: [['associativity', 'mul(mul(a, b), c)', 'mul(a, mul(b, c))']],
  },
  monoidtheory: {
    canonicalName: 'MonoidTheory',
    operators: { mul: 2, e: 0 },
    axioms: [
      ['associativity', 'mul(mul(a, b), c)', 'mul(a, mul(b, c))'],
      ['leftIdentity', 'mul(e, a)', 'a'],
      ['rightIdentity', 'mul(a, e)', 'a'],
    ],
  },
  grouptheory: {
    canonicalName: 'GroupTheory',
    operators: { mul: 2, inv: 1, e: 0 },
    axioms: [
      ['associativity', 'mul(mul(a, b), c)', 'mul(a, mul(b, c))'],
      ['leftIdentity', 'mul(e, a)', 'a'],
      ['rightIdentity', 'mul(a, e)', 'a'],
      ['leftInverse', 'mul(inv(a), a)', 'e'],
      ['rightInverse', 'mul(a, inv(a))', 'e'],
    ],
  },
  abeliangrouptheory: {
    canonicalName: 'AbelianGroupTheory',
    operators: { mul: 2, inv: 1, e: 0 },
    axioms: [
      ['associativity', 'mul(mul(a, b), c)', 'mul(a, mul(b, c))'],
      ['commutativity', 'mul(a, b)', 'mul(b, a)'],
      ['leftIdentity', 'mul(e, a)', 'a'],
      ['rightIdentity', 'mul(a, e)', 'a'],
      ['leftInverse', 'mul(inv(a), a)', 'e'],
      ['rightInverse', 'mul(a, inv(a))', 'e'],
    ],
  },
  ringtheory: {
    canonicalName: 'RingTheory',
    operators: { add: 2, neg: 1, zero: 0, mul: 2, one: 0 },
    axioms: [
      ['addAssociativity', 'add(add(a, b), c)', 'add(a, add(b, c))'],
      ['addCommutativity', 'add(a, b)', 'add(b, a)'],
      ['addIdentity', 'add(a, zero)', 'a'],
      ['addInverse', 'add(a, neg(a))', 'zero'],
      ['mulAssociativity', 'mul(mul(a, b), c)', 'mul(a, mul(b, c))'],
      ['mulLeftIdentity', 'mul(one, a)', 'a'],
      ['mulRightIdentity', 'mul(a, one)', 'a'],
      ['leftDistributivity', 'mul(a, add(b, c))', 'add(mul(a, b), mul(a, c))'],
      ['rightDistributivity', 'mul(add(a, b), c)', 'add(mul(a, c), mul(b, c))'],
    ],
  },
  commutativeringtheory: {
    canonicalName: 'CommutativeRingTheory',
    operators: { add: 2, neg: 1, zero: 0, mul: 2, one: 0 },
    axioms: [
      ['addAssociativity', 'add(add(a, b), c)', 'add(a, add(b, c))'],
      ['addCommutativity', 'add(a, b)', 'add(b, a)'],
      ['addIdentity', 'add(a, zero)', 'a'],
      ['addInverse', 'add(a, neg(a))', 'zero'],
      ['mulAssociativity', 'mul(mul(a, b), c)', 'mul(a, mul(b, c))'],
      ['mulCommutativity', 'mul(a, b)', 'mul(b, a)'],
      ['mulIdentity', 'mul(one, a)', 'a'],
      ['leftDistributivity', 'mul(a, add(b, c))', 'add(mul(a, b), mul(a, c))'],
    ],
  },
  booleanalgebra: {
    canonicalName: 'BooleanAlgebra',
    operators: { and: 2, or: 2, not: 1, zero: 0, one: 0 },
    axioms: [
      ['orCommutativity', 'or(a, b)', 'or(b, a)'],
      ['andCommutativity', 'and(a, b)', 'and(b, a)'],
      ['orDistributivity', 'or(a, and(b, c))', 'and(or(a, b), or(a, c))'],
      ['andDistributivity', 'and(a, or(b, c))', 'or(and(a, b), and(a, c))'],
      ['orIdentity', 'or(a, zero)', 'a'],
      ['andIdentity', 'and(a, one)', 'a'],
      ['orComplement', 'or(a, not(a))', 'one'],
      ['andComplement', 'and(a, not(a))', 'zero'],
    ],
  },
  robbinsaxioms: {
    canonicalName: 'RobbinsAxioms',
    operators: { or: 2, not: 1 },
    axioms: [
      ['commutativity', 'or(a, b)', 'or(b, a)'],
      ['associativity', 'or(or(a, b), c)', 'or(a, or(b, c))'],
      ['robbins', 'not(or(not(or(a, b)), not(or(a, not(b)))))', 'a'],
    ],
  },
  latticetheory: {
    canonicalName: 'LatticeTheory',
    operators: { meet: 2, join: 2 },
    axioms: [
      ['meetCommutativity', 'meet(a, b)', 'meet(b, a)'],
      ['joinCommutativity', 'join(a, b)', 'join(b, a)'],
      ['meetAssociativity', 'meet(meet(a, b), c)', 'meet(a, meet(b, c))'],
      ['joinAssociativity', 'join(join(a, b), c)', 'join(a, join(b, c))'],
      ['meetAbsorption', 'meet(a, join(a, b))', 'a'],
      ['joinAbsorption', 'join(a, meet(a, b))', 'a'],
    ],
  },
  quasigrouptheory: {
    canonicalName: 'QuasigroupTheory',
    operators: { mul: 2, ldiv: 2, rdiv: 2 },
    axioms: [
      ['leftDivision1', 'mul(a, ldiv(a, b))', 'b'],
      ['leftDivision2', 'ldiv(a, mul(a, b))', 'b'],
      ['rightDivision1', 'mul(rdiv(a, b), b)', 'a'],
      ['rightDivision2', 'rdiv(mul(a, b), b)', 'a'],
    ],
  },
  looptheory: {
    canonicalName: 'LoopTheory',
    operators: { mul: 2, ldiv: 2, rdiv: 2, e: 0 },
    axioms: [
      ['leftDivision1', 'mul(a, ldiv(a, b))', 'b'],
      ['leftDivision2', 'ldiv(a, mul(a, b))', 'b'],
      ['rightDivision1', 'mul(rdiv(a, b), b)', 'a'],
      ['rightDivision2', 'rdiv(mul(a, b), b)', 'a'],
      ['leftIdentity', 'mul(e, a)', 'a'],
      ['rightIdentity', 'mul(a, e)', 'a'],
    ],
  },
  peanoarithmetic: {
    canonicalName: 'PeanoArithmetic',
    operators: { add: 2, mul: 2, S: 1, zero: 0 },
    axioms: [
      ['addZero', 'add(a, zero)', 'a'],
      ['addSucc', 'add(a, S(b))', 'S(add(a, b))'],
      ['mulZero', 'mul(a, zero)', 'zero'],
      ['mulSucc', 'mul(a, S(b))', 'add(mul(a, b), a)'],
    ],
  },
};

/** Replace operator identifier tokens in an equational term string according to `renames`. */
function renameSymbolsInTerm(term: string, renames: Readonly<Record<string, string>>): string {
  return term.replace(/\b[A-Za-z_][A-Za-z0-9_]*\b/g, (tok) =>
    Object.prototype.hasOwnProperty.call(renames, tok) ? (renames[tok] as string) : tok
  );
}

/**
 * Retrieve the canonical first-order equational axioms and operator arities for a standard
 * algebraic theory (Wolfram `AxiomaticTheory`).
 *
 * Supported theories (case-insensitive):
 * `'GroupTheory'`, `'AbelianGroupTheory'`, `'MonoidTheory'`, `'SemigroupTheory'`,
 * `'RingTheory'`, `'CommutativeRingTheory'`, `'BooleanAlgebra'`, `'RobbinsAxioms'`,
 * `'LatticeTheory'`, `'QuasigroupTheory'`, `'LoopTheory'`, `'PeanoArithmetic'`.
 *
 * @param name - Theory name
 * @param symbols - Optional symbol renaming map (e.g. `{ mul: 'f', inv: 'g', e: 'id' }`)
 * @returns Structured {@link AxiomaticTheoryResult} usable directly in {@link findEquationalProof}
 * @throws {TypeError} If `name` is not a string or `symbols` is not an object
 * @throws {RangeError} If `name` does not match a known theory
 */
export function axiomaticTheory(
  name: string,
  symbols?: Readonly<Record<string, string>>
): AxiomaticTheoryResult {
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw new TypeError('axiomaticTheory: name must be a non-empty string');
  }
  if (
    symbols !== undefined &&
    (typeof symbols !== 'object' || symbols === null || Array.isArray(symbols))
  ) {
    throw new TypeError('axiomaticTheory: symbols must be a plain object mapping operator names');
  }

  const key = name
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
  const tpl = AXIOMATIC_THEORIES[key];
  if (!tpl) {
    const supported = Object.values(AXIOMATIC_THEORIES)
      .map((t) => t.canonicalName)
      .join(', ');
    throw new RangeError(`axiomaticTheory: unknown theory '${name}' (supported: ${supported})`);
  }

  const renames: Record<string, string> = {};
  if (symbols) {
    for (const [k, v] of Object.entries(symbols)) {
      if (typeof v !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(v)) {
        throw new RangeError(
          `axiomaticTheory: replacement symbol '${String(v)}' must be a valid identifier`
        );
      }
      renames[k] = v;
    }
  }

  const operators: Record<string, number> = {};
  for (const [op, arity] of Object.entries(tpl.operators)) {
    const mapped = Object.prototype.hasOwnProperty.call(renames, op) ? (renames[op] as string) : op;
    operators[mapped] = arity;
  }

  const axioms: EquationalAxiom[] = tpl.axioms.map(([axName, rawLhs, rawRhs]) => {
    const lhs = Object.keys(renames).length > 0 ? renameSymbolsInTerm(rawLhs, renames) : rawLhs;
    const rhs = Object.keys(renames).length > 0 ? renameSymbolsInTerm(rawRhs, renames) : rawRhs;
    return { name: axName, lhs, rhs, equation: `${lhs} == ${rhs}` };
  });

  return {
    type: 'AxiomaticTheory',
    name: tpl.canonicalName,
    operators,
    axioms,
  };
}

// =============================================================================
// 5. FindEquationalProof (Row 59 — Wolfram FindEquationalProof)
// =============================================================================

/** Single verified rewrite step inside an {@link EquationalProofResult}. */
export interface EquationalProofStep {
  /** 1-based step number. */
  readonly index: number;
  /** Term before applying the axiom. */
  readonly from: string;
  /** Term after applying the axiom. */
  readonly to: string;
  /** Name of the axiom applied at this step. */
  readonly axiom: string;
  /** Rewrite direction (`'forward'` for `lhs -> rhs`, `'backward'` for `rhs -> lhs`). */
  readonly direction: 'forward' | 'backward';
  /** Variable substitution map instantiated at this step. */
  readonly substitution: Readonly<Record<string, string>>;
}

/** Options for {@link findEquationalProof}. */
export interface EquationalProofOptions {
  /** Maximum search states expanded before terminating (default `4000`). */
  maxStates?: number;
  /** Maximum AST node count permitted for intermediate terms (default `24`). */
  maxTermSize?: number;
  /** Optional explicit list of 0-ary constant names in axioms (in addition to `operators` arity 0). */
  constants?: readonly string[];
}

/** Proof object returned by {@link findEquationalProof}. */
export interface EquationalProofResult {
  /** Discriminant tag. */
  readonly type: 'ProofObject';
  /** `true` if a complete verified equational proof was found within the search budget. */
  readonly proved: boolean;
  /** Normalized theorem string `lhs == rhs`. */
  readonly theorem: string;
  /** Axioms supplied to the prover. */
  readonly axioms: readonly string[];
  /** Verified sequence of rewrite steps transforming `lhs` into `rhs` (empty if trivial or unproved). */
  readonly steps: readonly EquationalProofStep[];
  /** Number of rewrite steps in the proof. */
  readonly stepCount: number;
  /** Total intermediate states explored during bidirectional search. */
  readonly statesExplored: number;
}

/** First-order term AST node (`var` = universally quantified variable, `app` = function/constant application). */
export type FoTerm =
  | { readonly kind: 'var'; readonly name: string }
  | { readonly kind: 'app'; readonly name: string; readonly args: readonly FoTerm[] };

/** Parse a first-order prefix term like `mul(inv(a), mul(a, b))` or constant `e`. */
export function parseFoTerm(
  src: string,
  constantNames: ReadonlySet<string>,
  allAsConstants: boolean
): FoTerm {
  const tokens: string[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i] as string;
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '(' || ch === ')' || ch === ',') {
      tokens.push(ch);
      i++;
      continue;
    }
    if (/[A-Za-z0-9_]/.test(ch)) {
      const start = i;
      while (i < src.length && /[A-Za-z0-9_]/.test(src[i] as string)) i++;
      tokens.push(src.slice(start, i));
      continue;
    }
    throw new SyntaxError(`findEquationalProof: unexpected character '${ch}' in term '${src}'`);
  }
  if (tokens.length === 0) {
    throw new SyntaxError('findEquationalProof: empty term');
  }

  let pos = 0;
  function parseOne(): FoTerm {
    const name = tokens[pos++];
    if (name === undefined || name === '(' || name === ')' || name === ',') {
      throw new SyntaxError(`findEquationalProof: unexpected token '${String(name)}' in '${src}'`);
    }
    if (tokens[pos] === '(') {
      pos++;
      const args: FoTerm[] = [];
      if (tokens[pos] !== ')') {
        args.push(parseOne());
        while (tokens[pos] === ',') {
          pos++;
          args.push(parseOne());
        }
      }
      if (tokens[pos] !== ')') {
        throw new SyntaxError(`findEquationalProof: missing ')' in '${src}'`);
      }
      pos++;
      return { kind: 'app', name, args };
    }
    if (allAsConstants || constantNames.has(name)) {
      return { kind: 'app', name, args: [] };
    }
    return { kind: 'var', name };
  }

  const result = parseOne();
  if (pos !== tokens.length) {
    throw new SyntaxError(`findEquationalProof: trailing token '${tokens[pos]}' in '${src}'`);
  }
  return result;
}

/** Text of a term, in the syntax that {@link parseFoTerm} reads. */
export function formatFoTerm(t: FoTerm): string {
  if (t.kind === 'var') return t.name;
  if (t.args.length === 0) return t.name;
  return `${t.name}(${t.args.map(formatFoTerm).join(', ')})`;
}

function foTermSize(t: FoTerm): number {
  if (t.kind === 'var') return 1;
  let s = 1;
  for (let i = 0; i < t.args.length; i++) s += foTermSize(t.args[i] as FoTerm);
  return s;
}

/** Whether two terms are the same. */
export function foTermEqual(a: FoTerm, b: FoTerm): boolean {
  if (a.kind !== b.kind || a.name !== b.name) return false;
  if (a.kind === 'var' || b.kind === 'var') return true;
  if (a.args.length !== b.args.length) return false;
  for (let i = 0; i < a.args.length; i++) {
    if (!foTermEqual(a.args[i] as FoTerm, b.args[i] as FoTerm)) return false;
  }
  return true;
}

/** Pattern-match `pattern` against ground `target`, populating `subst`. */
function matchFoTerm(pattern: FoTerm, target: FoTerm, subst: Map<string, FoTerm>): boolean {
  if (pattern.kind === 'var') {
    const existing = subst.get(pattern.name);
    if (existing) return foTermEqual(existing, target);
    subst.set(pattern.name, target);
    return true;
  }
  if (
    target.kind !== 'app' ||
    pattern.name !== target.name ||
    pattern.args.length !== target.args.length
  ) {
    return false;
  }
  for (let i = 0; i < pattern.args.length; i++) {
    if (!matchFoTerm(pattern.args[i] as FoTerm, target.args[i] as FoTerm, subst)) return false;
  }
  return true;
}

/** Instantiate `template` using `subst` (and any fresh constant binding if needed). */
export function applyFoSubst(template: FoTerm, subst: ReadonlyMap<string, FoTerm>): FoTerm | null {
  if (template.kind === 'var') {
    return subst.get(template.name) ?? null;
  }
  const outArgs: FoTerm[] = [];
  for (let i = 0; i < template.args.length; i++) {
    const sub = applyFoSubst(template.args[i] as FoTerm, subst);
    if (sub === null) return null;
    outArgs.push(sub);
  }
  return { kind: 'app', name: template.name, args: outArgs };
}

/** Collect all variables appearing in `t`. */
function collectFoVars(t: FoTerm, out: Set<string>): void {
  if (t.kind === 'var') {
    out.add(t.name);
    return;
  }
  for (const a of t.args) collectFoVars(a, out);
}

interface RewriteRule {
  axiomName: string;
  direction: 'forward' | 'backward';
  lhs: FoTerm;
  rhs: FoTerm;
  extraRhsVars: string[];
}

/** Enumerate all single-step rewrites of `term` using `rules` (including instantiating extra RHS variables with `seedTerms`). */
function generateRewrites(
  term: FoTerm,
  rules: readonly RewriteRule[],
  seedTerms: readonly FoTerm[],
  maxTermSize: number
): Array<{
  next: FoTerm;
  axiom: string;
  direction: 'forward' | 'backward';
  subst: Record<string, string>;
}> {
  const out: Array<{
    next: FoTerm;
    axiom: string;
    direction: 'forward' | 'backward';
    subst: Record<string, string>;
  }> = [];

  function rewriteAt(node: FoTerm, rebuild: (replacement: FoTerm) => FoTerm): void {
    for (let ri = 0; ri < rules.length; ri++) {
      const rule = rules[ri] as RewriteRule;
      const subst = new Map<string, FoTerm>();
      if (!matchFoTerm(rule.lhs, node, subst)) continue;

      if (rule.extraRhsVars.length === 0) {
        const replaced = applyFoSubst(rule.rhs, subst);
        if (replaced !== null) {
          const whole = rebuild(replaced);
          if (foTermSize(whole) <= maxTermSize) {
            const substRecord: Record<string, string> = {};
            for (const [k, v] of subst) substRecord[k] = formatFoTerm(v);
            out.push({
              next: whole,
              axiom: rule.axiomName,
              direction: rule.direction,
              subst: substRecord,
            });
          }
        }
      } else if (rule.extraRhsVars.length === 1) {
        // Instantiate a single introduced variable (e.g. `e -> mul(inv(x), x)`) with known subterms
        const extraVar = rule.extraRhsVars[0] as string;
        for (let si = 0; si < seedTerms.length; si++) {
          const ext = new Map(subst);
          ext.set(extraVar, seedTerms[si] as FoTerm);
          const replaced = applyFoSubst(rule.rhs, ext);
          if (replaced !== null) {
            const whole = rebuild(replaced);
            if (foTermSize(whole) <= maxTermSize) {
              const substRecord: Record<string, string> = {};
              for (const [k, v] of ext) substRecord[k] = formatFoTerm(v);
              out.push({
                next: whole,
                axiom: rule.axiomName,
                direction: rule.direction,
                subst: substRecord,
              });
            }
          }
        }
      }
    }

    if (node.kind === 'app') {
      for (let idx = 0; idx < node.args.length; idx++) {
        rewriteAt(node.args[idx] as FoTerm, (childRep) => {
          const newArgs = node.args.slice();
          newArgs[idx] = childRep;
          return rebuild({ kind: 'app', name: node.name, args: newArgs });
        });
      }
    }
  }

  rewriteAt(term, (r) => r);
  return out;
}

/** Collect all distinct subterms of `t` (for seeding inverse/introduction rules). */
function collectSubterms(t: FoTerm, map: Map<string, FoTerm>): void {
  const key = formatFoTerm(t);
  if (!map.has(key)) map.set(key, t);
  if (t.kind === 'app') {
    for (const a of t.args) collectSubterms(a, map);
  }
}

/** Parse an equation string `lhs == rhs` (or `{ lhs, rhs }`). */
export function splitEquation(
  eq: string | { lhs: string; rhs: string },
  fnName: string
): { lhs: string; rhs: string } {
  if (
    typeof eq === 'object' &&
    eq !== null &&
    typeof eq.lhs === 'string' &&
    typeof eq.rhs === 'string'
  ) {
    return { lhs: eq.lhs.trim(), rhs: eq.rhs.trim() };
  }
  if (typeof eq !== 'string') {
    throw new TypeError(`${fnName}: equation must be a string 'lhs == rhs' or { lhs, rhs } object`);
  }
  const idx = eq.indexOf('==');
  if (idx === -1 || eq.indexOf('==', idx + 2) !== -1) {
    throw new SyntaxError(`${fnName}: equation '${eq}' must contain exactly one '=='`);
  }
  return { lhs: eq.slice(0, idx).trim(), rhs: eq.slice(idx + 2).trim() };
}

/**
 * Search for a verified step-by-step equational proof of `theorem` from `axioms`
 * using bidirectional size-guided equational search (Wolfram `FindEquationalProof`).
 *
 * Terms use prefix functional syntax such as `mul(inv(a), mul(a, b)) == b`.
 * Constants are declared via `axioms.operators` (arity `0`) or `options.constants`;
 * all other bare identifiers in axioms are treated as universally quantified variables,
 * and bare identifiers in `theorem` are Skolemized as fixed constants.
 *
 * @param theorem - Goal equation `'lhs == rhs'` or `{ lhs, rhs }`
 * @param axioms - {@link AxiomaticTheoryResult} or array of axiom strings / {@link EquationalAxiom}s
 * @param options - Optional `{ maxStates, maxTermSize, constants }`
 * @returns {@link EquationalProofResult} with `{ proved, steps, ... }`
 * @throws {TypeError} If `theorem`, `axioms`, or `options` has an invalid type
 * @throws {SyntaxError} If any equation or term has invalid syntax
 * @throws {RangeError} If `maxStates` or `maxTermSize` is not a positive safe integer
 */
export function findEquationalProof(
  theorem: string | { readonly lhs: string; readonly rhs: string },
  axioms: AxiomaticTheoryResult | readonly (string | EquationalAxiom)[],
  options?: EquationalProofOptions
): EquationalProofResult {
  if (options !== undefined && (typeof options !== 'object' || options === null)) {
    throw new TypeError('findEquationalProof: options must be an object');
  }
  const maxStates = options?.maxStates ?? 4000;
  const maxTermSize = options?.maxTermSize ?? 24;
  if (typeof maxStates !== 'number' || !Number.isSafeInteger(maxStates) || maxStates < 1) {
    throw new RangeError('findEquationalProof: maxStates must be a positive safe integer');
  }
  if (typeof maxTermSize !== 'number' || !Number.isSafeInteger(maxTermSize) || maxTermSize < 1) {
    throw new RangeError('findEquationalProof: maxTermSize must be a positive safe integer');
  }

  const constantNames = new Set<string>(options?.constants ?? []);
  let axiomList: Array<{ name: string; lhs: string; rhs: string }> = [];

  if (
    typeof axioms === 'object' &&
    axioms !== null &&
    !Array.isArray(axioms) &&
    (axioms as { type?: unknown }).type === 'AxiomaticTheory'
  ) {
    const theory = axioms as AxiomaticTheoryResult;
    for (const [sym, arity] of Object.entries(theory.operators)) {
      if (arity === 0) constantNames.add(sym);
    }
    axiomList = theory.axioms.map((a) => ({ name: a.name, lhs: a.lhs, rhs: a.rhs }));
  } else if (Array.isArray(axioms)) {
    axiomList = axioms.map((item, idx) => {
      if (typeof item === 'string') {
        const { lhs, rhs } = splitEquation(item, 'findEquationalProof');
        return { name: `axiom${idx + 1}`, lhs, rhs };
      }
      if (
        typeof item === 'object' &&
        item !== null &&
        typeof item.lhs === 'string' &&
        typeof item.rhs === 'string'
      ) {
        return { name: item.name ?? `axiom${idx + 1}`, lhs: item.lhs.trim(), rhs: item.rhs.trim() };
      }
      throw new TypeError(`findEquationalProof: invalid axiom at index ${idx}`);
    });
  } else {
    throw new TypeError(
      'findEquationalProof: axioms must be an AxiomaticTheoryResult or array of axioms'
    );
  }

  const goalRaw = splitEquation(theorem, 'findEquationalProof');
  const goalLhs = parseFoTerm(goalRaw.lhs, constantNames, true);
  const goalRhs = parseFoTerm(goalRaw.rhs, constantNames, true);
  const lhsStr = formatFoTerm(goalLhs);
  const rhsStr = formatFoTerm(goalRhs);
  const theoremStr = `${lhsStr} == ${rhsStr}`;
  const axiomStrings = axiomList.map((a) => `${a.lhs} == ${a.rhs}`);

  if (lhsStr === rhsStr) {
    return {
      type: 'ProofObject',
      proved: true,
      theorem: theoremStr,
      axioms: axiomStrings,
      steps: [],
      stepCount: 0,
      statesExplored: 1,
    };
  }

  // Build bidirectional rewrite rules
  const rules: RewriteRule[] = [];
  for (const ax of axiomList) {
    const lTerm = parseFoTerm(ax.lhs, constantNames, false);
    const rTerm = parseFoTerm(ax.rhs, constantNames, false);
    const lVars = new Set<string>();
    const rVars = new Set<string>();
    collectFoVars(lTerm, lVars);
    collectFoVars(rTerm, rVars);
    rules.push({
      axiomName: ax.name,
      direction: 'forward',
      lhs: lTerm,
      rhs: rTerm,
      extraRhsVars: [...rVars].filter((v) => !lVars.has(v)),
    });
    rules.push({
      axiomName: ax.name,
      direction: 'backward',
      lhs: rTerm,
      rhs: lTerm,
      extraRhsVars: [...lVars].filter((v) => !rVars.has(v)),
    });
  }
  // Prefer simplifying (size-reducing) rules first
  rules.sort(
    (a, b) => foTermSize(a.rhs) - foTermSize(a.lhs) - (foTermSize(b.rhs) - foTermSize(b.lhs))
  );

  // Collect seed subterms from theorem (Skolem constants & small subterms)
  const seedMap = new Map<string, FoTerm>();
  collectSubterms(goalLhs, seedMap);
  collectSubterms(goalRhs, seedMap);
  const seedTerms = [...seedMap.values()].filter((t) => foTermSize(t) <= 3);

  interface SearchParent {
    prevKey: string | null;
    term: FoTerm;
    axiom: string;
    direction: 'forward' | 'backward';
    subst: Record<string, string>;
  }

  const fwdVisited = new Map<string, SearchParent>([
    [lhsStr, { prevKey: null, term: goalLhs, axiom: '', direction: 'forward', subst: {} }],
  ]);
  const bwdVisited = new Map<string, SearchParent>([
    [rhsStr, { prevKey: null, term: goalRhs, axiom: '', direction: 'backward', subst: {} }],
  ]);

  let fwdFrontier: string[] = [lhsStr];
  let bwdFrontier: string[] = [rhsStr];
  let explored = 2;

  const reconstructSteps = (meetKey: string): EquationalProofStep[] => {
    // Forward path: lhs -> ... -> meetKey
    const fwdEdges: Array<{
      from: string;
      to: string;
      axiom: string;
      direction: 'forward' | 'backward';
      subst: Record<string, string>;
    }> = [];
    let cur: string | null = meetKey;
    while (cur !== null) {
      const rec = fwdVisited.get(cur) as SearchParent;
      if (rec.prevKey !== null) {
        fwdEdges.push({
          from: rec.prevKey,
          to: cur,
          axiom: rec.axiom,
          direction: rec.direction,
          subst: rec.subst,
        });
      }
      cur = rec.prevKey;
    }
    fwdEdges.reverse();

    // Backward path: rhs -> ... -> meetKey; reversing turns each step into meetKey -> ... -> rhs
    const bwdEdges: Array<{
      from: string;
      to: string;
      axiom: string;
      direction: 'forward' | 'backward';
      subst: Record<string, string>;
    }> = [];
    cur = meetKey;
    while (cur !== null) {
      const rec = bwdVisited.get(cur) as SearchParent;
      if (rec.prevKey !== null) {
        bwdEdges.push({
          from: cur,
          to: rec.prevKey,
          axiom: rec.axiom,
          direction: rec.direction === 'forward' ? 'backward' : 'forward',
          subst: rec.subst,
        });
      }
      cur = rec.prevKey;
    }

    return [...fwdEdges, ...bwdEdges].map((e, idx) => ({
      index: idx + 1,
      from: e.from,
      to: e.to,
      axiom: e.axiom,
      direction: e.direction,
      substitution: e.subst,
    }));
  };

  while (fwdFrontier.length > 0 && bwdFrontier.length > 0 && explored < maxStates) {
    // Expand the smaller frontier, prioritizing smaller terms first
    const expandFwd = fwdFrontier.length <= bwdFrontier.length;
    const frontier = expandFwd ? fwdFrontier : bwdFrontier;
    const ownMap = expandFwd ? fwdVisited : bwdVisited;
    const otherMap = expandFwd ? bwdVisited : fwdVisited;

    frontier.sort(
      (a, b) =>
        foTermSize((ownMap.get(a) as SearchParent).term) -
        foTermSize((ownMap.get(b) as SearchParent).term)
    );

    const nextFrontier: string[] = [];
    for (let fi = 0; fi < frontier.length && explored < maxStates; fi++) {
      const curKey = frontier[fi] as string;
      const curNode = (ownMap.get(curKey) as SearchParent).term;
      const rewrites = generateRewrites(curNode, rules, seedTerms, maxTermSize);

      for (let ri = 0; ri < rewrites.length; ri++) {
        const rw = rewrites[ri]!;
        const nextKey = formatFoTerm(rw.next);
        if (ownMap.has(nextKey)) continue;
        ownMap.set(nextKey, {
          prevKey: curKey,
          term: rw.next,
          axiom: rw.axiom,
          direction: rw.direction,
          subst: rw.subst,
        });
        explored++;

        if (otherMap.has(nextKey)) {
          const steps = reconstructSteps(nextKey);
          return {
            type: 'ProofObject',
            proved: true,
            theorem: theoremStr,
            axioms: axiomStrings,
            steps,
            stepCount: steps.length,
            statesExplored: explored,
          };
        }
        nextFrontier.push(nextKey);
        if (explored >= maxStates) break;
      }
    }

    if (expandFwd) {
      fwdFrontier = nextFrontier;
    } else {
      bwdFrontier = nextFrontier;
    }
  }

  return {
    type: 'ProofObject',
    proved: false,
    theorem: theoremStr,
    axioms: axiomStrings,
    steps: [],
    stepCount: 0,
    statesExplored: explored,
  };
}

// =============================================================================
// 6. GenerateSymmetricKey (Row 67 — Wolfram GenerateSymmetricKey)
// =============================================================================

/** Supported symmetric cipher identifiers for {@link generateSymmetricKey}. */
export type SymmetricKeyCipher = 'AES-GCM' | 'AES-CBC' | 'AES-CTR' | 'ChaCha20-Poly1305';

/** Supported symmetric key sizes in bits. */
export type SymmetricKeySize = 128 | 192 | 256;

/** Options for {@link generateSymmetricKey}. */
export interface SymmetricKeyOptions {
  /** Cipher mode label (default `'AES-GCM'`). */
  cipher?: SymmetricKeyCipher;
  /** Key length in bits: `128`, `192`, or `256` (default `256`; `ChaCha20-Poly1305` requires `256`). */
  keySize?: SymmetricKeySize;
  /** Initialization vector / nonce length in bytes (default `12` for GCM/ChaCha20, `16` for CBC/CTR). */
  ivSize?: number;
}

/** Cryptographic symmetric key object returned by {@link generateSymmetricKey}. */
export interface SymmetricKeyResult {
  /** Discriminant tag. */
  readonly type: 'SymmetricKey';
  /** Symmetric cipher identifier. */
  readonly cipher: SymmetricKeyCipher;
  /** Key size in bits (`128`, `192`, or `256`). */
  readonly keySize: SymmetricKeySize;
  /** Cryptographically random raw key bytes (`keySize / 8` bytes). */
  readonly key: Uint8Array;
  /** Cryptographically random initialization vector / nonce bytes. */
  readonly initializationVector: Uint8Array;
  /** Lowercase hexadecimal representation of `key`. */
  readonly hex: string;
}

/**
 * Generate a cryptographically secure symmetric key and initialization vector using
 * the platform Web Crypto CSPRNG (`globalThis.crypto.getRandomValues`)
 * (Wolfram `GenerateSymmetricKey`).
 *
 * Browser- and Node-safe without importing `node:crypto`. Never falls back to `Math.random()`.
 *
 * @param options - Optional `{ cipher, keySize, ivSize }`
 * @returns {@link SymmetricKeyResult} with raw `Uint8Array` key, IV, and hex encoding
 * @throws {TypeError} If `options` is not an object
 * @throws {RangeError} If `cipher`, `keySize`, or `ivSize` is invalid
 * @throws {Error} If `globalThis.crypto.getRandomValues` is unavailable
 */
export function generateSymmetricKey(options?: SymmetricKeyOptions): SymmetricKeyResult {
  if (
    options !== undefined &&
    (typeof options !== 'object' || options === null || Array.isArray(options))
  ) {
    throw new TypeError('generateSymmetricKey: options must be an object');
  }

  const cipher: SymmetricKeyCipher = options?.cipher ?? 'AES-GCM';
  if (
    cipher !== 'AES-GCM' &&
    cipher !== 'AES-CBC' &&
    cipher !== 'AES-CTR' &&
    cipher !== 'ChaCha20-Poly1305'
  ) {
    throw new RangeError(
      `generateSymmetricKey: unsupported cipher '${String(cipher)}' (expected AES-GCM, AES-CBC, AES-CTR, or ChaCha20-Poly1305)`
    );
  }

  const keySize: SymmetricKeySize = options?.keySize ?? 256;
  if (keySize !== 128 && keySize !== 192 && keySize !== 256) {
    throw new RangeError(
      `generateSymmetricKey: keySize must be 128, 192, or 256 bits (got ${String(keySize)})`
    );
  }
  if (cipher === 'ChaCha20-Poly1305' && keySize !== 256) {
    throw new RangeError('generateSymmetricKey: ChaCha20-Poly1305 requires a 256-bit key');
  }

  const defaultIvBytes = cipher === 'AES-CBC' || cipher === 'AES-CTR' ? 16 : 12;
  const ivBytes = options?.ivSize ?? defaultIvBytes;
  if (
    typeof ivBytes !== 'number' ||
    !Number.isSafeInteger(ivBytes) ||
    ivBytes < 1 ||
    ivBytes > 64
  ) {
    throw new RangeError('generateSymmetricKey: ivSize must be an integer between 1 and 64 bytes');
  }

  const cryptoObj = globalThis.crypto;
  if (typeof cryptoObj?.getRandomValues !== 'function') {
    throw new Error(
      'generateSymmetricKey: Web Crypto API (globalThis.crypto.getRandomValues) is unavailable'
    );
  }

  const key = new Uint8Array(keySize / 8);
  const initializationVector = new Uint8Array(ivBytes);
  cryptoObj.getRandomValues(key);
  cryptoObj.getRandomValues(initializationVector);

  let hex = '';
  for (let i = 0; i < key.length; i++) {
    hex += (key[i] as number).toString(16).padStart(2, '0');
  }

  return {
    type: 'SymmetricKey',
    cipher,
    keySize,
    key,
    initializationVector,
    hex,
  };
}
