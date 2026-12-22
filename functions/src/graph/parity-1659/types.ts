/**
 * Shared types and input-validation helpers for the MathTS graph API (#1659).
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';

/** Reference to a graph vertex by 0-based numeric index or unique string name. */
export type GraphNodeRef = number | string;

/** Vertex descriptor stored on a {@link Graph} or {@link Digraph}. */
export interface GraphNode {
  /** 0-based vertex index. */
  readonly id: number;
  /** Optional unique string name for the vertex. */
  readonly name?: string;
  /** Optional arbitrary vertex attributes / annotations. */
  readonly attributes?: Readonly<Record<string, unknown>>;
}

/** Edge descriptor stored on a {@link Graph} or {@link Digraph}. */
export interface GraphEdge {
  /** 0-based source vertex index (for undirected graphs normalized so `from <= to`). */
  readonly from: number;
  /** 0-based target vertex index. */
  readonly to: number;
  /** Numeric edge weight (defaults to `1`). */
  readonly weight: number;
  /** Optional flow capacity for network-flow algorithms. */
  readonly capacity?: number;
  /** Optional arbitrary edge attributes / annotations. */
  readonly attributes?: Readonly<Record<string, unknown>>;
}

/** Directed edge specification returned by {@link directedEdge}. */
export interface DirectedEdgeSpec {
  /** Source vertex index or name. */
  readonly from: GraphNodeRef;
  /** Target vertex index or name. */
  readonly to: GraphNodeRef;
  /** Numeric edge weight (defaults to `1`). */
  readonly weight: number;
  /** Discriminant indicating a directed edge. */
  readonly directed: true;
  /** Optional edge capacity. */
  readonly capacity?: number;
  /** Optional arbitrary edge attributes. */
  readonly attributes?: Readonly<Record<string, unknown>>;
}

/** Flexible edge input accepted when constructing or mutating graphs. */
export interface GraphEdgeInput {
  /** Source vertex index or name. */
  readonly from: GraphNodeRef;
  /** Target vertex index or name. */
  readonly to: GraphNodeRef;
  /** Numeric edge weight (defaults to `1`). */
  readonly weight?: number;
  /** Optional edge capacity. */
  readonly capacity?: number;
  /** Optional arbitrary edge attributes. */
  readonly attributes?: Readonly<Record<string, unknown>>;
}

/** Multi-edge weight reduction strategy when collapsing parallel edges. */
export type EdgeAggregation = 'first' | 'sum' | 'min' | 'max' | 'mean';

/** Options controlling adjacency-matrix materialization from a graph object. */
export interface ToAdjacencyOptions {
  /** When `false`, writes `1` (or edge multiplicity for `'sum'`) instead of edge weights. Default `true`. */
  readonly weighted?: boolean;
  /** How parallel edges between the same endpoints are combined. Default `'sum'`. */
  readonly multiEdge?: EdgeAggregation;
}

/** Structural interface satisfied by {@link Graph} and {@link Digraph} instances. */
export interface GraphLike {
  /** Internal brand distinguishing graph objects from plain records. */
  readonly isGraph: true;
  /** Whether edges are directed (`true` for {@link Digraph}). */
  readonly directed: boolean;
  /** Ordered list of vertices (`0..nodes.length - 1`). */
  readonly nodes: readonly GraphNode[];
  /** Ordered list of edges (may include parallel edges and self-loops). */
  readonly edges: readonly GraphEdge[];
  /** Graph-level annotations. */
  readonly annotations: Readonly<Record<string, unknown>>;
  /** Materialize a dense `n x n` adjacency matrix. */
  toAdjacency(options?: ToAdjacencyOptions): number[][];
}

/** Input accepted by graph algorithms: a {@link Graph}/{@link Digraph} or dense/matrix adjacency. */
export type GraphInput = GraphLike | NativeMatrixInput<number[][]>;

/** Extracted representation of a {@link GraphInput}. */
export interface ExtractedGraphMatrix {
  /** Dense `n x n` adjacency matrix. */
  readonly adj: number[][];
  /** Explicit directed flag if input was a {@link GraphLike}, otherwise `null`. */
  readonly graphDirected: boolean | null;
  /** Original graph object if input was a {@link GraphLike}, otherwise `null`. */
  readonly graph: GraphLike | null;
}

/**
 * Type guard checking whether a value is a {@link GraphLike} object.
 *
 * @param value - Candidate value
 * @returns `true` if `value` is a MathTS `Graph` or `Digraph`
 */
export function isGraphLike(value: unknown): value is GraphLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    'isGraph' in value &&
    (value as { isGraph?: unknown }).isGraph === true &&
    'nodes' in value &&
    'edges' in value &&
    typeof (value as { toAdjacency?: unknown }).toAdjacency === 'function'
  );
}

/**
 * Validate that `value` is a finite non-negative integer.
 *
 * @param fn - Function name for error context
 * @param name - Parameter name
 * @param value - Candidate number
 * @throws `RangeError` if `value` is not a non-negative safe integer
 */
export function assertGraphNonNegativeInt(fn: string, name: string, value: number): void {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${fn}: ${name} must be a non-negative integer`);
  }
}

/**
 * Validate that `value` is a finite positive integer (`>= 1`).
 *
 * @param fn - Function name for error context
 * @param name - Parameter name
 * @param value - Candidate number
 * @throws `RangeError` if `value` is not a positive safe integer
 */
export function assertGraphPositiveInt(fn: string, name: string, value: number): void {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`${fn}: ${name} must be a positive integer`);
  }
}

/**
 * Validate that `value` is a finite number.
 *
 * @param fn - Function name for error context
 * @param name - Parameter name
 * @param value - Candidate number
 * @throws `RangeError` if `value` is `NaN`, infinite, or not a number
 */
export function assertGraphFiniteNumber(fn: string, name: string, value: number): void {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be a finite number`);
  }
}

/**
 * Return `true` when an adjacency-matrix weight represents a present edge
 * (finite and non-zero).
 *
 * @param weight - Matrix entry
 * @returns `true` if `weight` is finite and non-zero
 */
export function hasFiniteEdge(weight: number): boolean {
  return Number.isFinite(weight) && weight !== 0;
}

/**
 * Check whether a square numeric matrix is symmetric (`adj[i][j] === adj[j][i]`
 * using `Object.is` / NaN-safe equality).
 *
 * @param adj - Square numeric matrix
 * @returns `true` if symmetric
 */
export function isSymmetricMatrix(adj: readonly (readonly number[])[]): boolean {
  const n = adj.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = adj[i][j];
      const b = adj[j][i];
      if (a !== b && !(Number.isNaN(a) && Number.isNaN(b))) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Extract and validate a square numeric adjacency matrix from a {@link GraphInput}.
 *
 * Throws `TypeError` on non-graph, non-matrix inputs and `RangeError` on non-square
 * matrices so invalid or scalar inputs fail fast and cleanly.
 *
 * @param fn - Calling function name for diagnostics
 * @param input - Graph object or dense/MathTS adjacency matrix
 * @param options - Optional adjacency materialization options
 * @returns Extracted dense matrix and optional source graph metadata
 */
export function extractSquareAdjacency(
  fn: string,
  input: GraphInput,
  options?: ToAdjacencyOptions
): ExtractedGraphMatrix {
  if (isGraphLike(input)) {
    return {
      adj: input.toAdjacency(options),
      graphDirected: input.directed,
      graph: input,
    };
  }
  if (input === null || input === undefined || typeof input !== 'object') {
    throw new TypeError(`${fn}: expected a Graph, Digraph, or square adjacency matrix`);
  }
  let rows: unknown;
  try {
    rows = nativeMatrixRows(input);
  } catch {
    throw new TypeError(`${fn}: expected a Graph, Digraph, or square adjacency matrix`);
  }
  if (!Array.isArray(rows)) {
    throw new TypeError(`${fn}: expected a Graph, Digraph, or square adjacency matrix`);
  }
  const n = rows.length;
  const adj: number[][] = new Array(n);
  for (let i = 0; i < n; i++) {
    const row: unknown = rows[i];
    if (!Array.isArray(row)) {
      throw new TypeError(`${fn}: adjacency matrix row ${i} must be an array`);
    }
    if (row.length !== n) {
      throw notSquareError(
        `${fn}: adjacency matrix must be square (row ${i} has length ${row.length}, expected ${n})`
      );
    }
    const copy = new Array<number>(n);
    for (let j = 0; j < n; j++) {
      const v: unknown = row[j];
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: adjacency matrix entry [${i}][${j}] must be a number`);
      }
      copy[j] = v;
    }
    adj[i] = copy;
  }
  return { adj, graphDirected: null, graph: null };
}

/**
 * Resolve whether an algorithm should treat `input` as directed.
 *
 * Explicit `directed` overrides everything; otherwise a {@link GraphLike} uses
 * its own `directed` flag, and a dense matrix defaults to `!isSymmetricMatrix(adj)`
 * unless `defaultForMatrix` is provided.
 *
 * @param extracted - Result of {@link extractSquareAdjacency}
 * @param explicit - Caller-specified directed flag
 * @param defaultForMatrix - Optional override for raw matrix default (`'auto'` detects asymmetry)
 * @returns Effective directedness boolean
 */
export function resolveDirected(
  extracted: ExtractedGraphMatrix,
  explicit?: boolean,
  defaultForMatrix: 'auto' | boolean = 'auto'
): boolean {
  if (explicit !== undefined) return explicit;
  if (extracted.graphDirected !== null) return extracted.graphDirected;
  if (defaultForMatrix !== 'auto') return defaultForMatrix;
  return !isSymmetricMatrix(extracted.adj);
}

/**
 * Validate that a numeric vertex index is an integer in `[0, n - 1]`.
 *
 * @param fn - Calling function name
 * @param name - Parameter label
 * @param idx - Candidate index
 * @param n - Number of vertices
 */
export function assertNodeInBounds(fn: string, name: string, idx: number, n: number): void {
  if (typeof idx !== 'number' || !Number.isSafeInteger(idx)) {
    throw new RangeError(`${fn}: ${name} must be an integer`);
  }
  if (idx < 0 || idx >= n) {
    throw new RangeError(`${fn}: ${name} (${idx}) out of bounds for ${n} nodes`);
  }
}

/**
 * Resolve a {@link GraphNodeRef} (0-based index or node name) to a 0-based index.
 *
 * @param fn - Calling function name
 * @param graph - Graph object or vertex count
 * @param ref - Numeric index or string name
 * @returns Validated 0-based node index
 */
export function resolveNodeIndex(fn: string, graph: GraphLike | number, ref: GraphNodeRef): number {
  if (typeof ref === 'number') {
    const n = typeof graph === 'number' ? graph : graph.nodes.length;
    assertNodeInBounds(fn, 'node', ref, n);
    return ref;
  }
  if (typeof ref === 'string') {
    if (typeof graph === 'number') {
      throw new TypeError(
        `${fn}: string node name "${ref}" requires a Graph object with named nodes`
      );
    }
    const idx = graph.nodes.findIndex((node) => node.name === ref);
    if (idx === -1) {
      throw new RangeError(`${fn}: node "${ref}" not found`);
    }
    return idx;
  }
  throw new TypeError(`${fn}: node reference must be a number or string`);
}

/**
 * Combine an array of parallel edge weights using the chosen {@link EdgeAggregation}.
 *
 * @param weights - Non-empty list of edge weights
 * @param strategy - Aggregation mode
 * @returns Combined numeric weight
 */
export function aggregateWeights(weights: readonly number[], strategy: EdgeAggregation): number {
  if (weights.length === 0) return 0;
  switch (strategy) {
    case 'first':
      return weights[0];
    case 'sum': {
      let s = 0;
      for (const w of weights) s += w;
      return s;
    }
    case 'min': {
      let m = weights[0];
      for (let i = 1; i < weights.length; i++) {
        if (weights[i] < m) m = weights[i];
      }
      return m;
    }
    case 'max': {
      let m = weights[0];
      for (let i = 1; i < weights.length; i++) {
        if (weights[i] > m) m = weights[i];
      }
      return m;
    }
    case 'mean': {
      let s = 0;
      for (const w of weights) s += w;
      return s / weights.length;
    }
  }
}
