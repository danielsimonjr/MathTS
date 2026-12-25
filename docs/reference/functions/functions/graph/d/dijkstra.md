# dijkstra

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/csgraph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/csgraph.ts)

**Surfaces:** functions export

**Usage**

```ts
dijkstra(input: GraphInput, options?: DijkstraOptions & { readonly returnPredecessors?: false }): number[] | number[][]
dijkstra(input: GraphInput, options: DijkstraOptions & { readonly returnPredecessors: true }): ShortestPathMatrixResult
dijkstra(input: GraphInput, options: DijkstraOptions = {}): number[] | number[][] | ShortestPathMatrixResult
```

**See Also:** [`breadthFirstOrder`](../a-b/breadthFirstOrder.md) · [`breadthFirstTree`](../a-b/breadthFirstTree.md) · [`constructDistMatrix`](../c/constructDistMatrix.md) · [`csgraphBellmanFord`](../c/csgraphBellmanFord.md) · [`csgraphConnectedComponents`](../c/csgraphConnectedComponents.md) · [`csgraphShortestPath`](../c/csgraphShortestPath.md) · [`depthFirstOrder`](depthFirstOrder.md) · [`depthFirstTree`](depthFirstTree.md)
<!-- END GENERATED -->

Shortest-path distances by Dijkstra's algorithm, matching `scipy.sparse.csgraph.dijkstra`.

## Details

- Without `indices` the call returns the full distance matrix; with `indices` it returns one row per source.
- `options.unweighted` counts edges instead of summing weights, `options.limit` caps the reported distance, and `options.minOnly` keeps only the minimum over the sources.
- `options.returnPredecessors: true` returns `{ distances, predecessors }`.
- A negative weight is outside the algorithm's contract; use [`csgraphBellmanFord`](../c/csgraphBellmanFord.md) or [`johnson`](../j-l/johnson.md) instead.

## Examples

### Basic Examples

```ts
dijkstra(pathGraph(4), { indices: 0 }); // => [0,1,2,3]
```

### Scope

```ts
dijkstra(pathGraph(4)); // => [[0,1,2,3],[1,0,1,2],[2,1,0,1],[3,2,1,0]]
```

## See Also

[`csgraphShortestPath`](../c/csgraphShortestPath.md), [`csgraphBellmanFord`](../c/csgraphBellmanFord.md), [`shortestPathTree`](../s/shortestPathTree.md).
