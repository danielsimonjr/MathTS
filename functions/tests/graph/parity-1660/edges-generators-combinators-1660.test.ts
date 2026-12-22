/**
 * Tests for #1660 (FN-GRAPH-1-p2):
 * - Edge accessors, editing, metadata, and predicates (22 rows):
 *   `edgeList`, `edgeRules`, `edgeIndex`, `edgeQ`, `edgeWeight`, `edgeWeightedGraphQ`,
 *   `edgeTags`, `edgeTaggedGraphQ`, `edgeLabels`, `edgeStyle`, `edgeShapeFunction`,
 *   `edgeContract`, `edgeDelete`, `graphQ`, `emptyGraphQ`, `loopFreeGraphQ`,
 *   `eulerianGraphQ`, `edgeCoverQ`, `independentEdgeSetQ`, `independentVertexSetQ`,
 *   `graphDensity`, `graphReciprocity`
 * - Deterministic generators (9 rows):
 *   `edgeTaggedGraph`, `gridGraph`, `hararyGraph`, `hypercubeGraph`, `knightTourGraph`,
 *   `kirchhoffGraph`, `incidenceGraph`, `incidenceList`, `expressionGraph`
 * - Combinators, indexing & presentation (14 rows):
 *   `graphComplement`, `graphDifference`, `graphIntersection`, `graphDisjointUnion`,
 *   `graphJoin`, `graphSum`, `graphPower`, `graphProduct`, `lineGraph`, `indexGraph`,
 *   `indexEdgeTaggedGraph`, `graphHighlight`, `graphHighlightStyle`, `graphLayout`
 */
import { describe, expect, it } from 'vitest';
import {
  edgeContract,
  edgeCoverQ,
  edgeDelete,
  edgeIndex,
  edgeLabels,
  edgeList,
  edgeQ,
  edgeRules,
  edgeShapeFunction,
  edgeStyle,
  edgeTaggedGraph,
  edgeTaggedGraphQ,
  edgeTags,
  edgeWeight,
  edgeWeightedGraphQ,
  emptyGraphQ,
  eulerianGraphQ,
  expressionGraph,
  graphComplement,
  graphDensity,
  graphDifference,
  graphDisjointUnion,
  graphHighlight,
  graphHighlightStyle,
  graphIntersection,
  graphJoin,
  graphLayout,
  graphPower,
  graphProduct,
  graphQ,
  graphReciprocity,
  graphSum,
  gridGraph,
  hararyGraph,
  hypercubeGraph,
  incidenceGraph,
  incidenceList,
  independentEdgeSetQ,
  independentVertexSetQ,
  indexEdgeTaggedGraph,
  indexGraph,
  kirchhoffGraph,
  knightTourGraph,
  lineGraph,
  loopFreeGraphQ,
  parse,
  type GraphP2Edge,
} from '../../../src/index.js';

describe('#1660 Edge accessors, metadata, editing, and predicates (22 rows)', () => {
  it('supports edgeList, edgeRules, edgeIndex, edgeQ, edgeTags, and edgeTaggedGraphQ', () => {
    const g = edgeTaggedGraph(
      ['a', 'b', 'c'],
      [
        ['a', 'b', 't1'],
        ['a', 'b', 't2'],
        ['b', 'c', 't3'],
      ]
    );
    expect(graphQ(g)).toBe(true);
    expect(edgeTaggedGraphQ(g)).toBe(true);
    expect(edgeTags(g)).toEqual(['t1', 't2', 't3']);
    expect(edgeTags(g, ['a', 'b'])).toEqual(['t1', 't2']);
    expect(edgeList(g)).toEqual([
      [0, 1, 't1'],
      [0, 1, 't2'],
      [1, 2, 't3'],
    ]);
    expect(edgeList(g, { includeTag: false })).toEqual([
      [0, 1],
      [0, 1],
      [1, 2],
    ]);
    expect(edgeList(g, { useNames: true })).toEqual([
      ['a', 'b', 't1'],
      ['a', 'b', 't2'],
      ['b', 'c', 't3'],
    ]);
    expect(edgeRules(g)).toEqual([
      { from: 0, to: 1, directed: false, tag: 't1', weight: 1 },
      { from: 0, to: 1, directed: false, tag: 't2', weight: 1 },
      { from: 1, to: 2, directed: false, tag: 't3', weight: 1 },
    ]);
    expect(edgeIndex(g, ['a', 'b', 't2'])).toBe(1);
    expect(edgeIndex(g, ['b', 'a', 't1'])).toBe(0);
    expect(edgeIndex(g, ['a', 'c'])).toBe(-1);
    expect(edgeIndex(g, ['a', 'b', 't2'], { oneBased: true })).toBe(2);
    expect(edgeQ(g, ['a', 'b', 't1'])).toBe(true);
    expect(edgeQ(g, ['b', 'a', 't2'])).toBe(true);
    expect(edgeQ(g, ['a', 'b', 'missing'])).toBe(false);
    expect(edgeQ(g, ['a', 'c'])).toBe(false);

    // Non-tagged simple matrix
    const mat = [
      [0, 1, 0],
      [1, 0, 1],
      [0, 1, 0],
    ];
    expect(edgeTaggedGraphQ(mat)).toBe(false);
    expect(edgeList(mat)).toEqual([
      [0, 1],
      [1, 2],
    ]);
  });

  it('supports edgeWeight, edgeWeightedGraphQ, edgeLabels, edgeStyle, and edgeShapeFunction', () => {
    const base = gridGraph([2, 2]); // 4 vertices, 4 edges
    const firstEdge = edgeList(base)[0];
    expect(edgeWeightedGraphQ(base)).toBe(false);
    expect(edgeWeight(base)).toEqual([1, 1, 1, 1]);

    const weighted = edgeWeight(base, [2.5, 3, 4, 5]);
    expect(edgeWeightedGraphQ(weighted)).toBe(true);
    expect(edgeWeight(weighted)).toEqual([2.5, 3, 4, 5]);
    expect(edgeWeight(weighted, firstEdge)).toBe(2.5);

    const updated = edgeWeight(weighted, firstEdge, 9.5);
    expect(edgeWeight(updated, firstEdge)).toBe(9.5);
    expect(edgeWeight(weighted, firstEdge)).toBe(2.5); // immutability

    const labeled = edgeLabels(base, ['e0', 'e1', 'e2', 'e3']);
    expect(edgeLabels(labeled)).toEqual(['e0', 'e1', 'e2', 'e3']);
    const relabeled = edgeLabels(labeled, firstEdge, 'top');
    expect(edgeLabels(relabeled)[0]).toBe('top');
    const autoLabeled = edgeLabels(base, 'EdgeWeight');
    expect(edgeLabels(autoLabeled)).toEqual([1, 1, 1, 1]);

    const styled = edgeStyle(base, { color: 'red', width: 2 });
    expect(edgeStyle(styled)).toEqual({
      globalStyle: { color: 'red', width: 2 },
      perEdgeStyles: [null, null, null, null],
    });
    const perEdgeStyled = edgeStyle(base, (e: GraphP2Edge) => `w=${e.weight}`);
    expect(edgeStyle(perEdgeStyled)).toEqual({
      globalStyle: null,
      perEdgeStyles: ['w=1', 'w=1', 'w=1', 'w=1'],
    });

    const shaped = edgeShapeFunction(base, 'CurvedArc');
    expect(edgeShapeFunction(shaped)).toBe('CurvedArc');
    const customShape = (pts: readonly (readonly number[])[]) => pts;
    const customShaped = edgeShapeFunction(base, customShape);
    expect(edgeShapeFunction(customShaped)).toBe(customShape);

    expect(() => edgeWeight(base, [1, 2])).toThrow(RangeError);
    expect(() => edgeWeight(base, firstEdge, NaN)).toThrow(RangeError);
    expect(() => edgeWeight(base, [0, 3])).toThrow(RangeError);
  });

  it('supports edgeContract and edgeDelete preserving immutability', () => {
    // 4-cycle C_4: 0-1-3-2-0; contracting (0, 1) yields a triangle C_3
    const c4 = gridGraph([2, 2]);
    const contracted = edgeContract(c4, [0, 1], { removeSelfLoops: true, simple: true });
    expect(contracted.nodes.length).toBe(3);
    expect(contracted.edges.length).toBe(3);
    expect(loopFreeGraphQ(contracted)).toBe(true);

    // Contracting with self-loop preservation
    const withLoop = edgeContract(c4, [0, 1], { removeSelfLoops: false, simple: false });
    expect(withLoop.nodes.length).toBe(3);
    expect(withLoop.edges.length).toBe(3); // remaining 3 edges become a triangle

    // Edge delete (single edge & list of edges)
    const delOne = edgeDelete(c4, [0, 1]);
    expect(delOne.edges.length).toBe(3);
    expect(edgeQ(delOne, [0, 1])).toBe(false);
    expect(c4.edges.length).toBe(4); // original untouched

    const delTwo = edgeDelete(c4, [
      [0, 1],
      [2, 3],
    ]);
    expect(delTwo.edges.length).toBe(2);
  });

  it('verifies graphQ, emptyGraphQ, loopFreeGraphQ, eulerianGraphQ, edgeCoverQ, independentEdgeSetQ, independentVertexSetQ', () => {
    const c4 = gridGraph([2, 2]);
    expect(graphQ(c4)).toBe(true);
    expect(
      graphQ([
        [0, 1],
        [1, 0],
      ])
    ).toBe(false); // raw matrix is not a Graph object (Wolfram GraphQ)
    expect(graphQ([[0, 1, 2]])).toBe(false);
    expect(graphQ(null)).toBe(false);
    expect(graphQ(123)).toBe(false);

    expect(emptyGraphQ([])).toBe(true);
    expect(
      emptyGraphQ([
        [0, 0],
        [0, 0],
      ])
    ).toBe(true);
    expect(emptyGraphQ(c4)).toBe(false);

    const loopGraph = edgeTaggedGraph(
      [0, 1],
      [
        [0, 0],
        [0, 1],
      ]
    );
    expect(loopFreeGraphQ(c4)).toBe(true);
    expect(loopFreeGraphQ(loopGraph)).toBe(false);

    // Eulerian: C_4 is Eulerian (all deg 2), P_3 is not, K_4 is not (all deg 3), K_5 is Eulerian (all deg 4)
    expect(eulerianGraphQ(c4)).toBe(true);
    expect(eulerianGraphQ(edgeDelete(c4, [0, 1]))).toBe(false);
    expect(eulerianGraphQ(hararyGraph(3, 4))).toBe(false); // K_4
    expect(eulerianGraphQ(hararyGraph(4, 5))).toBe(true); // K_5

    // Directed Eulerian: directed 3-cycle vs broken cycle
    const dirC3 = edgeTaggedGraph(
      [0, 1, 2],
      [
        [0, 1],
        [1, 2],
        [2, 0],
      ],
      { directed: true }
    );
    expect(eulerianGraphQ(dirC3)).toBe(true);
    expect(eulerianGraphQ(edgeDelete(dirC3, [2, 0]))).toBe(false);

    // Edge cover, independent edge set (matching), independent vertex set on C_4 (0-1-3-2-0 in gridGraph([2,2]))
    const c4Edges = edgeList(c4);
    expect(
      edgeCoverQ(c4, [
        [0, 1],
        [2, 3],
      ])
    ).toBe(true);
    expect(edgeCoverQ(c4, [[0, 1]])).toBe(false);
    expect(edgeCoverQ(c4, [[0, 3]])).toBe(false); // (0,3) is not an edge of gridGraph([2,2])

    expect(
      independentEdgeSetQ(c4, [
        [0, 1],
        [2, 3],
      ])
    ).toBe(true);
    expect(
      independentEdgeSetQ(c4, [
        [0, 1],
        [1, 3],
      ])
    ).toBe(false); // shares vertex 1
    expect(c4Edges.length).toBe(4);

    expect(independentVertexSetQ(c4, [0, 3])).toBe(true);
    expect(independentVertexSetQ(c4, [0, 1])).toBe(false);
    expect(independentVertexSetQ(c4, [])).toBe(true);

    // Graph density & reciprocity on directed & undirected graphs
    expect(graphDensity(hararyGraph(3, 4))).toBeCloseTo(1, 12);
    expect(graphDensity(edgeTaggedGraph([0, 1, 2], []))).toBe(0);
    expect(graphReciprocity(dirC3)).toBe(0);
    const dirMutual = edgeTaggedGraph(
      [0, 1, 2],
      [
        [0, 1],
        [1, 0],
        [1, 2],
      ],
      { directed: true }
    );
    expect(graphReciprocity(dirMutual)).toBeCloseTo(2 / 3, 12);
  });
});

describe('#1660 Deterministic generators (9 rows)', () => {
  it('constructs gridGraph, hararyGraph, hypercubeGraph, and knightTourGraph with exact counts', () => {
    const g34 = gridGraph([3, 4]);
    expect(g34.nodes.length).toBe(12);
    expect(g34.edges.length).toBe(3 * 3 + 4 * 2); // 17 edges

    const g222 = gridGraph([2, 2, 2]);
    expect(g222.nodes.length).toBe(8);
    expect(g222.edges.length).toBe(12); // isomorphic to Q_3

    const q4 = hypercubeGraph(4);
    expect(q4.nodes.length).toBe(16);
    expect(q4.edges.length).toBe(32); // n * 2^(n-1)
    expect(hypercubeGraph(0).nodes.length).toBe(1);
    expect(hypercubeGraph(0).edges.length).toBe(0);

    // Harary graph H_{k,n}: ceil(k*n / 2) edges
    const h37 = hararyGraph(3, 7);
    expect(h37.nodes.length).toBe(7);
    expect(h37.edges.length).toBe(Math.ceil((3 * 7) / 2)); // 11 edges
    const h46 = hararyGraph(4, 6);
    expect(h46.nodes.length).toBe(6);
    expect(h46.edges.length).toBe(12);
    const h36 = hararyGraph(3, 6);
    expect(h36.nodes.length).toBe(6);
    expect(h36.edges.length).toBe(9);

    // KnightTourGraph(8, 8): 64 squares, exact edge count = 4*(m-1)*(n-2) + ... = 168 for 8x8
    // Actually on m x n board: 2*(m-1)*(n-2) + 2*(m-2)*(n-1) = 2*7*6 + 2*6*7 = 168!
    const kt8 = knightTourGraph(8, 8);
    expect(kt8.nodes.length).toBe(64);
    expect(kt8.edges.length).toBe(168);
    const kt33 = knightTourGraph(3, 3);
    expect(kt33.nodes.length).toBe(9);
    expect(kt33.edges.length).toBe(8); // center isolated, outer 8 form C_8

    expect(() => hararyGraph(5, 5)).toThrow(RangeError);
    expect(() => hypercubeGraph(-1)).toThrow(RangeError);
    expect(() => gridGraph([])).toThrow(RangeError);
    expect(() => knightTourGraph(0, 4)).toThrow(RangeError);
  });

  it('constructs kirchhoffGraph, incidenceGraph, incidenceList, and expressionGraph', () => {
    // Weighted undirected Laplacian of a triangle (weights 2, 3, 5)
    const L = [
      [5, -2, -3],
      [-2, 7, -5],
      [-3, -5, 8],
    ];
    const kg = kirchhoffGraph(L);
    expect(kg.directed).toBe(false);
    expect(kg.nodes.length).toBe(3);
    expect(kg.edges.length).toBe(3);
    expect(edgeWeight(kg)).toEqual([2, 3, 5]);
    expect(edgeWeightedGraphQ(kg)).toBe(true);

    // Multi-edge unweighted mode
    const kgMulti = kirchhoffGraph(
      [
        [2, -2],
        [-2, 2],
      ],
      { weighted: false }
    );
    expect(kgMulti.edges.length).toBe(2);

    // Reject positive off-diagonal entry
    expect(() =>
      kirchhoffGraph([
        [1, 1],
        [1, 1],
      ])
    ).toThrow(RangeError);

    // Undirected incidence matrix of K_3 (3 x 3)
    const B = [
      [1, 0, 1],
      [1, 1, 0],
      [0, 1, 1],
    ];
    const ig = incidenceGraph(B);
    expect(ig.directed).toBe(false);
    expect(ig.nodes.length).toBe(3);
    expect(edgeList(ig)).toEqual([
      [0, 1],
      [1, 2],
      [0, 2],
    ]);

    // Directed incidence matrix (Wolfram convention: -1 source, +1 target)
    const Bd = [
      [-1, 0],
      [1, -1],
      [0, 1],
    ];
    const igDir = incidenceGraph(Bd);
    expect(igDir.directed).toBe(true);
    expect(edgeList(igDir)).toEqual([
      [0, 1],
      [1, 2],
    ]);

    // IncidenceList on path P_4: 0-1-2-3
    const p4 = gridGraph([4]);
    expect(incidenceList(p4, 0, 1)).toEqual([[0, 1]]);
    expect(incidenceList(p4, 0, 2)).toEqual([
      [0, 1],
      [1, 2],
    ]);
    expect(incidenceList(p4, [0, 3], 1)).toEqual([
      [0, 1],
      [2, 3],
    ]);

    // ExpressionGraph from S-expression, parsed AST, and string expression
    const egSexpr = expressionGraph(['Plus', 'x', ['Times', 2, 'y']]);
    expect(egSexpr.directed).toBe(true);
    expect(egSexpr.nodes.length).toBe(5);
    expect(egSexpr.edges.length).toBe(4);
    expect(egSexpr.nodes[0].name).toBe('Plus');

    const egStr = expressionGraph('sin(x) + 2 * y');
    expect(egStr.nodes.length).toBeGreaterThanOrEqual(5);
    expect(egStr.edges.length).toBe(egStr.nodes.length - 1);

    const ast = parse('a + b * c');
    const egAst = expressionGraph(ast);
    expect(egAst.nodes.length).toBe(5);
    expect(egAst.edges.length).toBe(4);

    expect(() => expressionGraph(null)).toThrow(TypeError);
  });
});

describe('#1660 Combinators, indexing, highlight, and layout (14 rows)', () => {
  it('computes graphComplement, graphDifference, graphIntersection, graphDisjointUnion, graphJoin, graphSum', () => {
    const p3 = gridGraph([3]); // 0-1-2
    const comp = graphComplement(p3);
    expect(comp.nodes.length).toBe(3);
    expect(edgeList(comp)).toEqual([[0, 2]]);
    // Double complement restores simple graph
    expect(edgeList(graphComplement(comp))).toEqual([
      [0, 1],
      [1, 2],
    ]);

    const k3 = hararyGraph(2, 3);
    const diff = graphDifference(k3, p3);
    expect(edgeList(diff)).toEqual([[0, 2]]);

    const inter = graphIntersection(k3, p3);
    expect(edgeList(inter)).toEqual([
      [0, 1],
      [1, 2],
    ]);

    const du = graphDisjointUnion(k3, p3);
    expect(du.nodes.length).toBe(6);
    expect(du.edges.length).toBe(5);

    // Join of K_2 and K_2 is K_4 (4 vertices, 6 edges)
    const k2 = gridGraph([2]);
    const join = graphJoin(k2, k2);
    expect(join.nodes.length).toBe(4);
    expect(join.edges.length).toBe(6);

    // Sum of two edge-disjoint subgraphs on shared vertex names
    const gA = edgeTaggedGraph(['a', 'b', 'c'], [['a', 'b']]);
    const gB = edgeTaggedGraph(
      ['b', 'c', 'd'],
      [
        ['b', 'c'],
        ['c', 'd'],
      ]
    );
    const summed = graphSum(gA, gB);
    expect(summed.nodes.length).toBe(4);
    expect(summed.edges.length).toBe(3);
  });

  it('computes graphPower, graphProduct, lineGraph, indexGraph, and indexEdgeTaggedGraph', () => {
    // P_4^2 adds (0,2) and (1,3) -> 5 edges total
    const p4 = gridGraph([4]);
    const p4Sq = graphPower(p4, 2);
    expect(p4Sq.edges.length).toBe(5);
    expect(edgeQ(p4Sq, [0, 2])).toBe(true);
    expect(edgeQ(p4Sq, [1, 3])).toBe(true);
    expect(graphPower(p4, 0).edges.length).toBe(0);

    // Cartesian product P_2 □ P_3 = GridGraph([2, 3]) (6 vertices, 7 edges)
    const p2 = gridGraph([2]);
    const p3 = gridGraph([3]);
    const cart = graphProduct(p2, p3, 'Cartesian');
    expect(cart.nodes.length).toBe(6);
    expect(cart.edges.length).toBe(7);

    // Strong product P_2 ⊠ P_2 = K_4 (4 vertices, 6 edges)
    const strong = graphProduct(p2, p2, 'Strong');
    expect(strong.nodes.length).toBe(4);
    expect(strong.edges.length).toBe(6);

    // Tensor (categorical) product K_2 × K_2 = 2 disjoint edges (4 vertices, 2 edges)
    const tensor = graphProduct(p2, p2, 'Tensor');
    expect(tensor.nodes.length).toBe(4);
    expect(tensor.edges.length).toBe(2);

    // Lexicographic product P_2[K_2] = K_4 (4 vertices, 6 edges)
    const lex = graphProduct(p2, p2, 'Lexicographic');
    expect(lex.nodes.length).toBe(4);
    expect(lex.edges.length).toBe(6);

    // Line graph of K_{1,3} (star with 3 leaves) is K_3 (3 vertices, 3 edges)
    const star3 = edgeTaggedGraph(
      [0, 1, 2, 3],
      [
        [0, 1],
        [0, 2],
        [0, 3],
      ]
    );
    const lg = lineGraph(star3);
    expect(lg.nodes.length).toBe(3);
    expect(lg.edges.length).toBe(3);

    // IndexGraph and IndexEdgeTaggedGraph (numbers parallel edges per vertex pair starting at `start`)
    const named = edgeTaggedGraph(
      ['x', 'y', 'z'],
      [
        ['x', 'y', 'a'],
        ['x', 'y', 'b'],
        ['y', 'z', 'c'],
      ]
    );
    const idx1 = indexGraph(named, 1);
    expect(idx1.nodes.map((nd) => nd.name)).toEqual(['1', '2', '3']);
    const idxTag = indexEdgeTaggedGraph(named, 10);
    expect(edgeTags(idxTag)).toEqual([10, 11, 10]);
    expect(edgeTaggedGraphQ(idxTag)).toBe(true);
  });

  it('supports graphHighlight, graphHighlightStyle, and deterministic graphLayout methods', () => {
    const g = gridGraph([2, 3]);
    const hl = graphHighlight(g, [0, 1, [0, 1]], 'Thick');
    expect(hl.annotations?.highlight).toBeDefined();
    expect(graphHighlightStyle(hl)).toBe('Thick');
    const hl2 = graphHighlightStyle(hl, { color: 'orange' });
    expect(graphHighlightStyle(hl2)).toEqual({ color: 'orange' });

    for (const method of [
      'Circular',
      'Grid',
      'Spectral',
      'SpringElectrical',
      'Spring',
      'Random',
      'Bipartite',
      'Radial',
    ] as const) {
      const layout = graphLayout(g, method, { dimension: 2, seed: 7 });
      expect(layout.method).toBe(method);
      expect(layout.dimension).toBe(2);
      expect(layout.coordinates.length).toBe(6);
      for (const pt of layout.coordinates) {
        expect(pt.length).toBe(2);
        expect(Number.isFinite(pt[0])).toBe(true);
        expect(Number.isFinite(pt[1])).toBe(true);
      }
    }
    const layout3d = graphLayout(hypercubeGraph(3), 'Spectral', { dimension: 3 });
    expect(layout3d.coordinates.length).toBe(8);
    expect(layout3d.coordinates[0].length).toBe(3);
  });
});
