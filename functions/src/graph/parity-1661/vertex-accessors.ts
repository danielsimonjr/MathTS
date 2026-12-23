/**
 * Vertex lists, vertex edits, vertex weights and vertex set predicates (#1661).
 *
 * @packageDocumentation
 */

import type { Graph } from '../parity-1659/graph-object.js';
import {
  asGraphObject,
  findNode,
  inDegree,
  numNodes,
  outDegree,
  rmNode,
} from '../parity-1659/graph-ops.js';
import {
  assertGraphFiniteNumber,
  assertGraphNonNegativeInt,
  isGraphLike,
  resolveNodeIndex,
  type GraphInput,
  type GraphNode,
  type GraphNodeRef,
} from '../parity-1659/types.js';
import {
  contractVertexGroups,
  isEdgeWeightedGraph,
  vertexRef,
  type GraphContractOptions,
} from '../parity-1660/edge-accessors.js';
import { rebuildGraph, resolveVertexList } from '../parity-1660/graph-internals.js';

/**
 * Vertices of a graph (Wolfram `VertexList`): the name of a named vertex and the index of an
 * unnamed one.
 *
 * @param input - Graph object or square adjacency matrix
 * @param filter - Optional predicate; only the vertices for which it is `true` are returned
 * @returns One reference per vertex, in index order
 *
 * @example
 * vertexList(pathGraph(['a', 'b'])); // ['a', 'b']
 */
export function vertexList(
  input: GraphInput,
  filter?: (vertex: GraphNodeRef, index: number) => boolean
): GraphNodeRef[] {
  const g = asGraphObject('vertexList', input);
  const all = g.nodes.map(vertexRef);
  if (filter === undefined) return all;
  if (typeof filter !== 'function') throw new TypeError('vertexList: filter must be a function');
  return all.filter((v, i) => filter(v, i));
}

/**
 * Number of vertices (Wolfram `VertexCount`). The same function as `numNodes`.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns The vertex count
 */
export const vertexCount = numNodes;

/**
 * Index of a vertex (Wolfram `VertexIndex`, but 0-based). The same function as `findNode`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertex - Vertex index or name, or a list of them
 * @returns The 0-based index, or `-1` for a vertex that does not exist
 */
export const vertexIndex = findNode;

/**
 * Number of edges that enter each vertex, or one vertex (Wolfram `VertexInDegree`). The same
 * function as `inDegree`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertex - Optional vertex
 * @returns The in-degree; for an undirected graph the degree
 */
export const vertexInDegree = inDegree;

/**
 * Number of edges that leave each vertex, or one vertex (Wolfram `VertexOutDegree`). The same
 * function as `outDegree`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertex - Optional vertex
 * @returns The out-degree; for an undirected graph the degree
 */
export const vertexOutDegree = outDegree;

/**
 * Delete vertices and the edges at them (Wolfram `VertexDelete`). Later vertices move down. The
 * same function as `rmNode`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertices - One vertex or a list of vertices
 * @returns A new graph without the vertices
 */
export const vertexDelete = rmNode;

/**
 * Test whether a graph has a vertex (Wolfram `VertexQ`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertex - Vertex index or name
 * @returns `true` when the vertex exists
 */
export function hasVertex(input: GraphInput, vertex: GraphNodeRef): boolean {
  if (typeof vertex !== 'number' && typeof vertex !== 'string') return false;
  return asGraphObject('hasVertex', input).findNode(vertex) !== -1;
}

/**
 * Add vertices (Wolfram `VertexAdd`). The new vertices come after the existing ones.
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertices - Number of unnamed vertices, or one name or a list of names. A name that the
 *   graph already has adds nothing.
 * @returns The graph with the vertices
 */
export function vertexAdd(input: GraphInput, vertices: number | string | readonly string[]): Graph {
  const fn = 'vertexAdd';
  const g = asGraphObject(fn, input);
  if (typeof vertices === 'number') {
    assertGraphNonNegativeInt(fn, 'vertices', vertices);
    return g.addNode(vertices);
  }
  const names: readonly unknown[] = Array.isArray(vertices) ? vertices : [vertices];
  const fresh = new Set<string>();
  for (const name of names) {
    if (typeof name !== 'string') throw new TypeError(`${fn}: a vertex name must be a string`);
    if (g.findNode(name) === -1) fresh.add(name);
  }
  return fresh.size === 0 ? g : g.addNode([...fresh]);
}

/**
 * Rename vertices (Wolfram `VertexReplace`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param rules - List of `[vertex, new name]` pairs, or an object that maps names to new names
 * @returns The graph with the new names; indices and edges do not change
 * @throws RangeError if a vertex does not exist, or two vertices would get the same name
 *
 * @example
 * vertexList(vertexReplace(pathGraph(['a', 'b']), { a: 'c' })); // ['c', 'b']
 */
export function vertexReplace(
  input: GraphInput,
  rules: readonly (readonly [GraphNodeRef, string])[] | Readonly<Record<string, string>>
): Graph {
  const fn = 'vertexReplace';
  const g = asGraphObject(fn, input);
  if (typeof rules !== 'object' || rules === null) {
    throw new TypeError(`${fn}: rules must be a list of pairs or an object`);
  }
  const pairs: readonly unknown[] = Array.isArray(rules) ? rules : Object.entries(rules);
  const names = new Map<number, string>();
  for (const pair of pairs) {
    if (!Array.isArray(pair) || pair.length !== 2 || typeof pair[1] !== 'string') {
      throw new TypeError(`${fn}: a rule must be [vertex, new name]`);
    }
    names.set(resolveNodeIndex(fn, g, pair[0] as GraphNodeRef), pair[1]);
  }
  return rebuildGraph(
    g,
    g.nodes.map((node) => ({ ...node, name: names.get(node.id) ?? node.name })),
    g.edges
  );
}

/**
 * Contract a set of vertices into one vertex (Wolfram `VertexContract`). Edges between them
 * disappear. The merged vertex takes the place, name and attributes of its member with the
 * smallest index, and later vertices move down.
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertices - Vertices to merge, or a list of such sets
 * @param options - Treatment of the parallel edges that the contraction makes
 * @returns The contracted graph
 */
export function vertexContract(
  input: GraphInput,
  vertices: readonly GraphNodeRef[] | readonly (readonly GraphNodeRef[])[],
  options: GraphContractOptions = {}
): Graph {
  const fn = 'vertexContract';
  const g = asGraphObject(fn, input);
  if (!Array.isArray(vertices)) throw new TypeError(`${fn}: vertices must be a list`);
  const nested = vertices.some((v) => Array.isArray(v));
  const sets = (nested ? vertices : [vertices]) as readonly (readonly GraphNodeRef[])[];
  if (!sets.every((s) => Array.isArray(s))) {
    throw new TypeError(`${fn}: do not mix vertices and lists of vertices`);
  }
  return contractVertexGroups(
    g,
    sets.map((s) => resolveVertexList(fn, g, s)),
    options
  );
}

// ---------------------------------------------------------------------------
// Weights and capacities
// ---------------------------------------------------------------------------

function numberAttribute(node: GraphNode, key: string, fallback: number): number {
  const value = node.attributes?.[key];
  return typeof value === 'number' ? value : fallback;
}

function readVertexNumbers(
  fn: string,
  input: GraphInput,
  vertex: GraphNodeRef | undefined,
  key: string,
  fallback: number
): number[] | number {
  const g = asGraphObject(fn, input);
  if (vertex === undefined) return g.nodes.map((node) => numberAttribute(node, key, fallback));
  return numberAttribute(g.nodes[resolveNodeIndex(fn, g, vertex)], key, fallback);
}

function writeVertexNumbers(
  fn: string,
  input: GraphInput,
  first: GraphNodeRef | readonly number[],
  value: number | undefined,
  key: string,
  check: (x: number) => void
): Graph {
  const g = asGraphObject(fn, input);
  const values = new Map<number, number>();
  if (value !== undefined) {
    values.set(resolveNodeIndex(fn, g, first as GraphNodeRef), value);
  } else {
    if (!Array.isArray(first) || first.length !== g.nodes.length) {
      throw new RangeError(`${fn}: expected ${g.nodes.length} values, or a vertex and its value`);
    }
    (first as readonly number[]).forEach((x, v) => values.set(v, x));
  }
  for (const x of values.values()) {
    if (typeof x !== 'number') throw new TypeError(`${fn}: a value must be a number`);
    check(x);
  }
  return rebuildGraph(
    g,
    g.nodes.map((node) =>
      values.has(node.id)
        ? { ...node, attributes: { ...node.attributes, [key]: values.get(node.id) } }
        : node
    ),
    g.edges
  );
}

/**
 * Weights of the vertices (Wolfram `VertexWeight`). A vertex without a weight has weight 1.
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertex - Optional vertex
 * @returns The weight of each vertex, or the weight of `vertex`
 */
export function vertexWeight(input: GraphInput): number[];
export function vertexWeight(input: GraphInput, vertex: GraphNodeRef): number;
export function vertexWeight(input: GraphInput, vertex?: GraphNodeRef): number[] | number {
  return readVertexNumbers('vertexWeight', input, vertex, 'weight', 1);
}

/**
 * Set vertex weights and return a new graph (Wolfram `VertexWeight`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertexOrWeights - One vertex, or the list of all weights
 * @param weight - Weight of the vertex
 * @returns The graph with the weights in the vertex attribute `weight`
 */
export function setVertexWeight(input: GraphInput, weights: readonly number[]): Graph;
export function setVertexWeight(input: GraphInput, vertex: GraphNodeRef, weight: number): Graph;
export function setVertexWeight(
  input: GraphInput,
  vertexOrWeights: GraphNodeRef | readonly number[],
  weight?: number
): Graph {
  const fn = 'setVertexWeight';
  return writeVertexNumbers(fn, input, vertexOrWeights, weight, 'weight', (x) =>
    assertGraphFiniteNumber(fn, 'weight', x)
  );
}

/**
 * Capacities of the vertices (Wolfram `VertexCapacity`): the largest flow that may pass through a
 * vertex. A vertex without a capacity has capacity `Infinity`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertex - Optional vertex
 * @returns The capacity of each vertex, or the capacity of `vertex`
 */
export function vertexCapacity(input: GraphInput): number[];
export function vertexCapacity(input: GraphInput, vertex: GraphNodeRef): number;
export function vertexCapacity(input: GraphInput, vertex?: GraphNodeRef): number[] | number {
  return readVertexNumbers('vertexCapacity', input, vertex, 'capacity', Infinity);
}

/**
 * Set vertex capacities and return a new graph (Wolfram `VertexCapacity`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertexOrCapacities - One vertex, or the list of all capacities
 * @param capacity - Capacity of the vertex, `Infinity` for no limit
 * @returns The graph with the capacities in the vertex attribute `capacity`
 */
export function setVertexCapacity(input: GraphInput, capacities: readonly number[]): Graph;
export function setVertexCapacity(input: GraphInput, vertex: GraphNodeRef, capacity: number): Graph;
export function setVertexCapacity(
  input: GraphInput,
  vertexOrCapacities: GraphNodeRef | readonly number[],
  capacity?: number
): Graph {
  const fn = 'setVertexCapacity';
  return writeVertexNumbers(fn, input, vertexOrCapacities, capacity, 'capacity', (x) => {
    if (!(x >= 0)) throw new RangeError(`${fn}: a capacity must be non-negative`);
  });
}

/**
 * Test whether a value is a graph with vertex weights (Wolfram `VertexWeightedGraphQ`).
 *
 * @param value - Any value
 * @returns `true` for a graph object in which at least one vertex has a weight
 */
export function isVertexWeightedGraph(value: unknown): boolean {
  return isGraphLike(value) && value.nodes.some((v) => typeof v.attributes?.weight === 'number');
}

/**
 * Test whether a value is a weighted graph (Wolfram `WeightedGraphQ`): a graph with edge weights
 * or vertex weights.
 *
 * @param value - Any value
 * @returns `true` when `isEdgeWeightedGraph` or {@link isVertexWeightedGraph} is `true`
 */
export function isWeightedGraph(value: unknown): boolean {
  return isEdgeWeightedGraph(value) || isVertexWeightedGraph(value);
}

/**
 * Test whether vertices cover every edge, so that each edge has an end among them (Wolfram
 * `VertexCoverQ`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertices - Vertex references
 * @returns `true` when every reference is a vertex and every edge is covered
 */
export function isVertexCover(input: GraphInput, vertices: readonly GraphNodeRef[]): boolean {
  const g = asGraphObject('isVertexCover', input);
  if (!Array.isArray(vertices)) throw new TypeError('isVertexCover: vertices must be an array');
  const set = new Set(vertices.map((v) => g.findNode(v)));
  return !set.has(-1) && g.edges.every((e) => set.has(e.from) || set.has(e.to));
}
