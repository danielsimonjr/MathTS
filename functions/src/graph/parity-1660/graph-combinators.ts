/**
 * Graph combinators: complement, difference, intersection, disjoint union, join, sum, product,
 * power and line graph (#1660).
 *
 * @packageDocumentation
 */

import { assertAllocSize } from '../../shared/limits.js';
import type { Graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import {
  assertGraphPositiveInt,
  type GraphEdge,
  type GraphInput,
  type GraphNode,
} from '../parity-1659/types.js';
import {
  makeGraph,
  reachFrom,
  rebuildGraph,
  successorSets,
  unnamedNodes,
} from './graph-internals.js';

/**
 * Complement of a graph: the same vertices, and exactly the edges that the underlying simple
 * graph does not have (Wolfram `GraphComplement`). The complement has no loops and unit weights.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns The complement, directed when the input is directed
 *
 * @example
 * numEdges(graphComplement(completeGraph(4))); // 0
 */
export function graphComplement(input: GraphInput): Graph {
  const g = asGraphObject('graphComplement', input);
  const n = g.nodes.length;
  assertAllocSize('graphComplement', [n, n]);
  const succ = successorSets(g);
  const edges: GraphEdge[] = [];
  for (let u = 0; u < n; u++) {
    for (let v = g.directed ? 0 : u + 1; v < n; v++) {
      if (u !== v && !succ[u].has(v)) edges.push({ from: u, to: v, weight: 1 });
    }
  }
  return rebuildGraph(g, g.nodes, edges);
}

/**
 * Put graphs on one vertex list: vertices match by name when a graph has names, and by index
 * otherwise. When a graph is directed, an undirected edge counts as two directed edges.
 */
function alignGraphs(graphs: readonly Graph[]): {
  nodes: GraphNode[];
  directed: boolean;
  edges: GraphEdge[][];
} {
  const directed = graphs.some((g) => g.directed);
  const named = graphs.some((g) => g.nodes.some((nd) => nd.name !== undefined));
  const nodes: GraphNode[] = [];
  const ids = new Map<string, number>();
  const maps = graphs.map((g) =>
    g.nodes.map((nd) => {
      const key = named ? (nd.name ?? String(nd.id)) : String(nd.id);
      let id = ids.get(key);
      if (id === undefined) {
        id = nodes.length;
        ids.set(key, id);
        nodes.push({
          id,
          ...(named ? { name: key } : {}),
          ...(nd.attributes === undefined ? {} : { attributes: nd.attributes }),
        });
      }
      return id;
    })
  );
  const edges = graphs.map((g, gi) => {
    const out: GraphEdge[] = [];
    for (const e of g.edges) {
      let from = maps[gi][e.from];
      let to = maps[gi][e.to];
      if (!directed && from > to) [from, to] = [to, from];
      out.push({ ...e, from, to });
      if (directed && !g.directed && from !== to) out.push({ ...e, from: to, to: from });
    }
    return out;
  });
  return { nodes, directed, edges };
}

const pairKey = (e: GraphEdge): string => `${e.from}:${e.to}`;

/**
 * Edges of the first graph that no other graph has, on the union of the vertices (Wolfram
 * `GraphDifference`). Vertices match by name when they have names and by index otherwise. The
 * remaining edges keep their weights and attributes.
 *
 * @param first - Graph object or square adjacency matrix
 * @param second - Graph whose edges are removed
 * @param rest - More graphs whose edges are removed
 * @returns The difference
 */
export function graphDifference(
  first: GraphInput,
  second: GraphInput,
  ...rest: GraphInput[]
): Graph {
  const graphs = [first, second, ...rest].map((x) => asGraphObject('graphDifference', x));
  const { nodes, directed, edges } = alignGraphs(graphs);
  const removed = new Set(edges.slice(1).flatMap((list) => list.map(pairKey)));
  return makeGraph(
    directed,
    nodes,
    edges[0].filter((e) => !removed.has(pairKey(e)))
  );
}

/**
 * Edges that all graphs have, on the union of the vertices (Wolfram `GraphIntersection`).
 * Vertices match by name when they have names and by index otherwise. Weights and attributes come
 * from the first graph, and parallel edges are merged.
 *
 * @param first - Graph object or square adjacency matrix
 * @param second - Second graph
 * @param rest - More graphs
 * @returns The intersection
 */
export function graphIntersection(
  first: GraphInput,
  second: GraphInput,
  ...rest: GraphInput[]
): Graph {
  const graphs = [first, second, ...rest].map((x) => asGraphObject('graphIntersection', x));
  const { nodes, directed, edges } = alignGraphs(graphs);
  const others = edges.slice(1).map((list) => new Set(list.map(pairKey)));
  const seen = new Set<string>();
  const kept = edges[0].filter((e) => {
    const key = pairKey(e);
    if (seen.has(key) || !others.every((set) => set.has(key))) return false;
    seen.add(key);
    return true;
  });
  return makeGraph(directed, nodes, kept);
}

/** Place graphs next to each other. Names stay only when they are all distinct. */
function placeSideBySide(graphs: readonly Graph[]): {
  nodes: GraphNode[];
  edges: GraphEdge[];
  offsets: number[];
  directed: boolean;
} {
  const directed = graphs.some((g) => g.directed);
  const names = graphs.flatMap((g) => g.nodes.map((nd) => nd.name));
  const defined = names.filter((x) => x !== undefined);
  const keepNames = new Set(defined).size === defined.length;
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const offsets: number[] = [];
  for (const g of graphs) {
    const base = nodes.length;
    offsets.push(base);
    for (const nd of g.nodes) {
      nodes.push({
        id: nodes.length,
        ...(keepNames && nd.name !== undefined ? { name: nd.name } : {}),
        ...(nd.attributes === undefined ? {} : { attributes: nd.attributes }),
      });
    }
    for (const e of g.edges) {
      edges.push({ ...e, from: e.from + base, to: e.to + base });
      if (directed && !g.directed && e.from !== e.to) {
        edges.push({ ...e, from: e.to + base, to: e.from + base });
      }
    }
  }
  return { nodes, edges, offsets, directed };
}

/**
 * Disjoint union: the graphs next to each other, with no shared vertex (Wolfram
 * `GraphDisjointUnion`). The vertices of each graph follow those of the previous one. Names stay
 * when they are all distinct and are dropped otherwise.
 *
 * @param graphs - One or more graphs or adjacency matrices
 * @returns The disjoint union; directed when a graph is directed
 */
export function graphDisjointUnion(...graphs: GraphInput[]): Graph {
  if (graphs.length === 0) throw new TypeError('graphDisjointUnion: expected at least one graph');
  const { nodes, edges, directed } = placeSideBySide(
    graphs.map((x) => asGraphObject('graphDisjointUnion', x))
  );
  return makeGraph(directed, nodes, edges);
}

/**
 * Join: the disjoint union plus every edge between vertices of different graphs (Wolfram
 * `GraphJoin`). When a graph is directed, the new edges go both ways.
 *
 * @param first - Graph object or square adjacency matrix
 * @param second - Second graph
 * @param rest - More graphs
 * @returns The join
 *
 * @example
 * graphJoin(graph(1), cycleGraph(5)); // the wheel with 5 spokes
 */
export function graphJoin(first: GraphInput, second: GraphInput, ...rest: GraphInput[]): Graph {
  const graphs = [first, second, ...rest].map((x) => asGraphObject('graphJoin', x));
  const { nodes, edges, offsets, directed } = placeSideBySide(graphs);
  assertAllocSize('graphJoin', [nodes.length, nodes.length]);
  for (let a = 0; a < graphs.length; a++) {
    for (let b = a + 1; b < graphs.length; b++) {
      for (let i = 0; i < graphs[a].nodes.length; i++) {
        for (let j = 0; j < graphs[b].nodes.length; j++) {
          const from = offsets[a] + i;
          const to = offsets[b] + j;
          edges.push({ from, to, weight: 1 });
          if (directed) edges.push({ from: to, to: from, weight: 1 });
        }
      }
    }
  }
  return makeGraph(directed, nodes, edges);
}

/**
 * Sum of graphs: all edges of all graphs on the vertices `0..max(n) - 1` (Wolfram `GraphSum`).
 *
 * Vertices match by index and names are dropped. An edge that several graphs have becomes
 * parallel edges, so the adjacency matrix of the sum is the sum of the adjacency matrices (with
 * zero padding when the sizes differ).
 *
 * @param first - Graph object or square adjacency matrix
 * @param second - Second graph
 * @param rest - More graphs
 * @returns The sum, in general a multigraph
 */
export function graphSum(first: GraphInput, second: GraphInput, ...rest: GraphInput[]): Graph {
  const graphs = [first, second, ...rest].map((x) => asGraphObject('graphSum', x));
  const directed = graphs.some((g) => g.directed);
  const edges: GraphEdge[] = [];
  for (const g of graphs) {
    for (const e of g.edges) {
      edges.push(e);
      if (directed && !g.directed && e.from !== e.to) {
        edges.push({ ...e, from: e.to, to: e.from });
      }
    }
  }
  return makeGraph(directed, unnamedNodes(Math.max(...graphs.map((g) => g.nodes.length))), edges);
}

/** Rule that decides which vertex pairs {@link graphProduct} joins. */
export type GraphProductKind =
  'cartesian' | 'tensor' | 'strong' | 'normal' | 'lexicographic' | 'conormal' | 'modular';

/**
 * Product of two graphs (Wolfram `GraphProduct`).
 *
 * The vertices are the pairs `(i, j)`; the pair has index `i * n2 + j` and the vertex attribute
 * `pair`. Write `i ~ i'` for "adjacent in the first graph" and `j ~ j'` for the second. Two pairs
 * are adjacent when:
 *
 * - `'cartesian'` (default): `i = i'` and `j ~ j'`, or `i ~ i'` and `j = j'`
 * - `'tensor'`: `i ~ i'` and `j ~ j'`
 * - `'strong'` (also `'normal'`): Cartesian or tensor
 * - `'lexicographic'`: `i ~ i'`, or `i = i'` and `j ~ j'`
 * - `'conormal'`: `i ~ i'` or `j ~ j'`
 * - `'modular'`: `i != i'`, `j != j'`, and both or neither of `i ~ i'`, `j ~ j'`
 *
 * Edge weights and multiplicities are ignored. Loops count as adjacency of a vertex to itself.
 *
 * @param first - Graph object or square adjacency matrix
 * @param second - Second graph
 * @param kind - Product rule
 * @returns The product; directed when a factor is directed
 *
 * @example
 * graphProduct(pathGraph(3), pathGraph(4)); // the 3 x 4 grid
 */
export function graphProduct(
  first: GraphInput,
  second: GraphInput,
  kind: GraphProductKind = 'cartesian'
): Graph {
  const g1 = asGraphObject('graphProduct', first);
  const g2 = asGraphObject('graphProduct', second);
  const directed = g1.directed || g2.directed;
  const n1 = g1.nodes.length;
  const n2 = g2.nodes.length;
  const n = n1 * n2;
  assertAllocSize('graphProduct', [n, n]);
  const a1 = adjacencyFlags(g1);
  const a2 = adjacencyFlags(g2);
  const joined = productRule(kind);
  const nodes: GraphNode[] = Array.from({ length: n }, (_, id) => ({
    id,
    attributes: { pair: [Math.floor(id / n2), id % n2] },
  }));
  const edges: GraphEdge[] = [];
  for (let u = 0; u < n; u++) {
    const i = Math.floor(u / n2);
    const j = u % n2;
    for (let v = directed ? 0 : u; v < n; v++) {
      const i2 = Math.floor(v / n2);
      const j2 = v % n2;
      if (joined(i === i2, a1[i][i2] === 1, j === j2, a2[j][j2] === 1)) {
        edges.push({ from: u, to: v, weight: 1 });
      }
    }
  }
  return makeGraph(directed, nodes, edges);
}

function adjacencyFlags(g: Graph): Uint8Array[] {
  const n = g.nodes.length;
  const flags = Array.from({ length: n }, () => new Uint8Array(n));
  for (const e of g.edges) {
    flags[e.from][e.to] = 1;
    if (!g.directed) flags[e.to][e.from] = 1;
  }
  return flags;
}

function productRule(
  kind: GraphProductKind
): (sameI: boolean, adjI: boolean, sameJ: boolean, adjJ: boolean) => boolean {
  switch (kind) {
    case 'cartesian':
      return (si, ai, sj, aj) => (si && aj) || (ai && sj);
    case 'tensor':
      return (_si, ai, _sj, aj) => ai && aj;
    case 'strong':
    case 'normal':
      return (si, ai, sj, aj) => (si && aj) || (ai && sj) || (ai && aj);
    case 'lexicographic':
      return (si, ai, _sj, aj) => ai || (si && aj);
    case 'conormal':
      return (_si, ai, _sj, aj) => ai || aj;
    case 'modular':
      return (si, ai, sj, aj) => !si && !sj && ai === aj;
    default:
      throw new TypeError(`graphProduct: unknown product "${String(kind)}"`);
  }
}

/**
 * Graph power: join every pair of distinct vertices at hop distance `k` or less (Wolfram
 * `GraphPower`). A directed graph uses directed distances.
 *
 * @param input - Graph object or square adjacency matrix
 * @param k - Positive integer number of steps
 * @returns The power on the same vertices, with unit weights
 */
export function graphPower(input: GraphInput, k: number): Graph {
  const g = asGraphObject('graphPower', input);
  assertGraphPositiveInt('graphPower', 'k', k);
  const succ = successorSets(g);
  const edges: GraphEdge[] = [];
  for (let u = 0; u < g.nodes.length; u++) {
    const near = [...reachFrom(succ, [u], k).keys()].sort((a, b) => a - b);
    for (const v of near) {
      if (g.directed ? v !== u : v > u) edges.push({ from: u, to: v, weight: 1 });
    }
  }
  return rebuildGraph(g, g.nodes, edges);
}

/**
 * Line graph: one vertex per edge of the input (Wolfram `LineGraph`).
 *
 * For an undirected graph two vertices are adjacent when their edges share an endpoint. For a
 * directed graph there is an edge from `e` to `f` when `e` ends where `f` starts. Vertex `i` stands
 * for edge `i` and has its endpoints in the attribute `edge`.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns The line graph
 */
export function lineGraph(input: GraphInput): Graph {
  const g = asGraphObject('lineGraph', input);
  const m = g.edges.length;
  const nodes: GraphNode[] = g.edges.map((e, id) => ({
    id,
    attributes: { edge: [e.from, e.to] },
  }));
  const edges: GraphEdge[] = [];
  if (g.directed) {
    const starting: number[][] = Array.from({ length: g.nodes.length }, () => []);
    g.edges.forEach((e, i) => starting[e.from].push(i));
    for (let i = 0; i < m; i++) {
      for (const j of starting[g.edges[i].to]) edges.push({ from: i, to: j, weight: 1 });
    }
  } else {
    for (let i = 0; i < m; i++) {
      const a = g.edges[i];
      for (let j = i + 1; j < m; j++) {
        const b = g.edges[j];
        if (a.from === b.from || a.from === b.to || a.to === b.from || a.to === b.to) {
          edges.push({ from: i, to: j, weight: 1 });
        }
      }
    }
  }
  return makeGraph(g.directed, nodes, edges);
}
