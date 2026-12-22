/**
 * Deterministic graph constructors and neighborhood/expression generators for `#1660`:
 * `EdgeTaggedGraph`, `GridGraph`, `HararyGraph`, `HypercubeGraph`, `KnightTourGraph`,
 * `KirchhoffGraph`, `IncidenceGraph`, `IncidenceList`, and `ExpressionGraph`.
 *
 * @packageDocumentation
 */
import type { NativeMatrixInput } from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { assertAllocSize } from '../../shared/limits.js';
import {
  p2AssertFinite,
  p2AssertIntInRange,
  p2CreateGraph,
  p2ExtractRectMatrix,
  p2NormalizeGraph,
  p2ReadEdgeTag,
  p2ResolveVertex,
  p2SimpleAdjLists,
  type GraphP2Edge,
  type GraphP2EdgeSpec,
  type GraphP2Input,
  type GraphP2Node,
  type GraphP2Object,
  type GraphP2VertexRef,
} from './p2-core.js';

/** Options shared by deterministic graph constructors in `#1660`. */
export interface GraphP2GeneratorOptions {
  /** Create a directed graph (default `false`). */
  readonly directed?: boolean;
  /** Wrap grid boundaries periodically (torus) in {@link gridGraph} (default `false`). */
  readonly periodic?: boolean;
}

/** Options for {@link edgeTaggedGraph}. */
export interface EdgeTaggedGraphOptions {
  /** Whether edges are directed (default `false`). */
  readonly directed?: boolean;
  /** Optional explicit vertex count or vertex list (extends vertices beyond edge endpoints). */
  readonly vertices?: number | readonly GraphP2VertexRef[];
}

/** Options for {@link incidenceGraph}. */
export interface IncidenceGraphOptions {
  /** Force directed or undirected interpretation (default: auto-detect negative entries -> directed). */
  readonly directed?: boolean;
  /** Sign convention for directed incidence matrices: `'wolfram'` (`-1` source, `+1` target, default) or `'standard'` (`+1` source, `-1` target). */
  readonly convention?: 'wolfram' | 'standard';
}

/** Options for {@link kirchhoffGraph}. */
export interface KirchhoffGraphOptions {
  /** Preserve non-unit off-diagonal weights instead of expanding integer multiplicities (default `true`). */
  readonly weighted?: boolean;
}

/**
 * Construct an edge-tagged graph (supporting parallel multiedges distinguished by tags),
 * matching Wolfram `EdgeTaggedGraph[edges]` and `EdgeTaggedGraph[vertices, edges]`.
 *
 * @param edgesOrVertices - Edge specs `[u, v, tag]` / `{ from, to, tag, weight? }` or vertex list/count.
 * @param edgesOrOptions - Edge specs (when 1st arg is vertex list/count) or {@link EdgeTaggedGraphOptions}.
 * @param options - Optional {@link EdgeTaggedGraphOptions}.
 * @returns Immutable edge-tagged {@link GraphP2Object} (`annotations.edgeTagged = true`).
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if vertex indices are invalid or weights are non-finite.
 */
export function edgeTaggedGraph(
  edgesOrVertices: readonly GraphP2EdgeSpec[] | number | readonly GraphP2VertexRef[],
  edgesOrOptions?: readonly GraphP2EdgeSpec[] | EdgeTaggedGraphOptions,
  options: EdgeTaggedGraphOptions = {}
): GraphP2Object {
  let rawVertices: number | readonly GraphP2VertexRef[] | undefined;
  let rawEdges: readonly GraphP2EdgeSpec[];
  let opts: EdgeTaggedGraphOptions;

  if (typeof edgesOrVertices === 'number') {
    rawVertices = p2AssertIntInRange(
      'edgeTaggedGraph',
      'vertexCount',
      edgesOrVertices,
      0,
      1_000_000
    );
    if (!Array.isArray(edgesOrOptions)) {
      throw new TypeError(
        'edgeTaggedGraph: edges array required when first argument is vertex count'
      );
    }
    rawEdges = edgesOrOptions;
    opts = options;
  } else if (Array.isArray(edgesOrOptions)) {
    if (!Array.isArray(edgesOrVertices)) {
      throw new TypeError('edgeTaggedGraph: vertices must be an array or integer count');
    }
    rawVertices = edgesOrVertices as readonly GraphP2VertexRef[];
    rawEdges = edgesOrOptions;
    opts = options;
  } else {
    if (!Array.isArray(edgesOrVertices)) {
      throw new TypeError('edgeTaggedGraph: edges must be an array');
    }
    rawEdges = edgesOrVertices as readonly GraphP2EdgeSpec[];
    opts = (edgesOrOptions ?? {}) as EdgeTaggedGraphOptions;
    rawVertices = opts.vertices;
  }

  const directed = opts.directed ?? false;

  // Build vertex index map (supports numeric 0..n-1 or named vertices).
  const nameToId = new Map<string, number>();
  const nodes: GraphP2Node[] = [];
  const ensureVertex = (ref: unknown, label: string): number => {
    if (typeof ref === 'number') {
      const idx = p2AssertIntInRange('edgeTaggedGraph', label, ref, 0, 1_000_000);
      while (nodes.length <= idx) nodes.push({ id: nodes.length });
      return idx;
    }
    if (typeof ref === 'string') {
      const existing = nameToId.get(ref);
      if (existing !== undefined) return existing;
      const id = nodes.length;
      nameToId.set(ref, id);
      nodes.push({ id, name: ref });
      return id;
    }
    throw new TypeError(`edgeTaggedGraph: ${label} must be an integer or string`);
  };

  if (typeof rawVertices === 'number') {
    for (let i = 0; i < rawVertices; i++) nodes.push({ id: i });
  } else if (Array.isArray(rawVertices)) {
    for (let i = 0; i < rawVertices.length; i++) {
      ensureVertex(rawVertices[i], `vertices[${i}]`);
    }
  }

  const pairTagCount = new Map<string, number>();
  const edges: GraphP2Edge[] = [];
  let weighted = false;

  for (let i = 0; i < rawEdges.length; i++) {
    const raw: unknown = rawEdges[i];
    let u: number;
    let v: number;
    let tag: string | number | undefined;
    let weight = 1;
    let capacity: number | undefined;
    let attributes: Readonly<Record<string, unknown>> | undefined;

    if (Array.isArray(raw)) {
      if (raw.length !== 2 && raw.length !== 3) {
        throw new RangeError(`edgeTaggedGraph: edge[${i}] must have 2 or 3 elements`);
      }
      u = ensureVertex(raw[0], `edges[${i}][0]`);
      v = ensureVertex(raw[1], `edges[${i}][1]`);
      if (raw.length === 3) {
        if (typeof raw[2] !== 'string' && typeof raw[2] !== 'number') {
          throw new TypeError(`edgeTaggedGraph: edges[${i}][2] tag must be string or number`);
        }
        tag = raw[2];
      }
    } else if (typeof raw === 'object' && raw !== null) {
      const rec = raw as Record<string, unknown>;
      u = ensureVertex(rec.from, `edges[${i}].from`);
      v = ensureVertex(rec.to, `edges[${i}].to`);
      if (rec.tag !== undefined) {
        if (typeof rec.tag !== 'string' && typeof rec.tag !== 'number') {
          throw new TypeError(`edgeTaggedGraph: edges[${i}].tag must be string or number`);
        }
        tag = rec.tag;
      }
      if (rec.weight !== undefined) {
        weight = p2AssertFinite('edgeTaggedGraph', `edges[${i}].weight`, rec.weight);
        if (weight !== 1) weighted = true;
      }
      if (rec.capacity !== undefined) {
        capacity = p2AssertFinite('edgeTaggedGraph', `edges[${i}].capacity`, rec.capacity);
      }
      if (
        typeof rec.attributes === 'object' &&
        rec.attributes !== null &&
        !Array.isArray(rec.attributes)
      ) {
        attributes = rec.attributes as Readonly<Record<string, unknown>>;
      }
    } else {
      throw new TypeError(`edgeTaggedGraph: edges[${i}] must be a tuple or object`);
    }

    if (tag === undefined) {
      const a = !directed && u > v ? v : u;
      const b = !directed && u > v ? u : v;
      const key = `${a}:${b}`;
      const next = (pairTagCount.get(key) ?? 0) + 1;
      pairTagCount.set(key, next);
      tag = next;
    }

    edges.push({
      from: u,
      to: v,
      weight,
      ...(capacity !== undefined ? { capacity } : {}),
      tag,
      attributes: { ...(attributes ?? {}), tag },
    });
  }

  return p2CreateGraph(nodes, edges, directed, {
    edgeTagged: true,
    ...(weighted ? { edgeWeighted: true } : {}),
  });
}

/**
 * Construct a `d`-dimensional grid graph (Cartesian product of path graphs `P_{n_1} □ ... □ P_{n_d}`),
 * matching Wolfram `GridGraph[{n1, n2, ...}]`.
 *
 * @param dims - Array of positive dimension extents `[n1, n2, ...]`.
 * @param options - Optional `{ directed?, periodic? }`.
 * @returns Immutable {@link GraphP2Object}.
 * @throws TypeError if `dims` is not an array of integers.
 * @throws RangeError if `dims` is empty, any extent `< 1`, or vertex count exceeds allocation limits.
 */
export function gridGraph(
  dims: readonly number[],
  options: GraphP2GeneratorOptions = {}
): GraphP2Object {
  if (!Array.isArray(dims)) {
    throw new TypeError('gridGraph: dims must be an array of positive integers');
  }
  if (dims.length === 0) {
    throw new RangeError('gridGraph: dims must not be empty');
  }
  const parsed = dims.map((d, i) => p2AssertIntInRange('gridGraph', `dims[${i}]`, d, 1, 100_000));
  assertAllocSize('gridGraph', parsed);

  const d = parsed.length;
  const strides = new Array<number>(d);
  let total = 1;
  for (let i = d - 1; i >= 0; i--) {
    strides[i] = total;
    total *= parsed[i];
  }
  if (total > 100_000) {
    throw new RangeError(
      `gridGraph: vertex count (${total}) exceeds maximum supported size (100000)`
    );
  }

  const directed = options.directed ?? false;
  const periodic = options.periodic ?? false;
  const nodes: GraphP2Node[] = Array.from({ length: total }, (_, id) => ({ id }));
  const edges: GraphP2Edge[] = [];

  for (let idx = 0; idx < total; idx++) {
    for (let axis = 0; axis < d; axis++) {
      const extent = parsed[axis];
      if (extent <= 1) continue;
      const coord = Math.floor(idx / strides[axis]) % extent;
      if (coord + 1 < extent) {
        edges.push({ from: idx, to: idx + strides[axis], weight: 1 });
      } else if (periodic && extent > 2) {
        edges.push({ from: idx, to: idx - (extent - 1) * strides[axis], weight: 1 });
      }
    }
  }

  return p2CreateGraph(nodes, edges, directed, { gridDims: parsed });
}

/**
 * Construct the Harary `k`-connected graph `H_{k, n}` on `n` vertices with the minimum
 * possible number of edges `ceil(k * n / 2)`, matching Wolfram `HararyGraph[k, n]`.
 *
 * Implements Harary's exact 1962 construction across all parity cases:
 * - `k = 0`: empty graph on `n` vertices.
 * - `k = 1`: `ceil(n / 2)` edges covering all vertices (or path/star if `k=1, n>=2`? Harary `H_{1,n}` is a minimum 1-connected graph? Wait: `H_{k,n}` for `k >= 2` is standard circulant; for `k = 1`, `P_n` has `n - 1` edges, which is minimum 1-connected!).
 * - `k >= 2` even (`k = 2r`): circulant connecting each `i` to `i ± 1, ..., i ± r (mod n)`.
 * - `k >= 3` odd, `n` even (`k = 2r + 1`): `H_{2r, n}` plus all `n/2` diameters `(i, i + n/2)`.
 * - `k >= 3` odd, `n` odd (`k = 2r + 1`): `H_{2r, n}` plus `(0, (n-1)/2)`, `(0, (n+1)/2)`, and `(i, i + (n+1)/2)` for `i = 1..(n-3)/2`.
 *
 * @param k - Target vertex connectivity (`0 <= k < n`).
 * @param n - Number of vertices (`n >= 1`, `k < n`).
 * @param options - Optional `{ directed? }`.
 * @returns Immutable {@link GraphP2Object}.
 * @throws TypeError if `k` or `n` is not a number.
 * @throws RangeError if `k < 0`, `n < 1`, `k >= n`, or `n` exceeds size limits.
 */
export function hararyGraph(
  k: number,
  n: number,
  options: GraphP2GeneratorOptions = {}
): GraphP2Object {
  const kk = p2AssertIntInRange('hararyGraph', 'k', k, 0, 10_000);
  const nn = p2AssertIntInRange('hararyGraph', 'n', n, 1, 10_000);
  if (kk >= nn) {
    throw new RangeError(`hararyGraph: k (${kk}) must be strictly less than n (${nn})`);
  }

  const directed = options.directed ?? false;
  const nodes: GraphP2Node[] = Array.from({ length: nn }, (_, id) => ({ id }));
  const seen = new Set<string>();
  const edges: GraphP2Edge[] = [];

  const addEdge = (u: number, v: number): void => {
    if (u === v) return;
    const a = u < v ? u : v;
    const b = u < v ? v : u;
    const key = `${a}:${b}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push({ from: a, to: b, weight: 1 });
  };

  if (kk === 0) {
    return p2CreateGraph(nodes, edges, directed);
  }
  if (kk === 1) {
    for (let i = 0; i < nn - 1; i++) addEdge(i, i + 1);
    return p2CreateGraph(nodes, edges, directed);
  }

  const r = Math.floor(kk / 2);
  for (let i = 0; i < nn; i++) {
    for (let step = 1; step <= r; step++) {
      addEdge(i, (i + step) % nn);
    }
  }

  if (kk % 2 === 1) {
    if (nn % 2 === 0) {
      const half = nn / 2;
      for (let i = 0; i < half; i++) {
        addEdge(i, i + half);
      }
    } else {
      const halfFloor = (nn - 1) / 2;
      const halfCeil = (nn + 1) / 2;
      addEdge(0, halfFloor);
      addEdge(0, halfCeil);
      for (let i = 1; i < halfFloor; i++) {
        addEdge(i, i + halfCeil);
      }
    }
  }

  return p2CreateGraph(nodes, edges, directed);
}

/**
 * Construct the `n`-dimensional hypercube graph `Q_n` (`2^n` vertices, `n * 2^{n-1}` edges),
 * matching Wolfram `HypercubeGraph[n]`.
 *
 * Vertices `0..2^n - 1` are adjacent iff their binary representations differ in exactly 1 bit.
 *
 * @param n - Hypercube dimension (`0 <= n <= 16`).
 * @param options - Optional `{ directed? }`.
 * @returns Immutable {@link GraphP2Object}.
 * @throws TypeError if `n` is not a number.
 * @throws RangeError if `n < 0` or `n > 16` (DoS guard).
 */
export function hypercubeGraph(n: number, options: GraphP2GeneratorOptions = {}): GraphP2Object {
  const dim = p2AssertIntInRange('hypercubeGraph', 'n', n, 0, 16);
  const numV = 1 << dim;
  const directed = options.directed ?? false;
  const nodes: GraphP2Node[] = Array.from({ length: numV }, (_, id) => ({ id }));
  const edges: GraphP2Edge[] = [];

  for (let u = 0; u < numV; u++) {
    for (let bit = 0; bit < dim; bit++) {
      const v = u ^ (1 << bit);
      if (u < v) {
        edges.push({ from: u, to: v, weight: 1 });
      }
    }
  }
  return p2CreateGraph(nodes, edges, directed);
}

/**
 * Construct the knight's tour graph on an `m x n` chessboard (squares `0..m*n - 1`,
 * row-major `r * n + c`), matching Wolfram `KnightTourGraph[m, n]`.
 *
 * @param m - Number of board rows (`>= 1`).
 * @param n - Number of board columns (defaults to `m`).
 * @param options - Optional `{ directed? }`.
 * @returns Immutable {@link GraphP2Object}.
 * @throws TypeError if `m` or `n` is not a number.
 * @throws RangeError if `m < 1`, `n < 1`, or `m * n > 100000`.
 */
export function knightTourGraph(
  m: number,
  n: number = m,
  options: GraphP2GeneratorOptions = {}
): GraphP2Object {
  const rows = p2AssertIntInRange('knightTourGraph', 'm', m, 1, 10_000);
  const cols = p2AssertIntInRange('knightTourGraph', 'n', n, 1, 10_000);
  assertAllocSize('knightTourGraph', [rows, cols]);
  const total = rows * cols;
  if (total > 100_000) {
    throw new RangeError(`knightTourGraph: board size ${rows}x${cols} exceeds limit (100000)`);
  }

  const directed = options.directed ?? false;
  const nodes: GraphP2Node[] = Array.from({ length: total }, (_, id) => ({ id }));
  const edges: GraphP2Edge[] = [];
  const moves: readonly [number, number][] = [
    [1, 2],
    [2, 1],
    [2, -1],
    [1, -2],
  ];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const u = r * cols + c;
      for (let k = 0; k < moves.length; k++) {
        const nr = r + moves[k][0];
        const nc = c + moves[k][1];
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
          edges.push({ from: u, to: nr * cols + nc, weight: 1 });
        }
      }
    }
  }
  return p2CreateGraph(nodes, edges, directed);
}

/**
 * Construct a graph from its Kirchhoff / Laplacian matrix `L`, matching Wolfram `KirchhoffGraph[mat]`.
 *
 * Off-diagonal entries `L[i][j] < 0` produce edges `(i, j)` with weight `-L[i][j]`
 * (or `-L[i][j]` parallel unit edges when `weighted: false` and entries are negative integers).
 * Symmetric `L` produces an undirected graph; asymmetric `L` produces a directed graph.
 *
 * @param laplacian - Square `n x n` Kirchhoff / Laplacian matrix.
 * @param options - Optional `{ weighted? }` (default `true`).
 * @returns Immutable {@link GraphP2Object}.
 * @throws TypeError if `laplacian` is not a numeric matrix.
 * @throws RangeError if `laplacian` is non-square or has positive off-diagonal entries.
 */
export function kirchhoffGraph(
  laplacian: NativeMatrixInput<number[][]>,
  options: KirchhoffGraphOptions = {}
): GraphP2Object {
  const mat = p2ExtractRectMatrix('kirchhoffGraph', laplacian, false);
  const n = mat.length;
  if (n > 0 && mat[0].length !== n) {
    throw new RangeError(`kirchhoffGraph: Laplacian must be square (got ${n}x${mat[0].length})`);
  }
  const weighted = options.weighted ?? true;
  let symmetric = true;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i !== j && mat[i][j] > 0) {
        throw new RangeError(
          `kirchhoffGraph: off-diagonal entry [${i}][${j}] must be <= 0 (got ${mat[i][j]})`
        );
      }
      if (mat[i][j] !== mat[j][i]) symmetric = false;
    }
  }

  const nodes: GraphP2Node[] = Array.from({ length: n }, (_, id) => ({ id }));
  const edges: GraphP2Edge[] = [];
  let hasNonUnitWeight = false;

  if (symmetric) {
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const w = -mat[i][j];
        if (w <= 0) continue;
        if (!weighted && Number.isSafeInteger(w)) {
          for (let k = 0; k < w; k++) edges.push({ from: i, to: j, weight: 1 });
        } else {
          if (w !== 1) hasNonUnitWeight = true;
          edges.push({ from: i, to: j, weight: w });
        }
      }
    }
  } else {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const w = -mat[i][j];
        if (w <= 0) continue;
        if (!weighted && Number.isSafeInteger(w)) {
          for (let k = 0; k < w; k++) edges.push({ from: i, to: j, weight: 1 });
        } else {
          if (w !== 1) hasNonUnitWeight = true;
          edges.push({ from: i, to: j, weight: w });
        }
      }
    }
  }

  return p2CreateGraph(nodes, edges, !symmetric, hasNonUnitWeight ? { edgeWeighted: true } : {});
}

/**
 * Construct a graph from a vertex-by-edge incidence matrix `B` (`n x m`), matching
 * Wolfram `IncidenceGraph[mat]`.
 *
 * - Undirected column: two `+1` entries at rows `u, v` (edge `(u, v)`) or one `+2` entry at row `u` (self-loop `(u, u)`).
 * - Directed column (Wolfram convention, default): `-1` at source `u` and `+1` at target `v` (or single `0` column? No — self-loops use `+2`).
 *   Pass `{ convention: 'standard' }` for `+1` source / `-1` target.
 *
 * @param incidenceMat - `n x m` vertex-by-edge incidence matrix.
 * @param options - Optional `{ directed?, convention? }`.
 * @returns Immutable {@link GraphP2Object}.
 * @throws TypeError if `incidenceMat` is not a numeric matrix.
 * @throws RangeError if any column does not represent a valid edge.
 */
export function incidenceGraph(
  incidenceMat: NativeMatrixInput<number[][]>,
  options: IncidenceGraphOptions = {}
): GraphP2Object {
  const mat = p2ExtractRectMatrix('incidenceGraph', incidenceMat, false);
  const n = mat.length;
  const m = n === 0 ? 0 : mat[0].length;
  const convention = options.convention ?? 'wolfram';

  let hasNegative = false;
  for (let i = 0; i < n && !hasNegative; i++) {
    for (let j = 0; j < m; j++) {
      if (mat[i][j] < 0) {
        hasNegative = true;
        break;
      }
    }
  }
  const directed = options.directed ?? hasNegative;
  const nodes: GraphP2Node[] = Array.from({ length: n }, (_, id) => ({ id }));
  const edges: GraphP2Edge[] = [];

  for (let c = 0; c < m; c++) {
    const pos: number[] = [];
    const neg: number[] = [];
    let loopRow = -1;
    for (let r = 0; r < n; r++) {
      const v = mat[r][c];
      if (v === 0) continue;
      if (v === 2) {
        if (loopRow !== -1) {
          throw new RangeError(`incidenceGraph: column ${c} has multiple +2 loop entries`);
        }
        loopRow = r;
      } else if (v === 1) {
        pos.push(r);
      } else if (v === -1) {
        neg.push(r);
      } else {
        throw new RangeError(
          `incidenceGraph: column ${c} entry [${r}][${c}] must be in {-1, 0, 1, 2} (got ${v})`
        );
      }
    }

    if (loopRow !== -1) {
      if (pos.length > 0 || neg.length > 0) {
        throw new RangeError(`incidenceGraph: column ${c} mixes loop entry +2 with other entries`);
      }
      edges.push({ from: loopRow, to: loopRow, weight: 1 });
    } else if (directed) {
      if (pos.length === 1 && neg.length === 1) {
        const from = convention === 'wolfram' ? neg[0] : pos[0];
        const to = convention === 'wolfram' ? pos[0] : neg[0];
        edges.push({ from, to, weight: 1 });
      } else {
        throw new RangeError(
          `incidenceGraph: directed column ${c} must have exactly one +1 and one -1 (or one +2 self-loop)`
        );
      }
    } else {
      if (neg.length > 0 || pos.length !== 2) {
        throw new RangeError(
          `incidenceGraph: undirected column ${c} must have exactly two +1 entries (or one +2 self-loop)`
        );
      }
      edges.push({ from: pos[0], to: pos[1], weight: 1 });
    }
  }

  return p2CreateGraph(nodes, edges, directed);
}

/**
 * Return the list of edges within graph distance `d` (default `1`) of `vertex` (or set of vertices),
 * matching Wolfram `IncidenceList[g, v, d?]`.
 *
 * - `d = 1`: all edges directly incident to `vertex` (or any vertex in `vertices`).
 * - `d > 1`: all edges whose endpoints are both reached within `d` hops (or incident to any vertex at distance `< d`).
 *
 * @param input - Graph object or square adjacency matrix.
 * @param vertexOrSet - Single vertex index/name or array of vertices.
 * @param d - Hop radius (positive integer, default `1`).
 * @returns Array of edge tuples `[u, v]` (or `[u, v, tag]` when edge-tagged).
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if vertex is out of bounds or `d < 1`.
 */
export function incidenceList(
  input: GraphP2Input,
  vertexOrSet: GraphP2VertexRef | readonly GraphP2VertexRef[],
  d = 1
): Array<[number, number] | [number, number, string | number]> {
  const g = p2NormalizeGraph('incidenceList', input);
  const radius = p2AssertIntInRange('incidenceList', 'd', d, 1, g.n + 1);
  const seeds = Array.isArray(vertexOrSet)
    ? vertexOrSet.map((v, i) => p2ResolveVertex('incidenceList', g, v, `vertices[${i}]`))
    : [p2ResolveVertex('incidenceList', g, vertexOrSet, 'vertex')];

  const dist = new Int32Array(g.n).fill(-1);
  const queue = new Int32Array(g.n);
  let head = 0;
  let tail = 0;
  for (let i = 0; i < seeds.length; i++) {
    const s = seeds[i];
    if (dist[s] === -1) {
      dist[s] = 0;
      queue[tail++] = s;
    }
  }

  const adj = p2SimpleAdjLists(g, true);
  while (head < tail) {
    const u = queue[head++];
    if (dist[u] >= radius - 1) continue;
    for (const v of adj[u]) {
      if (dist[v] === -1) {
        dist[v] = dist[u] + 1;
        queue[tail++] = v;
      }
    }
  }

  const tagged =
    g.annotations.edgeTagged === true || g.edges.some((e) => p2ReadEdgeTag(e) !== undefined);
  const out: Array<[number, number] | [number, number, string | number]> = [];
  for (let i = 0; i < g.edges.length; i++) {
    const e = g.edges[i];
    const du = dist[e.from];
    const dv = dist[e.to];
    if ((du !== -1 && du < radius) || (dv !== -1 && dv < radius)) {
      const tag = p2ReadEdgeTag(e);
      out.push(tagged && tag !== undefined ? [e.from, e.to, tag] : [e.from, e.to]);
    }
  }
  return out;
}

/** Internal AST node parsed from a mathematical expression string or S-expression tree. */
interface P2ExprTreeNode {
  readonly label: string;
  readonly children: readonly P2ExprTreeNode[];
}

/** Tokenize a mathematical expression string into identifiers, numbers, operators, and punctuation. */
function p2TokenizeExpr(source: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  const len = source.length;
  while (i < len) {
    const ch = source[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i++;
      continue;
    }
    if (
      ch === '(' ||
      ch === ')' ||
      ch === ',' ||
      ch === '+' ||
      ch === '-' ||
      ch === '*' ||
      ch === '/' ||
      ch === '^'
    ) {
      tokens.push(ch);
      i++;
      continue;
    }
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let j = i;
      while (j < len && ((source[j] >= '0' && source[j] <= '9') || source[j] === '.')) j++;
      if (j < len && (source[j] === 'e' || source[j] === 'E')) {
        j++;
        if (j < len && (source[j] === '+' || source[j] === '-')) j++;
        while (j < len && source[j] >= '0' && source[j] <= '9') j++;
      }
      tokens.push(source.slice(i, j));
      i = j;
      continue;
    }
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_') {
      let j = i;
      while (
        j < len &&
        ((source[j] >= 'a' && source[j] <= 'z') ||
          (source[j] >= 'A' && source[j] <= 'Z') ||
          (source[j] >= '0' && source[j] <= '9') ||
          source[j] === '_')
      ) {
        j++;
      }
      tokens.push(source.slice(i, j));
      i = j;
      continue;
    }
    throw new RangeError(`expressionGraph: unexpected character '${ch}' at position ${i}`);
  }
  return tokens;
}

/** Parse a mathematical expression string into a {@link P2ExprTreeNode}. */
function p2ParseExprString(source: string): P2ExprTreeNode {
  const tokens = p2TokenizeExpr(source);
  if (tokens.length === 0) {
    throw new RangeError('expressionGraph: expression string must not be empty');
  }
  let pos = 0;

  const parseAdd = (): P2ExprTreeNode => {
    let left = parseMul();
    while (pos < tokens.length && (tokens[pos] === '+' || tokens[pos] === '-')) {
      const op = tokens[pos++];
      const right = parseMul();
      left = { label: op === '+' ? 'Plus' : 'Subtract', children: [left, right] };
    }
    return left;
  };

  const parseMul = (): P2ExprTreeNode => {
    let left = parsePow();
    while (pos < tokens.length && (tokens[pos] === '*' || tokens[pos] === '/')) {
      const op = tokens[pos++];
      const right = parsePow();
      left = { label: op === '*' ? 'Times' : 'Divide', children: [left, right] };
    }
    return left;
  };

  const parsePow = (): P2ExprTreeNode => {
    const base = parseUnary();
    if (pos < tokens.length && tokens[pos] === '^') {
      pos++;
      const exp = parsePow();
      return { label: 'Power', children: [base, exp] };
    }
    return base;
  };

  const parseUnary = (): P2ExprTreeNode => {
    if (pos < tokens.length && (tokens[pos] === '-' || tokens[pos] === '+')) {
      const op = tokens[pos++];
      const operand = parseUnary();
      return op === '-' ? { label: 'Negate', children: [operand] } : operand;
    }
    return parsePrimary();
  };

  const parsePrimary = (): P2ExprTreeNode => {
    if (pos >= tokens.length) {
      throw new RangeError('expressionGraph: unexpected end of expression');
    }
    const tok = tokens[pos++];
    if (tok === '(') {
      const inner = parseAdd();
      if (tokens[pos] !== ')') {
        throw new RangeError('expressionGraph: missing closing parenthesis');
      }
      pos++;
      return inner;
    }
    if (pos < tokens.length && tokens[pos] === '(') {
      pos++; // consume '('
      const args: P2ExprTreeNode[] = [];
      if (pos < tokens.length && tokens[pos] !== ')') {
        args.push(parseAdd());
        while (pos < tokens.length && tokens[pos] === ',') {
          pos++;
          args.push(parseAdd());
        }
      }
      if (tokens[pos] !== ')') {
        throw new RangeError(`expressionGraph: missing ')' after arguments to '${tok}'`);
      }
      pos++;
      return { label: tok, children: args };
    }
    return { label: tok, children: [] };
  };

  const tree = parseAdd();
  if (pos !== tokens.length) {
    throw new RangeError(`expressionGraph: unexpected token '${tokens[pos]}'`);
  }
  return tree;
}

/** Convert an arbitrary nested expression (AST object, S-expr array `[head, ...args]`, or scalar) into a tree. */
function p2ConvertExprInput(expr: unknown, depth = 0): P2ExprTreeNode {
  if (depth > 256) {
    throw new RangeError('expressionGraph: expression nesting exceeds maximum depth (256)');
  }
  if (typeof expr === 'string') {
    return p2ParseExprString(expr);
  }
  if (typeof expr === 'number' || typeof expr === 'boolean' || typeof expr === 'bigint') {
    return { label: String(expr), children: [] };
  }
  if (Array.isArray(expr)) {
    if (expr.length === 0) return { label: 'List', children: [] };
    const head = expr[0];
    if (typeof head === 'string') {
      return {
        label: head,
        children: expr.slice(1).map((c) => p2ConvertExprInput(c, depth + 1)),
      };
    }
    return {
      label: 'List',
      children: expr.map((c) => p2ConvertExprInput(c, depth + 1)),
    };
  }
  if (typeof expr === 'object' && expr !== null) {
    const rec = expr as Record<string, unknown>;
    if ('content' in rec && rec.content !== undefined) {
      return p2ConvertExprInput(rec.content, depth + 1);
    }
    if (Array.isArray(rec.args)) {
      const head =
        typeof rec.op === 'string'
          ? rec.op
          : typeof rec.fn === 'string'
            ? rec.fn
            : typeof rec.fn === 'object' &&
                rec.fn !== null &&
                typeof (rec.fn as Record<string, unknown>).name === 'string'
              ? ((rec.fn as Record<string, unknown>).name as string)
              : typeof rec.head === 'string'
                ? rec.head
                : typeof rec.type === 'string'
                  ? rec.type
                  : 'Apply';
      return {
        label: head,
        children: rec.args.map((c) => p2ConvertExprInput(c, depth + 1)),
      };
    }
    if (typeof rec.name === 'string') {
      return { label: rec.name, children: [] };
    }
    if (
      'value' in rec &&
      (typeof rec.value === 'number' ||
        typeof rec.value === 'string' ||
        typeof rec.value === 'boolean')
    ) {
      return { label: String(rec.value), children: [] };
    }
    if (typeof rec.label === 'string' && Array.isArray(rec.children)) {
      return {
        label: rec.label,
        children: rec.children.map((c) => p2ConvertExprInput(c, depth + 1)),
      };
    }
    const keys = Object.keys(rec);
    return {
      label: 'Object',
      children: keys.map((k) => ({
        label: k,
        children: [p2ConvertExprInput(rec[k], depth + 1)],
      })),
    };
  }
  throw new TypeError('expressionGraph: unsupported expression type');
}

/**
 * Build the directed rooted tree graph representing the structure of an expression
 * (mathematical expression string, S-expression array `['Plus', 'x', ['Times', 2, 'y']]`,
 * or MathTS AST node), matching Wolfram `ExpressionGraph[expr]`.
 *
 * Each node stores its head/symbol/literal in `node.name` and `node.attributes.label`,
 * with `annotations.root = 0`.
 *
 * @param expr - Expression string, S-expression array, MathTS AST node, or scalar literal.
 * @param options - Optional `{ directed? }` (default `true`, directed parent -> child edges).
 * @returns Immutable rooted tree {@link GraphP2Object}.
 * @throws TypeError if `expr` is `null`/`undefined` or unsupported.
 * @throws RangeError if expression string is malformed or exceeds depth limit.
 */
export function expressionGraph(
  expr: unknown,
  options: { readonly directed?: boolean } = {}
): GraphP2Object {
  if (expr === null || expr === undefined) {
    throw new TypeError('expressionGraph: expr must not be null or undefined');
  }
  const tree = p2ConvertExprInput(expr);
  const directed = options.directed ?? true;
  const nodes: GraphP2Node[] = [];
  const edges: GraphP2Edge[] = [];

  const visit = (node: P2ExprTreeNode): number => {
    const id = nodes.length;
    nodes.push({ id, name: node.label, attributes: { label: node.label } });
    for (let i = 0; i < node.children.length; i++) {
      const childId = visit(node.children[i]);
      edges.push({ from: id, to: childId, weight: 1 });
    }
    return id;
  };
  visit(tree);

  return p2CreateGraph(nodes, edges, directed, { root: 0, expressionTree: true });
}
