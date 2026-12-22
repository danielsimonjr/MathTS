/**
 * Deterministic graph constructors, domain graphs, and graph transformations
 * (Wolfram Language parity, #1661 — 24 functions):
 * - Named families: `PathGraph`, `PetersenGraph`, `StarGraph`, `WheelGraph`,
 *   `TorusGraph`, `TuranGraph`, `TreeGraph`
 * - Functional & relational builders: `NestGraph`, `TaggedNestGraph`,
 *   `RelationGraph`, `NearestNeighborGraph`, `WeightedAdjacencyGraph`,
 *   `WeightedAdjacencyMatrix`
 * - Domain graphs: `MeshConnectivityGraph`, `MoleculeGraph`, `MorphologicalGraph`
 * - Transformations & induced subgraphs: `NeighborhoodGraph`, `ReverseGraph`,
 *   `SimpleGraph`, `UndirectedGraph`, `TransitiveClosureGraph`,
 *   `TransitiveReductionGraph`, `VertexInComponentGraph`, `VertexOutComponentGraph`
 *
 * @packageDocumentation
 */

import {
  p3AggregateWeights,
  p3AssertFiniteNumber,
  p3AssertNonNegInt,
  p3AssertPositiveInt,
  p3BuildAdjLists,
  p3BuildGraph,
  p3ExtractRectMatrix,
  p3ExtractSquareMatrix,
  p3IsEdgeDirected,
  p3IsGraphObject,
  p3IsSymmetricMatrix,
  p3NormalizeGraph,
  p3ResolveVertex,
  type P3EdgeAggregation,
  type P3EdgeLike,
  type P3Graph,
  type P3GraphEdge,
  type P3GraphInput,
  type P3GraphNode,
  type P3MatrixInput,
  type P3VertexRef,
} from './p3-core.js';

/** Options for {@link PathGraph}. */
export interface PathGraphOptions {
  /** Create directed path edges `v_i -> v_{i+1}`. Default `false`. */
  readonly directed?: boolean;
  /** Optional edge weights of length `n - 1`. */
  readonly weights?: readonly number[];
}

/** Options for {@link StarGraph} and {@link WheelGraph}. */
export interface RadialFamilyGraphOptions {
  /** Create directed edges. Default `false`. */
  readonly directed?: boolean;
  /** When `directed` is `true` on {@link StarGraph}, orient edges inward toward the center. Default `false`. */
  readonly inward?: boolean;
}

/** Options for {@link TorusGraph}, {@link TuranGraph}, and {@link PetersenGraph}. */
export interface FamilyUndirectedOptions {
  /** Create directed edges. Default `false`. */
  readonly directed?: boolean;
}

/** Options for {@link NestGraph} and {@link TaggedNestGraph}. */
export interface NestGraphOptions {
  /** Create directed edges (default `true`). */
  readonly directed?: boolean;
}

/** Tagged edge target returned by the callback of {@link TaggedNestGraph}. */
export type TaggedNestTarget =
  | readonly [P3VertexRef, unknown]
  | { readonly to: P3VertexRef; readonly tag: unknown; readonly weight?: number };

/** Options for {@link RelationGraph}. */
export interface RelationGraphOptions {
  /** Create directed edges (default `true`). */
  readonly directed?: boolean;
  /** Whether to test self-pairs `(v, v)`. Default `true`. */
  readonly includeSelfLoops?: boolean;
}

/** Options for {@link NearestNeighborGraph}. */
export interface NearestNeighborGraphOptions {
  /** Number of nearest neighbors per point (default `1` when `radius` omitted). */
  readonly k?: number;
  /** Optional distance threshold: connect every pair with `dist(p, q) <= radius`. */
  readonly radius?: number;
  /** Whether edges are directed from each point to its k-nearest neighbors. Default `false`. */
  readonly directed?: boolean;
  /** Distance metric callback (default Euclidean distance). */
  readonly metric?: (a: readonly number[], b: readonly number[]) => number;
  /** Store pairwise distances as edge weights. Default `true`. */
  readonly weighted?: boolean;
}

/** Options for {@link NeighborhoodGraph}. */
export interface NeighborhoodGraphOptions {
  /** Traversal direction (`'all'`, `'out'`, or `'in'`). Default `'all'`. */
  readonly direction?: 'all' | 'out' | 'in';
}

/** Options for {@link SimpleGraph}. */
export interface SimpleGraphP3Options {
  /** How to combine weights of parallel edges. Default `'first'`. */
  readonly aggregation?: P3EdgeAggregation;
}

/** Options for {@link UndirectedGraph}. */
export interface UndirectedGraphOptions {
  /** `'all'` converts every edge to undirected; `'mutual'` keeps only reciprocated pairs. Default `'all'`. */
  readonly mode?: 'all' | 'mutual';
}

/** Options for {@link TransitiveClosureGraph}. */
export interface TransitiveClosureOptions {
  /** Include self-loops when a vertex reaches itself via a directed cycle. Default `false`. */
  readonly includeSelfLoops?: boolean;
}

/** Options for {@link WeightedAdjacencyGraph}. */
export interface WeightedAdjacencyGraphOptions {
  /** Override directedness (otherwise inferred from matrix symmetry). */
  readonly directed?: boolean;
  /** Matrix sentinel representing absent edge. Default `0` (`Infinity` is always treated as absent). */
  readonly absentValue?: number;
  /** Optional vertex names of length `n`. */
  readonly vertexNames?: readonly string[];
}

/** Options for {@link WeightedAdjacencyMatrix}. */
export interface WeightedAdjacencyMatrixOptions {
  /** Sentinel value written for missing edges. Default `0`. */
  readonly absentValue?: number;
  /** How parallel edges are combined. Default `'sum'`. */
  readonly multiEdge?: P3EdgeAggregation;
}

/** Structured mesh specification accepted by {@link MeshConnectivityGraph}. */
export interface MeshConnectivitySpec {
  /** Optional vertex coordinates (`V x d`). */
  readonly vertices?: readonly (readonly number[])[];
  /** Cell connectivity list (triangles, quads, polygons, or tetrahedra). */
  readonly cells: readonly (readonly number[])[];
}

/** Options for {@link MeshConnectivityGraph}. */
export interface MeshConnectivityGraphOptions {
  /** `'skeleton'` (vertex adjacency, default), `'dual'` (cell adjacency), or `'incidence'` (cell-vertex bipartite). */
  readonly mode?: 'skeleton' | 'dual' | 'incidence';
  /** In `'skeleton'` mode, connect all pairs within each cell (simplex) rather than cyclic boundary edges. Default `false`. */
  readonly simplex?: boolean;
  /** Minimum shared vertices required for two cells to be adjacent in `'dual'` mode. Default `2`. */
  readonly sharedVertices?: number;
  /** Weight skeleton edges by Euclidean distance when coordinates are supplied. Default `false`. */
  readonly weighted?: boolean;
}

/** Structured atom descriptor for {@link MoleculeGraph}. */
export interface MoleculeAtomSpec {
  /** Chemical element symbol (e.g. `'C'`, `'O'`, `'N'`, `'Cl'`). */
  readonly element: string;
  /** Optional formal charge (default `0`). */
  readonly charge?: number;
  /** Optional aromatic flag (default `false`). */
  readonly aromatic?: boolean;
  /** Optional 2D/3D atomic coordinates. */
  readonly coordinates?: readonly number[];
}

/** Structured bond descriptor for {@link MoleculeGraph}. */
export interface MoleculeBondSpec {
  /** 0-based first atom index. */
  readonly from: number;
  /** 0-based second atom index. */
  readonly to: number;
  /** Bond order (`1`, `2`, `3`, or `1.5` for aromatic). Default `1`. */
  readonly order?: number;
  /** Aromatic bond flag. Default `false`. */
  readonly aromatic?: boolean;
}

/** Structured molecule specification accepted by {@link MoleculeGraph}. */
export interface MoleculeSpec {
  /** Ordered list of atoms (element strings or {@link MoleculeAtomSpec}). */
  readonly atoms: readonly (string | MoleculeAtomSpec)[];
  /** List of bonds (objects or `[from, to, order?]` tuples). */
  readonly bonds: readonly (MoleculeBondSpec | readonly [number, number, number?])[];
}

/** Options for {@link MorphologicalGraph}. */
export interface MorphologicalGraphOptions {
  /** Foreground intensity threshold (`pixel > threshold`). Default `0`. */
  readonly threshold?: number;
  /** Apply Zhang-Suen topological skeleton thinning before graph extraction. Default `true`. */
  readonly thin?: boolean;
}

// =============================================================================
// Named Graph Families
// =============================================================================

/**
 * Construct a path graph `P_n` from a vertex count or ordered vertex list.
 *
 * Mirrors Mathematica `PathGraph[{v1, v2, ...}]` and `PathGraph[n]`.
 *
 * @param spec - Non-negative integer vertex count `n`, or ordered list of vertex labels/indices
 * @param options - Optional `{ directed, weights }`
 * @returns Immutable {@link P3Graph}
 */
export function PathGraph(
  spec: number | readonly P3VertexRef[],
  options?: PathGraphOptions
): P3Graph {
  const directed = options?.directed ?? false;
  let nodes: P3GraphNode[];

  if (typeof spec === 'number') {
    const n = p3AssertNonNegInt(spec, 'PathGraph n');
    nodes = Array.from({ length: n }, (_, id) => ({ id }));
  } else if (Array.isArray(spec)) {
    const seen = new Set<string>();
    nodes = spec.map((ref, id) => {
      const label = String(ref);
      if (seen.has(label)) {
        throw new RangeError(`PathGraph: duplicate vertex "${label}"`);
      }
      seen.add(label);
      return typeof ref === 'string' ? { id, name: ref } : { id };
    });
  } else {
    throw new TypeError('PathGraph: expected a non-negative integer or array of vertices');
  }

  const n = nodes.length;
  const edgeCount = Math.max(0, n - 1);
  if (options?.weights !== undefined && options.weights.length !== edgeCount) {
    throw new RangeError(
      `PathGraph: expected ${edgeCount} edge weights, got ${options.weights.length}`
    );
  }

  const edges: P3GraphEdge[] = [];
  for (let i = 0; i < edgeCount; i++) {
    const w =
      options?.weights !== undefined
        ? p3AssertFiniteNumber(options.weights[i], `PathGraph weights[${i}]`)
        : 1;
    edges.push({ from: i, to: i + 1, weight: w });
  }

  return p3BuildGraph({
    directed,
    nodes,
    edges,
    annotations: options?.weights !== undefined ? { weighted: true } : {},
  });
}

/**
 * Construct the Petersen graph `GP(5, 2)` or generalized Petersen graph `GP(n, k)`.
 *
 * Mirrors Mathematica `PetersenGraph[]` (10 vertices, 15 edges, 3-regular,
 * girth 5) and `PetersenGraph[n, k]` (`2n` vertices: outer cycle `0..n-1`,
 * inner star `n..2n-1` with step `k`, and `n` spokes `i -- (n + i)`).
 *
 * @param n - Outer cycle length (`>= 3`, default `5`)
 * @param k - Inner star step (`1 <= k < n`, default `2`)
 * @param options - Optional `{ directed }`
 * @returns Immutable {@link P3Graph}
 */
export function PetersenGraph(n = 5, k = 2, options?: FamilyUndirectedOptions): P3Graph {
  const nv = p3AssertPositiveInt(n, 'PetersenGraph n');
  const kv = p3AssertPositiveInt(k, 'PetersenGraph k');
  if (nv < 3) {
    throw new RangeError(`PetersenGraph: n must be >= 3, got ${nv}`);
  }
  if (kv >= nv) {
    throw new RangeError(`PetersenGraph: k must satisfy 1 <= k < n (${nv}), got ${kv}`);
  }

  const directed = options?.directed ?? false;
  const nodes: P3GraphNode[] = Array.from({ length: 2 * nv }, (_, id) => ({ id }));
  const edges: P3GraphEdge[] = [];
  const seen = new Set<string>();
  const addUndir = (u: number, v: number): void => {
    const key = directed ? `${u}:${v}` : `${Math.min(u, v)}:${Math.max(u, v)}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push({ from: u, to: v, weight: 1 });
  };

  for (let i = 0; i < nv; i++) {
    addUndir(i, (i + 1) % nv); // outer cycle
    addUndir(i, nv + i); // spokes
    addUndir(nv + i, nv + ((i + kv) % nv)); // inner star
  }

  return p3BuildGraph({ directed, nodes, edges });
}

/**
 * Construct the star graph `S_n` on `n` vertices (center `0`, leaves `1..n-1`,
 * `n - 1` edges).
 *
 * Mirrors Mathematica `StarGraph[n]`.
 *
 * @param n - Total vertex count (`>= 1`)
 * @param options - Optional `{ directed, inward }`
 * @returns Immutable {@link P3Graph}
 */
export function StarGraph(n: number, options?: RadialFamilyGraphOptions): P3Graph {
  const nv = p3AssertPositiveInt(n, 'StarGraph n');
  const directed = options?.directed ?? false;
  const inward = options?.inward ?? false;
  const nodes: P3GraphNode[] = Array.from({ length: nv }, (_, id) => ({ id }));
  const edges: P3GraphEdge[] = [];
  for (let i = 1; i < nv; i++) {
    edges.push(inward && directed ? { from: i, to: 0, weight: 1 } : { from: 0, to: i, weight: 1 });
  }
  return p3BuildGraph({ directed, nodes, edges });
}

/**
 * Construct the wheel graph `W_n` on `n` vertices (`n >= 4`: hub `0` connected
 * to every vertex of the outer rim cycle `1..n-1`, giving `2*(n - 1)` edges).
 *
 * Mirrors Mathematica `WheelGraph[n]`.
 *
 * @param n - Total vertex count (`>= 4`)
 * @param options - Optional `{ directed }`
 * @returns Immutable {@link P3Graph}
 */
export function WheelGraph(n: number, options?: RadialFamilyGraphOptions): P3Graph {
  const nv = p3AssertPositiveInt(n, 'WheelGraph n');
  if (nv < 4) {
    throw new RangeError(`WheelGraph: n must be >= 4, got ${nv}`);
  }
  const directed = options?.directed ?? false;
  const rim = nv - 1;
  const nodes: P3GraphNode[] = Array.from({ length: nv }, (_, id) => ({ id }));
  const edges: P3GraphEdge[] = [];
  for (let i = 0; i < rim; i++) {
    const v = 1 + i;
    const next = 1 + ((i + 1) % rim);
    edges.push({ from: 0, to: v, weight: 1 });
    edges.push({ from: v, to: next, weight: 1 });
  }
  return p3BuildGraph({ directed, nodes, edges });
}

/**
 * Construct a `d`-dimensional discrete torus graph (Cartesian product of cycles)
 * with dimensions `dims = [d_1, d_2, ...]`.
 *
 * Mirrors Mathematica `TorusGraph[{m, n, ...}]`. For `m, n >= 3`, `TorusGraph([m, n])`
 * is a 4-regular graph with `m * n` vertices and `2 * m * n` edges.
 *
 * @param dims - Non-empty array of positive integer cycle lengths
 * @param options - Optional `{ directed }`
 * @returns Immutable {@link P3Graph}
 */
export function TorusGraph(dims: readonly number[], options?: FamilyUndirectedOptions): P3Graph {
  if (!Array.isArray(dims) || dims.length === 0) {
    throw new TypeError('TorusGraph: dims must be a non-empty array of positive integers');
  }
  const cleanDims = dims.map((d, i) => p3AssertPositiveInt(d, `TorusGraph dims[${i}]`));
  const total = cleanDims.reduce((acc, d) => acc * d, 1);
  const directed = options?.directed ?? false;

  // Row-major strides for multi-index encoding.
  const strides = new Array<number>(cleanDims.length).fill(1);
  for (let i = cleanDims.length - 2; i >= 0; i--) {
    strides[i] = strides[i + 1] * cleanDims[i + 1];
  }

  const nodes: P3GraphNode[] = Array.from({ length: total }, (_, id) => ({ id }));
  const edges: P3GraphEdge[] = [];
  const seen = new Set<string>();

  for (let idx = 0; idx < total; idx++) {
    let rem = idx;
    for (let axis = 0; axis < cleanDims.length; axis++) {
      const dim = cleanDims[axis];
      const coord = Math.floor(rem / strides[axis]);
      rem %= strides[axis];
      if (dim <= 1) continue;
      const nextCoord = (coord + 1) % dim;
      const neighbor = idx + (nextCoord - coord) * strides[axis];
      const key = directed
        ? `${idx}:${neighbor}`
        : `${Math.min(idx, neighbor)}:${Math.max(idx, neighbor)}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push({ from: idx, to: neighbor, weight: 1 });
      }
    }
  }

  return p3BuildGraph({ directed, nodes, edges });
}

/**
 * Construct the Turán graph `T(n, r)`: the complete `r`-partite graph on `n`
 * vertices with partition sizes as nearly equal as possible (maximizing edges
 * without creating an `(r + 1)`-clique).
 *
 * Mirrors Mathematica `TuranGraph[n, r]`.
 *
 * @param n - Number of vertices (`>= 0`)
 * @param r - Number of parts (`>= 1`)
 * @param options - Optional `{ directed }`
 * @returns Immutable {@link P3Graph}
 */
export function TuranGraph(n: number, r: number, options?: FamilyUndirectedOptions): P3Graph {
  const nv = p3AssertNonNegInt(n, 'TuranGraph n');
  const rv = p3AssertPositiveInt(r, 'TuranGraph r');
  const directed = options?.directed ?? false;

  const nodes: P3GraphNode[] = Array.from({ length: nv }, (_, id) => ({ id }));
  const edges: P3GraphEdge[] = [];
  // Assign vertex i to part i % r (balanced sizes floor(n/r) and ceil(n/r)).
  for (let i = 0; i < nv; i++) {
    const pi = i % rv;
    for (let j = i + 1; j < nv; j++) {
      if (j % rv !== pi) {
        edges.push({ from: i, to: j, weight: 1 });
      }
    }
  }

  return p3BuildGraph({ directed, nodes, edges });
}

function isTreeEdgeList(input: unknown): input is readonly unknown[] {
  if (!Array.isArray(input)) return false;
  if (input.length === 0) return true;
  const first: unknown = input[0];
  if (!Array.isArray(first)) return true;
  return (
    first.length <= 3 &&
    (typeof first[0] === 'string' || typeof first[1] === 'string' || input.length !== first.length)
  );
}

/**
 * Construct and validate a tree graph from an edge list, graph object, or
 * square adjacency matrix.
 *
 * Mirrors Mathematica `TreeGraph[edges]`: constructs the graph and verifies
 * that it is a valid tree (non-empty, connected, acyclic, `n - 1` simple edges),
 * throwing `RangeError` if the input contains cycles, parallel edges, self-loops,
 * or is disconnected.
 *
 * @param input - Edge list, graph object, or square adjacency matrix
 * @param options - Optional `{ directed?: boolean; numNodes?: number }`
 * @returns Validated immutable tree {@link P3Graph}
 */
export function TreeGraph(
  input: P3GraphInput | readonly P3EdgeLike[],
  options?: { readonly directed?: boolean; readonly numNodes?: number }
): P3Graph {
  let graph: P3Graph;
  if (p3IsGraphObject(input)) {
    graph = input;
  } else if (isTreeEdgeList(input)) {
    const directed = options?.directed ?? false;
    const labelToId = new Map<string, number>();
    const nodes: P3GraphNode[] = [];
    let useNumericIds = true;
    let maxNumeric = -1;

    const extractEndpoints = (
      e: unknown
    ): { from: P3VertexRef; to: P3VertexRef; weight: number; directed?: boolean } => {
      if (Array.isArray(e)) {
        if (e.length < 2 || e.length > 3) {
          throw new TypeError('TreeGraph: edge tuple must have 2 or 3 elements');
        }
        const f: unknown = e[0];
        const t: unknown = e[1];
        if (
          (typeof f !== 'number' && typeof f !== 'string') ||
          (typeof t !== 'number' && typeof t !== 'string')
        ) {
          throw new TypeError('TreeGraph: edge endpoints must be numbers or strings');
        }
        return {
          from: f,
          to: t,
          weight: e[2] !== undefined ? p3AssertFiniteNumber(e[2], 'TreeGraph weight') : 1,
        };
      }
      if (typeof e === 'object' && e !== null && 'from' in e && 'to' in e) {
        const f: unknown = e.from;
        const t: unknown = e.to;
        if (
          (typeof f !== 'number' && typeof f !== 'string') ||
          (typeof t !== 'number' && typeof t !== 'string')
        ) {
          throw new TypeError('TreeGraph: edge endpoints must be numbers or strings');
        }
        const rawW: unknown = 'weight' in e ? e.weight : undefined;
        const w = rawW !== undefined ? p3AssertFiniteNumber(rawW, 'TreeGraph weight') : 1;
        const rawDir: unknown = 'directed' in e ? e.directed : undefined;
        return {
          from: f,
          to: t,
          weight: w,
          directed: typeof rawDir === 'boolean' ? rawDir : undefined,
        };
      }
      throw new TypeError('TreeGraph: invalid edge entry');
    };

    const parsed = input.map(extractEndpoints);
    for (const pe of parsed) {
      if (typeof pe.from === 'string' || typeof pe.to === 'string') {
        useNumericIds = false;
      } else {
        const a = p3AssertNonNegInt(pe.from, 'TreeGraph vertex');
        const b = p3AssertNonNegInt(pe.to, 'TreeGraph vertex');
        if (a > maxNumeric) maxNumeric = a;
        if (b > maxNumeric) maxNumeric = b;
      }
    }

    const resolveEndpoint = (ref: P3VertexRef): number => {
      if (useNumericIds && typeof ref === 'number') {
        return ref;
      }
      const key = String(ref);
      let id = labelToId.get(key);
      if (id === undefined) {
        id = nodes.length;
        labelToId.set(key, id);
        nodes.push({ id, name: key });
      }
      return id;
    };

    if (useNumericIds) {
      const count = Math.max(
        options?.numNodes !== undefined
          ? p3AssertNonNegInt(options.numNodes, 'TreeGraph numNodes')
          : 0,
        maxNumeric + 1
      );
      for (let i = 0; i < count; i++) nodes.push({ id: i });
    }

    const edges: P3GraphEdge[] = parsed.map((pe) => ({
      from: resolveEndpoint(pe.from),
      to: resolveEndpoint(pe.to),
      weight: pe.weight,
      ...(pe.directed !== undefined ? { directed: pe.directed } : {}),
    }));

    graph = p3BuildGraph({ directed, nodes, edges });
  } else {
    graph = p3NormalizeGraph(input, 'TreeGraph', {
      directed: options?.directed,
    });
  }

  // Validate tree property: n >= 1, simple, n - 1 edges, connected.
  const n = graph.nodes.length;
  if (n === 0 || graph.edges.length !== n - 1) {
    throw new RangeError(
      `TreeGraph: input is not a tree (expected ${Math.max(0, n - 1)} edges for ${n} vertices, got ${graph.edges.length})`
    );
  }
  const seen = new Set<string>();
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const edge of graph.edges) {
    if (edge.from === edge.to) {
      throw new RangeError('TreeGraph: self-loops are not allowed in a tree');
    }
    const key = `${Math.min(edge.from, edge.to)}:${Math.max(edge.from, edge.to)}`;
    if (seen.has(key)) {
      throw new RangeError('TreeGraph: parallel edges are not allowed in a tree');
    }
    seen.add(key);
    adj[edge.from].push(edge.to);
    adj[edge.to].push(edge.from);
  }
  const visited = new Uint8Array(n);
  const q = [0];
  visited[0] = 1;
  let h = 0;
  let count = 0;
  while (h < q.length) {
    const u = q[h++];
    count++;
    for (const v of adj[u]) {
      if (visited[v] === 0) {
        visited[v] = 1;
        q.push(v);
      }
    }
  }
  if (count !== n) {
    throw new RangeError('TreeGraph: graph is disconnected (not a tree)');
  }
  return graph;
}

// =============================================================================
// Functional, Relational, Geometric & Weighted Adjacency Constructors
// =============================================================================

/**
 * Iteratively generate a graph by applying `fn` to starting vertices for `steps` levels.
 *
 * Mirrors Mathematica `NestGraph[f, expr, n]`: at each step, every vertex `v` in
 * the current frontier expands to `fn(v)` (a list of target vertices), adding
 * edges `v -> w` and advancing newly discovered vertices to the next frontier.
 *
 * @param fn - Transition function mapping a vertex value to an iterable of next vertices
 * @param start - Initial vertex or array of initial vertices
 * @param steps - Number of nesting steps (`>= 0`)
 * @param options - Optional `{ directed?: boolean }` (default `true`)
 * @returns Immutable {@link P3Graph}
 */
export function NestGraph(
  fn: (v: P3VertexRef) => Iterable<P3VertexRef>,
  start: P3VertexRef | readonly P3VertexRef[],
  steps: number,
  options?: NestGraphOptions
): P3Graph {
  if (typeof fn !== 'function') {
    throw new TypeError('NestGraph: first argument must be a transition function');
  }
  const nSteps = p3AssertNonNegInt(steps, 'NestGraph steps');
  const directed = options?.directed ?? true;

  const seeds: readonly P3VertexRef[] = Array.isArray(start) ? start : [start];
  const keyToId = new Map<string, number>();
  const idToValue: P3VertexRef[] = [];
  const nodes: P3GraphNode[] = [];
  const edges: P3GraphEdge[] = [];
  const edgeSeen = new Set<string>();

  const ensureNode = (val: P3VertexRef): number => {
    const k = `${typeof val}:${String(val)}`;
    let id = keyToId.get(k);
    if (id === undefined) {
      id = nodes.length;
      keyToId.set(k, id);
      idToValue.push(val);
      nodes.push({ id, name: String(val) });
    }
    return id;
  };

  let frontier: number[] = seeds.map(ensureNode);
  for (let step = 0; step < nSteps; step++) {
    const nextFrontier = new Set<number>();
    for (const u of frontier) {
      const targets = fn(idToValue[u]);
      for (const t of targets) {
        const v = ensureNode(t);
        const ek = directed ? `${u}:${v}` : `${Math.min(u, v)}:${Math.max(u, v)}`;
        if (!edgeSeen.has(ek)) {
          edgeSeen.add(ek);
          edges.push({ from: u, to: v, weight: 1 });
        }
        nextFrontier.add(v);
      }
    }
    frontier = Array.from(nextFrontier);
    if (frontier.length === 0) break;
  }

  return p3BuildGraph({ directed, nodes, edges });
}

/**
 * Iteratively generate an edge-tagged graph by applying `fn` for `steps` levels.
 *
 * Mirrors Mathematica `TaggedNestGraph[f, expr, n]`: `fn(v)` returns an iterable
 * of `[target, tag]` pairs or `{ to, tag, weight? }` descriptors, storing `tag`
 * in `edge.attributes.tag` (allowing distinct tagged parallel edges).
 *
 * @param fn - Transition function returning tagged target specifications
 * @param start - Initial vertex or array of initial vertices
 * @param steps - Number of nesting steps (`>= 0`)
 * @param options - Optional `{ directed?: boolean }` (default `true`)
 * @returns Immutable {@link P3Graph}
 */
export function TaggedNestGraph(
  fn: (v: P3VertexRef) => Iterable<TaggedNestTarget>,
  start: P3VertexRef | readonly P3VertexRef[],
  steps: number,
  options?: NestGraphOptions
): P3Graph {
  if (typeof fn !== 'function') {
    throw new TypeError('TaggedNestGraph: first argument must be a transition function');
  }
  const nSteps = p3AssertNonNegInt(steps, 'TaggedNestGraph steps');
  const directed = options?.directed ?? true;

  const seeds: readonly P3VertexRef[] = Array.isArray(start) ? start : [start];
  const keyToId = new Map<string, number>();
  const idToValue: P3VertexRef[] = [];
  const nodes: P3GraphNode[] = [];
  const edges: P3GraphEdge[] = [];
  const edgeSeen = new Set<string>();

  const ensureNode = (val: P3VertexRef): number => {
    const k = `${typeof val}:${String(val)}`;
    let id = keyToId.get(k);
    if (id === undefined) {
      id = nodes.length;
      keyToId.set(k, id);
      idToValue.push(val);
      nodes.push({ id, name: String(val) });
    }
    return id;
  };

  let frontier: number[] = seeds.map(ensureNode);
  for (let step = 0; step < nSteps; step++) {
    const nextFrontier = new Set<number>();
    for (const u of frontier) {
      for (const item of fn(idToValue[u])) {
        let toVal: P3VertexRef;
        let tagVal: unknown;
        let weight = 1;
        if (Array.isArray(item)) {
          toVal = item[0];
          tagVal = item[1];
        } else if (typeof item === 'object' && item !== null && 'to' in item) {
          toVal = item.to;
          tagVal = item.tag;
          if (item.weight !== undefined) {
            weight = p3AssertFiniteNumber(item.weight, 'TaggedNestGraph edge weight');
          }
        } else {
          throw new TypeError(
            'TaggedNestGraph: callback entries must be [target, tag] or { to, tag }'
          );
        }
        const v = ensureNode(toVal);
        const tagKey = String(tagVal);
        const ek = directed
          ? `${u}:${v}:${tagKey}`
          : `${Math.min(u, v)}:${Math.max(u, v)}:${tagKey}`;
        if (!edgeSeen.has(ek)) {
          edgeSeen.add(ek);
          edges.push({ from: u, to: v, weight, attributes: { tag: tagVal } });
        }
        nextFrontier.add(v);
      }
    }
    frontier = Array.from(nextFrontier);
    if (frontier.length === 0) break;
  }

  return p3BuildGraph({ directed, nodes, edges });
}

/**
 * Construct a graph from a binary relation predicate over a vertex list.
 *
 * Mirrors Mathematica `RelationGraph[pred, vertices]`: adds edge `(u, v)`
 * whenever `predicate(u, v)` returns `true`.
 *
 * @param predicate - Binary relation `(u, v) => boolean`
 * @param vertices - Ordered vertex list
 * @param options - Optional `{ directed?: boolean; includeSelfLoops?: boolean }`
 * @returns Immutable {@link P3Graph}
 */
export function RelationGraph<T extends P3VertexRef>(
  predicate: (u: T, v: T) => boolean,
  vertices: readonly T[],
  options?: RelationGraphOptions
): P3Graph {
  if (typeof predicate !== 'function') {
    throw new TypeError('RelationGraph: predicate must be a function');
  }
  if (!Array.isArray(vertices)) {
    throw new TypeError('RelationGraph: vertices must be an array');
  }
  const directed = options?.directed ?? true;
  const includeSelfLoops = options?.includeSelfLoops ?? true;

  const nodes: P3GraphNode[] = vertices.map((v, id) => ({
    id,
    name: String(v),
    attributes: { value: v },
  }));
  const edges: P3GraphEdge[] = [];
  const n = vertices.length;

  if (directed) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (!includeSelfLoops && i === j) continue;
        if (predicate(vertices[i], vertices[j])) {
          edges.push({ from: i, to: j, weight: 1 });
        }
      }
    }
  } else {
    for (let i = 0; i < n; i++) {
      const startJ = includeSelfLoops ? i : i + 1;
      for (let j = startJ; j < n; j++) {
        if (
          predicate(vertices[i], vertices[j]) ||
          (i !== j && predicate(vertices[j], vertices[i]))
        ) {
          edges.push({ from: i, to: j, weight: 1 });
        }
      }
    }
  }

  return p3BuildGraph({ directed, nodes, edges });
}

function euclideanDistance(a: readonly number[], b: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

/**
 * Construct a `k`-nearest-neighbor or radius-neighbor graph from a point set.
 *
 * Mirrors Mathematica `NearestNeighborGraph[pts, k]` and
 * `NearestNeighborGraph[pts, {All, r}]`. Stores point coordinates in
 * `VertexCoordinates` and pairwise distances as edge weights.
 *
 * @param points - Array of `d`-dimensional finite coordinate vectors
 * @param kOrOptions - Positive integer `k` or {@link NearestNeighborGraphOptions}
 * @returns Immutable {@link P3Graph}
 */
export function NearestNeighborGraph(
  points: readonly (readonly number[])[],
  kOrOptions?: number | NearestNeighborGraphOptions
): P3Graph {
  if (!Array.isArray(points)) {
    throw new TypeError('NearestNeighborGraph: points must be an array of coordinate vectors');
  }
  const n = points.length;
  const dim = n > 0 ? points[0].length : 0;
  const validatedPoints: number[][] = points.map((pt, idx) => {
    if (!Array.isArray(pt) || pt.length === 0 || pt.length !== dim) {
      throw new RangeError(
        `NearestNeighborGraph: all points must be non-empty vectors of dimension ${dim} (index ${idx})`
      );
    }
    return pt.map((c, j) => p3AssertFiniteNumber(c, `NearestNeighborGraph points[${idx}][${j}]`));
  });

  const opts: NearestNeighborGraphOptions =
    typeof kOrOptions === 'number'
      ? { k: kOrOptions }
      : kOrOptions !== undefined && typeof kOrOptions === 'object'
        ? kOrOptions
        : {};
  const directed = opts.directed ?? false;
  const weighted = opts.weighted ?? true;
  const metric = opts.metric ?? euclideanDistance;
  const radius =
    opts.radius !== undefined
      ? p3AssertFiniteNumber(opts.radius, 'NearestNeighborGraph radius')
      : undefined;
  if (radius !== undefined && radius < 0) {
    throw new RangeError(`NearestNeighborGraph: radius must be >= 0, got ${radius}`);
  }
  const k =
    opts.k !== undefined
      ? p3AssertPositiveInt(opts.k, 'NearestNeighborGraph k')
      : radius === undefined
        ? 1
        : undefined;

  const nodes: P3GraphNode[] = validatedPoints.map((coords, id) => ({
    id,
    attributes: { coordinates: coords },
  }));
  const edges: P3GraphEdge[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < n; i++) {
    const dists: { j: number; d: number }[] = [];
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const d = p3AssertFiniteNumber(
        metric(validatedPoints[i], validatedPoints[j]),
        'NearestNeighborGraph metric'
      );
      dists.push({ j, d });
    }
    dists.sort((a, b) => a.d - b.d || a.j - b.j);

    const selected = dists.filter((entry, idx) => {
      const okK = k === undefined || idx < k;
      const okR = radius === undefined || entry.d <= radius;
      return okK && okR;
    });

    for (const { j, d } of selected) {
      const key = directed ? `${i}:${j}` : `${Math.min(i, j)}:${Math.max(i, j)}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push({ from: i, to: j, weight: weighted ? d : 1 });
      }
    }
  }

  return p3BuildGraph({
    directed,
    nodes,
    edges,
    annotations: weighted ? { weighted: true } : {},
  });
}

/**
 * Construct a weighted graph from a weighted adjacency matrix.
 *
 * Mirrors Mathematica `WeightedAdjacencyGraph[wmat]`: entries equal to
 * `absentValue` (default `0`) or `Infinity` indicate absent edges; all other
 * finite entries become edge weights.
 *
 * @param matrix - Square `n x n` weighted adjacency matrix (dense, Matrix, or CSR)
 * @param options - Optional `{ directed, absentValue, vertexNames }`
 * @returns Immutable weighted {@link P3Graph}
 */
export function WeightedAdjacencyGraph(
  matrix: P3MatrixInput,
  options?: WeightedAdjacencyGraphOptions
): P3Graph {
  const { n, matrix: rows } = p3ExtractSquareMatrix(matrix, 'WeightedAdjacencyGraph', {
    allowInfinity: true,
  });
  const absentValue = options?.absentValue ?? 0;
  const directed = options?.directed ?? !p3IsSymmetricMatrix(rows);

  if (options?.vertexNames !== undefined && options.vertexNames.length !== n) {
    throw new RangeError(
      `WeightedAdjacencyGraph: vertexNames length ${options.vertexNames.length} must equal ${n}`
    );
  }

  const nodes: P3GraphNode[] = Array.from({ length: n }, (_, id) =>
    options?.vertexNames !== undefined ? { id, name: options.vertexNames[id] } : { id }
  );
  const edges: P3GraphEdge[] = [];
  const isPresent = (w: number): boolean => Number.isFinite(w) && w !== absentValue;

  if (directed) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (isPresent(rows[i][j])) {
          edges.push({ from: i, to: j, weight: rows[i][j] });
        }
      }
    }
  } else {
    for (let i = 0; i < n; i++) {
      for (let j = i; j < n; j++) {
        if (isPresent(rows[i][j])) {
          edges.push({ from: i, to: j, weight: rows[i][j] });
        }
      }
    }
  }

  return p3BuildGraph({
    directed,
    nodes,
    edges,
    annotations: { weighted: true },
  });
}

/**
 * Return the `n x n` weighted adjacency matrix of a graph.
 *
 * Mirrors Mathematica `WeightedAdjacencyMatrix[g]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Optional `{ absentValue?: number; multiEdge?: P3EdgeAggregation }`
 * @returns Dense `n x n` weighted adjacency matrix
 */
export function WeightedAdjacencyMatrix(
  input: P3GraphInput,
  options?: WeightedAdjacencyMatrixOptions
): number[][] {
  const graph = p3NormalizeGraph(input, 'WeightedAdjacencyMatrix');
  return graph.toAdjacency({
    weighted: true,
    multiEdge: options?.multiEdge ?? 'sum',
    absentValue: options?.absentValue ?? 0,
  });
}

// =============================================================================
// Domain Graphs: MeshConnectivityGraph, MoleculeGraph, MorphologicalGraph
// =============================================================================

/**
 * Construct a mesh connectivity graph (1-skeleton, dual cell-adjacency graph,
 * or cell-vertex incidence graph) from a polygonal/simplicial mesh.
 *
 * Mirrors Mathematica `MeshConnectivityGraph[mesh]`.
 *
 * @param mesh - `{ vertices?, cells }` mesh object or raw `cells` index array
 * @param options - Optional `{ mode, simplex, sharedVertices, weighted }`
 * @returns Immutable {@link P3Graph}
 */
export function MeshConnectivityGraph(
  mesh: MeshConnectivitySpec | readonly (readonly number[])[],
  options?: MeshConnectivityGraphOptions
): P3Graph {
  const mode = options?.mode ?? 'skeleton';
  const simplex = options?.simplex ?? false;
  const sharedVertices =
    options?.sharedVertices !== undefined
      ? p3AssertPositiveInt(options.sharedVertices, 'MeshConnectivityGraph sharedVertices')
      : 2;
  const weighted = options?.weighted ?? false;

  let vertices: readonly (readonly number[])[] | undefined;
  let cells: readonly (readonly number[])[];
  if (Array.isArray(mesh)) {
    cells = mesh as readonly (readonly number[])[];
  } else if (typeof mesh === 'object' && mesh !== null && 'cells' in mesh) {
    vertices = mesh.vertices;
    cells = mesh.cells;
  } else {
    throw new TypeError('MeshConnectivityGraph: expected { cells, vertices? } or cell index array');
  }

  if (!Array.isArray(cells)) {
    throw new TypeError('MeshConnectivityGraph: cells must be an array of vertex-index arrays');
  }

  let maxV = -1;
  const cleanCells: number[][] = cells.map((cell, ci) => {
    if (!Array.isArray(cell) || cell.length === 0) {
      throw new RangeError(
        `MeshConnectivityGraph: cell ${ci} must be a non-empty array of indices`
      );
    }
    return cell.map((v) => {
      const iv = p3AssertNonNegInt(v, `MeshConnectivityGraph cells[${ci}]`);
      if (iv > maxV) maxV = iv;
      return iv;
    });
  });

  const numVertices = vertices !== undefined ? Math.max(vertices.length, maxV + 1) : maxV + 1;
  const validCoords: (number[] | undefined)[] = Array.from({ length: numVertices }, (_, i) => {
    if (vertices === undefined || i >= vertices.length) return undefined;
    return vertices[i].map((c, j) =>
      p3AssertFiniteNumber(c, `MeshConnectivityGraph vertices[${i}][${j}]`)
    );
  });

  if (mode === 'dual') {
    const cCount = cleanCells.length;
    const cellSets = cleanCells.map((c) => new Set<number>(c));
    const nodes: P3GraphNode[] = cleanCells.map((cell, id) => {
      const attrs: Record<string, unknown> = { cellVertices: cell };
      if (vertices !== undefined && cell.every((v) => validCoords[v] !== undefined)) {
        const d = validCoords[cell[0]]!.length;
        const centroid = new Array<number>(d).fill(0);
        for (const v of cell) {
          for (let ax = 0; ax < d; ax++) centroid[ax] += validCoords[v]![ax];
        }
        for (let ax = 0; ax < d; ax++) centroid[ax] /= cell.length;
        attrs.coordinates = centroid;
      }
      return { id, name: `cell:${id}`, attributes: attrs };
    });
    const edges: P3GraphEdge[] = [];
    for (let i = 0; i < cCount; i++) {
      for (let j = i + 1; j < cCount; j++) {
        let shared = 0;
        for (const v of cellSets[i]) {
          if (cellSets[j].has(v)) shared++;
        }
        if (shared >= sharedVertices) {
          edges.push({ from: i, to: j, weight: 1, attributes: { sharedVertices: shared } });
        }
      }
    }
    return p3BuildGraph({ directed: false, nodes, edges, annotations: { meshMode: 'dual' } });
  }

  if (mode === 'incidence') {
    const cCount = cleanCells.length;
    const nodes: P3GraphNode[] = [];
    for (let i = 0; i < numVertices; i++) {
      const attrs =
        validCoords[i] !== undefined
          ? { coordinates: validCoords[i], kind: 'vertex' }
          : { kind: 'vertex' };
      nodes.push({ id: i, name: `v:${i}`, attributes: attrs });
    }
    for (let c = 0; c < cCount; c++) {
      nodes.push({ id: numVertices + c, name: `cell:${c}`, attributes: { kind: 'cell' } });
    }
    const edges: P3GraphEdge[] = [];
    for (let c = 0; c < cCount; c++) {
      const seen = new Set<number>();
      for (const v of cleanCells[c]) {
        if (!seen.has(v)) {
          seen.add(v);
          edges.push({ from: v, to: numVertices + c, weight: 1 });
        }
      }
    }
    return p3BuildGraph({ directed: false, nodes, edges, annotations: { meshMode: 'incidence' } });
  }

  // Default: 1-skeleton vertex adjacency graph.
  const nodes: P3GraphNode[] = Array.from({ length: numVertices }, (_, id) =>
    validCoords[id] !== undefined ? { id, attributes: { coordinates: validCoords[id] } } : { id }
  );
  const edges: P3GraphEdge[] = [];
  const seenEdge = new Set<string>();
  const addSkelEdge = (u: number, v: number): void => {
    if (u === v) return;
    const key = `${Math.min(u, v)}:${Math.max(u, v)}`;
    if (seenEdge.has(key)) return;
    seenEdge.add(key);
    const w =
      weighted && validCoords[u] !== undefined && validCoords[v] !== undefined
        ? euclideanDistance(validCoords[u]!, validCoords[v]!)
        : 1;
    edges.push({ from: u, to: v, weight: w });
  };

  for (const cell of cleanCells) {
    if (simplex || cell.length <= 3) {
      for (let i = 0; i < cell.length; i++) {
        for (let j = i + 1; j < cell.length; j++) {
          addSkelEdge(cell[i], cell[j]);
        }
      }
    } else {
      for (let i = 0; i < cell.length; i++) {
        addSkelEdge(cell[i], cell[(i + 1) % cell.length]);
      }
    }
  }

  return p3BuildGraph({
    directed: false,
    nodes,
    edges,
    annotations: { meshMode: 'skeleton', ...(weighted ? { weighted: true } : {}) },
  });
}

const ATOMIC_NUMBERS: Readonly<Record<string, number>> = {
  H: 1,
  He: 2,
  Li: 3,
  Be: 4,
  B: 5,
  C: 6,
  N: 7,
  O: 8,
  F: 9,
  Ne: 10,
  Na: 11,
  Mg: 12,
  Al: 13,
  Si: 14,
  P: 15,
  S: 16,
  Cl: 17,
  Ar: 18,
  K: 19,
  Ca: 20,
  Fe: 26,
  Cu: 29,
  Zn: 30,
  Br: 35,
  Ag: 47,
  I: 53,
  Au: 79,
};

function parseSmilesMolecule(smiles: string): MoleculeSpec {
  const atoms: MoleculeAtomSpec[] = [];
  const bonds: MoleculeBondSpec[] = [];
  const branchStack: number[] = [];
  const openRings = new Map<number, { atomIdx: number; order: number | null; aromatic: boolean }>();

  let prevAtom = -1;
  let pendingOrder: number | null = null;
  let pendingAromatic = false;
  let i = 0;
  const len = smiles.length;

  while (i < len) {
    const ch = smiles[i];
    if (ch === ' ' || ch === '\t') {
      i++;
      continue;
    }
    if (ch === '.') {
      prevAtom = -1;
      pendingOrder = null;
      pendingAromatic = false;
      i++;
      continue;
    }
    if (ch === '-') {
      pendingOrder = 1;
      pendingAromatic = false;
      i++;
      continue;
    }
    if (ch === '=') {
      pendingOrder = 2;
      pendingAromatic = false;
      i++;
      continue;
    }
    if (ch === '#') {
      pendingOrder = 3;
      pendingAromatic = false;
      i++;
      continue;
    }
    if (ch === ':') {
      pendingOrder = 1.5;
      pendingAromatic = true;
      i++;
      continue;
    }
    if (ch === '(') {
      if (prevAtom === -1) throw new RangeError('MoleculeGraph: unexpected "(" in SMILES');
      branchStack.push(prevAtom);
      i++;
      continue;
    }
    if (ch === ')') {
      const top = branchStack.pop();
      if (top === undefined) throw new RangeError('MoleculeGraph: unmatched ")" in SMILES');
      prevAtom = top;
      i++;
      continue;
    }
    if ((ch >= '0' && ch <= '9') || ch === '%') {
      if (prevAtom === -1) throw new RangeError('MoleculeGraph: ring digit without preceding atom');
      let ringId: number;
      if (ch === '%') {
        if (i + 2 >= len) throw new RangeError('MoleculeGraph: incomplete %NN ring label');
        ringId = Number(smiles.slice(i + 1, i + 3));
        i += 3;
      } else {
        ringId = Number(ch);
        i++;
      }
      const existing = openRings.get(ringId);
      if (existing === undefined) {
        openRings.set(ringId, {
          atomIdx: prevAtom,
          order: pendingOrder,
          aromatic: pendingAromatic,
        });
      } else {
        openRings.delete(ringId);
        const bothArom =
          atoms[existing.atomIdx].aromatic === true && atoms[prevAtom].aromatic === true;
        const isArom =
          pendingAromatic ||
          existing.aromatic ||
          (pendingOrder === null && existing.order === null && bothArom);
        const order = pendingOrder ?? existing.order ?? (isArom ? 1.5 : 1);
        bonds.push({ from: existing.atomIdx, to: prevAtom, order, aromatic: isArom });
      }
      pendingOrder = null;
      pendingAromatic = false;
      continue;
    }

    // Parse atom: bracketed `[NH4+]`, organic subset (`Cl`, `Br`, `C`, `N`, `O`, `P`, `S`, `F`, `I`, `B`), or aromatic lowercase (`c`, `n`, `o`, `p`, `s`, `b`).
    let element = '';
    let aromatic = false;
    let charge = 0;

    if (ch === '[') {
      const close = smiles.indexOf(']', i + 1);
      if (close === -1) throw new RangeError('MoleculeGraph: unclosed "[" in SMILES');
      const inner = smiles.slice(i + 1, close);
      const match = /^\d*([A-Za-z][a-z]?)(?:H\d*)?([+-]\d*)?$/.exec(inner);
      if (match === null) {
        throw new RangeError(`MoleculeGraph: unsupported bracket atom "[${inner}]"`);
      }
      const rawElem = match[1];
      aromatic = rawElem[0] >= 'a' && rawElem[0] <= 'z';
      element = aromatic ? rawElem.toUpperCase() : rawElem;
      if (match[2]) {
        const sign = match[2][0] === '+' ? 1 : -1;
        const mag = match[2].length > 1 ? Number(match[2].slice(1)) : 1;
        charge = sign * mag;
      }
      i = close + 1;
    } else if ((ch === 'C' && smiles[i + 1] === 'l') || (ch === 'B' && smiles[i + 1] === 'r')) {
      element = smiles.slice(i, i + 2);
      i += 2;
    } else if ('BCNOPSFIH'.includes(ch)) {
      element = ch;
      i++;
    } else if ('bcnops'.includes(ch)) {
      element = ch.toUpperCase();
      aromatic = true;
      i++;
    } else {
      throw new RangeError(
        `MoleculeGraph: unexpected character "${ch}" at position ${i} in SMILES`
      );
    }

    const currIdx = atoms.length;
    atoms.push({ element, charge, aromatic });
    if (prevAtom !== -1) {
      const bothArom = atoms[prevAtom].aromatic === true && aromatic;
      const isArom = pendingAromatic || (pendingOrder === null && bothArom);
      const order = pendingOrder ?? (isArom ? 1.5 : 1);
      bonds.push({ from: prevAtom, to: currIdx, order, aromatic: isArom });
    }
    prevAtom = currIdx;
    pendingOrder = null;
    pendingAromatic = false;
  }

  if (branchStack.length > 0) {
    throw new RangeError('MoleculeGraph: unclosed branch "(" in SMILES');
  }
  if (openRings.size > 0) {
    throw new RangeError('MoleculeGraph: unclosed ring closure in SMILES');
  }
  return { atoms, bonds };
}

function computeHillFormula(atoms: readonly MoleculeAtomSpec[]): string {
  const counts = new Map<string, number>();
  for (const a of atoms) {
    counts.set(a.element, (counts.get(a.element) ?? 0) + 1);
  }
  const ordered: string[] = [];
  if (counts.has('C')) {
    ordered.push('C');
    if (counts.has('H')) ordered.push('H');
  }
  const rest = Array.from(counts.keys())
    .filter((el) => !ordered.includes(el))
    .sort();
  return ordered
    .concat(rest)
    .map((el) => {
      const c = counts.get(el)!;
      return c === 1 ? el : `${el}${c}`;
    })
    .join('');
}

/**
 * Construct a chemical molecular graph from a SMILES string or `{ atoms, bonds }` specification.
 *
 * Mirrors Mathematica `MoleculeGraph[mol]`. Each vertex stores `element`,
 * `atomicNumber`, `formalCharge`, and `aromatic` in `node.attributes`, and each
 * bond edge carries `weight = bondOrder` (`1`, `2`, `3`, or `1.5` for aromatic).
 *
 * @param spec - SMILES string (e.g. `'CCO'`, `'c1ccccc1'`, `'O=C=O'`) or {@link MoleculeSpec}
 * @returns Immutable molecular {@link P3Graph}
 */
export function MoleculeGraph(spec: string | MoleculeSpec): P3Graph {
  let mol: MoleculeSpec;
  if (typeof spec === 'string') {
    if (spec.trim().length === 0) {
      throw new RangeError('MoleculeGraph: SMILES string cannot be empty');
    }
    mol = parseSmilesMolecule(spec);
  } else if (typeof spec === 'object' && spec !== null && 'atoms' in spec && 'bonds' in spec) {
    mol = spec;
  } else {
    throw new TypeError('MoleculeGraph: expected a SMILES string or { atoms, bonds } object');
  }

  if (!Array.isArray(mol.atoms) || !Array.isArray(mol.bonds)) {
    throw new TypeError('MoleculeGraph: atoms and bonds must be arrays');
  }

  const normalizedAtoms: MoleculeAtomSpec[] = mol.atoms.map((a, idx) => {
    if (typeof a === 'string') {
      return { element: a, charge: 0, aromatic: false };
    }
    if (typeof a === 'object' && a !== null && typeof a.element === 'string') {
      return a;
    }
    throw new TypeError(`MoleculeGraph: invalid atom at index ${idx}`);
  });

  const n = normalizedAtoms.length;
  const nodes: P3GraphNode[] = normalizedAtoms.map((a, id) => {
    const attrs: Record<string, unknown> = {
      element: a.element,
      atomicNumber: ATOMIC_NUMBERS[a.element] ?? 0,
      formalCharge: a.charge ?? 0,
      aromatic: a.aromatic ?? false,
    };
    if (a.coordinates !== undefined) {
      attrs.coordinates = a.coordinates.map((c, j) =>
        p3AssertFiniteNumber(c, `MoleculeGraph atom[${id}].coordinates[${j}]`)
      );
    }
    return {
      id,
      name: `${a.element}${id + 1}`,
      attributes: attrs,
    };
  });

  const edges: P3GraphEdge[] = mol.bonds.map((b, bi) => {
    let from: number;
    let to: number;
    let order = 1;
    let aromatic = false;
    if (Array.isArray(b)) {
      if (b.length < 2 || b.length > 3) {
        throw new TypeError(`MoleculeGraph: bond tuple ${bi} must have 2 or 3 elements`);
      }
      from = p3AssertNonNegInt(b[0], `MoleculeGraph bond[${bi}][0]`);
      to = p3AssertNonNegInt(b[1], `MoleculeGraph bond[${bi}][1]`);
      if (b[2] !== undefined) order = p3AssertFiniteNumber(b[2], `MoleculeGraph bond[${bi}][2]`);
    } else if (typeof b === 'object' && b !== null && 'from' in b && 'to' in b) {
      from = p3AssertNonNegInt(b.from, `MoleculeGraph bond[${bi}].from`);
      to = p3AssertNonNegInt(b.to, `MoleculeGraph bond[${bi}].to`);
      if (b.order !== undefined)
        order = p3AssertFiniteNumber(b.order, `MoleculeGraph bond[${bi}].order`);
      aromatic = b.aromatic ?? false;
    } else {
      throw new TypeError(`MoleculeGraph: invalid bond at index ${bi}`);
    }
    if (from >= n || to >= n) {
      throw new RangeError(`MoleculeGraph: bond ${bi} references atom out of range [0, ${n})`);
    }
    return {
      from,
      to,
      weight: order,
      attributes: { bondOrder: order, aromatic },
    };
  });

  return p3BuildGraph({
    directed: false,
    nodes,
    edges,
    annotations: {
      molecule: true,
      formula: computeHillFormula(normalizedAtoms),
      weighted: edges.some((e) => e.weight !== 1),
    },
  });
}

/**
 * Zhang-Suen topological binary skeleton thinning preserving 8-connectivity.
 */
function zhangSuenThin(grid: Uint8Array[], rows: number, cols: number): Uint8Array[] {
  const img = grid.map((r) => new Uint8Array(r));
  const at = (r: number, c: number): number =>
    r >= 0 && r < rows && c >= 0 && c < cols ? img[r][c] : 0;

  let changed = true;
  while (changed) {
    changed = false;
    for (let step = 0; step < 2; step++) {
      const toRemove: [number, number][] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (img[r][c] === 0) continue;
          const p2 = at(r - 1, c);
          const p3 = at(r - 1, c + 1);
          const p4 = at(r, c + 1);
          const p5 = at(r + 1, c + 1);
          const p6 = at(r + 1, c);
          const p7 = at(r + 1, c - 1);
          const p8 = at(r, c - 1);
          const p9 = at(r - 1, c - 1);
          const b = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
          if (b < 2 || b > 6) continue;
          const ring = [p2, p3, p4, p5, p6, p7, p8, p9, p2];
          let transitions = 0;
          for (let k = 0; k < 8; k++) {
            if (ring[k] === 0 && ring[k + 1] === 1) transitions++;
          }
          if (transitions !== 1) continue;
          if (step === 0) {
            if (p2 * p4 * p6 === 0 && p4 * p6 * p8 === 0) toRemove.push([r, c]);
          } else {
            if (p2 * p4 * p8 === 0 && p2 * p6 * p8 === 0) toRemove.push([r, c]);
          }
        }
      }
      if (toRemove.length > 0) {
        changed = true;
        for (const [r, c] of toRemove) img[r][c] = 0;
      }
    }
  }
  return img;
}

const NEIGH8: readonly (readonly [number, number])[] = [
  [-1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, -1],
];

/**
 * Extract the topological morphological skeleton graph from a 2D binary/grayscale image.
 *
 * Mirrors Mathematica `MorphologicalGraph[image]`: optionally thins the
 * foreground via Zhang-Suen skeletonization, detects endpoints (`deg = 1`),
 * junctions (`deg >= 3`, clustering adjacent junction pixels), isolated pixels,
 * and closed loops, and traces pixel chains between vertices with Euclidean
 * arc-length edge weights and 2D `[col, row]` vertex coordinates.
 *
 * @param image - 2D numeric image matrix (dense `number[][]`, Matrix, or CSR)
 * @param options - Optional `{ threshold?: number; thin?: boolean }`
 * @returns Immutable topological {@link P3Graph}
 */
export function MorphologicalGraph(
  image: P3MatrixInput,
  options?: MorphologicalGraphOptions
): P3Graph {
  const { rows, cols, matrix } = p3ExtractRectMatrix(image, 'MorphologicalGraph');
  const threshold =
    options?.threshold !== undefined
      ? p3AssertFiniteNumber(options.threshold, 'MorphologicalGraph threshold')
      : 0;
  const shouldThin = options?.thin ?? true;

  if (rows === 0 || cols === 0) {
    return p3BuildGraph({
      directed: false,
      nodes: [],
      edges: [],
      annotations: { morphological: true },
    });
  }

  let skel: Uint8Array[] = Array.from({ length: rows }, (_, r) => {
    const row = new Uint8Array(cols);
    for (let c = 0; c < cols; c++) {
      row[c] = matrix[r][c] > threshold ? 1 : 0;
    }
    return row;
  });
  if (shouldThin) {
    skel = zhangSuenThin(skel, rows, cols);
  }

  const pixNeighbors = (r: number, c: number): [number, number][] => {
    const out: [number, number][] = [];
    for (const [dr, dc] of NEIGH8) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && skel[nr][nc] === 1) {
        out.push([nr, nc]);
      }
    }
    return out;
  };

  // Mark vertex pixels (deg !== 2) and cluster connected junction pixels (deg >= 3).
  const degGrid: Int8Array[] = Array.from({ length: rows }, () => new Int8Array(cols).fill(-1));
  const vertexOfPixel: Int32Array[] = Array.from({ length: rows }, () =>
    new Int32Array(cols).fill(-1)
  );
  const nodes: P3GraphNode[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (skel[r][c] === 1) {
        degGrid[r][c] = pixNeighbors(r, c).length;
      }
    }
  }

  // Cluster adjacent branch pixels (deg >= 3) into a single junction vertex at centroid.
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (degGrid[r][c] >= 3 && vertexOfPixel[r][c] === -1) {
        const vid = nodes.length;
        const cluster: [number, number][] = [[r, c]];
        vertexOfPixel[r][c] = vid;
        let h = 0;
        let sumC = 0;
        let sumR = 0;
        while (h < cluster.length) {
          const [cr, cc] = cluster[h++];
          sumC += cc;
          sumR += cr;
          for (const [nr, nc] of pixNeighbors(cr, cc)) {
            if (degGrid[nr][nc] >= 3 && vertexOfPixel[nr][nc] === -1) {
              vertexOfPixel[nr][nc] = vid;
              cluster.push([nr, nc]);
            }
          }
        }
        nodes.push({
          id: vid,
          attributes: {
            coordinates: [sumC / cluster.length, sumR / cluster.length],
            kind: 'branch',
            pixels: cluster,
          },
        });
      }
    }
  }

  // Endpoints (deg === 1) and isolated foreground pixels (deg === 0).
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((degGrid[r][c] === 0 || degGrid[r][c] === 1) && vertexOfPixel[r][c] === -1) {
        const vid = nodes.length;
        vertexOfPixel[r][c] = vid;
        nodes.push({
          id: vid,
          attributes: {
            coordinates: [c, r],
            kind: degGrid[r][c] === 0 ? 'isolated' : 'endpoint',
            pixels: [[r, c]],
          },
        });
      }
    }
  }

  // Detect pure closed loops (components whose pixels ALL have deg === 2).
  const loopChecked: Uint8Array[] = Array.from({ length: rows }, () => new Uint8Array(cols));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (skel[r][c] === 1 && degGrid[r][c] === 2 && loopChecked[r][c] === 0) {
        const comp: [number, number][] = [[r, c]];
        loopChecked[r][c] = 1;
        let hasVertex = false;
        let h = 0;
        while (h < comp.length) {
          const [cr, cc] = comp[h++];
          for (const [nr, nc] of pixNeighbors(cr, cc)) {
            if (vertexOfPixel[nr][nc] !== -1) {
              hasVertex = true;
            } else if (loopChecked[nr][nc] === 0) {
              loopChecked[nr][nc] = 1;
              comp.push([nr, nc]);
            }
          }
        }
        if (!hasVertex) {
          const vid = nodes.length;
          vertexOfPixel[r][c] = vid;
          nodes.push({
            id: vid,
            attributes: { coordinates: [c, r], kind: 'loop', pixels: [[r, c]] },
          });
        }
      }
    }
  }

  // Trace pixel paths between vertices.
  const edges: P3GraphEdge[] = [];
  const usedHalfStep = new Set<string>();
  const stepKey = (r1: number, c1: number, r2: number, c2: number): string =>
    r1 < r2 || (r1 === r2 && c1 < c2) ? `${r1},${c1}-${r2},${c2}` : `${r2},${c2}-${r1},${c1}`;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const startV = vertexOfPixel[r][c];
      if (startV === -1) continue;
      for (const [nr, nc] of pixNeighbors(r, c)) {
        // Ignore internal adjacency inside the same branch cluster.
        if (vertexOfPixel[nr][nc] === startV && degGrid[r][c] >= 3 && degGrid[nr][nc] >= 3) {
          continue;
        }
        const firstStepKey = stepKey(r, c, nr, nc);
        if (usedHalfStep.has(firstStepKey)) continue;

        usedHalfStep.add(firstStepKey);
        const trace: [number, number][] = [
          [r, c],
          [nr, nc],
        ];
        let length = Math.hypot(nr - r, nc - c);
        let prevR = r;
        let prevC = c;
        let currR = nr;
        let currC = nc;

        while (vertexOfPixel[currR][currC] === -1) {
          const neighs = pixNeighbors(currR, currC);
          let nextPt: [number, number] | null = null;
          for (const [tr, tc] of neighs) {
            if (tr === prevR && tc === prevC) continue;
            if (!usedHalfStep.has(stepKey(currR, currC, tr, tc))) {
              nextPt = [tr, tc];
              break;
            }
          }
          if (nextPt === null) break;
          usedHalfStep.add(stepKey(currR, currC, nextPt[0], nextPt[1]));
          length += Math.hypot(nextPt[0] - currR, nextPt[1] - currC);
          prevR = currR;
          prevC = currC;
          currR = nextPt[0];
          currC = nextPt[1];
          trace.push([currR, currC]);
        }

        const endV = vertexOfPixel[currR][currC];
        if (endV !== -1) {
          edges.push({
            from: startV,
            to: endV,
            weight: length,
            attributes: { pixels: trace },
          });
        }
      }
    }
  }

  return p3BuildGraph({
    directed: false,
    nodes,
    edges,
    annotations: { morphological: true, weighted: true },
  });
}

// =============================================================================
// Transformations & Induced Subgraphs
// =============================================================================

function induceSubgraph(graph: P3Graph, keepVertices: readonly number[]): P3Graph {
  const sorted = Array.from(new Set(keepVertices)).sort((a, b) => a - b);
  const oldToNew = new Int32Array(graph.nodes.length).fill(-1);
  const newNodes: P3GraphNode[] = sorted.map((oldIdx, newId) => {
    oldToNew[oldIdx] = newId;
    return { ...graph.nodes[oldIdx], id: newId };
  });
  const newEdges: P3GraphEdge[] = [];
  for (const edge of graph.edges) {
    const nf = oldToNew[edge.from];
    const nt = oldToNew[edge.to];
    if (nf !== -1 && nt !== -1) {
      newEdges.push({ ...edge, from: nf, to: nt });
    }
  }
  return p3BuildGraph({
    directed: graph.directed,
    nodes: newNodes,
    edges: newEdges,
    annotations: graph.annotations,
  });
}

function bfsReach(
  n: number,
  adj: readonly (readonly { readonly to: number }[])[],
  seeds: readonly number[],
  maxDepth: number
): number[] {
  const dist = new Int32Array(n).fill(-1);
  const q: number[] = [];
  for (const s of seeds) {
    if (dist[s] === -1) {
      dist[s] = 0;
      q.push(s);
    }
  }
  let h = 0;
  while (h < q.length) {
    const u = q[h++];
    if (dist[u] >= maxDepth) continue;
    for (const e of adj[u]) {
      if (dist[e.to] === -1) {
        dist[e.to] = dist[u] + 1;
        q.push(e.to);
      }
    }
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    if (dist[i] !== -1) out.push(i);
  }
  return out;
}

/**
 * Construct the induced subgraph of vertices within hop distance `<= radius` of `v`.
 *
 * Mirrors Mathematica `NeighborhoodGraph[g, v, d]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param v - Center vertex or list of center vertices
 * @param radius - Maximum hop distance (`>= 0`, default `1`)
 * @param options - Optional `{ direction?: 'all' | 'out' | 'in' }`
 * @returns Induced neighborhood {@link P3Graph}
 */
export function NeighborhoodGraph(
  input: P3GraphInput,
  v: P3VertexRef | readonly P3VertexRef[],
  radius = 1,
  options?: NeighborhoodGraphOptions
): P3Graph {
  const graph = p3NormalizeGraph(input, 'NeighborhoodGraph');
  const rad = p3AssertNonNegInt(radius, 'NeighborhoodGraph radius');
  const refs: readonly P3VertexRef[] = Array.isArray(v) ? v : [v];
  const seeds = refs.map((ref) => p3ResolveVertex(graph, ref, 'NeighborhoodGraph'));
  const direction = options?.direction ?? 'all';
  const { out, inc, undirected } = p3BuildAdjLists(graph);
  const adj =
    direction === 'out'
      ? out
      : direction === 'in'
        ? inc.map((es) => es.map((e) => ({ to: e.from })))
        : undirected;
  const kept = bfsReach(graph.nodes.length, adj, seeds, rad);
  return induceSubgraph(graph, kept);
}

/**
 * Construct the induced subgraph on all vertices that can reach `v` via directed paths.
 *
 * Mirrors Mathematica `VertexInComponentGraph[g, v]` and `VertexInComponentGraph[g, v, k]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param v - Target vertex or list of target vertices
 * @param radius - Optional maximum hop radius (`>= 0`, default `Infinity`)
 * @returns Induced in-component {@link P3Graph}
 */
export function VertexInComponentGraph(
  input: P3GraphInput,
  v: P3VertexRef | readonly P3VertexRef[],
  radius?: number
): P3Graph {
  const graph = p3NormalizeGraph(input, 'VertexInComponentGraph');
  const maxDepth =
    radius === undefined ? Infinity : p3AssertNonNegInt(radius, 'VertexInComponentGraph radius');
  const refs: readonly P3VertexRef[] = Array.isArray(v) ? v : [v];
  const seeds = refs.map((ref) => p3ResolveVertex(graph, ref, 'VertexInComponentGraph'));
  const { inc } = p3BuildAdjLists(graph);
  const revAdj = inc.map((es) => es.map((e) => ({ to: e.from })));
  return induceSubgraph(graph, bfsReach(graph.nodes.length, revAdj, seeds, maxDepth));
}

/**
 * Construct the induced subgraph on all vertices reachable from `v` via directed paths.
 *
 * Mirrors Mathematica `VertexOutComponentGraph[g, v]` and `VertexOutComponentGraph[g, v, k]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param v - Source vertex or list of source vertices
 * @param radius - Optional maximum hop radius (`>= 0`, default `Infinity`)
 * @returns Induced out-component {@link P3Graph}
 */
export function VertexOutComponentGraph(
  input: P3GraphInput,
  v: P3VertexRef | readonly P3VertexRef[],
  radius?: number
): P3Graph {
  const graph = p3NormalizeGraph(input, 'VertexOutComponentGraph');
  const maxDepth =
    radius === undefined ? Infinity : p3AssertNonNegInt(radius, 'VertexOutComponentGraph radius');
  const refs: readonly P3VertexRef[] = Array.isArray(v) ? v : [v];
  const seeds = refs.map((ref) => p3ResolveVertex(graph, ref, 'VertexOutComponentGraph'));
  const { out } = p3BuildAdjLists(graph);
  return induceSubgraph(graph, bfsReach(graph.nodes.length, out, seeds, maxDepth));
}

/**
 * Return a graph with all directed edges reversed (undirected edges unchanged).
 *
 * Mirrors Mathematica `ReverseGraph[g]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns Reversed immutable {@link P3Graph}
 */
export function ReverseGraph(input: P3GraphInput): P3Graph {
  const graph = p3NormalizeGraph(input, 'ReverseGraph');
  const edges: P3GraphEdge[] = graph.edges.map((edge) =>
    p3IsEdgeDirected(graph, edge) ? { ...edge, from: edge.to, to: edge.from } : { ...edge }
  );
  return p3BuildGraph({
    directed: graph.directed,
    nodes: graph.nodes,
    edges,
    annotations: graph.annotations,
  });
}

/**
 * Convert a graph into a simple graph by removing self-loops and collapsing parallel edges.
 *
 * Mirrors Mathematica `SimpleGraph[g]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Optional `{ aggregation?: P3EdgeAggregation }` (default `'first'`)
 * @returns Simple immutable {@link P3Graph}
 */
export function SimpleGraph(input: P3GraphInput, options?: SimpleGraphP3Options): P3Graph {
  const graph = p3NormalizeGraph(input, 'SimpleGraph');
  const aggregation = options?.aggregation ?? 'first';
  const grouped = new Map<string, { edge: P3GraphEdge; weights: number[] }>();

  for (const edge of graph.edges) {
    if (edge.from === edge.to) continue;
    const isDir = p3IsEdgeDirected(graph, edge);
    const key = isDir
      ? `D:${edge.from}:${edge.to}`
      : `U:${Math.min(edge.from, edge.to)}:${Math.max(edge.from, edge.to)}`;
    const existing = grouped.get(key);
    if (existing === undefined) {
      grouped.set(key, { edge, weights: [edge.weight] });
    } else {
      existing.weights.push(edge.weight);
    }
  }

  const edges: P3GraphEdge[] = [];
  for (const { edge, weights } of grouped.values()) {
    edges.push({
      ...edge,
      weight: p3AggregateWeights(weights, aggregation),
    });
  }

  return p3BuildGraph({
    directed: graph.directed,
    nodes: graph.nodes,
    edges,
    annotations: graph.annotations,
  });
}

/**
 * Convert a directed or mixed graph into an undirected graph.
 *
 * Mirrors Mathematica `UndirectedGraph[g]`:
 * - `mode: 'all'` (default): replaces every directed edge with an undirected edge
 *   (deduplicating antiparallel pairs `(u->v)` and `(v->u)`).
 * - `mode: 'mutual'`: retains an undirected edge `{u, v}` only when both `u -> v`
 *   and `v -> u` (or an existing undirected edge `{u, v}`) are present.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Optional `{ mode?: 'all' | 'mutual' }`
 * @returns Undirected immutable {@link P3Graph}
 */
export function UndirectedGraph(input: P3GraphInput, options?: UndirectedGraphOptions): P3Graph {
  const graph = p3NormalizeGraph(input, 'UndirectedGraph');
  const mode = options?.mode ?? 'all';
  if (mode !== 'all' && mode !== 'mutual') {
    throw new TypeError("UndirectedGraph: mode must be 'all' or 'mutual'");
  }

  const edges: P3GraphEdge[] = [];
  if (mode === 'all') {
    const seen = new Set<string>();
    for (const edge of graph.edges) {
      const a = Math.min(edge.from, edge.to);
      const b = Math.max(edge.from, edge.to);
      const key = `${a}:${b}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({ from: a, to: b, weight: edge.weight, attributes: edge.attributes });
    }
  } else {
    const dirSet = new Set<string>();
    const undirSeen = new Set<string>();
    for (const edge of graph.edges) {
      if (p3IsEdgeDirected(graph, edge)) {
        dirSet.add(`${edge.from}:${edge.to}`);
      } else {
        const a = Math.min(edge.from, edge.to);
        const b = Math.max(edge.from, edge.to);
        const key = `${a}:${b}`;
        if (!undirSeen.has(key)) {
          undirSeen.add(key);
          edges.push({ from: a, to: b, weight: edge.weight, attributes: edge.attributes });
        }
      }
    }
    for (const edge of graph.edges) {
      if (!p3IsEdgeDirected(graph, edge)) continue;
      const a = Math.min(edge.from, edge.to);
      const b = Math.max(edge.from, edge.to);
      const key = `${a}:${b}`;
      if (!undirSeen.has(key) && dirSet.has(`${a}:${b}`) && dirSet.has(`${b}:${a}`)) {
        undirSeen.add(key);
        edges.push({ from: a, to: b, weight: edge.weight });
      }
    }
  }

  return p3BuildGraph({
    directed: false,
    nodes: graph.nodes,
    edges,
    annotations: graph.annotations,
  });
}

/**
 * Compute the transitive closure graph of `graph`.
 *
 * Mirrors Mathematica `TransitiveClosureGraph[g]`: adds edge `(u, v)` whenever
 * `v` is reachable from `u` by a path of length `>= 1` (by default omitting
 * self-loops unless `includeSelfLoops: true`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Optional `{ includeSelfLoops?: boolean }`
 * @returns Transitive closure {@link P3Graph}
 */
export function TransitiveClosureGraph(
  input: P3GraphInput,
  options?: TransitiveClosureOptions
): P3Graph {
  const graph = p3NormalizeGraph(input, 'TransitiveClosureGraph');
  const n = graph.nodes.length;
  const includeSelfLoops = options?.includeSelfLoops ?? false;
  const { out } = p3BuildAdjLists(graph);

  const reach: Uint8Array[] = Array.from({ length: n }, () => new Uint8Array(n));
  for (let s = 0; s < n; s++) {
    const q: number[] = [];
    for (const e of out[s]) {
      if (reach[s][e.to] === 0) {
        reach[s][e.to] = 1;
        q.push(e.to);
      }
    }
    let h = 0;
    while (h < q.length) {
      const u = q[h++];
      for (const e of out[u]) {
        if (reach[s][e.to] === 0) {
          reach[s][e.to] = 1;
          q.push(e.to);
        }
      }
    }
  }

  const edges: P3GraphEdge[] = [];
  if (graph.directed) {
    for (let u = 0; u < n; u++) {
      for (let v = 0; v < n; v++) {
        if (!includeSelfLoops && u === v) continue;
        if (reach[u][v] === 1) edges.push({ from: u, to: v, weight: 1 });
      }
    }
  } else {
    for (let u = 0; u < n; u++) {
      const startV = includeSelfLoops ? u : u + 1;
      for (let v = startV; v < n; v++) {
        if (reach[u][v] === 1) edges.push({ from: u, to: v, weight: 1 });
      }
    }
  }

  return p3BuildGraph({
    directed: graph.directed,
    nodes: graph.nodes,
    edges,
    annotations: graph.annotations,
  });
}

/**
 * Compute a minimum-edge transitive reduction graph preserving exact reachability.
 *
 * Mirrors Mathematica `TransitiveReductionGraph[g]`:
 * - For DAGs, returns the unique Hasse diagram (keeping edge `u -> v` iff no
 *   alternate path of length `>= 2` connects `u` to `v`).
 * - For directed graphs with cycles, condenses strongly connected components via
 *   Tarjan's algorithm, replaces each SCC of size `k >= 2` with a directed cycle
 *   of `k` edges, and reduces the condensed DAG.
 * - For undirected graphs, returns a spanning forest (preserving reachability
 *   with minimum edges).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns Transitive reduction {@link P3Graph}
 */
export function TransitiveReductionGraph(input: P3GraphInput): P3Graph {
  const graph = p3NormalizeGraph(input, 'TransitiveReductionGraph');
  const n = graph.nodes.length;
  if (n === 0) return graph;

  if (!graph.directed) {
    // Undirected graph: spanning forest preserves reachability with minimum edges.
    const { undirected } = p3BuildAdjLists(graph);
    const visited = new Uint8Array(n);
    const edges: P3GraphEdge[] = [];
    for (let s = 0; s < n; s++) {
      if (visited[s] === 1) continue;
      visited[s] = 1;
      const q = [s];
      let h = 0;
      while (h < q.length) {
        const u = q[h++];
        for (const e of undirected[u]) {
          if (visited[e.to] === 0) {
            visited[e.to] = 1;
            edges.push({ from: u, to: e.to, weight: 1 });
            q.push(e.to);
          }
        }
      }
    }
    return p3BuildGraph({
      directed: false,
      nodes: graph.nodes,
      edges,
      annotations: graph.annotations,
    });
  }

  // Tarjan SCC condensation for general directed graphs.
  const { out } = p3BuildAdjLists(graph);
  const disc = new Int32Array(n).fill(-1);
  const low = new Int32Array(n).fill(-1);
  const onStack = new Uint8Array(n);
  const stack: number[] = [];
  const sccOf = new Int32Array(n).fill(-1);
  const sccs: number[][] = [];
  let timer = 0;

  const tarjan = (u: number): void => {
    disc[u] = low[u] = timer++;
    stack.push(u);
    onStack[u] = 1;
    for (const e of out[u]) {
      const v = e.to;
      if (disc[v] === -1) {
        tarjan(v);
        if (low[v] < low[u]) low[u] = low[v];
      } else if (onStack[v] === 1 && disc[v] < low[u]) {
        low[u] = disc[v];
      }
    }
    if (low[u] === disc[u]) {
      const cid = sccs.length;
      const comp: number[] = [];
      for (;;) {
        const w = stack.pop()!;
        onStack[w] = 0;
        sccOf[w] = cid;
        comp.push(w);
        if (w === u) break;
      }
      comp.sort((a, b) => a - b);
      sccs.push(comp);
    }
  };

  for (let i = 0; i < n; i++) {
    if (disc[i] === -1) tarjan(i);
  }

  const numScc = sccs.length;
  const dagAdj: Set<number>[] = Array.from({ length: numScc }, () => new Set<number>());
  for (let u = 0; u < n; u++) {
    for (const e of out[u]) {
      const cu = sccOf[u];
      const cv = sccOf[e.to];
      if (cu !== cv) dagAdj[cu].add(cv);
    }
  }

  // Reachability in the condensed DAG (excluding length-0).
  const dagReach: Uint8Array[] = Array.from({ length: numScc }, () => new Uint8Array(numScc));
  for (let c = 0; c < numScc; c++) {
    const q: number[] = [];
    for (const nxt of dagAdj[c]) {
      dagReach[c][nxt] = 1;
      q.push(nxt);
    }
    let h = 0;
    while (h < q.length) {
      const curr = q[h++];
      for (const nxt of dagAdj[curr]) {
        if (dagReach[c][nxt] === 0) {
          dagReach[c][nxt] = 1;
          q.push(nxt);
        }
      }
    }
  }

  const edges: P3GraphEdge[] = [];
  // 1. Minimal cycle inside each non-trivial SCC.
  for (const comp of sccs) {
    if (comp.length >= 2) {
      for (let i = 0; i < comp.length; i++) {
        edges.push({ from: comp[i], to: comp[(i + 1) % comp.length], weight: 1 });
      }
    }
  }
  // 2. Essential inter-SCC edges (no intermediate component w with c -> w and w ~> d).
  for (let c = 0; c < numScc; c++) {
    for (const d of dagAdj[c]) {
      let redundant = false;
      for (const w of dagAdj[c]) {
        if (w !== d && dagReach[w][d] === 1) {
          redundant = true;
          break;
        }
      }
      if (!redundant) {
        // Pick an actual edge between SCC c and SCC d if available, else representatives.
        let pickedU = sccs[c][0];
        let pickedV = sccs[d][0];
        outer: for (const u of sccs[c]) {
          for (const e of out[u]) {
            if (sccOf[e.to] === d) {
              pickedU = u;
              pickedV = e.to;
              break outer;
            }
          }
        }
        edges.push({ from: pickedU, to: pickedV, weight: 1 });
      }
    }
  }

  return p3BuildGraph({
    directed: true,
    nodes: graph.nodes,
    edges,
    annotations: graph.annotations,
  });
}
