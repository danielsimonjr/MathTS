/**
 * Edge access, predicates, combinations, tags, presentation properties and matrix constructions of
 * #1660. No engine reads these graph objects, so the expected values are the definitions worked out
 * by hand on small graphs, and identities (an operation and its inverse). The size of
 * `maximumBipartiteMatching` comes from SciPy 1.18.1 (`graph-theory-1660-ref.py`).
 */
import { describe, expect, it } from 'vitest';
import {
  completeGraph,
  cycleGraph,
  digraph,
  edgeCapacity,
  edgeContract,
  edgeCycleMatrix,
  edgeDelete,
  edgeIndex,
  edgeLabels,
  edgeList,
  edgeRules,
  edgeShapeFunction,
  edgeStyle,
  edgeTaggedGraph,
  edgeTags,
  edgeWeight,
  expressionGraph,
  findEdgeCover,
  findEdgeCut,
  findFundamentalCycles,
  findGraphPartition,
  findHamiltonianPath,
  findIndependentEdgeSet,
  findKPlex,
  findMaximumCut,
  findMinimumCostFlow,
  findPath,
  findPostmanTour,
  findVertexCut,
  flowPolynomial,
  graph,
  graphCenter,
  graphComplement,
  graphDensity,
  graphDifference,
  graphDisjointUnion,
  graphHighlight,
  graphHighlightStyle,
  graphHub,
  graphIntersection,
  graphJoin,
  graphLayout,
  graphLinkEfficiency,
  graphPower,
  graphProduct,
  graphRadius,
  graphReciprocity,
  graphSum,
  gridGraph,
  hararyGraph,
  hasEdge,
  hitsCentrality,
  hypercubeGraph,
  incidenceGraph,
  incidenceList,
  incidenceMatrix,
  indexEdgeTaggedGraph,
  indexGraph,
  isEdgeCover,
  isEdgeTaggedGraph,
  isEdgeWeightedGraph,
  isEmptyGraph,
  isEulerianGraph,
  isGraph,
  isIndependentEdgeSet,
  isIndependentVertexSet,
  isLoopFreeGraph,
  kCoreComponents,
  kEdgeConnectedComponents,
  kirchhoffGraph,
  knightTourGraph,
  lambdaComponents,
  lineGraph,
  linkRankCentrality,
  localClusteringCoefficient,
  maximumBipartiteMatching,
  meanGraphDistance,
  meanNeighborDegree,
  parse,
  pathGraph,
  setEdgeCapacity,
  setEdgeLabels,
  setEdgeShapeFunction,
  setEdgeStyle,
  setEdgeWeight,
  setGraphHighlight,
  setGraphHighlightStyle,
  subgraph,
  vertexConnectivity,
  vertexLabels,
  type EdgeShapeFunction,
  type EdgeStyleSpec,
  type Graph,
  type GraphInput,
} from '../../../src/index.js';
import ref from './graph-theory-1660-ref.json' with { type: 'json' };

/** Graphs from an edge list; `graph([[0, 1], [1, 2]])` would read an adjacency matrix. */
const ug = (edges: [number, number][]): Graph => graph({ edges });
const dg = (edges: [number, number][]): Graph => digraph({ edges });
const pairs = (g: Graph): number[][] => g.edges.map((e) => [e.from, e.to]);
const names = (g: Graph): (string | undefined)[] => g.nodes.map((v) => v.name);

const roads = graph([
  { from: 'a', to: 'b', weight: 2 },
  { from: 'b', to: 'c', weight: 5 },
  { from: 'c', to: 'a', weight: 1 },
  { from: 'c', to: 'd', weight: 4 },
]);

describe('#1660 edge access', () => {
  it('lists edges, rules and indices', () => {
    expect(edgeList(roads).map((e) => e.weight)).toEqual([2, 5, 1, 4]);
    expect(edgeList(roads, (e) => e.weight > 3)).toHaveLength(2);
    expect(edgeRules(roads)).toEqual([
      ['a', 'b'],
      ['b', 'c'],
      ['a', 'c'],
      ['c', 'd'],
    ]);
    expect(edgeRules(cycleGraph(3))).toEqual(pairs(cycleGraph(3)));
    expect(edgeIndex(roads, ['d', 'c'])).toBe(3);
    expect(edgeIndex(roads, ['a', 'd'])).toBe(-1);
    expect(edgeIndex(roads, ['a', 'z'])).toBe(-1);
    const arc = dg([
      [0, 1],
      [0, 0],
    ]);
    expect(hasEdge(arc, [0, 1])).toBe(true);
    expect(hasEdge(arc, [1, 0])).toBe(false);
    expect(hasEdge(roads, { from: 'b', to: 'a' })).toBe(true);
    expect(() => edgeList(roads, 3 as never)).toThrow(TypeError);
  });

  it('deletes edges and keeps vertices', () => {
    const g = edgeDelete(roads, [
      ['a', 'b'],
      ['d', 'c'],
    ]);
    expect(names(g)).toEqual(['a', 'b', 'c', 'd']);
    expect(edgeRules(g)).toEqual([
      ['b', 'c'],
      ['a', 'c'],
    ]);
    expect(edgeRules(edgeDelete(roads, 0))).toHaveLength(3);
    expect(() => edgeDelete(roads, ['a', 'd'])).toThrow(RangeError);
    // A pair deletes all parallel edges, an index one of them.
    const twice = graphSum(pathGraph(2), pathGraph(2));
    expect(edgeDelete(twice, [0, 1]).edges).toHaveLength(0);
    expect(edgeDelete(twice, 0).edges).toHaveLength(1);
  });

  it('contracts edges', () => {
    const g = edgeContract(roads, ['b', 'c'], { aggregation: 'sum' });
    expect(names(g)).toEqual(['a', 'b', 'd']);
    expect(g.edges.map((e) => [e.from, e.to, e.weight])).toEqual([
      [0, 1, 3],
      [1, 2, 4],
    ]);
    expect(edgeContract(roads, ['b', 'c'], { keepParallelEdges: true }).edges).toHaveLength(3);
    expect(
      edgeContract(cycleGraph(5), [
        [0, 1],
        [1, 2],
      ]).nodes
    ).toHaveLength(3);
  });

  it('reads and sets weights', () => {
    expect(edgeWeight(roads)).toEqual([2, 5, 1, 4]);
    expect(edgeWeight(roads, ['c', 'b'])).toBe(5);
    expect(edgeWeight(setEdgeWeight(roads, ['c', 'b'], 9))).toEqual([2, 9, 1, 4]);
    expect(edgeWeight(setEdgeWeight(roads, [1, 1, 1, 1]))).toEqual([1, 1, 1, 1]);
    expect(isEdgeWeightedGraph(roads)).toBe(true);
    expect(isEdgeWeightedGraph(cycleGraph(3))).toBe(false);
    expect(
      isEdgeWeightedGraph([
        [0, 2],
        [2, 0],
      ])
    ).toBe(false);
    expect(() => setEdgeWeight(roads, [1])).toThrow(RangeError);
    expect(() => setEdgeWeight(roads, 0, NaN)).toThrow();
    expect(() => setEdgeWeight(roads, 0, '1' as never)).toThrow(TypeError);
  });

  it('lists the edges near a vertex', () => {
    const p = pathGraph(6);
    const near = (...args: [number | number[], number?]): number[][] =>
      incidenceList(p, ...args).map((e) => [e.from, e.to]);
    expect(near(2)).toEqual([
      [1, 2],
      [2, 3],
    ]);
    expect(near([0, 5])).toEqual([
      [0, 1],
      [4, 5],
    ]);
    expect(near(0, 2)).toEqual([
      [0, 1],
      [1, 2],
    ]);
    expect(near(0, Infinity)).toEqual(pairs(p));
  });
});

describe('#1660 predicates', () => {
  it('tests edge and vertex sets', () => {
    const c6 = cycleGraph(6);
    expect(
      isEdgeCover(c6, [
        [0, 1],
        [2, 3],
        [5, 4],
      ])
    ).toBe(true);
    expect(
      isEdgeCover(c6, [
        [0, 1],
        [2, 3],
      ])
    ).toBe(false);
    expect(
      isEdgeCover(c6, [
        [0, 1],
        [2, 3],
        [4, 5],
        [0, 3],
      ])
    ).toBe(false);
    expect(
      isIndependentEdgeSet(c6, [
        [0, 1],
        [3, 4],
      ])
    ).toBe(true);
    expect(
      isIndependentEdgeSet(c6, [
        [0, 1],
        [1, 2],
      ])
    ).toBe(false);
    expect(isIndependentEdgeSet(c6, [[0, 2]])).toBe(false);
    expect(isIndependentVertexSet(c6, [0, 2, 4])).toBe(true);
    expect(isIndependentVertexSet(c6, [0, 1])).toBe(false);
    expect(isIndependentVertexSet(c6, [0, 9])).toBe(false);
    // Every subset of the 6-cycle against a direct check of its edges.
    for (let mask = 0; mask < 64; mask++) {
      const set = [0, 1, 2, 3, 4, 5].filter((v) => (mask >> v) & 1);
      const free = c6.edges.every((e) => !(set.includes(e.from) && set.includes(e.to)));
      expect(isIndependentVertexSet(c6, set)).toBe(free);
    }
  });

  it('tests kinds of graphs', () => {
    expect(isGraph(cycleGraph(3))).toBe(true);
    for (const x of [
      [
        [0, 1],
        [1, 0],
      ],
      null,
      3,
      'g',
      {},
    ])
      expect(isGraph(x)).toBe(false);
    expect(isEmptyGraph(graph(4))).toBe(true);
    expect(isEmptyGraph(graph())).toBe(true);
    expect(
      isEmptyGraph([
        [0, 1],
        [1, 0],
      ])
    ).toBe(false);
    expect(
      isLoopFreeGraph([
        [1, 1],
        [1, 0],
      ])
    ).toBe(false);
    expect(isLoopFreeGraph(cycleGraph(3))).toBe(true);
    expect(isEulerianGraph(graph())).toBe(false);
    expect(isEulerianGraph(completeGraph(5))).toBe(true);
    expect(isEulerianGraph(completeGraph(4))).toBe(false);
  });
});

describe('#1660 tags and indices', () => {
  it('tags parallel edges', () => {
    const g = edgeTaggedGraph([
      [0, 1],
      [0, 1, 'b'],
      [0, 1],
      [1, 2],
    ]);
    expect(edgeTags(g)).toEqual([1, 'b', 2, 1]);
    expect(edgeTags(g, [1, 0])).toEqual([1, 'b', 2]);
    expect(isEdgeTaggedGraph(g)).toBe(true);
    expect(isEdgeTaggedGraph(cycleGraph(3))).toBe(false);
    expect(isEdgeTaggedGraph(graph(2))).toBe(false);
    expect(edgeTags(indexEdgeTaggedGraph(g))).toEqual([0, 1, 2, 3]);
    expect(edgeTags(indexEdgeTaggedGraph(g, 1))).toEqual([1, 2, 3, 4]);
    expect(edgeTags(edgeTaggedGraph(roads, { tags: ['p', 'q', 'r', 's'] }))).toEqual([
      'p',
      'q',
      'r',
      's',
    ]);
    expect(edgeTaggedGraph([[0, 1]], { directed: true }).directed).toBe(true);
    expect(() =>
      edgeTaggedGraph([
        [0, 1, 'x'],
        [1, 0, 'x'],
      ])
    ).toThrow(RangeError);
  });

  it('replaces names by indices', () => {
    const plain = indexGraph(roads);
    expect(names(plain)).toEqual([undefined, undefined, undefined, undefined]);
    expect(edgeWeight(plain)).toEqual(edgeWeight(roads));
    expect(names(indexGraph(roads, 1))).toEqual(['1', '2', '3', '4']);
    expect(() => indexGraph(roads, 0.5)).toThrow(RangeError);
  });
});

describe('#1660 combinations of graphs', () => {
  const a = ug([
    [0, 1],
    [1, 2],
    [2, 3],
  ]);
  const b = ug([
    [1, 0],
    [1, 3],
  ]);

  it('subtracts and intersects', () => {
    expect(pairs(graphDifference(a, b))).toEqual([
      [1, 2],
      [2, 3],
    ]);
    expect(pairs(graphIntersection(a, b))).toEqual([[0, 1]]);
    expect(graphIntersection(a, pathGraph(6)).nodes).toHaveLength(6);
    // Names decide, not positions.
    const flipped = graph([
      { from: 'c', to: 'b' },
      { from: 'x', to: 'a' },
    ]);
    expect(edgeRules(graphIntersection(roads, flipped))).toEqual([['b', 'c']]);
    expect(edgeRules(graphDifference(roads, flipped))).toEqual([
      ['a', 'b'],
      ['a', 'c'],
      ['c', 'd'],
    ]);
    expect(graphDifference(a, a).edges).toHaveLength(0);
  });

  it('unites, joins and adds', () => {
    const union = graphDisjointUnion(cycleGraph(3), pathGraph(2));
    expect(pairs(union)).toEqual([...pairs(cycleGraph(3)), [3, 4]]);
    expect(names(graphDisjointUnion(roads, graph(['e'].length, ['e'])))).toEqual([
      'a',
      'b',
      'c',
      'd',
      'e',
    ]);
    // The join of two empty graphs is complete bipartite.
    expect(graphJoin(graph(2), graph(3)).edges).toHaveLength(6);
    const sum = graphSum(a, b);
    const total = a.toAdjacency().map((row, i) => row.map((x, j) => x + b.toAdjacency()[i][j]));
    expect(sum.toAdjacency()).toEqual(total);
    expect(sum.edges).toHaveLength(5);
  });

  it('takes a complement twice and a power up to the diameter', () => {
    expect(graphDifference(a, graphComplement(graphComplement(a))).edges).toHaveLength(0);
    expect(graphPower(a, 3).edges).toHaveLength(6);
    expect(lineGraph(a).nodes[1].attributes?.edge).toEqual([1, 2]);
  });
});

describe('#1660 matrices and expressions', () => {
  it('inverts incidenceMatrix and the Laplacian', () => {
    const undirected = ug([
      [0, 1],
      [1, 2],
      [0, 2],
      [2, 2],
    ]);
    expect(pairs(incidenceGraph(incidenceMatrix(undirected)))).toEqual(pairs(undirected));
    const directed = dg([
      [2, 1],
      [0, 2],
      [1, 0],
    ]);
    const back = incidenceGraph(incidenceMatrix(directed));
    expect(back.directed).toBe(true);
    expect(pairs(back)).toEqual(pairs(directed));

    const laplacian = [
      [3, -1, -2],
      [-1, 1, 0],
      [-2, 0, 2],
    ];
    const g = kirchhoffGraph(laplacian);
    expect(pairs(g)).toEqual([
      [0, 1],
      [0, 2],
      [0, 2],
    ]);
    const adjacency = g.toAdjacency();
    expect(laplacian).toEqual(
      adjacency.map((row, i) =>
        row.map((x, j) => (i === j ? row.reduce((p, q) => p + q, 0) : 0 - x))
      )
    );
    expect(
      kirchhoffGraph([
        [1, -1],
        [0, 0],
      ]).directed
    ).toBe(true);
    expect(() =>
      kirchhoffGraph([
        [1, 0],
        [0, 0],
      ])
    ).toThrow(RangeError);
    expect(() => incidenceGraph([[1], [1], [1]])).toThrow(RangeError);
    expect(() => incidenceGraph('x' as never)).toThrow(TypeError);
  });

  it('matches bipartite graphs (SciPy maximum_bipartite_matching)', () => {
    for (const { matrix, size } of ref.bipartite) {
      const columnOf = maximumBipartiteMatching(matrix, { permType: 'column' });
      const matched = columnOf.flatMap((j, i) => (j === -1 ? [] : [[i, j]]));
      expect(matched).toHaveLength(size);
      expect(new Set(matched.map(([, j]) => j)).size).toBe(size);
      expect(matched.every(([i, j]) => matrix[i][j] !== 0)).toBe(true);
      const rowOf = maximumBipartiteMatching(matrix);
      expect(rowOf).toHaveLength(matrix[0].length);
      expect(rowOf.filter((i) => i !== -1)).toHaveLength(size);
    }
    expect(maximumBipartiteMatching([])).toEqual([]);
    expect(() => maximumBipartiteMatching([[1, NaN]])).toThrow(RangeError);
    expect(() => maximumBipartiteMatching([[1], [1, 2]])).toThrow(RangeError);
  });

  it('draws the tree of an expression', () => {
    const g = expressionGraph('sin(x)^2 + 3 * (y - 1)');
    expect(vertexLabels(g)).toEqual(['+', '^', 'sin', 'x', '2', '*', '3', '-', 'y', '1']);
    expect(pairs(g)).toEqual([
      [0, 1],
      [1, 2],
      [2, 3],
      [1, 4],
      [0, 5],
      [5, 6],
      [5, 7],
      [7, 8],
      [7, 9],
    ]);
    expect(expressionGraph(parse('a / b'), { directed: true }).directed).toBe(true);
    expect(vertexLabels(expressionGraph('7'))).toEqual(['7']);
    expect(() => expressionGraph(5 as never)).toThrow(TypeError);
  });
});

describe('#1660 presentation properties', () => {
  it('stores edge labels', () => {
    expect(edgeLabels(roads)).toEqual([undefined, undefined, undefined, undefined]);
    expect(edgeLabels(setEdgeLabels(roads, 'weight'))).toEqual(['2', '5', '1', '4']);
    expect(edgeLabels(setEdgeLabels(roads, 'index'))).toEqual(['0', '1', '2', '3']);
    const one = setEdgeLabels(
      setEdgeLabels(roads, (e) => `${e.weight} km`),
      ['c', 'd'],
      'ferry'
    );
    expect(edgeLabels(one)).toEqual(['2 km', '5 km', '1 km', 'ferry']);
    expect(edgeLabels(setEdgeLabels(edgeTaggedGraph([[0, 1, 'x']]), 'tag'))).toEqual(['x']);
    expect(() => setEdgeLabels(roads, 'nothing' as never)).toThrow(TypeError);
  });

  it('stores edge styles and shape functions', () => {
    const g = setEdgeStyle(setEdgeStyle(roads, { stroke: 'blue', strokeWidth: 2 }), 1, {
      stroke: 'red',
    });
    expect(edgeStyle(g)[0]).toEqual({ stroke: 'blue', strokeWidth: 2 });
    expect(edgeStyle(g)[1]).toEqual({ stroke: 'red', strokeWidth: 2 });
    expect(() => setEdgeStyle(g, { color: 'red' } as EdgeStyleSpec)).toThrow(TypeError);
    expect(() => setEdgeStyle(g, { opacity: 2 })).toThrow(RangeError);
    const shape: EdgeShapeFunction = (points) => [{ kind: 'line', points }];
    expect(edgeShapeFunction(roads)).toEqual([undefined, undefined, undefined, undefined]);
    expect(edgeShapeFunction(setEdgeShapeFunction(roads, shape))[3]).toBe(shape);
    expect(edgeShapeFunction(setEdgeShapeFunction(roads, 2, shape))).toEqual([
      undefined,
      undefined,
      shape,
      undefined,
    ]);
    expect(() => setEdgeShapeFunction(roads, 'line' as never)).toThrow(TypeError);
  });

  it('stores highlights that follow their elements', () => {
    const g = setGraphHighlight(roads, { vertices: ['c', 'd'], edges: [['c', 'd']] });
    expect(graphHighlight(roads)).toEqual({ vertices: [], edges: [] });
    expect(graphHighlight(g)).toEqual({ vertices: [2, 3], edges: [3] });
    expect(graphHighlight(subgraph(g, ['c', 'd']))).toEqual({ vertices: [0, 1], edges: [0] });
    expect(graphHighlight(setGraphHighlight(g, { vertices: [0] }))).toEqual({
      vertices: [0],
      edges: [],
    });
    expect(() => setGraphHighlight(g, { vertices: ['z'] })).toThrow(RangeError);
    const styled = setGraphHighlightStyle(g, { stroke: 'green', opacity: 0.5 });
    expect(graphHighlightStyle(styled)).toMatchObject({ stroke: 'green', opacity: 0.5 });
    expect(graphHighlightStyle(g).strokeWidth).toBeGreaterThan(0);
    expect(() => setGraphHighlightStyle(g, { strokeWidth: -1 })).toThrow(RangeError);
  });

  it('lays out layers, planar graphs and special cases', () => {
    const tree = ug([
      [0, 1],
      [0, 2],
      [1, 3],
      [1, 4],
      [2, 5],
    ]);
    expect(graphLayout(tree).map(([, y]) => 0 - y)).toEqual([0, 1, 1, 2, 2, 2]);
    const dag = dg([
      [0, 1],
      [1, 2],
      [0, 2],
    ]);
    const y = graphLayout(dag, { method: 'layered' }).map((p) => p[1]);
    expect(dag.edges.every((e) => y[e.from] > y[e.to])).toBe(true);
    const spots = graphLayout(gridGraph([3, 3]), { method: 'planar' }).map(String);
    expect(new Set(spots).size).toBe(9);
    expect(graphLayout(graph())).toEqual([]);
    expect(graphLayout(graph(1))).toEqual([[0, 0]]);
    expect(() => graphLayout(cycleGraph(3), { method: 'bipartite' })).toThrow(RangeError);
    expect(() => graphLayout(completeGraph(5), { method: 'planar' })).toThrow(RangeError);
    expect(() => graphLayout(tree, { method: 'none' as never })).toThrow(TypeError);
  });
});

describe('#1660 minimum-cost flow with supplies', () => {
  it('ships supplies over capacities and accepts negative costs', () => {
    const arcs: [number, number][] = [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 3],
      [1, 2],
    ];
    const net = [4, 4, 3, 3, 9].reduce((g, c, i) => setEdgeCapacity(g, ...arcs[i], c), dg(arcs));
    expect(edgeCapacity(net, 1, 2)).toBe(9);
    // Edge weights 1..5 as costs: 3 units on 0-1-3 (cost 1 + 3), then 2 on 0-2-3 (cost 2 + 4).
    const { cost, edgeFlows } = findMinimumCostFlow(net, [5, 0, 0, -5], { costs: [1, 2, 3, 4, 5] });
    expect(edgeFlows).toEqual([3, 2, 3, 2, 0]);
    expect(cost).toBe(24);
    const loop = dg([
      [0, 1],
      [1, 2],
      [2, 0],
    ]);
    // The cycle has cost -1 and capacity 1, so the empty shipment still uses it.
    expect(findMinimumCostFlow(loop, [0, 0, 0], { costs: [-3, 1, 1] }).cost).toBe(-1);
    expect(() => findMinimumCostFlow(net, [9, 0, 0, -9])).toThrow(RangeError);
    expect(() => findMinimumCostFlow(net, [1, 0, 0, 0])).toThrow(RangeError);
  });
});

describe('#1660 edge cases', () => {
  const none = graph();

  it('handles the graph without vertices', async () => {
    for (const f of [graphComplement, lineGraph, indexGraph, edgeTaggedGraph] as ((
      g: Graph
    ) => Graph)[]) {
      expect(f(none).nodes).toHaveLength(0);
    }
    expect(graphPower(none, 2).nodes).toHaveLength(0);
    expect(graphProduct(none, cycleGraph(3)).nodes).toHaveLength(0);
    const lists: ((g: Graph) => unknown[])[] = [
      edgeList,
      edgeRules,
      edgeTags,
      edgeWeight,
      findEdgeCut,
      findVertexCut,
      findEdgeCover,
      findIndependentEdgeSet,
      findPostmanTour,
      findFundamentalCycles,
      edgeCycleMatrix,
      graphCenter,
      graphHub,
      localClusteringCoefficient,
      meanNeighborDegree,
      lambdaComponents,
      findHamiltonianPath,
    ];
    for (const f of lists) expect(f(none)).toEqual([]);
    expect(kCoreComponents(none, 1)).toEqual([]);
    expect(kEdgeConnectedComponents(none, 1)).toEqual([]);
    expect(hitsCentrality(none)).toEqual({ authority: [], hub: [] });
    expect(await linkRankCentrality(none)).toEqual([]);
    expect(vertexConnectivity(none)).toBe(0);
    expect(findMaximumCut(none).value).toBe(0);
    expect(flowPolynomial(none)).toEqual([1]);
    expect([graphDensity(none), graphRadius(none), meanGraphDistance(none)]).toEqual([0, 0, 0]);
    expect(() => graphLinkEfficiency(none)).toThrow(RangeError);
  });

  it('reads NaN and infinite matrix entries as no edge, as scipy.sparse.csgraph does', () => {
    expect(
      edgeList([
        [0, NaN, 2],
        [NaN, 0, Infinity],
        [2, Infinity, 0],
      ])
    ).toEqual([{ from: 0, to: 2, weight: 2 }]);
  });

  it('refuses values that are not graphs', () => {
    const bad: ((g: GraphInput) => unknown)[] = [
      edgeList,
      graphComplement,
      graphDensity,
      graphRadius,
      findMaximumCut,
      findEdgeCut,
      findIndependentEdgeSet,
      hitsCentrality,
      lambdaComponents,
      isEulerianGraph,
    ];
    for (const f of bad) {
      expect(() => f('graph' as never), f.name).toThrow(TypeError);
      expect(() => f(null as never), f.name).toThrow(TypeError);
      expect(
        () =>
          f([
            [0, 1, 0],
            [1, 0, 1],
          ]),
        f.name
      ).toThrow();
    }
  });

  it('refuses arguments outside their range', () => {
    const c5 = cycleGraph(5);
    expect(() => findPath(c5, 0, 7)).toThrow(RangeError);
    expect(() => findPath(c5, 0, 1, { maxPaths: 0 })).toThrow(RangeError);
    expect(() => findKPlex(c5, 0)).toThrow(RangeError);
    expect(() => kCoreComponents(c5, -1)).toThrow(RangeError);
    expect(() => graphPower(c5, 1.5)).toThrow(RangeError);
    expect(() => findGraphPartition(c5, 6)).toThrow(RangeError);
    expect(() => graphProduct(c5, c5, 'other' as never)).toThrow(TypeError);
    expect(() => hypercubeGraph(-1)).toThrow(RangeError);
    expect(() => hararyGraph(5, 5)).toThrow(RangeError);
    expect(() => gridGraph([2, 0.5])).toThrow(RangeError);
    expect(() => knightTourGraph(0, 3)).toThrow(RangeError);
    expect(
      graphReciprocity(
        dg([
          [0, 1],
          [1, 0],
          [1, 2],
        ])
      )
    ).toBeCloseTo(2 / 3, 14);
  });
});
