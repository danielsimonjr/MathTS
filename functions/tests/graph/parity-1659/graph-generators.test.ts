/**
 * Tests for deterministic seeded random graphs and named graph families (#1659).
 */

import { describe, it, expect } from 'vitest';
import { createSeededRng } from '@danielsimonjr/mathts-core';
import {
  buckyballGraph,
  butterflyGraph,
  cayleyGraph,
  circulantGraph,
  completeGraph,
  completeKaryTree,
  cycleGraph,
  deBruijnGraph,
  findEulerianCycle,
  graphDiameter,
  hasCycles,
  inDegree,
  isBipartiteGraph,
  isCompleteGraph,
  isPlanarGraph,
  outDegree,
  randomGraph,
  vertexDegree,
} from '../../../src/index.js';

describe('randomGraph and named graph families (#1659)', () => {
  describe('randomGraph (seeded RNG)', () => {
    it('generates reproducible Erdős–Rényi G(n, m) graphs (sparse and dense)', () => {
      const g1 = randomGraph(10, 12, { seed: 42 });
      const g2 = randomGraph(10, 12, { seed: 42 });
      const g3 = randomGraph(10, 12, { seed: 99 });
      expect(g1.numNodes()).toBe(10);
      expect(g1.numEdges()).toBe(12);
      expect(g1.toAdjacency()).toEqual(g2.toAdjacency());
      expect(g1.toAdjacency()).not.toEqual(g3.toAdjacency());

      // Dense G(n, m) (> 50% density takes Fisher-Yates branch)
      const dense = randomGraph({ model: 'erdosRenyi', n: 6, m: 12 }, { seed: 7 });
      expect(dense.numNodes()).toBe(6);
      expect(dense.numEdges()).toBe(12);

      // Directed G(n, m)
      const dir = randomGraph(5, 10, { directed: true, rng: createSeededRng(123) });
      expect(dir.directed).toBe(true);
      expect(dir.numEdges()).toBe(10);
    });

    it('generates Bernoulli, Barabási–Albert, and Watts–Strogatz graphs', () => {
      const b0 = randomGraph({ model: 'bernoulli', n: 6, p: 0 }, { seed: 1 });
      expect(b0.numEdges()).toBe(0);
      const b1 = randomGraph({ model: 'bernoulli', n: 6, p: 1 }, { seed: 1 });
      expect(b1.numEdges()).toBe(15);

      const ba = randomGraph({ model: 'barabasiAlbert', n: 15, m: 2 }, { seed: 5 });
      expect(ba.numNodes()).toBe(15);
      // Initial K_3 has 3 edges + 12 arriving vertices * 2 edges = 27 edges
      expect(ba.numEdges()).toBe(27);

      const ws = randomGraph({ model: 'wattsStrogatz', n: 12, k: 4, p: 0.25 }, { seed: 11 });
      expect(ws.numNodes()).toBe(12);
      expect(ws.numEdges()).toBe(24);
    });

    it('validates parameters cleanly', () => {
      expect(() => randomGraph(4, 7)).toThrow(RangeError); // max undirected simple edges for n=4 is 6
      expect(() => randomGraph({ model: 'bernoulli', n: 4, p: 1.5 })).toThrow(RangeError);
      expect(() => randomGraph({ model: 'wattsStrogatz', n: 6, k: 3, p: 0.1 })).toThrow(RangeError);
      expect(() => randomGraph({ model: 'barabasiAlbert', n: 3, m: 3 })).toThrow(RangeError);
    });
  });

  describe('buckyballGraph', () => {
    it('constructs the exact 60-vertex, 90-edge, 3-regular planar truncated icosahedron of diameter 9', () => {
      const b = buckyballGraph();
      expect(b.numNodes()).toBe(60);
      expect(b.numEdges()).toBe(90);
      expect(vertexDegree(b).every((d) => d === 3)).toBe(true);
      expect(isPlanarGraph(b)).toBe(true);
      expect(graphDiameter(b)).toBe(9);
      expect(Array.isArray(b.nodes[0].attributes?.coordinates)).toBe(true);
    });
  });

  describe('butterflyGraph', () => {
    it('constructs base-2 and base-3 butterfly networks with exact vertex and edge counts', () => {
      // Base 2, order 3: (3+1)*2^3 = 32 vertices, 3*2^4 = 48 edges, bipartite
      const bf3 = butterflyGraph(3);
      expect(bf3.numNodes()).toBe(32);
      expect(bf3.numEdges()).toBe(48);
      expect(isBipartiteGraph(bf3)).toBe(true);

      // Base 3, order 2: (2+1)*3^2 = 27 vertices, 2*3^3 = 54 edges
      const bf23 = butterflyGraph(2, 3, { directed: true });
      expect(bf23.directed).toBe(true);
      expect(bf23.numNodes()).toBe(27);
      expect(bf23.numEdges()).toBe(54);
    });
  });

  describe('cayleyGraph', () => {
    it('constructs Cayley graphs for cyclic, dihedral, abelian, symmetric, and permutation groups', () => {
      const c5 = cayleyGraph({ group: 'cyclic', n: 5 });
      expect(c5.directed).toBe(true);
      expect(c5.numNodes()).toBe(5);
      expect(c5.numEdges()).toBe(5);

      const d4 = cayleyGraph({ group: 'dihedral', n: 4 });
      expect(d4.numNodes()).toBe(8);
      expect(d4.numEdges()).toBe(16);

      const ab = cayleyGraph({ group: 'abelian', orders: [2, 3] });
      expect(ab.numNodes()).toBe(6);
      expect(ab.numEdges()).toBe(12);

      // Symmetric group S_3 has order 6; S_4 has order 24
      const s3 = cayleyGraph({ group: 'symmetric', n: 3 });
      expect(s3.numNodes()).toBe(6);
      expect(s3.numEdges()).toBe(12);

      const s4 = cayleyGraph({ group: 'symmetric', n: 4 }, { directed: false });
      expect(s4.directed).toBe(false);
      expect(s4.numNodes()).toBe(24);

      // Custom permutation generators for Z_4 via 4-cycle [1,2,3,0]
      const z4 = cayleyGraph({ generators: [[1, 2, 3, 0]] });
      expect(z4.numNodes()).toBe(4);
      expect(z4.numEdges()).toBe(4);
    });
  });

  describe('circulantGraph, completeGraph, completeKaryTree, cycleGraph, deBruijnGraph', () => {
    it('constructs circulant graphs', () => {
      // C_6(1, 2, 3) is K_6
      const cg = circulantGraph(6, [1, 2, 3]);
      expect(isCompleteGraph(cg)).toBe(true);

      // C_5(1) is 5-cycle
      const c5 = circulantGraph(5, [1]);
      expect(c5.numEdges()).toBe(5);
    });

    it('constructs complete K_n and complete multipartite graphs', () => {
      const k5 = completeGraph(5);
      expect(k5.numNodes()).toBe(5);
      expect(k5.numEdges()).toBe(10);
      expect(isCompleteGraph(k5)).toBe(true);

      const k33 = completeGraph([3, 3]);
      expect(k33.numNodes()).toBe(6);
      expect(k33.numEdges()).toBe(9);
      expect(isBipartiteGraph(k33)).toBe(true);
    });

    it('constructs complete k-ary trees', () => {
      // Binary tree with 4 levels: 1 + 2 + 4 + 8 = 15 vertices, 14 edges
      const t4 = completeKaryTree(4);
      expect(t4.numNodes()).toBe(15);
      expect(t4.numEdges()).toBe(14);
      expect(hasCycles(t4)).toBe(false);

      // Ternary tree with 3 levels: 1 + 3 + 9 = 13 vertices, 12 edges
      const t33 = completeKaryTree(3, 3, { directed: true });
      expect(t33.directed).toBe(true);
      expect(t33.numNodes()).toBe(13);
      expect(t33.numEdges()).toBe(12);
    });

    it('constructs cycle graphs for n = 0, 1, 2, and n >= 3', () => {
      expect(cycleGraph(0).numNodes()).toBe(0);
      expect(cycleGraph(1).numEdges()).toBe(1);
      expect(cycleGraph(2).numEdges()).toBe(2);
      expect(cycleGraph(7).numEdges()).toBe(7);
      expect(cycleGraph(5, { directed: true }).directed).toBe(true);
    });

    it('constructs De Bruijn graphs (m^n vertices, m^(n+1) edges, Eulerian)', () => {
      // DeBruijnGraph[2, 3]: 8 vertices, 16 directed edges, every inDeg=outDeg=2 -> Eulerian!
      const db = deBruijnGraph(2, 3);
      expect(db.directed).toBe(true);
      expect(db.numNodes()).toBe(8);
      expect(db.numEdges()).toBe(16);
      expect(inDegree(db)).toEqual([2, 2, 2, 2, 2, 2, 2, 2]);
      expect(outDegree(db)).toEqual([2, 2, 2, 2, 2, 2, 2, 2]);
      expect(findEulerianCycle(db).length).toBe(17);

      // Custom alphabet + rightShift
      const dna = deBruijnGraph(['A', 'C', 'G'], 2, { shift: 'rightShift' });
      expect(dna.numNodes()).toBe(9);
      expect(dna.numEdges()).toBe(27);
      expect(dna.nodes.map((n) => n.name)).toContain('AC');
    });
  });
});
