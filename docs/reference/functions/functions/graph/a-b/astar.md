# astar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/optimization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/optimization.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
astar(adjInput: NativeMatrixInput<number[][]>, start: number, goal: number, heuristic: (node: number) => number): AStarResult
```

**See Also:** [`hungarian`](../h/hungarian.md) · [`maxFlow`](../m-o/maxFlow.md) · [`minCut`](../m-o/minCut.md)
<!-- END GENERATED -->

A* shortest path on a weighted adjacency matrix.

## Details

- The heuristic estimates the cost from a vertex to the goal; `() => 0` reduces the search to Dijkstra's algorithm.
- Returns `{ path, cost }`, and `{ path: [], cost: Infinity }` when the goal is unreachable.
- A directed edge `i` → `j` exists when the entry is finite and non-zero, and the weights should be non-negative for optimality.
- An admissible heuristic never overestimates, which keeps the result optimal.

## Examples

### Basic Examples

```ts
const adj = [
  [0, 1, 4],
  [1, 0, 1],
  [4, 1, 0],
];
astar(adj, 0, 2, () => 0).path; // => [0,1,2]
astar(adj, 0, 2, () => 0).cost; // => 2
```

## See Also

[`dijkstra`](../d/dijkstra.md), [`findPath`](../f-1/findPath.md), [`bellmanFord`](bellmanFord.md).
