/**
 * Biconnected components, block-cut tree, fundamental cycle basis, dominator
 * trees, and rectangular linear assignment with unmatched cost (`matchPairs`) (#1659).
 *
 * @packageDocumentation
 */

import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { assertAllocSize } from '../../shared/limits.js';
import { Digraph, Graph } from './graph-object.js';
import { asGraphObject } from './graph-ops.js';
import {
  assertGraphFiniteNumber,
  extractSquareAdjacency,
  hasFiniteEdge,
  resolveNodeIndex,
  type GraphEdge,
  type GraphInput,
  type GraphNode,
  type GraphNodeRef,
} from './types.js';

// =============================================================================
// biconnectedComponents (MATLAB `biconncomp`) & bcTree (MATLAB `bctree`)
// =============================================================================

/** Descriptor for a single biconnected component (block). */
export interface BiconnectedComponent {
  /** Sorted vertex indices belonging to this block. */
  readonly vertices: number[];
  /** Undirected edge endpoint pairs `[u, v]` in this block. */
  readonly edges: Array<[number, number]>;
  /** 0-based indices into the input graph's edge list. */
  readonly edgeIndices: number[];
}

/** Result of {@link biconnectedComponents}. */
export interface BiconnectedComponentsResult {
  /** 0-based component index for each edge (`bins[e]`, aligned with `graph.edges`). */
  readonly bins: number[];
  /** Sorted articulation points (cut vertices) of the graph. */
  readonly cutVertices: number[];
  /** List of biconnected components (blocks). */
  readonly components: BiconnectedComponent[];
}

/**
 * Find the biconnected components (blocks) and articulation points (cut
 * vertices) of an undirected graph via Tarjan's DFS algorithm (MATLAB `biconncomp`).
 *
 * @param input - Graph object or square adjacency matrix (viewed as undirected)
 * @returns `{ bins, cutVertices, components }`
 */
export function biconnectedComponents(input: GraphInput): BiconnectedComponentsResult {
  const g = asGraphObject('biconnectedComponents', input);
  const n = g.nodes.length;
  const m = g.edges.length;

  interface UndirEdgeRef {
    readonly to: number;
    readonly edgeIdx: number;
  }
  const adj: UndirEdgeRef[][] = Array.from({ length: n }, () => []);
  const bins = new Array<number>(m).fill(-1);
  const components: BiconnectedComponent[] = [];

  for (let ei = 0; ei < m; ei++) {
    const e = g.edges[ei];
    if (e.from === e.to) {
      // Self-loop forms its own singleton biconnected component
      const compId = components.length;
      bins[ei] = compId;
      components.push({
        vertices: [e.from],
        edges: [[e.from, e.to]],
        edgeIndices: [ei],
      });
      continue;
    }
    adj[e.from].push({ to: e.to, edgeIdx: ei });
    adj[e.to].push({ to: e.from, edgeIdx: ei });
  }

  const disc = new Int32Array(n).fill(-1);
  const low = new Int32Array(n).fill(0);
  const parent = new Int32Array(n).fill(-1);
  const parentEdge = new Int32Array(n).fill(-1);
  const isCut = new Uint8Array(n);
  const edgeVisited = new Uint8Array(m);
  const edgeStack: number[] = [];
  let timer = 0;

  const popComponent = (stopEdgeIdx: number): void => {
    const compEdges: Array<[number, number]> = [];
    const compEdgeIndices: number[] = [];
    const vertSet = new Set<number>();
    const compId = components.length;

    while (edgeStack.length > 0) {
      const ei = edgeStack.pop()!;
      const e = g.edges[ei];
      bins[ei] = compId;
      compEdgeIndices.push(ei);
      compEdges.push([e.from, e.to]);
      vertSet.add(e.from);
      vertSet.add(e.to);
      if (ei === stopEdgeIdx) break;
    }
    components.push({
      vertices: [...vertSet].sort((a, b) => a - b),
      edges: compEdges,
      edgeIndices: compEdgeIndices.sort((a, b) => a - b),
    });
  };

  for (let start = 0; start < n; start++) {
    if (disc[start] !== -1) continue;

    // Iterative Tarjan biconnected DFS to avoid recursion-depth limits
    const stackNode: number[] = [start];
    const stackIter: number[] = [0];
    const rootChildCount = new Int32Array(n);
    disc[start] = timer;
    low[start] = timer;
    timer++;

    while (stackNode.length > 0) {
      const top = stackNode.length - 1;
      const u = stackNode[top];
      const iter = stackIter[top];
      const list = adj[u];

      if (iter < list.length) {
        stackIter[top] = iter + 1;
        const { to: v, edgeIdx } = list[iter];
        if (edgeIdx === parentEdge[u]) continue;

        if (disc[v] === -1) {
          parent[v] = u;
          parentEdge[v] = edgeIdx;
          rootChildCount[u]++;
          edgeVisited[edgeIdx] = 1;
          edgeStack.push(edgeIdx);
          disc[v] = timer;
          low[v] = timer;
          timer++;
          stackNode.push(v);
          stackIter.push(0);
        } else if (!edgeVisited[edgeIdx]) {
          // Back-edge (or parallel edge to already-visited vertex)
          edgeVisited[edgeIdx] = 1;
          edgeStack.push(edgeIdx);
          if (disc[v] < low[u]) low[u] = disc[v];
        }
      } else {
        stackNode.pop();
        stackIter.pop();
        const p = parent[u];
        if (p !== -1) {
          if (low[u] < low[p]) low[p] = low[u];
          if (
            (parent[p] === -1 && rootChildCount[p] > 1) ||
            (parent[p] !== -1 && low[u] >= disc[p])
          ) {
            isCut[p] = 1;
          }
          if (low[u] >= disc[p]) {
            popComponent(parentEdge[u]);
          }
        }
      }
    }
  }

  const cutVertices: number[] = [];
  for (let i = 0; i < n; i++) {
    if (isCut[i]) cutVertices.push(i);
  }

  return { bins, cutVertices, components };
}

/** Result of {@link bcTree}. */
export interface BlockCutTreeResult {
  /** Block-cut tree (forest for disconnected graphs) with cut-vertex nodes followed by block nodes. */
  readonly tree: Graph;
  /** Sorted cut vertices of the original graph. */
  readonly cutVertices: number[];
  /** Vertex lists for each biconnected component (block). */
  readonly blocks: number[][];
  /** Block index for each edge of the original graph (`bins`). */
  readonly edgeBlocks: number[];
}

/**
 * Construct the block-cut tree of an undirected graph (MATLAB `bctree`).
 *
 * Cut-vertex nodes occupy indices `0..cutVertices.length - 1` (`attributes.kind === 'cut'`)
 * and block nodes occupy indices `cutVertices.length..cutVertices.length + blocks.length - 1`
 * (`attributes.kind === 'block'`). An edge connects a cut vertex to each block containing it.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `{ tree, cutVertices, blocks, edgeBlocks }`
 */
export function bcTree(input: GraphInput): BlockCutTreeResult {
  const { bins, cutVertices, components } = biconnectedComponents(input);
  const blocks = components.map((c) => c.vertices);
  const cutMap = new Map<number, number>();
  const nodes: GraphNode[] = [];

  for (let i = 0; i < cutVertices.length; i++) {
    const v = cutVertices[i];
    cutMap.set(v, i);
    nodes.push({
      id: i,
      name: `cut:${v}`,
      attributes: { kind: 'cut', vertex: v },
    });
  }

  const edges: GraphEdge[] = [];
  const blockOffset = cutVertices.length;
  for (let b = 0; b < blocks.length; b++) {
    const blockNodeId = blockOffset + b;
    nodes.push({
      id: blockNodeId,
      name: `block:${b}`,
      attributes: { kind: 'block', blockIndex: b, vertices: blocks[b] },
    });
    for (const v of blocks[b]) {
      const ci = cutMap.get(v);
      if (ci !== undefined) {
        edges.push({ from: ci, to: blockNodeId, weight: 1 });
      }
    }
  }

  const tree = new Graph(nodes, edges, false, {
    cutVertices,
    blockCount: blocks.length,
  });
  return { tree, cutVertices, blocks, edgeBlocks: bins };
}

// =============================================================================
// cycleBasis (MATLAB `cyclebasis`)
// =============================================================================

/**
 * Compute a fundamental cycle basis of an undirected graph (MATLAB `cyclebasis`).
 *
 * Builds a BFS spanning forest and emits one fundamental cycle per non-tree
 * edge (including length-1 cycles `[u]` for self-loops and length-2 cycles
 * `[u, v]` for parallel edges). The number of cycles equals `|E| - |V| + c`
 * where `c` is the number of connected components.
 *
 * @param input - Graph object or square adjacency matrix (viewed as undirected)
 * @returns Array of fundamental cycles, each represented as a list of vertex indices
 */
export function cycleBasis(input: GraphInput): number[][] {
  const g = asGraphObject('cycleBasis', input);
  const n = g.nodes.length;
  const m = g.edges.length;
  if (n === 0 || m === 0) return [];

  const basis: number[][] = [];
  interface EdgeInc {
    readonly to: number;
    readonly edgeIdx: number;
  }
  const adj: EdgeInc[][] = Array.from({ length: n }, () => []);
  const nonTreeEdges: Array<{ u: number; v: number }> = [];

  for (let ei = 0; ei < m; ei++) {
    const e = g.edges[ei];
    if (e.from === e.to) {
      basis.push([e.from]);
      continue;
    }
    adj[e.from].push({ to: e.to, edgeIdx: ei });
    adj[e.to].push({ to: e.from, edgeIdx: ei });
  }

  const visited = new Uint8Array(n);
  const parent = new Int32Array(n).fill(-1);
  const depth = new Int32Array(n).fill(0);
  const isTreeEdge = new Uint8Array(m);

  for (let root = 0; root < n; root++) {
    if (visited[root]) continue;
    visited[root] = 1;
    const queue: number[] = [root];
    for (let head = 0; head < queue.length; head++) {
      const u = queue[head];
      for (const { to: v, edgeIdx } of adj[u]) {
        if (!visited[v]) {
          visited[v] = 1;
          parent[v] = u;
          depth[v] = depth[u] + 1;
          isTreeEdge[edgeIdx] = 1;
          queue.push(v);
        }
      }
    }
  }

  for (let ei = 0; ei < m; ei++) {
    const e = g.edges[ei];
    if (e.from === e.to || isTreeEdge[ei]) continue;
    nonTreeEdges.push({ u: e.from, v: e.to });
  }

  for (const { u, v } of nonTreeEdges) {
    // Walk up from u and v to their lowest common ancestor in the spanning tree
    const pathU: number[] = [];
    const pathV: number[] = [];
    let a = u;
    let b = v;
    while (depth[a] > depth[b]) {
      pathU.push(a);
      a = parent[a];
    }
    while (depth[b] > depth[a]) {
      pathV.push(b);
      b = parent[b];
    }
    while (a !== b) {
      pathU.push(a);
      pathV.push(b);
      a = parent[a];
      b = parent[b];
    }
    pathU.push(a); // LCA
    for (let i = pathV.length - 1; i >= 0; i--) {
      pathU.push(pathV[i]);
    }
    basis.push(pathU);
  }

  return basis;
}

// =============================================================================
// dominatorVertexList & dominatorTreeGraph (Cooper-Harvey-Kennedy algorithm)
// =============================================================================

function computeDominators(
  adj: readonly (readonly number[])[],
  root: number
): { idom: number[]; reachable: number[] } {
  const n = adj.length;
  const out: number[][] = Array.from({ length: n }, () => []);
  const preds: number[][] = Array.from({ length: n }, () => []);
  for (let u = 0; u < n; u++) {
    for (let v = 0; v < n; v++) {
      if (u !== v && hasFiniteEdge(adj[u][v])) {
        out[u].push(v);
        preds[v].push(u);
      }
    }
  }

  // Iterative DFS to collect postorder of vertices reachable from root
  const visited = new Uint8Array(n);
  const postorder: number[] = [];
  const stackNode: number[] = [root];
  const stackIter: number[] = [0];
  visited[root] = 1;

  while (stackNode.length > 0) {
    const top = stackNode.length - 1;
    const u = stackNode[top];
    const iter = stackIter[top];
    if (iter < out[u].length) {
      stackIter[top] = iter + 1;
      const v = out[u][iter];
      if (!visited[v]) {
        visited[v] = 1;
        stackNode.push(v);
        stackIter.push(0);
      }
    } else {
      stackNode.pop();
      stackIter.pop();
      postorder.push(u);
    }
  }

  // Reverse postorder (RPO): rpo[0] === root
  const rpo = postorder.slice().reverse();
  const rpoIdx = new Int32Array(n).fill(-1);
  for (let i = 0; i < rpo.length; i++) {
    rpoIdx[rpo[i]] = i;
  }

  // Cooper-Harvey-Kennedy iterative immediate dominator computation in RPO space
  const k = rpo.length;
  const doms = new Int32Array(k).fill(-1);
  doms[0] = 0;

  const intersect = (b1: number, b2: number): number => {
    let f1 = b1;
    let f2 = b2;
    while (f1 !== f2) {
      while (f1 > f2) f1 = doms[f1];
      while (f2 > f1) f2 = doms[f2];
    }
    return f1;
  };

  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 1; i < k; i++) {
      const v = rpo[i];
      let newIdom = -1;
      for (const p of preds[v]) {
        const pi = rpoIdx[p];
        if (pi === -1 || doms[pi] === -1) continue;
        newIdom = newIdom === -1 ? pi : intersect(pi, newIdom);
      }
      if (newIdom !== -1 && doms[i] !== newIdom) {
        doms[i] = newIdom;
        changed = true;
      }
    }
  }

  const idom = new Array<number>(n).fill(-1);
  for (let i = 0; i < k; i++) {
    idom[rpo[i]] = rpo[doms[i]];
  }
  const reachable = rpo.slice().sort((a, b) => a - b);
  return { idom, reachable };
}

/**
 * Compute immediate dominators for every vertex of a directed graph starting
 * from `root` (Mathematica `DominatorVertexList[g, r]`).
 *
 * Returns an array of length `n` where entry `v` is the immediate dominator of
 * vertex `v` (`result[root] === root`, and `-1` for vertices unreachable from `root`).
 *
 * @param input - Directed graph or square adjacency matrix
 * @param root - Root vertex index or name
 * @returns Immediate dominator index per vertex
 */
export function dominatorVertexList(input: GraphInput, root: GraphNodeRef): number[] {
  const extracted = extractSquareAdjacency('dominatorVertexList', input);
  const rootIdx =
    extracted.graph !== null
      ? resolveNodeIndex('dominatorVertexList', extracted.graph, root)
      : resolveNodeIndex('dominatorVertexList', extracted.adj.length, root);
  return computeDominators(extracted.adj, rootIdx).idom;
}

/**
 * Construct the immediate dominator tree rooted at `root`
 * (Mathematica `DominatorTreeGraph[g, r]`).
 *
 * Returns a {@link Digraph} on the vertices reachable from `root` containing a
 * directed edge `idom(v) -> v` for every reachable vertex `v !== root`.
 * Original vertex indices are recorded in `node.attributes.originalId`.
 *
 * @param input - Directed graph or square adjacency matrix
 * @param root - Root vertex index or name
 * @returns Immediate dominator tree {@link Digraph}
 */
export function dominatorTreeGraph(input: GraphInput, root: GraphNodeRef): Digraph {
  const g = asGraphObject('dominatorTreeGraph', input, true);
  const rootIdx = resolveNodeIndex('dominatorTreeGraph', g, root);
  const { idom, reachable } = computeDominators(g.toAdjacency(), rootIdx);

  const remap = new Map<number, number>();
  const nodes: GraphNode[] = reachable.map((origId, newId) => {
    remap.set(origId, newId);
    const orig = g.nodes[origId];
    return {
      id: newId,
      name: orig.name,
      attributes: { ...(orig.attributes ?? {}), originalId: origId },
    };
  });

  const edges: GraphEdge[] = [];
  for (const v of reachable) {
    if (v === rootIdx) continue;
    const d = idom[v];
    if (d >= 0) {
      edges.push({ from: remap.get(d)!, to: remap.get(v)!, weight: 1 });
    }
  }

  return new Digraph(nodes, edges, { root: rootIdx });
}

// =============================================================================
// matchPairs (MATLAB `matchpairs`: rectangular assignment + costUnmatched)
// =============================================================================

/** Result of {@link matchPairs}. */
export interface MatchPairsResult {
  /** Matched `[row, col]` pairs (0-based), sorted by ascending row index. */
  readonly matches: Array<[number, number]>;
  /** 0-based indices of unmatched rows, sorted ascending. */
  readonly unmatchedRows: number[];
  /** 0-based indices of unmatched columns, sorted ascending. */
  readonly unmatchedCols: number[];
  /** Total objective cost: sum of matched pair costs plus `costUnmatched * (unmatchedRows.length + unmatchedCols.length)`. */
  readonly cost: number;
}

/** Core O(N^3) square Kuhn-Munkres solver on finite numeric matrix `cost`. */
function solveSquareHungarian(cost: readonly (readonly number[])[]): number[] {
  const n = cost.length;
  if (n === 0) return [];
  const u = new Float64Array(n + 1);
  const v = new Float64Array(n + 1);
  const p = new Int32Array(n + 1);
  const way = new Int32Array(n + 1);

  for (let i = 1; i <= n; i++) {
    p[0] = i;
    let j0 = 0;
    const minv = new Float64Array(n + 1).fill(Infinity);
    const used = new Uint8Array(n + 1);

    do {
      used[j0] = 1;
      const i0 = p[j0];
      let delta = Infinity;
      let j1 = 0;
      const row = cost[i0 - 1];
      for (let j = 1; j <= n; j++) {
        if (used[j]) continue;
        const cur = row[j - 1] - u[i0] - v[j];
        if (cur < minv[j]) {
          minv[j] = cur;
          way[j] = j0;
        }
        if (minv[j] < delta) {
          delta = minv[j];
          j1 = j;
        }
      }
      for (let j = 0; j <= n; j++) {
        if (used[j]) {
          u[p[j]] += delta;
          v[j] -= delta;
        } else {
          minv[j] -= delta;
        }
      }
      j0 = j1;
    } while (p[j0] !== 0);

    do {
      const j1 = way[j0];
      p[j0] = p[j1];
      j0 = j1;
    } while (j0 !== 0);
  }

  const rowToCol = new Array<number>(n).fill(-1);
  for (let j = 1; j <= n; j++) {
    if (p[j] > 0) rowToCol[p[j] - 1] = j - 1;
  }
  return rowToCol;
}

/**
 * Solve the rectangular linear assignment problem with an unmatched cost
 * threshold (MATLAB `[M, uR, uC] = matchpairs(Cost, costUnmatched, objective)`).
 *
 * A row `i` and column `j` are eligible to be matched only when
 * `Cost[i][j] < 2 * costUnmatched` (for `'min'`) or
 * `Cost[i][j] > 2 * costUnmatched` (for `'max'`). Disallowed pairs may be
 * encoded as `+Infinity` (for `'min'`) or `-Infinity` (for `'max'`).
 *
 * @param costInput - Rectangular `m x n` cost (or profit) matrix
 * @param costUnmatched - Finite cost incurred for each unmatched row and each unmatched column
 * @param objective - `'min'` (default, minimize total cost) or `'max'` (maximize total value)
 * @returns `{ matches, unmatchedRows, unmatchedCols, cost }`
 */
export function matchPairs(
  costInput: NativeMatrixInput<number[][]>,
  costUnmatched: number,
  objective: 'min' | 'max' = 'min'
): MatchPairsResult {
  if (objective !== 'min' && objective !== 'max') {
    throw new TypeError(`matchPairs: objective must be 'min' or 'max'`);
  }
  assertGraphFiniteNumber('matchPairs', 'costUnmatched', costUnmatched);

  if (costInput === null || costInput === undefined || typeof costInput !== 'object') {
    throw new TypeError('matchPairs: cost matrix must be a 2D array or Matrix');
  }
  const rawRows: unknown = nativeMatrixRows(costInput);
  if (!Array.isArray(rawRows)) {
    throw new TypeError('matchPairs: cost matrix must be a 2D array or Matrix');
  }

  const m = rawRows.length;
  if (m === 0) {
    return { matches: [], unmatchedRows: [], unmatchedCols: [], cost: 0 };
  }
  if (!Array.isArray(rawRows[0])) {
    throw new TypeError('matchPairs: cost matrix rows must be arrays');
  }
  const n = (rawRows[0] as unknown[]).length;

  const cost: number[][] = new Array(m);
  for (let i = 0; i < m; i++) {
    const r: unknown = rawRows[i];
    if (!Array.isArray(r) || r.length !== n) {
      throw new RangeError('matchPairs: cost matrix must be rectangular');
    }
    const rowCopy = new Array<number>(n);
    for (let j = 0; j < n; j++) {
      const val: unknown = r[j];
      if (typeof val !== 'number' || Number.isNaN(val)) {
        throw new RangeError(`matchPairs: cost[${i}][${j}] must be a non-NaN number`);
      }
      if (objective === 'min' && val === -Infinity) {
        throw new RangeError('matchPairs: -Infinity cost not allowed for minimization');
      }
      if (objective === 'max' && val === Infinity) {
        throw new RangeError('matchPairs: +Infinity value not allowed for maximization');
      }
      rowCopy[j] = val;
    }
    cost[i] = rowCopy;
  }

  if (n === 0) {
    return {
      matches: [],
      unmatchedRows: Array.from({ length: m }, (_, i) => i),
      unmatchedCols: [],
      cost: m * costUnmatched,
    };
  }

  const sign = objective === 'min' ? 1 : -1;
  const cU = sign * costUnmatched;
  const threshold = 2 * cU;
  const forbidden = threshold + Math.max(1, Math.abs(threshold) * 1e-6);

  // Exact (m + n) x (m + n) reduction:
  //   [ Cost'  | cU ]
  //   [  cU    |  0 ]
  const size = m + n;
  assertAllocSize('matchPairs', [size, size]);
  const aug: number[][] = Array.from({ length: size }, (_, r) => {
    const row = new Array<number>(size);
    if (r < m) {
      for (let c = 0; c < n; c++) {
        const v = sign * cost[r][c];
        row[c] = Number.isFinite(v) && v < threshold ? v : forbidden;
      }
      for (let c = n; c < size; c++) {
        row[c] = cU;
      }
    } else {
      for (let c = 0; c < n; c++) {
        row[c] = cU;
      }
      for (let c = n; c < size; c++) {
        row[c] = 0;
      }
    }
    return row;
  });

  const assignment = solveSquareHungarian(aug);
  const matches: Array<[number, number]> = [];
  const matchedCol = new Uint8Array(n);
  const unmatchedRows: number[] = [];
  let totalCost = 0;

  for (let i = 0; i < m; i++) {
    const j = assignment[i];
    if (j >= 0 && j < n && sign * cost[i][j] < threshold) {
      matches.push([i, j]);
      matchedCol[j] = 1;
      totalCost += cost[i][j];
    } else {
      unmatchedRows.push(i);
      totalCost += costUnmatched;
    }
  }

  const unmatchedCols: number[] = [];
  for (let j = 0; j < n; j++) {
    if (!matchedCol[j]) {
      unmatchedCols.push(j);
      totalCost += costUnmatched;
    }
  }

  return { matches, unmatchedRows, unmatchedCols, cost: totalCost };
}
