import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { type SampleWithRng, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { assertOptions } from '../parametric-families/data-families.js';
import { type GraphSampler } from '../parametric-families/graph-property.js';
import { quadGK } from '../family-core/quadrature.js';
import { matrixSampler } from '../matrix-families/matrix-support.js';

/** A pair of vertices. In a directed graph the edge goes from the first to the second. */
export type VertexPair = readonly [number, number];

/**
 * A random graph with its sampler. It is a {@link GraphSampler}, so `graphPropertyDist` takes it as
 * a model.
 */
export interface RandomGraphLaw extends GraphSampler {
  /** `true` when an edge has a direction. */
  readonly directed: boolean;
  /** Expected number of edges. */
  readonly meanEdgeCount: f64;
  /** Draw the edges of one graph. */
  sample: (rng: () => number) => VertexPair[];
  /** One graph, or an array of `n` graphs, with a uniform source or a `Generator`. */
  sampleWith: {
    (rng: SampleWithRng): VertexPair[];
    (rng: SampleWithRng, n: number): VertexPair[][];
  };
}

const MAX_VERTICES = 1_000_000;

function integer(fn: string, name: string, value: unknown, min: number, max: number): number {
  const v = _numberArg(fn, name, value);
  if (!Number.isInteger(v) || v < min || v > max) {
    throw new RangeError(`${fn}: ${name} must be an integer from ${min} to ${max}`);
  }
  return v;
}

/** Uniform integer in `[0, n)`. */
const below = (rng: () => number, n: number): number => Math.min(n - 1, Math.floor(rng() * n));

function graphLaw(
  vertices: number,
  directed: boolean,
  meanEdgeCount: f64,
  sample: (rng: () => number) => VertexPair[]
): RandomGraphLaw {
  return { vertices, directed, meanEdgeCount, sample, sampleWith: matrixSampler(sample) };
}

/** The uniform law on graphs with a fixed number of edges. */
export interface UniformGraphDistribution extends RandomGraphLaw {
  /** Probability of a graph, given by its edges. */
  pmf: (edges: readonly (readonly [number, number])[]) => f64;
  /** Log probability of a graph. */
  logpmf: (edges: readonly (readonly [number, number])[]) => f64;
}

/** Options of {@link uniformGraphDist}. */
export interface UniformGraphOptions {
  /** Draw directed graphs (default `false`). */
  directed?: boolean;
}

/**
 * Uniform random graph: every simple graph on `n` labelled vertices with `m` edges has the same
 * probability. Wolfram: `UniformGraphDistribution[n, m]`, with `DirectedEdges -> True`.
 *
 * @param n - Number of vertices
 * @param m - Number of edges
 * @param options - `directed`
 * @returns A {@link UniformGraphDistribution}
 *
 * @example
 * ```ts
 * uniformGraphDist(3, 1).pmf([[0, 2]]); // 1/3
 * ```
 */
export function uniformGraphDist(
  n: number,
  m: number,
  options: UniformGraphOptions = {}
): UniformGraphDistribution {
  const fn = 'uniformGraphDist';
  assertOptions(fn, options, ['directed']);
  const { directed = false } = options;
  if (typeof directed !== 'boolean') throw new TypeError(`${fn}: directed must be a boolean`);
  n = integer(fn, 'n', n, 1, MAX_VERTICES);
  const pairs = directed ? n * (n - 1) : (n * (n - 1)) / 2;
  m = integer(fn, 'm', m, 0, pairs);
  /** The pair with the number `index`; undirected pairs are numbered (0,1), (0,2), (1,2), ... */
  const pairAt = (index: number): VertexPair => {
    if (directed) {
      const from = Math.floor(index / (n - 1));
      const to = index % (n - 1);
      return [from, to < from ? to : to + 1];
    }
    let high = Math.floor((1 + Math.sqrt(1 + 8 * index)) / 2);
    while ((high * (high - 1)) / 2 > index) high--;
    while ((high * (high + 1)) / 2 <= index) high++;
    return [index - (high * (high - 1)) / 2, high];
  };
  const level = _lgamma(m + 1) + _lgamma(pairs - m + 1) - _lgamma(pairs + 1);
  const logpmf = (edges: readonly (readonly [number, number])[]): f64 => {
    if (!Array.isArray(edges)) throw new TypeError(`${fn}: a graph must be an array of edges`);
    const seen = new Set<number>();
    for (const [a, b] of edges) {
      if (![a, b].every((v) => Number.isInteger(v) && v >= 0 && v < n)) {
        throw new RangeError(`${fn}: a vertex must be an integer from 0 to ${n - 1}`);
      }
      if (a === b) return -Infinity;
      seen.add(directed || a < b ? a * n + b : b * n + a);
    }
    return seen.size === m && edges.length === m ? level : -Infinity;
  };
  const law = graphLaw(n, directed, m, (rng) => {
    // Floyd's algorithm: m different numbers below `pairs` in m steps.
    const chosen = new Set<number>();
    for (let j = pairs - m; j < pairs; j++) {
      const t = below(rng, j + 1);
      chosen.add(chosen.has(t) ? j : t);
    }
    return Array.from(chosen, pairAt);
  });
  return { ...law, logpmf, pmf: (edges) => Math.exp(logpmf(edges)) };
}

/**
 * Watts-Strogatz random graph: a ring of `n` vertices, each joined to its `k` nearest neighbours on
 * each side, where the far end of every edge moves to a random vertex with the probability `p`.
 * Loops and double edges do not occur.
 *
 * Wolfram: `WattsStrogatzGraphDistribution[n, p, k]`; NetworkX: `watts_strogatz_graph(n, 2 k, p)`.
 *
 * @param n - Number of vertices, above `2 k`
 * @param p - Rewiring probability in `[0, 1]`
 * @param k - Neighbours on each side (default 2)
 * @returns A {@link RandomGraphLaw}
 *
 * @example
 * ```ts
 * wattsStrogatzGraphDist(20, 0.1).meanEdgeCount; // 40
 * ```
 */
export function wattsStrogatzGraphDist(n: number, p: number, k: number = 2): RandomGraphLaw {
  const fn = 'wattsStrogatzGraphDist';
  _noIgnoredOptions(fn, arguments, 3);
  n = integer(fn, 'n', n, 3, MAX_VERTICES);
  p = _numberArg(fn, 'p', p);
  if (!(p >= 0 && p <= 1)) throw new RangeError(`${fn}: p must be in [0, 1]`);
  k = integer(fn, 'k', k, 1, Math.ceil(n / 2) - 1);
  return graphLaw(n, false, n * k, (rng) => {
    const neighbors = Array.from({ length: n }, () => new Set<number>());
    const link = (a: number, b: number): void => {
      neighbors[a].add(b);
      neighbors[b].add(a);
    };
    for (let j = 1; j <= k; j++) for (let u = 0; u < n; u++) link(u, (u + j) % n);
    const ends = Array.from({ length: k }, (_, j) =>
      Array.from({ length: n }, (__, u) => (u + j + 1) % n)
    );
    for (let j = 0; j < k; j++) {
      for (let u = 0; u < n; u++) {
        if (!(rng() < p) || neighbors[u].size >= n - 1) continue;
        let w = below(rng, n);
        while (w === u || neighbors[u].has(w)) w = below(rng, n);
        const v = ends[j][u];
        neighbors[u].delete(v);
        neighbors[v].delete(u);
        link(u, w);
        ends[j][u] = w;
      }
    }
    return ends.flatMap((row) => row.map((v, u): VertexPair => [u, v]));
  });
}

/**
 * Price random graph, the model of a citation network: the vertices come one after the other, and
 * each new vertex sends `k` edges to different older vertices. An older vertex is chosen with a
 * probability proportional to its number of incoming edges plus `a`. While there are no more than
 * `k` older vertices, the new one sends an edge to all of them.
 *
 * Wolfram: `PriceGraphDistribution[n, k, a]`.
 *
 * @param n - Number of vertices
 * @param k - Edges from each new vertex
 * @param a - Attractiveness > 0 of a vertex without incoming edges
 * @returns A {@link RandomGraphLaw} of directed edges `[new, old]`
 *
 * @example
 * ```ts
 * priceGraphDist(5, 1, 1).meanEdgeCount; // 4
 * ```
 */
export function priceGraphDist(n: number, k: number, a: number): RandomGraphLaw {
  const fn = 'priceGraphDist';
  _noIgnoredOptions(fn, arguments, 3);
  n = integer(fn, 'n', n, 1, MAX_VERTICES);
  k = integer(fn, 'k', k, 1, MAX_VERTICES);
  a = _numberArg(fn, 'a', a);
  if (!(a > 0) || a === Infinity) throw new RangeError(`${fn}: a must be a finite number > 0`);
  // The vertex v sends min(v, k) edges.
  const full = Math.min(n - 1, k);
  const edgeCount = (full * (full + 1)) / 2 + Math.max(0, n - 1 - k) * k;
  return graphLaw(n, true, edgeCount, (rng) => {
    const edges: VertexPair[] = [];
    /** Every edge puts its target here once, so a uniform entry has the in-degree weights. */
    const targets: number[] = [];
    const incoming = new Float64Array(n);
    const pick = (v: number): number =>
      rng() * (targets.length + a * v) < targets.length
        ? targets[below(rng, targets.length)]
        : below(rng, v);
    for (let v = 1; v < n; v++) {
      const chosen = new Set<number>();
      if (v <= k) for (let u = 0; u < v; u++) chosen.add(u);
      for (let tries = 0; chosen.size < Math.min(v, k); tries++) {
        if (tries < 50 * k) {
          chosen.add(pick(v));
          continue;
        }
        // Rejection is slow when the chosen vertices hold nearly all the weight: draw exactly.
        let left = 0;
        for (let u = 0; u < v; u++) if (!chosen.has(u)) left += incoming[u] + a;
        left *= rng();
        let at = -1;
        for (let u = 0; u < v && left >= 0; u++) {
          if (chosen.has(u)) continue;
          at = u;
          left -= incoming[u] + a;
        }
        chosen.add(at);
      }
      for (const u of chosen) {
        edges.push([v, u]);
        targets.push(u);
        incoming[u]++;
      }
    }
    return edges;
  });
}

/** A random geometric graph: {@link spatialGraphDist}. */
export interface SpatialGraphDistribution extends RandomGraphLaw {
  /** Probability that two given vertices are joined. */
  readonly edgeProbability: f64;
  /** Draw one graph together with the positions of its vertices. */
  sampleWithPositions: (rng: () => number) => { positions: number[][]; edges: VertexPair[] };
}

/** `P(|U - V| <= r)` for uniform points of the unit cube: a repeated integral over the squares. */
function closeProbability(r: f64, d: number): f64 {
  if (r * r >= d) return 1;
  if (d === 1) return r * (2 - r);
  if (d === 2 && r <= 1) return r * r * (Math.PI - (8 * r) / 3 + (r * r) / 2);
  // |u - v| in one coordinate has the density 2 (1 - t); the last coordinate has a closed form.
  const settings = { absTol: 1e-14, relTol: 1e-11, maxSubdivisions: 60 };
  const inner = (square: f64, left: number): f64 => {
    if (square <= 0) return 0;
    if (square >= left) return 1;
    const top = Math.min(1, Math.sqrt(square));
    if (left === 1) return top * (2 - top);
    const f = (t: f64): f64 => 2 * (1 - t) * inner(square - t * t, left - 1);
    // The integrand has a kink where the remaining coordinates stop to limit the distance.
    const kinks = Array.from({ length: left - 1 }, (_, i) => Math.sqrt(square - i - 1)).filter(
      (t) => t > 0 && t < top
    );
    const cuts = [0, ...kinks.reverse(), top];
    return cuts.slice(1).reduce((s, b, i) => s + quadGK(f, cuts[i], b, settings), 0);
  };
  return inner(r * r, d);
}

/**
 * Spatial (random geometric) graph: `n` uniform points in the unit square, or in the unit cube of
 * `d` dimensions, joined when their distance is at most `r`.
 * Wolfram: `SpatialGraphDistribution[n, r, d]`.
 *
 * @param n - Number of vertices
 * @param r - Largest distance of two joined vertices, > 0
 * @param d - Dimension from 1 to 4 (default 2)
 * @returns A {@link SpatialGraphDistribution}
 *
 * @example
 * ```ts
 * spatialGraphDist(100, 0.1).edgeProbability; // 0.0287992...
 * ```
 */
export function spatialGraphDist(n: number, r: number, d: number = 2): SpatialGraphDistribution {
  const fn = 'spatialGraphDist';
  _noIgnoredOptions(fn, arguments, 3);
  n = integer(fn, 'n', n, 1, MAX_VERTICES);
  r = _numberArg(fn, 'r', r);
  if (!(r > 0) || r === Infinity) throw new RangeError(`${fn}: r must be a finite number > 0`);
  d = integer(fn, 'd', d, 1, 4);
  const sampleWithPositions: SpatialGraphDistribution['sampleWithPositions'] = (rng) => {
    const positions = Array.from({ length: n }, () => Array.from({ length: d }, () => rng()));
    // A grid with cells of the size r: only the points of adjacent cells can be close enough.
    const cells = Math.max(1, Math.min(Math.floor(1 / r), Math.ceil(n ** (1 / d))));
    const cellOf = (x: number): number => Math.min(cells - 1, Math.floor(x * cells));
    const grid = new Map<number, number[]>();
    const edges: VertexPair[] = [];
    const offsets = Array.from({ length: 3 ** d }, (_, code) =>
      Array.from({ length: d }, (__, i) => (Math.floor(code / 3 ** i) % 3) - 1)
    );
    positions.forEach((x, v) => {
      const home = x.map(cellOf);
      for (const offset of offsets) {
        const cell = home.map((c, i) => c + offset[i]);
        if (cell.some((c) => c < 0 || c >= cells)) continue;
        const code = cell.reduce((s, c) => s * cells + c, 0);
        for (const u of grid.get(code) ?? []) {
          const square = x.reduce((s, c, i) => s + (c - positions[u][i]) ** 2, 0);
          if (square <= r * r) edges.push([u, v]);
        }
      }
      const own = home.reduce((s, c) => s * cells + c, 0);
      const list = grid.get(own);
      if (list) list.push(v);
      else grid.set(own, [v]);
    });
    return { positions, edges };
  };
  const edgeProbability = closeProbability(r, d);
  return {
    ...graphLaw(
      n,
      false,
      edgeProbability * ((n * (n - 1)) / 2),
      (rng) => sampleWithPositions(rng).edges
    ),
    edgeProbability,
    sampleWithPositions,
  };
}
