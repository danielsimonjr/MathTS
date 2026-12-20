/**
 * Graph Theory Functions
 *
 * Provides fundamental graph algorithms operating on adjacency matrices:
 * - adjacencyMatrix: create adjacency matrix from edge list
 * - shortestPath: Dijkstra's algorithm for shortest path
 * - minimumSpanningTree: Prim's algorithm for MST
 * - connectedComponents: BFS-based component detection
 * - stronglyConnectedComponents: Tarjan's algorithm for directed graphs
 * - topologicalSort: Kahn's algorithm for DAGs
 * - isConnected: check if graph is connected
 * - graphDistance: shortest path length between two nodes
 * - pageRank: PageRank centrality with optional random-restart fan-out (Slice 5.13)
 * - betweennessCentrality: Brandes betweenness centrality with optional restarts
 * - eigenvectorCentrality: power-iteration eigenvector centrality with optional restarts
 *
 * Input format: adjacency matrix as number[][] where adj[i][j] > 0
 * means an edge from i to j with that weight.
 *
 * Worker-dispatch strategy (Slice 5.13) — centrality random-restart fan-out:
 * - When `restarts >= CENTRALITY_WORKER_THRESHOLD` (4), the N independent
 *   restart computations are fanned out via `Promise.all`.  Each restart uses a
 *   different random-initialisation seed derived from the caller-supplied
 *   `restartSeed` via SplitMix64-style hashing:
 *     `seed_k = (baseSeed ^ (k * 0x9E3779B97F4A7C15)) >>> 0`
 * - Graph serialisation: the adjacency matrix is plain `number[][]` and is
 *   passed directly.  Option B (main-thread fan-out) is used because registering
 *   a new worker handler would require modifying parallel/src/workerpool/worker.ts
 *   which is outside this slice's scope.
 *
 * @packageDocumentation
 */

export { CENTRALITY_WORKER_THRESHOLD } from './fast-paths/centrality-restarts.js';
export {
  adjacencyMatrix,
  shortestPath,
  minimumSpanningTree,
  connectedComponents,
  stronglyConnectedComponents,
  topologicalSort,
  isConnected,
  graphDistance,
} from './networks/algorithms.js';
export {
  type CentralityRestartOptions,
  type PageRankOptions,
  type PageRankResult,
  type PageRankRestartResult,
  pageRank,
  type BetweennessOptions,
  type BetweennessResult,
  type BetweennessRestartResult,
  betweennessCentrality,
  type EigenvectorOptions,
  type EigenvectorResult,
  type EigenvectorRestartResult,
  eigenvectorCentrality,
} from './networks/centrality.js';
