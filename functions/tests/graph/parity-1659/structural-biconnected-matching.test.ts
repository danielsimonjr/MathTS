/**
 * Tests for structural graph measures, biconnected components, block-cut tree,
 * cycle basis, dominator trees, rectangular Hungarian assignment, and
 * MATLAB `matchpairs` (#1659).
 *
 * Rectangular assignment oracles pinned from SciPy 1.18.1 (`scipy.optimize.linear_sum_assignment`)
 * and exact brute-force enumeration in Python 3.12.
 */

import { describe, it, expect } from 'vitest';
import { invokeRuntime } from '../../helpers/runtime-call.js';
import {
  bcTree,
  biconnectedComponents,
  completeGraph,
  condensation,
  connectedGraphComponents,
  cycleBasis,
  cycleGraph,
  degreeCentrality,
  digraph,
  dominatorTreeGraph,
  dominatorVertexList,
  eccentricityCentrality,
  edgeBetweennessCentrality,
  edgeConnectivity,
  globalClusteringCoefficient,
  graph,
  graphAssortativity,
  graphDiameter,
  hasCycles,
  hungarian,
  incidence,
  incidenceMatrix,
  isBipartiteGraph,
  isCompleteGraph,
  isDAG,
  isomorphism,
  matchPairs,
  nearest,
  reorderNodes,
  shortestPathTree,
  transClosure,
  transReduction,
} from '../../../src/index.js';

describe('structural graph measures, biconnectivity, dominators & matching (#1659)', () => {
  describe('predicates: isBipartiteGraph, isDAG, hasCycles, isCompleteGraph', () => {
    it('classifies bipartite and non-bipartite graphs accurately', () => {
      expect(isBipartiteGraph(graph())).toBe(true);
      expect(isBipartiteGraph(graph(4))).toBe(true);
      expect(isBipartiteGraph(cycleGraph(4))).toBe(true);
      expect(isBipartiteGraph(cycleGraph(6))).toBe(true);
      expect(isBipartiteGraph(completeGraph([3, 3]))).toBe(true);
      expect(isBipartiteGraph(cycleGraph(3))).toBe(false);
      expect(isBipartiteGraph(cycleGraph(5))).toBe(false);
      // Self-loop breaks bipartiteness
      expect(isBipartiteGraph(graph([0], [0]))).toBe(false);
    });

    it('detects DAGs and cycles for both directed and undirected graphs', () => {
      const dag = digraph([0, 0, 1, 2], [1, 2, 3, 3]);
      expect(isDAG(dag)).toBe(true);
      expect(hasCycles(dag)).toBe(false);

      const cyclic = digraph([0, 1, 2], [1, 2, 0]);
      expect(isDAG(cyclic)).toBe(false);
      expect(hasCycles(cyclic)).toBe(true);

      // Self-loop in digraph is a cycle
      expect(isDAG(digraph([0], [0]))).toBe(false);
      // Undirected Graph throws on isDAG (MATLAB convention)
      expect(() => isDAG(graph([0], [1]))).toThrow(TypeError);

      // Undirected tree has no cycles; cycle / parallel edges / self-loop have cycles
      expect(hasCycles(graph([0, 1], [1, 2]))).toBe(false);
      expect(hasCycles(cycleGraph(4))).toBe(true);
      expect(hasCycles(graph([0, 0], [1, 1]))).toBe(true); // parallel edges
      expect(hasCycles(graph([0], [0]))).toBe(true); // self-loop
    });

    it('tests complete graphs accurately', () => {
      expect(isCompleteGraph(graph())).toBe(true);
      expect(isCompleteGraph(graph(1))).toBe(true);
      expect(isCompleteGraph(completeGraph(5))).toBe(true);
      expect(isCompleteGraph(completeGraph(4, { directed: true }))).toBe(true);
      expect(isCompleteGraph(cycleGraph(4))).toBe(false);
      expect(isCompleteGraph(graph([0], [0]))).toBe(false); // self-loop not simple complete
    });
  });

  describe('condensation, transClosure, transReduction', () => {
    it('condenses SCCs into a DAG', () => {
      // SCC {0,1,2} -> SCC {3,4} -> SCC {5}
      const g = digraph([0, 1, 2, 2, 3, 4, 4], [1, 2, 0, 3, 4, 3, 5]);
      const c = condensation(g);
      expect(c.numNodes()).toBe(3);
      expect(c.numEdges()).toBe(2);
      expect(isDAG(c)).toBe(true);
      const sizes = c.nodes.map((nd) => nd.attributes?.size).sort();
      expect(sizes).toEqual([1, 2, 3]);
    });

    it('computes transitive closure and unique transitive reduction of a DAG', () => {
      // Path 0 -> 1 -> 2 -> 3 plus redundant chords 0->2, 0->3, 1->3
      const g = digraph([0, 1, 2, 0, 0, 1], [1, 2, 3, 2, 3, 3]);
      const tc = transClosure(g);
      expect(tc.numEdges()).toBe(6); // all pairs i < j
      expect(tc.toAdjacency()).toEqual([
        [0, 1, 1, 1],
        [0, 0, 1, 1],
        [0, 0, 0, 1],
        [0, 0, 0, 0],
      ]);

      const tr = transReduction(g);
      expect(tr.numEdges()).toBe(3); // only 0->1, 1->2, 2->3
      expect(transClosure(tr).toAdjacency()).toEqual(tc.toAdjacency());

      // Cyclic digraph transitive reduction preserves reachability
      const cyc = digraph([0, 1, 2, 0, 2], [1, 2, 0, 2, 3]);
      const trCyc = transReduction(cyc);
      expect(transClosure(trCyc).toAdjacency()).toEqual(transClosure(cyc).toAdjacency());
      expect(trCyc.numEdges()).toBe(4); // 3-cycle + 1 exit edge to 3

      // Raw matrix overload
      const matTC = transClosure([
        [0, 1, 0],
        [0, 0, 1],
        [0, 0, 0],
      ]);
      expect(matTC).toEqual([
        [0, 1, 1],
        [0, 0, 1],
        [0, 0, 0],
      ]);
    });
  });

  describe('incidence & incidenceMatrix', () => {
    it('matches MATLAB oriented incidence (B * B^T = Laplacian) and Mathematica unoriented IncidenceMatrix', () => {
      const k3 = completeGraph(3);
      const B = incidence(k3);
      expect(B.length).toBe(3);
      expect(B[0].length).toBe(3);
      // Verify B * B^T = Laplacian of K3 = [[2,-1,-1],[-1,2,-1],[-1,-1,2]]
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          let dot = 0;
          for (let e = 0; e < 3; e++) dot += B[i][e] * B[j][e];
          expect(dot).toBe(i === j ? 2 : -1);
        }
      }

      // Mathematica IncidenceMatrix on undirected graph uses +1 / +1 (and 2 on self-loop)
      const withLoop = graph([0, 1], [1, 1]);
      expect(incidenceMatrix(withLoop)).toEqual([
        [1, 0],
        [1, 2],
      ]);
      expect(incidence(withLoop)).toEqual([
        [-1, 0],
        [1, 0],
      ]);

      // Directed graph uses -1 outgoing, +1 incoming
      const d = digraph([0], [1]);
      expect(incidenceMatrix(d)).toEqual([[-1], [1]]);
    });
  });

  describe('edgeConnectivity, globalClusteringCoefficient, graphAssortativity, graphDiameter', () => {
    it('computes exact global and local edge connectivity', () => {
      expect(edgeConnectivity(completeGraph(5))).toBe(4);
      expect(edgeConnectivity(cycleGraph(6))).toBe(2);
      // Two triangles joined by a single bridge edge
      const dumbbell = graph([0, 1, 2, 2, 3, 4, 5], [1, 2, 0, 3, 4, 5, 3]);
      expect(edgeConnectivity(dumbbell)).toBe(1);
      expect(edgeConnectivity(dumbbell, 0, 1)).toBe(2);
      expect(edgeConnectivity(dumbbell, 0, 5)).toBe(1);
      // Disconnected graph has connectivity 0
      expect(edgeConnectivity(graph(3))).toBe(0);
      // Directed cycle has directed edge connectivity 1
      expect(edgeConnectivity(cycleGraph(4, { directed: true }))).toBe(1);
    });

    it('computes exact global clustering coefficient (transitivity)', () => {
      expect(globalClusteringCoefficient(completeGraph(5))).toBeCloseTo(1, 12);
      expect(globalClusteringCoefficient(cycleGraph(5))).toBe(0);
      // Diamond graph (K4 minus one edge): 2 triangles = 6 closed wedges; wedges: deg [3,2,3,2] -> 3+1+3+1 = 8 => 6/8 = 0.75
      const diamond = graph([0, 1, 2, 3, 0], [1, 2, 3, 0, 2]);
      expect(globalClusteringCoefficient(diamond)).toBeCloseTo(0.75, 12);
    });

    it('computes Newman degree assortativity coefficient', () => {
      // Star K_{1,3}: perfectly disassortative r = -1
      const star = graph([0, 0, 0], [1, 2, 3]);
      expect(graphAssortativity(star)).toBeCloseTo(-1, 12);
      // Regular graph K4: zero variance -> NaN
      expect(Number.isNaN(graphAssortativity(completeGraph(4)))).toBe(true);
      // Empty graph -> NaN
      expect(Number.isNaN(graphAssortativity(graph(3)))).toBe(true);
    });

    it('computes graphDiameter for connected, weighted, and disconnected graphs', () => {
      expect(graphDiameter(completeGraph(5))).toBe(1);
      expect(graphDiameter(cycleGraph(6))).toBe(3);
      expect(graphDiameter(graph([0, 1], [1, 2], [2.5, 3.5]))).toBeCloseTo(6, 12);
      expect(graphDiameter(graph([0, 1], [1, 2], [2.5, 3.5]), { weighted: false })).toBe(2);
      expect(graphDiameter(graph(2))).toBe(Infinity);
      expect(graphDiameter(graph(1))).toBe(0);
    });
  });

  describe('isomorphism, nearest, shortestPathTree, connectedGraphComponents', () => {
    it('finds exact vertex permutation p such that reorderNodes(G2, p) equals G1', () => {
      const g1 = graph([0, 1, 2, 3, 0], [1, 2, 3, 0, 2]);
      const perm = [2, 0, 3, 1];
      const g2 = reorderNodes(g1, perm);
      const found = isomorphism(g1, g2);
      expect(found.length).toBe(4);
      expect(reorderNodes(g2, found).toAdjacency()).toEqual(g1.toAdjacency());

      // Non-isomorphic graphs return []
      expect(isomorphism(cycleGraph(4), completeGraph(4))).toEqual([]);
      expect(isomorphism(cycleGraph(4), cycleGraph(5))).toEqual([]);
    });

    it('computes nearest nodes within threshold and shortestPathTree', () => {
      const g = graph([0, 1, 2, 0], [1, 2, 3, 3], [1, 2, 1, 10]);
      const nr = nearest(g, 0, 3);
      expect(nr).toEqual({ nodes: [1, 2], distances: [1, 3] });

      const sptAll = shortestPathTree(g, 0);
      expect(sptAll.distances).toEqual([0, 1, 3, 4]);
      expect(sptAll.tree.numEdges()).toBe(3);

      const sptTarget = shortestPathTree(g, 0, 2);
      expect(sptTarget.tree.numEdges()).toBe(2); // 0-1 and 1-2 only
    });

    it('extracts connectedGraphComponents subgraphs', () => {
      const g = graph({
        numNodes: 5,
        edges: [
          [0, 1],
          [1, 2],
          [3, 4],
        ],
      });
      const comps = connectedGraphComponents(g);
      expect(comps.length).toBe(2);
      expect(comps[0].numNodes()).toBe(3);
      expect(comps[1].numNodes()).toBe(2);
    });
  });

  describe('centralities: degreeCentrality, eccentricityCentrality, edgeBetweennessCentrality', () => {
    it('computes degree, eccentricity, and edge betweenness centralities', () => {
      const path4 = graph([0, 1, 2], [1, 2, 3]);
      expect(degreeCentrality(path4)).toEqual([1, 2, 2, 1]);
      expect(degreeCentrality(path4, { normalized: true })).toEqual([1 / 3, 2 / 3, 2 / 3, 1 / 3]);

      // Eccentricities on path 0-1-2-3: [3, 2, 2, 3] => 1/ecc = [1/3, 1/2, 1/2, 1/3]
      const ec = eccentricityCentrality(path4);
      expect(ec[0]).toBeCloseTo(1 / 3, 12);
      expect(ec[1]).toBeCloseTo(0.5, 12);
      expect(ec[2]).toBeCloseTo(0.5, 12);
      expect(ec[3]).toBeCloseTo(1 / 3, 12);

      // Edge betweenness on path 0-1-2-3:
      // edge (0,1) lies on pairs (0,1),(0,2),(0,3) = 3
      // edge (1,2) lies on pairs (0,2),(0,3),(1,2),(1,3) = 4
      // edge (2,3) lies on pairs (0,3),(1,3),(2,3) = 3
      expect(edgeBetweennessCentrality(path4)).toEqual([3, 4, 3]);
      expect(edgeBetweennessCentrality(path4, { normalized: true })).toEqual([3 / 6, 4 / 6, 3 / 6]);

      // Cycle C4: by symmetry every edge has betweenness = 2
      expect(edgeBetweennessCentrality(cycleGraph(4))).toEqual([2, 2, 2, 2]);
    });
  });

  describe('biconnectedComponents, bcTree, cycleBasis, dominators', () => {
    it('finds biconnected components, cut vertices, and block-cut tree', () => {
      // Two triangles (0,1,2) and (2,3,4) joined at cut vertex 2, plus pendant bridge (4,5)
      const g = graph([0, 1, 2, 2, 3, 4, 4], [1, 2, 0, 3, 4, 2, 5]);
      const bc = biconnectedComponents(g);
      expect(bc.cutVertices).toEqual([2, 4]);
      expect(bc.components.length).toBe(3);
      expect(bc.bins.length).toBe(7);

      const bct = bcTree(g);
      expect(bct.cutVertices).toEqual([2, 4]);
      expect(bct.blocks.length).toBe(3);
      expect(bct.tree.numNodes()).toBe(5); // 2 cut vertices + 3 blocks
      expect(bct.tree.numEdges()).toBe(4); // cut 2 connects 2 triangles; cut 4 connects triangle + bridge
      expect(hasCycles(bct.tree)).toBe(false); // block-cut tree is always a tree
    });

    it('computes a fundamental cycle basis of size |E| - |V| + c', () => {
      const k4 = completeGraph(4);
      const cb = cycleBasis(k4);
      // |E| - |V| + c = 6 - 4 + 1 = 3
      expect(cb.length).toBe(3);
      for (const cyc of cb) {
        expect(cyc.length).toBeGreaterThanOrEqual(3);
      }

      // Tree has empty cycle basis
      expect(cycleBasis(graph([0, 1, 2], [1, 2, 3]))).toEqual([]);
    });

    it('computes immediate dominators and DominatorTreeGraph on classic CFG with diamonds and loops', () => {
      // Control-flow graph rooted at 0:
      // 0 -> 1, 0 -> 2, 1 -> 3, 2 -> 3, 3 -> 4, 4 -> 1 (back-edge), 5 unreachable
      const cfg = digraph({
        numNodes: 6,
        edges: [
          [0, 1],
          [0, 2],
          [1, 3],
          [2, 3],
          [3, 4],
          [4, 1],
        ],
      });
      const idom = dominatorVertexList(cfg, 0);
      expect(idom).toEqual([0, 0, 0, 0, 3, -1]);

      const dtree = dominatorTreeGraph(cfg, 0);
      expect(dtree.numNodes()).toBe(5); // unreachable node 5 excluded
      expect(dtree.numEdges()).toBe(4);
      expect(isDAG(dtree)).toBe(true);
    });
  });

  describe('rectangular hungarian & MATLAB matchPairs (pinned oracles)', () => {
    it('matches scipy.optimize.linear_sum_assignment on rectangular matrices', () => {
      // SciPy 1.18.1: [[4,1,3],[2,0,5]] -> cols [1, 0], cost 3
      const r23 = hungarian([
        [4, 1, 3],
        [2, 0, 5],
      ]);
      expect(r23.cost).toBeCloseTo(3, 12);
      expect(r23.assignment).toEqual([1, 0]);

      // SciPy 1.18.1: 4x2 [[10,5],[3,9],[8,2],[4,7]] -> rows [1,2] -> cols [0,1], cost 5
      const r42 = hungarian([
        [10, 5],
        [3, 9],
        [8, 2],
        [4, 7],
      ]);
      expect(r42.cost).toBeCloseTo(5, 12);
      expect(r42.assignment).toEqual([-1, 0, 1, -1]);
    });

    it('matches exact brute-force oracle for matchPairs (min, max, rectangular, Infinity)', () => {
      const C = [
        [1, 10, Infinity, 4],
        [10, 2, 10, 10],
        [10, 10, 3, 10],
      ];
      // costUnmatched = 3 -> threshold 2*3 = 6 -> matches (0,0)=1, (1,1)=2, (2,2)=3, unmatched col 3 (+3) => total 9
      const r1 = matchPairs(C, 3, 'min');
      expect(r1.matches).toEqual([
        [0, 0],
        [1, 1],
        [2, 2],
      ]);
      expect(r1.unmatchedRows).toEqual([]);
      expect(r1.unmatchedCols).toEqual([3]);
      expect(r1.cost).toBeCloseTo(9, 12);

      // costUnmatched = 1 -> threshold 2 -> only (0,0)=1 < 2 is matched; 2 unmatched rows + 3 unmatched cols => 1 + 5*1 = 6
      const r2 = matchPairs(C, 1, 'min');
      expect(r2.matches).toEqual([[0, 0]]);
      expect(r2.unmatchedRows).toEqual([1, 2]);
      expect(r2.unmatchedCols).toEqual([1, 2, 3]);
      expect(r2.cost).toBeCloseTo(6, 12);

      // Maximization with -Infinity forbidden entries
      const Cmax = [
        [10, 2, -Infinity],
        [3, 9, 1],
        [1, 1, 2],
        [0, 8, 7],
      ];
      const rMax = matchPairs(Cmax, 2, 'max');
      expect(rMax.matches).toEqual([
        [0, 0],
        [1, 1],
        [3, 2],
      ]);
      expect(rMax.unmatchedRows).toEqual([2]);
      expect(rMax.unmatchedCols).toEqual([]);
      expect(rMax.cost).toBeCloseTo(28, 12);
    });
  });

  describe('weighted edgeBetweenness, MathTS Matrix inputs, and error validation', () => {
    it('computes weighted edgeBetweennessCentrality and accepts MathTS Matrix containers', () => {
      const wg = graph([0, 1, 0], [1, 2, 2], [1, 1, 10]);
      // Weighted shortest path 0->2 goes through 0-1-2 (cost 2 < 10), so chord (0,2) has betweenness 0
      const wEb = edgeBetweennessCentrality(wg, { weighted: true });
      expect(wEb[0]).toBeCloseTo(2, 12);
      expect(wEb[1]).toBeCloseTo(2, 12);
      expect(wEb[2]).toBeCloseTo(0, 12);

      // Directed degreeCentrality modes 'in' and 'out'
      const d = digraph([0, 0, 1], [1, 2, 2]);
      expect(degreeCentrality(d, { mode: 'in' })).toEqual([0, 1, 2]);
      expect(degreeCentrality(d, { mode: 'out' })).toEqual([2, 1, 0]);
      expect(eccentricityCentrality(graph())).toEqual([]);
      expect(eccentricityCentrality(graph(1))).toEqual([0]);

      // Error handling on non-matrix / non-square / bad options
      expect(() => invokeRuntime(isBipartiteGraph, null)).toThrow(TypeError);
      expect(() =>
        isBipartiteGraph([
          [0, 1, 0],
          [1, 0],
        ])
      ).toThrow(RangeError);
      expect(() => matchPairs([[1, NaN]], 1)).toThrow(RangeError);
      expect(() => matchPairs([[1, -Infinity]], 1, 'min')).toThrow(RangeError);
      expect(() => matchPairs([[1, Infinity]], 1, 'max')).toThrow(RangeError);
      expect(() => matchPairs([], 1)).not.toThrow();
    });
  });
});
