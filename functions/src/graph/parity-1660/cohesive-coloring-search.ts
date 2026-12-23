/**
 * Cohesive vertex sets (k-plex, k-club, k-clan) and exact chromatic numbers (#1660, #1661).
 *
 * These problems are NP-hard. The searches are exact and stop with a `RangeError` at their step
 * budget.
 *
 * @packageDocumentation
 */

import { Graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import { isBipartiteGraph } from '../parity-1659/structural-measures.js';
import { type CombinatorialSearchOptions } from '../parity-1659/paths-cycles-covers.js';
import { assertGraphPositiveInt, type GraphInput } from '../parity-1659/types.js';
import { lineGraph } from './graph-combinators.js';
import {
  compareLexicographic,
  reachFrom,
  resolveMaxSteps,
  searchBudget,
  simpleNeighborSets,
} from './graph-internals.js';

/** Vertices by descending degree, then ascending index. */
function byDegree(links: readonly ReadonlySet<number>[]): number[] {
  return links.map((_, v) => v).sort((a, b) => links[b].size - links[a].size || a - b);
}

/**
 * Largest `k`-plex: a vertex set `S` in which every vertex is adjacent to at least `|S| - k`
 * vertices of `S` (Wolfram `FindKPlex`). A 1-plex is a clique. Direction, loops and parallel edges
 * are ignored.
 *
 * @param input - Graph object or square adjacency matrix
 * @param k - Positive integer
 * @param options - Search budget
 * @returns Ascending vertices of one largest `k`-plex
 * @throws RangeError if the search exceeds `maxSteps`
 */
export function findKPlex(
  input: GraphInput,
  k: number,
  options: CombinatorialSearchOptions = {}
): number[] {
  const fn = 'findKPlex';
  const g = asGraphObject(fn, input);
  assertGraphPositiveInt(fn, 'k', k);
  const links = simpleNeighborSets(g);
  const spend = searchBudget(fn, resolveMaxSteps(fn, options));
  let best: number[] = [];
  const chosen: number[] = [];
  // missing[v]: chosen vertices that v is not adjacent to, v itself not counted.
  const missing = new Int32Array(g.nodes.length);
  const visit = (candidates: readonly number[]): void => {
    spend();
    if (chosen.length > best.length) best = chosen.slice();
    // A chosen vertex tolerates k - 1 - missing more non-neighbours.
    let bound = chosen.length + candidates.length;
    for (const u of chosen) {
      let near = 0;
      for (const v of candidates) if (links[u].has(v)) near++;
      bound = Math.min(bound, chosen.length + near + (k - 1 - missing[u]));
    }
    if (bound <= best.length) return;
    for (let i = 0; i < candidates.length; i++) {
      if (chosen.length + candidates.length - i <= best.length) return;
      const v = candidates[i];
      const apart = chosen.filter((u) => !links[v].has(u));
      for (const u of apart) missing[u]++;
      missing[v] = apart.length;
      chosen.push(v);
      const full = chosen.filter((u) => missing[u] === k - 1);
      visit(
        candidates.slice(i + 1).filter((w) => {
          let away = 0;
          for (const u of chosen) if (!links[w].has(u)) away++;
          return away <= k - 1 && full.every((u) => links[u].has(w));
        })
      );
      chosen.pop();
      for (const u of apart) missing[u]--;
    }
  };
  visit(byDegree(links));
  return best.sort((a, b) => a - b);
}

function restrictedSets(
  links: readonly ReadonlySet<number>[],
  inside: ReadonlySet<number>
): ReadonlySet<number>[] {
  return links.map((set, v) =>
    inside.has(v) ? new Set([...set].filter((w) => inside.has(w))) : new Set<number>()
  );
}

/**
 * Largest `k`-club: a vertex set whose induced subgraph has diameter at most `k` (Wolfram
 * `FindKClub`). A 1-club is a clique. Direction, loops and weights are ignored.
 *
 * @param input - Graph object or square adjacency matrix
 * @param k - Positive integer
 * @param options - Search budget
 * @returns Ascending vertices of one largest `k`-club
 * @throws RangeError if the search exceeds `maxSteps`
 */
export function findKClub(
  input: GraphInput,
  k: number,
  options: CombinatorialSearchOptions = {}
): number[] {
  const fn = 'findKClub';
  const g = asGraphObject(fn, input);
  assertGraphPositiveInt(fn, 'k', k);
  const links = simpleNeighborSets(g);
  const n = g.nodes.length;
  if (n === 0) return [];
  const spend = searchBudget(fn, resolveMaxSteps(fn, options));
  // Every vertex with its neighbours is a k-club when k >= 2.
  let best: number[] = [0];
  if (k >= 2) for (const v of byDegree(links).slice(0, 1)) best = [v, ...links[v]];
  const tried = new Set<string>();
  const visit = (inside: ReadonlySet<number>): void => {
    spend();
    if (inside.size <= best.length) return;
    const key = [...inside].sort((a, b) => a - b).join();
    if (tried.has(key)) return;
    tried.add(key);
    // Distances only grow when vertices leave, so one vertex of every far pair has to go.
    const inner = restrictedSets(links, inside);
    const near = new Map<number, Map<number, number>>();
    for (const v of inside) near.set(v, reachFrom(inner, [v], k));
    const far = [...inside].map((v) => [v, inside.size - near.get(v)!.size] as const);
    const [worst, count] = far.reduce((a, b) => (b[1] > a[1] ? b : a));
    if (count === 0) {
      best = [...inside];
      return;
    }
    // Either `worst` goes, or it stays and everything far from it goes.
    const reach = near.get(worst)!;
    visit(new Set([...inside].filter((v) => reach.has(v))));
    visit(new Set([...inside].filter((v) => v !== worst)));
  };
  visit(new Set(links.keys()));
  return best.sort((a, b) => a - b);
}

/** Every maximal clique of a neighbour structure (Bron and Kerbosch with pivoting). */
function maximalCliques(links: readonly ReadonlySet<number>[], spend: () => void): number[][] {
  const out: number[][] = [];
  const visit = (chosen: number[], open: number[], closed: number[]): void => {
    spend();
    if (open.length === 0 && closed.length === 0) {
      out.push(chosen.slice().sort((a, b) => a - b));
      return;
    }
    let pivot = -1;
    let most = -1;
    for (const u of [...open, ...closed]) {
      const covered = open.reduce((acc, v) => acc + (links[u].has(v) ? 1 : 0), 0);
      if (covered > most) {
        pivot = u;
        most = covered;
      }
    }
    const skip = links[pivot];
    const left = open.slice();
    const done = closed.slice();
    for (const v of open) {
      if (skip.has(v)) continue;
      visit(
        [...chosen, v],
        left.filter((w) => links[v].has(w)),
        done.filter((w) => links[v].has(w))
      );
      left.splice(left.indexOf(v), 1);
      done.push(v);
    }
  };
  visit(
    [],
    links.map((_, v) => v),
    []
  );
  return out;
}

/**
 * Largest `k`-clan: a maximal set of vertices at distance at most `k` from each other in the graph
 * (a `k`-clique) whose induced subgraph also has diameter at most `k` (Wolfram `FindKClan`).
 * Direction, loops and weights are ignored.
 *
 * @param input - Graph object or square adjacency matrix
 * @param k - Positive integer
 * @param options - Search budget
 * @returns Ascending vertices of one largest `k`-clan, or `[]` when no `k`-clique is a `k`-clan
 * @throws RangeError if the search exceeds `maxSteps`
 */
export function findKClan(
  input: GraphInput,
  k: number,
  options: CombinatorialSearchOptions = {}
): number[] {
  const fn = 'findKClan';
  const g = asGraphObject(fn, input);
  assertGraphPositiveInt(fn, 'k', k);
  if (g.nodes.length === 0) return [];
  const links = simpleNeighborSets(g);
  const near = links.map((_, v) => {
    const set = new Set(reachFrom(links, [v], k).keys());
    set.delete(v);
    return set;
  });
  const spend = searchBudget(fn, resolveMaxSteps(fn, options));
  const cliques = maximalCliques(near, spend).sort(
    (a, b) => b.length - a.length || compareLexicographic(a, b)
  );
  for (const set of cliques) {
    const inside = new Set(set);
    const inner = restrictedSets(links, inside);
    if (set.every((v) => reachFrom(inner, [v], k).size === set.length)) return set;
  }
  return [];
}

// ---------------------------------------------------------------------------
// Chromatic numbers
// ---------------------------------------------------------------------------

/** A clique found greedily from each vertex: a lower bound of the chromatic number. */
function greedyClique(links: readonly ReadonlySet<number>[]): number[] {
  let best: number[] = [];
  const order = byDegree(links);
  for (const v of order) {
    const clique = [v];
    for (const w of order) if (clique.every((u) => links[u].has(w))) clique.push(w);
    if (clique.length > best.length) best = clique;
  }
  return best;
}

/** `true` when the vertices can be colored with `colors` colors. DSATUR backtracking. */
function isColorable(
  links: readonly ReadonlySet<number>[],
  colors: number,
  clique: readonly number[],
  spend: () => void
): boolean {
  const n = links.length;
  if (clique.length > colors) return false;
  const color = new Int32Array(n).fill(-1);
  const blocked = Array.from({ length: n }, () => new Int32Array(colors));
  const saturation = new Int32Array(n);
  const paint = (v: number, c: number): void => {
    color[v] = c;
    for (const w of links[v]) if (blocked[w][c]++ === 0) saturation[w]++;
  };
  const unpaint = (v: number): void => {
    const c = color[v];
    color[v] = -1;
    for (const w of links[v]) if (--blocked[w][c] === 0) saturation[w]--;
  };
  clique.forEach((v, c) => paint(v, c));
  const visit = (left: number, used: number): boolean => {
    spend();
    if (left === 0) return true;
    let pick = -1;
    for (let v = 0; v < n; v++) {
      if (color[v] !== -1) continue;
      if (
        pick === -1 ||
        saturation[v] > saturation[pick] ||
        (saturation[v] === saturation[pick] && links[v].size > links[pick].size)
      ) {
        pick = v;
      }
    }
    if (saturation[pick] >= colors) return false;
    // A color that is not in use yet is as good as any other unused one.
    for (let c = 0; c < Math.min(colors, used + 1); c++) {
      if (blocked[pick][c] > 0) continue;
      paint(pick, c);
      if (visit(left - 1, Math.max(used, c + 1))) return true;
      unpaint(pick);
    }
    return false;
  };
  return visit(n - clique.length, clique.length);
}

function chromaticNumberFrom(
  links: readonly ReadonlySet<number>[],
  lower: number,
  spend: () => void
): number {
  if (links.length === 0) return 0;
  const clique = greedyClique(links);
  let colors = Math.max(lower, clique.length);
  while (!isColorable(links, colors, clique, spend)) colors++;
  return colors;
}

/**
 * Chromatic number: the fewest colors with which adjacent vertices get different colors (Wolfram
 * `VertexChromaticNumber`). `graphColoring` gives a fast greedy coloring, which is only an upper
 * bound.
 *
 * @param input - Graph object or square adjacency matrix. Direction and parallel edges are ignored.
 * @param options - Search budget
 * @returns The chromatic number; 0 for the graph without vertices
 * @throws RangeError if a vertex has a loop (no coloring exists), or the search exceeds `maxSteps`
 *
 * @example
 * vertexChromaticNumber(cycleGraph(5)); // 3
 */
export function vertexChromaticNumber(
  input: GraphInput,
  options: CombinatorialSearchOptions = {}
): number {
  const fn = 'vertexChromaticNumber';
  const g = asGraphObject(fn, input);
  if (g.edges.some((e) => e.from === e.to)) {
    throw new RangeError(`${fn}: a graph with a loop has no vertex coloring`);
  }
  return chromaticNumberFrom(
    simpleNeighborSets(g),
    1,
    searchBudget(fn, resolveMaxSteps(fn, options))
  );
}

/**
 * Edge chromatic number, also called chromatic index: the fewest colors with which edges that
 * share a vertex get different colors (Wolfram `EdgeChromaticNumber`).
 *
 * A simple graph with largest degree `D` needs `D` or `D + 1` colors (Vizing), and a bipartite graph
 * needs `D` (Kőnig). Parallel edges need different colors. Loops and direction are ignored.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Search budget
 * @returns The edge chromatic number; 0 for a graph without edges
 * @throws RangeError if the search exceeds `maxSteps`
 *
 * @example
 * edgeChromaticNumber(petersenGraph()); // 4
 */
export function edgeChromaticNumber(
  input: GraphInput,
  options: CombinatorialSearchOptions = {}
): number {
  const fn = 'edgeChromaticNumber';
  const spend = searchBudget(fn, resolveMaxSteps(fn, options));
  const source = asGraphObject(fn, input);
  const g = new Graph(
    source.nodes,
    source.edges.filter((e) => e.from !== e.to).map((e) => ({ ...e, weight: 1 })),
    false
  );
  const m = g.edges.length;
  if (m === 0) return 0;
  const degree = Math.max(...g.degree());
  if (isBipartiteGraph(g)) return degree;
  // A color class is a matching, so it has at most floor(n / 2) edges.
  const active = g.degree().filter((d) => d > 0).length;
  const lower = Math.max(degree, Math.ceil(m / Math.floor(active / 2)));
  if (!g.isMultigraph() && lower > degree) return degree + 1;
  return chromaticNumberFrom(simpleNeighborSets(lineGraph(g)), lower, spend);
}
