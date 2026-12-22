/**
 * Tests for all 24 graph constructors, domain graphs, and graph transformations
 * (#1661: PathGraph, PetersenGraph, StarGraph, WheelGraph, TorusGraph,
 * TuranGraph, TreeGraph, NestGraph, TaggedNestGraph, RelationGraph,
 * NearestNeighborGraph, NeighborhoodGraph, ReverseGraph, SimpleGraph,
 * UndirectedGraph, TransitiveClosureGraph, TransitiveReductionGraph,
 * VertexInComponentGraph, VertexOutComponentGraph, WeightedAdjacencyGraph,
 * WeightedAdjacencyMatrix, MeshConnectivityGraph, MoleculeGraph,
 * MorphologicalGraph).
 */

import { describe, it, expect } from 'vitest';
import {
  MeshConnectivityGraph,
  MoleculeGraph,
  MorphologicalGraph,
  NearestNeighborGraph,
  NeighborhoodGraph,
  NestGraph,
  PathGraph,
  PathGraphQ,
  PetersenGraph,
  RelationGraph,
  ReverseGraph,
  SimpleGraph,
  SimpleGraphQ,
  StarGraph,
  TaggedNestGraph,
  TorusGraph,
  TransitiveClosureGraph,
  TransitiveReductionGraph,
  TreeGraph,
  TreeGraphQ,
  TuranGraph,
  UndirectedGraph,
  UndirectedGraphQ,
  VertexCoordinates,
  VertexCount,
  VertexInComponentGraph,
  VertexInDegree,
  VertexOutComponentGraph,
  VertexOutDegree,
  WeightedAdjacencyGraph,
  WeightedAdjacencyMatrix,
  WeightedGraphQ,
  WheelGraph,
} from '../../../src/index.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';

describe('graph constructors, domain graphs, and transformations (#1661)', () => {
  describe('classic graph families', () => {
    it('PathGraph creates undirected/directed/named/weighted paths', () => {
      const p5 = PathGraph(5);
      expect(p5.nodes).toHaveLength(5);
      expect(p5.edges).toHaveLength(4);
      expect(PathGraphQ(p5)).toBe(true);
      expect(PathGraph(0).nodes).toHaveLength(0);

      const named = PathGraph(['a', 'b', 'c'], { directed: true, weights: [2, 5] });
      expect(named.directed).toBe(true);
      expect(named.nodes.map((n) => n.name)).toEqual(['a', 'b', 'c']);
      expect(named.edges.map((e) => e.weight)).toEqual([2, 5]);
      expect(PathGraphQ(named)).toBe(true);

      expect(() => PathGraph(-1)).toThrow(RangeError);
      expect(() => PathGraph(['a', 'a'])).toThrow(RangeError);
      expect(() => PathGraph(3, { weights: [1] })).toThrow(RangeError);
    });

    it('PetersenGraph has 10 vertices, 15 edges, 3-regular, girth 5', () => {
      const p = PetersenGraph();
      expect(p.nodes).toHaveLength(10);
      expect(p.edges).toHaveLength(15);
      expect(VertexOutDegree(p)).toEqual(new Array<number>(10).fill(3));

      // Verify girth = 5 (no triangles or 4-cycles, shortest cycle length is 5).
      const adj = p.toAdjacency({ weighted: false });
      let minCycle = Infinity;
      for (let s = 0; s < 10; s++) {
        const dist = new Array<number>(10).fill(-1);
        const parent = new Array<number>(10).fill(-1);
        dist[s] = 0;
        const q = [s];
        for (let h = 0; h < q.length; h++) {
          const u = q[h];
          for (let v = 0; v < 10; v++) {
            if (adj[u][v] === 0) continue;
            if (dist[v] === -1) {
              dist[v] = dist[u] + 1;
              parent[v] = u;
              q.push(v);
            } else if (parent[u] !== v) {
              minCycle = Math.min(minCycle, dist[u] + dist[v] + 1);
            }
          }
        }
      }
      expect(minCycle).toBe(5);

      const gp6 = PetersenGraph(6, 2);
      expect(gp6.nodes).toHaveLength(12);
      expect(gp6.edges).toHaveLength(18);
      expect(() => PetersenGraph(2, 1)).toThrow(RangeError);
      expect(() => PetersenGraph(5, 5)).toThrow(RangeError);
    });

    it('StarGraph, WheelGraph, TorusGraph, and TuranGraph match exact combinatorial invariants', () => {
      const s6 = StarGraph(6);
      expect(s6.nodes).toHaveLength(6);
      expect(s6.edges).toHaveLength(5);
      expect(VertexOutDegree(s6)).toEqual([5, 1, 1, 1, 1, 1]);
      expect(TreeGraphQ(s6)).toBe(true);

      const sDir = StarGraph(4, { directed: true, inward: true });
      expect(VertexInDegree(sDir, 0)).toBe(3);

      const w5 = WheelGraph(5);
      expect(w5.nodes).toHaveLength(5);
      expect(w5.edges).toHaveLength(8);
      expect(VertexOutDegree(w5)).toEqual([4, 3, 3, 3, 3]);
      expect(() => WheelGraph(3)).toThrow(RangeError);

      const t34 = TorusGraph([3, 4]);
      expect(t34.nodes).toHaveLength(12);
      expect(t34.edges).toHaveLength(24);
      expect(VertexOutDegree(t34)).toEqual(new Array<number>(12).fill(4));

      const t234 = TorusGraph([2, 3, 4]);
      expect(t234.nodes).toHaveLength(24);
      expect(() => TorusGraph([])).toThrow(TypeError);

      // Turan T(7, 3): parts of sizes 3, 2, 2 -> edges = C(7,2) - (C(3,2)+C(2,2)+C(2,2)) = 21 - 5 = 16
      const tur = TuranGraph(7, 3);
      expect(tur.nodes).toHaveLength(7);
      expect(tur.edges).toHaveLength(16);
      expect(TuranGraph(5, 1).edges).toHaveLength(0);
      expect(TuranGraph(5, 10).edges).toHaveLength(10); // K_5
    });

    it('TreeGraph constructs valid trees and rejects cycles/disconnected inputs', () => {
      const t = TreeGraph([
        ['root', 'left'],
        ['root', 'right'],
        ['left', 'leaf1'],
      ]);
      expect(VertexCount(t)).toBe(4);
      expect(TreeGraphQ(t)).toBe(true);

      // Cycle -> throws RangeError
      expect(() =>
        TreeGraph([
          [0, 1],
          [1, 2],
          [2, 0],
        ])
      ).toThrow(RangeError);
      // Disconnected -> throws RangeError
      expect(() =>
        TreeGraph([
          [0, 1],
          [2, 3],
        ])
      ).toThrow(RangeError);
    });
  });

  describe('functional, relational, nearest-neighbor, and weighted adjacency builders', () => {
    it('NestGraph and TaggedNestGraph expand frontiers cleanly', () => {
      const ng = NestGraph((v) => [Number(v) * 2, Number(v) * 2 + 1], 1, 2);
      expect(ng.directed).toBe(true);
      expect(ng.nodes).toHaveLength(7); // 1, 2, 3, 4, 5, 6, 7
      expect(ng.edges).toHaveLength(6);

      const tng = TaggedNestGraph(
        (v) =>
          v === 'a'
            ? [
                ['b', 'left'],
                ['b', 'right'],
              ]
            : [['c', 'end']],
        'a',
        2
      );
      expect(tng.nodes).toHaveLength(3);
      expect(tng.edges).toHaveLength(3); // two distinct tagged edges a->b plus b->c
      expect(tng.edges.map((e) => e.attributes?.tag)).toEqual(['left', 'right', 'end']);
    });

    it('RelationGraph builds divisibility relation and respects includeSelfLoops', () => {
      const div = RelationGraph((u, v) => v % u === 0, [1, 2, 3, 6], { includeSelfLoops: false });
      // Pairs: 1->2, 1->3, 1->6, 2->6, 3->6 => 5 directed edges
      expect(div.edges).toHaveLength(5);
      const divWithLoops = RelationGraph((u, v) => v % u === 0, [1, 2, 3, 6]);
      expect(divWithLoops.edges).toHaveLength(9);
    });

    it('NearestNeighborGraph supports k-NN and radius modes with coordinates and weights', () => {
      const pts = [
        [0, 0],
        [1, 0],
        [0, 2],
        [10, 0],
      ];
      const knn = NearestNeighborGraph(pts, 1);
      expect(knn.nodes).toHaveLength(4);
      expect(VertexCoordinates(knn)).toEqual(pts);
      // 0<->1 (dist 1), 2->0 (dist 2), 3->1 (dist 9) => 3 undirected edges
      expect(knn.edges).toHaveLength(3);

      const rad = NearestNeighborGraph(pts, { radius: 2.1 });
      // Pairs within 2.1: (0,1)=1, (0,2)=2 => 2 edges (dist(1,2)=sqrt(5)~2.236 > 2.1)
      expect(rad.edges).toHaveLength(2);
      expect(() => NearestNeighborGraph([[0, 1], [1]])).toThrow(RangeError);
    });

    it('WeightedAdjacencyGraph and WeightedAdjacencyMatrix round-trip weighted graphs', () => {
      const wmat = [
        [0, 2.5, 0],
        [2.5, 0, 4],
        [0, 4, 0],
      ];
      const g = WeightedAdjacencyGraph(wmat, { vertexNames: ['x', 'y', 'z'] });
      expect(g.directed).toBe(false);
      expect(WeightedGraphQ(g)).toBe(true);
      expect(WeightedAdjacencyMatrix(g)).toEqual(wmat);

      const infMat = [
        [Infinity, 3],
        [Infinity, Infinity],
      ];
      const gd = WeightedAdjacencyGraph(infMat, { absentValue: Infinity });
      expect(gd.directed).toBe(true);
      expect(WeightedAdjacencyMatrix(gd, { absentValue: Infinity })).toEqual(infMat);
    });
  });

  describe('domain graphs (MeshConnectivityGraph, MoleculeGraph, MorphologicalGraph)', () => {
    it('MeshConnectivityGraph builds 1-skeleton, dual, and incidence graphs', () => {
      const mesh = {
        vertices: [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
        cells: [
          [0, 1, 2],
          [0, 2, 3],
        ],
      };
      const skel = MeshConnectivityGraph(mesh, { weighted: true });
      expect(skel.nodes).toHaveLength(4);
      expect(skel.edges).toHaveLength(5); // 4 boundary + 1 diagonal
      const diagEdge = skel.edges.find((e) => e.from === 0 && e.to === 2);
      expect(diagEdge?.weight).toBeCloseTo(Math.SQRT2, 12);

      const dual = MeshConnectivityGraph(mesh, { mode: 'dual' });
      expect(dual.nodes).toHaveLength(2);
      expect(dual.edges).toHaveLength(1); // share edge (0,2)

      const inc = MeshConnectivityGraph(mesh, { mode: 'incidence' });
      expect(inc.nodes).toHaveLength(6); // 4 vertices + 2 cells
      expect(inc.edges).toHaveLength(6); // 3 vertex incidences per triangle
    });

    it('MoleculeGraph parses SMILES strings and structured { atoms, bonds } specs', () => {
      const ethanol = MoleculeGraph('CCO');
      expect(ethanol.nodes).toHaveLength(3);
      expect(ethanol.edges).toHaveLength(2);
      expect(ethanol.annotations.formula).toBe('C2O');

      const benzene = MoleculeGraph('c1ccccc1');
      expect(benzene.nodes).toHaveLength(6);
      expect(benzene.edges).toHaveLength(6);
      expect(benzene.edges.every((e) => e.weight === 1.5 && e.attributes?.aromatic === true)).toBe(
        true
      );

      const acetic = MoleculeGraph('CC(=O)O');
      expect(acetic.nodes).toHaveLength(4);
      expect(acetic.edges).toHaveLength(3);
      expect(acetic.edges.some((e) => e.weight === 2)).toBe(true);

      const co2 = MoleculeGraph({
        atoms: ['O', 'C', 'O'],
        bonds: [
          [0, 1, 2],
          [1, 2, 2],
        ],
      });
      expect(co2.annotations.formula).toBe('CO2');
      expect(co2.edges.every((e) => e.weight === 2)).toBe(true);

      expect(() => MoleculeGraph('')).toThrow(RangeError);
      expect(() => MoleculeGraph('C(C')).toThrow(RangeError);
      expect(() => invokeRuntime(MoleculeGraph, 42)).toThrow(TypeError);
    });

    it('MorphologicalGraph extracts exact topology from binary skeleton images', () => {
      // Horizontal line of length 4 (pixels (2,1)..(2,5)): 2 endpoints, 1 edge of length 4.
      const line = [
        [0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0],
        [0, 1, 1, 1, 1, 1, 0],
        [0, 0, 0, 0, 0, 0, 0],
      ];
      const gLine = MorphologicalGraph(line, { thin: false });
      expect(gLine.nodes).toHaveLength(2);
      expect(gLine.edges).toHaveLength(1);
      expect(gLine.edges[0].weight).toBeCloseTo(4, 12);

      // T-junction: 3 endpoints + 1 branch junction = 4 vertices, 3 edges.
      const tJunction = [
        [0, 0, 0, 0, 0, 0, 0],
        [0, 1, 1, 1, 1, 1, 0],
        [0, 0, 0, 1, 0, 0, 0],
        [0, 0, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0],
      ];
      const gT = MorphologicalGraph(tJunction, { thin: false });
      expect(gT.nodes).toHaveLength(4);
      expect(gT.edges).toHaveLength(3);

      // Empty image -> empty graph.
      expect(MorphologicalGraph([]).nodes).toHaveLength(0);
    });
  });

  describe('transformations and induced subgraphs', () => {
    it('NeighborhoodGraph, VertexInComponentGraph, and VertexOutComponentGraph induce exact subgraphs', () => {
      const p = PathGraph(6, { directed: true }); // 0->1->2->3->4->5
      const nb = NeighborhoodGraph(p, 2, 1);
      expect(nb.nodes).toHaveLength(3); // {1, 2, 3}
      expect(nb.edges).toHaveLength(2);

      const inG = VertexInComponentGraph(p, 2);
      expect(inG.nodes).toHaveLength(3); // {0, 1, 2}
      expect(inG.edges).toHaveLength(2);

      const outG = VertexOutComponentGraph(p, 3);
      expect(outG.nodes).toHaveLength(3); // {3, 4, 5}
      expect(outG.edges).toHaveLength(2);

      const outR = VertexOutComponentGraph(p, 1, 2);
      expect(outR.nodes).toHaveLength(3); // {1, 2, 3}
    });

    it('ReverseGraph, SimpleGraph, and UndirectedGraph transform structure properly', () => {
      const dir = PathGraph(4, { directed: true });
      const rev = ReverseGraph(dir);
      expect(VertexOutDegree(rev)).toEqual([0, 1, 1, 1]);
      expect(VertexInDegree(rev)).toEqual([1, 1, 1, 0]);

      const multiWithLoop = {
        ...PathGraph(3),
        edges: [
          { from: 0, to: 1, weight: 2 },
          { from: 0, to: 1, weight: 4 },
          { from: 1, to: 1, weight: 5 },
          { from: 1, to: 2, weight: 3 },
        ],
      };
      const simp = SimpleGraph(multiWithLoop, { aggregation: 'sum' });
      expect(SimpleGraphQ(simp)).toBe(true);
      expect(simp.edges).toHaveLength(2);
      expect(simp.edges.find((e) => e.from === 0 && e.to === 1)?.weight).toBe(6);

      const asym = WeightedAdjacencyGraph([
        [0, 1, 1],
        [1, 0, 0],
        [0, 0, 0],
      ]);
      const uAll = UndirectedGraph(asym);
      expect(UndirectedGraphQ(uAll)).toBe(true);
      expect(uAll.edges).toHaveLength(2);
      const uMut = UndirectedGraph(asym, { mode: 'mutual' });
      expect(uMut.edges).toHaveLength(1);
    });

    it('TransitiveClosureGraph and TransitiveReductionGraph invert on DAGs and condense cycles', () => {
      const chain = PathGraph(4, { directed: true }); // 0->1->2->3
      const tc = TransitiveClosureGraph(chain);
      // Reachable pairs: (0,1),(0,2),(0,3),(1,2),(1,3),(2,3) => 6 edges
      expect(tc.edges).toHaveLength(6);

      const tr = TransitiveReductionGraph(tc);
      // Hasse diagram recovers the exact 3 chain edges!
      expect(tr.edges).toHaveLength(3);
      expect(TransitiveClosureGraph(tr).toAdjacency()).toEqual(tc.toAdjacency());

      // Graph with a 3-cycle SCC (0->1->2->0) plus extra chords and tail 2->3:
      const cyclic = WeightedAdjacencyGraph([
        [0, 1, 1, 1],
        [1, 0, 1, 1],
        [1, 1, 0, 1],
        [0, 0, 0, 0],
      ]);
      const trCyc = TransitiveReductionGraph(cyclic);
      // 3 edges for the 3-cycle + 1 inter-SCC edge to vertex 3 = 4 edges
      expect(trCyc.edges).toHaveLength(4);
      expect(TransitiveClosureGraph(trCyc).toAdjacency()).toEqual(
        TransitiveClosureGraph(cyclic).toAdjacency()
      );
    });
  });
});
