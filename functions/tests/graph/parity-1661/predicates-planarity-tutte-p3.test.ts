/**
 * Tests for all 14 graph predicates, exact DMP planarity (`PlanarGraph`,
 * `PlanarFaceList`), and exact bivariate `TuttePolynomial` (#1661).
 *
 * Pinned spanning-tree Kirchhoff determinants verified via SymPy 1.14.0 / NumPy 2.5.5
 * in `graph-1661-ref.json`.
 */

import { describe, it, expect } from 'vitest';
import {
  MixedGraphQ,
  MultigraphQ,
  PathGraph,
  PathGraphQ,
  PetersenGraph,
  PlanarFaceList,
  PlanarGraph,
  SimpleGraphQ,
  StarGraph,
  TorusGraph,
  TreeGraphQ,
  TuranGraph,
  TuttePolynomial,
  UndirectedGraphQ,
  VertexCoordinates,
  VertexQ,
  VertexTransitiveGraphQ,
  VertexWeight,
  VertexWeightedGraphQ,
  WeaklyConnectedGraphQ,
  WeightedAdjacencyGraph,
  WeightedGraphQ,
  WheelGraph,
} from '../../../src/index.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';
import ref from './graph-1661-ref.json' with { type: 'json' };

describe('graph predicates, planarity, and TuttePolynomial (#1661)', () => {
  describe('graph predicates (11 rows)', () => {
    it('evaluates MixedGraphQ, MultigraphQ, SimpleGraphQ, UndirectedGraphQ accurately', () => {
      const p4 = PathGraph(4);
      expect(UndirectedGraphQ(p4)).toBe(true);
      expect(SimpleGraphQ(p4)).toBe(true);
      expect(MultigraphQ(p4)).toBe(false);
      expect(MixedGraphQ(p4)).toBe(false);

      const p4Dir = PathGraph(4, { directed: true });
      expect(UndirectedGraphQ(p4Dir)).toBe(false);
      expect(MixedGraphQ(p4Dir)).toBe(false);

      const mixed = {
        ...p4,
        edges: [
          { from: 0, to: 1, weight: 1, directed: true },
          { from: 1, to: 2, weight: 1, directed: false },
        ],
      };
      expect(MixedGraphQ(mixed)).toBe(true);
      expect(UndirectedGraphQ(mixed)).toBe(false);

      const multi = {
        ...p4,
        edges: [
          { from: 0, to: 1, weight: 1 },
          { from: 0, to: 1, weight: 2 },
        ],
      };
      expect(MultigraphQ(multi)).toBe(true);
      expect(SimpleGraphQ(multi)).toBe(false);

      const withLoop = WeightedAdjacencyGraph([
        [1, 1],
        [1, 0],
      ]);
      expect(SimpleGraphQ(withLoop)).toBe(false);
      expect(MultigraphQ(withLoop)).toBe(false);
    });

    it('evaluates PathGraphQ, TreeGraphQ, WeaklyConnectedGraphQ, VertexQ, WeightedGraphQ, VertexWeightedGraphQ', () => {
      expect(PathGraphQ(PathGraph(5))).toBe(true);
      expect(PathGraphQ(PathGraph(5, { directed: true }))).toBe(true);
      expect(PathGraphQ(PathGraph(1))).toBe(true);
      expect(PathGraphQ(PathGraph(0))).toBe(false);
      expect(PathGraphQ(StarGraph(4))).toBe(false);
      expect(PathGraphQ(WheelGraph(4))).toBe(false);

      expect(TreeGraphQ(StarGraph(5))).toBe(true);
      expect(TreeGraphQ(PathGraph(4))).toBe(true);
      expect(TreeGraphQ(WheelGraph(4))).toBe(false);
      expect(TreeGraphQ(PathGraph(0))).toBe(false);

      // Directed tree is weakly connected.
      expect(WeaklyConnectedGraphQ(StarGraph(4, { directed: true }))).toBe(true);
      expect(WeaklyConnectedGraphQ(PathGraph(0))).toBe(false);
      expect(WeaklyConnectedGraphQ(PathGraph(1))).toBe(true);
      const disconn = WeightedAdjacencyGraph([
        [0, 1, 0, 0],
        [1, 0, 0, 0],
        [0, 0, 0, 1],
        [0, 0, 1, 0],
      ]);
      expect(WeaklyConnectedGraphQ(disconn)).toBe(false);

      const named = PathGraph(['u', 'v', 'w']);
      expect(VertexQ(named, 'v')).toBe(true);
      expect(VertexQ(named, 'z')).toBe(false);
      expect(VertexQ(named, 0)).toBe(true);
      expect(VertexQ(named, 3)).toBe(false);

      expect(WeightedGraphQ(PathGraph(3))).toBe(false);
      expect(WeightedGraphQ(PathGraph(3, { weights: [2, 3] }))).toBe(true);
      expect(VertexWeightedGraphQ(PathGraph(3))).toBe(false);
      const vw = VertexWeight(PathGraph(3), [1, 2, 3]);
      expect(VertexWeightedGraphQ(vw)).toBe(true);
      expect(WeightedGraphQ(vw)).toBe(true);
    });

    it('evaluates VertexTransitiveGraphQ across transitive and non-transitive graphs', () => {
      expect(VertexTransitiveGraphQ(PetersenGraph())).toBe(true);
      expect(VertexTransitiveGraphQ(TorusGraph([3, 4]))).toBe(true);
      expect(VertexTransitiveGraphQ(WheelGraph(4))).toBe(true); // K_4
      expect(VertexTransitiveGraphQ(TuranGraph(6, 3))).toBe(true); // K_{2,2,2} octahedron
      expect(VertexTransitiveGraphQ(PathGraph(1))).toBe(true);
      expect(VertexTransitiveGraphQ(PathGraph(0))).toBe(true);

      expect(VertexTransitiveGraphQ(PathGraph(4))).toBe(false);
      expect(VertexTransitiveGraphQ(StarGraph(5))).toBe(false);
      expect(VertexTransitiveGraphQ(WheelGraph(5))).toBe(false);
      expect(VertexTransitiveGraphQ(TuranGraph(5, 3))).toBe(false);
    });
  });

  describe('PlanarGraph and PlanarFaceList (Rows 13, 14)', () => {
    it('embeds planar graphs with faces satisfying Euler V - E + F = 2', () => {
      // K_4 (WheelGraph(4)): V=4, E=6 -> F=4 triangular faces
      const k4 = WheelGraph(4);
      const k4Faces = PlanarFaceList(k4);
      expect(k4Faces).toHaveLength(4);
      expect(k4Faces.every((f) => f.length === 3)).toBe(true);

      // WheelGraph(5): V=5, E=8 -> F=5 (4 triangles + 1 4-gon rim)
      const w5 = WheelGraph(5);
      const w5Faces = PlanarFaceList(w5);
      expect(w5Faces).toHaveLength(5);
      expect(w5Faces.map((f) => f.length).sort((a, b) => a - b)).toEqual([3, 3, 3, 3, 4]);

      // Octahedron Turan(6, 3): V=6, E=12 -> F=8 triangular faces
      const oct = TuranGraph(6, 3);
      const octFaces = PlanarFaceList(oct);
      expect(octFaces).toHaveLength(8);
      expect(octFaces.every((f) => f.length === 3)).toBe(true);

      // Tree (PathGraph(5)): V=5, E=4 -> F=1 outer face walk of length 2*E = 8
      const treeFaces = PlanarFaceList(PathGraph(5));
      expect(treeFaces).toHaveLength(1);
      expect(treeFaces[0]).toHaveLength(8);

      // Two triangles sharing a cut vertex (V=5, E=6 -> F=3)
      const bowtie = WeightedAdjacencyGraph([
        [0, 1, 1, 0, 0],
        [1, 0, 1, 0, 0],
        [1, 1, 0, 1, 1],
        [0, 0, 1, 0, 1],
        [0, 0, 1, 1, 0],
      ]);
      expect(PlanarFaceList(bowtie)).toHaveLength(3);

      // PlanarGraph assigns finite 2D coordinates to every vertex
      const pg = PlanarGraph(oct);
      expect(pg.annotations.planar).toBe(true);
      const coords = VertexCoordinates(pg);
      expect(coords).toHaveLength(6);
      for (const pt of coords) {
        expect(pt).toHaveLength(2);
        expect(Number.isFinite(pt![0])).toBe(true);
        expect(Number.isFinite(pt![1])).toBe(true);
      }
    });

    it('rejects non-planar graphs (K_5, K_{3,3}, Petersen) with RangeError', () => {
      const k5 = TuranGraph(5, 5);
      const k33 = TuranGraph(6, 2);
      const petersen = PetersenGraph();

      expect(() => PlanarFaceList(k5)).toThrow(RangeError);
      expect(() => PlanarGraph(k5)).toThrow(RangeError);
      expect(() => PlanarFaceList(k33)).toThrow(RangeError);
      expect(() => PlanarGraph(k33)).toThrow(RangeError);
      expect(() => PlanarFaceList(petersen)).toThrow(RangeError);
      expect(() => PlanarGraph(petersen)).toThrow(RangeError);
    });
  });

  describe('TuttePolynomial (Row 33)', () => {
    it('computes exact symbolic and numeric Tutte polynomials matching Kirchhoff spanning trees', () => {
      // K_3: T(x, y) = x^2 + x + y
      const k3 = TuranGraph(3, 3);
      const tK3 = TuttePolynomial(k3);
      expect(tK3.polynomial).toBe('x^2 + x + y');
      expect(TuttePolynomial(k3, 'u', 'v').polynomial).toBe('u^2 + u + v');
      expect(TuttePolynomial(k3, 1, 1)).toBe(ref.spanningTrees.K3);
      expect(tK3.evaluate(2, 0)).toBe(6); // acyclic orientations of K_3 = 3! = 6

      // Tree on 6 vertices: T(x, y) = x^5
      const s6 = StarGraph(6);
      expect(TuttePolynomial(s6).polynomial).toBe('x^5');
      expect(TuttePolynomial(s6, 3, 7)).toBe(243);

      // K_4: T(x, y) = x^3 + 3*x^2 + 2*x + 4*x*y + 2*y + 3*y^2 + y^3
      const k4 = TuranGraph(4, 4);
      expect(TuttePolynomial(k4, 1, 1)).toBe(ref.spanningTrees.K4);
      expect(TuttePolynomial(k4, 2, 0)).toBe(24); // 4! acyclic orientations
      expect(TuttePolynomial(k4, 2, 1)).toBe(38); // spanning forests of K_4
      expect(TuttePolynomial(k4, 1, 2)).toBe(38); // connected spanning subgraphs of K_4
      // Chromatic polynomial check: P_{K_4}(k) = (-1)^(4-1) * k * T_{K_4}(1-k, 0) = k(k-1)(k-2)(k-3)
      for (const k of [1, 2, 3, 4, 5]) {
        const chrom = -k * TuttePolynomial(k4, 1 - k, 0) + 0;
        expect(chrom).toBe(k * (k - 1) * (k - 2) * (k - 3) + 0);
      }

      // Kirchhoff Matrix-Tree verification against SymPy 1.14.0 oracle:
      expect(TuttePolynomial(WheelGraph(5), 1, 1)).toBe(ref.spanningTrees.W5);
      expect(TuttePolynomial(WheelGraph(6), 1, 1)).toBe(ref.spanningTrees.W6);
      expect(TuttePolynomial(TuranGraph(6, 3), 1, 1)).toBe(ref.spanningTrees.Turan_6_3);
      expect(TuttePolynomial(PetersenGraph(), 1, 1)).toBe(ref.spanningTrees.Petersen);
    });

    it('enforces exponential edge cap and validates arguments', () => {
      // K_8 has 28 active edges (> 22 cap) -> throws RangeError
      expect(() => TuttePolynomial(TuranGraph(8, 8))).toThrow(RangeError);
      // Tree with 30 edges has 0 active (non-bridge) edges -> succeeds immediately!
      expect(TuttePolynomial(PathGraph(31), 1, 1)).toBe(1);
      expect(() => invokeRuntime(TuttePolynomial, PathGraph(3), 1)).toThrow(TypeError);
      expect(() => TuttePolynomial(PathGraph(3), Number.NaN, 1)).toThrow(RangeError);
    });
  });
});
