# csgraphBellmanFord

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/csgraph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/csgraph.ts)

**Surfaces:** functions export

**Usage**

```ts
csgraphBellmanFord(input: GraphInput, options?: CsgraphShortestPathOptions & { readonly returnPredecessors?: false }): number[] | number[][]
csgraphBellmanFord(input: GraphInput, options: CsgraphShortestPathOptions & { readonly returnPredecessors: true }): ShortestPathMatrixResult
csgraphBellmanFord(input: GraphInput, options: CsgraphShortestPathOptions = {}): number[] | number[][] | ShortestPathMatrixResult
```

**See Also:** [`breadthFirstOrder`](../a-b/breadthFirstOrder.md) · [`breadthFirstTree`](../a-b/breadthFirstTree.md) · [`constructDistMatrix`](constructDistMatrix.md) · [`csgraphConnectedComponents`](csgraphConnectedComponents.md) · [`csgraphShortestPath`](csgraphShortestPath.md) · [`depthFirstOrder`](../d/depthFirstOrder.md) · [`depthFirstTree`](../d/depthFirstTree.md) · [`dijkstra`](../d/dijkstra.md)
<!-- END GENERATED -->

All-pairs Bellman-Ford shortest paths, matching `scipy.sparse.csgraph.bellman_ford`.

## Details

- Accepts negative edge weights, which Dijkstra cannot.
- Throws `RangeError` when a negative-weight cycle is reachable from a requested source.
- `options.indices` restricts the sources; `options.returnPredecessors: true` returns `{ distances, predecessors }`.
- An unreachable pair reports `Infinity`, which a JSON render shows as `null`.

## Examples

### Basic Examples

```ts
const d = digraph([0, 1], [1, 2]);
csgraphBellmanFord(d)[0]; // => [0,1,2]
```

## See Also

[`csgraphShortestPath`](csgraphShortestPath.md), [`johnson`](../j-l/johnson.md), [`dijkstra`](../d/dijkstra.md).
