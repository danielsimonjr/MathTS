import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { mulberry32 } from '@danielsimonjr/mathts-core';
import { isSparseMatrix, type SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  csrEigenvectorCentralityWasm,
  csrPageRankWasm,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  aggregateRestartVectors,
  type RestartAggregation,
} from '../fast-paths/aggregate-restart.js';
import { runCentralityRestarts } from '../fast-paths/centrality-restarts.js';

function _initRankVector(n: number, seed: number): Float64Array {
  const rank = new Float64Array(n);
  if (seed !== 0) {
    const rng = mulberry32(seed);
    let total = 0;
    for (let i = 0; i < n; i++) {
      rank[i] = rng();
      total += rank[i];
    }
    for (let i = 0; i < n; i++) rank[i] /= total;
  } else {
    rank.fill(1 / n);
  }
  return rank;
}

function _pageRankSparseOnce(
  sparse: SparseMatrix,
  d: number,
  maxIter: number,
  tol: number,
  seed: number
): Float64Array | null {
  const n = sparse.rows;
  if (n === 0) return new Float64Array(0);
  const { values, colIndices, rowPointers } = sparse.getCSR();
  const outDegree = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const start = rowPointers[i];
    const end = rowPointers[i + 1];
    let deg = 0;
    for (let k = start; k < end; k++) {
      if (values[k] > 0) deg += values[k];
    }
    outDegree[i] = deg;
  }
  // Ensure positive-only CSR entries when passing to WASM (matching `adj[i][j] > 0`).
  let hasNonPositive = false;
  for (let k = 0; k < values.length; k++) {
    if (!(values[k] > 0)) {
      hasNonPositive = true;
      break;
    }
  }
  if (hasNonPositive) return null;
  const initRank = _initRankVector(n, seed);
  return csrPageRankWasm(values, colIndices, rowPointers, outDegree, initRank, n, d, maxIter, tol);
}

function _eigenvectorSparseOnce(
  sparse: SparseMatrix,
  maxIter: number,
  tol: number,
  seed: number
): Float64Array | null {
  const n = sparse.rows;
  if (n === 0) return new Float64Array(0);
  const { values, colIndices, rowPointers } = sparse.getCSR();
  for (let k = 0; k < values.length; k++) {
    if (!(values[k] > 0)) return null;
  }
  const initVec = new Float64Array(n);
  if (seed !== 0) {
    const rng = mulberry32(seed);
    for (let i = 0; i < n; i++) initVec[i] = rng();
  } else {
    initVec.fill(1);
  }
  return csrEigenvectorCentralityWasm(values, colIndices, rowPointers, initVec, n, maxIter, tol);
}

// =============================================================================
// Centrality Random-Restart Infrastructure (Slice 5.13)
// =============================================================================

/**
 * Shared options for centrality functions that support random-restart
 * fan-out (Slice 5.13).
 */
export interface CentralityRestartOptions {
  /**
   * Number of independent restarts to run (default 1 — no fan-out).
   * When `restarts >= CENTRALITY_WORKER_THRESHOLD` (4) the restarts are
   * dispatched as a `Promise.all` fan-out.
   */
  restarts?: number;
  /**
   * Base seed for reproducible restart initialisation.  Each restart k
   * receives a derived seed:
   *   `seed_k = ((baseSeed ^ (k * 0x9E3779B97F4A7C15)) >>> 0)`
   * Default: 0 (non-reproducible — uses `Math.random()`).
   */
  restartSeed?: number;
  /**
   * How to aggregate multi-restart results.
   * - `'mean'` (default): return the element-wise average rank vector.
   * - `'all'`: return all N rank vectors plus their mean and std.
   */
  aggregation?: 'mean' | 'all';
}

/**
 * Derive a per-restart seed from a base seed and restart index using the
 * SplitMix64-style Fibonacci-hash multiplier.
 *
 * `seed_k = ((baseSeed ^ (k * 0x9E3779B9)) >>> 0)`
 *
 * The 32-bit truncation of the 64-bit Fibonacci constant `0x9E3779B97F4A7C15`
 * is `0x9E3779B9`.  This gives excellent avalanche for uint32 seeds.
 *
 * @internal
 */
function _splitSeed(baseSeed: number, k: number): number {
  return ((baseSeed ^ (((k * 0x9e3779b9) | 0) >>> 0)) >>> 0) | 0;
}

function _aggregateRanks(
  vectors: Float64Array[],
  aggregation: RestartAggregation
): PageRankResult | PageRankRestartResult {
  const { mean, std } = aggregateRestartVectors(vectors, aggregation);
  if (aggregation === 'mean') {
    return { ranks: mean };
  }
  return {
    ranks: mean,
    ranksPerRestart: vectors,
    restartStats: { mean, std: std! },
  };
}

// =============================================================================
// PageRank (Slice 5.13)
// =============================================================================

/** Options for pageRank. */
export interface PageRankOptions {
  /**
   * Damping factor d (probability of following an edge rather than teleporting).
   * Brin & Page recommend 0.85.  Default: 0.85.
   */
  dampingFactor?: number;
  /**
   * Maximum number of power-iteration steps.  Default: 100.
   */
  maxIter?: number;
  /**
   * Convergence tolerance.  Iteration stops when the L1 norm of the rank
   * delta is below this value.  Default: 1e-6.
   */
  tol?: number;
}

/** Result when `restarts` is omitted or 1. */
export interface PageRankResult {
  /** Normalised rank vector (sums to 1). */
  ranks: Float64Array;
}

/** Result when `restarts > 1` and `aggregation === 'all'`. */
export interface PageRankRestartResult {
  /** Element-wise average of all restart rank vectors. */
  ranks: Float64Array;
  /** All N rank vectors, one per restart (only when `aggregation='all'`). */
  ranksPerRestart?: Float64Array[];
  /** Per-element mean and std across restarts (only when `aggregation='all'`). */
  restartStats?: { mean: Float64Array; std: Float64Array };
}

/**
 * Run one PageRank power iteration from a given random-initialisation seed.
 *
 * @param adj - Directed adjacency matrix (adj[i][j] > 0 means edge i → j)
 * @param d   - Damping factor (default 0.85)
 * @param maxIter - Maximum iterations (default 100)
 * @param tol - Convergence tolerance (default 1e-6)
 * @param seed - Mulberry32 seed for random initialisation (0 = deterministic uniform start)
 * @returns Normalised rank vector
 * @internal
 */
function _pageRankOnce(
  adj: number[][],
  d: number,
  maxIter: number,
  tol: number,
  seed: number
): Float64Array {
  const n = adj.length;
  if (n === 0) return new Float64Array(0);

  // Compute out-degree for each node; dangling nodes are handled by uniform teleport
  const outDegree = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (adj[i][j] > 0) outDegree[i] += adj[i][j];
    }
  }

  // Initialise rank vector (random when seed != 0, uniform otherwise)
  let rank = new Float64Array(n);
  if (seed !== 0) {
    const rng = mulberry32(seed);
    let total = 0;
    for (let i = 0; i < n; i++) {
      rank[i] = rng();
      total += rank[i];
    }
    for (let i = 0; i < n; i++) rank[i] /= total;
  } else {
    rank.fill(1 / n);
  }

  const teleport = (1 - d) / n;

  for (let iter = 0; iter < maxIter; iter++) {
    const next = new Float64Array(n).fill(teleport);

    for (let i = 0; i < n; i++) {
      if (outDegree[i] === 0) {
        // Dangling node: distribute rank uniformly
        const share = (d * rank[i]) / n;
        for (let j = 0; j < n; j++) next[j] += share;
      } else {
        for (let j = 0; j < n; j++) {
          if (adj[i][j] > 0) {
            next[j] += d * rank[i] * (adj[i][j] / outDegree[i]);
          }
        }
      }
    }

    // L1 convergence check
    let delta = 0;
    for (let i = 0; i < n; i++) delta += Math.abs(next[i] - rank[i]);
    rank = next;
    if (delta < tol) break;
  }

  return rank;
}

async function dispatchCentrality(
  opts: CentralityRestartOptions | undefined,
  once: (seed: number) => Float64Array,
  aggregate: (vectors: Float64Array[], aggregation: RestartAggregation) => unknown,
  packSingle: (value: Float64Array) => object
): Promise<unknown> {
  const restarts = opts?.restarts ?? 1;
  const baseSeed = opts?.restartSeed ?? 0;
  const aggregation = opts?.aggregation ?? 'mean';
  if (restarts === 1) {
    return packSingle(once(0));
  }
  return runCentralityRestarts(restarts, baseSeed, _splitSeed, once, aggregate, aggregation);
}

/**
 * Compute PageRank centrality for each node in a directed graph.
 *
 * **Single-restart path** (`restarts` omitted or 1): runs one power-iteration
 * sequence from a uniform initialisation and returns `{ ranks }` synchronously
 * (wrapped in a resolved Promise for a uniform async API).
 *
 * **Multi-restart path** (`restarts >= CENTRALITY_WORKER_THRESHOLD` = 4):
 * fans out N independent restarts via `Promise.all`, each initialised from a
 * different seed derived by SplitMix64-style hashing of `restartSeed × k`.
 * Results are averaged element-wise (or returned individually when
 * `aggregation: 'all'`).
 *
 * **Option B note:** all restarts execute on the main thread because adding a
 * new `centralityRestartChunk` worker handler would require modifying
 * `parallel/src/workerpool/worker.ts`, which is outside this slice's scope.
 * The Promise.all fan-out still keeps the event loop responsive for consumers
 * that `await` the result.
 *
 * @param adjInput  - Directed adjacency matrix
 * @param opts - PageRank + restart options
 *
 * @example
 * const adj = [[0,1,0],[0,0,1],[1,0,0]];
 * const { ranks } = await pageRank(adj);
 * // ranks ≈ [0.333, 0.333, 0.333] (symmetric ring)
 *
 * @example
 * // 8 restarts, averaged
 * const result = await pageRank(adj, { restarts: 8, restartSeed: 42 });
 */
export async function pageRank(
  adjInput: NativeMatrixInput<number[][]>,
  opts?: PageRankOptions & CentralityRestartOptions
): Promise<PageRankResult | PageRankRestartResult> {
  const d = opts?.dampingFactor ?? 0.85;
  const maxIter = opts?.maxIter ?? 100;
  const tol = opts?.tol ?? 1e-6;
  const sparse = isSparseMatrix(adjInput) ? adjInput : null;
  let denseAdj: number[][] | null = null;
  const getDense = (): number[][] => {
    if (denseAdj === null) denseAdj = nativeMatrixRows(adjInput);
    return denseAdj;
  };
  return dispatchCentrality(
    opts,
    (seed) => {
      if (sparse !== null) {
        const fast = _pageRankSparseOnce(sparse, d, maxIter, tol, seed);
        if (fast !== null) return fast;
      }
      return _pageRankOnce(getDense(), d, maxIter, tol, seed);
    },
    _aggregateRanks,
    (ranks) => ({ ranks })
  ) as Promise<PageRankResult | PageRankRestartResult>;
}

// =============================================================================
// Betweenness Centrality (Slice 5.13)
// =============================================================================

/** Options for betweennessCentrality. */
export interface BetweennessOptions {
  /**
   * Whether the graph is directed.  Default: false (undirected).
   */
  directed?: boolean;
  /**
   * Normalise by `(n-1)(n-2)` (matches `networkx.betweenness_centrality`'s
   * default `endpoints=False` scaling — the same divisor for directed AND
   * undirected graphs, since the raw Brandes accumulation below already
   * naturally double-counts each undirected unordered pair {s,t} by running
   * a source BFS from both s and t).  Default: true.
   */
  normalise?: boolean;
  /**
   * American-spelling alias for `normalise` (matches `networkx.betweenness_centrality`'s
   * `normalized` kwarg). When both are given, `normalized` takes precedence.
   * Default: true — same default/behavior as `normalise`, so existing callers
   * are unaffected.
   */
  normalized?: boolean;
}

/** Result returned by betweennessCentrality. */
export interface BetweennessResult {
  /** Betweenness centrality score for each node (length = n). */
  centrality: Float64Array;
}

/** Result when `restarts > 1` and `aggregation === 'all'`. */
export interface BetweennessRestartResult {
  centrality: Float64Array;
  centralityPerRestart?: Float64Array[];
  restartStats?: { mean: Float64Array; std: Float64Array };
}

/**
 * Brandes' algorithm for betweenness centrality.
 *
 * BFS-based exact algorithm.  Time complexity O(VE).
 *
 * Random restarts for betweenness centrality approximate the scores using a
 * random subset of source nodes for each restart (each restart samples `n`
 * source nodes with replacement, seeded reproducibly).  With a single restart
 * the exact algorithm is run (all n sources).
 *
 * @internal
 */
function _betweennessOnce(
  adj: number[][],
  directed: boolean,
  normalise: boolean,
  seed: number
): Float64Array {
  const n = adj.length;
  if (n === 0) return new Float64Array(0);

  const cb = new Float64Array(n);

  // Determine source nodes for this restart
  let sources: number[];
  if (seed === 0) {
    // Exact: all nodes as sources
    sources = Array.from({ length: n }, (_, i) => i);
  } else {
    // Approximate: random sample of n source nodes with replacement
    const rng = mulberry32(seed);
    sources = Array.from({ length: n }, () => Math.floor(rng() * n));
  }

  for (const s of sources) {
    // BFS from source s
    const stack: number[] = [];
    const pred: number[][] = Array.from({ length: n }, () => []);
    const sigma = new Float64Array(n);
    sigma[s] = 1;
    const dist = new Float64Array(n).fill(-1);
    dist[s] = 0;
    const queue: number[] = [s];

    while (queue.length > 0) {
      const v = queue.shift()!;
      stack.push(v);
      for (let w = 0; w < n; w++) {
        const edgeExists = directed ? adj[v][w] > 0 : adj[v][w] > 0 || adj[w][v] > 0;
        if (!edgeExists) continue;
        if (dist[w] < 0) {
          queue.push(w);
          dist[w] = dist[v] + 1;
        }
        if (dist[w] === dist[v] + 1) {
          sigma[w] += sigma[v];
          pred[w].push(v);
        }
      }
    }

    // Back-propagation
    const delta = new Float64Array(n);
    while (stack.length > 0) {
      const w = stack.pop()!;
      for (const v of pred[w]) {
        delta[v] += (sigma[v] / sigma[w]) * (1 + delta[w]);
      }
      if (w !== s) cb[w] += delta[w];
    }
  }

  // Scale to match exact algorithm when sampling
  if (seed !== 0) {
    const scaleFactor = n / sources.length;
    for (let i = 0; i < n; i++) cb[i] *= scaleFactor;
  }

  if (normalise) {
    // Same divisor for directed and undirected: the raw `cb` accumulated above
    // already double-counts each undirected unordered pair {s,t} (once from
    // the BFS rooted at s, once from the BFS rooted at t), so no additional
    // `/2` is needed here — matches `networkx.betweenness_centrality`'s
    // `_rescale` with `normalized=True, endpoints=False` exactly (root-cause
    // fix: the previous undirected-only `/2` here made normalised undirected
    // betweenness exactly 2x too large — verified against
    // `nx.betweenness_centrality(G, normalized=True)`).
    const denom = (n - 1) * (n - 2);
    if (denom > 0) {
      for (let i = 0; i < n; i++) cb[i] /= denom;
    }
  } else if (!directed) {
    // NetworkX returns raw counts for undirected graphs divided by 2
    // because each unordered pair {s, t} is counted twice.
    for (let i = 0; i < n; i++) cb[i] /= 2;
  }

  return cb;
}

function _aggregateBetweenness(
  vectors: Float64Array[],
  aggregation: RestartAggregation
): BetweennessResult | BetweennessRestartResult {
  const { mean, std } = aggregateRestartVectors(vectors, aggregation);
  if (aggregation === 'mean') {
    return { centrality: mean };
  }
  return {
    centrality: mean,
    centralityPerRestart: vectors,
    restartStats: { mean, std: std! },
  };
}

/**
 * Compute betweenness centrality for each node.
 *
 * Uses Brandes' BFS-based algorithm (exact for a single restart).  When
 * `restarts > 1` each restart samples n source nodes (with replacement) using
 * a distinct seed; the per-restart scores are averaged.
 *
 * Worker-dispatch strategy: Option B — all restarts run on the main thread
 * via `Promise.all`.
 *
 * @param adjInput  - Adjacency matrix
 * @param opts - Betweenness + restart options
 *
 * @example
 * const adj = [[0,1,1],[1,0,1],[1,1,0]];
 * const { centrality } = await betweennessCentrality(adj);
 */
export async function betweennessCentrality(
  adjInput: NativeMatrixInput<number[][]>,
  opts?: BetweennessOptions & CentralityRestartOptions
): Promise<BetweennessResult | BetweennessRestartResult> {
  const adj: number[][] = nativeMatrixRows(adjInput);
  const directed = opts?.directed ?? false;
  const normalise = opts?.normalized ?? opts?.normalise ?? true;
  return dispatchCentrality(
    opts,
    (seed) => _betweennessOnce(adj, directed, normalise, seed),
    _aggregateBetweenness,
    (centrality) => ({ centrality })
  ) as Promise<BetweennessResult | BetweennessRestartResult>;
}

// =============================================================================
// Eigenvector Centrality (Slice 5.13)
// =============================================================================

/** Options for eigenvectorCentrality. */
export interface EigenvectorOptions {
  /**
   * Maximum number of power-iteration steps.  Default: 100.
   */
  maxIter?: number;
  /**
   * Convergence tolerance (L∞ norm of delta).  Default: 1e-6.
   */
  tol?: number;
}

/** Result from eigenvectorCentrality. */
export interface EigenvectorResult {
  /** Eigenvector centrality scores (length = n). */
  centrality: Float64Array;
}

/** Result when `restarts > 1` and `aggregation === 'all'`. */
export interface EigenvectorRestartResult {
  centrality: Float64Array;
  centralityPerRestart?: Float64Array[];
  restartStats?: { mean: Float64Array; std: Float64Array };
}

/**
 * One power-iteration run of eigenvector centrality.
 * @internal
 */
function _eigenvectorOnce(
  adj: number[][],
  maxIter: number,
  tol: number,
  seed: number
): Float64Array {
  const n = adj.length;
  if (n === 0) return new Float64Array(0);

  let x = new Float64Array(n);
  if (seed !== 0) {
    const rng = mulberry32(seed);
    for (let i = 0; i < n; i++) x[i] = rng();
  } else {
    x.fill(1);
  }

  for (let iter = 0; iter < maxIter; iter++) {
    const next = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (adj[j][i] > 0) next[i] += adj[j][i] * x[j];
      }
    }

    // Normalise by L2 norm
    let norm = 0;
    for (let i = 0; i < n; i++) norm += next[i] * next[i];
    norm = Math.sqrt(norm);
    if (norm < 1e-15) break; // zero eigenvector — graph has no edges

    for (let i = 0; i < n; i++) next[i] /= norm;

    // Convergence check (L∞)
    let delta = 0;
    for (let i = 0; i < n; i++) delta = Math.max(delta, Math.abs(next[i] - x[i]));
    x = next;
    if (delta < tol) break;
  }

  return x;
}

/**
 * Aggregate eigenvector restart vectors into a result.
 * @internal
 */
function _aggregateEigenvector(
  vectors: Float64Array[],
  aggregation: 'mean' | 'all'
): EigenvectorResult | EigenvectorRestartResult {
  const n = vectors[0].length;
  const count = vectors.length;

  // Align signs: flip each vector if it differs in direction from vectors[0]
  const ref = vectors[0];
  const aligned = vectors.map((v) => {
    let dot = 0;
    for (let i = 0; i < n; i++) dot += v[i] * ref[i];
    if (dot < 0) {
      const flipped = new Float64Array(n);
      for (let i = 0; i < n; i++) flipped[i] = -v[i];
      return flipped;
    }
    return v;
  });

  const mean = new Float64Array(n);
  for (const v of aligned) {
    for (let i = 0; i < n; i++) mean[i] += v[i];
  }
  for (let i = 0; i < n; i++) mean[i] /= count;

  // Re-normalise mean
  let norm = 0;
  for (let i = 0; i < n; i++) norm += mean[i] * mean[i];
  norm = Math.sqrt(norm);
  if (norm > 1e-15) {
    for (let i = 0; i < n; i++) mean[i] /= norm;
  }

  if (aggregation === 'mean') {
    return { centrality: mean };
  }

  const std = new Float64Array(n);
  for (const v of aligned) {
    for (let i = 0; i < n; i++) {
      const d = v[i] - mean[i];
      std[i] += d * d;
    }
  }
  for (let i = 0; i < n; i++) std[i] = Math.sqrt(std[i] / count);

  return {
    centrality: mean,
    centralityPerRestart: aligned,
    restartStats: { mean, std },
  };
}

/**
 * Compute eigenvector centrality using power iteration.
 *
 * Each node's score is proportional to the sum of its neighbours' scores,
 * converging to the principal eigenvector of the adjacency matrix.
 *
 * When `restarts > 1`, each restart is initialised from a distinct random
 * vector seeded reproducibly.  The per-restart eigenvectors are sign-aligned
 * and then averaged to produce a stable estimate.
 *
 * Worker-dispatch strategy: Option B — all restarts run on the main thread
 * via `Promise.all`.
 *
 * @param adjInput  - Adjacency matrix (undirected, non-negative weights)
 * @param opts - Eigenvector + restart options
 *
 * @example
 * const adj = [[0,1,1],[1,0,1],[1,1,0]];
 * const { centrality } = await eigenvectorCentrality(adj);
 * // all ≈ [0.577, 0.577, 0.577] (symmetric k3)
 */
export async function eigenvectorCentrality(
  adjInput: NativeMatrixInput<number[][]>,
  opts?: EigenvectorOptions & CentralityRestartOptions
): Promise<EigenvectorResult | EigenvectorRestartResult> {
  const maxIter = opts?.maxIter ?? 100;
  const tol = opts?.tol ?? 1e-6;
  const sparse = isSparseMatrix(adjInput) ? adjInput : null;
  let denseAdj: number[][] | null = null;
  const getDense = (): number[][] => {
    if (denseAdj === null) denseAdj = nativeMatrixRows(adjInput);
    return denseAdj;
  };
  return dispatchCentrality(
    opts,
    (seed) => {
      if (sparse !== null) {
        const fast = _eigenvectorSparseOnce(sparse, maxIter, tol, seed);
        if (fast !== null) return fast;
      }
      return _eigenvectorOnce(getDense(), maxIter, tol, seed);
    },
    _aggregateEigenvector,
    (centrality) => ({ centrality })
  ) as Promise<EigenvectorResult | EigenvectorRestartResult>;
}
