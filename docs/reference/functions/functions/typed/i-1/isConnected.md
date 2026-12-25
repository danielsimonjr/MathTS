# isConnected

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/networks/algorithms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/networks/algorithms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isConnected(adjInput: NativeMatrixInput<number[][]>): boolean
```

**See Also:** [`adjacencyMatrix`](../a-1/adjacencyMatrix.md) · [`connectedComponents`](../c-3/connectedComponents.md) · [`graphDistance`](../g/graphDistance.md) · [`minimumSpanningTree`](../m-1/minimumSpanningTree.md) · [`shortestPath`](../s-1/shortestPath.md) · [`stronglyConnectedComponents`](../s-2/stronglyConnectedComponents.md) · [`topologicalSort`](../t-1/topologicalSort.md)
<!-- END GENERATED -->

Whether every node reaches every other node in the adjacency matrix.

## Details

- `adj` — Adjacency matrix.

## Examples

### Basic Examples

```ts
isConnected([
  [0, 1],
  [1, 0],
]); // => true
```

## See Also

[`connectedComponents`](../c-3/connectedComponents.md) lists components.
