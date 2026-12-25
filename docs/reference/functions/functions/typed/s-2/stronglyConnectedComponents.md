# stronglyConnectedComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/networks/algorithms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/networks/algorithms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
stronglyConnectedComponents(adjInput: NativeMatrixInput<number[][]>): number[][]
```

**See Also:** [`adjacencyMatrix`](../a-1/adjacencyMatrix.md) · [`connectedComponents`](../c-3/connectedComponents.md) · [`graphDistance`](../g/graphDistance.md) · [`isConnected`](../i-1/isConnected.md) · [`minimumSpanningTree`](../m-1/minimumSpanningTree.md) · [`shortestPath`](../s-1/shortestPath.md) · [`topologicalSort`](../t-1/topologicalSort.md)
<!-- END GENERATED -->

Strongly connected components (node lists), for directed graphs.

## Details

- `adj` — Adjacency matrix.

## Examples

### Basic Examples

```ts
stronglyConnectedComponents([
  [0, 1],
  [1, 0],
]); // => [[1, 0]]
```

## See Also

[`connectedComponents`](../c-3/connectedComponents.md) weakly connects.
