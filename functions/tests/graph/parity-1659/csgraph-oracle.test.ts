/**
 * Differential oracle tests for SciPy `scipy.sparse.csgraph` parity (#1659).
 *
 * All expected matrices, traversal orders, predecessors, sources, and
 * component labels were generated with:
 *   Python 3.12 · NumPy 2.5.5 · SciPy 1.18.1 (`scipy.sparse.csgraph`)
 */

import { describe, it, expect } from 'vitest';
import {
  bellmanFord,
  bfs,
  breadthFirstOrder,
  breadthFirstTree,
  connectedComponents,
  constructDistMatrix,
  csgraphBellmanFord,
  csgraphConnectedComponents,
  csgraphShortestPath,
  depthFirstOrder,
  depthFirstTree,
  dfs,
  digraph,
  dijkstra,
  johnson,
  reconstructPath,
  shortestPath,
} from '../../../src/index.js';

const INF = Infinity;
const NP = -9999;

// 6-node weighted directed graph with cycle 0->1->2->3->0, sink 4, isolated source 5->4
const G1: number[][] = [
  [0, 2, 5, 0, 0, 0],
  [0, 0, 1, 4, 0, 0],
  [0, 0, 0, 1, 7, 0],
  [3, 0, 0, 0, 2, 0],
  [0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 1, 0],
];

// 5-node negative-weight directed graph (CLRS Bellman-Ford graph; no negative cycles)
const GNEG: number[][] = [
  [0, 6, 0, 7, 0],
  [0, 0, 5, 8, -4],
  [0, -2, 0, 0, 0],
  [0, 0, -3, 0, 9],
  [2, 0, 7, 0, 0],
];

// Asymmetric matrix to pin SciPy's directed=False symmetric-min weight rule
const ASYM: number[][] = [
  [0, 5, 0],
  [2, 0, 3],
  [0, 1, 0],
];

describe('scipy.sparse.csgraph parity (oracle: SciPy 1.18.1 / NumPy 2.5.5)', () => {
  describe('breadthFirstOrder / depthFirstOrder / breadthFirstTree / depthFirstTree', () => {
    it('matches scipy breadth_first_order (directed and undirected)', () => {
      const dir = breadthFirstOrder(G1, 0, { directed: true });
      expect(dir.order).toEqual([0, 1, 2, 3, 4]);
      expect(dir.predecessors).toEqual([NP, 0, 0, 1, 2, NP]);

      const undir = breadthFirstOrder(G1, 0, { directed: false });
      expect(undir.order).toEqual([0, 1, 2, 3, 4, 5]);
      expect(undir.predecessors).toEqual([NP, 0, 0, 0, 2, 4]);

      expect(breadthFirstOrder(G1, 0, { returnPredecessors: false })).toEqual([0, 1, 2, 3, 4]);
    });

    it('matches scipy depth_first_order (directed and undirected)', () => {
      const dir = depthFirstOrder(G1, 0, { directed: true });
      expect(dir.order).toEqual([0, 1, 2, 3, 4]);
      expect(dir.predecessors).toEqual([NP, 0, 1, 2, 3, NP]);

      const undir = depthFirstOrder(G1, 0, { directed: false });
      expect(undir.order).toEqual([0, 1, 2, 3, 4, 5]);
      expect(undir.predecessors).toEqual([NP, 0, 1, 2, 3, 4]);

      expect(depthFirstOrder(G1, 0, { returnPredecessors: false })).toEqual([0, 1, 2, 3, 4]);
    });

    it('matches scipy breadth_first_tree and depth_first_tree', () => {
      expect(breadthFirstTree(G1, 0, { directed: true })).toEqual([
        [0, 2, 5, 0, 0, 0],
        [0, 0, 0, 4, 0, 0],
        [0, 0, 0, 0, 7, 0],
        [0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0],
      ]);

      expect(depthFirstTree(G1, 0, { directed: true })).toEqual([
        [0, 2, 0, 0, 0, 0],
        [0, 0, 1, 0, 0, 0],
        [0, 0, 0, 1, 0, 0],
        [0, 0, 0, 0, 2, 0],
        [0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0],
      ]);

      // Undirected asymmetric weights pick min(A[u][v], A[v][u]) per SciPy 1.18.1
      expect(breadthFirstTree(ASYM, 0, { directed: false })).toEqual([
        [0, 2, 0],
        [0, 0, 1],
        [0, 0, 0],
      ]);
      expect(depthFirstTree(ASYM, 0, { directed: false })).toEqual([
        [0, 2, 0],
        [0, 0, 1],
        [0, 0, 0],
      ]);
    });
  });

  describe('csgraphConnectedComponents', () => {
    it('matches scipy connected_components weak and strong labels', () => {
      const weak = csgraphConnectedComponents(G1, { directed: true, connection: 'weak' });
      expect(weak).toEqual({ nComponents: 1, labels: [0, 0, 0, 0, 0, 0] });

      const strong = csgraphConnectedComponents(G1, { directed: true, connection: 'strong' });
      expect(strong).toEqual({ nComponents: 3, labels: [1, 1, 1, 1, 0, 2] });

      // Disconnected undirected graph
      const disc = [
        [0, 1, 0, 0],
        [1, 0, 0, 0],
        [0, 0, 0, 1],
        [0, 0, 1, 0],
      ];
      expect(csgraphConnectedComponents(disc, { directed: false })).toEqual({
        nComponents: 2,
        labels: [0, 0, 1, 1],
      });
    });
  });

  describe('dijkstra, csgraphBellmanFord, johnson, csgraphShortestPath', () => {
    const G1_DIST_ORACLE: number[][] = [
      [0, 2, 3, 4, 6, INF],
      [5, 0, 1, 2, 4, INF],
      [4, 6, 0, 1, 3, INF],
      [3, 5, 6, 0, 2, INF],
      [INF, INF, INF, INF, 0, INF],
      [INF, INF, INF, INF, 1, 0],
    ];
    const G1_PRED_ORACLE: number[][] = [
      [NP, 0, 1, 2, 3, NP],
      [3, NP, 1, 2, 3, NP],
      [3, 0, NP, 2, 3, NP],
      [3, 0, 1, NP, 3, NP],
      [NP, NP, NP, NP, NP, NP],
      [NP, NP, NP, NP, 5, NP],
    ];

    it('matches scipy dijkstra all-pairs, undirected, unweighted, limit, minOnly, and Graph input', () => {
      const res = dijkstra(G1, { directed: true, returnPredecessors: true });
      expect(res.distances).toEqual(G1_DIST_ORACLE);
      expect(res.predecessors).toEqual(G1_PRED_ORACLE);

      // Works seamlessly on Digraph objects
      expect(dijkstra(digraph(G1))).toEqual(G1_DIST_ORACLE);

      // Undirected symmetric-min
      expect(dijkstra(G1, { directed: false })).toEqual([
        [0, 2, 3, 3, 5, 6],
        [2, 0, 1, 2, 4, 5],
        [3, 1, 0, 1, 3, 4],
        [3, 2, 1, 0, 2, 3],
        [5, 4, 3, 2, 0, 1],
        [6, 5, 4, 3, 1, 0],
      ]);

      // Unweighted
      expect(dijkstra(G1, { directed: true, unweighted: true })).toEqual([
        [0, 1, 1, 2, 2, INF],
        [2, 0, 1, 1, 2, INF],
        [2, 3, 0, 1, 1, INF],
        [1, 2, 2, 0, 1, INF],
        [INF, INF, INF, INF, 0, INF],
        [INF, INF, INF, INF, 1, 0],
      ]);

      // Distance limit
      expect(dijkstra(G1, { directed: true, indices: 0, limit: 4 })).toEqual([
        0,
        2,
        3,
        4,
        INF,
        INF,
      ]);

      // minOnly with sources tracking
      const mo = dijkstra(G1, {
        directed: true,
        indices: [1, 5],
        returnPredecessors: true,
        minOnly: true,
      });
      expect(mo.distances).toEqual([5, 0, 1, 2, 1, 0]);
      expect(mo.predecessors).toEqual([3, NP, 1, 2, 5, NP]);
      expect(mo.sources).toEqual([1, 1, 1, 1, 5, 5]);

      // Asymmetric undirected min-weight rule
      expect(dijkstra(ASYM, { directed: false })).toEqual([
        [0, 2, 3],
        [2, 0, 1],
        [3, 1, 0],
      ]);
    });

    it('matches scipy bellman_ford, johnson, and shortest_path (auto/FW/BF/J) on negative weights', () => {
      const GNEG_DIST_ORACLE: number[][] = [
        [0, 2, 4, 7, -2],
        [-2, 0, 2, 5, -4],
        [-4, -2, 0, 3, -6],
        [-7, -5, -3, 0, -9],
        [2, 4, 6, 9, 0],
      ];
      const GNEG_PRED_ORACLE: number[][] = [
        [NP, 2, 3, 0, 1],
        [4, NP, 3, 0, 1],
        [4, 2, NP, 0, 1],
        [4, 2, 3, NP, 1],
        [4, 2, 3, 0, NP],
      ];

      const bf = csgraphBellmanFord(GNEG, { directed: true, returnPredecessors: true });
      expect(bf.distances).toEqual(GNEG_DIST_ORACLE);
      expect(bf.predecessors).toEqual(GNEG_PRED_ORACLE);

      const jRes = johnson(GNEG, { directed: true, returnPredecessors: true });
      expect(jRes.distances).toEqual(GNEG_DIST_ORACLE);
      expect(jRes.predecessors).toEqual(GNEG_PRED_ORACLE);

      for (const method of ['auto', 'FW', 'BF', 'J'] as const) {
        const sp = csgraphShortestPath(GNEG, { method, directed: true, returnPredecessors: true });
        expect(sp.distances).toEqual(GNEG_DIST_ORACLE);
      }

      // Single-source and subset indices
      expect(csgraphShortestPath(GNEG, { method: 'FW', indices: 0 })).toEqual([0, 2, 4, 7, -2]);
      expect(csgraphShortestPath(GNEG, { method: 'J', indices: [0, 3] })).toEqual([
        [0, 2, 4, 7, -2],
        [-7, -5, -3, 0, -9],
      ]);
    });

    it('detects negative cycles in bellman_ford, johnson, and Floyd-Warshall', () => {
      const negCycle = [
        [0, 1, 0],
        [0, 0, -3],
        [1, 0, 0],
      ];
      expect(() => csgraphBellmanFord(negCycle)).toThrow(RangeError);
      expect(() => johnson(negCycle)).toThrow(RangeError);
      expect(() => csgraphShortestPath(negCycle, { method: 'FW' })).toThrow(RangeError);
    });

    it('matches scipy construct_dist_matrix and reconstruct_path', () => {
      expect(constructDistMatrix(G1, G1_PRED_ORACLE, { directed: true })).toEqual(G1_DIST_ORACLE);
      expect(constructDistMatrix(G1, G1_PRED_ORACLE[0], { directed: true })).toEqual([
        0,
        2,
        3,
        4,
        6,
        INF,
      ]);
      expect(constructDistMatrix(G1, G1_PRED_ORACLE[0], { directed: true, nullValue: -1 })).toEqual(
        [0, 2, 3, 4, 6, -1]
      );

      expect(reconstructPath(G1, G1_PRED_ORACLE[0], true)).toEqual([
        [0, 2, 0, 0, 0, 0],
        [0, 0, 1, 0, 0, 0],
        [0, 0, 0, 1, 0, 0],
        [0, 0, 0, 0, 2, 0],
        [0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0],
      ]);

      // Undirected constructDistMatrix uses min(A[u][v], A[v][u])
      const asymRes = dijkstra(ASYM, { directed: false, returnPredecessors: true });
      expect(
        constructDistMatrix(ASYM, asymRes.predecessors as number[][], { directed: false })
      ).toEqual(asymRes.distances);
    });
  });

  describe('backward compatibility of existing MathTS graph APIs', () => {
    it('keeps bfs, dfs, bellmanFord, connectedComponents, shortestPath return shapes unchanged', () => {
      const path3 = [
        [0, 1, 0],
        [1, 0, 1],
        [0, 1, 0],
      ];
      expect(bfs(path3, 0)).toEqual([0, 1, 2]);
      expect(dfs(path3, 0)).toEqual([0, 1, 2]);
      expect(bellmanFord(path3, 0)).toEqual({ dist: [0, 1, 2], hasNegativeCycle: false });
      expect(connectedComponents(path3)).toEqual([[0, 1, 2]]);
      expect(shortestPath(path3, 0, 2)).toEqual([0, 1, 2]);
    });
  });

  describe('input validation', () => {
    it('throws clear errors on invalid bounds, NaN limits, and non-matrix inputs', () => {
      expect(() => breadthFirstOrder(G1, -1)).toThrow(RangeError);
      expect(() => depthFirstOrder(G1, 99)).toThrow(RangeError);
      expect(() => dijkstra(G1, { limit: Number.NaN })).toThrow(RangeError);
      expect(() => csgraphShortestPath(G1, { indices: 99 })).toThrow(RangeError);
      expect(() => constructDistMatrix(G1, [0, 1])).toThrow(RangeError);
      expect(() => reconstructPath(G1, [0, 1])).toThrow(RangeError);
    });
  });
});
