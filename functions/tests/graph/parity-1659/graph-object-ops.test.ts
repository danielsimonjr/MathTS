/**
 * Tests for the Graph / Digraph object model and immutable graph operations (#1659).
 * Also verifies zero collisions with existing `addNode`, `degree`, and `simplify` exports.
 */

import { describe, it, expect } from 'vitest';
import {
  Digraph,
  Graph,
  addEdge,
  addGraphNode,
  addGraphVertex,
  addNode as scalarMutateAddNode,
  addVertex,
  adjacencyGraph,
  adjacencyList,
  annotationValue,
  booleanGraph,
  degree as polyDegree,
  digraph,
  directedEdge,
  directedGraph,
  edgeAdd,
  edgeCapacity,
  edgeCount,
  findEdge,
  findNode,
  flipEdge,
  graph,
  graphDegree,
  graphUnion,
  inDegree,
  inEdges,
  isDirectedGraph,
  isGraphLike,
  isMultigraph,
  neighbors,
  numEdges,
  numNodes,
  outDegree,
  outEdges,
  predecessors,
  reorderNodes,
  rmEdge,
  rmNode,
  setAnnotationValue,
  setEdgeCapacity,
  simplify as casSimplify,
  simplifyGraph,
  subgraph,
  successors,
  vertexDegree,
} from '../../../src/index.js';

describe('Graph / Digraph object model and operations (#1659)', () => {
  describe('name-collision preservation', () => {
    it('preserves existing top-level addNode, degree, and simplify exports', () => {
      // Polynomial degree
      expect(polyDegree([1, 2, 3])).toBe(2);
      // CAS simplify
      expect(typeof casSimplify).toBe('function');
      // Symbolic regression addNode
      expect(typeof scalarMutateAddNode).toBe('function');
      expect(addGraphNode).not.toBe(scalarMutateAddNode);
      expect(vertexDegree).not.toBe(polyDegree);
      expect(simplifyGraph).not.toBe(casSimplify);
      expect(addGraphVertex).toBe(addGraphNode);
      expect(addVertex(graph(), 2).numNodes()).toBe(2);
      expect(graphDegree).toBe(vertexDegree);
    });
  });

  describe('graph() and digraph() constructors', () => {
    it('constructs empty and edgeless graphs', () => {
      const g0 = graph();
      expect(g0).toBeInstanceOf(Graph);
      expect(g0.directed).toBe(false);
      expect(isGraphLike(g0)).toBe(true);
      expect(isGraphLike({})).toBe(false);
      expect(g0.numNodes()).toBe(0);
      expect(g0.numEdges()).toBe(0);
      expect(g0.toAdjacency()).toEqual([]);

      const d0 = digraph();
      expect(d0).toBeInstanceOf(Digraph);
      expect(d0.directed).toBe(true);
      expect(d0.numNodes()).toBe(0);

      const g3 = graph(3, ['A', 'B', 'C']);
      expect(g3.numNodes()).toBe(3);
      expect(g3.nodes.map((n) => n.name)).toEqual(['A', 'B', 'C']);
      expect(g3.toAdjacency()).toEqual([
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ]);
    });

    it('constructs from MATLAB s/t edge arrays, weights, names, and spec objects', () => {
      const g = graph([0, 1, 2], [1, 2, 0], [2, 3, 4]);
      expect(g.numNodes()).toBe(3);
      expect(g.numEdges()).toBe(3);
      expect(g.toAdjacency()).toEqual([
        [0, 2, 4],
        [2, 0, 3],
        [4, 3, 0],
      ]);

      const named = digraph(['A', 'B', 'C'], ['B', 'C', 'A'], [1, 2, 3]);
      expect(named.nodes.map((n) => n.name)).toEqual(['A', 'B', 'C']);
      expect(named.findNode('B')).toBe(1);
      expect(named.findNode('Z')).toBe(-1);
      expect(named.toAdjacency()).toEqual([
        [0, 1, 0],
        [0, 0, 2],
        [3, 0, 0],
      ]);

      const de = directedEdge('X', 'Y', 5, { capacity: 10, attributes: { label: 'main' } });
      expect(de.directed).toBe(true);
      const fromEdgeObjs = digraph([de]);
      expect(fromEdgeObjs.numNodes()).toBe(2);
      expect(fromEdgeObjs.edges[0].weight).toBe(5);
      expect(fromEdgeObjs.edges[0].capacity).toBe(10);

      const fromSpec = graph({
        numNodes: 4,
        edges: [
          [0, 1, 2],
          [1, 1, 9],
          [2, 3],
        ],
        omitSelfLoops: true,
        annotations: { title: 'demo' },
      });
      expect(fromSpec.numNodes()).toBe(4);
      expect(fromSpec.numEdges()).toBe(2);
      expect(fromSpec.annotations.title).toBe('demo');
    });

    it('constructs from adjacency matrices and enforces symmetry for undirected graph()', () => {
      const sym = [
        [0, 2, 0],
        [2, 0, 5],
        [0, 5, 0],
      ];
      const g = graph(sym, ['u', 'v', 'w']);
      expect(g.numEdges()).toBe(2);
      expect(g.toAdjacency()).toEqual(sym);

      const asym = [
        [0, 1, 0],
        [0, 0, 2],
        [3, 0, 0],
      ];
      expect(() => graph(asym)).toThrow(RangeError);
      const gUpper = graph(asym, { triangle: 'upper' });
      expect(gUpper.numEdges()).toBe(2);
      const gLower = graph(asym, { triangle: 'lower' });
      expect(gLower.numEdges()).toBe(1);

      const d = digraph(asym);
      expect(d.toAdjacency()).toEqual(asym);

      // Copy constructors
      const dFromG = digraph(g);
      expect(dFromG.directed).toBe(true);
      expect(dFromG.numEdges()).toBe(4); // each undirected edge becomes 2 directed edges
      expect(g.clone().toAdjacency()).toEqual(sym);
    });

    it('rejects non-finite and invalid constructor inputs cleanly', () => {
      expect(() => graph(NaN)).toThrow(RangeError);
      expect(() => graph(Infinity)).toThrow(RangeError);
      expect(() => graph(-1)).toThrow(RangeError);
      expect(() => graph(1.5)).toThrow(RangeError);
      expect(() => digraph([0, 1, 2], [1, 2])).toThrow(RangeError);
      // MATLAB-style length-1 broadcast: [0, 1] -> [2] adds edges 0->2 and 1->2
      expect(digraph([0, 1], [2]).numEdges()).toBe(2);
      expect(() => digraph([0], [1], [NaN])).toThrow(RangeError);
      expect(() => graph(2, ['A', 'A'])).toThrow(RangeError);
      expect(() => directedEdge(-1, 0)).toThrow(RangeError);
      expect(() => directedEdge(0, 1, Infinity)).toThrow(RangeError);
    });
  });

  describe('immutable node/edge manipulation, queries, and multigraphs', () => {
    it('supports addGraphNode, addEdge, edgeAdd, rmEdge, rmNode immutably', () => {
      const g0 = graph(2, ['A', 'B']);
      const g1 = addGraphNode(g0, ['C', 'D']);
      expect(g0.numNodes()).toBe(2); // immutable
      expect(g1.numNodes()).toBe(4);
      expect(g1.addNode(1).numNodes()).toBe(5);
      expect(g1.addNode('E', { role: 'leaf' }).nodes[4].attributes?.role).toBe('leaf');

      const g2 = addEdge(g1, ['A', 'B', 'C'], ['B', 'C', 'D'], [1, 2, 3]);
      expect(g2.numEdges()).toBe(3);
      expect(edgeCount(g2)).toBe(3);
      expect(edgeCount(g2, 'A', 'B')).toBe(1);
      expect(edgeCount(g2, 'B', 'A')).toBe(1); // undirected
      expect(numNodes(g2)).toBe(4);
      expect(numEdges(g2)).toBe(3);

      // Parallel edge makes it a multigraph
      const mg = edgeAdd(g2, [
        ['A', 'B', 10],
        ['B', 'B', 4],
      ]);
      expect(isMultigraph(g2)).toBe(false);
      expect(isMultigraph(mg)).toBe(true);
      expect(edgeCount(mg, 'A', 'B')).toBe(2);
      expect(findEdge(mg, 'A', 'B')).toEqual([0, 3]);
      expect(findEdge(mg, ['A', 'C'], ['B', 'D'])).toEqual([[0, 3], [2]]);
      expect(findEdge(mg).s.length).toBe(5);

      // Simplify removes self-loops and merges parallel edges
      const simpFirst = simplifyGraph(mg);
      expect(isMultigraph(simpFirst)).toBe(false);
      expect(simpFirst.numEdges()).toBe(3);
      expect(simpFirst.toAdjacency()[0][1]).toBe(1);

      const simpSum = mg.simplify({ aggregation: 'sum', omitSelfLoops: false });
      expect(simpSum.toAdjacency()[0][1]).toBe(11);
      expect(simpSum.toAdjacency()[1][1]).toBe(4);

      const simpMin = simplifyGraph(mg, { aggregation: 'min' });
      const simpMax = simplifyGraph(mg, { aggregation: 'max' });
      const simpMean = simplifyGraph(mg, { aggregation: 'mean' });
      expect(simpMin.toAdjacency()[0][1]).toBe(1);
      expect(simpMax.toAdjacency()[0][1]).toBe(10);
      expect(simpMean.toAdjacency()[0][1]).toBe(5.5);

      // rmEdge by endpoints and by index
      const r1 = rmEdge(mg, 'A', 'B');
      expect(r1.numEdges()).toBe(3);
      const r2 = rmEdge(g2, 1);
      expect(r2.numEdges()).toBe(2);

      // rmNode removes node and incident edges
      const r3 = rmNode(g2, 'B');
      expect(r3.numNodes()).toBe(3);
      expect(r3.nodes.map((n) => n.name)).toEqual(['A', 'C', 'D']);
      expect(r3.numEdges()).toBe(1); // only C-D survives
    });

    it('computes degree, inDegree, outDegree, inEdges, outEdges, neighbors, predecessors, successors', () => {
      const d = digraph([0, 0, 1, 2, 1], [1, 2, 2, 0, 1], [1, 2, 3, 4, 5]);
      expect(d.degree()).toEqual([3, 4, 3]); // self-loop on 1 adds 2 (in + out)
      expect(vertexDegree(d)).toEqual([3, 4, 3]);
      expect(vertexDegree(d, 1)).toBe(4);
      expect(inDegree(d)).toEqual([1, 2, 2]);
      expect(inDegree(d, 0)).toBe(1);
      expect(outDegree(d)).toEqual([2, 2, 1]);
      expect(outDegree(d, 2)).toBe(1);

      expect(predecessors(d, 2)).toEqual([0, 1]);
      expect(successors(d, 0)).toEqual([1, 2]);
      expect(neighbors(d, 0)).toEqual([1, 2]);

      const ie = inEdges(d, 2);
      expect(ie.nodes).toEqual([0, 1]);
      expect(ie.edgeIndices).toEqual([1, 2]);
      const oe = outEdges(d, 0);
      expect(oe.nodes).toEqual([1, 2]);
      expect(oe.edgeIndices).toEqual([0, 1]);

      // flipEdge
      const flippedAll = flipEdge(d);
      expect(inDegree(flippedAll)).toEqual(outDegree(d));
      expect(outDegree(flippedAll)).toEqual(inDegree(d));
      const flippedOne = flipEdge(d, 0, 1);
      expect(flippedOne.edges[0].from).toBe(1);
      expect(flippedOne.edges[0].to).toBe(0);

      // Works directly on raw adjacency matrices
      const mat = [
        [0, 1, 0],
        [1, 0, 1],
        [0, 1, 0],
      ];
      expect(vertexDegree(mat)).toEqual([1, 2, 1]);
      expect(neighbors(mat, 1)).toEqual([0, 2]);
      expect(findNode(mat, 2)).toBe(2);
      expect(findNode(mat, 9)).toBe(-1);
    });

    it('supports reorderNodes, subgraph, adjacencyGraph, adjacencyList, directedGraph, isDirectedGraph', () => {
      const d = digraph(['A', 'B', 'C'], ['B', 'C', 'A'], [10, 20, 30]);
      const reordered = reorderNodes(d, ['C', 'A', 'B']);
      expect(reordered.nodes.map((n) => n.name)).toEqual(['C', 'A', 'B']);
      expect(reordered.toAdjacency()).toEqual([
        [0, 30, 0],
        [0, 0, 10],
        [20, 0, 0],
      ]);

      const sub = subgraph(d, ['A', 'B']);
      expect(sub.numNodes()).toBe(2);
      expect(sub.numEdges()).toBe(1);
      expect(sub.toAdjacency()).toEqual([
        [0, 10],
        [0, 0],
      ]);

      const agUndir = adjacencyGraph([
        [0, 2, 0],
        [2, 0, 3],
        [0, 3, 0],
      ]);
      expect(isDirectedGraph(agUndir)).toBe(false);
      expect(agUndir.toAdjacency()[0][1]).toBe(2);

      const agDir = adjacencyGraph([
        [0, 2, 0],
        [0, 0, 3],
        [0, 0, 0],
      ]);
      expect(isDirectedGraph(agDir)).toBe(true);
      expect(
        isDirectedGraph([
          [0, 1],
          [0, 0],
        ])
      ).toBe(true);
      expect(
        isDirectedGraph([
          [0, 1],
          [1, 0],
        ])
      ).toBe(false);

      expect(adjacencyList(agUndir)).toEqual([[1], [0, 2], [1]]);
      expect(adjacencyList(agUndir, 0, 1)).toEqual([1]);
      expect(adjacencyList(agUndir, 0, 2)).toEqual([1, 2]);

      const dgSym = directedGraph(agUndir, { mode: 'symmetric' });
      expect(dgSym.directed).toBe(true);
      expect(dgSym.numEdges()).toBe(4);

      const dgAcyc = directedGraph(agUndir, { mode: 'acyclic' });
      expect(dgAcyc.numEdges()).toBe(2);
      expect(dgAcyc.edges.every((e) => e.from < e.to)).toBe(true);

      const dgRand1 = directedGraph(agUndir, { mode: 'random', seed: 42 });
      const dgRand2 = directedGraph(agUndir, { mode: 'random', seed: 42 });
      expect(dgRand1.toAdjacency()).toEqual(dgRand2.toAdjacency());
    });

    it('supports graphUnion, booleanGraph, annotations, and edgeCapacity', () => {
      const g1 = graph([0, 1], [1, 2]);
      const g2 = graph([1, 2], [2, 3]);
      const u = graphUnion(g1, g2);
      expect(u.numNodes()).toBe(4);
      expect(u.numEdges()).toBe(3);

      // Named graph union merges matching names
      const ng1 = graph(['A'], ['B']);
      const ng2 = graph(['B'], ['C']);
      const nu = graphUnion(ng1, ng2);
      expect(nu.nodes.map((n) => n.name)).toEqual(['A', 'B', 'C']);
      expect(nu.numEdges()).toBe(2);

      // BooleanGraph operations
      const bAnd = booleanGraph('and', g1, g2);
      expect(bAnd.numEdges()).toBe(1); // edge (1, 2)
      const bOr = booleanGraph('or', g1, g2);
      expect(bOr.numEdges()).toBe(3);
      const bXor = booleanGraph('xor', g1, g2);
      expect(bXor.numEdges()).toBe(2); // (0, 1) and (2, 3)
      const bDiff = booleanGraph('difference', g1, g2);
      expect(bDiff.numEdges()).toBe(1); // (0, 1)
      const bCustom = booleanGraph((a, b) => !a && b, g1, g2);
      expect(bCustom.numEdges()).toBe(1); // (2, 3)

      // Annotations on graph, vertex, and edge
      let ag = graph([0], [1], [5]);
      ag = setAnnotationValue(ag, 'graph', 'source', 'unit-test');
      ag = setAnnotationValue(ag, 0, 'color', 'red');
      ag = setAnnotationValue(ag, [0, 1], 'label', 'highway');
      expect(annotationValue(ag, 'graph', 'source')).toBe('unit-test');
      expect(annotationValue(ag, 0, 'color')).toBe('red');
      expect(annotationValue(ag, [0, 1], 'label')).toBe('highway');
      expect(annotationValue(ag, { edgeIndex: 0 }, 'label')).toBe('highway');

      // EdgeCapacity defaults to weight and can be set explicitly
      expect(edgeCapacity(ag, 0, 1)).toBe(5);
      const capG = setEdgeCapacity(ag, 0, 1, 12);
      expect(edgeCapacity(capG, 0, 1)).toBe(12);
      expect(edgeCapacity(capG)).toEqual([
        [0, 12],
        [12, 0],
      ]);
      const capByIdx = setEdgeCapacity(ag, 0, 20);
      expect(edgeCapacity(capByIdx, 0, 1)).toBe(20);
    });
  });
});
