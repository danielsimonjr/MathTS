import { type Distribution, type f64 } from '../types.js';
import { binomialDist } from '../binomial.js';
import { hypergeometricDist } from '../counting.js';
import { rvDiscrete } from '../derived/rv-discrete.js';
import { createRng } from '../../probability-laws/seeded.js';
import { assertOptions } from './data-families.js';

/** One graph on the vertices `0 .. vertexCount - 1`, as a property function sees it. */
export interface SampledGraph {
  /** Number of vertices. */
  readonly vertexCount: number;
  /** Undirected edges `[i, j]`. */
  readonly edges: readonly (readonly [number, number])[];
  /** Neighbours of each vertex. */
  readonly neighbors: readonly (readonly number[])[];
}

/** A user-defined random graph: `sample` returns the edges of one graph. */
export interface GraphSampler {
  /** Number of vertices. */
  vertices: number;
  /** Draw the edges of one graph from a uniform random source. */
  sample: (rng: () => number) => readonly (readonly [number, number])[];
}

/**
 * A random graph model. `{ vertices, p }` keeps each edge with the probability `p`
 * (`BernoulliGraphDistribution`), `{ vertices, edges }` draws a uniform graph with that number of
 * edges (`UniformGraphDistribution`), and a {@link GraphSampler} is any other model.
 */
export type RandomGraphModel =
  { vertices: number; p: number } | { vertices: number; edges: number } | GraphSampler;

/** Named graph properties of {@link graphPropertyDist}. */
export type GraphPropertyName =
  | 'edgeCount'
  | 'vertexDegree'
  | 'triangleCount'
  | 'componentCount'
  | 'isolatedVertexCount'
  | 'connected';

/** Options of {@link graphPropertyDist}. */
export interface GraphPropertyOptions {
  /** Largest number of graphs to enumerate for an exact result (default 65,536). */
  maxOutcomes?: number;
  /** Number of random graphs when the result is an estimate (default 10,000). */
  samples?: number;
  /** Seed of the random graphs (default 0, so results repeat). */
  seed?: number | string;
}

/** The distribution of a graph property, with the way it was found. */
export interface GraphPropertyDistribution extends Distribution {
  /** `true` when the probabilities are exact, `false` when they are frequencies of random graphs. */
  readonly exact: boolean;
  /** Number of random graphs behind an estimate (0 for an exact result). */
  readonly sampleCount: number;
}

/** Number of connected components. */
function componentCount(graph: SampledGraph): number {
  const seen = new Uint8Array(graph.vertexCount);
  let count = 0;
  for (let v = 0; v < graph.vertexCount; v++) {
    if (seen[v]) continue;
    count++;
    const stack = [v];
    seen[v] = 1;
    for (let u = stack.pop(); u !== undefined; u = stack.pop()) {
      for (const w of graph.neighbors[u]) {
        if (!seen[w]) {
          seen[w] = 1;
          stack.push(w);
        }
      }
    }
  }
  return count;
}

const PROPERTIES: Record<GraphPropertyName, (graph: SampledGraph) => number> = {
  edgeCount: (g) => g.edges.length,
  vertexDegree: (g) => g.neighbors[0].length,
  triangleCount: (g) =>
    g.edges.reduce(
      (acc, [a, b]) => acc + g.neighbors[a].filter((v) => g.neighbors[b].includes(v)).length,
      0
    ) / 3,
  componentCount,
  isolatedVertexCount: (g) => g.neighbors.filter((n) => n.length === 0).length,
  connected: (g) => (componentCount(g) === 1 ? 1 : 0),
};

/** Adjacency form of an edge list. */
function toGraph(vertexCount: number, edges: readonly (readonly [number, number])[]): SampledGraph {
  const neighbors: number[][] = Array.from({ length: vertexCount }, () => []);
  for (const [a, b] of edges) {
    if (!(neighbors[a] && neighbors[b])) {
      throw new RangeError('graphPropertyDist: an edge names a vertex that does not exist');
    }
    neighbors[a].push(b);
    neighbors[b].push(a);
  }
  return { vertexCount, edges, neighbors };
}

/** Closed forms of the degree and edge count laws; `undefined` for any other property. */
function closedForm(
  property: string,
  n: number,
  pairs: number,
  model: Exclude<RandomGraphModel, GraphSampler>
): Distribution | undefined {
  if (property === 'edgeCount') {
    return 'p' in model
      ? binomialDist(pairs, model.p)
      : rvDiscrete({ values: [model.edges], probs: [1] });
  }
  if (property === 'vertexDegree') {
    return 'p' in model
      ? binomialDist(n - 1, model.p)
      : hypergeometricDist(pairs, n - 1, model.edges);
  }
  return undefined;
}

/** Number of `k`-subsets of `n`, or `Infinity` when it is above `limit`. */
function boundedBinomial(n: number, k: number, limit: number): number {
  let c = 1;
  for (let i = 1; i <= Math.min(k, n - k); i++) {
    c = (c * (n - i + 1)) / i;
    if (c > limit * 2) return Infinity;
  }
  return Math.round(c);
}

/**
 * Create the distribution of a numeric property of a random graph.
 *
 * Wolfram: `GraphPropertyDistribution[expr, x \[Distributed] gdist]`. The degree and the edge count
 * of the two standard models have closed forms. For another property the result is exact when the
 * model has at most `maxOutcomes` graphs, by enumeration; otherwise it is the frequency table of
 * `samples` random graphs, and `exact` is `false`.
 *
 * @param property - A named property, or a function of the graph that returns a number or a boolean
 * @param model - The random graph
 * @param options - Limits, number of samples and seed
 * @returns A {@link GraphPropertyDistribution}
 *
 * @example
 * ```ts
 * graphPropertyDist('connected', { vertices: 3, p: 0.5 }).pmf(1); // 0.5
 * ```
 */
export function graphPropertyDist(
  property: GraphPropertyName | ((graph: SampledGraph) => number | boolean),
  model: RandomGraphModel,
  options: GraphPropertyOptions = {}
): GraphPropertyDistribution {
  const fn = 'graphPropertyDist';
  assertOptions(fn, options, ['maxOutcomes', 'samples', 'seed']);
  if (typeof property !== 'function' && !Object.hasOwn(PROPERTIES, property)) {
    throw new TypeError(
      `${fn}: property must be a function or one of ${Object.keys(PROPERTIES).join(', ')}`
    );
  }
  const measure = typeof property === 'function' ? property : PROPERTIES[property];
  const evaluate = (edges: readonly (readonly [number, number])[]): f64 => {
    const value = Number(measure(toGraph(n, edges)));
    if (!Number.isFinite(value)) {
      throw new RangeError(`${fn}: the property must be a finite number or a boolean`);
    }
    return value;
  };
  if (typeof model !== 'object' || model === null) {
    throw new TypeError(`${fn}: model must be { vertices, p }, { vertices, edges } or a sampler`);
  }
  const n = model.vertices;
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError(`${fn}: vertices must be a positive integer`);
  }
  const samples = options.samples ?? 10_000;
  if (!Number.isInteger(samples) || samples < 1) {
    throw new RangeError(`${fn}: samples must be a positive integer`);
  }
  const maxOutcomes = options.maxOutcomes ?? 65_536;
  const finish = (mass: Map<f64, f64>, sampleCount: number): GraphPropertyDistribution => {
    const total = [...mass.values()].reduce((a, b) => a + b, 0);
    return Object.assign(
      rvDiscrete({ values: [...mass.keys()], probs: [...mass.values()].map((v) => v / total) }),
      { exact: sampleCount === 0, sampleCount }
    );
  };
  const estimate = (
    draw: (rng: () => number) => readonly (readonly [number, number])[]
  ): GraphPropertyDistribution => {
    const rng = createRng(options.seed ?? 0);
    const mass = new Map<f64, f64>();
    for (let i = 0; i < samples; i++) {
      const v = evaluate(draw(rng));
      mass.set(v, (mass.get(v) ?? 0) + 1);
    }
    return finish(mass, samples);
  };
  if ('sample' in model) {
    if (typeof model.sample !== 'function') throw new TypeError(`${fn}: sample must be a function`);
    return estimate(model.sample);
  }

  const pairs: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([i, j]);
  const m = pairs.length;
  if ('p' in model) {
    if (!(model.p >= 0 && model.p <= 1)) throw new RangeError(`${fn}: p must be in [0, 1]`);
  } else if (!Number.isInteger(model.edges) || model.edges < 0 || model.edges > m) {
    throw new RangeError(`${fn}: edges must be an integer from 0 to ${m}`);
  }
  if (typeof property === 'string') {
    const known = closedForm(property, n, m, model);
    if (known) return Object.assign(known, { exact: true, sampleCount: 0 });
  }

  const add = (mass: Map<f64, f64>, chosen: readonly number[], weight: f64): void => {
    const v = evaluate(chosen.map((i) => pairs[i]));
    mass.set(v, (mass.get(v) ?? 0) + weight);
  };
  if ('p' in model) {
    const { p } = model;
    if (m <= 30 && 2 ** m <= maxOutcomes) {
      const mass = new Map<f64, f64>();
      for (let code = 0; code < 2 ** m; code++) {
        const chosen: number[] = [];
        for (let i = 0; i < m; i++) if ((code >> i) & 1) chosen.push(i);
        const weight = p ** chosen.length * (1 - p) ** (m - chosen.length);
        if (weight > 0) add(mass, chosen, weight);
      }
      return finish(mass, 0);
    }
    return estimate((rng) => pairs.filter(() => rng() < p));
  }
  const k = model.edges;
  if (boundedBinomial(m, k, maxOutcomes) <= maxOutcomes) {
    const mass = new Map<f64, f64>();
    const visit = (from: number, chosen: number[]): void => {
      if (chosen.length === k) {
        add(mass, chosen, 1);
        return;
      }
      for (let i = from; i <= m - (k - chosen.length); i++) visit(i + 1, [...chosen, i]);
    };
    visit(0, []);
    return finish(mass, 0);
  }
  return estimate((rng) => {
    // Partial Fisher-Yates shuffle over the vertex pairs.
    const index = pairs.map((_, i) => i);
    for (let i = 0; i < k; i++) {
      const j = i + Math.floor(rng() * (m - i));
      [index[i], index[j]] = [index[j], index[i]];
    }
    return index.slice(0, k).map((i) => pairs[i]);
  });
}
