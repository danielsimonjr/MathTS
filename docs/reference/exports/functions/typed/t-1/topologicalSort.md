# topologicalSort

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/networks/algorithms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/networks/algorithms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
topologicalSort(adjInput: NativeMatrixInput<number[][]>): number[]
```

**See Also:** [`adjacencyMatrix`](../a-1/adjacencyMatrix.md) · [`connectedComponents`](../c-3/connectedComponents.md) · [`graphDistance`](../g/graphDistance.md) · [`isConnected`](../i-1/isConnected.md) · [`minimumSpanningTree`](../m-1/minimumSpanningTree.md) · [`shortestPath`](../s-1/shortestPath.md) · [`stronglyConnectedComponents`](../s-2/stronglyConnectedComponents.md)
<!-- END GENERATED -->

Topological order of the nodes of a directed graph.

## Details

- `adj` — Adjacency matrix of a directed acyclic graph.

## Examples

### Basic Examples

```ts
topologicalSort([
  [0, 1],
  [0, 0],
]); // => [0, 1]
```

## See Also

[`isConnected`](../i-1/isConnected.md) and [`connectedComponents`](../c-3/connectedComponents.md).
