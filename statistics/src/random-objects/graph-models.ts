import { type SampleWithRng, type f64 } from '../families/types.js';
import { _noIgnoredOptions } from '../families/arguments.js';
import { _resolveUniformRng } from '../families/sampling.js';
import { integerArg } from '../families/extended-families/law-helpers.js';
import { type VertexPair } from '../families/graph-families/random-graph-laws.js';
import { type GraphSampler } from '../families/parametric-families/graph-property.js';

export type { VertexPair };

/** A random simple graph on the vertices `0 .. vertices - 1`, given as a list of edges `[i, j]`. */
export interface GraphDistribution extends GraphSampler {
  /** Log probability of a labelled graph; `-Infinity` for a graph that the model cannot give. */
  logpmf: (edges: readonly VertexPair[]) => f64;
  /** Probability of a labelled graph. */
  pmf: (edges: readonly VertexPair[]) => f64;
  /** Expected number of edges. */
  readonly meanEdgeCount: f64;
  /** One graph, or `count` graphs, with a uniform source or a `Generator`. */
  sampleWith: {
    (rng: SampleWithRng): VertexPair[];
    (rng: SampleWithRng, count: number): VertexPair[][];
  };
}

const MAX_VERTICES = 1_000_000;

/** `sampleWith` from one draw. */
function graphSampler(
  fn: string,
  draw: (uniform: () => number) => VertexPair[]
): GraphDistribution['sampleWith'] {
  function sampleWith(rng: SampleWithRng): VertexPair[];
  function sampleWith(rng: SampleWithRng, count: number): VertexPair[][];
  function sampleWith(rng: SampleWithRng, count?: number): VertexPair[] | VertexPair[][] {
    const uniform = _resolveUniformRng(rng);
    if (count === undefined) return draw(uniform);
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new RangeError(`${fn}: count must be a non-negative integer`);
    }
    return Array.from({ length: count }, () => draw(uniform));
  }
  return sampleWith;
}

/** Neighbour sets of a simple graph; `undefined` for a loop or a repeated edge. */
function adjacency(
  fn: string,
  vertices: number,
  edges: readonly VertexPair[]
): Set<number>[] | undefined {
  if (!Array.isArray(edges)) throw new TypeError(`${fn}: edges must be an array of pairs`);
  const neighbors = Array.from({ length: vertices }, () => new Set<number>());
  for (const edge of edges) {
    if (!Array.isArray(edge) || edge.length !== 2) {
      throw new TypeError(`${fn}: an edge must be a pair of vertices`);
    }
    const [a, b] = edge;
    if (![a, b].every((v) => Number.isInteger(v) && v >= 0 && v < vertices)) {
      throw new RangeError(`${fn}: a vertex must be an integer from 0 to ${vertices - 1}`);
    }
    if (a === b || neighbors[a].has(b)) return undefined;
    neighbors[a].add(b);
    neighbors[b].add(a);
  }
  return neighbors;
}

/** Assemble the object from the draw and the log probability. */
function graphDistribution(
  fn: string,
  vertices: number,
  meanEdgeCount: f64,
  draw: (uniform: () => number) => VertexPair[],
  logpmf: (neighbors: readonly Set<number>[], edgeCount: number) => f64
): GraphDistribution {
  const logProbability = (edges: readonly VertexPair[]): f64 => {
    const neighbors = adjacency(fn, vertices, edges);
    return neighbors ? logpmf(neighbors, edges.length) : -Infinity;
  };
  return {
    vertices,
    meanEdgeCount,
    sample: draw,
    logpmf: logProbability,
    pmf: (edges) => Math.exp(logProbability(edges)),
    sampleWith: graphSampler(fn, draw),
  };
}

/**
 * Create the Bernoulli (Erdos-Renyi) random graph: each of the `n (n - 1) / 2` edges is present with
 * the probability `p`, independently.
 *
 * Wolfram: `BernoulliGraphDistribution[n, p]`. The object is also a model for `graphPropertyDist`;
 * the exact enumeration there uses the form `{ vertices, p }`.
 *
 * @param n - Number of vertices, a positive integer
 * @param p - Edge probability in [0, 1]
 * @returns A {@link GraphDistribution}
 *
 * @example
 * ```ts
 * bernoulliGraphDist(3, 0.5).pmf([[0, 1]]); // about 0.125
 * ```
 */
export function bernoulliGraphDist(n: number, p: number): GraphDistribution {
  const fn = 'bernoulliGraphDist';
  _noIgnoredOptions(fn, arguments, 2);
  n = integerArg(fn, 'n', n, 1, MAX_VERTICES);
  if (typeof p !== 'number') throw new TypeError(`${fn}: p must be a number`);
  if (!(p >= 0 && p <= 1)) throw new RangeError(`${fn}: p must be in [0, 1]`);
  const pairs = (n * (n - 1)) / 2;
  const skip = Math.log1p(-p);
  const draw = (uniform: () => number): VertexPair[] => {
    const edges: VertexPair[] = [];
    if (p === 0) return edges;
    // Jump over the absent edges with geometric gaps: the time grows with the edges, not n^2.
    let row = 0;
    let column = 0;
    for (;;) {
      column += 1 + (p === 1 ? 0 : Math.floor(Math.log1p(-uniform()) / skip));
      while (row < n - 1 && column >= n) {
        column += row + 2 - n;
        row++;
      }
      if (row >= n - 1) return edges;
      edges.push([row, column]);
    }
  };
  return graphDistribution(fn, n, pairs * p, draw, (_, m) => {
    const present = m === 0 ? 0 : m * Math.log(p);
    return present + (m === pairs ? 0 : (pairs - m) * skip);
  });
}

/** Largest number of vertices that a Barabasi-Albert probability takes: its cost is `2^n`. */
const MAX_ATTACHMENT_VERTICES = 22;

/**
 * Create the Barabasi-Albert random graph: the graph starts as a triangle; each new vertex gets `k`
 * edges (or edges to all vertices while there are fewer than `k`) to different vertices, which are
 * drawn one after the other with probabilities proportional to the vertex degrees before the step.
 *
 * Wolfram: `BarabasiAlbertGraphDistribution[n, k]`, with the start `CycleGraph[3]`.
 *
 * The probability of a graph takes the vertex labels as the order of arrival, the order in which
 * `sampleWith` adds them.
 *
 * @param n - Number of vertices, an integer >= 3
 * @param k - Number of edges of each new vertex, a positive integer
 * @returns A {@link GraphDistribution}; its `pmf` is limited to steps with `k <= 22`
 *
 * @example
 * ```ts
 * barabasiAlbertGraphDist(4, 1).pmf([[0, 1], [1, 2], [0, 2], [2, 3]]); // 0.3333333333333333
 * ```
 */
export function barabasiAlbertGraphDist(n: number, k: number): GraphDistribution {
  const fn = 'barabasiAlbertGraphDist';
  _noIgnoredOptions(fn, arguments, 2);
  n = integerArg(fn, 'n', n, 3, MAX_VERTICES);
  k = integerArg(fn, 'k', k, 1, MAX_VERTICES);
  const triangle: readonly VertexPair[] = [
    [0, 1],
    [1, 2],
    [0, 2],
  ];
  let edgeCount = 3;
  for (let v = 3; v < n && v < k; v++) edgeCount += v;
  edgeCount += k * Math.max(0, n - Math.max(3, k));

  const draw = (uniform: () => number): VertexPair[] => {
    const edges = [...triangle];
    // Each vertex is in `ends` as often as its degree.
    const ends = edges.flat();
    for (let v = 3; v < n; v++) {
      const chosen = new Set<number>();
      if (k >= v) for (let u = 0; u < v; u++) chosen.add(u);
      // The vertices whose degree is small relative to the chosen ones are reached by an exact
      // draw from the rest when rejection takes too long.
      for (let tries = 0; chosen.size < k && chosen.size < v; tries++) {
        if (tries < 20 * k) {
          chosen.add(ends[Math.floor(uniform() * ends.length)]);
          continue;
        }
        const rest = ends.filter((u) => !chosen.has(u));
        chosen.add(rest[Math.floor(uniform() * rest.length)]);
      }
      for (const u of chosen) {
        edges.push([u, v]);
        ends.push(u, v);
      }
    }
    return edges;
  };

  /** Probability that successive draws without replacement give the set of `weights`. */
  const setProbability = (weights: readonly number[], total: number): f64 => {
    const size = weights.length;
    if (size > MAX_ATTACHMENT_VERTICES) {
      throw new RangeError(`${fn}: the probability needs k <= ${MAX_ATTACHMENT_VERTICES}`);
    }
    const reach = new Float64Array(2 ** size);
    const drawn = new Float64Array(2 ** size);
    reach[0] = 1;
    for (let set = 0; set < reach.length; set++) {
      for (let i = 0; i < size; i++) {
        if ((set >> i) & 1) continue;
        const next = set | (1 << i);
        drawn[next] = drawn[set] + weights[i];
        reach[next] += (reach[set] * weights[i]) / (total - drawn[set]);
      }
    }
    return reach[reach.length - 1];
  };

  return graphDistribution(fn, n, edgeCount, draw, (neighbors, m) => {
    if (m !== edgeCount || !triangle.every(([a, b]) => neighbors[a].has(b))) return -Infinity;
    const degree = new Array<number>(n).fill(0);
    degree.fill(2, 0, 3);
    let total = 6;
    let log = 0;
    for (let v = 3; v < n; v++) {
      const older = [...neighbors[v]].filter((u) => u < v);
      if (older.length !== Math.min(k, v)) return -Infinity;
      if (k < v)
        log += Math.log(
          setProbability(
            older.map((u) => degree[u]),
            total
          )
        );
      for (const u of older) degree[u]++;
      degree[v] = older.length;
      total += 2 * older.length;
    }
    return log;
  });
}

/** Erdos-Gallai test: a simple graph with these degrees exists. */
function isGraphical(degrees: readonly number[]): boolean {
  const d = [...degrees].sort((a, b) => b - a);
  const total = d.reduce((a, b) => a + b, 0);
  if (total % 2 !== 0) return false;
  let left = 0;
  for (let k = 1; k <= d.length; k++) {
    left += d[k - 1];
    let right = k * (k - 1);
    for (let i = k; i < d.length; i++) right += Math.min(d[i], k);
    if (left > right) return false;
    if (d[k - 1] < k) return true;
  }
  return true;
}

/** One graph with the given degrees (Havel-Hakimi). */
function havelHakimi(degrees: readonly number[]): VertexPair[] {
  const rest = degrees.map((d, v) => ({ d, v }));
  const edges: VertexPair[] = [];
  for (;;) {
    rest.sort((a, b) => b.d - a.d);
    const first = rest[0];
    if (first.d === 0) return edges;
    for (let i = 1; i <= first.d; i++) {
      rest[i].d--;
      edges.push([first.v, rest[i].v]);
    }
    first.d = 0;
  }
}

/** Largest number of intermediate states of {@link countGraphs}. */
const MAX_STATES = 200_000;

/**
 * Number of labelled simple graphs with the given degrees. The vertex with the largest degree is
 * connected first; the vertices with equal remaining degrees are alike, so a state is the multiset
 * of the remaining degrees.
 */
function countGraphs(fn: string, degrees: readonly number[]): bigint {
  const memo = new Map<string, bigint>();
  const choose = (n: number, k: number): bigint => {
    let c = 1n;
    for (let i = 1; i <= k; i++) c = (c * BigInt(n - i + 1)) / BigInt(i);
    return c;
  };
  // tally[d] is the number of vertices with the remaining degree d.
  const count = (tally: readonly number[]): bigint => {
    let top = tally.length - 1;
    while (top > 0 && tally[top] === 0) top--;
    if (top === 0) return 1n;
    const key = tally.slice(0, top + 1).join();
    const known = memo.get(key);
    if (known !== undefined) return known;
    if (memo.size >= MAX_STATES) {
      throw new RangeError(`${fn}: the degree sequence is too large for an exact probability`);
    }
    const base = tally.slice(0, top + 1);
    base[top]--;
    let sum = 0n;
    // Take `taken` of the vertices with the degree d as neighbours, for d from top down to 1.
    const spread = (d: number, need: number, next: number[], ways: bigint): void => {
      if (need === 0) {
        sum += ways * count(next);
        return;
      }
      if (d === 0) return;
      for (let taken = Math.min(need, base[d]); taken >= 0; taken--) {
        const after = [...next];
        after[d] -= taken;
        after[d - 1] += taken;
        spread(d - 1, need - taken, after, ways * choose(base[d], taken));
      }
    };
    spread(top, top, [...base], 1n);
    memo.set(key, sum);
    return sum;
  };
  const tally = new Array<number>(Math.max(1, ...degrees) + 1).fill(0);
  for (const d of degrees) tally[d]++;
  return count(tally);
}

/** Natural logarithm of a positive bigint. */
function logBigint(value: bigint): f64 {
  const digits = value.toString(2).length;
  const shift = Math.max(0, digits - 64);
  return Math.log(Number(value >> BigInt(shift))) + shift * Math.LN2;
}

/**
 * Create the uniform random graph with a given degree sequence.
 *
 * Wolfram: `DegreeGraphDistribution[dlist]`.
 *
 * A draw pairs the half-edges at random and repeats until the graph is simple, which gives exactly
 * the uniform law. When 1,000 pairings fail (dense or very uneven degrees), the draw comes from a
 * Markov chain of degree-preserving edge switches with `10 m ln m + 1000` steps for `m` edges; its
 * law is the uniform one in the limit.
 *
 * @param degrees - Degree of each vertex; a simple graph with these degrees must exist
 * @returns A {@link GraphDistribution}; its `pmf` counts the graphs exactly and throws a
 *   `RangeError` when the degree sequence is too large for that
 *
 * @example
 * ```ts
 * degreeGraphDist([1, 1, 1, 1]).pmf([[0, 1], [2, 3]]); // 0.3333333333333333
 * ```
 */
export function degreeGraphDist(degrees: ArrayLike<number>): GraphDistribution {
  const fn = 'degreeGraphDist';
  _noIgnoredOptions(fn, arguments, 1);
  if (!Array.isArray(degrees) && !ArrayBuffer.isView(degrees)) {
    throw new TypeError(`${fn}: degrees must be an array of integers`);
  }
  const list = Array.from(degrees as ArrayLike<number>);
  const n = list.length;
  if (n === 0 || n > MAX_VERTICES) {
    throw new RangeError(`${fn}: the number of degrees must be from 1 to ${MAX_VERTICES}`);
  }
  list.forEach((d, i) => integerArg(fn, `degrees[${i}]`, d, 0, Math.max(0, n - 1)));
  if (!isGraphical(list)) throw new RangeError(`${fn}: no simple graph has these degrees`);
  const ends = list.flatMap((d, v) => new Array<number>(d).fill(v));
  const m = ends.length / 2;

  /** One random pairing of the half-edges; `undefined` when the graph is not simple. */
  const pairing = (uniform: () => number): VertexPair[] | undefined => {
    const pool = [...ends];
    const seen = new Set<number>();
    const edges: VertexPair[] = [];
    for (let last = pool.length - 1; last > 0; last -= 2) {
      const j = Math.floor(uniform() * last);
      const [a, b] = [pool[last], pool[j]];
      pool[j] = pool[last - 1];
      const key = Math.min(a, b) * n + Math.max(a, b);
      if (a === b || seen.has(key)) return undefined;
      seen.add(key);
      edges.push([a, b]);
    }
    return edges;
  };
  const switching = (uniform: () => number): VertexPair[] => {
    const edges = havelHakimi(list);
    const keyOf = (a: number, b: number): number => Math.min(a, b) * n + Math.max(a, b);
    const present = new Set(edges.map(([a, b]) => keyOf(a, b)));
    const steps = Math.ceil(10 * m * Math.log(m + 1)) + 1000;
    for (let s = 0; s < steps; s++) {
      const i = Math.floor(uniform() * m);
      const j = Math.floor(uniform() * m);
      const [a, b] = edges[i];
      const [c, d] = uniform() < 0.5 ? edges[j] : [edges[j][1], edges[j][0]];
      // Replace a-b and c-d by a-d and c-b. A step that is not possible keeps the graph, which
      // makes the uniform law stationary.
      if (i === j || a === d || c === b) continue;
      const [first, second] = [keyOf(a, d), keyOf(c, b)];
      if (first === second || present.has(first) || present.has(second)) continue;
      present.delete(keyOf(a, b));
      present.delete(keyOf(c, d));
      present.add(first).add(second);
      edges[i] = [a, d];
      edges[j] = [c, b];
    }
    return edges;
  };
  const draw = (uniform: () => number): VertexPair[] => {
    if (m === 0) return [];
    for (let attempt = 0; attempt < 1000; attempt++) {
      const edges = pairing(uniform);
      if (edges) return edges;
    }
    return switching(uniform);
  };
  let logCount: f64 | undefined;
  return graphDistribution(fn, n, m, draw, (neighbors) => {
    if (neighbors.some((s, v) => s.size !== list[v])) return -Infinity;
    logCount ??= logBigint(countGraphs(fn, list));
    return logCount === 0 ? 0 : -logCount;
  });
}
