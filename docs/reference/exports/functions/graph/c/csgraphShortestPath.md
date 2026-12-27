# csgraphShortestPath

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/csgraph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/csgraph.ts)

**Surfaces:** functions export

**Usage**

```ts
csgraphShortestPath(input: GraphInput, options?: CsgraphDispatchOptions & { readonly returnPredecessors?: false }): number[] | number[][]
csgraphShortestPath(input: GraphInput, options: CsgraphDispatchOptions & { readonly returnPredecessors: true }): ShortestPathMatrixResult
csgraphShortestPath(input: GraphInput, options: CsgraphDispatchOptions = {}): number[] | number[][] | ShortestPathMatrixResult
```

**See Also:** [`breadthFirstOrder`](../a-b/breadthFirstOrder.md) · [`breadthFirstTree`](../a-b/breadthFirstTree.md) · [`constructDistMatrix`](constructDistMatrix.md) · [`csgraphBellmanFord`](csgraphBellmanFord.md) · [`csgraphConnectedComponents`](csgraphConnectedComponents.md) · [`depthFirstOrder`](../d/depthFirstOrder.md) · [`depthFirstTree`](../d/depthFirstTree.md) · [`dijkstra`](../d/dijkstra.md)
<!-- END GENERATED -->

Shortest-path dispatcher matching `scipy.sparse.csgraph.shortest_path`.

## Details

- `options.method` selects `'D'` (Dijkstra), `'BF'` (Bellman-Ford), `'J'` (Johnson), `'FW'` (Floyd-Warshall) or `'auto'`.
- The default `'auto'` picks Dijkstra when every weight is non-negative and Johnson when a negative weight is present.
- Without `indices` the call returns the full distance matrix; with `indices` it returns one row per source.
- `options.returnPredecessors: true` returns `{ distances, predecessors }`.

## Examples

### Basic Examples

```ts
csgraphShortestPath(pathGraph(4)); // => [[0,1,2,3],[1,0,1,2],[2,1,0,1],[3,2,1,0]]
```

## See Also

[`dijkstra`](../d/dijkstra.md), [`csgraphBellmanFord`](csgraphBellmanFord.md), [`johnson`](../j-l/johnson.md), [`floydWarshall`](../f-2/floydWarshall.md).
