/**
 * Whole-graph measures, clustering, neighbour degrees and link centralities (#1660), and vertex
 * eccentricity, radiality and status centrality (#1661).
 *
 * @packageDocumentation
 */

import { NumericError } from '@danielsimonjr/mathts-core';
import { eigh } from '@danielsimonjr/mathts-matrix';
import { pageRank, type PageRankOptions } from '../../typed/networks/centrality.js';
import type { Graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import {
  assertGraphFiniteNumber,
  resolveNodeIndex,
  type GraphInput,
  type GraphNodeRef,
} from '../parity-1659/types.js';
import {
  graphDistances,
  predecessorSets,
  simpleNeighborSets,
  successorSets,
  type GraphDistanceOptions,
} from './graph-internals.js';

// ---------------------------------------------------------------------------
// Distance measures
// ---------------------------------------------------------------------------

/**
 * Eccentricity: the distance from a vertex to the vertex farthest from it (Wolfram
 * `VertexEccentricity`). In a directed graph distances leave the vertex.
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertex - Optional vertex
 * @param options - Direction and weights
 * @returns One value per vertex, or the value of `vertex`; `Infinity` when a vertex is unreachable
 *
 * @example
 * vertexEccentricity(pathGraph(3)); // [2, 1, 2]
 */
export function vertexEccentricity(input: GraphInput, options?: GraphDistanceOptions): number[];
export function vertexEccentricity(
  input: GraphInput,
  vertex: GraphNodeRef,
  options?: GraphDistanceOptions
): number;
export function vertexEccentricity(
  input: GraphInput,
  vertex?: GraphNodeRef | GraphDistanceOptions,
  options?: GraphDistanceOptions
): number[] | number {
  const fn = 'vertexEccentricity';
  if (typeof vertex === 'object' || vertex === undefined) {
    return eccentricities(fn, input, vertex ?? options);
  }
  const g = asGraphObject(fn, input);
  return eccentricities(fn, g, options)[resolveNodeIndex(fn, g, vertex)];
}

function eccentricities(
  fn: string,
  input: GraphInput,
  options: GraphDistanceOptions | undefined
): number[] {
  return graphDistances(fn, input, options).map((row) => row.reduce((a, b) => Math.max(a, b), 0));
}

/**
 * Radius: the smallest vertex eccentricity (Wolfram `GraphRadius`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Direction and weights
 * @returns The radius; `Infinity` for a disconnected graph and 0 for a graph without vertices
 */
export function graphRadius(input: GraphInput, options: GraphDistanceOptions = {}): number {
  const ecc = eccentricities('graphRadius', input, options);
  return ecc.length === 0 ? 0 : ecc.reduce((a, b) => Math.min(a, b));
}

/**
 * Center: the vertices with the smallest eccentricity (Wolfram `GraphCenter`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Direction and weights
 * @returns Ascending vertex indices; all vertices for a disconnected undirected graph
 */
export function graphCenter(input: GraphInput, options: GraphDistanceOptions = {}): number[] {
  const ecc = eccentricities('graphCenter', input, options);
  const least = ecc.reduce((a, b) => Math.min(a, b), Infinity);
  return [...ecc.keys()].filter((v) => ecc[v] === least);
}

/**
 * Periphery: the vertices with the largest eccentricity (Wolfram `GraphPeriphery`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Direction and weights
 * @returns Ascending vertex indices; all vertices for a disconnected undirected graph
 */
export function graphPeriphery(input: GraphInput, options: GraphDistanceOptions = {}): number[] {
  const ecc = eccentricities('graphPeriphery', input, options);
  const most = ecc.reduce((a, b) => Math.max(a, b), -Infinity);
  return [...ecc.keys()].filter((v) => ecc[v] === most);
}

/**
 * Mean distance over all ordered pairs of distinct vertices (Wolfram `MeanGraphDistance`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Direction and weights
 * @returns The mean; `Infinity` when a pair is unreachable, and 0 with fewer than two vertices
 */
export function meanGraphDistance(input: GraphInput, options: GraphDistanceOptions = {}): number {
  const dist = graphDistances('meanGraphDistance', input, options);
  const n = dist.length;
  if (n < 2) return 0;
  let total = 0;
  dist.forEach((row, u) => row.forEach((d, v) => (total += u === v ? 0 : d)));
  return total / (n * (n - 1));
}

/**
 * Link efficiency: `1 - meanGraphDistance / edges` for the underlying simple graph and unweighted
 * distances (Wolfram `GraphLinkEfficiency`). A tight graph with few edges has a high value.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns The efficiency; `-Infinity` for a disconnected graph
 * @throws RangeError if the graph has fewer than two vertices, where the ratio is undefined
 */
export function graphLinkEfficiency(input: GraphInput): number {
  const g = asGraphObject('graphLinkEfficiency', input).simplify();
  if (g.nodes.length < 2) {
    throw new RangeError('graphLinkEfficiency: the graph needs at least two vertices');
  }
  if (g.edges.length === 0) return -Infinity;
  return 1 - meanGraphDistance(g, { weighted: false }) / g.edges.length;
}

// ---------------------------------------------------------------------------
// Density, reciprocity, hubs
// ---------------------------------------------------------------------------

/**
 * Density: the number of edges of the underlying simple graph over the number of vertex pairs
 * (Wolfram `GraphDensity`).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `2m / (n (n - 1))`, or `m / (n (n - 1))` for a directed graph; 0 with fewer than two
 *   vertices
 */
export function graphDensity(input: GraphInput): number {
  const g = asGraphObject('graphDensity', input);
  const n = g.nodes.length;
  if (n < 2) return 0;
  return successorSets(g).reduce((acc, s) => acc + s.size, 0) / (n * (n - 1));
}

/**
 * Reciprocity: the share of the directed edges whose opposite edge also exists (Wolfram
 * `GraphReciprocity`). Loops and parallel edges do not count.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns A number in `[0, 1]`; 1 for an undirected graph and 0 for a directed one without edges
 */
export function graphReciprocity(input: GraphInput): number {
  const g = asGraphObject('graphReciprocity', input);
  if (!g.directed) return 1;
  const succ = successorSets(g);
  let edges = 0;
  let mutual = 0;
  succ.forEach((set, u) => {
    for (const v of set) {
      edges++;
      if (succ[v].has(u)) mutual++;
    }
  });
  return edges === 0 ? 0 : mutual / edges;
}

/** Which neighbours of a vertex count: all, only predecessors, or only successors. */
export type NeighborDirection = 'all' | 'in' | 'out';

function neighborSets(fn: string, g: Graph, direction: NeighborDirection): Set<number>[] {
  switch (direction) {
    case 'all':
      return simpleNeighborSets(g);
    case 'in':
      return predecessorSets(g);
    case 'out':
      return successorSets(g);
    default:
      throw new TypeError(`${fn}: direction must be 'all', 'in' or 'out'`);
  }
}

/**
 * Hubs: the vertices with the largest degree in the underlying simple graph (Wolfram `GraphHub`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param direction - `'in'` or `'out'` uses the in-degree or out-degree of a directed graph
 * @returns Ascending vertex indices
 */
export function graphHub(input: GraphInput, direction: NeighborDirection = 'all'): number[] {
  const g = asGraphObject('graphHub', input);
  const sizes = neighborSets('graphHub', g, direction).map((s) => s.size);
  const most = sizes.reduce((a, b) => Math.max(a, b), -1);
  return [...sizes.keys()].filter((v) => sizes[v] === most);
}

// ---------------------------------------------------------------------------
// Clustering and neighbour degrees
// ---------------------------------------------------------------------------

/**
 * Local clustering coefficient: the share of the pairs of neighbours of a vertex that are adjacent
 * (Wolfram `LocalClusteringCoefficient`). In a directed graph the neighbours of `v` are its
 * successors, and the ordered pairs of successors joined by an edge count.
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertex - Optional vertex
 * @returns One value per vertex, or the value of `vertex`; 0 for a vertex with fewer than two
 *   neighbours
 */
export function localClusteringCoefficient(input: GraphInput): number[];
export function localClusteringCoefficient(input: GraphInput, vertex: GraphNodeRef): number;
export function localClusteringCoefficient(
  input: GraphInput,
  vertex?: GraphNodeRef
): number[] | number {
  const fn = 'localClusteringCoefficient';
  const g = asGraphObject(fn, input);
  const next = successorSets(g);
  const one = (v: number): number => {
    const k = next[v].size;
    if (k < 2) return 0;
    let closed = 0;
    for (const a of next[v]) for (const b of next[v]) if (next[a].has(b)) closed++;
    return closed / (k * (k - 1));
  };
  return vertex === undefined
    ? g.nodes.map((nd) => one(nd.id))
    : one(resolveNodeIndex(fn, g, vertex));
}

/**
 * Mean of the local clustering coefficients (Wolfram `MeanClusteringCoefficient`).
 * `globalClusteringCoefficient` gives the share of closed triples of the whole graph instead.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns The mean; 0 for a graph without vertices
 */
export function meanClusteringCoefficient(input: GraphInput): number {
  const local = localClusteringCoefficient(asGraphObject('meanClusteringCoefficient', input));
  return local.length === 0 ? 0 : local.reduce((a, b) => a + b, 0) / local.length;
}

/** Options for {@link meanNeighborDegree} and {@link meanDegreeConnectivity}. */
export interface NeighborDegreeOptions {
  /**
   * `'in'` or `'out'` uses the in-neighbours with their in-degrees, or the out-neighbours with
   * their out-degrees, of a directed graph. The default `'all'` ignores direction.
   */
  readonly direction?: NeighborDirection;
  /**
   * `true` weights each neighbour by the edge weight. The default `false` uses weight 1. Weights of
   * parallel edges are added.
   */
  readonly weighted?: boolean;
}

function neighborDegreeMeans(
  fn: string,
  g: Graph,
  options: NeighborDegreeOptions
): { means: number[]; sizes: number[] } {
  const direction = options.direction ?? 'all';
  const sets = neighborSets(fn, g, direction);
  const sizes = sets.map((s) => s.size);
  const weightOf = Array.from({ length: g.nodes.length }, () => new Map<number, number>());
  for (const e of g.edges) {
    if (e.from === e.to) continue;
    const add = (u: number, v: number): void => {
      weightOf[u].set(v, (weightOf[u].get(v) ?? 0) + e.weight);
    };
    if (direction !== 'in' || !g.directed) add(e.from, e.to);
    if (direction !== 'out' || !g.directed) add(e.to, e.from);
  }
  const means = sets.map((set, v) => {
    let sum = 0;
    let total = 0;
    for (const u of set) {
      const w = options.weighted === true ? weightOf[v].get(u)! : 1;
      sum += w * sizes[u];
      total += w;
    }
    return total === 0 ? 0 : sum / total;
  });
  return { means, sizes };
}

/**
 * Mean degree of the neighbours of each vertex (Wolfram `MeanNeighborDegree`). Loops and parallel
 * edges do not count.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Direction and weights
 * @returns One value per vertex; 0 for a vertex without neighbours
 */
export function meanNeighborDegree(
  input: GraphInput,
  options: NeighborDegreeOptions = {}
): number[] {
  const g = asGraphObject('meanNeighborDegree', input);
  return neighborDegreeMeans('meanNeighborDegree', g, options).means;
}

/**
 * Mean neighbour degree of the vertices of each degree (Wolfram `MeanDegreeConnectivity`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Direction and weights
 * @returns `m`, where `m[k]` is the mean of {@link meanNeighborDegree} over the vertices of degree
 *   `k`, for `k` from 0 to the largest degree; 0 where no vertex has degree `k`
 */
export function meanDegreeConnectivity(
  input: GraphInput,
  options: NeighborDegreeOptions = {}
): number[] {
  const g = asGraphObject('meanDegreeConnectivity', input);
  const { means, sizes } = neighborDegreeMeans('meanDegreeConnectivity', g, options);
  const top = sizes.reduce((a, b) => Math.max(a, b), -1);
  const sum = new Array<number>(top + 1).fill(0);
  const count = new Array<number>(top + 1).fill(0);
  sizes.forEach((k, v) => {
    sum[k] += means[v];
    count[k]++;
  });
  return sum.map((s, k) => (count[k] === 0 ? 0 : s / count[k]));
}

// ---------------------------------------------------------------------------
// Centralities
// ---------------------------------------------------------------------------

/** Result of {@link hitsCentrality}. */
export interface HitsCentralityResult {
  /** Authority score of each vertex; sum 1. */
  readonly authority: number[];
  /** Hub score of each vertex; sum 1. */
  readonly hub: number[];
}

/**
 * Hub and authority scores of Kleinberg's HITS algorithm (Wolfram `HITSCentrality`).
 *
 * The authority vector is the leading eigenvector of `A^T A` and the hub vector that of `A A^T` for
 * the weighted adjacency matrix `A`. When the leading eigenvalue is repeated, the vector is the
 * projection of the all-ones vector on the eigenspace, which is the limit of the power iteration.
 * Both are scaled to sum 1.
 *
 * @param input - Graph object or square adjacency matrix with non-negative weights
 * @returns The scores; all zero for a graph without edges
 */
export function hitsCentrality(input: GraphInput): HitsCentralityResult {
  const fn = 'hitsCentrality';
  const a = asGraphObject(fn, input).toAdjacency();
  if (a.some((row) => row.some((w) => w < 0))) {
    throw new RangeError(`${fn}: edge weights must be non-negative`);
  }
  const transposed = a.map((_, j) => a.map((row) => row[j]));
  return { authority: leadingScores(transposed), hub: leadingScores(a) };
}

/** Projection of the ones vector on the leading eigenspace of `M M^T`, scaled to sum 1. */
function leadingScores(m: readonly (readonly number[])[]): number[] {
  const n = m.length;
  const gram = m.map((r) => m.map((s) => r.reduce((acc, x, i) => acc + x * s[i], 0)));
  const top = Math.max(0, ...gram.map((row, i) => row[i]));
  if (top === 0) return new Array<number>(n).fill(0);
  const { values, vectors } = eigh(gram);
  const largest = values[n - 1];
  const out = new Array<number>(n).fill(0);
  for (let k = n - 1; k >= 0 && largest - values[k] <= 1e-10 * largest; k--) {
    let dot = 0;
    for (let i = 0; i < n; i++) dot += vectors[i][k];
    for (let i = 0; i < n; i++) out[i] += dot * vectors[i][k];
  }
  const total = out.reduce((x, y) => x + y, 0);
  // Rounding can leave a tiny value of either sign where the exact score is 0.
  return out.map((x) => (Math.abs(x) <= 1e-15 * total ? 0 : x / total));
}

/**
 * Link-rank centrality of each edge: the rate at which a random surfer follows it (Wolfram
 * `LinkRankCentrality`). It is the PageRank of the start vertex times the share of the edge in the
 * weight that leaves this vertex. For an undirected edge both directions are added.
 *
 * Asynchronous because `pageRank` is.
 *
 * @param input - Graph object or square adjacency matrix with positive weights
 * @param options - Damping factor and convergence control of `pageRank`. The default tolerance is
 *   `1e-13` with 10,000 iterations.
 * @returns One value per edge in stored order
 */
export async function linkRankCentrality(
  input: GraphInput,
  options: PageRankOptions = {}
): Promise<number[]> {
  const fn = 'linkRankCentrality';
  const g = asGraphObject(fn, input);
  if (g.edges.length === 0) return [];
  if (g.edges.some((e) => !(e.weight > 0))) {
    throw new RangeError(`${fn}: edge weights must be positive`);
  }
  const { ranks } = await pageRank(g.toAdjacency(), { tol: 1e-13, maxIter: 10_000, ...options });
  const leaving = new Array<number>(g.nodes.length).fill(0);
  for (const e of g.edges) {
    leaving[e.from] += e.weight;
    if (!g.directed && e.from !== e.to) leaving[e.to] += e.weight;
  }
  return g.edges.map((e) => {
    const forward = (ranks[e.from] * e.weight) / leaving[e.from];
    if (g.directed || e.from === e.to) return forward;
    return forward + (ranks[e.to] * e.weight) / leaving[e.to];
  });
}

/** Options for {@link radialityCentrality}. */
export interface RadialityCentralityOptions {
  /** `'out'` (default) uses distances from the vertex, `'in'` distances to it. */
  readonly direction?: 'in' | 'out';
}

/**
 * Radiality centrality (Wolfram `RadialityCentrality`, Valente and Foreman 1998):
 * `sum over u != v of (D + 1 - d(v, u)) / ((n - 1) D)` with the unweighted distance `d` and the
 * largest finite distance `D`. An unreachable vertex adds 0. The value is in `[0, 1]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Direction for a directed graph
 * @returns One value per vertex; 0 for a vertex that reaches no other
 */
export function radialityCentrality(
  input: GraphInput,
  options: RadialityCentralityOptions = {}
): number[] {
  const fn = 'radialityCentrality';
  const direction = options.direction ?? 'out';
  if (direction !== 'in' && direction !== 'out') {
    throw new TypeError(`${fn}: direction must be 'in' or 'out'`);
  }
  const dist = graphDistances(fn, input, { weighted: false });
  const n = dist.length;
  let diameter = 0;
  for (const row of dist) for (const d of row) if (d !== Infinity) diameter = Math.max(diameter, d);
  return dist.map((_, v) => {
    if (diameter === 0) return 0;
    let sum = 0;
    for (let u = 0; u < n; u++) {
      const d = direction === 'out' ? dist[v][u] : dist[u][v];
      if (u !== v && d !== Infinity) sum += diameter + 1 - d;
    }
    return sum / ((n - 1) * diameter);
  });
}

/** Options for {@link statusCentrality}. */
export interface StatusCentralityOptions {
  /**
   * Attenuation factor. It must be smaller than the reciprocal of the spectral radius of the
   * adjacency matrix. The default `1 / (1 + d)`, with `d` the smaller of the largest in-degree and
   * the largest out-degree, always is.
   */
  readonly alpha?: number;
  /** `'in'` (default) counts walks that end at the vertex, `'out'` walks that start there. */
  readonly direction?: 'in' | 'out';
}

/**
 * Status centrality of Katz (Wolfram `StatusCentrality`): the solution of
 * `c = alpha A^T (c + 1)`, that is, `c = sum over k >= 1 of alpha^k (A^T)^k 1`. It counts the walks
 * of length `k >= 1` that end at a vertex with weight `alpha^k`.
 *
 * It differs from `katzCentrality`, which also counts the empty walk: status is
 * `katzCentrality - 1` for the same `alpha`. The adjacency matrix holds edge multiplicities;
 * weights are ignored.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Attenuation and direction
 * @returns One value per vertex; 0 for a vertex without incoming edges
 * @throws RangeError if `alpha` is not positive
 * @throws NumericError if `alpha` is too large, so that the walk sum diverges
 */
export function statusCentrality(
  input: GraphInput,
  options: StatusCentralityOptions = {}
): number[] {
  const fn = 'statusCentrality';
  const g = asGraphObject(fn, input);
  const direction = options.direction ?? 'in';
  if (direction !== 'in' && direction !== 'out') {
    throw new TypeError(`${fn}: direction must be 'in' or 'out'`);
  }
  const n = g.nodes.length;
  if (n === 0) return [];
  const a = g.toAdjacency({ weighted: false });
  const rows = direction === 'in' ? a.map((_, j) => a.map((row) => row[j])) : a;
  const rowSums = a.map((row) => row.reduce((x, y) => x + y, 0));
  const columnSums = a.map((_, j) => a.reduce((acc, row) => acc + row[j], 0));
  // Every row or column sum bounds the spectral radius.
  const bound = Math.min(Math.max(...rowSums), Math.max(...columnSums));
  const alpha = options.alpha ?? 1 / (1 + bound);
  assertGraphFiniteNumber(fn, 'alpha', alpha);
  if (alpha <= 0) throw new RangeError(`${fn}: alpha must be positive`);
  return convergentWalkSum(fn, rows, alpha);
}

/** Solve `(I - alpha M) c = alpha M 1`; the solution is the walk sum only when it converges. */
function convergentWalkSum(fn: string, m: readonly (readonly number[])[], alpha: number): number[] {
  const n = m.length;
  // Gaussian elimination without pivoting. I - alpha M has non-positive off-diagonal entries, and
  // such a matrix has positive pivots exactly when the spectral radius of alpha M is below 1.
  const t = m.map((row, i) => {
    const line = row.map((x, j) => (i === j ? 1 : 0) - alpha * x);
    line.push(alpha * row.reduce((x, y) => x + y, 0));
    return line;
  });
  for (let k = 0; k < n; k++) {
    if (!(t[k][k] > 1e-14)) {
      throw new NumericError(
        `${fn}: alpha (${alpha}) is not below the reciprocal of the spectral radius`
      );
    }
    for (let i = k + 1; i < n; i++) {
      const f = t[i][k] / t[k][k];
      if (f === 0) continue;
      for (let j = k; j <= n; j++) t[i][j] -= f * t[k][j];
    }
  }
  const c = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = t[i][n];
    for (let j = i + 1; j < n; j++) s -= t[i][j] * c[j];
    c[i] = s / t[i][i];
  }
  return c;
}
