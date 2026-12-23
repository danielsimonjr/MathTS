/**
 * Vertex access, predicates, generated graphs and presentation properties of #1661. No engine reads
 * these graph objects, so the expected values are the definitions worked out by hand on small
 * graphs, independent formulas (divisibility, the binary tree, complete graphs) and identities (an
 * operation and its inverse).
 */
import { describe, expect, it } from 'vitest';
import {
  completeGraph,
  cycleGraph,
  digraph,
  edgeRules,
  edgeTags,
  graph,
  hasVertex,
  isMixedGraph,
  isPathGraph,
  isSimpleGraph,
  isTreeGraph,
  isUndirectedGraph,
  isVertexCover,
  isVertexWeightedGraph,
  isWeaklyConnectedGraph,
  isWeightedGraph,
  directedEdge,
  nestGraph,
  neighborhoodGraph,
  pathGraph,
  petersenGraph,
  planarFaceList,
  planarGraph,
  radialityCentrality,
  relationGraph,
  reverseGraph,
  setVertexCapacity,
  setVertexCoordinates,
  setVertexLabels,
  setVertexShape,
  setVertexShapeFunction,
  setVertexSize,
  setVertexStyle,
  setVertexWeight,
  shortestPathFunction,
  simpleGraph,
  starGraph,
  statusCentrality,
  subgraph,
  taggedNestGraph,
  torusGraph,
  transitiveClosureGraph,
  transitiveReductionGraph,
  treeGraph,
  turanGraph,
  undirectedEdge,
  undirectedGraph,
  vertexAdd,
  vertexCapacity,
  vertexChromaticNumber,
  vertexComponent,
  vertexContract,
  vertexCoordinates,
  vertexCount,
  vertexInDegree,
  vertexIndex,
  vertexJaccardSimilarity,
  vertexLabels,
  vertexList,
  vertexOutDegree,
  vertexReplace,
  vertexShape,
  vertexShapeFunction,
  vertexSize,
  vertexStyle,
  vertexWeight,
  weaklyConnectedGraphComponents,
  weightedAdjacencyGraph,
  wheelGraph,
  type Graph,
  type GraphInput,
  type VertexShapeFunction,
} from '../../../src/index.js';

const ug = (edges: [number, number][]): Graph => graph({ edges });
const dg = (edges: [number, number][]): Graph => digraph({ edges });
const pairs = (g: Graph): number[][] => g.edges.map((e) => [e.from, e.to]);
const roads = graph({
  edges: [
    ['a', 'b', 2],
    ['b', 'c', 5],
    ['a', 'c', 1],
    ['c', 'd', 4],
  ],
});

describe('#1661 vertex access', () => {
  it('lists, counts and finds vertices', () => {
    expect(vertexList(roads)).toEqual(['a', 'b', 'c', 'd']);
    expect(vertexList(cycleGraph(3))).toEqual([0, 1, 2]);
    expect(vertexList(roads, (v) => v > 'b')).toEqual(['c', 'd']);
    expect(vertexCount(roads)).toBe(4);
    expect(vertexIndex(roads, 'c')).toBe(2);
    expect(vertexIndex(roads, 'z')).toBe(-1);
    expect(hasVertex(roads, 'd')).toBe(true);
    expect(hasVertex(roads, 4)).toBe(false);
    expect(hasVertex(roads, null as never)).toBe(false);
    const d = dg([
      [0, 1],
      [0, 2],
      [2, 1],
      [1, 1],
    ]);
    expect(vertexInDegree(d)).toEqual([0, 3, 1]);
    expect(vertexOutDegree(d)).toEqual([2, 1, 1]);
    expect(vertexInDegree(d, 1)).toBe(3);
  });

  it('adds, renames and merges vertices', () => {
    expect(vertexList(vertexAdd(roads, ['e', 'a', 'e']))).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(vertexAdd(cycleGraph(3), 2).nodes).toHaveLength(5);
    expect(vertexAdd(roads, 'b')).toBe(roads);
    expect(() => vertexAdd(roads, -1)).toThrow(RangeError);
    expect(() => vertexAdd(roads, [3] as never)).toThrow(TypeError);

    const renamed = vertexReplace(roads, { a: 'x', b: 'a' });
    expect(edgeRules(renamed)).toEqual([
      ['x', 'a'],
      ['a', 'c'],
      ['x', 'c'],
      ['c', 'd'],
    ]);
    expect(vertexList(vertexReplace(pathGraph(2), [[1, 'end']]))).toEqual([0, 'end']);
    expect(() => vertexReplace(roads, { a: 'b' })).toThrow(RangeError);
    expect(() => vertexReplace(roads, { z: 'y' })).toThrow(RangeError);
    expect(() => vertexReplace(roads, [['a']] as never)).toThrow(TypeError);

    expect(edgeRules(vertexContract(roads, ['b', 'd']))).toEqual([
      ['a', 'b'],
      ['b', 'c'],
      ['a', 'c'],
    ]);
    expect(() => vertexContract(roads, ['a', ['b']] as never)).toThrow(TypeError);
  });

  it('stores weights and capacities', () => {
    expect(vertexWeight(roads)).toEqual([1, 1, 1, 1]);
    const heavy = setVertexWeight(roads, 'c', 7);
    expect(vertexWeight(heavy)).toEqual([1, 1, 7, 1]);
    expect(vertexWeight(heavy, 'c')).toBe(7);
    expect(vertexWeight(subgraph(heavy, ['c', 'd']))).toEqual([7, 1]);
    expect(vertexWeight(setVertexWeight(roads, [1, 2, 3, 4]))).toEqual([1, 2, 3, 4]);
    expect(isVertexWeightedGraph(roads)).toBe(false);
    expect(isVertexWeightedGraph(heavy)).toBe(true);
    expect(isVertexWeightedGraph('g')).toBe(false);
    expect(isWeightedGraph(roads)).toBe(true);
    expect(isWeightedGraph(cycleGraph(3))).toBe(false);
    expect(isWeightedGraph(setVertexWeight(cycleGraph(3), 0, 2))).toBe(true);
    expect(() => setVertexWeight(roads, 0, NaN)).toThrow(RangeError);
    expect(() => setVertexWeight(roads, 0, '1' as never)).toThrow(TypeError);
    expect(() => setVertexWeight(roads, [1])).toThrow(RangeError);

    expect(vertexCapacity(roads)).toEqual([Infinity, Infinity, Infinity, Infinity]);
    expect(vertexCapacity(setVertexCapacity(roads, 'b', 3))).toEqual([
      Infinity,
      3,
      Infinity,
      Infinity,
    ]);
    expect(vertexCapacity(setVertexCapacity(roads, [1, 2, 3, Infinity]), 'd')).toBe(Infinity);
    expect(() => setVertexCapacity(roads, 'b', -1)).toThrow(RangeError);
    expect(() => setVertexCapacity(roads, 'b', NaN)).toThrow(RangeError);
  });

  it('tests vertex covers against independent sets', () => {
    const g = wheelGraph(6);
    // A set is a cover exactly when the rest has no edge inside.
    for (let mask = 0; mask < 64; mask++) {
      const set = [0, 1, 2, 3, 4, 5].filter((v) => (mask >> v) & 1);
      const rest = [0, 1, 2, 3, 4, 5].filter((v) => !set.includes(v));
      expect(isVertexCover(g, set)).toBe(subgraph(g, rest).edges.length === 0);
    }
    expect(isVertexCover(g, [0, 1, 2, 3, 4, 99])).toBe(false);
    expect(() => isVertexCover(g, 3 as never)).toThrow(TypeError);
  });
});

describe('#1661 edges, conversions and predicates', () => {
  it('builds undirected edges', () => {
    const e = undirectedEdge('a', 'b', 3, { attributes: { road: 'A1' } });
    expect(e).toEqual({
      from: 'a',
      to: 'b',
      weight: 3,
      directed: false,
      attributes: { road: 'A1' },
    });
    expect(Object.isFrozen(e)).toBe(true);
    expect(graph([e]).edges[0].weight).toBe(3);
    expect(() => undirectedEdge(null as never, 1)).toThrow(TypeError);
    expect(isMixedGraph([e, directedEdge('b', 'c')])).toBe(true);
    expect(isMixedGraph([e, undirectedEdge('b', 'c')])).toBe(false);
    for (const x of [roads, [], null, [1, 2]]) expect(isMixedGraph(x)).toBe(false);
  });

  it('tests kinds of graphs', () => {
    expect(isUndirectedGraph(roads)).toBe(true);
    expect(isUndirectedGraph(dg([[0, 1]]))).toBe(false);
    expect(
      isUndirectedGraph([
        [0, 1],
        [1, 0],
      ])
    ).toBe(false);
    expect(isSimpleGraph(roads)).toBe(true);
    expect(
      isSimpleGraph(
        ug([
          [0, 1],
          [1, 0],
        ])
      )
    ).toBe(false);
    expect(
      isSimpleGraph(
        dg([
          [0, 1],
          [1, 0],
        ])
      )
    ).toBe(true);
    expect(isSimpleGraph([[1]])).toBe(false);
    expect(isPathGraph(pathGraph(4))).toBe(true);
    expect(isPathGraph(graph(1))).toBe(true);
    expect(
      isPathGraph(
        dg([
          [0, 1],
          [2, 1],
        ])
      )
    ).toBe(false);
    expect(
      isTreeGraph(
        dg([
          [0, 1],
          [2, 1],
        ])
      )
    ).toBe(true);
    expect(isTreeGraph(cycleGraph(4))).toBe(false);
    for (const f of [isPathGraph, isTreeGraph, isWeaklyConnectedGraph])
      expect(f(graph())).toBe(false);
  });

  it('reverses, simplifies and combines weights', () => {
    const d = dg([
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 2],
    ]);
    expect(pairs(reverseGraph(d))).toEqual([
      [1, 0],
      [0, 1],
      [2, 1],
      [2, 2],
    ]);
    expect(reverseGraph(roads)).toBe(roads);
    expect(pairs(simpleGraph(d))).toEqual([
      [0, 1],
      [1, 0],
      [1, 2],
    ]);
    const w = digraph({
      edges: [
        [0, 1, 2],
        [1, 0, 5],
      ],
    });
    expect(undirectedGraph(w, { aggregation: 'sum' }).edges).toEqual([
      { from: 0, to: 1, weight: 7 },
    ]);
    expect(undirectedGraph(roads)).toBe(roads);
    // The closure of a path is the complete graph, and the reduction undoes the closure.
    expect(
      pairs(
        transitiveClosureGraph(
          dg([
            [0, 1],
            [1, 2],
          ])
        )
      )
    ).toEqual([
      [0, 1],
      [0, 2],
      [1, 2],
    ]);
    expect(transitiveClosureGraph(pathGraph(5)).edges).toHaveLength(10);
    const back = transitiveReductionGraph(
      transitiveClosureGraph(
        dg([
          [0, 1],
          [1, 2],
        ])
      )
    );
    expect(pairs(back)).toEqual([
      [0, 1],
      [1, 2],
    ]);
  });

  it('reads weight matrices', () => {
    const g = weightedAdjacencyGraph(
      [
        [Infinity, 0.5],
        [0.5, 0],
      ],
      { names: ['p', 'q'] }
    );
    expect(g.directed).toBe(false);
    expect(g.edges).toEqual([{ from: 0, to: 1, weight: 0.5 }]);
    expect(vertexList(g)).toEqual(['p', 'q']);
    const zero = weightedAdjacencyGraph(
      [
        [Infinity, 0],
        [Infinity, Infinity],
      ],
      { zeroIsEdge: true }
    );
    expect(zero.edges).toEqual([{ from: 0, to: 1, weight: 0 }]);
    expect(() =>
      weightedAdjacencyGraph([
        [0, NaN],
        [0, 0],
      ])
    ).toThrow(RangeError);
    expect(() => weightedAdjacencyGraph([[0, 1]])).toThrow(RangeError);
    expect(() =>
      weightedAdjacencyGraph(
        [
          [0, 1],
          [2, 0],
        ],
        { directed: false }
      )
    ).toThrow(RangeError);
    expect(() => weightedAdjacencyGraph(5 as never)).toThrow(TypeError);
  });
});

describe('#1661 generated graphs', () => {
  it('iterates a function (nestGraph)', () => {
    const tree = nestGraph((x: number) => [2 * x, 2 * x + 1], 1, 3);
    expect(vertexList(tree).map(Number)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    // Heap numbering: the parent of x is floor(x / 2).
    for (const [from, to] of edgeRules(tree)) expect(Number(from)).toBe(Math.floor(Number(to) / 2));
    const collatz = nestGraph((x: number) => (x % 2 === 0 ? x / 2 : 3 * x + 1), 6, 100);
    expect(vertexList(collatz)).toEqual(['6', '3', '10', '5', '16', '8', '4', '2', '1']);
    expect(edgeRules(collatz).at(-1)).toEqual(['1', '4']);
    expect(collatz.nodes[1].attributes?.value).toBe(3);
    expect(nestGraph((x: number) => x + 1, [0, 10], 2).edges).toHaveLength(4);
    expect(nestGraph((x: number) => x, 5, 0).edges).toHaveLength(0);
    expect(nestGraph((x: number) => 1 - x, 0, 4, { directed: false }).edges).toHaveLength(1);
    // Values that are objects are the same vertex when their JSON text is the same.
    const steps = nestGraph(({ a }: { a: number }) => ({ a: (a + 1) % 3 }), { a: 0 }, 9);
    expect(pairs(steps)).toEqual([
      [0, 1],
      [1, 2],
      [2, 0],
    ]);
    expect(() => nestGraph(3 as never, 1, 2)).toThrow(TypeError);
    expect(() => nestGraph((x: number) => x, 1, -1)).toThrow(RangeError);
  });

  it('tags the edges by function (taggedNestGraph)', () => {
    // Cayley graph of the integers modulo 5 with the steps +1 and +2.
    const g = taggedNestGraph([(x: number) => (x + 1) % 5, (x: number) => (x + 2) % 5], 0, 5);
    expect(g.nodes).toHaveLength(5);
    expect(g.edges).toHaveLength(10);
    edgeRules(g).forEach(([from, to], i) => {
      expect(Number(to)).toBe((Number(from) + 1 + Number(edgeTags(g)[i])) % 5);
    });
    const named = taggedNestGraph(
      { double: (x: number) => 2 * x, next: (x: number) => x + 1 },
      1,
      1
    );
    // 1 -> 2 by both functions: two parallel edges.
    expect(named.isMultigraph()).toBe(true);
    expect(edgeTags(named)).toEqual(['double', 'next']);
    expect(() => taggedNestGraph([3] as never, 1, 1)).toThrow(TypeError);
  });

  it('reads a relation (relationGraph)', () => {
    const divides = relationGraph(
      (a: number, b: number) => a !== b && b % a === 0,
      [1, 2, 3, 4, 6]
    );
    expect(divides.directed).toBe(true);
    expect(edgeRules(divides)).toEqual([
      ['1', '2'],
      ['1', '3'],
      ['1', '4'],
      ['1', '6'],
      ['2', '4'],
      ['2', '6'],
      ['3', '6'],
    ]);
    const near = relationGraph((a: number, b: number) => Math.abs(a - b) === 1, [0, 1, 2]);
    expect(near.directed).toBe(false);
    expect(pairs(near)).toEqual([
      [0, 1],
      [1, 2],
    ]);
    expect(relationGraph(() => true, ['x', 'y']).edges).toHaveLength(3);
    expect(relationGraph(() => true, []).nodes).toHaveLength(0);
    expect(() => relationGraph(null as never, [])).toThrow(TypeError);
  });

  it('builds paths, trees and other families', () => {
    expect(vertexList(pathGraph(['x', 'y', 'z']))).toEqual(['x', 'y', 'z']);
    expect(pairs(pathGraph(4))).toEqual([
      [0, 1],
      [1, 2],
      [2, 3],
    ]);
    expect(pathGraph(0).nodes).toHaveLength(0);
    expect(isPathGraph(pathGraph(3, { directed: true }))).toBe(true);
    const t = treeGraph(['b', 'c', 'd'], ['a', 'a', 'c']);
    expect(edgeRules(t)).toEqual([
      ['a', 'b'],
      ['a', 'c'],
      ['c', 'd'],
    ]);
    expect(
      treeGraph([
        [0, 1],
        [1, 2],
      ]).edges
    ).toHaveLength(2);
    expect(() =>
      treeGraph([
        [0, 1],
        [1, 2],
        [2, 0],
      ])
    ).toThrow(RangeError);
    expect(() =>
      treeGraph([
        [0, 1],
        [2, 3],
      ])
    ).toThrow(RangeError);
    // Generalized Petersen graphs: 2n vertices of degree 3.
    const mobiusKantor = petersenGraph(8, 3);
    expect(mobiusKantor.degree()).toEqual(new Array(16).fill(3));
    expect(torusGraph([4, 4]).degree()).toEqual(new Array(16).fill(4));
    expect(turanGraph(7, 3).edges).toHaveLength(16);
    expect(starGraph(1).edges).toHaveLength(0);
    expect(() => wheelGraph(3)).toThrow(RangeError);
    expect(() => petersenGraph(5, 3)).toThrow(RangeError);
    expect(() => pathGraph(-1)).toThrow(RangeError);
  });
});

describe('#1661 presentation properties', () => {
  it('stores labels, shapes, sizes and styles', () => {
    expect(vertexLabels(roads)).toEqual([undefined, undefined, undefined, undefined]);
    expect(vertexLabels(setVertexLabels(roads, 'name'))).toEqual(['a', 'b', 'c', 'd']);
    const labeled = setVertexLabels(setVertexLabels(roads, 'index'), ['b', 'c'], 'city');
    expect(vertexLabels(labeled)).toEqual(['0', 'city', 'city', '3']);
    expect(vertexLabels(setVertexLabels(setVertexWeight(roads, 0, 4), 'weight'))[0]).toBe('4');
    expect(() => setVertexLabels(roads, 'color' as never)).toThrow(TypeError);

    expect(vertexShape(roads)).toEqual(['circle', 'circle', 'circle', 'circle']);
    const triangle: [number, number][] = [
      [-1, -1],
      [1, -1],
      [0, 1],
    ];
    const shaped = setVertexShape(setVertexShape(roads, 'square'), 'd', triangle);
    expect(vertexShape(shaped)).toEqual(['square', 'square', 'square', triangle]);
    expect(() => setVertexShape(roads, 'blob' as never)).toThrow(TypeError);
    expect(() => setVertexShape(roads, triangle.slice(1))).toThrow(RangeError);

    const draw: VertexShapeFunction = (center) => [{ kind: 'circle', center, radius: 1 }];
    expect(vertexShapeFunction(setVertexShapeFunction(roads, 'a', draw))).toEqual([
      draw,
      undefined,
      undefined,
      undefined,
    ]);
    expect(() => setVertexShapeFunction(roads, 1 as never)).toThrow(TypeError);

    expect(vertexSize(roads)).toEqual([undefined, undefined, undefined, undefined]);
    expect(vertexSize(setVertexSize(setVertexSize(roads, 0.5), 'b', [1, 2]))).toEqual([
      0.5,
      [1, 2],
      0.5,
      0.5,
    ]);
    expect(() => setVertexSize(roads, 0)).toThrow(RangeError);
    expect(() => setVertexSize(roads, NaN)).toThrow(RangeError);

    const styled = setVertexStyle(setVertexStyle(roads, { fill: 'white' }), 'a', {
      strokeWidth: 2,
    });
    expect(vertexStyle(styled).slice(0, 2)).toEqual([
      { fill: 'white', strokeWidth: 2 },
      { fill: 'white' },
    ]);
    expect(() => setVertexStyle(roads, { opacity: 1 } as never)).toThrow(TypeError);
  });

  it('stores coordinates', () => {
    const square: [number, number][] = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    const placed = setVertexCoordinates(roads, square);
    expect(vertexCoordinates(placed)).toEqual(square);
    expect(vertexCoordinates(setVertexCoordinates(placed, 'c', [5, 5]))[2]).toEqual([5, 5]);
    expect(vertexCoordinates(subgraph(placed, ['b', 'd']))).toEqual([
      [1, 0],
      [0, 1],
    ]);
    expect(vertexCoordinates(roads)).toHaveLength(4);
    const ring = vertexCoordinates(setVertexCoordinates(cycleGraph(4), { method: 'circular' }));
    expect(ring[1][0]).toBeCloseTo(0, 12);
    expect(() => setVertexCoordinates(roads, square.slice(1))).toThrow(RangeError);
    expect(() => setVertexCoordinates(roads, 'a', [0, NaN])).toThrow(RangeError);
    expect(() => setVertexCoordinates(roads, 'a', [0] as never)).toThrow(TypeError);
  });
});

describe('#1661 edge cases', () => {
  it('handles the graph without vertices', () => {
    const none = graph();
    const lists: ((g: Graph) => unknown[])[] = [
      vertexList,
      vertexInDegree,
      vertexOutDegree,
      vertexWeight,
      vertexCapacity,
      vertexCoordinates,
      vertexJaccardSimilarity,
      weaklyConnectedGraphComponents,
      planarFaceList,
      radialityCentrality,
      statusCentrality,
    ];
    for (const f of lists) expect(f(none)).toEqual([]);
    for (const f of [planarGraph, simpleGraph, transitiveClosureGraph, transitiveReductionGraph]) {
      expect(f(none).nodes).toHaveLength(0);
    }
    expect(vertexChromaticNumber(none)).toBe(0);
    expect(vertexChromaticNumber(graph(3))).toBe(1);
    expect(vertexChromaticNumber(completeGraph(6))).toBe(6);
  });

  it('refuses wrong arguments', () => {
    const c5 = cycleGraph(5);
    const bad: ((g: GraphInput) => unknown)[] = [
      vertexList,
      planarGraph,
      weaklyConnectedGraphComponents,
      shortestPathFunction,
      isTreeGraph,
      vertexJaccardSimilarity,
      vertexChromaticNumber,
      transitiveClosureGraph,
    ];
    for (const f of bad) {
      expect(() => f('graph' as never), f.name).toThrow(TypeError);
      expect(() => f(undefined as never), f.name).toThrow(TypeError);
    }
    expect(() => vertexComponent(c5, 9)).toThrow(RangeError);
    expect(() => vertexComponent(c5, 0, 1.5)).toThrow(RangeError);
    expect(() => vertexComponent(c5, 0, NaN)).toThrow(RangeError);
    expect(() => neighborhoodGraph(c5, 0, -1)).toThrow(RangeError);
    expect(() => vertexChromaticNumber([[1]])).toThrow(RangeError);
    expect(() => statusCentrality(c5, { alpha: 0.6 })).toThrow();
    expect(() => statusCentrality(c5, { alpha: 0 })).toThrow(RangeError);
    const negative = weightedAdjacencyGraph([
      [0, 1],
      [-2, 0],
    ]);
    expect(() => shortestPathFunction(negative)).toThrow(RangeError);
    expect(() => shortestPathFunction(c5)(0, 9)).toThrow(RangeError);
  });
});
