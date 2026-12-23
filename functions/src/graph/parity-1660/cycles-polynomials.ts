/**
 * Fundamental cycles, the edge-cycle matrix, the flow polynomial (#1660) and the Tutte polynomial
 * (#1661).
 *
 * @packageDocumentation
 */

import type { Graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import {
  assertGraphFiniteNumber,
  assertGraphPositiveInt,
  type GraphInput,
} from '../parity-1659/types.js';
import type { EdgePair } from './graph-internals.js';

// ---------------------------------------------------------------------------
// Fundamental cycles
// ---------------------------------------------------------------------------

/** One step of a cycle: an edge index and whether the cycle follows the stored orientation. */
interface CycleStep {
  readonly edge: number;
  readonly forward: boolean;
}

/**
 * One cycle per edge outside a breadth-first spanning forest, in the order of those edges. Each
 * cycle starts with its non-tree edge in the stored orientation.
 */
function fundamentalCycleSteps(g: Graph): CycleStep[][] {
  const n = g.nodes.length;
  const incident: number[][] = Array.from({ length: n }, () => []);
  g.edges.forEach((e, i) => {
    if (e.from === e.to) return;
    incident[e.from].push(i);
    incident[e.to].push(i);
  });
  const parentEdge = new Int32Array(n).fill(-1);
  const parent = new Int32Array(n).fill(-1);
  const depth = new Int32Array(n).fill(-1);
  for (let root = 0; root < n; root++) {
    if (depth[root] !== -1) continue;
    depth[root] = 0;
    const queue = [root];
    for (let h = 0; h < queue.length; h++) {
      const u = queue[h];
      for (const i of incident[u]) {
        const v = g.edges[i].from === u ? g.edges[i].to : g.edges[i].from;
        if (depth[v] !== -1) continue;
        depth[v] = depth[u] + 1;
        parent[v] = u;
        parentEdge[v] = i;
        queue.push(v);
      }
    }
  }
  const tree = new Set(parentEdge);
  const cycles: CycleStep[][] = [];
  g.edges.forEach((e, i) => {
    if (tree.has(i)) return;
    // Walk from the head up and from the tail up until the two walks meet.
    const up: CycleStep[] = [];
    const down: CycleStep[] = [];
    let a = e.to;
    let b = e.from;
    while (a !== b) {
      if (depth[a] >= depth[b]) {
        up.push({ edge: parentEdge[a], forward: g.edges[parentEdge[a]].from === a });
        a = parent[a];
      } else {
        down.push({ edge: parentEdge[b], forward: g.edges[parentEdge[b]].to === b });
        b = parent[b];
      }
    }
    cycles.push([{ edge: i, forward: true }, ...up, ...down.reverse()]);
  });
  return cycles;
}

/**
 * Fundamental cycles of a graph as edge lists (Wolfram `FindFundamentalCycles`).
 *
 * There is one cycle per edge outside a spanning forest, so `m - n + c` cycles for `m` edges, `n`
 * vertices and `c` components. They form a basis of the cycle space. A directed graph is read as
 * undirected. `cycleBasis` gives the cycles as vertex lists.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns Cycles as lists of `[from, to]` pairs in walking direction; a loop is `[[v, v]]`
 *
 * @example
 * findFundamentalCycles(cycleGraph(3)); // [[[1, 2], [2, 0], [0, 1]]]
 */
export function findFundamentalCycles(input: GraphInput): EdgePair[][] {
  const g = asGraphObject('findFundamentalCycles', input);
  return fundamentalCycleSteps(g).map((steps) =>
    steps.map(({ edge, forward }) => {
      const e = g.edges[edge];
      return forward ? [e.from, e.to] : [e.to, e.from];
    })
  );
}

/**
 * Edge-cycle matrix (Wolfram `EdgeCycleMatrix`): one row per fundamental cycle (in the order of
 * {@link findFundamentalCycles}) and one column per edge (in stored order).
 *
 * An entry is 1 when the cycle uses the edge. For a directed graph it is -1 when the cycle uses the
 * edge against its direction. The rows are a basis of the cycle space: for a directed graph
 * `incidenceMatrix(g)` times the transposed matrix is zero, and for an undirected graph it is zero
 * modulo 2.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `(m - n + c) x m` matrix; `[]` for a forest
 */
export function edgeCycleMatrix(input: GraphInput): number[][] {
  const g = asGraphObject('edgeCycleMatrix', input);
  return fundamentalCycleSteps(g).map((steps) => {
    const row = new Array<number>(g.edges.length).fill(0);
    for (const { edge, forward } of steps) row[edge] = g.directed && !forward ? -1 : 1;
    return row;
  });
}

// ---------------------------------------------------------------------------
// Rank polynomial by a transfer over vertex partitions
// ---------------------------------------------------------------------------

/** Options for {@link tuttePolynomial} and {@link flowPolynomial}. */
export interface GraphPolynomialOptions {
  /**
   * Largest number of vertex partitions that the computation may keep at once (default `200_000`).
   * It grows with the width of the graph, not with its number of edges.
   */
  readonly maxStates?: number;
}

/**
 * `counts[r][s]`: the number of edge subsets with rank `r` and nullity `s`.
 *
 * The edges are added one at a time. The state is the partition of the active vertices (those with
 * both processed and unprocessed edges) into connected blocks, so subsets that behave alike are
 * counted together.
 */
function rankNullityCounts(fn: string, g: Graph, maxStates: number): bigint[][] {
  const order = eliminationOrder(g);
  const lastUse = new Map<number, number>();
  order.forEach((i, t) => {
    lastUse.set(g.edges[i].from, t);
    lastUse.set(g.edges[i].to, t);
  });
  let active: number[] = [];
  /** Key: block number of each active vertex. Value: `counts[r][s]`. */
  let states = new Map<string, bigint[][]>([['', [[1n]]]]);
  order.forEach((i, t) => {
    const e = g.edges[i];
    for (const v of [e.from, e.to]) {
      if (active.includes(v)) continue;
      const extended = new Map<string, bigint[][]>();
      for (const [key, counts] of states) {
        const blocks = parseBlocks(key);
        extended.set([...blocks, Math.max(-1, ...blocks) + 1].join(), counts);
      }
      active.push(v);
      states = extended;
    }
    const a = active.indexOf(e.from);
    const b = active.indexOf(e.to);
    const kept = active.filter((v) => lastUse.get(v)! > t);
    const keptAt = kept.map((v) => active.indexOf(v));
    const next = new Map<string, bigint[][]>();
    const add = (blocks: readonly number[], counts: bigint[][], dr: number, ds: number): void => {
      // Renumber the blocks in order of appearance.
      const names = new Map<number, number>();
      const key = keptAt
        .map((at) => {
          const block = blocks[at];
          let name = names.get(block);
          if (name === undefined) names.set(block, (name = names.size));
          return name;
        })
        .join();
      let target = next.get(key);
      if (target === undefined) next.set(key, (target = []));
      counts.forEach((row, r) => {
        const into = (target[r + dr] ??= []);
        row.forEach((c, s) => {
          into[s + ds] = (into[s + ds] ?? 0n) + c;
        });
      });
    };
    for (const [key, counts] of states) {
      const blocks = parseBlocks(key);
      add(blocks, counts, 0, 0);
      if (blocks[a] === blocks[b]) add(blocks, counts, 0, 1);
      else
        add(
          blocks.map((x) => (x === blocks[b] ? blocks[a] : x)),
          counts,
          1,
          0
        );
    }
    if (next.size > maxStates) {
      throw new RangeError(`${fn}: more than ${maxStates} states; pass a larger maxStates`);
    }
    active = kept;
    states = next;
  });
  return states.get('')!;
}

const parseBlocks = (key: string): number[] => (key === '' ? [] : key.split(',').map(Number));

/** Edges ordered so that few vertices are active at a time: finish the cheapest vertex next. */
function eliminationOrder(g: Graph): number[] {
  const left = new Set(g.edges.keys());
  const active = new Set<number>();
  const order: number[] = [];
  while (left.size > 0) {
    const open = new Map<number, Set<number>>();
    for (const i of left) {
      const { from, to } = g.edges[i];
      for (const [v, w] of [
        [from, to],
        [to, from],
      ]) {
        let set = open.get(v);
        if (set === undefined) open.set(v, (set = new Set()));
        if (w !== v && !active.has(w)) set.add(w);
      }
    }
    let pick = -1;
    let pickCost = Infinity;
    for (const [v, fresh] of open) {
      if (active.size > 0 && !active.has(v)) continue;
      if (fresh.size < pickCost) {
        pick = v;
        pickCost = fresh.size;
      }
    }
    if (pick === -1) {
      active.clear();
      continue;
    }
    for (const i of left) {
      const { from, to } = g.edges[i];
      if (from !== pick && to !== pick) continue;
      order.push(i);
      left.delete(i);
      active.add(from).add(to);
    }
    active.delete(pick);
    for (const v of [...active]) {
      let used = false;
      for (const i of left) if (g.edges[i].from === v || g.edges[i].to === v) used = true;
      if (!used) active.delete(v);
    }
  }
  return order;
}

/** Coefficients of `(x - 1)^k`, ascending. */
function shiftedPower(k: number): bigint[] {
  let p = [1n];
  for (let i = 0; i < k; i++) {
    const q = new Array<bigint>(p.length + 1).fill(0n);
    p.forEach((c, j) => {
      q[j] -= c;
      q[j + 1] += c;
    });
    p = q;
  }
  return p;
}

function safeNumber(fn: string, value: bigint): number {
  const x = Number(value);
  if (!Number.isSafeInteger(x)) {
    throw new RangeError(`${fn}: a coefficient exceeds the exact integer range of a number`);
  }
  return x;
}

/** Exact coefficients `t[i][j]` of `x^i y^j`. */
function tutteCoefficients(fn: string, g: Graph, options: GraphPolynomialOptions): bigint[][] {
  const maxStates = options.maxStates ?? 200_000;
  assertGraphPositiveInt(fn, 'maxStates', maxStates);
  const counts = rankNullityCounts(fn, g, maxStates);
  // T(x, y) = sum over edge subsets A of (x - 1)^(rank(E) - rank(A)) (y - 1)^nullity(A).
  const rank = counts.length - 1;
  const nullity = g.edges.length - rank;
  const xs = Array.from({ length: rank + 1 }, (_, i) => shiftedPower(i));
  const ys = Array.from({ length: nullity + 1 }, (_, i) => shiftedPower(i));
  const out = Array.from({ length: rank + 1 }, () => new Array<bigint>(nullity + 1).fill(0n));
  for (let r = 0; r <= rank; r++) {
    for (let s = 0; s <= nullity; s++) {
      const c = counts[r]?.[s];
      if (c === undefined || c === 0n) continue;
      xs[rank - r].forEach((px, i) => {
        ys[s].forEach((py, j) => {
          out[i][j] += c * px * py;
        });
      });
    }
  }
  return out;
}

/**
 * Tutte polynomial `T(x, y)` (Wolfram `TuttePolynomial`).
 *
 * It is the sum over all edge subsets `A` of `(x - 1)^(r(E) - r(A)) (y - 1)^(|A| - r(A))` with `r`
 * the rank (number of vertices minus number of components). For a connected graph `T(1, 1)` is the
 * number of spanning trees and `T(2, 1)` the number of forests; `T(2, 2)` is always `2^m`.
 * Direction and weights are ignored; loops and parallel edges count.
 *
 * The computation is exact. Its cost grows with the width of the graph, so long narrow graphs are
 * easy and dense graphs with more than about 12 vertices are not.
 *
 * @param input - Graph object or square adjacency matrix
 * @param x - Optional value of `x` (give both or none)
 * @param y - Optional value of `y`
 * @param options - Limit of the computation
 * @returns The coefficient matrix `t`, where `t[i][j]` is the coefficient of `x^i y^j`, or the value
 *   at `(x, y)`
 * @throws RangeError if the computation exceeds `maxStates`, or a coefficient is not a safe integer
 *
 * @example
 * tuttePolynomial(cycleGraph(3)); // [[0, 1], [1, 0], [1, 0]], that is x^2 + x + y
 * tuttePolynomial(cycleGraph(3), 1, 1); // 3 spanning trees
 */
export function tuttePolynomial(input: GraphInput, options?: GraphPolynomialOptions): number[][];
export function tuttePolynomial(
  input: GraphInput,
  x: number,
  y: number,
  options?: GraphPolynomialOptions
): number;
export function tuttePolynomial(
  input: GraphInput,
  x?: number | GraphPolynomialOptions,
  y?: number,
  options?: GraphPolynomialOptions
): number[][] | number {
  const fn = 'tuttePolynomial';
  const g = asGraphObject(fn, input);
  if (typeof x !== 'number') {
    if (y !== undefined) throw new TypeError(`${fn}: x must be a number`);
    return tutteCoefficients(fn, g, x ?? {}).map((row) => row.map((c) => safeNumber(fn, c)));
  }
  if (y === undefined) throw new TypeError(`${fn}: give both x and y`);
  assertGraphFiniteNumber(fn, 'x', x);
  assertGraphFiniteNumber(fn, 'y', y);
  const rows = tutteCoefficients(fn, g, options ?? {}).map((row) => evaluateAscending(row, y));
  return rows.reduceRight((acc, c) => acc * x + c, 0);
}

/** Horner value of an integer polynomial, exact when the argument is an integer. */
function evaluateAscending(coefficients: readonly bigint[], at: number): number {
  if (Number.isSafeInteger(at)) {
    const x = BigInt(at);
    return Number(coefficients.reduceRight((acc, c) => acc * x + c, 0n));
  }
  return coefficients.reduceRight((acc, c) => acc * at + Number(c), 0);
}

/**
 * Flow polynomial (Wolfram `FlowPolynomial`): its value at an integer `k >= 1` is the number of
 * nowhere-zero flows modulo `k`, that is, assignments of `1..k - 1` to the edges (in any fixed
 * orientation) for which inflow equals outflow modulo `k` at every vertex.
 *
 * It equals `(-1)^(m - n + c) T(0, 1 - k)` with the Tutte polynomial `T`. It is zero for a graph
 * with a bridge and 1 for a graph without edges.
 *
 * @param input - Graph object or square adjacency matrix. Direction and weights are ignored.
 * @param k - Optional argument
 * @param options - Limit of the computation
 * @returns Coefficients in ascending powers of `k` (as `chromaticPolynomial`), or the value at `k`
 * @throws RangeError if the computation exceeds `maxStates`, or a coefficient is not a safe integer
 *
 * @example
 * flowPolynomial(cycleGraph(5)); // [-1, 1], that is k - 1
 */
export function flowPolynomial(input: GraphInput, options?: GraphPolynomialOptions): number[];
export function flowPolynomial(
  input: GraphInput,
  k: number,
  options?: GraphPolynomialOptions
): number;
export function flowPolynomial(
  input: GraphInput,
  k?: number | GraphPolynomialOptions,
  options?: GraphPolynomialOptions
): number[] | number {
  const fn = 'flowPolynomial';
  const g = asGraphObject(fn, input);
  const atPoint = typeof k === 'number';
  if (atPoint) assertGraphFiniteNumber(fn, 'k', k);
  const table = tutteCoefficients(fn, g, (atPoint ? options : k) ?? {});
  const row = table[0];
  // Substitute y = 1 - k and multiply by the sign of the nullity.
  const nullity = row.length - 1;
  const sign = nullity % 2 === 0 ? 1n : -1n;
  const out = new Array<bigint>(nullity + 1).fill(0n);
  row.forEach((c, j) => {
    const flip = j % 2 === 0 ? 1n : -1n;
    shiftedPower(j).forEach((p, i) => {
      out[i] += sign * c * flip * p;
    });
  });
  if (atPoint) return evaluateAscending(out, k);
  let degree = out.length - 1;
  while (degree > 0 && out[degree] === 0n) degree--;
  return out.slice(0, degree + 1).map((c) => safeNumber(fn, c));
}
