/**
 * Automorphism group of a graph (#1660) and the transitivity predicates built on it (#1660, #1661).
 *
 * @packageDocumentation
 */

import { permutationCycles } from '../../combinatorics/permutations.js';
import type { PermutationGroup } from '../../combinatorics/permutation-groups.js';
import type { Graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import type { CombinatorialSearchOptions } from '../parity-1659/paths-cycles-covers.js';
import type { GraphInput } from '../parity-1659/types.js';
import { resolveMaxSteps, searchBudget } from './graph-internals.js';

/** Number of edges from a vertex to each neighbour, forward and backward. */
interface MultiplicityLists {
  readonly forward: readonly ReadonlyMap<number, number>[];
  readonly backward: readonly ReadonlyMap<number, number>[];
}

function multiplicities(g: Graph): MultiplicityLists {
  const make = (): Map<number, number>[] => g.nodes.map(() => new Map<number, number>());
  const forward = make();
  const backward = g.directed ? make() : forward;
  const bump = (map: Map<number, number>, v: number): void => {
    map.set(v, (map.get(v) ?? 0) + 1);
  };
  for (const e of g.edges) {
    bump(forward[e.from], e.to);
    if (g.directed) bump(backward[e.to], e.from);
    else if (e.from !== e.to) bump(forward[e.to], e.from);
  }
  return { forward, backward };
}

function vertexSignature(color: ArrayLike<number>, lists: MultiplicityLists, v: number): string {
  const part = (map: ReadonlyMap<number, number>): string =>
    [...map]
      .map(([w, count]) => color[w] * 65536 + Math.min(count, 65535))
      .sort((a, b) => a - b)
      .join();
  return `${color[v]}|${part(lists.forward[v])}|${part(lists.backward[v])}`;
}

/**
 * Colour refinement of two colourings of the same graph with shared colour names, until both are
 * equitable. `false` when their colour counts differ, so no automorphism maps one to the other.
 */
function refineTogether(lists: MultiplicityLists, a: Int32Array, b: Int32Array): boolean {
  const n = a.length;
  let colors = new Set(a).size;
  for (;;) {
    const names = new Map<string, number>();
    const balance: number[] = [];
    const nextA = new Int32Array(n);
    const nextB = new Int32Array(n);
    const rename = (source: Int32Array, target: Int32Array, step: number): void => {
      for (let v = 0; v < n; v++) {
        const key = vertexSignature(source, lists, v);
        let name = names.get(key);
        if (name === undefined) {
          name = names.size;
          names.set(key, name);
          balance.push(0);
        }
        balance[name] += step;
        target[v] = name;
      }
    };
    rename(a, nextA, 1);
    rename(b, nextB, -1);
    if (balance.some((x) => x !== 0)) return false;
    a.set(nextA);
    b.set(nextB);
    if (names.size === colors) return true;
    colors = names.size;
  }
}

/** Find an automorphism that respects the two colourings, or `null`. */
function findAutomorphism(
  lists: MultiplicityLists,
  a: Int32Array,
  b: Int32Array,
  spend: () => void
): number[] | null {
  spend();
  if (!refineTogether(lists, a, b)) return null;
  const n = a.length;
  const cells = new Map<number, number[]>();
  for (let v = 0; v < n; v++) {
    const cell = cells.get(a[v]);
    if (cell === undefined) cells.set(a[v], [v]);
    else cell.push(v);
  }
  let smallest: number[] | null = null;
  for (const cell of cells.values()) {
    if (cell.length > 1 && (smallest === null || cell.length < smallest.length)) smallest = cell;
  }
  if (smallest === null) {
    // Both colourings are discrete and equitable, so the colour match is an automorphism.
    const at = new Int32Array(n);
    for (let v = 0; v < n; v++) at[b[v]] = v;
    return Array.from(a, (c) => at[c]);
  }
  const v = smallest[0];
  const color = a[v];
  for (let w = 0; w < n; w++) {
    if (b[w] !== color) continue;
    const nextA = a.slice();
    const nextB = b.slice();
    nextA[v] = n;
    nextB[w] = n;
    const found = findAutomorphism(lists, nextA, nextB, spend);
    if (found !== null) return found;
  }
  return null;
}

/** Orbit label (smallest member) of each point under permutations. */
function orbitLabels(points: number, generators: readonly (readonly number[])[]): Int32Array {
  const label = new Int32Array(points).fill(-1);
  for (let s = 0; s < points; s++) {
    if (label[s] !== -1) continue;
    label[s] = s;
    const stack = [s];
    while (stack.length > 0) {
      const v = stack.pop()!;
      for (const p of generators) {
        if (label[p[v]] === -1) {
          label[p[v]] = s;
          stack.push(p[v]);
        }
      }
    }
  }
  return label;
}

/**
 * Generators (in image form) and the order of the automorphism group, by a stabilizer chain: for
 * every vertex `i`, find for each possible image `j` one automorphism that fixes `0..i - 1`. The
 * order is the product of the orbit sizes (orbit-stabilizer theorem).
 */
function automorphismGenerators(
  fn: string,
  g: Graph,
  options: CombinatorialSearchOptions
): { generators: number[][]; order: bigint } {
  const n = g.nodes.length;
  const lists = multiplicities(g);
  const spend = searchBudget(fn, resolveMaxSteps(fn, options));
  const generators: number[][] = [];
  let order = 1n;
  for (let i = n - 1; i >= 0; i--) {
    const base = new Int32Array(n);
    for (let v = 0; v < i; v++) base[v] = v + 1;
    const colors = base.slice();
    refineTogether(lists, colors, base.slice());
    const failed: number[] = [];
    for (let j = i + 1; j < n; j++) {
      if (colors[j] !== colors[i]) continue;
      const orbit = orbitLabels(n, generators);
      if (orbit[j] === orbit[i] || failed.some((x) => orbit[x] === orbit[j])) continue;
      const a = colors.slice();
      const b = colors.slice();
      a[i] = n;
      b[j] = n;
      const found = findAutomorphism(lists, a, b, spend);
      if (found === null) failed.push(j);
      else generators.push(found);
    }
    const orbit = orbitLabels(n, generators);
    order *= BigInt(orbit.filter((x) => x === orbit[i]).length);
  }
  return { generators, order };
}

/**
 * Automorphism group of a graph: the vertex permutations that keep all adjacencies (Wolfram
 * `GraphAutomorphismGroup`). Direction, loops and edge multiplicities count; weights and names do
 * not.
 *
 * The result works with the permutation group functions: `groupOrder`, `groupOrbits`,
 * `groupElements` and the others.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Search budget
 * @returns Permutation group on the points `0..n - 1`
 * @throws RangeError if the search exceeds `maxSteps`
 *
 * @example
 * groupOrder(graphAutomorphismGroup(petersenGraph())); // 120n
 */
export function graphAutomorphismGroup(
  input: GraphInput,
  options: CombinatorialSearchOptions = {}
): PermutationGroup {
  const fn = 'graphAutomorphismGroup';
  const g = asGraphObject(fn, input);
  const { generators, order } = automorphismGenerators(fn, g, options);
  return {
    type: 'PermutationGroup',
    degree: g.nodes.length,
    generators: generators.map((p) => permutationCycles(p)),
    knownOrder: order,
  };
}

/**
 * Test whether every vertex can be mapped to every other vertex by an automorphism (Wolfram
 * `VertexTransitiveGraphQ`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Search budget
 * @returns `true` for a vertex-transitive graph; also for a graph with fewer than two vertices
 * @throws RangeError if the search exceeds `maxSteps`
 */
export function isVertexTransitiveGraph(
  input: GraphInput,
  options: CombinatorialSearchOptions = {}
): boolean {
  const fn = 'isVertexTransitiveGraph';
  const g = asGraphObject(fn, input);
  const n = g.nodes.length;
  if (n < 2) return true;
  const outdeg = g.outDegree();
  const indeg = g.inDegree();
  if (outdeg.some((d) => d !== outdeg[0]) || indeg.some((d) => d !== indeg[0])) return false;
  const { generators } = automorphismGenerators(fn, g, options);
  return orbitLabels(n, generators).every((x) => x === 0);
}

/**
 * Test whether every edge can be mapped to every other edge by an automorphism (Wolfram
 * `EdgeTransitiveGraphQ`). In an undirected graph an edge may be mapped with its ends swapped.
 *
 * @param input - Graph object or square adjacency matrix. Parallel edges count as equivalent.
 * @param options - Search budget
 * @returns `true` for an edge-transitive graph; also for a graph with fewer than two edges
 * @throws RangeError if the search exceeds `maxSteps`
 */
export function isEdgeTransitiveGraph(
  input: GraphInput,
  options: CombinatorialSearchOptions = {}
): boolean {
  const fn = 'isEdgeTransitiveGraph';
  const g = asGraphObject(fn, input);
  const n = g.nodes.length;
  const pairs = [...new Set(g.edges.map((e) => e.from * n + e.to))];
  if (pairs.length < 2) return true;
  const index = new Map(pairs.map((key, i) => [key, i]));
  const { generators } = automorphismGenerators(fn, g, options);
  const onEdges = generators.map((p) =>
    pairs.map((key) => {
      const u = p[Math.floor(key / n)];
      const v = p[key % n];
      return index.get(g.directed || u <= v ? u * n + v : v * n + u)!;
    })
  );
  return orbitLabels(pairs.length, onEdges).every((x) => x === 0);
}
