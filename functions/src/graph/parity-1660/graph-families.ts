/**
 * Graph families and graphs from matrices or expressions (#1660), and the path, star, wheel,
 * Petersen, torus and Turán families (#1661).
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import {
  isConstantNode,
  isFunctionNode,
  isOperatorNode,
  isParenthesisNode,
  isSymbolNode,
} from '@danielsimonjr/mathts-core/factory-substrate';
import { parse, type MathNode } from '@danielsimonjr/mathts-expression';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { assertAllocSize } from '../../shared/limits.js';
import {
  circulantGraph,
  completeGraph,
  type FamilyGraphOptions,
} from '../parity-1659/graph-generators.js';
import { digraph, graph, type Graph } from '../parity-1659/graph-object.js';
import {
  assertGraphNonNegativeInt,
  assertGraphPositiveInt,
  isSymmetricMatrix,
  type GraphEdge,
  type GraphEdgeInput,
  type GraphNodeRef,
} from '../parity-1659/types.js';
import { makeGraph, unnamedNodes } from './graph-internals.js';

// ---------------------------------------------------------------------------
// Grids and tori
// ---------------------------------------------------------------------------

function lattice(
  fn: string,
  dims: readonly number[],
  periodic: boolean,
  options: FamilyGraphOptions
): Graph {
  if (!Array.isArray(dims) || dims.length === 0) {
    throw new TypeError(`${fn}: dims must be a non-empty list of positive integers`);
  }
  dims.forEach((d, i) => assertGraphPositiveInt(fn, `dims[${i}]`, d));
  assertAllocSize(fn, dims);
  const n = dims.reduce((a, b) => a * b, 1);
  const edges: GraphEdge[] = [];
  const nodes = unnamedNodes(n).map((node) => {
    const position = new Array<number>(dims.length);
    let rest = node.id;
    for (let axis = dims.length - 1; axis >= 0; axis--) {
      position[axis] = rest % dims[axis];
      rest = Math.floor(rest / dims[axis]);
    }
    return { ...node, attributes: { position } };
  });
  for (const { id, attributes } of nodes) {
    let stride = n;
    for (let axis = 0; axis < dims.length; axis++) {
      stride /= dims[axis];
      const at = attributes.position[axis];
      if (at + 1 < dims[axis]) edges.push({ from: id, to: id + stride, weight: 1 });
      else if (periodic && dims[axis] > 2)
        edges.push({ from: id, to: id - at * stride, weight: 1 });
    }
  }
  return makeGraph(options.directed ?? false, nodes, edges);
}

/**
 * Grid graph (Wolfram `GridGraph`): the vertices are the points of a rectangular lattice, and
 * neighbours along one axis are joined.
 *
 * @param dims - Number of points along each axis
 * @param options - `directed: true` orients every edge towards the larger coordinate
 * @returns The grid graph. Vertices are in row-major order (the last axis varies fastest), and the
 *   lattice point is in the attribute `position`.
 *
 * @example
 * gridGraph([2, 3]).numEdges(); // 7
 */
export function gridGraph(dims: readonly number[], options: FamilyGraphOptions = {}): Graph {
  return lattice('gridGraph', dims, false, options);
}

/**
 * Torus graph (Wolfram `TorusGraph`): a grid graph whose axes close into cycles. An axis with one
 * or two points does not wrap, so the graph stays simple.
 *
 * @param dims - Number of points along each axis
 * @param options - `directed: true` orients every edge in the direction of growing coordinates
 * @returns The torus graph, with vertices as in {@link gridGraph}
 */
export function torusGraph(dims: readonly number[], options: FamilyGraphOptions = {}): Graph {
  return lattice('torusGraph', dims, true, options);
}

/**
 * Hypercube graph with `2^n` vertices (Wolfram `HypercubeGraph`). Two vertices are adjacent when
 * the binary forms of their indices differ in one bit.
 *
 * @param n - Dimension
 * @returns The undirected hypercube graph
 */
export function hypercubeGraph(n: number): Graph {
  const fn = 'hypercubeGraph';
  assertGraphNonNegativeInt(fn, 'n', n);
  const size = 2 ** n;
  assertAllocSize(fn, [size, Math.max(n, 1)]);
  const edges: GraphEdge[] = [];
  for (let v = 0; v < size; v++) {
    for (let bit = 1; bit < size; bit *= 2) {
      if (Math.floor(v / bit) % 2 === 0) edges.push({ from: v, to: v + bit, weight: 1 });
    }
  }
  return makeGraph(false, unnamedNodes(size), edges);
}

/**
 * Harary graph: a `k`-connected graph on `n` vertices with the fewest possible edges,
 * `ceil(k n / 2)` (Wolfram `HararyGraph`). For `k = 1` this is a path with `n - 1` edges.
 *
 * @param k - Connectivity, `1 <= k < n`
 * @param n - Number of vertices
 * @returns The undirected Harary graph
 */
export function hararyGraph(k: number, n: number): Graph {
  const fn = 'hararyGraph';
  assertGraphPositiveInt(fn, 'k', k);
  assertGraphPositiveInt(fn, 'n', n);
  if (k >= n) throw new RangeError(`${fn}: k must be less than n`);
  if (k === 1) return pathGraph(n);
  const jumps = Array.from({ length: Math.floor(k / 2) }, (_, i) => i + 1);
  if (k % 2 === 1 && n % 2 === 0) jumps.push(n / 2);
  const base = circulantGraph(n, jumps);
  if (k % 2 === 0 || n % 2 === 0) return base;
  const half = Math.floor(n / 2);
  const edges = base.edges.slice();
  for (let i = 0; i <= half; i++) edges.push({ from: i, to: (i + half) % n, weight: 1 });
  return makeGraph(false, base.nodes, edges);
}

/**
 * Knight's tour graph: the squares of an `rows x columns` board, joined when a knight can move
 * between them (Wolfram `KnightTourGraph`).
 *
 * @param rows - Number of rows
 * @param columns - Number of columns
 * @returns The undirected graph. Vertices are in row-major order, with `[row, column]` in the
 *   attribute `position`.
 */
export function knightTourGraph(rows: number, columns: number): Graph {
  const fn = 'knightTourGraph';
  assertGraphPositiveInt(fn, 'rows', rows);
  assertGraphPositiveInt(fn, 'columns', columns);
  assertAllocSize(fn, [rows, columns]);
  const edges: GraphEdge[] = [];
  const nodes = unnamedNodes(rows * columns).map((node) => ({
    ...node,
    attributes: { position: [Math.floor(node.id / columns), node.id % columns] },
  }));
  for (const { id, attributes } of nodes) {
    const [r, c] = attributes.position;
    for (const [dr, dc] of [
      [1, -2],
      [1, 2],
      [2, -1],
      [2, 1],
    ]) {
      if (r + dr < rows && c + dc >= 0 && c + dc < columns) {
        edges.push({ from: id, to: (r + dr) * columns + c + dc, weight: 1 });
      }
    }
  }
  return makeGraph(false, nodes, edges);
}

// ---------------------------------------------------------------------------
// Paths, stars, wheels, Petersen and Turán graphs
// ---------------------------------------------------------------------------

/**
 * Path graph (Wolfram `PathGraph`).
 *
 * @param vertices - Number of vertices, or a list of distinct vertex names in path order
 * @param options - `directed: true` orients the edges along the path
 * @returns The path
 *
 * @example
 * pathGraph(4).numEdges(); // 3
 */
export function pathGraph(
  vertices: number | readonly string[],
  options: FamilyGraphOptions = {}
): Graph {
  const fn = 'pathGraph';
  if (typeof vertices !== 'number' && !Array.isArray(vertices)) {
    throw new TypeError(`${fn}: vertices must be a number or a list of names`);
  }
  if (typeof vertices === 'number') {
    assertGraphNonNegativeInt(fn, 'vertices', vertices);
    assertAllocSize(fn, [vertices]);
  } else if (!vertices.every((v) => typeof v === 'string')) {
    throw new TypeError(`${fn}: vertex names must be strings`);
  }
  const nodes =
    typeof vertices === 'number'
      ? unnamedNodes(vertices)
      : vertices.map((name, id) => ({ id, name }));
  const edges = nodes.slice(1).map(({ id }) => ({ from: id - 1, to: id, weight: 1 }));
  return makeGraph(options.directed ?? false, nodes, edges);
}

/**
 * Star graph with `n` vertices: vertex 0 is joined to all others (Wolfram `StarGraph`).
 *
 * @param n - Number of vertices, the center included
 * @param options - `directed: true` orients the edges away from the center
 * @returns The star
 */
export function starGraph(n: number, options: FamilyGraphOptions = {}): Graph {
  assertGraphNonNegativeInt('starGraph', 'n', n);
  assertAllocSize('starGraph', [n]);
  const nodes = unnamedNodes(n);
  return makeGraph(
    options.directed ?? false,
    nodes,
    nodes.slice(1).map(({ id }) => ({ from: 0, to: id, weight: 1 }))
  );
}

/**
 * Wheel graph with `n` vertices: vertex 0 is joined to every vertex of a cycle on the vertices
 * `1..n - 1` (Wolfram `WheelGraph`).
 *
 * @param n - Number of vertices, the hub included; at least 4
 * @param options - `directed: true` orients the spokes away from the hub and the rim as a cycle
 * @returns The wheel
 */
export function wheelGraph(n: number, options: FamilyGraphOptions = {}): Graph {
  assertGraphPositiveInt('wheelGraph', 'n', n);
  if (n < 4) throw new RangeError('wheelGraph: n must be at least 4');
  assertAllocSize('wheelGraph', [n]);
  const nodes = unnamedNodes(n);
  const spokes = nodes.slice(1).map(({ id }) => ({ from: 0, to: id, weight: 1 }));
  const rim = nodes
    .slice(1)
    .map(({ id }) => ({ from: id, to: id === n - 1 ? 1 : id + 1, weight: 1 }));
  return makeGraph(options.directed ?? false, nodes, [...spokes, ...rim]);
}

/**
 * Generalized Petersen graph `P(n, k)` (Wolfram `PetersenGraph`): an outer cycle `0..n - 1`, inner
 * vertices `n..2n - 1`, a spoke from `i` to `n + i`, and inner edges from `n + i` to
 * `n + (i + k) mod n`.
 *
 * @param n - Size of the outer cycle, at least 3 (default 5)
 * @param k - Inner step, `1 <= k <= n / 2` (default 2)
 * @returns The undirected graph; the defaults give the Petersen graph
 */
export function petersenGraph(n = 5, k = 2): Graph {
  const fn = 'petersenGraph';
  assertGraphPositiveInt(fn, 'n', n);
  assertGraphPositiveInt(fn, 'k', k);
  if (n < 3) throw new RangeError(`${fn}: n must be at least 3`);
  if (2 * k > n) throw new RangeError(`${fn}: k must be at most n / 2`);
  assertAllocSize(fn, [2 * n]);
  const edges: GraphEdge[] = [];
  for (let i = 0; i < n; i++) edges.push({ from: i, to: (i + 1) % n, weight: 1 });
  for (let i = 0; i < n; i++) edges.push({ from: i, to: n + i, weight: 1 });
  // For 2k = n each inner edge would come up twice.
  const inner = 2 * k === n ? k : n;
  for (let i = 0; i < inner; i++) edges.push({ from: n + i, to: n + ((i + k) % n), weight: 1 });
  return makeGraph(false, unnamedNodes(2 * n), edges);
}

/**
 * Turán graph: the complete `r`-partite graph on `n` vertices with parts of nearly equal size
 * (Wolfram `TuranGraph`). It has the most edges of all graphs on `n` vertices without a clique of
 * `r + 1` vertices.
 *
 * @param n - Number of vertices
 * @param r - Number of parts, `1 <= r <= n`
 * @returns The undirected graph; the smaller parts come first
 */
export function turanGraph(n: number, r: number): Graph {
  const fn = 'turanGraph';
  assertGraphPositiveInt(fn, 'n', n);
  assertGraphPositiveInt(fn, 'r', r);
  if (r > n) throw new RangeError(`${fn}: r must be at most n`);
  const small = Math.floor(n / r);
  const larger = n % r;
  return completeGraph(Array.from({ length: r }, (_, i) => (i < r - larger ? small : small + 1)));
}

// ---------------------------------------------------------------------------
// Trees
// ---------------------------------------------------------------------------

/**
 * Tree graph (Wolfram `TreeGraph`), from its edges or from the parent of each vertex.
 *
 * @param edges - List of edges, or, with `parents`, the list of non-root vertices
 * @param parentsOrOptions - `parents[i]` is the parent of vertex `edges[i]`
 * @param options - `directed: true` keeps the direction of the edges (parent to child in the
 *   second form)
 * @returns The tree. Vertices given by name get their index in order of appearance.
 * @throws RangeError if the edges do not form one tree
 *
 * @example
 * treeGraph([1, 2, 3], [0, 0, 1]); // edges 0-1, 0-2, 1-3
 */
export function treeGraph(
  edges: readonly (GraphEdgeInput | readonly [GraphNodeRef, GraphNodeRef])[],
  options?: FamilyGraphOptions
): Graph;
export function treeGraph(
  vertices: readonly GraphNodeRef[],
  parents: readonly GraphNodeRef[],
  options?: FamilyGraphOptions
): Graph;
export function treeGraph(
  edges: readonly (GraphNodeRef | GraphEdgeInput | readonly [GraphNodeRef, GraphNodeRef])[],
  parentsOrOptions?: readonly GraphNodeRef[] | FamilyGraphOptions,
  options?: FamilyGraphOptions
): Graph {
  const fn = 'treeGraph';
  if (!Array.isArray(edges)) throw new TypeError(`${fn}: expected a list`);
  let settings: FamilyGraphOptions;
  let specs: GraphEdgeInput[];
  if (isRefList(parentsOrOptions)) {
    const parents = parentsOrOptions;
    if (parents.length !== edges.length) {
      throw new RangeError(`${fn}: vertices and parents must have the same length`);
    }
    settings = options ?? {};
    specs = edges.map((v: unknown, i) => {
      if (!isRef(v)) throw new TypeError(`${fn}: a vertex must be an index or a name`);
      return { from: parents[i], to: v };
    });
  } else {
    settings = parentsOrOptions ?? {};
    specs = edges.map((e: unknown) => {
      if (Array.isArray(e) && e.length === 2 && isRef(e[0]) && isRef(e[1])) {
        return { from: e[0], to: e[1] };
      }
      if (typeof e === 'object' && e !== null && 'from' in e && 'to' in e) {
        return e as GraphEdgeInput;
      }
      throw new TypeError(`${fn}: an edge must be [from, to] or { from, to }`);
    });
  }
  const g = settings.directed === true ? digraph({ edges: specs }) : graph({ edges: specs });
  if (!isTreeObject(g)) throw new RangeError(`${fn}: the edges do not form a tree`);
  return g;
}

function isRef(value: unknown): value is GraphNodeRef {
  return typeof value === 'number' || typeof value === 'string';
}

function isRefList(value: unknown): value is readonly GraphNodeRef[] {
  return Array.isArray(value);
}

/** `true` for a connected graph with one edge fewer than vertices, direction ignored. */
export function isTreeObject(g: Graph): boolean {
  const n = g.nodes.length;
  if (n === 0 || g.edges.length !== n - 1) return false;
  const parent = Array.from({ length: n }, (_, i) => i);
  const root = (v: number): number => {
    while (parent[v] !== v) v = parent[v] = parent[parent[v]];
    return v;
  };
  for (const e of g.edges) {
    const a = root(e.from);
    const b = root(e.to);
    if (a === b) return false;
    parent[a] = b;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Matrices
// ---------------------------------------------------------------------------

/**
 * Graph with a given incidence matrix (Wolfram `IncidenceGraph`). Rows are vertices and columns
 * are edges.
 *
 * A column with two entries 1 is an undirected edge, and a column with one entry 2 a loop. A
 * column with entries -1 and 1 is a directed edge from the row of -1 to the row of 1, which is the
 * convention of `incidenceMatrix`. A matrix with a negative entry gives a directed graph.
 *
 * @param matrix - `vertices x edges` matrix
 * @returns The graph; its edges are in column order
 * @throws RangeError if a column does not describe an edge
 */
export function incidenceGraph(matrix: NativeMatrixInput<number[][]>): Graph {
  const fn = 'incidenceGraph';
  const rows = finiteMatrixRows(fn, matrix);
  const m = rows.length === 0 ? 0 : rows[0].length;
  const directed = rows.some((row) => row.some((x) => x < 0));
  const edges: GraphEdge[] = [];
  for (let j = 0; j < m; j++) {
    const at = [...rows.keys()].filter((i) => rows[i][j] !== 0);
    const values = at.map((i) => rows[i][j]).join();
    if (!directed && values === '2') edges.push({ from: at[0], to: at[0], weight: 1 });
    else if (!directed && values === '1,1') edges.push({ from: at[0], to: at[1], weight: 1 });
    else if (values === '-1,1') edges.push({ from: at[0], to: at[1], weight: 1 });
    else if (values === '1,-1') edges.push({ from: at[1], to: at[0], weight: 1 });
    else throw new RangeError(`${fn}: column ${j} does not describe an edge`);
  }
  return makeGraph(directed, unnamedNodes(rows.length), edges);
}

/**
 * Graph with a given Kirchhoff (Laplacian) matrix (Wolfram `KirchhoffGraph`).
 *
 * The matrix is `D - A` with the adjacency matrix `A` and the diagonal matrix `D` of its row sums,
 * so every row sums to zero. An entry `-k` off the diagonal gives `k` parallel edges. A symmetric
 * matrix gives an undirected graph and any other matrix a directed one.
 *
 * @param matrix - Square integer matrix
 * @returns The graph
 * @throws RangeError if the matrix is not a Kirchhoff matrix
 */
export function kirchhoffGraph(matrix: NativeMatrixInput<number[][]>): Graph {
  const fn = 'kirchhoffGraph';
  const rows = finiteMatrixRows(fn, matrix);
  const n = rows.length;
  if (n > 0 && rows[0].length !== n) throw notSquareError(`${fn}: the matrix must be square`);
  const directed = !isSymmetricMatrix(rows);
  const edges: GraphEdge[] = [];
  rows.forEach((row, i) => {
    if (row.reduce((a, b) => a + b, 0) !== 0) {
      throw new RangeError(`${fn}: row ${i} does not sum to zero`);
    }
    row.forEach((x, j) => {
      if (!Number.isSafeInteger(x) || (i !== j && x > 0)) {
        throw new RangeError(`${fn}: entries off the diagonal must be non-positive integers`);
      }
      if (i === j || (!directed && j < i)) return;
      assertAllocSize(fn, [edges.length - x]);
      for (let c = 0; c < -x; c++) edges.push({ from: i, to: j, weight: 1 });
    });
  });
  return makeGraph(directed, unnamedNodes(n), edges);
}

/** Read a rectangular matrix of finite numbers. */
export function finiteMatrixRows(fn: string, matrix: NativeMatrixInput<number[][]>): number[][] {
  const rows = nativeMatrixRows(matrix);
  if (!Array.isArray(rows) || !rows.every((r) => Array.isArray(r))) {
    throw new TypeError(`${fn}: expected a matrix`);
  }
  for (const row of rows) {
    if (row.length !== rows[0].length) throw new RangeError(`${fn}: rows must have equal length`);
    for (const x of row) {
      if (typeof x !== 'number') throw new TypeError(`${fn}: matrix entries must be numbers`);
      if (!Number.isFinite(x)) throw new RangeError(`${fn}: matrix entries must be finite`);
    }
  }
  return rows;
}

// ---------------------------------------------------------------------------
// Expressions
// ---------------------------------------------------------------------------

/** Name of the called function when the call names it by a plain symbol. */
function calledName(node: MathNode): string | undefined {
  if (!isFunctionNode(node)) return undefined;
  let name: string | undefined;
  node.forEach((child: MathNode, path: string) => {
    if (path === 'fn' && isSymbolNode(child)) name = child.toString();
  });
  return name;
}

/**
 * Tree of an expression (Wolfram `ExpressionGraph`). Every operator, function, symbol and constant
 * is a vertex that is joined to its arguments.
 *
 * @param expression - Expression text, or a parsed expression node
 * @param options - `directed: true` orients the edges from an operation to its arguments
 * @returns A tree with vertex 0 as its root and the vertices in depth-first (reading) order. The
 *   vertex attribute `label` has the operator, name or value. Parentheses have no vertex.
 *
 * @example
 * vertexLabels(expressionGraph('x^2 + 1')); // ['+', '^', 'x', '2', '1']
 */
export function expressionGraph(
  expression: string | MathNode,
  options: FamilyGraphOptions = {}
): Graph {
  const fn = 'expressionGraph';
  if (
    typeof expression !== 'string' &&
    (typeof expression !== 'object' || expression === null || expression.isNode !== true)
  ) {
    throw new TypeError(`${fn}: expected an expression string or a parsed node`);
  }
  const root = typeof expression === 'string' ? parse(expression) : expression;
  const nodes: { id: number; attributes: { label: string } }[] = [];
  const edges: GraphEdge[] = [];
  const visit = (node: MathNode, parent: number): void => {
    if (isParenthesisNode(node)) {
      node.forEach((child: MathNode) => visit(child, parent));
      return;
    }
    const id = nodes.length;
    const called = calledName(node);
    let label: string = called ?? node.type;
    if (isOperatorNode(node)) label = node.op;
    else if (isSymbolNode(node) || isConstantNode(node)) label = node.toString();
    nodes.push({ id, attributes: { label } });
    if (parent !== -1) edges.push({ from: parent, to: id, weight: 1 });
    // The name of a plain function call is the label of the call itself.
    node.forEach((child: MathNode, path: string) => {
      if (called === undefined || path !== 'fn') visit(child, id);
    });
  };
  visit(root, -1);
  return makeGraph(options.directed ?? false, nodes, edges);
}
