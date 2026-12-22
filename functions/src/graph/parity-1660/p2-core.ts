/**
 * Core graph representation, duck-typed `GraphLike` / dense-matrix adapter,
 * validation guards, and low-level graph kernels (BFS, shortest paths, Dinic
 * max-flow, Gomory-Hu tree, connected components) for `#1660` (`FN-GRAPH-1-p2`).
 *
 * All internal symbols use `p2` / `GraphP2` naming to stay 100% disjoint from
 * `#1659` (`parity-1659/`) while maintaining full structural compatibility with
 * `#1659`'s `GraphLike` (`{ isGraph: true, directed, nodes, edges, annotations, toAdjacency }`).
 *
 * @packageDocumentation
 */
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { assertAllocSize } from '../../shared/limits.js';

/** Reference to a graph vertex by 0-based numeric index or unique string name. */
export type GraphP2VertexRef = number | string;

/** Vertex descriptor compatible with MathTS `GraphLike` nodes. */
export interface GraphP2Node {
  /** 0-based vertex index. */
  readonly id: number;
  /** Optional unique string name for the vertex. */
  readonly name?: string;
  /** Optional arbitrary vertex attributes. */
  readonly attributes?: Readonly<Record<string, unknown>>;
}

/** Edge descriptor compatible with MathTS `GraphLike` edges, plus optional tag/label/style fields. */
export interface GraphP2Edge {
  /** 0-based source vertex index (`from <= to` normalized for undirected simple edges when constructed). */
  readonly from: number;
  /** 0-based target vertex index. */
  readonly to: number;
  /** Numeric edge weight (defaults to `1`). */
  readonly weight: number;
  /** Optional flow capacity for network-flow algorithms. */
  readonly capacity?: number;
  /** Optional edge tag (for edge-tagged multigraphs). */
  readonly tag?: string | number;
  /** Optional edge label metadata. */
  readonly label?: unknown;
  /** Optional edge style metadata. */
  readonly style?: unknown;
  /** Optional arbitrary edge attributes. */
  readonly attributes?: Readonly<Record<string, unknown>>;
}

/** Multi-edge aggregation strategy when collapsing parallel edges to an adjacency matrix. */
export type GraphP2EdgeAggregation = 'first' | 'sum' | 'min' | 'max' | 'mean';

/** Options controlling adjacency-matrix materialization on {@link GraphP2Object.toAdjacency}. */
export interface GraphP2ToAdjacencyOptions {
  /** When `false`, writes `1` (or edge multiplicity for `'sum'`) instead of edge weights. Default `true`. */
  readonly weighted?: boolean;
  /** How parallel edges between the same endpoints are combined. Default `'sum'`. */
  readonly multiEdge?: GraphP2EdgeAggregation;
}

/** Structural immutable graph object interoperable with `#1659`'s `Graph` / `Digraph`. */
export interface GraphP2Object {
  /** Brand distinguishing MathTS graph objects from plain records. */
  readonly isGraph: true;
  /** Whether edges are directed. */
  readonly directed: boolean;
  /** Ordered list of vertices (`0..nodes.length - 1`). */
  readonly nodes: readonly GraphP2Node[];
  /** Ordered list of edges (may include parallel edges, tags, and self-loops). */
  readonly edges: readonly GraphP2Edge[];
  /** Graph-level annotations (tags, layout coordinates, styles, highlights, etc.). */
  readonly annotations: Readonly<Record<string, unknown>>;
  /** Materialize a dense `n x n` adjacency matrix. */
  toAdjacency(options?: GraphP2ToAdjacencyOptions): number[][];
}

/** Flexible edge query/specification accepted by edge-editing and predicate functions. */
export type GraphP2EdgeSpec =
  | readonly [GraphP2VertexRef, GraphP2VertexRef]
  | readonly [GraphP2VertexRef, GraphP2VertexRef, string | number]
  | {
      readonly from: GraphP2VertexRef;
      readonly to: GraphP2VertexRef;
      readonly tag?: string | number;
      readonly weight?: number;
      readonly capacity?: number;
      readonly label?: unknown;
      readonly style?: unknown;
      readonly attributes?: Readonly<Record<string, unknown>>;
    };

/** Input accepted by `#1660` graph functions: a {@link GraphP2Object} / `GraphLike` or square adjacency matrix. */
export type GraphP2Input = GraphP2Object | NativeMatrixInput<number[][]>;

/** Normalized internal representation of any {@link GraphP2Input}. */
export interface NormalizedGraphP2 {
  /** Number of vertices. */
  readonly n: number;
  /** Effective directedness. */
  readonly directed: boolean;
  /** Vertex descriptors (`length === n`). */
  readonly nodes: readonly GraphP2Node[];
  /** Edge descriptors. */
  readonly edges: readonly GraphP2Edge[];
  /** Graph-level annotations. */
  readonly annotations: Readonly<Record<string, unknown>>;
  /** Source `GraphP2Object` when input was already a graph object, else `null`. */
  readonly sourceGraph: GraphP2Object | null;
  /** Dense `n x n` adjacency matrix (weighted, sum of parallel edges). */
  readonly adj: number[][];
}

/** Structural type guard checking whether `value` looks like a MathTS graph object. */
export function isGraphP2Object(value: unknown): value is GraphP2Object {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const rec = value as Record<string, unknown>;
  return (
    rec.isGraph === true &&
    typeof rec.directed === 'boolean' &&
    Array.isArray(rec.nodes) &&
    Array.isArray(rec.edges) &&
    typeof rec.toAdjacency === 'function'
  );
}

/** Read the optional tag from a graph edge (checking both `.tag` and `.attributes.tag`). */
export function p2ReadEdgeTag(edge: GraphP2Edge): string | number | undefined {
  if (edge.tag !== undefined) return edge.tag;
  const attrTag = edge.attributes?.tag;
  if (typeof attrTag === 'string' || typeof attrTag === 'number') return attrTag;
  return undefined;
}

/** Read the optional label from a graph edge. */
export function p2ReadEdgeLabel(edge: GraphP2Edge): unknown {
  if (edge.label !== undefined) return edge.label;
  return edge.attributes?.label;
}

/** Read the optional style from a graph edge. */
export function p2ReadEdgeStyle(edge: GraphP2Edge): unknown {
  if (edge.style !== undefined) return edge.style;
  return edge.attributes?.style;
}

/** Validate a finite integer within `[min, max]`. */
export function p2AssertIntInRange(
  fn: string,
  name: string,
  value: unknown,
  min: number,
  max = Number.MAX_SAFE_INTEGER
): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number`);
  }
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new RangeError(`${fn}: ${name} must be an integer in [${min}, ${max}] (got ${value})`);
  }
  return value;
}

/** Validate a finite real number. */
export function p2AssertFinite(fn: string, name: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be a finite number (got ${value})`);
  }
  return value;
}

/** Combine an array of parallel edge weights using the requested reduction mode. */
function p2CombineWeights(weights: readonly number[], strategy: GraphP2EdgeAggregation): number {
  if (weights.length === 0) return 0;
  switch (strategy) {
    case 'first':
      return weights[0];
    case 'sum': {
      let s = 0;
      for (let i = 0; i < weights.length; i++) s += weights[i];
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
      for (let i = 0; i < weights.length; i++) s += weights[i];
      return s / weights.length;
    }
  }
}

/** Materialize a dense `n x n` adjacency matrix from nodes/edges. */
export function p2BuildAdjacency(
  n: number,
  edges: readonly GraphP2Edge[],
  directed: boolean,
  options: GraphP2ToAdjacencyOptions = {}
): number[][] {
  assertAllocSize('toAdjacency', [n, n]);
  const weighted = options.weighted ?? true;
  const strategy: GraphP2EdgeAggregation = options.multiEdge ?? 'sum';
  const buckets = new Map<number, number[]>();
  const add = (u: number, v: number, w: number): void => {
    const key = u * n + v;
    const list = buckets.get(key);
    if (list !== undefined) list.push(w);
    else buckets.set(key, [w]);
  };
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    const w = weighted ? e.weight : 1;
    add(e.from, e.to, w);
    if (!directed && e.from !== e.to) {
      add(e.to, e.from, w);
    }
  }
  const mat: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const [key, list] of buckets.entries()) {
    const u = Math.floor(key / n);
    const v = key - u * n;
    mat[u][v] = p2CombineWeights(list, strategy);
  }
  return mat;
}

/** Create an immutable {@link GraphP2Object} interoperable with `#1659`'s `GraphLike`. */
export function p2CreateGraph(
  nodes: readonly GraphP2Node[],
  edges: readonly GraphP2Edge[],
  directed: boolean,
  annotations: Readonly<Record<string, unknown>> = {}
): GraphP2Object {
  const frozenNodes: readonly GraphP2Node[] = Object.freeze(
    nodes.map((node, id) =>
      Object.freeze({
        id,
        ...(node.name !== undefined ? { name: node.name } : {}),
        ...(node.attributes !== undefined
          ? { attributes: Object.freeze({ ...node.attributes }) }
          : {}),
      })
    )
  );
  const frozenEdges: readonly GraphP2Edge[] = Object.freeze(
    edges.map((e) => {
      const from = !directed && e.from > e.to ? e.to : e.from;
      const to = !directed && e.from > e.to ? e.from : e.to;
      const tag = p2ReadEdgeTag(e);
      const label = p2ReadEdgeLabel(e);
      const style = p2ReadEdgeStyle(e);
      const mergedAttrs: Record<string, unknown> = e.attributes ? { ...e.attributes } : {};
      if (tag !== undefined && mergedAttrs.tag === undefined) mergedAttrs.tag = tag;
      if (label !== undefined && mergedAttrs.label === undefined) mergedAttrs.label = label;
      if (style !== undefined && mergedAttrs.style === undefined) mergedAttrs.style = style;
      const hasAttrs = Object.keys(mergedAttrs).length > 0;
      return Object.freeze({
        from,
        to,
        weight: e.weight,
        ...(e.capacity !== undefined ? { capacity: e.capacity } : {}),
        ...(tag !== undefined ? { tag } : {}),
        ...(label !== undefined ? { label } : {}),
        ...(style !== undefined ? { style } : {}),
        ...(hasAttrs ? { attributes: Object.freeze(mergedAttrs) } : {}),
      });
    })
  );
  const frozenAnn = Object.freeze({ ...annotations });
  const obj: GraphP2Object = {
    isGraph: true,
    directed,
    nodes: frozenNodes,
    edges: frozenEdges,
    annotations: frozenAnn,
    toAdjacency(options?: GraphP2ToAdjacencyOptions): number[][] {
      return p2BuildAdjacency(frozenNodes.length, frozenEdges, directed, options);
    },
  };
  return Object.freeze(obj);
}

/** Check whether a square numeric matrix is symmetric (`adj[i][j] === adj[j][i]`). */
export function p2IsSymmetricMatrix(adj: readonly (readonly number[])[]): boolean {
  const n = adj.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (adj[i][j] !== adj[j][i]) return false;
    }
  }
  return true;
}

/** Extract a rectangular `m x n` numeric matrix from nested arrays or MathTS Matrix inputs. */
export function p2ExtractRectMatrix(
  fn: string,
  input: unknown,
  allowNonFinite = false
): number[][] {
  if (input === null || input === undefined) {
    throw new TypeError(`${fn}: matrix input must not be null or undefined`);
  }
  const rows: unknown = nativeMatrixRows(input as NativeMatrixInput<number[][]>);
  if (!Array.isArray(rows)) {
    throw new TypeError(`${fn}: expected a 2-D numeric matrix or nested array`);
  }
  const m = rows.length;
  if (m === 0) return [];
  let cols = -1;
  const out: number[][] = new Array(m);
  for (let i = 0; i < m; i++) {
    const row: unknown = rows[i];
    if (!Array.isArray(row)) {
      throw new TypeError(`${fn}: matrix row ${i} must be an array`);
    }
    if (cols === -1) cols = row.length;
    else if (row.length !== cols) {
      throw new RangeError(
        `${fn}: matrix must be rectangular (row ${i} has length ${row.length}, expected ${cols})`
      );
    }
    const copy = new Array<number>(cols);
    for (let j = 0; j < cols; j++) {
      const v: unknown = row[j];
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: matrix entry [${i}][${j}] must be a number`);
      }
      if (Number.isNaN(v)) {
        throw new RangeError(`${fn}: matrix entry [${i}][${j}] must not be NaN`);
      }
      if (!allowNonFinite && !Number.isFinite(v)) {
        throw new RangeError(`${fn}: matrix entry [${i}][${j}] must be finite (got ${v})`);
      }
      copy[j] = v;
    }
    out[i] = copy;
  }
  return out;
}

/**
 * Normalize a {@link GraphP2Input} (either a `GraphLike` / `GraphP2Object` or a square
 * numeric adjacency matrix) into a validated {@link NormalizedGraphP2}.
 */
export function p2NormalizeGraph(
  fn: string,
  input: unknown,
  explicitDirected?: boolean,
  options: {
    readonly defaultDirectedForMatrix?: 'auto' | boolean;
    readonly allowNonFiniteAdj?: boolean;
  } = {}
): NormalizedGraphP2 {
  if (isGraphP2Object(input)) {
    const n = input.nodes.length;
    const directed = explicitDirected ?? input.directed;
    const nodes: GraphP2Node[] = new Array(n);
    for (let i = 0; i < n; i++) {
      const raw = input.nodes[i];
      if (typeof raw !== 'object' || raw === null) {
        throw new TypeError(`${fn}: graph node ${i} must be an object`);
      }
      nodes[i] = raw;
    }
    const edges: GraphP2Edge[] = new Array(input.edges.length);
    for (let i = 0; i < input.edges.length; i++) {
      const e = input.edges[i];
      if (
        typeof e !== 'object' ||
        e === null ||
        !Number.isSafeInteger(e.from) ||
        !Number.isSafeInteger(e.to) ||
        e.from < 0 ||
        e.from >= n ||
        e.to < 0 ||
        e.to >= n
      ) {
        throw new RangeError(`${fn}: edge ${i} has out-of-bounds vertex index`);
      }
      if (typeof e.weight !== 'number' || Number.isNaN(e.weight)) {
        throw new RangeError(`${fn}: edge ${i} weight must be a non-NaN number`);
      }
      if (!options.allowNonFiniteAdj && !Number.isFinite(e.weight)) {
        throw new RangeError(`${fn}: edge ${i} weight must be finite`);
      }
      edges[i] = e;
    }
    const adj = p2BuildAdjacency(n, edges, directed, { weighted: true, multiEdge: 'sum' });
    return {
      n,
      directed,
      nodes,
      edges,
      annotations: input.annotations ?? {},
      sourceGraph: input,
      adj,
    };
  }

  const adj = p2ExtractRectMatrix(fn, input, options.allowNonFiniteAdj ?? false);
  const n = adj.length;
  if (n > 0 && adj[0].length !== n) {
    throw new RangeError(`${fn}: adjacency matrix must be square (got ${n}x${adj[0].length})`);
  }
  const defaultMode = options.defaultDirectedForMatrix ?? 'auto';
  const directed =
    explicitDirected !== undefined
      ? explicitDirected
      : defaultMode === 'auto'
        ? !p2IsSymmetricMatrix(adj)
        : defaultMode;

  const nodes: GraphP2Node[] = Array.from({ length: n }, (_, id) => ({ id }));
  const edges: GraphP2Edge[] = [];
  let hasNonUnitWeight = false;
  if (directed) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const w = adj[i][j];
        if (w !== 0 && Number.isFinite(w)) {
          if (w !== 1) hasNonUnitWeight = true;
          edges.push({ from: i, to: j, weight: w });
        }
      }
    }
  } else {
    for (let i = 0; i < n; i++) {
      for (let j = i; j < n; j++) {
        const w = adj[i][j] !== 0 ? adj[i][j] : adj[j][i];
        if (w !== 0 && Number.isFinite(w)) {
          if (w !== 1) hasNonUnitWeight = true;
          edges.push({ from: i, to: j, weight: w });
        }
      }
    }
  }
  return {
    n,
    directed,
    nodes,
    edges,
    annotations: hasNonUnitWeight ? { edgeWeighted: true } : {},
    sourceGraph: null,
    adj,
  };
}

/** Resolve a vertex index or string name against a normalized graph. */
export function p2ResolveVertex(
  fn: string,
  g: NormalizedGraphP2,
  ref: unknown,
  paramName = 'vertex'
): number {
  if (typeof ref === 'number') {
    return p2AssertIntInRange(fn, paramName, ref, 0, Math.max(0, g.n - 1));
  }
  if (typeof ref === 'string') {
    for (let i = 0; i < g.n; i++) {
      if (g.nodes[i].name === ref) return i;
    }
    throw new RangeError(`${fn}: ${paramName} "${ref}" not found in graph`);
  }
  throw new TypeError(`${fn}: ${paramName} must be an integer index or vertex name string`);
}

/** Resolve an edge specification into `{ from, to, tag, hasTag }`. */
export function p2ResolveEdgeSpec(
  fn: string,
  g: NormalizedGraphP2,
  spec: unknown
): {
  readonly from: number;
  readonly to: number;
  readonly tag: string | number | undefined;
  readonly hasTag: boolean;
} {
  if (Array.isArray(spec)) {
    if (spec.length !== 2 && spec.length !== 3) {
      throw new RangeError(`${fn}: edge tuple must have 2 or 3 elements [u, v, tag?]`);
    }
    const from = p2ResolveVertex(fn, g, spec[0], 'edge[0]');
    const to = p2ResolveVertex(fn, g, spec[1], 'edge[1]');
    if (spec.length === 3) {
      const t = spec[2];
      if (typeof t !== 'string' && typeof t !== 'number') {
        throw new TypeError(`${fn}: edge tag must be a string or number`);
      }
      return { from, to, tag: t, hasTag: true };
    }
    return { from, to, tag: undefined, hasTag: false };
  }
  if (typeof spec === 'object' && spec !== null) {
    const rec = spec as Record<string, unknown>;
    if (!('from' in rec) || !('to' in rec)) {
      throw new TypeError(`${fn}: edge object must have 'from' and 'to' properties`);
    }
    const from = p2ResolveVertex(fn, g, rec.from, 'edge.from');
    const to = p2ResolveVertex(fn, g, rec.to, 'edge.to');
    if (rec.tag !== undefined) {
      if (typeof rec.tag !== 'string' && typeof rec.tag !== 'number') {
        throw new TypeError(`${fn}: edge.tag must be a string or number`);
      }
      return { from, to, tag: rec.tag, hasTag: true };
    }
    return { from, to, tag: undefined, hasTag: false };
  }
  throw new TypeError(`${fn}: edge must be a [u, v, tag?] tuple or { from, to, tag? } object`);
}

/** Check whether an edge descriptor matches `{ from, to, tag, hasTag }` respecting directedness. */
export function p2EdgeMatches(
  e: GraphP2Edge,
  from: number,
  to: number,
  directed: boolean,
  hasTag: boolean,
  tag: string | number | undefined
): boolean {
  const endpointsMatch = directed
    ? e.from === from && e.to === to
    : (e.from === from && e.to === to) || (e.from === to && e.to === from);
  if (!endpointsMatch) return false;
  if (!hasTag) return true;
  return p2ReadEdgeTag(e) === tag;
}

/** Build simple unweighted neighbor adjacency lists (excluding self-loops and parallel edges). */
export function p2SimpleAdjLists(g: NormalizedGraphP2, undirectedOverride = false): number[][] {
  const sets: Set<number>[] = Array.from({ length: g.n }, () => new Set<number>());
  const dir = undirectedOverride ? false : g.directed;
  for (let i = 0; i < g.edges.length; i++) {
    const e = g.edges[i];
    if (e.from === e.to) continue;
    sets[e.from].add(e.to);
    if (!dir) sets[e.to].add(e.from);
  }
  return sets.map((s) => [...s].sort((a, b) => a - b));
}

/** Compute unweighted BFS distances from `start` over adjacency lists (`Infinity` if unreachable). */
export function p2BfsDistances(adjList: readonly (readonly number[])[], start: number): number[] {
  const n = adjList.length;
  const dist = new Array<number>(n).fill(Infinity);
  dist[start] = 0;
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;
  queue[tail++] = start;
  while (head < tail) {
    const u = queue[head++];
    const du = dist[u] + 1;
    const nbrs = adjList[u];
    for (let i = 0; i < nbrs.length; i++) {
      const v = nbrs[i];
      if (dist[v] === Infinity) {
        dist[v] = du;
        queue[tail++] = v;
      }
    }
  }
  return dist;
}

/** Compute all-pairs shortest-path distances (unweighted BFS or weighted Dijkstra/Bellman-Ford). */
export function p2AllPairsDistances(g: NormalizedGraphP2, weighted = false): number[][] {
  const n = g.n;
  if (n === 0) return [];
  if (!weighted) {
    const adjList = p2SimpleAdjLists(g);
    const out: number[][] = new Array(n);
    for (let u = 0; u < n; u++) {
      out[u] = p2BfsDistances(adjList, u);
    }
    return out;
  }
  // Weighted Floyd-Warshall (supports non-negative and negative weights without negative cycles).
  const dist: number[][] = Array.from({ length: n }, (_, i) => {
    const row = new Array<number>(n).fill(Infinity);
    row[i] = 0;
    return row;
  });
  for (let i = 0; i < g.edges.length; i++) {
    const e = g.edges[i];
    if (e.weight < dist[e.from][e.to]) dist[e.from][e.to] = e.weight;
    if (!g.directed && e.weight < dist[e.to][e.from]) dist[e.to][e.from] = e.weight;
  }
  for (let k = 0; k < n; k++) {
    const dk = dist[k];
    for (let i = 0; i < n; i++) {
      const dik = dist[i][k];
      if (dik === Infinity) continue;
      const di = dist[i];
      for (let j = 0; j < n; j++) {
        const cand = dik + dk[j];
        if (cand < di[j]) di[j] = cand;
      }
    }
  }
  return dist;
}

/** Find undirected (or weakly) connected components on vertex set `0..n-1`. */
export function p2WeakComponents(n: number, adjList: readonly (readonly number[])[]): number[][] {
  const seen = new Uint8Array(n);
  const comps: number[][] = [];
  const q = new Int32Array(n);
  for (let s = 0; s < n; s++) {
    if (seen[s]) continue;
    seen[s] = 1;
    let head = 0;
    let tail = 0;
    q[tail++] = s;
    const comp: number[] = [];
    while (head < tail) {
      const u = q[head++];
      comp.push(u);
      const nbrs = adjList[u];
      for (let i = 0; i < nbrs.length; i++) {
        const v = nbrs[i];
        if (!seen[v]) {
          seen[v] = 1;
          q[tail++] = v;
        }
      }
    }
    comp.sort((a, b) => a - b);
    comps.push(comp);
  }
  return comps;
}

/** Residual edge used by Dinic's max-flow solver. */
export interface P2FlowEdge {
  /** Destination vertex. */
  to: number;
  /** Reverse edge index in `graph[to]`. */
  rev: number;
  /** Remaining residual capacity. */
  cap: number;
  /** Original forward capacity (0 for reverse residual edge). */
  origCap: number;
}

/** Dinic's max-flow network supporting flow extraction and residual reachability. */
export class P2DinicNetwork {
  readonly n: number;
  readonly adj: P2FlowEdge[][];

  constructor(n: number) {
    this.n = n;
    this.adj = Array.from({ length: n }, () => []);
  }

  /** Add a directed capacity edge `u -> v` (and matching reverse residual edge). */
  addEdge(u: number, v: number, cap: number): void {
    const fwd: P2FlowEdge = { to: v, rev: this.adj[v].length, cap, origCap: cap };
    const bwd: P2FlowEdge = { to: u, rev: this.adj[u].length, cap: 0, origCap: 0 };
    this.adj[u].push(fwd);
    this.adj[v].push(bwd);
  }

  /** Add an undirected capacity edge `u <-> v` (two symmetric residual edges). */
  addUndirectedEdge(u: number, v: number, cap: number): void {
    const fwd: P2FlowEdge = { to: v, rev: this.adj[v].length, cap, origCap: cap };
    const bwd: P2FlowEdge = { to: u, rev: this.adj[u].length, cap, origCap: cap };
    this.adj[u].push(fwd);
    this.adj[v].push(bwd);
  }

  /** Compute maximum flow from `s` to `t` (optionally capped at `limit`). */
  maxFlow(s: number, t: number, limit = Infinity): number {
    if (s === t) return 0;
    const n = this.n;
    const level = new Int32Array(n);
    const iter = new Int32Array(n);
    const queue = new Int32Array(n);
    let flow = 0;

    const bfsLevel = (): boolean => {
      level.fill(-1);
      level[s] = 0;
      let head = 0;
      let tail = 0;
      queue[tail++] = s;
      while (head < tail) {
        const u = queue[head++];
        const edges = this.adj[u];
        for (let i = 0; i < edges.length; i++) {
          const e = edges[i];
          if (e.cap > 1e-12 && level[e.to] < 0) {
            level[e.to] = level[u] + 1;
            queue[tail++] = e.to;
          }
        }
      }
      return level[t] >= 0;
    };

    const dfsPush = (u: number, pushed: number): number => {
      if (u === t) return pushed;
      const edges = this.adj[u];
      for (; iter[u] < edges.length; iter[u]++) {
        const e = edges[iter[u]];
        if (e.cap > 1e-12 && level[e.to] === level[u] + 1) {
          const d = dfsPush(e.to, Math.min(pushed, e.cap));
          if (d > 1e-12) {
            e.cap -= d;
            this.adj[e.to][e.rev].cap += d;
            return d;
          }
        }
      }
      return 0;
    };

    while (flow < limit && bfsLevel()) {
      iter.fill(0);
      while (flow < limit) {
        const pushed = dfsPush(s, limit - flow);
        if (pushed <= 1e-12) break;
        flow += pushed;
      }
    }
    return flow;
  }

  /** Return a boolean mask of vertices reachable from `s` in the current residual graph. */
  reachableFrom(s: number): Uint8Array {
    const seen = new Uint8Array(this.n);
    const queue = new Int32Array(this.n);
    seen[s] = 1;
    let head = 0;
    let tail = 0;
    queue[tail++] = s;
    while (head < tail) {
      const u = queue[head++];
      const edges = this.adj[u];
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        if (e.cap > 1e-12 && !seen[e.to]) {
          seen[e.to] = 1;
          queue[tail++] = e.to;
        }
      }
    }
    return seen;
  }
}

/** Edge of a Gomory-Hu cut tree. */
export interface P2GomoryHuEdge {
  /** First endpoint. */
  readonly u: number;
  /** Second endpoint. */
  readonly v: number;
  /** Minimum `u-v` cut value in the original undirected graph. */
  readonly weight: number;
}

/**
 * Construct a Gomory-Hu cut tree for an undirected non-negative weighted/unit-capacity
 * graph in `n - 1` max-flow calls (`parent[i]` and `cutVal[i]` for `i = 1..n-1`).
 */
export function p2GomoryHuTree(
  n: number,
  undirectedEdges: readonly { readonly u: number; readonly v: number; readonly cap: number }[]
): P2GomoryHuEdge[] {
  if (n <= 1) return [];
  const parent = new Int32Array(n).fill(0);
  const weight = new Float64Array(n);

  for (let s = 1; s < n; s++) {
    const t = parent[s];
    const net = new P2DinicNetwork(n);
    for (let i = 0; i < undirectedEdges.length; i++) {
      const e = undirectedEdges[i];
      if (e.u !== e.v && e.cap > 0) {
        net.addUndirectedEdge(e.u, e.v, e.cap);
      }
    }
    const flow = net.maxFlow(s, t);
    weight[s] = flow;
    const reach = net.reachableFrom(s);
    for (let i = s + 1; i < n; i++) {
      if (parent[i] === t && reach[i]) {
        parent[i] = s;
      }
    }
  }

  const treeEdges: P2GomoryHuEdge[] = [];
  for (let i = 1; i < n; i++) {
    treeEdges.push({ u: i, v: parent[i], weight: weight[i] });
  }
  return treeEdges;
}
