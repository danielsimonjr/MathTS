# minimumSpanningTree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/networks/algorithms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/networks/algorithms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
minimumSpanningTree(adjInput: NativeMatrixInput<number[][]>): number[][]
```

**See Also:** [`adjacencyMatrix`](../a-1/adjacencyMatrix.md) · [`connectedComponents`](../c-3/connectedComponents.md) · [`graphDistance`](../g/graphDistance.md) · [`isConnected`](../i-1/isConnected.md) · [`shortestPath`](../s-1/shortestPath.md) · [`stronglyConnectedComponents`](../s-2/stronglyConnectedComponents.md) · [`topologicalSort`](../t-1/topologicalSort.md)
<!-- END GENERATED -->

Minimum spanning tree edges by Prim's algorithm, as `[from, to, weight]` tuples.

## Details

- `adj` — Symmetric adjacency matrix of a connected graph.

## Examples

### Basic Examples

```ts
minimumSpanningTree([
  [0, 1],
  [1, 0],
]); // => [[0, 1, 1]]
```

## See Also

[`shortestPath`](../s-1/shortestPath.md).
