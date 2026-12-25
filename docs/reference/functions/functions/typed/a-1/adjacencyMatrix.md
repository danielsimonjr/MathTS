# adjacencyMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/networks/algorithms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/networks/algorithms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
adjacencyMatrix(edgesInput: NativeMatrixInput<number[][]>, n: number, directed: boolean = false): number[][]
```

**See Also:** [`connectedComponents`](../c-3/connectedComponents.md) · [`graphDistance`](../g/graphDistance.md) · [`isConnected`](../i-1/isConnected.md) · [`minimumSpanningTree`](../m-1/minimumSpanningTree.md) · [`shortestPath`](../s-1/shortestPath.md) · [`stronglyConnectedComponents`](../s-2/stronglyConnectedComponents.md) · [`topologicalSort`](../t-1/topologicalSort.md)
<!-- END GENERATED -->

Adjacency matrix from an edge list.

## Details

- [`edges`](../../../geometry/triangulation/a-v/edges.md) — One `[from, to]` pair per edge (integer node ids).
- `n` — Node count.
- `directed` — `true` keeps the orientation; the default is undirected and symmetric.

## Examples

### Basic Examples

```ts
adjacencyMatrix(
  [
    [0, 1],
    [1, 2],
  ],
  3
); // => [[0, 1, 0], [1, 0, 1], [0, 1, 0]]
```

## See Also

[`shortestPath`](../s-1/shortestPath.md) and [`topologicalSort`](../t-1/topologicalSort.md) consume the matrix.
