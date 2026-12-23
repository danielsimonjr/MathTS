/**
 * Maximum cut and balanced graph partition (#1660). Both problems are NP-hard; the searches are
 * exact branch-and-bound searches with a step budget.
 *
 * @packageDocumentation
 */

import type { Graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import { assertGraphPositiveInt, type GraphInput } from '../parity-1659/types.js';
import {
  compareLexicographic,
  reachFrom,
  resolveMaxSteps,
  searchBudget,
  simpleNeighborSets,
} from './graph-internals.js';

/** Total weight between two vertices of the underlying undirected loop-free graph. */
type WeightMaps = readonly ReadonlyMap<number, number>[];

function undirectedWeights(g: Graph, weighted: boolean): WeightMaps {
  const maps = Array.from({ length: g.nodes.length }, () => new Map<number, number>());
  for (const e of g.edges) {
    if (e.from === e.to) continue;
    const w = weighted ? e.weight : 1;
    maps[e.from].set(e.to, (maps[e.from].get(e.to) ?? 0) + w);
    maps[e.to].set(e.from, (maps[e.to].get(e.from) ?? 0) + w);
  }
  return maps;
}

/** `rest[d]`: sum over the pairs inside `order[d..]` of the part of the weight that `pick` keeps. */
function suffixPairWeights(
  weights: WeightMaps,
  order: readonly number[],
  pick: (w: number) => number
): number[] {
  const place = new Map(order.map((v, i) => [v, i]));
  const rest = new Array<number>(order.length + 1).fill(0);
  for (let d = order.length - 1; d >= 0; d--) {
    let sum = rest[d + 1];
    for (const [v, w] of weights[order[d]]) {
      const at = place.get(v);
      if (at !== undefined && at > d) sum += pick(w);
    }
    rest[d] = sum;
  }
  return rest;
}

// ---------------------------------------------------------------------------
// Maximum cut
// ---------------------------------------------------------------------------

/** Options for {@link findMaximumCut}. */
export interface MaximumCutOptions {
  /** `false` maximizes the number of cut edges instead of their weight. Default `true`. */
  readonly weighted?: boolean;
  /** Search steps before a `RangeError` (default `2_000_000`). */
  readonly maxSteps?: number;
}

/** Result of {@link findMaximumCut}. */
export interface MaximumCutResult {
  /** Total weight of the cut edges. */
  readonly value: number;
  /** The two vertex sets, ascending; the first one has vertex 0. */
  readonly partition: [number[], number[]];
}

/**
 * Maximum cut: a split of the vertices into two sets with the largest total weight of edges
 * between them (Wolfram `FindMaximumCut`).
 *
 * The search is exact. The problem is NP-hard, so a dense graph with more than about 30 vertices
 * can exceed `maxSteps`; a bipartite graph with positive weights is immediate at any size.
 * Direction and loops are ignored.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Weighting and search budget
 * @returns Cut value and vertex sets
 * @throws RangeError if the search exceeds `maxSteps`
 *
 * @example
 * findMaximumCut(cycleGraph(5)).value; // 4
 */
export function findMaximumCut(
  input: GraphInput,
  options: MaximumCutOptions = {}
): MaximumCutResult {
  const fn = 'findMaximumCut';
  const g = asGraphObject(fn, input);
  const n = g.nodes.length;
  const weights = undirectedWeights(g, options.weighted ?? true);
  const spend = searchBudget(fn, resolveMaxSteps(fn, options));
  const side = new Int8Array(n).fill(-1);
  const links = simpleNeighborSets(g);
  let value = 0;
  for (let v = 0; v < n; v++) {
    if (side[v] !== -1) continue;
    const comp = [...reachFrom(links, [v]).keys()];
    value += componentMaximumCut(weights, comp, side, spend);
  }
  const partition: [number[], number[]] = [[], []];
  for (let v = 0; v < n; v++) partition[side[v] === side[0] ? 0 : 1].push(v);
  return { value, partition };
}

/** Maximum cut of one component; `comp` is in breadth-first order. Writes the sides to `side`. */
function componentMaximumCut(
  weights: WeightMaps,
  comp: readonly number[],
  side: Int8Array,
  spend: () => void
): number {
  const n = comp.length;
  const rest = suffixPairWeights(weights, comp, (w) => Math.max(w, 0));
  const local = new Map(comp.map((v, i) => [v, i]));
  const links = comp.map((v) => [...weights[v]].map(([u, w]) => [local.get(u)!, w] as const));

  // Start from a local optimum: place greedily, then flip vertices while that helps.
  const best = new Int8Array(n);
  for (let i = 0; i < n; i++) {
    let gain = 0;
    for (const [j, w] of links[i]) if (j < i) gain += best[j] === 0 ? w : -w;
    best[i] = gain > 0 ? 1 : 0;
  }
  for (let improved = true; improved;) {
    improved = false;
    for (let i = 0; i < n; i++) {
      let gain = 0;
      for (const [j, w] of links[i]) gain += best[i] === best[j] ? w : -w;
      if (gain > 1e-12 * Math.max(1, rest[0])) {
        best[i] ^= 1;
        improved = true;
      }
    }
  }
  let bestValue = 0;
  for (let i = 0; i < n; i++) {
    for (const [j, w] of links[i]) if (j < i && best[i] !== best[j]) bestValue += w;
  }

  // `pull[s][i]`: weight from vertex i to the placed vertices on side s.
  const pull = [new Float64Array(n), new Float64Array(n)];
  const current = new Int8Array(n);
  const visit = (depth: number, value: number): void => {
    spend();
    if (depth === n) {
      if (value > bestValue) {
        bestValue = value;
        best.set(current);
      }
      return;
    }
    let bound = value + rest[depth];
    for (let i = depth; i < n; i++) bound += Math.max(pull[0][i], pull[1][i]);
    if (bound <= bestValue) return;
    // The more valuable side first. The first vertex has one side by symmetry.
    const first = pull[0][depth] >= pull[1][depth] ? 1 : 0;
    for (const s of depth === 0 ? [0] : [first, 1 - first]) {
      current[depth] = s;
      for (const [j, w] of links[depth]) if (j > depth) pull[s][j] += w;
      visit(depth + 1, value + pull[1 - s][depth]);
      for (const [j, w] of links[depth]) if (j > depth) pull[s][j] -= w;
    }
  };
  visit(0, 0);
  comp.forEach((v, i) => {
    side[v] = best[i];
  });
  return bestValue;
}

// ---------------------------------------------------------------------------
// Balanced partition
// ---------------------------------------------------------------------------

/** Options for {@link findGraphPartition}. */
export interface GraphPartitionOptions {
  /** `false` minimizes the number of cut edges instead of their weight. Default `true`. */
  readonly weighted?: boolean;
  /** Steps of the exact search (default `500_000`). */
  readonly maxSteps?: number;
  /**
   * `true` throws a `RangeError` when the exact search does not finish within `maxSteps`. The
   * default `false` returns the best partition found, which then may not be optimal.
   */
  readonly exact?: boolean;
}

/**
 * Partition of the vertices into parts of nearly equal size with a small cut (Wolfram
 * `FindGraphPartition`).
 *
 * With a number `k` the part sizes differ by at most one. With a list of proportions the sizes
 * follow the proportions (largest remainder rounding). A heuristic (region growing and pairwise
 * swaps from every start vertex) gives a first partition, and a branch-and-bound search improves it
 * to an optimum when it finishes within `maxSteps`. That is the usual case up to about 25 vertices.
 *
 * @param input - Graph object or square adjacency matrix. Direction and loops are ignored.
 * @param parts - Number of parts (default 2), or positive proportions such as `[2, 1]`
 * @param options - Weighting and search control
 * @returns The parts, largest first, each ascending
 *
 * @example
 * findGraphPartition(pathGraph(4)); // [[0, 1], [2, 3]]
 */
export function findGraphPartition(
  input: GraphInput,
  parts: number | readonly number[] = 2,
  options: GraphPartitionOptions = {}
): number[][] {
  const fn = 'findGraphPartition';
  const g = asGraphObject(fn, input);
  const n = g.nodes.length;
  const sizes = partSizes(fn, n, parts);
  if (n === 0) return sizes.map(() => []);
  const weights = undirectedWeights(g, options.weighted ?? true);
  const maxSteps = resolveMaxSteps(fn, options, 500_000);
  const start = heuristicPartition(weights, sizes);
  const finished = improvePartition(g, weights, sizes, start, maxSteps);
  if (!finished && options.exact === true) {
    throw new RangeError(
      `${fn}: search budget (${maxSteps} steps) exceeded; pass a larger maxSteps`
    );
  }
  const out: number[][] = sizes.map(() => []);
  start.part.forEach((p, v) => out[p].push(v));
  return out.sort((a, b) => b.length - a.length || compareLexicographic(a, b));
}

/** Part sizes, descending. */
function partSizes(fn: string, n: number, parts: number | readonly number[]): number[] {
  if (typeof parts === 'number') {
    assertGraphPositiveInt(fn, 'parts', parts);
    if (parts > Math.max(n, 1)) throw new RangeError(`${fn}: more parts than vertices`);
    return Array.from({ length: parts }, (_, i) => Math.floor(n / parts) + (i < n % parts ? 1 : 0));
  }
  if (!Array.isArray(parts) || parts.length === 0) {
    throw new TypeError(`${fn}: parts must be a number or a list of proportions`);
  }
  if (!parts.every((p) => typeof p === 'number' && Number.isFinite(p) && p > 0)) {
    throw new RangeError(`${fn}: proportions must be positive finite numbers`);
  }
  const total = parts.reduce((a, b) => a + b, 0);
  const ideal = parts.map((p) => (p / total) * n);
  const sizes = ideal.map((x) => Math.floor(x + 1e-9));
  const order = ideal
    .map((x, i) => [i, x - sizes[i]] as const)
    .sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  let missing = n - sizes.reduce((a, b) => a + b, 0);
  for (const [i] of order) if (missing-- > 0) sizes[i]++;
  return sizes.sort((a, b) => b - a);
}

interface PartitionState {
  part: Int32Array;
  cut: number;
}

function cutValue(weights: WeightMaps, part: ArrayLike<number>): number {
  let cut = 0;
  weights.forEach((map, v) => {
    for (const [u, w] of map) if (u < v && part[u] !== part[v]) cut += w;
  });
  return cut;
}

/** Best of `n` starts: grow each part around a seed, then swap pairs while the cut falls. */
function heuristicPartition(weights: WeightMaps, sizes: readonly number[]): PartitionState {
  const n = weights.length;
  let best: PartitionState | null = null;
  for (let seed = 0; seed < Math.min(n, 64); seed++) {
    const part = new Int32Array(n).fill(-1);
    let next = seed;
    sizes.forEach((size, p) => {
      const pull = new Float64Array(n);
      for (let count = 0; count < size; count++) {
        let pick = count === 0 ? next : -1;
        if (pick === -1 || part[pick] !== -1) {
          pick = -1;
          for (let v = 0; v < n; v++) {
            if (part[v] === -1 && (pick === -1 || pull[v] > pull[pick])) pick = v;
          }
        }
        part[pick] = p;
        for (const [u, w] of weights[pick]) pull[u] += w;
      }
      next = part.indexOf(-1);
    });
    refineBySwaps(weights, part);
    const cut = cutValue(weights, part);
    if (best === null || cut < best.cut) best = { part, cut };
  }
  return best!;
}

function refineBySwaps(weights: WeightMaps, part: Int32Array): void {
  const n = weights.length;
  /** Weight from `v` to part `p`. */
  const to = (v: number, p: number): number => {
    let sum = 0;
    for (const [u, w] of weights[v]) if (part[u] === p) sum += w;
    return sum;
  };
  for (let round = 0; round < n; round++) {
    let improved = false;
    for (let a = 0; a < n; a++) {
      for (let b = a + 1; b < n; b++) {
        const pa = part[a];
        const pb = part[b];
        if (pa === pb) continue;
        const between = weights[a].get(b) ?? 0;
        const gain = to(a, pb) - to(a, pa) + to(b, pa) - to(b, pb) - 2 * between;
        if (gain > 1e-12) {
          part[a] = pb;
          part[b] = pa;
          improved = true;
        }
      }
    }
    if (!improved) return;
  }
}

/** Branch and bound. Improves `state` in place; `false` when the budget ran out. */
function improvePartition(
  g: Graph,
  weights: WeightMaps,
  sizes: readonly number[],
  state: PartitionState,
  maxSteps: number
): boolean {
  const n = weights.length;
  const k = sizes.length;
  const links = simpleNeighborSets(g);
  const order: number[] = [];
  const seen = new Set<number>();
  for (let v = 0; v < n; v++) {
    if (seen.has(v)) continue;
    for (const u of reachFrom(links, [v]).keys()) {
      seen.add(u);
      order.push(u);
    }
  }
  const rest = suffixPairWeights(weights, order, (w) => Math.min(w, 0));
  const pull = Array.from({ length: n }, () => new Float64Array(k));
  const placed = new Float64Array(n);
  const room = sizes.slice();
  const part = new Int32Array(n);
  let steps = 0;
  const visit = (depth: number, cut: number): boolean => {
    if (++steps > maxSteps) return false;
    if (depth === n) {
      if (cut < state.cut) {
        state.cut = cut;
        state.part = part.slice();
      }
      return true;
    }
    let bound = cut + rest[depth];
    for (let i = depth; i < n; i++) {
      const v = order[i];
      let most = -Infinity;
      for (let p = 0; p < k; p++) if (room[p] > 0) most = Math.max(most, pull[v][p]);
      bound += placed[v] - most;
    }
    if (bound >= state.cut) return true;
    const v = order[depth];
    const choices: number[] = [];
    for (let p = 0; p < k; p++) {
      if (room[p] === 0) continue;
      // Empty parts of the same size are interchangeable.
      const twin = choices.some((q) => sizes[q] === sizes[p] && room[q] === sizes[q]);
      if (room[p] === sizes[p] && twin) continue;
      choices.push(p);
    }
    choices.sort((a, b) => pull[v][b] - pull[v][a]);
    for (const p of choices) {
      part[v] = p;
      room[p]--;
      for (const [u, w] of weights[v]) {
        pull[u][p] += w;
        placed[u] += w;
      }
      const ok = visit(depth + 1, cut + placed[v] - pull[v][p]);
      for (const [u, w] of weights[v]) {
        pull[u][p] -= w;
        placed[u] -= w;
      }
      room[p]++;
      if (!ok) return false;
    }
    return true;
  };
  return visit(0, 0);
}
