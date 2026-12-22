/**
 * Core immutable `Graph` and `Digraph` object model and constructors (#1659).
 *
 * Supports weighted/unweighted graphs, multigraphs, self-loops, unique node
 * names, per-node/per-edge/graph-level annotations, edge capacities, and
 * lossless conversion to dense adjacency matrices for interoperability with
 * every existing matrix-based MathTS graph algorithm.
 *
 * @packageDocumentation
 */

import type { NativeMatrixInput } from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { assertAllocSize } from '../../shared/limits.js';
import {
  aggregateWeights,
  assertGraphFiniteNumber,
  assertNodeInBounds,
  assertGraphNonNegativeInt,
  extractSquareAdjacency,
  hasFiniteEdge,
  isGraphLike,
  isSymmetricMatrix,
  resolveNodeIndex,
  type DirectedEdgeSpec,
  type EdgeAggregation,
  type GraphEdge,
  type GraphEdgeInput,
  type GraphLike,
  type GraphNode,
  type GraphNodeRef,
  type ToAdjacencyOptions,
} from './types.js';

/** Options accepted when constructing a {@link Graph} or {@link Digraph}. */
export interface GraphConstructOptions {
  /** Override vertex count (must be `>=` max referenced node index + 1). */
  readonly numNodes?: number;
  /** Optional unique string names for vertices (`0..n-1`). */
  readonly nodeNames?: readonly string[];
  /** Optional explicit vertex table with names and attributes. */
  readonly nodes?: readonly {
    readonly name?: string;
    readonly attributes?: Readonly<Record<string, unknown>>;
  }[];
  /** Optional graph-level annotations. */
  readonly annotations?: Readonly<Record<string, unknown>>;
  /** When `true`, self-loops (`from === to`) are discarded during construction. Default `false`. */
  readonly omitSelfLoops?: boolean;
  /**
   * Which triangle of a dense adjacency matrix to read when constructing an
   * undirected {@link Graph}: `'full'` requires symmetry and reads the upper
   * triangle, `'upper'` reads `i <= j`, `'lower'` reads `i >= j`. Default `'full'`.
   */
  readonly triangle?: 'full' | 'upper' | 'lower';
}

/** Structured specification accepted by {@link graph} and {@link digraph}. */
export interface GraphSpec extends GraphConstructOptions {
  /** Edge list (objects or `[from, to, weight?]` tuples). */
  readonly edges?: readonly (GraphEdgeInput | readonly [GraphNodeRef, GraphNodeRef, number?])[];
}

/** Options for {@link Graph.simplify} and {@link simplifyGraph}. */
export interface SimplifyGraphOptions {
  /** How to combine weights of parallel edges. Default `'first'` (MATLAB convention). */
  readonly aggregation?: EdgeAggregation;
  /** Whether to remove self-loops (`from === to`). Default `true`. */
  readonly omitSelfLoops?: boolean;
}

/** Result returned by `inEdges` / `outEdges` queries. */
export interface IncidentEdgesResult {
  /** 0-based indices into `graph.edges`. */
  readonly edgeIndices: number[];
  /** Adjacent endpoint node indices (predecessors for `inEdges`, successors for `outEdges`). */
  readonly nodes: number[];
  /** Matching {@link GraphEdge} objects. */
  readonly edges: GraphEdge[];
}

/** Result returned by `findEdge(g)` when listing all edges. */
export interface EdgeEndpointsResult {
  /** Source node index for each edge. */
  readonly s: number[];
  /** Target node index for each edge. */
  readonly t: number[];
  /** Weight for each edge. */
  readonly weights: number[];
}

function freezeNode(
  id: number,
  name?: string,
  attributes?: Readonly<Record<string, unknown>>
): GraphNode {
  const node: { id: number; name?: string; attributes?: Readonly<Record<string, unknown>> } = {
    id,
  };
  if (name !== undefined) node.name = name;
  if (attributes !== undefined) node.attributes = Object.freeze({ ...attributes });
  return Object.freeze(node);
}

function freezeEdge(
  from: number,
  to: number,
  weight: number,
  directed: boolean,
  capacity?: number,
  attributes?: Readonly<Record<string, unknown>>
): GraphEdge {
  const a = !directed && from > to ? to : from;
  const b = !directed && from > to ? from : to;
  const edge: {
    from: number;
    to: number;
    weight: number;
    capacity?: number;
    attributes?: Readonly<Record<string, unknown>>;
  } = { from: a, to: b, weight };
  if (capacity !== undefined) edge.capacity = capacity;
  if (attributes !== undefined) edge.attributes = Object.freeze({ ...attributes });
  return Object.freeze(edge);
}

function validateUniqueNames(fn: string, nodes: readonly GraphNode[]): void {
  const seen = new Set<string>();
  for (const node of nodes) {
    if (node.name !== undefined) {
      if (typeof node.name !== 'string' || node.name.length === 0) {
        throw new TypeError(`${fn}: node names must be non-empty strings`);
      }
      if (seen.has(node.name)) {
        throw new RangeError(`${fn}: duplicate node name "${node.name}"`);
      }
      seen.add(node.name);
    }
  }
}

/**
 * Create a typed directed edge specification (Mathematica `DirectedEdge[u, v]`
 * convention) usable with {@link graph}, {@link digraph}, {@link directedGraph},
 * {@link addEdge}, and {@link edgeAdd}.
 *
 * @param from - Source vertex index or name
 * @param to - Target vertex index or name
 * @param weight - Edge weight (default `1`)
 * @param options - Optional capacity and edge attributes
 * @returns Immutable {@link DirectedEdgeSpec}
 */
export function directedEdge(
  from: GraphNodeRef,
  to: GraphNodeRef,
  weight: number = 1,
  options?: { readonly capacity?: number; readonly attributes?: Readonly<Record<string, unknown>> }
): DirectedEdgeSpec {
  if (typeof from !== 'number' && typeof from !== 'string') {
    throw new TypeError('directedEdge: from must be a vertex index or name');
  }
  if (typeof to !== 'number' && typeof to !== 'string') {
    throw new TypeError('directedEdge: to must be a vertex index or name');
  }
  if (typeof from === 'number') assertGraphNonNegativeInt('directedEdge', 'from', from);
  if (typeof to === 'number') assertGraphNonNegativeInt('directedEdge', 'to', to);
  assertGraphFiniteNumber('directedEdge', 'weight', weight);
  if (options?.capacity !== undefined) {
    assertGraphFiniteNumber('directedEdge', 'capacity', options.capacity);
  }
  const spec: {
    from: GraphNodeRef;
    to: GraphNodeRef;
    weight: number;
    directed: true;
    capacity?: number;
    attributes?: Readonly<Record<string, unknown>>;
  } = { from, to, weight, directed: true };
  if (options?.capacity !== undefined) spec.capacity = options.capacity;
  if (options?.attributes !== undefined) spec.attributes = Object.freeze({ ...options.attributes });
  return Object.freeze(spec);
}

/**
 * Immutable graph object supporting both undirected graphs and directed graphs
 * (via its {@link Digraph} subclass), weighted edges, multigraphs, self-loops,
 * vertex names, edge capacities, and node/edge/graph annotations.
 */
export class Graph implements GraphLike {
  /** Structural brand identifying MathTS graph instances. */
  readonly isGraph = true as const;
  /** Whether edges are directed (`false` for `Graph`, `true` for `Digraph`). */
  readonly directed: boolean;
  /** Immutable ordered vertex list (`0..n-1`). */
  readonly nodes: readonly GraphNode[];
  /** Immutable ordered edge list. */
  readonly edges: readonly GraphEdge[];
  /** Immutable graph-level annotation map. */
  readonly annotations: Readonly<Record<string, unknown>>;

  /**
   * Construct an immutable `Graph`. Prefer the {@link graph} or {@link digraph}
   * factory functions for MATLAB/Mathematica-style overloads.
   *
   * @param nodes - Vertex descriptors (re-indexed `0..nodes.length-1`)
   * @param edges - Edge descriptors referencing valid node indices
   * @param directed - Whether edges are directed (default `false`)
   * @param annotations - Optional graph-level annotations
   */
  constructor(
    nodes: readonly GraphNode[] = [],
    edges: readonly GraphEdge[] = [],
    directed: boolean = false,
    annotations: Readonly<Record<string, unknown>> = {}
  ) {
    const n = nodes.length;
    const frozenNodes: GraphNode[] = nodes.map((nd, idx) =>
      freezeNode(idx, nd.name, nd.attributes)
    );
    validateUniqueNames(directed ? 'Digraph' : 'Graph', frozenNodes);

    const frozenEdges: GraphEdge[] = edges.map((e) => {
      assertNodeInBounds(directed ? 'Digraph' : 'Graph', 'edge.from', e.from, n);
      assertNodeInBounds(directed ? 'Digraph' : 'Graph', 'edge.to', e.to, n);
      assertGraphFiniteNumber(directed ? 'Digraph' : 'Graph', 'edge.weight', e.weight);
      if (e.capacity !== undefined) {
        assertGraphFiniteNumber(directed ? 'Digraph' : 'Graph', 'edge.capacity', e.capacity);
      }
      return freezeEdge(e.from, e.to, e.weight, directed, e.capacity, e.attributes);
    });

    this.directed = directed;
    this.nodes = Object.freeze(frozenNodes);
    this.edges = Object.freeze(frozenEdges);
    this.annotations = Object.freeze({ ...annotations });
    Object.freeze(this);
  }

  /** Internal helper to construct a new instance preserving the `Digraph` subclass. */
  protected create(
    nodes: readonly GraphNode[],
    edges: readonly GraphEdge[],
    annotations: Readonly<Record<string, unknown>> = this.annotations
  ): Graph {
    return this.directed
      ? new Digraph(nodes, edges, annotations)
      : new Graph(nodes, edges, false, annotations);
  }

  /** Return the number of vertices in this graph. */
  numNodes(): number {
    return this.nodes.length;
  }

  /** Return the number of edges in this graph. */
  numEdges(): number {
    return this.edges.length;
  }

  /**
   * Count total edges, or edges connecting `s` and `t` when both are provided.
   *
   * @param s - Optional source vertex index or name
   * @param t - Optional target vertex index or name
   * @returns Edge count
   */
  edgeCount(s?: GraphNodeRef, t?: GraphNodeRef): number {
    if (s === undefined && t === undefined) return this.edges.length;
    if (s === undefined || t === undefined) {
      throw new TypeError('edgeCount: both s and t must be provided when filtering by endpoints');
    }
    const u = resolveNodeIndex('edgeCount', this, s);
    const v = resolveNodeIndex('edgeCount', this, t);
    const a = !this.directed && u > v ? v : u;
    const b = !this.directed && u > v ? u : v;
    let count = 0;
    for (const e of this.edges) {
      if (e.from === a && e.to === b) count++;
    }
    return count;
  }

  /**
   * Return `true` if this graph has directed edges.
   *
   * @returns `this.directed`
   */
  isDirected(): boolean {
    return this.directed;
  }

  /**
   * Return `true` if the graph contains parallel (duplicate) edges between the
   * same pair of endpoints (MATLAB `ismultigraph` convention: self-loops alone
   * do not make a graph a multigraph).
   *
   * @returns `true` iff parallel edges exist
   */
  isMultigraph(): boolean {
    const seen = new Set<string>();
    for (const e of this.edges) {
      const key = `${e.from}:${e.to}`;
      if (seen.has(key)) return true;
      seen.add(key);
    }
    return false;
  }

  /**
   * Look up a vertex index by name or validate a numeric index. Returns `-1`
   * when the vertex does not exist.
   *
   * @param ref - Vertex name or 0-based index
   * @returns 0-based vertex index, or `-1` if absent
   */
  findNode(ref: GraphNodeRef): number {
    if (typeof ref === 'number') {
      return Number.isSafeInteger(ref) && ref >= 0 && ref < this.nodes.length ? ref : -1;
    }
    if (typeof ref === 'string') {
      return this.nodes.findIndex((node) => node.name === ref);
    }
    throw new TypeError('findNode: node reference must be a number or string');
  }

  /**
   * Find edge indices matching `(s, t)`, or return `{ s, t, weights }` for all
   * edges when called with no arguments.
   */
  findEdge(): EdgeEndpointsResult;
  findEdge(s: GraphNodeRef, t: GraphNodeRef): number[];
  findEdge(s?: GraphNodeRef, t?: GraphNodeRef): EdgeEndpointsResult | number[] {
    if (s === undefined && t === undefined) {
      return {
        s: this.edges.map((e) => e.from),
        t: this.edges.map((e) => e.to),
        weights: this.edges.map((e) => e.weight),
      };
    }
    if (s === undefined || t === undefined) {
      throw new TypeError('findEdge: both s and t must be provided');
    }
    const u = this.findNode(s);
    const v = this.findNode(t);
    if (u === -1 || v === -1) return [];
    const a = !this.directed && u > v ? v : u;
    const b = !this.directed && u > v ? u : v;
    const indices: number[] = [];
    for (let i = 0; i < this.edges.length; i++) {
      if (this.edges[i].from === a && this.edges[i].to === b) indices.push(i);
    }
    return indices;
  }

  /**
   * Return an immutable clone of this graph.
   *
   * @returns New `Graph` (or `Digraph`) with identical vertices, edges, and annotations
   */
  clone(): Graph {
    return this.create(this.nodes, this.edges, this.annotations);
  }

  /**
   * Materialize a dense `n x n` adjacency matrix compatible with all matrix-based
   * MathTS graph algorithms.
   *
   * @param options - Optional weighting and parallel-edge aggregation settings
   * @returns Dense `n x n` numeric matrix
   */
  toAdjacency(options: ToAdjacencyOptions = {}): number[][] {
    const weighted = options.weighted ?? true;
    const multiEdge = options.multiEdge ?? 'sum';
    const n = this.nodes.length;
    assertAllocSize('Graph.toAdjacency', [n, n]);
    const adj: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const buckets = new Map<string, number[]>();

    for (const e of this.edges) {
      const val = weighted ? e.weight : 1;
      const key = `${e.from}:${e.to}`;
      const list = buckets.get(key);
      if (list) list.push(val);
      else buckets.set(key, [val]);
    }

    for (const [key, list] of buckets.entries()) {
      const sep = key.indexOf(':');
      const u = Number(key.slice(0, sep));
      const v = Number(key.slice(sep + 1));
      const w = aggregateWeights(list, multiEdge);
      adj[u][v] = w;
      if (!this.directed && u !== v) {
        adj[v][u] = w;
      }
    }
    return adj;
  }

  /**
   * Return sorted unique adjacent vertex lists for each node (outgoing neighbors
   * for directed graphs, incident neighbors for undirected graphs).
   *
   * @returns Array of length `n` where entry `i` lists adjacent vertex indices of `i`
   */
  toAdjacencyList(): number[][] {
    const n = this.nodes.length;
    const sets: Set<number>[] = Array.from({ length: n }, () => new Set<number>());
    for (const e of this.edges) {
      sets[e.from].add(e.to);
      if (!this.directed) {
        sets[e.to].add(e.from);
      }
    }
    return sets.map((s) => [...s].sort((a, b) => a - b));
  }

  /**
   * Return a new graph with additional vertices appended (MATLAB `addnode`).
   *
   * @param spec - Number of unnamed nodes to add, a single node name, or an array of names/descriptors
   * @param attributes - Optional attribute record attached to added node(s)
   * @returns New {@link Graph} or {@link Digraph}
   */
  addNode(
    spec:
      | number
      | string
      | readonly (
          | string
          | { readonly name?: string; readonly attributes?: Readonly<Record<string, unknown>> }
        )[],
    attributes?: Readonly<Record<string, unknown>>
  ): Graph {
    const nextNodes: GraphNode[] = [...this.nodes];
    if (typeof spec === 'number') {
      assertGraphNonNegativeInt('addNode', 'count', spec);
      assertAllocSize('addNode', [nextNodes.length + spec]);
      for (let i = 0; i < spec; i++) {
        nextNodes.push(freezeNode(nextNodes.length, undefined, attributes));
      }
    } else if (typeof spec === 'string') {
      nextNodes.push(freezeNode(nextNodes.length, spec, attributes));
    } else if (Array.isArray(spec)) {
      for (const item of spec) {
        if (typeof item === 'string') {
          nextNodes.push(freezeNode(nextNodes.length, item, attributes));
        } else if (typeof item === 'object' && item !== null) {
          const merged = attributes
            ? { ...attributes, ...(item.attributes ?? {}) }
            : item.attributes;
          nextNodes.push(freezeNode(nextNodes.length, item.name, merged));
        } else {
          throw new TypeError('addNode: node entries must be strings or descriptor objects');
        }
      }
    } else {
      throw new TypeError('addNode: expected a count, node name, or array of node specs');
    }
    return this.create(nextNodes, this.edges);
  }

  /**
   * Return a new graph with one or more edges added (MATLAB `addedge`).
   * Automatically appends referenced nodes that do not yet exist.
   *
   * @param sOrEdges - Source node ref, array of source refs, or array of edge descriptors
   * @param t - Target node ref or array of target refs (when first arg is source(s))
   * @param weight - Optional weight or array of weights (default `1`)
   * @param attributes - Optional edge attributes (for single-edge form)
   * @returns New {@link Graph} or {@link Digraph}
   */
  addEdge(
    sOrEdges: GraphNodeRef | readonly GraphNodeRef[] | readonly GraphEdgeInput[],
    t?: GraphNodeRef | readonly GraphNodeRef[],
    weight?: number | readonly number[],
    attributes?: Readonly<Record<string, unknown>>
  ): Graph {
    const nextNodes: GraphNode[] = [...this.nodes];
    const nameMap = new Map<string, number>();
    for (const nd of nextNodes) {
      if (nd.name !== undefined) nameMap.set(nd.name, nd.id);
    }

    const ensureNode = (ref: GraphNodeRef): number => {
      if (typeof ref === 'number') {
        assertGraphNonNegativeInt('addEdge', 'node', ref);
        if (ref >= nextNodes.length) {
          assertAllocSize('addEdge', [ref + 1]);
          while (nextNodes.length <= ref) {
            nextNodes.push(freezeNode(nextNodes.length));
          }
        }
        return ref;
      }
      if (typeof ref === 'string') {
        if (ref.length === 0) throw new TypeError('addEdge: node name must be non-empty');
        const existing = nameMap.get(ref);
        if (existing !== undefined) return existing;
        const id = nextNodes.length;
        nextNodes.push(freezeNode(id, ref));
        nameMap.set(ref, id);
        return id;
      }
      throw new TypeError('addEdge: node reference must be a number or string');
    };

    const nextEdges: GraphEdge[] = [...this.edges];

    if (t === undefined && Array.isArray(sOrEdges)) {
      for (const item of sOrEdges) {
        if (typeof item !== 'object' || item === null || !('from' in item) || !('to' in item)) {
          throw new TypeError('addEdge: edge object must have `from` and `to` fields');
        }
        const edgeObj = item as GraphEdgeInput;
        const u = ensureNode(edgeObj.from);
        const v = ensureNode(edgeObj.to);
        const w = edgeObj.weight ?? 1;
        assertGraphFiniteNumber('addEdge', 'weight', w);
        if (edgeObj.capacity !== undefined) {
          assertGraphFiniteNumber('addEdge', 'capacity', edgeObj.capacity);
        }
        nextEdges.push(freezeEdge(u, v, w, this.directed, edgeObj.capacity, edgeObj.attributes));
      }
      return this.create(nextNodes, nextEdges);
    }

    if (t === undefined) {
      throw new TypeError('addEdge: target node(s) `t` required');
    }

    const sArr: readonly GraphNodeRef[] = Array.isArray(sOrEdges)
      ? (sOrEdges as readonly GraphNodeRef[])
      : [sOrEdges as GraphNodeRef];
    const tArr: readonly GraphNodeRef[] = Array.isArray(t) ? t : [t];
    const len = Math.max(sArr.length, tArr.length);
    if ((sArr.length !== 1 && sArr.length !== len) || (tArr.length !== 1 && tArr.length !== len)) {
      throw new RangeError('addEdge: s and t must have matching lengths or length 1');
    }
    const wArr: readonly number[] =
      weight === undefined ? [1] : Array.isArray(weight) ? weight : [weight as number];
    if (wArr.length !== 1 && wArr.length !== len) {
      throw new RangeError('addEdge: weights must match edge count or be a scalar');
    }

    for (let i = 0; i < len; i++) {
      const u = ensureNode(sArr[sArr.length === 1 ? 0 : i]);
      const v = ensureNode(tArr[tArr.length === 1 ? 0 : i]);
      const w = wArr[wArr.length === 1 ? 0 : i];
      assertGraphFiniteNumber('addEdge', 'weight', w);
      nextEdges.push(freezeEdge(u, v, w, this.directed, undefined, attributes));
    }

    return this.create(nextNodes, nextEdges);
  }

  /**
   * Return a new graph with specified edges removed (MATLAB `rmedge`).
   *
   * When `t` is omitted, `sOrIndices` specifies 0-based edge index(es) to drop.
   * When `t` is supplied, all edges matching each `(s[i], t[i])` pair are removed.
   *
   * @param sOrIndices - Edge index(es) or source node ref(s)
   * @param t - Optional target node ref(s)
   * @returns New {@link Graph} or {@link Digraph}
   */
  rmEdge(
    sOrIndices: number | readonly number[] | GraphNodeRef | readonly GraphNodeRef[],
    t?: GraphNodeRef | readonly GraphNodeRef[]
  ): Graph {
    const drop = new Set<number>();
    if (t === undefined) {
      const idxList = Array.isArray(sOrIndices) ? sOrIndices : [sOrIndices];
      for (const idx of idxList) {
        if (typeof idx !== 'number' || !Number.isSafeInteger(idx)) {
          throw new RangeError('rmEdge: edge index must be an integer');
        }
        if (idx < 0 || idx >= this.edges.length) {
          throw new RangeError(
            `rmEdge: edge index ${idx} out of bounds for ${this.edges.length} edges`
          );
        }
        drop.add(idx);
      }
    } else {
      const sArr: readonly GraphNodeRef[] = Array.isArray(sOrIndices)
        ? (sOrIndices as readonly GraphNodeRef[])
        : [sOrIndices as GraphNodeRef];
      const tArr: readonly GraphNodeRef[] = Array.isArray(t) ? t : [t];
      const len = Math.max(sArr.length, tArr.length);
      if (
        (sArr.length !== 1 && sArr.length !== len) ||
        (tArr.length !== 1 && tArr.length !== len)
      ) {
        throw new RangeError('rmEdge: s and t must have matching lengths or length 1');
      }
      for (let i = 0; i < len; i++) {
        const u = resolveNodeIndex('rmEdge', this, sArr[sArr.length === 1 ? 0 : i]);
        const v = resolveNodeIndex('rmEdge', this, tArr[tArr.length === 1 ? 0 : i]);
        const a = !this.directed && u > v ? v : u;
        const b = !this.directed && u > v ? u : v;
        for (let ei = 0; ei < this.edges.length; ei++) {
          if (this.edges[ei].from === a && this.edges[ei].to === b) {
            drop.add(ei);
          }
        }
      }
    }
    const kept = this.edges.filter((_, idx) => !drop.has(idx));
    return this.create(this.nodes, kept);
  }

  /**
   * Return a new graph with the specified node(s) and all incident edges
   * removed, re-indexing the remaining nodes sequentially (MATLAB `rmnode`).
   *
   * @param nodesToRemove - Node ref or array of node refs to delete
   * @returns New {@link Graph} or {@link Digraph}
   */
  rmNode(nodesToRemove: GraphNodeRef | readonly GraphNodeRef[]): Graph {
    const refs = Array.isArray(nodesToRemove) ? nodesToRemove : [nodesToRemove];
    const removed = new Set<number>();
    for (const ref of refs) {
      removed.add(resolveNodeIndex('rmNode', this, ref));
    }
    const remap = new Map<number, number>();
    const keptNodes: GraphNode[] = [];
    for (const nd of this.nodes) {
      if (!removed.has(nd.id)) {
        remap.set(nd.id, keptNodes.length);
        keptNodes.push(freezeNode(keptNodes.length, nd.name, nd.attributes));
      }
    }
    const keptEdges: GraphEdge[] = [];
    for (const e of this.edges) {
      const u = remap.get(e.from);
      const v = remap.get(e.to);
      if (u !== undefined && v !== undefined) {
        keptEdges.push(freezeEdge(u, v, e.weight, this.directed, e.capacity, e.attributes));
      }
    }
    return this.create(keptNodes, keptEdges);
  }

  /**
   * Return a new graph whose vertices are permuted according to `order`, where
   * `order[newIndex]` identifies the old vertex placed at `newIndex` (MATLAB `reordernodes`).
   *
   * @param order - Permutation of all `n` vertex indices or vertex names
   * @returns New {@link Graph} or {@link Digraph}
   */
  reorderNodes(order: readonly GraphNodeRef[]): Graph {
    const n = this.nodes.length;
    if (!Array.isArray(order) || order.length !== n) {
      throw new RangeError(`reorderNodes: order must be a permutation of length ${n}`);
    }
    const oldIndices: number[] = new Array(n);
    const seen = new Set<number>();
    for (let newIdx = 0; newIdx < n; newIdx++) {
      const oldIdx = resolveNodeIndex('reorderNodes', this, order[newIdx]);
      if (seen.has(oldIdx)) {
        throw new RangeError(`reorderNodes: duplicate node ${oldIdx} in permutation`);
      }
      seen.add(oldIdx);
      oldIndices[newIdx] = oldIdx;
    }
    const oldToNew = new Array<number>(n);
    const nextNodes: GraphNode[] = new Array(n);
    for (let newIdx = 0; newIdx < n; newIdx++) {
      const old = this.nodes[oldIndices[newIdx]];
      oldToNew[old.id] = newIdx;
      nextNodes[newIdx] = freezeNode(newIdx, old.name, old.attributes);
    }
    const nextEdges = this.edges.map((e) =>
      freezeEdge(
        oldToNew[e.from],
        oldToNew[e.to],
        e.weight,
        this.directed,
        e.capacity,
        e.attributes
      )
    );
    return this.create(nextNodes, nextEdges);
  }

  /**
   * Reverse directed edges in a {@link Digraph} (MATLAB `flipedge`).
   *
   * If no arguments are given, flips all edges. If `t` is omitted, `sOrIndices`
   * gives 0-based edge indices to flip. If both `sOrIndices` and `t` are given,
   * flips edges matching `(s, t)`.
   *
   * @param sOrIndices - Optional edge index(es) or source node ref(s)
   * @param t - Optional target node ref(s)
   * @returns New {@link Digraph} (for undirected graphs returns a clone)
   */
  flipEdge(
    sOrIndices?: number | readonly number[] | GraphNodeRef | readonly GraphNodeRef[],
    t?: GraphNodeRef | readonly GraphNodeRef[]
  ): Graph {
    if (!this.directed) {
      return this.clone();
    }
    const toFlip = new Set<number>();
    if (sOrIndices === undefined && t === undefined) {
      for (let i = 0; i < this.edges.length; i++) toFlip.add(i);
    } else if (t === undefined) {
      const list = Array.isArray(sOrIndices) ? sOrIndices : [sOrIndices];
      for (const idx of list) {
        if (typeof idx !== 'number' || !Number.isSafeInteger(idx)) {
          throw new RangeError('flipEdge: edge index must be an integer');
        }
        if (idx < 0 || idx >= this.edges.length) {
          throw new RangeError(
            `flipEdge: edge index ${idx} out of bounds for ${this.edges.length} edges`
          );
        }
        toFlip.add(idx);
      }
    } else {
      const sArr: readonly GraphNodeRef[] = Array.isArray(sOrIndices)
        ? (sOrIndices as readonly GraphNodeRef[])
        : [sOrIndices as GraphNodeRef];
      const tArr: readonly GraphNodeRef[] = Array.isArray(t) ? t : [t];
      const len = Math.max(sArr.length, tArr.length);
      if (
        (sArr.length !== 1 && sArr.length !== len) ||
        (tArr.length !== 1 && tArr.length !== len)
      ) {
        throw new RangeError('flipEdge: s and t must have matching lengths or length 1');
      }
      for (let i = 0; i < len; i++) {
        const u = resolveNodeIndex('flipEdge', this, sArr[sArr.length === 1 ? 0 : i]);
        const v = resolveNodeIndex('flipEdge', this, tArr[tArr.length === 1 ? 0 : i]);
        for (let ei = 0; ei < this.edges.length; ei++) {
          if (this.edges[ei].from === u && this.edges[ei].to === v) toFlip.add(ei);
        }
      }
    }
    const nextEdges = this.edges.map((e, i) =>
      toFlip.has(i) ? freezeEdge(e.to, e.from, e.weight, true, e.capacity, e.attributes) : e
    );
    return this.create(this.nodes, nextEdges);
  }

  /**
   * Collapse parallel edges and optionally remove self-loops (MATLAB `simplify`).
   *
   * @param options - Aggregation mode (`'first'` default) and `omitSelfLoops` (`true` default)
   * @returns New simple {@link Graph} or {@link Digraph}
   */
  simplify(options: SimplifyGraphOptions = {}): Graph {
    const aggregation = options.aggregation ?? 'first';
    const omitSelfLoops = options.omitSelfLoops ?? true;

    const groups = new Map<string, GraphEdge[]>();
    const orderKeys: string[] = [];
    for (const e of this.edges) {
      if (omitSelfLoops && e.from === e.to) continue;
      const key = `${e.from}:${e.to}`;
      const bucket = groups.get(key);
      if (bucket) {
        bucket.push(e);
      } else {
        groups.set(key, [e]);
        orderKeys.push(key);
      }
    }

    const nextEdges: GraphEdge[] = orderKeys.map((key) => {
      const bucket = groups.get(key)!;
      const first = bucket[0];
      const w = aggregateWeights(
        bucket.map((e) => e.weight),
        aggregation
      );
      const caps = bucket.map((e) => e.capacity).filter((c): c is number => c !== undefined);
      const cap = caps.length > 0 ? aggregateWeights(caps, aggregation) : undefined;
      return freezeEdge(first.from, first.to, w, this.directed, cap, first.attributes);
    });

    return this.create(this.nodes, nextEdges);
  }

  /**
   * Extract the induced subgraph on the specified vertex subset (MATLAB `subgraph`
   * / Mathematica `Subgraph`).
   *
   * @param nodeRefs - Subset of vertex indices or names
   * @returns New induced {@link Graph} or {@link Digraph}
   */
  subgraph(nodeRefs: readonly GraphNodeRef[]): Graph {
    if (!Array.isArray(nodeRefs)) {
      throw new TypeError('subgraph: nodes must be an array of vertex indices or names');
    }
    const remap = new Map<number, number>();
    const keptNodes: GraphNode[] = [];
    for (const ref of nodeRefs) {
      const idx = resolveNodeIndex('subgraph', this, ref);
      if (!remap.has(idx)) {
        remap.set(idx, keptNodes.length);
        const orig = this.nodes[idx];
        keptNodes.push(freezeNode(keptNodes.length, orig.name, orig.attributes));
      }
    }
    const keptEdges: GraphEdge[] = [];
    for (const e of this.edges) {
      const u = remap.get(e.from);
      const v = remap.get(e.to);
      if (u !== undefined && v !== undefined) {
        keptEdges.push(freezeEdge(u, v, e.weight, this.directed, e.capacity, e.attributes));
      }
    }
    return this.create(keptNodes, keptEdges);
  }

  /**
   * Vertex degree(s): for undirected graphs, self-loops count twice (MATLAB
   * `degree` / Mathematica `VertexDegree`); for directed graphs, returns total
   * degree `inDegree + outDegree`.
   */
  degree(): number[];
  degree(node: GraphNodeRef): number;
  degree(node?: GraphNodeRef): number[] | number {
    const deg = new Array<number>(this.nodes.length).fill(0);
    for (const e of this.edges) {
      deg[e.from]++;
      deg[e.to]++;
    }
    if (node !== undefined) {
      return deg[resolveNodeIndex('degree', this, node)];
    }
    return deg;
  }

  /** In-degree(s) of vertices (for undirected graphs equals {@link degree}). */
  inDegree(): number[];
  inDegree(node: GraphNodeRef): number;
  inDegree(node?: GraphNodeRef): number[] | number {
    if (!this.directed) {
      return node === undefined ? this.degree() : this.degree(node);
    }
    const deg = new Array<number>(this.nodes.length).fill(0);
    for (const e of this.edges) {
      deg[e.to]++;
    }
    if (node !== undefined) {
      return deg[resolveNodeIndex('inDegree', this, node)];
    }
    return deg;
  }

  /** Out-degree(s) of vertices (for undirected graphs equals {@link degree}). */
  outDegree(): number[];
  outDegree(node: GraphNodeRef): number;
  outDegree(node?: GraphNodeRef): number[] | number {
    if (!this.directed) {
      return node === undefined ? this.degree() : this.degree(node);
    }
    const deg = new Array<number>(this.nodes.length).fill(0);
    for (const e of this.edges) {
      deg[e.from]++;
    }
    if (node !== undefined) {
      return deg[resolveNodeIndex('outDegree', this, node)];
    }
    return deg;
  }

  /**
   * Sorted unique neighbor indices of `node`. For directed graphs returns union
   * of predecessors and successors.
   *
   * @param node - Vertex index or name
   * @returns Sorted unique adjacent vertex indices
   */
  neighbors(node: GraphNodeRef): number[] {
    const idx = resolveNodeIndex('neighbors', this, node);
    const set = new Set<number>();
    for (const e of this.edges) {
      if (e.from === idx) set.add(e.to);
      if (e.to === idx) set.add(e.from);
    }
    return [...set].sort((a, b) => a - b);
  }

  /**
   * Sorted unique predecessor indices `u` with an edge `u -> node`.
   *
   * @param node - Vertex index or name
   * @returns Sorted unique predecessor indices
   */
  predecessors(node: GraphNodeRef): number[] {
    const idx = resolveNodeIndex('predecessors', this, node);
    const set = new Set<number>();
    for (const e of this.edges) {
      if (e.to === idx) set.add(e.from);
      else if (!this.directed && e.from === idx) set.add(e.to);
    }
    return [...set].sort((a, b) => a - b);
  }

  /**
   * Sorted unique successor indices `v` with an edge `node -> v`.
   *
   * @param node - Vertex index or name
   * @returns Sorted unique successor indices
   */
  successors(node: GraphNodeRef): number[] {
    const idx = resolveNodeIndex('successors', this, node);
    const set = new Set<number>();
    for (const e of this.edges) {
      if (e.from === idx) set.add(e.to);
      else if (!this.directed && e.to === idx) set.add(e.from);
    }
    return [...set].sort((a, b) => a - b);
  }

  /**
   * Incoming edges targeting `node` (MATLAB `inedges`).
   *
   * @param node - Vertex index or name
   * @returns Edge indices, source node indices, and edge objects
   */
  inEdges(node: GraphNodeRef): IncidentEdgesResult {
    const idx = resolveNodeIndex('inEdges', this, node);
    const edgeIndices: number[] = [];
    const nodes: number[] = [];
    const edges: GraphEdge[] = [];
    for (let i = 0; i < this.edges.length; i++) {
      const e = this.edges[i];
      if (e.to === idx) {
        edgeIndices.push(i);
        nodes.push(e.from);
        edges.push(e);
      } else if (!this.directed && e.from === idx) {
        edgeIndices.push(i);
        nodes.push(e.to);
        edges.push(e);
      }
    }
    return { edgeIndices, nodes, edges };
  }

  /**
   * Outgoing edges leaving `node` (MATLAB `outedges`).
   *
   * @param node - Vertex index or name
   * @returns Edge indices, target node indices, and edge objects
   */
  outEdges(node: GraphNodeRef): IncidentEdgesResult {
    const idx = resolveNodeIndex('outEdges', this, node);
    const edgeIndices: number[] = [];
    const nodes: number[] = [];
    const edges: GraphEdge[] = [];
    for (let i = 0; i < this.edges.length; i++) {
      const e = this.edges[i];
      if (e.from === idx) {
        edgeIndices.push(i);
        nodes.push(e.to);
        edges.push(e);
      } else if (!this.directed && e.to === idx) {
        edgeIndices.push(i);
        nodes.push(e.from);
        edges.push(e);
      }
    }
    return { edgeIndices, nodes, edges };
  }

  /**
   * Return a new graph with an updated graph-level annotation entry.
   *
   * @param key - Annotation key
   * @param value - Annotation value
   * @returns New {@link Graph} or {@link Digraph}
   */
  withAnnotation(key: string, value: unknown): Graph {
    return this.create(this.nodes, this.edges, { ...this.annotations, [key]: value });
  }
}

/**
 * Immutable directed graph subclass of {@link Graph} (`directed === true`),
 * matching MATLAB `digraph` and Mathematica directed `Graph`.
 */
export class Digraph extends Graph {
  /**
   * Construct an immutable `Digraph`.
   *
   * @param nodes - Vertex descriptors
   * @param edges - Directed edge descriptors
   * @param annotations - Optional graph-level annotations
   */
  constructor(
    nodes: readonly GraphNode[] = [],
    edges: readonly GraphEdge[] = [],
    annotations: Readonly<Record<string, unknown>> = {}
  ) {
    super(nodes, edges, true, annotations);
  }
}

function isEdgeObjectArray(value: unknown): value is readonly GraphEdgeInput[] {
  if (!Array.isArray(value) || value.length === 0) return false;
  const first: unknown = value[0];
  return (
    typeof first === 'object' &&
    first !== null &&
    !Array.isArray(first) &&
    'from' in first &&
    'to' in first
  );
}

function isGraphSpecObject(value: unknown): value is GraphSpec {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  if (isGraphLike(value)) return false;
  if ('isDenseMatrix' in value || 'isSparseMatrix' in value || 'isMatrix' in value) return false;
  return (
    'edges' in value ||
    'nodes' in value ||
    'numNodes' in value ||
    'nodeNames' in value ||
    'annotations' in value
  );
}

function buildFromEdgesAndOptions(
  fn: string,
  directed: boolean,
  rawEdges: readonly (GraphEdgeInput | readonly [GraphNodeRef, GraphNodeRef, number?])[],
  opts: GraphConstructOptions = {}
): Graph {
  const omitSelfLoops = opts.omitSelfLoops ?? false;
  const nodes: GraphNode[] = [];
  const nameMap = new Map<string, number>();

  if (opts.nodes !== undefined) {
    for (let i = 0; i < opts.nodes.length; i++) {
      const spec = opts.nodes[i];
      nodes.push(freezeNode(i, spec.name, spec.attributes));
      if (spec.name !== undefined) nameMap.set(spec.name, i);
    }
  } else if (opts.nodeNames !== undefined) {
    for (let i = 0; i < opts.nodeNames.length; i++) {
      nodes.push(freezeNode(i, opts.nodeNames[i]));
      nameMap.set(opts.nodeNames[i], i);
    }
  }

  if (opts.numNodes !== undefined) {
    assertGraphNonNegativeInt(fn, 'numNodes', opts.numNodes);
    assertAllocSize(fn, [opts.numNodes]);
    if (opts.numNodes < nodes.length) {
      throw new RangeError(
        `${fn}: numNodes (${opts.numNodes}) is smaller than provided nodes (${nodes.length})`
      );
    }
    while (nodes.length < opts.numNodes) {
      nodes.push(freezeNode(nodes.length));
    }
  }

  const ensureNode = (ref: GraphNodeRef): number => {
    if (typeof ref === 'number') {
      assertGraphNonNegativeInt(fn, 'node', ref);
      if (ref >= nodes.length) {
        assertAllocSize(fn, [ref + 1]);
        while (nodes.length <= ref) {
          nodes.push(freezeNode(nodes.length));
        }
      }
      return ref;
    }
    if (typeof ref === 'string') {
      if (ref.length === 0) throw new TypeError(`${fn}: node name must be a non-empty string`);
      const existing = nameMap.get(ref);
      if (existing !== undefined) return existing;
      const id = nodes.length;
      nodes.push(freezeNode(id, ref));
      nameMap.set(ref, id);
      return id;
    }
    throw new TypeError(`${fn}: vertex reference must be a number or string`);
  };

  const edges: GraphEdge[] = [];
  for (const raw of rawEdges) {
    if (Array.isArray(raw)) {
      if (raw.length < 2) {
        throw new TypeError(`${fn}: edge tuple must have at least 2 elements [from, to]`);
      }
      const u = ensureNode(raw[0]);
      const v = ensureNode(raw[1]);
      const w = raw.length >= 3 && raw[2] !== undefined ? raw[2] : 1;
      assertGraphFiniteNumber(fn, 'weight', w);
      if (omitSelfLoops && u === v) continue;
      edges.push(freezeEdge(u, v, w, directed));
    } else {
      const e = raw as GraphEdgeInput;
      const u = ensureNode(e.from);
      const v = ensureNode(e.to);
      const w = e.weight ?? 1;
      assertGraphFiniteNumber(fn, 'weight', w);
      if (e.capacity !== undefined) assertGraphFiniteNumber(fn, 'capacity', e.capacity);
      if (omitSelfLoops && u === v) continue;
      edges.push(freezeEdge(u, v, w, directed, e.capacity, e.attributes));
    }
  }

  return directed
    ? new Digraph(nodes, edges, opts.annotations ?? {})
    : new Graph(nodes, edges, false, opts.annotations ?? {});
}

function isReadonlyStringArray(
  value: GraphConstructOptions | readonly string[] | undefined
): value is readonly string[] {
  return Array.isArray(value);
}

function buildFromAdjacency(
  fn: string,
  directed: boolean,
  adjInput: NativeMatrixInput<number[][]>,
  optionsOrNames?: GraphConstructOptions | readonly string[]
): Graph {
  const opts: GraphConstructOptions = isReadonlyStringArray(optionsOrNames)
    ? { nodeNames: optionsOrNames }
    : (optionsOrNames ?? {});
  const { adj } = extractSquareAdjacency(fn, adjInput);
  const n = adj.length;
  const omitSelfLoops = opts.omitSelfLoops ?? false;
  const triangle = opts.triangle ?? 'full';

  if (!directed && triangle === 'full' && !isSymmetricMatrix(adj)) {
    throw new RangeError(
      `${fn}: adjacency matrix must be symmetric for an undirected graph (pass triangle: 'upper' | 'lower' or use digraph)`
    );
  }

  if (opts.nodeNames !== undefined && opts.nodeNames.length !== n) {
    throw new RangeError(
      `${fn}: nodeNames length (${opts.nodeNames.length}) must equal matrix size (${n})`
    );
  }

  const nodes: GraphNode[] = Array.from({ length: n }, (_, i) => {
    const spec = opts.nodes?.[i];
    const name = spec?.name ?? opts.nodeNames?.[i];
    return freezeNode(i, name, spec?.attributes);
  });

  const edges: GraphEdge[] = [];
  if (directed) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (omitSelfLoops && i === j) continue;
        const w = adj[i][j];
        if (hasFiniteEdge(w)) {
          edges.push(freezeEdge(i, j, w, true));
        }
      }
    }
    return new Digraph(nodes, edges, opts.annotations ?? {});
  }

  for (let i = 0; i < n; i++) {
    const startJ = triangle === 'lower' ? 0 : i;
    const endJ = triangle === 'lower' ? i : n - 1;
    for (let j = startJ; j <= endJ; j++) {
      if (omitSelfLoops && i === j) continue;
      const w = adj[i][j];
      if (hasFiniteEdge(w)) {
        edges.push(freezeEdge(i, j, w, false));
      }
    }
  }
  return new Graph(nodes, edges, false, opts.annotations ?? {});
}

function buildGraphInternal(fn: string, directed: boolean, args: readonly unknown[]): Graph {
  if (args.length === 0) {
    return directed ? new Digraph() : new Graph();
  }

  const first = args[0];

  // 1. Copy from existing Graph / Digraph
  if (isGraphLike(first)) {
    if (directed) {
      const nextEdges: GraphEdge[] = [];
      for (const e of first.edges) {
        nextEdges.push(freezeEdge(e.from, e.to, e.weight, true, e.capacity, e.attributes));
        if (!first.directed && e.from !== e.to) {
          nextEdges.push(freezeEdge(e.to, e.from, e.weight, true, e.capacity, e.attributes));
        }
      }
      return new Digraph(first.nodes, nextEdges, first.annotations);
    }
    return new Graph(first.nodes, first.edges, false, first.annotations);
  }

  // 2. Empty graph with `n` vertices: graph(n[, opts])
  if (typeof first === 'number') {
    assertGraphNonNegativeInt(fn, 'numNodes', first);
    assertAllocSize(fn, [first]);
    const second = args[1];
    const opts: GraphConstructOptions = Array.isArray(second)
      ? { nodeNames: second as readonly string[], numNodes: first }
      : { ...((second as GraphConstructOptions | undefined) ?? {}), numNodes: first };
    return buildFromEdgesAndOptions(fn, directed, [], opts);
  }

  // 3. Structured GraphSpec object: graph({ edges, numNodes, nodeNames, ... })
  if (isGraphSpecObject(first)) {
    return buildFromEdgesAndOptions(fn, directed, first.edges ?? [], first);
  }

  // 4. Edge object array: graph([{ from, to, weight? }, ...], opts?)
  if (isEdgeObjectArray(first)) {
    const opts = (args[1] as GraphConstructOptions | undefined) ?? {};
    return buildFromEdgesAndOptions(fn, directed, first, opts);
  }

  // 5. MATLAB edge-vector syntax: graph(s, t[, weights[, numNodesOrNames[, opts]]])
  if (
    args.length >= 2 &&
    (Array.isArray(first) || typeof first === 'string') &&
    (Array.isArray(args[1]) || typeof args[1] === 'string' || typeof args[1] === 'number') &&
    !(Array.isArray(first) && first.length > 0 && Array.isArray(first[0]))
  ) {
    const sRaw = Array.isArray(first) ? first : [first];
    const tRaw = Array.isArray(args[1]) ? args[1] : [args[1]];
    // Guard against graph(adjMatrix, nodeNames) where adjMatrix is empty []
    const isEmptyMatrixWithNames =
      Array.isArray(first) &&
      first.length === 0 &&
      Array.isArray(args[1]) &&
      args[1].length > 0 &&
      typeof args[1][0] === 'string';
    if (!isEmptyMatrixWithNames) {
      const len = Math.max(sRaw.length, tRaw.length);
      if (
        (sRaw.length !== 1 && sRaw.length !== len) ||
        (tRaw.length !== 1 && tRaw.length !== len)
      ) {
        throw new RangeError(`${fn}: s and t must have equal lengths or length 1`);
      }
      const wArg = args[2];
      let weights: readonly number[] | undefined;
      let fourth = args[3];
      let fifth = args[4];
      if (wArg !== undefined) {
        if (typeof wArg === 'number') {
          weights = [wArg];
        } else if (Array.isArray(wArg) && (wArg.length === 0 || typeof wArg[0] === 'number')) {
          weights = wArg as readonly number[];
        } else {
          // Shift: caller passed graph(s, t, opts) without weights
          fourth = wArg;
          fifth = args[3];
        }
      }
      if (weights !== undefined && weights.length !== 1 && weights.length !== len) {
        throw new RangeError(`${fn}: weights must have length ${len} or 1`);
      }

      const opts: GraphConstructOptions = {
        ...(typeof fourth === 'number'
          ? { numNodes: fourth }
          : Array.isArray(fourth)
            ? { nodeNames: fourth as readonly string[] }
            : ((fourth as GraphConstructOptions | undefined) ?? {})),
        ...((fifth as GraphConstructOptions | undefined) ?? {}),
      };

      const rawEdges: GraphEdgeInput[] = [];
      for (let i = 0; i < len; i++) {
        const u = sRaw[sRaw.length === 1 ? 0 : i] as GraphNodeRef;
        const v = tRaw[tRaw.length === 1 ? 0 : i] as GraphNodeRef;
        const w = weights !== undefined ? weights[weights.length === 1 ? 0 : i] : 1;
        rawEdges.push({ from: u, to: v, weight: w });
      }
      return buildFromEdgesAndOptions(fn, directed, rawEdges, opts);
    }
  }

  // 6. Square adjacency matrix: graph(adj[, optsOrNodeNames])
  return buildFromAdjacency(
    fn,
    directed,
    first as NativeMatrixInput<number[][]>,
    args[1] as GraphConstructOptions | readonly string[] | undefined
  );
}

/**
 * Construct an immutable undirected {@link Graph} (MATLAB `graph` / Mathematica `Graph`).
 *
 * Supported call forms:
 * - `graph()` — empty graph with 0 vertices
 * - `graph(n[, nodeNames | options])` — edgeless graph on `n` vertices
 * - `graph(adj[, nodeNames | options])` — from symmetric adjacency matrix
 * - `graph(s, t[, weights[, numNodes | nodeNames | options]])` — from parallel endpoint arrays
 * - `graph(edges[, options])` — from `{ from, to, weight?, capacity?, attributes? }[]`
 * - `graph({ edges, numNodes, nodeNames, nodes, annotations, omitSelfLoops })` — from spec object
 *
 * @returns Immutable undirected {@link Graph}
 */
export function graph(): Graph;
export function graph(n: number, optionsOrNames?: GraphConstructOptions | readonly string[]): Graph;
export function graph(spec: GraphSpec): Graph;
export function graph(edges: readonly GraphEdgeInput[], options?: GraphConstructOptions): Graph;
export function graph(
  adj: NativeMatrixInput<number[][]>,
  optionsOrNames?: GraphConstructOptions | readonly string[]
): Graph;
export function graph(
  s: readonly GraphNodeRef[],
  t: readonly GraphNodeRef[],
  weights?: number | readonly number[],
  numNodesOrNames?: number | readonly string[] | GraphConstructOptions,
  options?: GraphConstructOptions
): Graph;
export function graph(existing: GraphLike): Graph;
export function graph(...args: unknown[]): Graph {
  return buildGraphInternal('graph', false, args);
}

/**
 * Construct an immutable directed {@link Digraph} (MATLAB `digraph` / Mathematica directed `Graph`).
 *
 * Supports the same overloads as {@link graph}, accepting asymmetric adjacency
 * matrices directly.
 *
 * @returns Immutable directed {@link Digraph}
 */
export function digraph(): Digraph;
export function digraph(
  n: number,
  optionsOrNames?: GraphConstructOptions | readonly string[]
): Digraph;
export function digraph(spec: GraphSpec): Digraph;
export function digraph(edges: readonly GraphEdgeInput[], options?: GraphConstructOptions): Digraph;
export function digraph(
  adj: NativeMatrixInput<number[][]>,
  optionsOrNames?: GraphConstructOptions | readonly string[]
): Digraph;
export function digraph(
  s: readonly GraphNodeRef[],
  t: readonly GraphNodeRef[],
  weights?: number | readonly number[],
  numNodesOrNames?: number | readonly string[] | GraphConstructOptions,
  options?: GraphConstructOptions
): Digraph;
export function digraph(existing: GraphLike): Digraph;
export function digraph(...args: unknown[]): Digraph {
  return buildGraphInternal('digraph', true, args) as Digraph;
}
