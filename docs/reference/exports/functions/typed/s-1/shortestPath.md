# shortestPath

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/networks/algorithms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/networks/algorithms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
shortestPath(adjInput: NativeMatrixInput<number[][]>, start: number, end: number): number[]
```

**See Also:** [`adjacencyMatrix`](../a-1/adjacencyMatrix.md) · [`connectedComponents`](../c-3/connectedComponents.md) · [`graphDistance`](../g/graphDistance.md) · [`isConnected`](../i-1/isConnected.md) · [`minimumSpanningTree`](../m-1/minimumSpanningTree.md) · [`stronglyConnectedComponents`](../s-2/stronglyConnectedComponents.md) · [`topologicalSort`](../t-1/topologicalSort.md)
<!-- END GENERATED -->

Dijkstra shortest path from `start` to `end` over a non-negative adjacency matrix.

## Details

- `adj` — Adjacency matrix with positive entries as edge weights.
- `start`, `end` — Node ids.
- Only edges `adj[u][v] > 0` relax; the node sequence returns.

## Examples

### Basic Examples

```ts
shortestPath(
  [
    [0, 1, 0],
    [1, 0, 1],
    [0, 1, 0],
  ],
  0,
  2
); // => [0, 1, 2]
```

## See Also

[`graphDistance`](../g/graphDistance.md) gives the distance alone.
