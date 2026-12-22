/**
 * Core graph representation, validation, and `UndirectedEdge` helper for
 * graph & network parity part 3 (#1661).
 *
 * The `P3Graph` structural interface matches `#1659`'s `GraphLike` object
 * model so graphs created by any part of the MathTS graph suite interoperate
 * seamlessly without circular barrel imports.
 *
 * @packageDocumentation
 */

import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../matrix-functions/acceleration/native-matrix-rows.js';

/** Reference to a graph vertex by 0-based numeric index or unique string label. */
export type P3VertexRef = number | string;

/** Multi-edge aggregation strategy when converting graphs to matrices or simplifying. */
export type P3EdgeAggregation = 'first' | 'sum' | 'min' | 'max' | 'mean';

/** Vertex descriptor stored on a {@link P3Graph}. */
export interface P3GraphNode {
  /** 0-based vertex index. */
  readonly id: number;
  /** Optional unique string name / label for the vertex. */
  readonly name?: string;
  /** Optional vertex attributes (coordinates, weights, capacities, visual style, etc.). */
  readonly attributes?: Readonly<Record<string, unknown>>;
}

/** Edge descriptor stored on a {@link P3Graph}. */
export interface P3GraphEdge {
  /** 0-based source vertex index (for undirected edges normalized so `from <= to`). */
  readonly from: number;
  /** 0-based target vertex index. */
  readonly to: number;
  /** Numeric edge weight (defaults to `1`). */
  readonly weight: number;
  /** Explicit per-edge directionality flag (present on mixed graphs or explicit edge specs). */
  readonly directed?: boolean;
  /** Optional flow capacity. */
  readonly capacity?: number;
  /** Optional arbitrary edge attributes (tags, bond order, traced pixel paths, etc.). */
  readonly attributes?: Readonly<Record<string, unknown>>;
}

/** Options controlling adjacency-matrix materialization on {@link P3Graph.toAdjacency}. */
export interface P3ToAdjacencyOptions {
  /** When `false`, writes `1` (or multiplicity for `'sum'`) instead of weights. Default `true`. */
  readonly weighted?: boolean;
  /** How parallel edges between the same endpoints are combined. Default `'sum'`. */
  readonly multiEdge?: P3EdgeAggregation;
  /** Fill value for missing edges. Default `0`. */
  readonly absentValue?: number;
}

/** Structural graph object interoperable with `#1659`'s `GraphLike`. */
export interface P3Graph {
  /** Brand distinguishing MathTS graph objects from plain records. */
  readonly isGraph: true;
  /** Whether the graph defaults to directed edges. */
  readonly directed: boolean;
  /** Ordered list of vertices (`0..nodes.length - 1`). */
  readonly nodes: readonly P3GraphNode[];
  /** Ordered list of edges (may include parallel edges, self-loops, or mixed edges). */
  readonly edges: readonly P3GraphEdge[];
  /** Graph-level annotations and metadata. */
  readonly annotations: Readonly<Record<string, unknown>>;
  /** Materialize a dense `n x n` adjacency matrix. */
  toAdjacency(options?: P3ToAdjacencyOptions): number[][];
}

/** Undirected edge specification returned by {@link UndirectedEdge}. */
export interface UndirectedEdgeSpec {
  /** First endpoint vertex index or name. */
  readonly from: P3VertexRef;
  /** Second endpoint vertex index or name. */
  readonly to: P3VertexRef;
  /** Numeric edge weight (defaults to `1`). */
  readonly weight: number;
  /** Discriminant indicating an undirected edge. */
  readonly directed: false;
  /** Optional edge capacity. */
  readonly capacity?: number;
  /** Optional edge attributes. */
  readonly attributes?: Readonly<Record<string, unknown>>;
}

/** Options accepted by {@link UndirectedEdge}. */
export interface UndirectedEdgeOptions {
  /** Numeric edge weight (defaults to `1`). */
  readonly weight?: number;
  /** Optional flow capacity. */
  readonly capacity?: number;
  /** Optional arbitrary edge attributes. */
  readonly attributes?: Readonly<Record<string, unknown>>;
}

/** Compressed Sparse Row (CSR) matrix input accepted by csgraph routines. */
export interface P3CsrMatrixInput {
  /** Row pointer array of length `shape[0] + 1`. */
  readonly indptr: readonly number[] | Int32Array | Uint32Array;
  /** Column index array of length `nnz`. */
  readonly indices: readonly number[] | Int32Array | Uint32Array;
  /** Nonzero entry values of length `nnz`. */
  readonly data: readonly number[] | Float64Array | Float32Array;
  /** Matrix dimensions `[rows, cols]`. */
  readonly shape: readonly [number, number];
}

/** Rectangular dense, MathTS Matrix, or CSR matrix input for csgraph algorithms. */
export type P3MatrixInput = NativeMatrixInput<number[][]> | P3CsrMatrixInput;

/** Flexible graph input accepted by all graph parity functions. */
export type P3GraphInput = P3Graph | NativeMatrixInput<number[][]>;

/** Flexible edge input accepted when constructing graphs from edge lists. */
export interface P3EdgeInput {
  /** Source endpoint. */
  readonly from: P3VertexRef;
  /** Target endpoint. */
  readonly to: P3VertexRef;
  /** Optional numeric weight (default `1`). */
  readonly weight?: number;
  /** Optional explicit directionality override. */
  readonly directed?: boolean;
  /** Optional flow capacity. */
  readonly capacity?: number;
  /** Optional arbitrary edge attributes. */
  readonly attributes?: Readonly<Record<string, unknown>>;
}

/** Edge input as either an object or a `[from, to, weight?]` tuple. */
export type P3EdgeLike = P3EdgeInput | readonly [P3VertexRef, P3VertexRef, number?];

/**
 * Validate that `value` is a finite number.
 *
 * @internal
 */
export function p3AssertFiniteNumber(value: unknown, label: string): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${label}: expected a finite number`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${label}: expected a finite number, got ${value}`);
  }
  return value;
}

/**
 * Validate that `value` is a non-negative integer.
 *
 * @internal
 */
export function p3AssertNonNegInt(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${label}: expected a non-negative integer`);
  }
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${label}: expected an integer >= 0, got ${value}`);
  }
  return value;
}

/**
 * Validate that `value` is a positive integer (`>= 1`).
 *
 * @internal
 */
export function p3AssertPositiveInt(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${label}: expected a positive integer`);
  }
  if (!Number.isInteger(value) || value < 1) {
    throw new RangeError(`${label}: expected an integer >= 1, got ${value}`);
  }
  return value;
}

/**
 * Determine whether a value is a MathTS graph object (`P3Graph` / `GraphLike`).
 *
 * @internal
 */
export function p3IsGraphObject(value: unknown): value is P3Graph {
  if (typeof value !== 'object' || value === null) return false;
  if (
    !('isGraph' in value) ||
    !('directed' in value) ||
    !('nodes' in value) ||
    !('edges' in value) ||
    !('toAdjacency' in value)
  ) {
    return false;
  }
  return (
    value.isGraph === true &&
    typeof value.directed === 'boolean' &&
    Array.isArray(value.nodes) &&
    Array.isArray(value.edges) &&
    typeof value.toAdjacency === 'function'
  );
}

/**
 * Determine whether a value is a CSR sparse matrix descriptor `{ indptr, indices, data, shape }`.
 *
 * @internal
 */
export function p3IsCsrMatrix(value: unknown): value is P3CsrMatrixInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  if (!('indptr' in value) || !('indices' in value) || !('data' in value) || !('shape' in value)) {
    return false;
  }
  const shape = value.shape;
  return (
    Array.isArray(shape) &&
    shape.length === 2 &&
    typeof shape[0] === 'number' &&
    typeof shape[1] === 'number'
  );
}

/**
 * Unpack a dense 2D array, MathTS Matrix, or CSR sparse matrix into a validated
 * rectangular `number[][]` matrix.
 *
 * @internal
 */
export function p3ExtractRectMatrix(
  input: P3MatrixInput,
  label: string,
  options?: { readonly allowInfinity?: boolean }
): { readonly rows: number; readonly cols: number; readonly matrix: number[][] } {
  const allowInfinity = options?.allowInfinity ?? false;

  if (input === null || input === undefined) {
    throw new TypeError(`${label}: matrix input cannot be null or undefined`);
  }

  if (p3IsCsrMatrix(input)) {
    const rows = p3AssertNonNegInt(input.shape[0], `${label} shape[0]`);
    const cols = p3AssertNonNegInt(input.shape[1], `${label} shape[1]`);
    if (input.indptr.length !== rows + 1) {
      throw new RangeError(`${label}: CSR indptr length must equal rows + 1`);
    }
    const nnz = input.indices.length;
    if (input.data.length !== nnz) {
      throw new RangeError(`${label}: CSR indices and data must have the same length`);
    }
    const matrix: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
    for (let r = 0; r < rows; r++) {
      const start = input.indptr[r];
      const end = input.indptr[r + 1];
      if (
        !Number.isInteger(start) ||
        !Number.isInteger(end) ||
        start < 0 ||
        end < start ||
        end > nnz
      ) {
        throw new RangeError(`${label}: invalid CSR indptr bounds at row ${r}`);
      }
      for (let idx = start; idx < end; idx++) {
        const c = input.indices[idx];
        if (!Number.isInteger(c) || c < 0 || c >= cols) {
          throw new RangeError(`${label}: CSR column index ${c} out of range [0, ${cols})`);
        }
        const val = input.data[idx];
        if (
          typeof val !== 'number' ||
          Number.isNaN(val) ||
          (!allowInfinity && !Number.isFinite(val))
        ) {
          throw new RangeError(`${label}: invalid matrix entry ${String(val)} at (${r}, ${c})`);
        }
        matrix[r][c] += val;
      }
    }
    return { rows, cols, matrix };
  }

  let rawRows: number[][];
  try {
    rawRows = nativeMatrixRows(input);
  } catch {
    throw new TypeError(`${label}: expected a 2D numeric array, Matrix, or CSR sparse matrix`);
  }

  if (!Array.isArray(rawRows)) {
    throw new TypeError(`${label}: expected a 2D numeric matrix`);
  }
  const rows = rawRows.length;
  if (rows === 0) {
    return { rows: 0, cols: 0, matrix: [] };
  }
  if (!Array.isArray(rawRows[0])) {
    throw new TypeError(`${label}: expected a 2D numeric matrix`);
  }
  const cols = rawRows[0].length;
  const matrix: number[][] = new Array<number[]>(rows);
  for (let r = 0; r < rows; r++) {
    const row = rawRows[r];
    if (!Array.isArray(row) || row.length !== cols) {
      throw new RangeError(`${label}: matrix rows must all have length ${cols}`);
    }
    const copy = new Array<number>(cols);
    for (let c = 0; c < cols; c++) {
      const val = row[c];
      if (typeof val !== 'number') {
        throw new TypeError(`${label}: matrix entry at (${r}, ${c}) must be a number`);
      }
      if (Number.isNaN(val) || (!allowInfinity && !Number.isFinite(val))) {
        throw new RangeError(`${label}: invalid matrix entry ${val} at (${r}, ${c})`);
      }
      copy[c] = val;
    }
    matrix[r] = copy;
  }
  return { rows, cols, matrix };
}

/**
 * Unpack a square `n x n` matrix from a dense array, MathTS Matrix, or CSR input.
 *
 * @internal
 */
export function p3ExtractSquareMatrix(
  input: P3MatrixInput,
  label: string,
  options?: { readonly allowInfinity?: boolean }
): { readonly n: number; readonly matrix: number[][] } {
  const { rows, cols, matrix } = p3ExtractRectMatrix(input, label, options);
  if (rows !== cols) {
    throw new RangeError(`${label}: expected a square matrix, got ${rows}x${cols}`);
  }
  return { n: rows, matrix };
}

/**
 * Determine whether an individual edge in a graph is directed.
 *
 * @internal
 */
export function p3IsEdgeDirected(graph: P3Graph, edge: P3GraphEdge): boolean {
  return edge.directed !== undefined ? edge.directed : graph.directed;
}

/**
 * Combine multiple parallel edge weights according to `aggregation`.
 *
 * @internal
 */
export function p3AggregateWeights(
  weights: readonly number[],
  aggregation: P3EdgeAggregation
): number {
  if (weights.length === 0) return 0;
  switch (aggregation) {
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

/**
 * Check if a square numeric matrix is symmetric.
 *
 * @internal
 */
export function p3IsSymmetricMatrix(matrix: readonly (readonly number[])[]): boolean {
  const n = matrix.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (matrix[i][j] !== matrix[j][i]) return false;
    }
  }
  return true;
}

function freezeNode(node: P3GraphNode): P3GraphNode {
  const out: { id: number; name?: string; attributes?: Readonly<Record<string, unknown>> } = {
    id: node.id,
  };
  if (node.name !== undefined) out.name = node.name;
  if (node.attributes !== undefined) out.attributes = Object.freeze({ ...node.attributes });
  return Object.freeze(out);
}

function freezeEdge(edge: P3GraphEdge, graphDirected: boolean): P3GraphEdge {
  const isDir = edge.directed !== undefined ? edge.directed : graphDirected;
  const from = !isDir && edge.from > edge.to ? edge.to : edge.from;
  const to = !isDir && edge.from > edge.to ? edge.from : edge.to;
  const out: {
    from: number;
    to: number;
    weight: number;
    directed?: boolean;
    capacity?: number;
    attributes?: Readonly<Record<string, unknown>>;
  } = {
    from,
    to,
    weight: edge.weight,
  };
  if (edge.directed !== undefined) out.directed = edge.directed;
  if (edge.capacity !== undefined) out.capacity = edge.capacity;
  if (edge.attributes !== undefined) out.attributes = Object.freeze({ ...edge.attributes });
  return Object.freeze(out);
}

/**
 * Construct an immutable {@link P3Graph} instance compatible with `#1659`'s `GraphLike`.
 *
 * @internal
 */
export function p3BuildGraph(params: {
  readonly directed: boolean;
  readonly nodes: readonly P3GraphNode[];
  readonly edges: readonly P3GraphEdge[];
  readonly annotations?: Readonly<Record<string, unknown>>;
}): P3Graph {
  const nodes = Object.freeze(params.nodes.map((node, idx) => freezeNode({ ...node, id: idx })));
  const edges = Object.freeze(params.edges.map((e) => freezeEdge(e, params.directed)));
  const annotations = Object.freeze({ ...(params.annotations ?? {}) });
  const directed = params.directed;

  const toAdjacency = (options?: P3ToAdjacencyOptions): number[][] => {
    const weighted = options?.weighted ?? true;
    const multiEdge = options?.multiEdge ?? 'sum';
    const absentValue = options?.absentValue ?? 0;
    const n = nodes.length;
    const buckets: number[][][] = Array.from({ length: n }, () =>
      Array.from({ length: n }, () => [])
    );

    for (const edge of edges) {
      const w = weighted ? edge.weight : 1;
      const isDir = edge.directed !== undefined ? edge.directed : directed;
      buckets[edge.from][edge.to].push(w);
      if (!isDir && edge.from !== edge.to) {
        buckets[edge.to][edge.from].push(w);
      }
    }

    const adj: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(absentValue));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (buckets[i][j].length > 0) {
          adj[i][j] = p3AggregateWeights(buckets[i][j], multiEdge);
        }
      }
    }
    return adj;
  };

  return Object.freeze({
    isGraph: true as const,
    directed,
    nodes,
    edges,
    annotations,
    toAdjacency,
  });
}

/**
 * Normalize a {@link P3Graph} or square adjacency matrix into a {@link P3Graph}.
 *
 * @internal
 */
export function p3NormalizeGraph(
  input: P3GraphInput,
  label: string,
  options?: { readonly directed?: boolean; readonly absentValue?: number }
): P3Graph {
  if (p3IsGraphObject(input)) {
    return input;
  }
  const { n, matrix } = p3ExtractSquareMatrix(input, label, { allowInfinity: true });
  const absentValue = options?.absentValue ?? 0;
  const symmetric = p3IsSymmetricMatrix(matrix);
  const directed = options?.directed ?? !symmetric;
  const nodes: P3GraphNode[] = Array.from({ length: n }, (_, id) => ({ id }));
  const edges: P3GraphEdge[] = [];
  let hasNonUnitWeight = false;

  const isPresent = (val: number): boolean => {
    if (!Number.isFinite(val)) return false;
    return val !== absentValue;
  };

  if (directed) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const w = matrix[i][j];
        if (isPresent(w)) {
          if (w !== 1) hasNonUnitWeight = true;
          edges.push({ from: i, to: j, weight: w });
        }
      }
    }
  } else {
    for (let i = 0; i < n; i++) {
      for (let j = i; j < n; j++) {
        const w = matrix[i][j];
        if (isPresent(w)) {
          if (w !== 1) hasNonUnitWeight = true;
          edges.push({ from: i, to: j, weight: w });
        }
      }
    }
  }

  return p3BuildGraph({
    directed,
    nodes,
    edges,
    annotations: hasNonUnitWeight ? { weighted: true } : {},
  });
}

/**
 * Resolve a vertex index or string name to its 0-based index in `graph`.
 * Throws `RangeError` or `TypeError` if not found or invalid.
 *
 * @internal
 */
export function p3ResolveVertex(graph: P3Graph, ref: P3VertexRef, label: string): number {
  if (typeof ref === 'number') {
    if (!Number.isInteger(ref)) {
      throw new RangeError(`${label}: vertex index must be an integer, got ${ref}`);
    }
    if (ref < 0 || ref >= graph.nodes.length) {
      throw new RangeError(`${label}: vertex index ${ref} out of range [0, ${graph.nodes.length})`);
    }
    return ref;
  }
  if (typeof ref === 'string') {
    for (let i = 0; i < graph.nodes.length; i++) {
      if (graph.nodes[i].name === ref) return i;
    }
    throw new RangeError(`${label}: vertex "${ref}" not found in graph`);
  }
  throw new TypeError(`${label}: vertex reference must be a number or string`);
}

/**
 * Return the vertex display identifier (`name` if defined, else numeric `id`).
 *
 * @internal
 */
export function p3VertexLabel(node: P3GraphNode): P3VertexRef {
  return node.name !== undefined ? node.name : node.id;
}

/**
 * Build outgoing, incoming, and undirected adjacency lists from a {@link P3Graph}.
 *
 * @internal
 */
export function p3BuildAdjLists(graph: P3Graph): {
  readonly out: { readonly to: number; readonly weight: number }[][];
  readonly inc: { readonly from: number; readonly weight: number }[][];
  readonly undirected: { readonly to: number; readonly weight: number }[][];
} {
  const n = graph.nodes.length;
  const out: { to: number; weight: number }[][] = Array.from({ length: n }, () => []);
  const inc: { from: number; weight: number }[][] = Array.from({ length: n }, () => []);
  const undirected: { to: number; weight: number }[][] = Array.from({ length: n }, () => []);

  for (const edge of graph.edges) {
    const isDir = p3IsEdgeDirected(graph, edge);
    out[edge.from].push({ to: edge.to, weight: edge.weight });
    inc[edge.to].push({ from: edge.from, weight: edge.weight });
    undirected[edge.from].push({ to: edge.to, weight: edge.weight });
    if (edge.from !== edge.to) {
      undirected[edge.to].push({ to: edge.from, weight: edge.weight });
    }
    if (!isDir && edge.from !== edge.to) {
      out[edge.to].push({ to: edge.from, weight: edge.weight });
      inc[edge.from].push({ from: edge.to, weight: edge.weight });
    }
  }

  return { out, inc, undirected };
}

/**
 * Create an undirected edge specification connecting vertices `from` and `to`.
 *
 * Mirrors Mathematica `UndirectedEdge[u, v]` (notation `u <-> v`) and returns a
 * structured edge descriptor accepted by MathTS graph constructors.
 *
 * @param from - First endpoint vertex index or name
 * @param to - Second endpoint vertex index or name
 * @param options - Optional weight, capacity, and attributes
 * @returns Immutable {@link UndirectedEdgeSpec}
 *
 * @example
 * UndirectedEdge(0, 1) // => { from: 0, to: 1, weight: 1, directed: false }
 * UndirectedEdge('a', 'b', { weight: 2.5 })
 */
export function UndirectedEdge(
  from: P3VertexRef,
  to: P3VertexRef,
  options?: UndirectedEdgeOptions
): UndirectedEdgeSpec {
  if (typeof from !== 'number' && typeof from !== 'string') {
    throw new TypeError('UndirectedEdge: "from" must be a number or string');
  }
  if (typeof to !== 'number' && typeof to !== 'string') {
    throw new TypeError('UndirectedEdge: "to" must be a number or string');
  }
  if (typeof from === 'number' && (!Number.isInteger(from) || from < 0)) {
    throw new RangeError(
      `UndirectedEdge: numeric vertex index must be an integer >= 0, got ${from}`
    );
  }
  if (typeof to === 'number' && (!Number.isInteger(to) || to < 0)) {
    throw new RangeError(`UndirectedEdge: numeric vertex index must be an integer >= 0, got ${to}`);
  }
  const weight =
    options?.weight !== undefined
      ? p3AssertFiniteNumber(options.weight, 'UndirectedEdge weight')
      : 1;

  const spec: {
    from: P3VertexRef;
    to: P3VertexRef;
    weight: number;
    directed: false;
    capacity?: number;
    attributes?: Readonly<Record<string, unknown>>;
  } = {
    from,
    to,
    weight,
    directed: false,
  };
  if (options?.capacity !== undefined) {
    spec.capacity = p3AssertFiniteNumber(options.capacity, 'UndirectedEdge capacity');
  }
  if (options?.attributes !== undefined) {
    spec.attributes = Object.freeze({ ...options.attributes });
  }
  return Object.freeze(spec);
}
