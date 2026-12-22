/**
 * Tests for combinatorial search algorithms, chromatic polynomials (pinned SymPy 1.14.0),
 * canonical labeling, exact DMP planarity testing, and planar duals (#1659).
 */

import { describe, it, expect } from 'vitest';
import {
  allCycles,
  allPaths,
  buckyballGraph,
  canonicalGraph,
  chromaticPolynomial,
  completeGraph,
  cycleGraph,
  digraph,
  dualPlanarGraph,
  findEulerianCycle,
  findHamiltonianCycle,
  findIndependentVertexSet,
  findVertexCover,
  graph,
  isHamiltonianGraph,
  isIsomorphic,
  isPlanarGraph,
  polyval,
  reorderNodes,
  vertexDegree,
} from '../../../src/index.js';

/** Classic Petersen graph (10 vertices, 15 edges, 3-regular, non-planar, non-Hamiltonian). */
function petersenGraph() {
  const s = [0, 1, 2, 3, 4, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const t = [1, 2, 3, 4, 0, 5, 6, 7, 8, 9, 7, 8, 9, 5, 6];
  return graph(s, t);
}

/** Cube graph Q_3 (8 vertices, 12 edges, 3-regular, planar, dual is Octahedron). */
function cubeGraph() {
  const s = [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3];
  const t = [1, 2, 3, 0, 5, 6, 7, 4, 4, 5, 6, 7];
  return graph(s, t);
}

describe('combinatorial graph search, chromatic polynomial, canonicalization & planarity (#1659)', () => {
  describe('allCycles and allPaths', () => {
    it('enumerates all simple cycles in directed and undirected graphs', () => {
      // K4 has 4 triangles + 3 4-cycles = 7 simple undirected cycles
      const k4Cycles = allCycles(completeGraph(4));
      expect(k4Cycles.length).toBe(7);

      const k4Tri = allCycles(completeGraph(4), { minCycleLength: 3, maxCycleLength: 3 });
      expect(k4Tri.length).toBe(4);

      // Directed graph with 2 overlapping cycles 0->1->2->0 and 0->1->3->0
      const dg = digraph([0, 1, 2, 1, 3], [1, 2, 0, 3, 0]);
      const dCycles = allCycles(dg);
      expect(dCycles).toEqual([
        [0, 1, 2],
        [0, 1, 3],
      ]);

      // Cap limit returns cleanly when maxNumCycles is explicitly passed
      expect(allCycles(completeGraph(5), { maxNumCycles: 3 }).length).toBe(3);

      // Self-loop cycle of length 1
      expect(allCycles(digraph([0], [0]))).toEqual([[0]]);
    });

    it('enumerates all simple paths between source and target', () => {
      // Diamond 0-1-3, 0-2-3 plus chord 1-2
      const g = graph([0, 0, 1, 2, 1], [1, 2, 3, 3, 2]);
      const paths = allPaths(g, 0, 3);
      expect(paths).toEqual([
        [0, 1, 2, 3],
        [0, 1, 3],
        [0, 2, 1, 3],
        [0, 2, 3],
      ]);
      expect(allPaths(g, 0, 3, { maxPathLength: 2 })).toEqual([
        [0, 1, 3],
        [0, 2, 3],
      ]);
      expect(allPaths(g, 0, 0)).toEqual([[0]]);
      expect(allPaths(g, 0, 3, { maxNumPaths: 2 }).length).toBe(2);
    });
  });

  describe('findEulerianCycle', () => {
    it('finds exact Eulerian cycles on undirected and directed Eulerian graphs', () => {
      const k5 = completeGraph(5); // 10 edges, all deg 4 -> Eulerian
      const ec = findEulerianCycle(k5);
      expect(ec.length).toBe(11);
      expect(ec[0]).toBe(ec[ec.length - 1]);
      // Every edge visited exactly once
      const used = new Set<string>();
      for (let i = 0; i < ec.length - 1; i++) {
        const a = Math.min(ec[i], ec[i + 1]);
        const b = Math.max(ec[i], ec[i + 1]);
        used.add(`${a}:${b}`);
      }
      expect(used.size).toBe(10);

      // K4 has odd degrees (3) -> not Eulerian
      expect(findEulerianCycle(completeGraph(4))).toEqual([]);

      // Directed Eulerian graph (two cycles sharing vertex 0)
      const d = digraph([0, 1, 2, 0, 3], [1, 2, 0, 3, 0]);
      const dec = findEulerianCycle(d);
      expect(dec.length).toBe(6);
      expect(dec[0]).toBe(dec[5]);
    });
  });

  describe('findHamiltonianCycle and isHamiltonianGraph', () => {
    it('identifies Hamiltonian and non-Hamiltonian graphs (including Petersen & Buckyball)', () => {
      const c5 = cycleGraph(5);
      const hc5 = findHamiltonianCycle(c5);
      expect(hc5.length).toBe(6);
      expect(hc5[0]).toBe(hc5[5]);
      expect(new Set(hc5.slice(0, 5)).size).toBe(5);
      expect(isHamiltonianGraph(c5)).toBe(true);

      // Petersen graph is famously non-Hamiltonian (n=10, uses exact Held-Karp DP)
      expect(isHamiltonianGraph(petersenGraph())).toBe(false);
      expect(findHamiltonianCycle(petersenGraph())).toEqual([]);

      // Cube Q3 is Hamiltonian
      expect(isHamiltonianGraph(cubeGraph())).toBe(true);

      // Directed 4-cycle is Hamiltonian; DAG is not
      expect(isHamiltonianGraph(cycleGraph(4, { directed: true }))).toBe(true);
      expect(isHamiltonianGraph(digraph([0, 1, 2], [1, 2, 3]))).toBe(false);

      // Large n > 20 path: Buckyball C60 (n=60) and C24 (n=24) exercise Warnsdorff backtracking
      const hc24 = findHamiltonianCycle(cycleGraph(24));
      expect(hc24.length).toBe(25);
      expect(hc24[0]).toBe(hc24[24]);

      const bucky = buckyballGraph();
      const hcBucky = findHamiltonianCycle(bucky);
      expect(hcBucky.length).toBe(61);
      expect(hcBucky[0]).toBe(hcBucky[60]);
      expect(new Set(hcBucky.slice(0, 60)).size).toBe(60);
    });
  });

  describe('findIndependentVertexSet and findVertexCover', () => {
    it('computes exact maximum independent set and minimum vertex cover satisfying Gallai identity', () => {
      const pet = petersenGraph(); // alpha(Petersen) = 4, tau(Petersen) = 6
      const indep = findIndependentVertexSet(pet);
      const cover = findVertexCover(pet);
      expect(indep.length).toBe(4);
      expect(cover.length).toBe(6);
      expect(indep.length + cover.length).toBe(10);

      // Verify indep has no edges and cover touches every edge
      const adj = pet.toAdjacency();
      for (let i = 0; i < indep.length; i++) {
        for (let j = i + 1; j < indep.length; j++) {
          expect(adj[indep[i]][indep[j]]).toBe(0);
        }
      }
      const coverSet = new Set(cover);
      for (const e of pet.edges) {
        expect(coverSet.has(e.from) || coverSet.has(e.to)).toBe(true);
      }

      // Self-loop vertex must be in vertex cover
      const loopG = graph([0, 0], [0, 1]);
      expect(findVertexCover(loopG)).toEqual([0]);
    });
  });

  describe('canonicalGraph', () => {
    it('maps isomorphic permutations of undirected and directed graphs to identical adjacency matrices', () => {
      // Asymmetric + symmetric test graphs
      const house = graph([0, 1, 2, 3, 2, 3], [1, 2, 3, 0, 4, 4]);
      const p1 = reorderNodes(house, [3, 4, 1, 0, 2]);
      const p2 = reorderNodes(house, [4, 2, 0, 3, 1]);
      const c0 = canonicalGraph(house);
      const c1 = canonicalGraph(p1);
      const c2 = canonicalGraph(p2);
      expect(c0.toAdjacency()).toEqual(c1.toAdjacency());
      expect(c0.toAdjacency()).toEqual(c2.toAdjacency());
      expect(isIsomorphic(house.toAdjacency(), c0.toAdjacency())).toBe(true);

      // Directed graph canonicalization
      const dg = digraph([0, 1, 2, 0, 3], [1, 2, 3, 2, 0]);
      const dgPerm = reorderNodes(dg, [2, 0, 3, 1]);
      expect(canonicalGraph(dg).toAdjacency()).toEqual(canonicalGraph(dgPerm).toAdjacency());

      // Fast-path empty & complete graphs
      expect(canonicalGraph(completeGraph(6)).toAdjacency()).toEqual(
        completeGraph(6).toAdjacency()
      );
    });
  });

  describe('chromaticPolynomial (oracle: SymPy 1.14.0)', () => {
    it('matches exact SymPy 1.14.0 chromatic polynomial coefficients and evaluations', () => {
      expect(chromaticPolynomial(completeGraph(3))).toEqual([0, 2, -3, 1]);
      expect(chromaticPolynomial(completeGraph(4))).toEqual([0, -6, 11, -6, 1]);
      expect(chromaticPolynomial(cycleGraph(4))).toEqual([0, -3, 6, -4, 1]);
      expect(chromaticPolynomial(cycleGraph(5))).toEqual([0, 4, -10, 10, -5, 1]);
      expect(chromaticPolynomial(completeGraph([2, 3]))).toEqual([0, 7, -17, 15, -6, 1]);

      const diamond = graph([0, 1, 2, 3, 0], [1, 2, 3, 0, 2]);
      expect(chromaticPolynomial(diamond)).toEqual([0, -4, 8, -5, 1]);

      const wheel4 = graph([0, 0, 0, 0, 1, 2, 3, 4], [1, 2, 3, 4, 2, 3, 4, 1]);
      expect(chromaticPolynomial(wheel4)).toEqual([0, 14, -31, 24, -8, 1]);

      const house = graph([0, 1, 2, 3, 2, 3], [1, 2, 3, 0, 4, 4]);
      expect(chromaticPolynomial(house)).toEqual([0, 6, -15, 14, -6, 1]);

      // Evaluation at k matches MathTS polyval
      const houseCoeffs = chromaticPolynomial(house);
      expect(chromaticPolynomial(house, 3)).toBe(polyval(houseCoeffs, 3));
      expect(chromaticPolynomial(house, 2)).toBe(0); // contains triangle -> 0 2-colorings
      expect(chromaticPolynomial(house, 3)).toBe(18);

      // Self-loop -> identically 0
      expect(chromaticPolynomial(graph([0], [0]))).toEqual([0]);
      expect(chromaticPolynomial(graph([0], [0]), 5)).toBe(0);
    });
  });

  describe('isPlanarGraph and dualPlanarGraph (exact DMP embedding)', () => {
    it('classifies planar and non-planar graphs exactly (K4, cube, buckyball vs K5, K3,3, Petersen, subdivisions)', () => {
      expect(isPlanarGraph(graph())).toBe(true);
      expect(isPlanarGraph(completeGraph(4))).toBe(true);
      expect(isPlanarGraph(cubeGraph())).toBe(true);
      expect(isPlanarGraph(completeGraph([2, 6]))).toBe(true);
      expect(isPlanarGraph(buckyballGraph())).toBe(true);

      // Kuratowski minimal obstructions + Petersen
      expect(isPlanarGraph(completeGraph(5))).toBe(false);
      expect(isPlanarGraph(completeGraph([3, 3]))).toBe(false);
      expect(isPlanarGraph(petersenGraph())).toBe(false);

      // Subdivided K5 (replace edge (0,1) with 0-5-1): m=11 <= 3*6-6=12 so Euler bound passes, DMP catches it!
      const k5Sub = graph([0, 0, 0, 1, 1, 1, 2, 2, 3, 0, 5], [2, 3, 4, 2, 3, 4, 3, 4, 4, 5, 1]);
      expect(isPlanarGraph(k5Sub)).toBe(false);

      // Subdivided K3,3 (replace edge (0,3) with 0-6-3): triangle-free, m=10 <= 2*7-4=10, DMP catches it!
      const k33Sub = graph([0, 0, 1, 1, 1, 2, 2, 2, 0, 6], [4, 5, 3, 4, 5, 3, 4, 5, 6, 3]);
      expect(isPlanarGraph(k33Sub)).toBe(false);
    });

    it('constructs exact combinatorial dual graphs satisfying Euler formula', () => {
      // Tetrahedron K4 is self-dual (V=4, E=6, F=4)
      const dualK4 = dualPlanarGraph(completeGraph(4));
      expect(dualK4.numNodes()).toBe(4);
      expect(dualK4.numEdges()).toBe(6);
      expect(isIsomorphic(dualK4.toAdjacency(), completeGraph(4).toAdjacency())).toBe(true);

      // Cube Q3 (V=8, E=12, F=6) -> dual is Octahedron (V=6, E=12, 4-regular = K_{2,2,2})
      const dualCube = dualPlanarGraph(cubeGraph());
      expect(dualCube.numNodes()).toBe(6);
      expect(dualCube.numEdges()).toBe(12);
      expect(vertexDegree(dualCube)).toEqual([4, 4, 4, 4, 4, 4]);
      expect(isIsomorphic(dualCube.toAdjacency(), completeGraph([2, 2, 2]).toAdjacency())).toBe(
        true
      );

      // Cycle C4 (V=4, E=4, F=2) -> 2 vertices with 4 parallel edges
      const dualC4 = dualPlanarGraph(cycleGraph(4));
      expect(dualC4.numNodes()).toBe(2);
      expect(dualC4.numEdges()).toBe(4);

      // Tree P3 (V=3, E=2, F=1) -> 1 vertex with 2 self-loops
      const dualTree = dualPlanarGraph(graph([0, 1], [1, 2]));
      expect(dualTree.numNodes()).toBe(1);
      expect(dualTree.numEdges()).toBe(2);

      // Buckyball C60 (V=60, E=90) -> dual has 32 faces: 12 pentagons (deg 5) + 20 hexagons (deg 6), 90 edges!
      const dualBucky = dualPlanarGraph(buckyballGraph());
      expect(dualBucky.numNodes()).toBe(32);
      expect(dualBucky.numEdges()).toBe(90);
      const degs = vertexDegree(dualBucky).sort((a, b) => a - b);
      expect(degs.filter((d) => d === 5).length).toBe(12);
      expect(degs.filter((d) => d === 6).length).toBe(20);

      // Non-planar graph throws RangeError
      expect(() => dualPlanarGraph(completeGraph(5))).toThrow(RangeError);
    });
  });
});
