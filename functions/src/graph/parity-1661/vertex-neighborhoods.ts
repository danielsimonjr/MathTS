/**
 * Components and neighbourhoods of vertices, and vertex similarities (#1661).
 *
 * @packageDocumentation
 */

import type { Graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import {
  assertGraphNonNegativeInt,
  resolveNodeIndex,
  type GraphInput,
  type GraphNodeRef,
} from '../parity-1659/types.js';
import {
  isWeaklyConnectedObject,
  predecessorSets,
  reachFrom,
  resolveVertexList,
  simpleNeighborSets,
  sortGroups,
  successorSets,
} from '../parity-1660/graph-internals.js';

/** Largest distance in edges, or `[k]` for the vertices at exactly distance `k`. */
export type NeighborhoodDistance = number | readonly [number];

function within(
  fn: string,
  g: Graph,
  next: readonly ReadonlySet<number>[],
  vertices: GraphNodeRef | readonly GraphNodeRef[],
  distance: NeighborhoodDistance
): number[] {
  const exact = typeof distance !== 'number';
  const limit = exact ? distance[0] : distance;
  if (limit !== Infinity) assertGraphNonNegativeInt(fn, 'distance', limit);
  const depth = reachFrom(next, resolveVertexList(fn, g, vertices), limit);
  return [...depth]
    .filter(([, d]) => !exact || d === limit)
    .map(([v]) => v)
    .sort((a, b) => a - b);
}

/**
 * Vertices in the weakly connected component of the given vertices (Wolfram `VertexComponent`).
 * Direction is ignored.
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertices - One vertex or a list of vertices
 * @param distance - Only vertices up to this distance, or `[k]` for exactly distance `k`
 * @returns Ascending vertex indices, the given vertices included
 */
export function vertexComponent(
  input: GraphInput,
  vertices: GraphNodeRef | readonly GraphNodeRef[],
  distance: NeighborhoodDistance = Infinity
): number[] {
  const g = asGraphObject('vertexComponent', input);
  return within('vertexComponent', g, simpleNeighborSets(g), vertices, distance);
}

/**
 * Vertices from which the given vertices can be reached (Wolfram `VertexInComponent`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertices - One vertex or a list of vertices
 * @param distance - Only vertices up to this distance, or `[k]` for exactly distance `k`
 * @returns Ascending vertex indices, the given vertices included
 */
export function vertexInComponent(
  input: GraphInput,
  vertices: GraphNodeRef | readonly GraphNodeRef[],
  distance: NeighborhoodDistance = Infinity
): number[] {
  const g = asGraphObject('vertexInComponent', input);
  return within('vertexInComponent', g, predecessorSets(g), vertices, distance);
}

/**
 * Vertices that can be reached from the given vertices (Wolfram `VertexOutComponent`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertices - One vertex or a list of vertices
 * @param distance - Only vertices up to this distance, or `[k]` for exactly distance `k`
 * @returns Ascending vertex indices, the given vertices included
 */
export function vertexOutComponent(
  input: GraphInput,
  vertices: GraphNodeRef | readonly GraphNodeRef[],
  distance: NeighborhoodDistance = Infinity
): number[] {
  const g = asGraphObject('vertexOutComponent', input);
  return within('vertexOutComponent', g, successorSets(g), vertices, distance);
}

/**
 * Subgraph on the vertices of {@link vertexInComponent} (Wolfram `VertexInComponentGraph`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertices - One vertex or a list of vertices
 * @param distance - Only vertices up to this distance, or `[k]` for exactly distance `k`
 * @returns The induced subgraph
 */
export function vertexInComponentGraph(
  input: GraphInput,
  vertices: GraphNodeRef | readonly GraphNodeRef[],
  distance: NeighborhoodDistance = Infinity
): Graph {
  const g = asGraphObject('vertexInComponentGraph', input);
  return g.subgraph(vertexInComponent(g, vertices, distance));
}

/**
 * Subgraph on the vertices of {@link vertexOutComponent} (Wolfram `VertexOutComponentGraph`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertices - One vertex or a list of vertices
 * @param distance - Only vertices up to this distance, or `[k]` for exactly distance `k`
 * @returns The induced subgraph
 */
export function vertexOutComponentGraph(
  input: GraphInput,
  vertices: GraphNodeRef | readonly GraphNodeRef[],
  distance: NeighborhoodDistance = Infinity
): Graph {
  const g = asGraphObject('vertexOutComponentGraph', input);
  return g.subgraph(vertexOutComponent(g, vertices, distance));
}

/**
 * Neighbourhood graph (Wolfram `NeighborhoodGraph`): the subgraph on the vertices up to a distance
 * from the given vertices. Direction is ignored for the distance and kept in the result.
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertices - One vertex or a list of vertices
 * @param distance - Largest distance in edges (default 1), or `[k]` for exactly distance `k`
 * @returns The induced subgraph
 */
export function neighborhoodGraph(
  input: GraphInput,
  vertices: GraphNodeRef | readonly GraphNodeRef[],
  distance: NeighborhoodDistance = 1
): Graph {
  const g = asGraphObject('neighborhoodGraph', input);
  return g.subgraph(within('neighborhoodGraph', g, simpleNeighborSets(g), vertices, distance));
}

/**
 * Weakly connected components as graphs (Wolfram `WeaklyConnectedGraphComponents`).
 * `connectedGraphComponents` gives the strongly connected components of a directed graph.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns Induced subgraphs, largest first
 */
export function weaklyConnectedGraphComponents(input: GraphInput): Graph[] {
  const g = asGraphObject('weaklyConnectedGraphComponents', input);
  const links = simpleNeighborSets(g);
  const seen = new Set<number>();
  const groups: number[][] = [];
  for (const { id } of g.nodes) {
    if (seen.has(id)) continue;
    const members = [...reachFrom(links, [id]).keys()];
    for (const v of members) seen.add(v);
    groups.push(members);
  }
  return sortGroups(groups).map((members) => g.subgraph(members));
}

/**
 * Test whether the underlying undirected graph is connected (Wolfram `WeaklyConnectedGraphQ`).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` for a weakly connected graph; `false` for the graph without vertices
 */
export function isWeaklyConnectedGraph(input: GraphInput): boolean {
  return isWeaklyConnectedObject(asGraphObject('isWeaklyConnectedGraph', input));
}

// ---------------------------------------------------------------------------
// Similarities
// ---------------------------------------------------------------------------

/** Evaluate a symmetric measure for all pairs, one vertex or one pair. */
function similarity(
  fn: string,
  g: Graph,
  u: GraphNodeRef | undefined,
  v: GraphNodeRef | undefined,
  measure: (a: number, b: number) => number
): number[][] | number[] | number {
  const all = g.nodes.map((node) => node.id);
  if (u === undefined) return all.map((a) => all.map((b) => measure(a, b)));
  const a = resolveNodeIndex(fn, g, u);
  if (v === undefined) return all.map((b) => measure(a, b));
  return measure(a, resolveNodeIndex(fn, g, v));
}

function commonNeighbors(a: ReadonlySet<number>, b: ReadonlySet<number>): number {
  let common = 0;
  for (const x of a) if (b.has(x)) common++;
  return common;
}

/**
 * Jaccard similarity of vertices (Wolfram `VertexJaccardSimilarity`): the number of common
 * neighbours over the number of vertices that are a neighbour of either. Direction, loops and
 * parallel edges are ignored.
 *
 * @param input - Graph object or square adjacency matrix
 * @param u - Optional vertex
 * @param v - Optional second vertex
 * @returns The similarity of `u` and `v`, of `u` with every vertex, or the matrix of all pairs;
 *   0 when neither vertex has a neighbour
 */
export function vertexJaccardSimilarity(input: GraphInput): number[][];
export function vertexJaccardSimilarity(input: GraphInput, u: GraphNodeRef): number[];
export function vertexJaccardSimilarity(
  input: GraphInput,
  u: GraphNodeRef,
  v: GraphNodeRef
): number;
export function vertexJaccardSimilarity(
  input: GraphInput,
  u?: GraphNodeRef,
  v?: GraphNodeRef
): number[][] | number[] | number {
  const fn = 'vertexJaccardSimilarity';
  const g = asGraphObject(fn, input);
  const links = simpleNeighborSets(g);
  return similarity(fn, g, u, v, (a, b) => {
    const common = commonNeighbors(links[a], links[b]);
    const either = links[a].size + links[b].size - common;
    return either === 0 ? 0 : common / either;
  });
}

/**
 * Dice similarity of vertices (Wolfram `VertexDiceSimilarity`): twice the number of common
 * neighbours over the sum of the degrees. Direction, loops and parallel edges are ignored.
 *
 * @param input - Graph object or square adjacency matrix
 * @param u - Optional vertex
 * @param v - Optional second vertex
 * @returns The similarity of `u` and `v`, of `u` with every vertex, or the matrix of all pairs;
 *   0 when neither vertex has a neighbour
 */
export function vertexDiceSimilarity(input: GraphInput): number[][];
export function vertexDiceSimilarity(input: GraphInput, u: GraphNodeRef): number[];
export function vertexDiceSimilarity(input: GraphInput, u: GraphNodeRef, v: GraphNodeRef): number;
export function vertexDiceSimilarity(
  input: GraphInput,
  u?: GraphNodeRef,
  v?: GraphNodeRef
): number[][] | number[] | number {
  const fn = 'vertexDiceSimilarity';
  const g = asGraphObject(fn, input);
  const links = simpleNeighborSets(g);
  return similarity(fn, g, u, v, (a, b) => {
    const total = links[a].size + links[b].size;
    return total === 0 ? 0 : (2 * commonNeighbors(links[a], links[b])) / total;
  });
}

/** Rows of the unweighted adjacency matrix: edge multiplicities. */
function adjacencyRows(g: Graph): number[][] {
  return g.toAdjacency({ weighted: false });
}

/**
 * Cosine similarity of vertices (Wolfram `VertexCosineSimilarity`): the cosine of the angle
 * between their rows of the unweighted adjacency matrix. For a directed graph the rows are the
 * edges that leave a vertex.
 *
 * @param input - Graph object or square adjacency matrix
 * @param u - Optional vertex
 * @param v - Optional second vertex
 * @returns The similarity of `u` and `v`, of `u` with every vertex, or the matrix of all pairs;
 *   0 when a row is zero
 */
export function vertexCosineSimilarity(input: GraphInput): number[][];
export function vertexCosineSimilarity(input: GraphInput, u: GraphNodeRef): number[];
export function vertexCosineSimilarity(input: GraphInput, u: GraphNodeRef, v: GraphNodeRef): number;
export function vertexCosineSimilarity(
  input: GraphInput,
  u?: GraphNodeRef,
  v?: GraphNodeRef
): number[][] | number[] | number {
  const fn = 'vertexCosineSimilarity';
  const g = asGraphObject(fn, input);
  const rows = adjacencyRows(g);
  return similarity(fn, g, u, v, (a, b) => cosine(rows[a], rows[b]));
}

function cosine(x: readonly number[], y: readonly number[]): number {
  let xy = 0;
  let xx = 0;
  let yy = 0;
  x.forEach((p, i) => {
    xy += p * y[i];
    xx += p * p;
    yy += y[i] * y[i];
  });
  return xx === 0 || yy === 0 ? 0 : xy / Math.sqrt(xx * yy);
}

/**
 * Correlation similarity of vertices (Wolfram `VertexCorrelationSimilarity`): the Pearson
 * correlation of their rows of the unweighted adjacency matrix. For a directed graph the rows are
 * the edges that leave a vertex.
 *
 * @param input - Graph object or square adjacency matrix
 * @param u - Optional vertex
 * @param v - Optional second vertex
 * @returns The similarity of `u` and `v`, of `u` with every vertex, or the matrix of all pairs. A
 *   constant row has no correlation: the value is then 1 for equal rows and 0 otherwise.
 */
export function vertexCorrelationSimilarity(input: GraphInput): number[][];
export function vertexCorrelationSimilarity(input: GraphInput, u: GraphNodeRef): number[];
export function vertexCorrelationSimilarity(
  input: GraphInput,
  u: GraphNodeRef,
  v: GraphNodeRef
): number;
export function vertexCorrelationSimilarity(
  input: GraphInput,
  u?: GraphNodeRef,
  v?: GraphNodeRef
): number[][] | number[] | number {
  const fn = 'vertexCorrelationSimilarity';
  const g = asGraphObject(fn, input);
  const rows = adjacencyRows(g);
  const n = rows.length;
  // Scaling by n keeps the centered rows exact.
  const centered = rows.map((row) => {
    const total = row.reduce((a, b) => a + b, 0);
    return row.map((x) => n * x - total);
  });
  return similarity(fn, g, u, v, (a, b) =>
    rows[a].every((x, i) => x === rows[b][i]) ? 1 : cosine(centered[a], centered[b])
  );
}
