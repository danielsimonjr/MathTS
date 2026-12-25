# graphDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/networks/algorithms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/networks/algorithms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
graphDistance(adjInput: NativeMatrixInput<number[][]>, start: number, end: number): number
```

**See Also:** [`adjacencyMatrix`](../a-1/adjacencyMatrix.md) · [`connectedComponents`](../c-3/connectedComponents.md) · [`isConnected`](../i-1/isConnected.md) · [`minimumSpanningTree`](../m-1/minimumSpanningTree.md) · [`shortestPath`](../s-1/shortestPath.md) · [`stronglyConnectedComponents`](../s-2/stronglyConnectedComponents.md) · [`topologicalSort`](../t-1/topologicalSort.md)
<!-- END GENERATED -->

Distance from `start` to `end` over a non-negative adjacency matrix.

## Details

- `adj` — Adjacency matrix with positive entries as edge weights.
- `start`, `end` — Node ids.

## Examples

### Basic Examples

```ts
graphDistance(
  [
    [0, 1],
    [1, 0],
  ],
  0,
  1
); // => 1
```

## See Also

[`shortestPath`](../s-1/shortestPath.md) reconstructs routes.
