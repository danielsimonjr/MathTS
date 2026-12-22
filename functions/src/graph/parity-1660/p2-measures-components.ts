/**
 * Distance metrics, spectral/link centralities, clustering & degree-correlation
 * coefficients, and connectivity component decompositions for `#1660`:
 *
 * - Distances: `GraphRadius`, `GraphCenter`, `GraphPeriphery`, `MeanGraphDistance`,
 *   `GraphLinkEfficiency`, `GraphHub`
 * - Centralities: `HITSCentrality`, `LinkRankCentrality`
 * - Clustering & degree correlations: `LocalClusteringCoefficient`,
 *   `MeanClusteringCoefficient`, `MeanNeighborDegree`, `MeanDegreeConnectivity`
 * - Components & connectivity: `KCoreComponents`, `KEdgeConnectedComponents`,
 *   `KEdgeConnectedGraphQ`, `KVertexConnectedComponents`, `KVertexConnectedGraphQ`,
 *   `LambdaComponents`, `LuccioSamiComponents`
 *
 * @packageDocumentation
 */
import {
  P2DinicNetwork,
  p2AllPairsDistances,
  p2AssertFinite,
  p2AssertIntInRange,
  p2GomoryHuTree,
  p2NormalizeGraph,
  p2ResolveVertex,
  p2SimpleAdjLists,
  p2WeakComponents,
  type GraphP2Input,
  type GraphP2VertexRef,
  type NormalizedGraphP2,
} from './p2-core.js';

/** Options for distance-based measures (`graphRadius`, `graphCenter`, `graphPeriphery`, `meanGraphDistance`, `graphLinkEfficiency`). */
export interface GraphP2DistanceOptions {
  /** Use edge weights instead of unit hop counts (default `false`). */
  readonly weighted?: boolean;
  /** In {@link meanGraphDistance}, average only over finite reachable pairs instead of returning `Infinity` on disconnected graphs (default `false`). */
  readonly onlyReachable?: boolean;
}

/** Options for {@link hitsCentrality}. */
export interface HitsCentralityOptions {
  /** Normalization norm for authority and hub vectors: `'l1'` (default, Wolfram convention) or `'l2'`. */
  readonly norm?: 'l1' | 'l2';
  /** Maximum power-iteration steps (default `500`). */
  readonly maxIter?: number;
  /** Convergence tolerance (default `1e-12`). */
  readonly tol?: number;
  /** Use edge weights instead of unit adjacency (default `true` when weighted). */
  readonly weighted?: boolean;
}

/** Result returned by {@link hitsCentrality}. */
export interface HitsCentralityResult {
  /** Authority scores per vertex (`0..n-1`). */
  readonly authorities: number[];
  /** Hub scores per vertex (`0..n-1`). */
  readonly hubs: number[];
}

/** Options for {@link linkRankCentrality}. */
export interface LinkRankCentralityOptions {
  /** Maximum PageRank power iterations (default `500`). */
  readonly maxIter?: number;
  /** PageRank convergence tolerance (default `1e-13`). */
  readonly tol?: number;
}

/** Compute eccentricity vector `ecc[v] = max_{u} dist[v][u]` (`0` for `n === 1`). */
function p2Eccentricities(g: NormalizedGraphP2, weighted: boolean): number[] {
  const n = g.n;
  if (n === 0) return [];
  if (n === 1) return [0];
  const dist = p2AllPairsDistances(g, weighted);
  const ecc = new Array<number>(n);
  for (let u = 0; u < n; u++) {
    let maxD = 0;
    const row = dist[u];
    for (let v = 0; v < n; v++) {
      if (row[v] > maxD) maxD = row[v];
    }
    ecc[u] = maxD;
  }
  return ecc;
}

/**
 * Compute the graph radius `min_v ecc(v)`, matching Wolfram `GraphRadius[g]`.
 *
 * Returns `Infinity` for empty (`n = 0`) or disconnected graphs, and `0` for a 1-vertex graph.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param options - Optional `{ weighted?: boolean }`.
 * @returns Minimum vertex eccentricity.
 */
export function graphRadius(input: GraphP2Input, options: GraphP2DistanceOptions = {}): number {
  const g = p2NormalizeGraph('graphRadius', input);
  if (g.n === 0) return Infinity;
  const ecc = p2Eccentricities(g, options.weighted ?? false);
  let r = Infinity;
  for (let i = 0; i < ecc.length; i++) {
    if (ecc[i] < r) r = ecc[i];
  }
  return r;
}

/**
 * Return the graph center: all vertices whose eccentricity equals {@link graphRadius},
 * matching Wolfram `GraphCenter[g]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param options - Optional `{ weighted?: boolean }`.
 * @returns Sorted array of central vertex indices.
 */
export function graphCenter(input: GraphP2Input, options: GraphP2DistanceOptions = {}): number[] {
  const g = p2NormalizeGraph('graphCenter', input);
  if (g.n === 0) return [];
  const ecc = p2Eccentricities(g, options.weighted ?? false);
  let r = Infinity;
  for (let i = 0; i < ecc.length; i++) {
    if (ecc[i] < r) r = ecc[i];
  }
  const out: number[] = [];
  for (let i = 0; i < ecc.length; i++) {
    if (
      ecc[i] === r ||
      (Number.isFinite(r) && Math.abs(ecc[i] - r) <= 1e-12 * Math.max(1, Math.abs(r)))
    ) {
      out.push(i);
    }
  }
  return out;
}

/**
 * Return the graph periphery: all vertices whose eccentricity equals the graph diameter
 * `max_v ecc(v)`, matching Wolfram `GraphPeriphery[g]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param options - Optional `{ weighted?: boolean }`.
 * @returns Sorted array of peripheral vertex indices.
 */
export function graphPeriphery(
  input: GraphP2Input,
  options: GraphP2DistanceOptions = {}
): number[] {
  const g = p2NormalizeGraph('graphPeriphery', input);
  if (g.n === 0) return [];
  const ecc = p2Eccentricities(g, options.weighted ?? false);
  let d = -Infinity;
  for (let i = 0; i < ecc.length; i++) {
    if (ecc[i] > d) d = ecc[i];
  }
  const out: number[] = [];
  for (let i = 0; i < ecc.length; i++) {
    if (
      ecc[i] === d ||
      (Number.isFinite(d) && Math.abs(ecc[i] - d) <= 1e-12 * Math.max(1, Math.abs(d)))
    ) {
      out.push(i);
    }
  }
  return out;
}

/**
 * Compute the mean shortest-path distance across all ordered pairs of distinct vertices,
 * matching Wolfram `MeanGraphDistance[g]`.
 *
 * Returns `0` for `n <= 1`, and `Infinity` on disconnected graphs unless `{ onlyReachable: true }`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param options - Optional `{ weighted?, onlyReachable? }`.
 * @returns Mean shortest-path distance.
 */
export function meanGraphDistance(
  input: GraphP2Input,
  options: GraphP2DistanceOptions = {}
): number {
  const g = p2NormalizeGraph('meanGraphDistance', input);
  const n = g.n;
  if (n <= 1) return 0;
  const dist = p2AllPairsDistances(g, options.weighted ?? false);
  const onlyReachable = options.onlyReachable ?? false;
  let sum = 0;
  let count = 0;
  for (let u = 0; u < n; u++) {
    for (let v = 0; v < n; v++) {
      if (u === v) continue;
      const d = dist[u][v];
      if (!Number.isFinite(d)) {
        if (!onlyReachable) return Infinity;
        continue;
      }
      sum += d;
      count++;
    }
  }
  return count === 0 ? Infinity : sum / count;
}

/**
 * Compute the global link efficiency `E(G) = (1 / (n (n - 1))) * sum_{u != v} (1 / d(u, v))`
 * (Latora & Marchiori 2001), matching Wolfram `GraphLinkEfficiency[g]`.
 *
 * Unreachable pairs contribute `0`; complete graphs have efficiency `1`; graphs with `n <= 1` return `0`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param options - Optional `{ weighted?: boolean }`.
 * @returns Global link efficiency in `[0, 1]` (for unweighted graphs).
 */
export function graphLinkEfficiency(
  input: GraphP2Input,
  options: GraphP2DistanceOptions = {}
): number {
  const g = p2NormalizeGraph('graphLinkEfficiency', input);
  const n = g.n;
  if (n <= 1) return 0;
  const dist = p2AllPairsDistances(g, options.weighted ?? false);
  let sum = 0;
  for (let u = 0; u < n; u++) {
    for (let v = 0; v < n; v++) {
      if (u === v) continue;
      const d = dist[u][v];
      if (Number.isFinite(d) && d > 0) {
        sum += 1 / d;
      }
    }
  }
  return sum / (n * (n - 1));
}

/**
 * Return the hub vertex (or vertices) of maximum degree in `input`, matching Wolfram `GraphHub[g]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns Sorted array of vertex indices attaining the maximum degree (`[]` for `n = 0`).
 */
export function graphHub(input: GraphP2Input): number[] {
  const g = p2NormalizeGraph('graphHub', input);
  const n = g.n;
  if (n === 0) return [];
  const deg = new Int32Array(n);
  for (let i = 0; i < g.edges.length; i++) {
    const e = g.edges[i];
    if (g.directed) {
      deg[e.from]++;
      deg[e.to]++;
    } else if (e.from === e.to) {
      deg[e.from] += 2;
    } else {
      deg[e.from]++;
      deg[e.to]++;
    }
  }
  let maxDeg = -1;
  for (let i = 0; i < n; i++) {
    if (deg[i] > maxDeg) maxDeg = deg[i];
  }
  const hubs: number[] = [];
  for (let i = 0; i < n; i++) {
    if (deg[i] === maxDeg) hubs.push(i);
  }
  return hubs;
}

/**
 * Compute Kleinberg's HITS (Hyperlink-Induced Topic Search) authority and hub centrality
 * scores, matching Wolfram `HITSCentrality[g]`.
 *
 * Iterates `a = A^T h`, `h = A a` until convergence (normalized by L1 norm by default to
 * match Wolfram `HITSCentrality`, or L2 norm via `{ norm: 'l2' }`).
 *
 * @param input - Graph object or square adjacency matrix.
 * @param options - Optional `{ norm?, maxIter?, tol?, weighted? }`.
 * @returns `{ authorities, hubs }` score vectors of length `n`.
 */
export function hitsCentrality(
  input: GraphP2Input,
  options: HitsCentralityOptions = {}
): HitsCentralityResult {
  const g = p2NormalizeGraph('hitsCentrality', input);
  const n = g.n;
  if (n === 0) return { authorities: [], hubs: [] };
  const normMode = options.norm ?? 'l1';
  if (normMode !== 'l1' && normMode !== 'l2') {
    throw new RangeError(`hitsCentrality: norm must be 'l1' or 'l2' (got '${String(normMode)}')`);
  }
  const maxIter = p2AssertIntInRange(
    'hitsCentrality',
    'maxIter',
    options.maxIter ?? 500,
    1,
    100_000
  );
  const tol = p2AssertFinite('hitsCentrality', 'tol', options.tol ?? 1e-12);
  if (tol <= 0) throw new RangeError('hitsCentrality: tol must be positive');

  const weighted = options.weighted ?? true;
  const A: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  let hasEdge = false;
  for (let i = 0; i < g.edges.length; i++) {
    const e = g.edges[i];
    const w = weighted ? e.weight : 1;
    if (w !== 0) {
      hasEdge = true;
      A[e.from][e.to] += w;
      if (!g.directed && e.from !== e.to) A[e.to][e.from] += w;
    }
  }
  if (!hasEdge) {
    const z = new Array<number>(n).fill(0);
    return { authorities: z.slice(), hubs: z.slice() };
  }

  let hubs = new Array<number>(n).fill(1 / n);
  let auth = new Array<number>(n).fill(1 / n);

  const normalizeL2 = (vec: number[]): number => {
    let s = 0;
    for (let i = 0; i < n; i++) s += vec[i] * vec[i];
    const d = Math.sqrt(s);
    if (d > 0) {
      for (let i = 0; i < n; i++) vec[i] /= d;
    }
    return d;
  };

  for (let iter = 0; iter < maxIter; iter++) {
    const nextAuth = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) {
      const hi = hubs[i];
      if (hi === 0) continue;
      const row = A[i];
      for (let j = 0; j < n; j++) {
        nextAuth[j] += row[j] * hi;
      }
    }
    normalizeL2(nextAuth);

    const nextHubs = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) {
      const row = A[i];
      let acc = 0;
      for (let j = 0; j < n; j++) {
        acc += row[j] * nextAuth[j];
      }
      nextHubs[i] = acc;
    }
    normalizeL2(nextHubs);

    let diff = 0;
    for (let i = 0; i < n; i++) {
      diff += Math.abs(nextHubs[i] - hubs[i]) + Math.abs(nextAuth[i] - auth[i]);
    }
    auth = nextAuth;
    hubs = nextHubs;
    if (diff < tol) break;
  }

  if (normMode === 'l1') {
    const normL1 = (vec: number[]): void => {
      let s = 0;
      for (let i = 0; i < n; i++) s += Math.abs(vec[i]);
      if (s > 0) {
        for (let i = 0; i < n; i++) vec[i] /= s;
      }
    };
    normL1(auth);
    normL1(hubs);
  }
  return { authorities: auth, hubs };
}

/**
 * Compute LinkRank centrality for every edge of `input` (Kim, Son & Jeong 2010),
 * matching Wolfram `LinkRankCentrality[g, alpha?]`.
 *
 * Computes the PageRank stationary vector `pi` of the Google matrix
 * `G[u][v] = alpha * P[u][v] + (1 - alpha) / n` (handling dangling nodes uniformly).
 * For each directed edge `(u, v)`, `LinkRank(u -> v) = pi[u] * G[u][v]`; for each
 * undirected edge `(u, v)`, `LinkRank(u <-> v) = pi[u] * G[u][v] + pi[v] * G[v][u]`
 * (or `pi[u] * G[u][u]` for self-loops).
 *
 * @param input - Graph object or square adjacency matrix.
 * @param alpha - Damping factor in `[0, 1]` (default `0.85`).
 * @param options - Optional `{ maxIter?, tol? }`.
 * @returns Array of LinkRank scores aligned with `edgeList(input)` (length `|E|`).
 */
export function linkRankCentrality(
  input: GraphP2Input,
  alpha = 0.85,
  options: LinkRankCentralityOptions = {}
): number[] {
  const g = p2NormalizeGraph('linkRankCentrality', input);
  const damping = p2AssertFinite('linkRankCentrality', 'alpha', alpha);
  if (damping < 0 || damping > 1) {
    throw new RangeError(`linkRankCentrality: alpha must be in [0, 1] (got ${damping})`);
  }
  const n = g.n;
  if (n === 0 || g.edges.length === 0) return [];
  const maxIter = p2AssertIntInRange(
    'linkRankCentrality',
    'maxIter',
    options.maxIter ?? 500,
    1,
    100_000
  );
  const tol = p2AssertFinite('linkRankCentrality', 'tol', options.tol ?? 1e-13);

  const W: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const outSum = new Float64Array(n);
  for (let i = 0; i < g.edges.length; i++) {
    const e = g.edges[i];
    const w = e.weight > 0 ? e.weight : 1;
    W[e.from][e.to] += w;
    outSum[e.from] += w;
    if (!g.directed && e.from !== e.to) {
      W[e.to][e.from] += w;
      outSum[e.to] += w;
    }
  }

  // Stationary PageRank distribution pi via power iteration.
  let pi = new Float64Array(n).fill(1 / n);
  let nextPi = new Float64Array(n);
  const teleport = (1 - damping) / n;

  for (let iter = 0; iter < maxIter; iter++) {
    let danglingMass = 0;
    for (let u = 0; u < n; u++) {
      if (outSum[u] === 0) danglingMass += pi[u];
    }
    const base = teleport + (damping * danglingMass) / n;
    nextPi.fill(base);
    for (let u = 0; u < n; u++) {
      if (outSum[u] === 0) continue;
      const coeff = (damping * pi[u]) / outSum[u];
      const row = W[u];
      for (let v = 0; v < n; v++) {
        if (row[v] > 0) nextPi[v] += coeff * row[v];
      }
    }
    let diff = 0;
    for (let i = 0; i < n; i++) diff += Math.abs(nextPi[i] - pi[i]);
    const tmp = pi;
    pi = nextPi;
    nextPi = tmp;
    if (diff < tol) break;
  }

  const googleEntry = (u: number, edgeW: number): number => {
    const puv = outSum[u] > 0 ? edgeW / outSum[u] : 1 / n;
    return damping * puv + teleport;
  };

  return g.edges.map((e) => {
    const w = e.weight > 0 ? e.weight : 1;
    if (g.directed || e.from === e.to) {
      return pi[e.from] * googleEntry(e.from, w);
    }
    return pi[e.from] * googleEntry(e.from, w) + pi[e.to] * googleEntry(e.to, w);
  });
}

/**
 * Compute the local clustering coefficient for every vertex (or a single specified vertex),
 * matching Wolfram `LocalClusteringCoefficient[g]` and `LocalClusteringCoefficient[g, v]`.
 *
 * - Undirected: `2 * T(v) / (k_v * (k_v - 1))` (`0` when `k_v < 2`).
 * - Directed (Fagiolo 2007): `((A + A^T)^3)_{vv} / (2 * (k_tot * (k_tot - 1) - 2 * k_bi))`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param vertex - Optional single vertex index or name.
 * @returns Array of local clustering coefficients (length `n`), or single scalar when `vertex` is given.
 */
export function localClusteringCoefficient(input: GraphP2Input): number[];
export function localClusteringCoefficient(input: GraphP2Input, vertex: GraphP2VertexRef): number;
export function localClusteringCoefficient(
  input: GraphP2Input,
  vertex?: GraphP2VertexRef
): number[] | number {
  const g = p2NormalizeGraph('localClusteringCoefficient', input);
  const n = g.n;
  if (vertex !== undefined) {
    const v = p2ResolveVertex('localClusteringCoefficient', g, vertex);
    const all = localClusteringCoefficient(input);
    return all[v];
  }
  if (n === 0) return [];

  if (!g.directed) {
    const adj = p2SimpleAdjLists(g, true);
    const adjSet = adj.map((list) => new Set<number>(list));
    const coeff = new Array<number>(n).fill(0);
    for (let v = 0; v < n; v++) {
      const nbrs = adj[v];
      const kv = nbrs.length;
      if (kv < 2) continue;
      let tri = 0;
      for (let i = 0; i < kv; i++) {
        const u = nbrs[i];
        const uSet = adjSet[u];
        for (let j = i + 1; j < kv; j++) {
          if (uSet.has(nbrs[j])) tri++;
        }
      }
      coeff[v] = (2 * tri) / (kv * (kv - 1));
    }
    return coeff;
  }

  // Directed clustering coefficient (Fagiolo 2007).
  const A = Array.from({ length: n }, () => new Uint8Array(n));
  for (let i = 0; i < g.edges.length; i++) {
    const e = g.edges[i];
    if (e.from !== e.to) A[e.from][e.to] = 1;
  }
  const S = Array.from({ length: n }, (_, i) => {
    const row = new Uint8Array(n);
    for (let j = 0; j < n; j++) row[j] = A[i][j] + A[j][i];
    return row;
  });
  const coeff = new Array<number>(n).fill(0);
  for (let v = 0; v < n; v++) {
    let kTot = 0;
    let kBi = 0;
    const nbrs: number[] = [];
    for (let u = 0; u < n; u++) {
      if (u === v) continue;
      if (A[v][u]) kTot++;
      if (A[u][v]) kTot++;
      if (A[v][u] && A[u][v]) kBi++;
      if (S[v][u] > 0) nbrs.push(u);
    }
    const denom = kTot * (kTot - 1) - 2 * kBi;
    if (denom <= 0) continue;
    let s3vv = 0;
    for (let i = 0; i < nbrs.length; i++) {
      const u = nbrs[i];
      const svu = S[v][u];
      for (let j = 0; j < nbrs.length; j++) {
        const w = nbrs[j];
        if (u !== w && S[u][w] > 0) {
          s3vv += svu * S[u][w] * S[w][v];
        }
      }
    }
    coeff[v] = s3vv / (2 * denom);
  }
  return coeff;
}

/**
 * Compute the mean (average) local clustering coefficient across all vertices,
 * matching Wolfram `MeanClusteringCoefficient[g]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns Mean local clustering coefficient (`0` for `n = 0`).
 */
export function meanClusteringCoefficient(input: GraphP2Input): number {
  const local = localClusteringCoefficient(input);
  if (local.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < local.length; i++) sum += local[i];
  return sum / local.length;
}

/**
 * Compute the average neighbor degree for every vertex (or a specified vertex),
 * matching Wolfram `MeanNeighborDegree[g]` and `MeanNeighborDegree[g, v]`.
 *
 * Isolated vertices (`deg(v) === 0`) have mean neighbor degree `0`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param vertex - Optional single vertex index or name.
 * @returns Array of mean neighbor degrees (length `n`), or scalar when `vertex` is given.
 */
export function meanNeighborDegree(input: GraphP2Input): number[];
export function meanNeighborDegree(input: GraphP2Input, vertex: GraphP2VertexRef): number;
export function meanNeighborDegree(
  input: GraphP2Input,
  vertex?: GraphP2VertexRef
): number[] | number {
  const g = p2NormalizeGraph('meanNeighborDegree', input);
  const n = g.n;
  if (vertex !== undefined) {
    const v = p2ResolveVertex('meanNeighborDegree', g, vertex);
    const all = meanNeighborDegree(input);
    return all[v];
  }
  if (n === 0) return [];
  const adj = p2SimpleAdjLists(g, !g.directed);
  const deg = adj.map((list) => list.length);
  const out = new Array<number>(n).fill(0);
  for (let v = 0; v < n; v++) {
    const nbrs = adj[v];
    if (nbrs.length === 0) continue;
    let sum = 0;
    for (let i = 0; i < nbrs.length; i++) sum += deg[nbrs[i]];
    out[v] = sum / nbrs.length;
  }
  return out;
}

/**
 * Compute the average nearest-neighbor degree `k_nn(k)` grouped by vertex degree `k`,
 * matching Wolfram `MeanDegreeConnectivity[g]`.
 *
 * Returns a `Map<number, number>` ordered by ascending degree `k`, mapping each observed
 * degree `k` in `input` to the average of `meanNeighborDegree(g)[v]` over all vertices `v`
 * having degree `k`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns `Map<degree, avgNeighborDegree>` sorted by ascending degree.
 */
export function meanDegreeConnectivity(input: GraphP2Input): Map<number, number> {
  const g = p2NormalizeGraph('meanDegreeConnectivity', input);
  const n = g.n;
  if (n === 0) return new Map<number, number>();
  const adj = p2SimpleAdjLists(g, !g.directed);
  const deg = adj.map((list) => list.length);
  const mnd = meanNeighborDegree(input);

  const buckets = new Map<number, { sum: number; count: number }>();
  for (let v = 0; v < n; v++) {
    const k = deg[v];
    const entry = buckets.get(k);
    if (entry !== undefined) {
      entry.sum += mnd[v];
      entry.count++;
    } else {
      buckets.set(k, { sum: mnd[v], count: 1 });
    }
  }
  const sortedKeys = [...buckets.keys()].sort((a, b) => a - b);
  const result = new Map<number, number>();
  for (let i = 0; i < sortedKeys.length; i++) {
    const k = sortedKeys[i];
    const entry = buckets.get(k) as { sum: number; count: number };
    result.set(k, entry.sum / entry.count);
  }
  return result;
}

/**
 * Compute the `k`-core components of `input`: maximal connected subgraphs in which
 * every vertex has induced degree at least `k`, matching Wolfram `KCoreComponents[g, k]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param k - Non-negative integer minimum induced degree.
 * @returns Array of sorted vertex lists (one per connected `k`-core component).
 * @throws TypeError if `k` is not a number.
 * @throws RangeError if `k < 0` or not an integer.
 */
export function kCoreComponents(input: GraphP2Input, k: number): number[][] {
  const g = p2NormalizeGraph('kCoreComponents', input);
  const kk = p2AssertIntInRange('kCoreComponents', 'k', k, 0);
  const n = g.n;
  if (n === 0) return [];
  const adj = p2SimpleAdjLists(g, true);
  if (kk === 0) return p2WeakComponents(n, adj);

  const deg = new Int32Array(n);
  const removed = new Uint8Array(n);
  const queue: number[] = [];
  for (let v = 0; v < n; v++) {
    deg[v] = adj[v].length;
    if (deg[v] < kk) {
      removed[v] = 1;
      queue.push(v);
    }
  }
  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    for (const v of adj[u]) {
      if (removed[v]) continue;
      deg[v]--;
      if (deg[v] < kk) {
        removed[v] = 1;
        queue.push(v);
      }
    }
  }

  // Extract connected components among surviving vertices.
  const seen = new Uint8Array(n);
  const comps: number[][] = [];
  for (let s = 0; s < n; s++) {
    if (removed[s] || seen[s]) continue;
    seen[s] = 1;
    const comp: number[] = [];
    const bfsQ: number[] = [s];
    let qh = 0;
    while (qh < bfsQ.length) {
      const u = bfsQ[qh++];
      comp.push(u);
      for (const v of adj[u]) {
        if (!removed[v] && !seen[v]) {
          seen[v] = 1;
          bfsQ.push(v);
        }
      }
    }
    comp.sort((a, b) => a - b);
    comps.push(comp);
  }
  return comps.sort((a, b) => b.length - a.length || a[0] - b[0]);
}

/** Build unit-capacity undirected edge list (preserving parallel edge multiplicities, skipping self-loops). */
function p2UnitUndirectedEdges(
  g: NormalizedGraphP2,
  subset?: readonly number[]
): {
  readonly edges: { readonly u: number; readonly v: number; readonly cap: number }[];
  readonly n: number;
} {
  if (subset === undefined) {
    const mult = new Map<string, { u: number; v: number; cap: number }>();
    for (let i = 0; i < g.edges.length; i++) {
      const e = g.edges[i];
      if (e.from === e.to) continue;
      const a = e.from < e.to ? e.from : e.to;
      const b = e.from < e.to ? e.to : e.from;
      const key = `${a}:${b}`;
      const existing = mult.get(key);
      if (existing !== undefined) existing.cap++;
      else mult.set(key, { u: a, v: b, cap: 1 });
    }
    return { edges: [...mult.values()], n: g.n };
  }
  const map = new Map<number, number>();
  for (let i = 0; i < subset.length; i++) map.set(subset[i], i);
  const mult = new Map<string, { u: number; v: number; cap: number }>();
  for (let i = 0; i < g.edges.length; i++) {
    const e = g.edges[i];
    if (e.from === e.to) continue;
    const lu = map.get(e.from);
    const lv = map.get(e.to);
    if (lu === undefined || lv === undefined) continue;
    const a = lu < lv ? lu : lv;
    const b = lu < lv ? lv : lu;
    const key = `${a}:${b}`;
    const existing = mult.get(key);
    if (existing !== undefined) existing.cap++;
    else mult.set(key, { u: a, v: b, cap: 1 });
  }
  return { edges: [...mult.values()], n: subset.length };
}

/**
 * Compute the `k`-lambda-components of `input` (Borgatti, Everett & Shirey 1990):
 * maximal vertex sets such that every pair `(u, v)` in the set has edge connectivity
 * `lambda(u, v) >= k` in the full graph `input`, matching Wolfram `LambdaComponents[g, k]`.
 *
 * Computed exactly via the Gomory-Hu cut tree by deleting tree edges of weight `< k`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param k - Non-negative integer edge-connectivity threshold.
 * @returns Partition of `0..n-1` into sorted vertex lists.
 */
export function lambdaComponents(input: GraphP2Input, k: number): number[][] {
  const g = p2NormalizeGraph('lambdaComponents', input);
  const kk = p2AssertIntInRange('lambdaComponents', 'k', k, 0);
  const n = g.n;
  if (n === 0) return [];
  if (kk === 0) return [Array.from({ length: n }, (_, i) => i)];

  const { edges } = p2UnitUndirectedEdges(g);
  const tree = p2GomoryHuTree(n, edges);
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < tree.length; i++) {
    if (tree[i].weight >= kk - 1e-9) {
      adj[tree[i].u].push(tree[i].v);
      adj[tree[i].v].push(tree[i].u);
    }
  }
  return p2WeakComponents(n, adj).sort((a, b) => b.length - a.length || a[0] - b[0]);
}

/**
 * Compute the `k`-edge-connected components of `input`: maximal vertex subsets whose
 * *induced subgraph* is `k`-edge-connected (iteratively splitting any subset whose
 * internal edge cut is `< k` via Gomory-Hu cut trees), matching Wolfram
 * `KEdgeConnectedComponents[g, k]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param k - Non-negative integer edge-connectivity threshold.
 * @returns Partition of `0..n-1` into sorted `k`-edge-connected vertex subsets.
 */
export function kEdgeConnectedComponents(input: GraphP2Input, k: number): number[][] {
  const g = p2NormalizeGraph('kEdgeConnectedComponents', input);
  const kk = p2AssertIntInRange('kEdgeConnectedComponents', 'k', k, 0);
  const n = g.n;
  if (n === 0) return [];
  if (kk === 0) return [Array.from({ length: n }, (_, i) => i)];

  const results: number[][] = [];
  const queue: number[][] = [Array.from({ length: n }, (_, i) => i)];

  while (queue.length > 0) {
    const subset = queue.shift() as number[];
    if (subset.length <= 1) {
      results.push(subset);
      continue;
    }
    const { edges, n: m } = p2UnitUndirectedEdges(g, subset);
    const tree = p2GomoryHuTree(m, edges);
    const adj: number[][] = Array.from({ length: m }, () => []);
    let splitOccurred = false;
    for (let i = 0; i < tree.length; i++) {
      if (tree[i].weight >= kk - 1e-9) {
        adj[tree[i].u].push(tree[i].v);
        adj[tree[i].v].push(tree[i].u);
      } else {
        splitOccurred = true;
      }
    }
    if (!splitOccurred) {
      results.push(subset);
    } else {
      const subComps = p2WeakComponents(m, adj);
      for (const sc of subComps) {
        queue.push(sc.map((localIdx) => subset[localIdx]).sort((a, b) => a - b));
      }
    }
  }

  return results.sort((a, b) => b.length - a.length || a[0] - b[0]);
}

/**
 * Test whether `input` is `k`-edge-connected (remains connected after deleting any
 * `< k` edges), matching Wolfram `KEdgeConnectedGraphQ[g, k]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param k - Non-negative integer connectivity level.
 * @returns `true` if the edge connectivity of `input` is at least `k`.
 */
export function kEdgeConnectedGraphQ(input: GraphP2Input, k: number): boolean {
  const g = p2NormalizeGraph('kEdgeConnectedGraphQ', input);
  const kk = p2AssertIntInRange('kEdgeConnectedGraphQ', 'k', k, 0);
  const n = g.n;
  if (kk === 0) return true;
  if (n <= 1) return false;

  if (!g.directed) {
    const { edges } = p2UnitUndirectedEdges(g);
    const tree = p2GomoryHuTree(n, edges);
    for (let i = 0; i < tree.length; i++) {
      if (tree[i].weight < kk - 1e-9) return false;
    }
    return true;
  }

  // Directed: global edge connectivity = min_{v != 0} min(lambda(0, v), lambda(v, 0)).
  const flowBetween = (s: number, t: number): number => {
    const net = new P2DinicNetwork(n);
    for (let i = 0; i < g.edges.length; i++) {
      const e = g.edges[i];
      if (e.from !== e.to) net.addEdge(e.from, e.to, 1);
    }
    return net.maxFlow(s, t, kk);
  };
  for (let v = 1; v < n; v++) {
    if (flowBetween(0, v) < kk || flowBetween(v, 0) < kk) return false;
  }
  return true;
}

/**
 * Find a minimum separating vertex cut between non-adjacent vertices `s` and `t` on
 * an undirected simple adjacency list via node-splitting Dinic max-flow.
 */
function p2MinVertexCutBetween(
  adj: readonly (readonly number[])[],
  s: number,
  t: number
): number[] {
  const n = adj.length;
  // Split vertex v into in = 2*v, out = 2*v + 1; internal cap 1 (except s, t = INF).
  const net = new P2DinicNetwork(2 * n);
  const INF = n + 5;
  for (let v = 0; v < n; v++) {
    net.addEdge(2 * v, 2 * v + 1, v === s || v === t ? INF : 1);
    for (const u of adj[v]) {
      net.addEdge(2 * v + 1, 2 * u, INF);
    }
  }
  net.maxFlow(2 * s + 1, 2 * t);
  const reach = net.reachableFrom(2 * s + 1);
  const cut: number[] = [];
  for (let v = 0; v < n; v++) {
    if (v === s || v === t) continue;
    if (reach[2 * v] && !reach[2 * v + 1]) {
      cut.push(v);
    }
  }
  return cut;
}

/** Find a global minimum vertex cut on a connected undirected graph (or `null` if complete `K_n`). */
function p2GlobalMinVertexCut(adj: readonly (readonly number[])[]): number[] | null {
  const n = adj.length;
  if (n <= 1) return null;
  // Check if disconnected first.
  const comps = p2WeakComponents(n, adj);
  if (comps.length > 1) return [];

  // Build fast adjacency lookup.
  const isAdj = adj.map((list) => new Set<number>(list));
  // Pick minimum-degree vertex v0 (Esfahanian-Hakimi: every min cut either separates v0 from some non-neighbor, or separates two non-adjacent neighbors of v0!).
  let v0 = 0;
  for (let v = 1; v < n; v++) {
    if (adj[v].length < adj[v0].length) v0 = v;
  }
  if (adj[v0].length === n - 1) return null; // Complete graph K_n has no vertex cut!

  let bestCut: number[] | null = null;
  const tryPair = (s: number, t: number): void => {
    if (s === t || isAdj[s].has(t)) return;
    const cut = p2MinVertexCutBetween(adj, s, t);
    if (bestCut === null || cut.length < bestCut.length) {
      bestCut = cut;
    }
  };

  for (let u = 0; u < n; u++) {
    if (u !== v0 && !isAdj[v0].has(u)) tryPair(v0, u);
  }
  const nbrs = adj[v0];
  for (let i = 0; i < nbrs.length; i++) {
    for (let j = i + 1; j < nbrs.length; j++) {
      tryPair(nbrs[i], nbrs[j]);
    }
  }
  return bestCut;
}

/**
 * Test whether `input` is `k`-vertex-connected (`|V| > k` and removing any `< k` vertices
 * leaves a connected graph), matching Wolfram `KVertexConnectedGraphQ[g, k]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param k - Non-negative integer vertex connectivity level.
 * @returns `true` if `input` is `k`-vertex-connected.
 */
export function kVertexConnectedGraphQ(input: GraphP2Input, k: number): boolean {
  const g = p2NormalizeGraph('kVertexConnectedGraphQ', input);
  const kk = p2AssertIntInRange('kVertexConnectedGraphQ', 'k', k, 0);
  const n = g.n;
  if (kk === 0) return true;
  if (n <= kk) return false;
  const adj = p2SimpleAdjLists(g, true);
  const minCut = p2GlobalMinVertexCut(adj);
  if (minCut === null) {
    // Complete graph K_n is (n - 1)-vertex-connected.
    return n - 1 >= kk;
  }
  return minCut.length >= kk;
}

/**
 * Compute the maximal `k`-vertex-connected components (Moody & White / Kanevsky
 * vertex-cut decomposition) of `input`, matching Wolfram `KVertexConnectedComponents[g, k]`.
 *
 * - `k = 0`: `[all vertices]` (for `n > 0`).
 * - `k = 1`: connected components.
 * - `k >= 2`: inclusion-maximal vertex subsets `C` (`|C| > k`) whose induced subgraph
 *   is `k`-vertex-connected. Note that components may overlap on cut vertices of size `< k`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param k - Non-negative integer vertex connectivity level.
 * @returns Array of sorted vertex lists, ordered by descending size then first vertex.
 */
export function kVertexConnectedComponents(input: GraphP2Input, k: number): number[][] {
  const g = p2NormalizeGraph('kVertexConnectedComponents', input);
  const kk = p2AssertIntInRange('kVertexConnectedComponents', 'k', k, 0);
  const n = g.n;
  if (n === 0) return [];
  const fullAdj = p2SimpleAdjLists(g, true);
  if (kk === 0) return [Array.from({ length: n }, (_, i) => i)];
  if (kk === 1)
    return p2WeakComponents(n, fullAdj).sort((a, b) => b.length - a.length || a[0] - b[0]);

  const inducedAdj = (verts: readonly number[]): number[][] => {
    const map = new Map<number, number>();
    for (let i = 0; i < verts.length; i++) map.set(verts[i], i);
    return verts.map((u) => {
      const list: number[] = [];
      for (const v of fullAdj[u]) {
        const lv = map.get(v);
        if (lv !== undefined) list.push(lv);
      }
      return list;
    });
  };

  const candidates: number[][] = [];
  const visitedKeys = new Set<string>();
  const stack: number[][] = [Array.from({ length: n }, (_, i) => i)];

  while (stack.length > 0) {
    const verts = stack.pop() as number[];
    if (verts.length <= kk) continue;
    const key = verts.join(',');
    if (visitedKeys.has(key)) continue;
    visitedKeys.add(key);

    const adj = inducedAdj(verts);
    const minCut = p2GlobalMinVertexCut(adj);
    if (minCut === null || minCut.length >= kk) {
      candidates.push(verts);
      continue;
    }

    // Remove cut vertices, find remaining connected components, and re-attach cut vertices to each.
    const cutSet = new Set<number>(minCut);
    const remVerts: number[] = [];
    for (let i = 0; i < verts.length; i++) {
      if (!cutSet.has(i)) remVerts.push(i);
    }
    const remMap = new Map<number, number>();
    for (let i = 0; i < remVerts.length; i++) remMap.set(remVerts[i], i);
    const remAdj = remVerts.map((u) => {
      const list: number[] = [];
      for (const v of adj[u]) {
        const rv = remMap.get(v);
        if (rv !== undefined) list.push(rv);
      }
      return list;
    });
    const parts = p2WeakComponents(remVerts.length, remAdj);
    for (const part of parts) {
      const nextLocal = [...part.map((ri) => remVerts[ri]), ...minCut];
      const nextGlobal = nextLocal.map((li) => verts[li]).sort((a, b) => a - b);
      if (nextGlobal.length > kk && nextGlobal.length < verts.length) {
        stack.push(nextGlobal);
      }
    }
  }

  // Keep only inclusion-maximal components.
  const sets = candidates.map((c) => new Set<number>(c));
  const maximal: number[][] = [];
  for (let i = 0; i < candidates.length; i++) {
    let isProperSub = false;
    for (let j = 0; j < candidates.length; j++) {
      if (i === j || candidates[j].length <= candidates[i].length) continue;
      let allIn = true;
      for (const v of candidates[i]) {
        if (!sets[j].has(v)) {
          allIn = false;
          break;
        }
      }
      if (allIn) {
        isProperSub = true;
        break;
      }
    }
    if (!isProperSub) maximal.push(candidates[i]);
  }
  return maximal.sort((a, b) => b.length - a.length || a[0] - b[0]);
}

/**
 * Compute the Luccio-Sami `LS`-sets (minimal cut-cohesive components) of `input`
 * (Luccio & Sami 1969), matching Wolfram `LuccioSamiComponents[g]`.
 *
 * A non-empty vertex subset `S` (`2 <= |S| <= n`) is a non-trivial LS-set if for every
 * non-empty proper subset `T ⊂ S`, the boundary edge cut satisfies
 * `cut(T, V \ T) > cut(S, V \ S)` (and `S` is connected). By Lawler / Gomory-Hu theory,
 * every non-trivial LS-set is a side of a Gomory-Hu tree cut (or a connected component
 * of `G`), verified against the exact minimum cut of all proper non-empty subsets `T ⊂ S`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns Array of sorted LS-set vertex lists (including connected components of size >= 2 and proper LS-sets; if none exist, returns singleton components).
 */
export function luccioSamiComponents(input: GraphP2Input): number[][] {
  const g = p2NormalizeGraph('luccioSamiComponents', input);
  const n = g.n;
  if (n === 0) return [];
  if (n === 1) return [[0]];

  const { edges } = p2UnitUndirectedEdges(g);
  const tree = p2GomoryHuTree(n, edges);
  const adj = p2SimpleAdjLists(g, true);

  // Helper: boundary cut size of subset S in G.
  const boundaryCut = (sSet: ReadonlySet<number>): number => {
    let cut = 0;
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const inU = sSet.has(e.u);
      const inV = sSet.has(e.v);
      if (inU !== inV) cut += e.cap;
    }
    return cut;
  };

  // Exact check whether min_{∅ ⊂ T ⊂ S} cut(T, V \ T) > cut(S, V \ S):
  // Contract V \ S into a single super-sink t; then for every v in S, find min cut separating
  // {v} from {t} U (S \ {v})... wait: more directly, for every pair u, v in S (or via s-t max-flow
  // separating u from t with V\S contracted into t), any proper non-empty T ⊂ S has at least one
  // vertex u in T and one vertex w in S \ T. Contracting V \ S into super-vertex X,
  // min_{u in T, w in S\T} cut_G(T, V\T) = min_{u != w in S} minCut(u, {w, X})!
  const isLsSet = (subset: readonly number[]): boolean => {
    if (subset.length <= 1) return true;
    const sSet = new Set<number>(subset);
    const cutS = boundaryCut(sSet);

    // Build contracted graph with vertices 0..m-1 (for subset) and m (for V \ S).
    const m = subset.length;
    const hasOutside = m < n;
    const map = new Map<number, number>();
    for (let i = 0; i < m; i++) map.set(subset[i], i);
    const outsideId = m;
    const numNodes = hasOutside ? m + 1 : m;

    // Test every ordered pair (u, w) in S: minimum cut separating u from {w} (and outsideId if present).
    // Note: since every proper non-empty T ⊂ S contains some u and misses some w, testing all
    // pairs (u, w) with sink = {w, outsideId} (by linking w and outsideId with INF capacity)
    // computes the EXACT minimum of cut_G(T, V\T) over all ∅ ⊂ T ⊂ S!
    const INF = edges.reduce((acc, e) => acc + e.cap, 0) + 10;
    for (let iu = 0; iu < m; iu++) {
      for (let iw = 0; iw < m; iw++) {
        if (iu === iw) continue;
        const net = new P2DinicNetwork(numNodes);
        for (let i = 0; i < edges.length; i++) {
          const e = edges[i];
          const a = map.get(e.u) ?? outsideId;
          const b = map.get(e.v) ?? outsideId;
          if (a !== b) net.addUndirectedEdge(a, b, e.cap);
        }
        if (hasOutside) {
          net.addUndirectedEdge(iw, outsideId, INF);
        }
        const minCutVal = net.maxFlow(iu, iw, cutS + 1);
        if (minCutVal <= cutS + 1e-9) return false;
      }
    }
    return true;
  };

  // Collect all candidate sides of the Gomory-Hu tree cuts + connected components of G.
  const treeAdj: number[][] = Array.from({ length: n }, () => []);
  for (const te of tree) {
    treeAdj[te.u].push(te.v);
    treeAdj[te.v].push(te.u);
  }

  const candidateMap = new Map<string, number[]>();
  const addCandidate = (verts: number[]): void => {
    verts.sort((a, b) => a - b);
    const key = verts.join(',');
    if (!candidateMap.has(key)) candidateMap.set(key, verts);
  };

  // Connected components of G
  for (const comp of p2WeakComponents(n, adj)) {
    if (comp.length >= 2) addCandidate(comp);
  }
  // Both sides of each Gomory-Hu tree edge
  for (let idx = 0; idx < tree.length; idx++) {
    const cutEdge = tree[idx];
    const sideA: number[] = [];
    const seen = new Uint8Array(n);
    const q: number[] = [cutEdge.u];
    seen[cutEdge.u] = 1;
    let qh = 0;
    while (qh < q.length) {
      const u = q[qh++];
      sideA.push(u);
      for (const v of treeAdj[u]) {
        if ((u === cutEdge.u && v === cutEdge.v) || (u === cutEdge.v && v === cutEdge.u)) continue;
        if (!seen[v]) {
          seen[v] = 1;
          q.push(v);
        }
      }
    }
    const sideB: number[] = [];
    for (let v = 0; v < n; v++) if (!seen[v]) sideB.push(v);
    if (sideA.length >= 2) addCandidate(sideA);
    if (sideB.length >= 2) addCandidate(sideB);
  }

  const lsSets: number[][] = [];
  for (const cand of candidateMap.values()) {
    if (isLsSet(cand)) lsSets.push(cand);
  }
  if (lsSets.length === 0) {
    return Array.from({ length: n }, (_, i) => [i]);
  }
  return lsSets.sort((a, b) => b.length - a.length || a[0] - b[0]);
}
