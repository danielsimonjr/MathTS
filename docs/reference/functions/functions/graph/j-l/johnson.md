# johnson

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/csgraph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/csgraph.ts)

**Surfaces:** functions export

**Usage**

```ts
johnson(input: GraphInput, options?: CsgraphShortestPathOptions & { readonly returnPredecessors?: false }): number[] | number[][]
johnson(input: GraphInput, options: CsgraphShortestPathOptions & { readonly returnPredecessors: true }): ShortestPathMatrixResult
johnson(input: GraphInput, options: CsgraphShortestPathOptions = {}): number[] | number[][] | ShortestPathMatrixResult
```

**See Also:** [`breadthFirstOrder`](../a-b/breadthFirstOrder.md) · [`breadthFirstTree`](../a-b/breadthFirstTree.md) · [`constructDistMatrix`](../c/constructDistMatrix.md) · [`csgraphBellmanFord`](../c/csgraphBellmanFord.md) · [`csgraphConnectedComponents`](../c/csgraphConnectedComponents.md) · [`csgraphShortestPath`](../c/csgraphShortestPath.md) · [`depthFirstOrder`](../d/depthFirstOrder.md) · [`depthFirstTree`](../d/depthFirstTree.md)
<!-- END GENERATED -->

All-pairs shortest paths by Johnson's algorithm.

## Details

- Reweights the edges with Bellman-Ford, then runs Dijkstra from every source, so negative edge weights are allowed.
- Throws `RangeError` when a negative-weight cycle exists.
- `options.indices` restricts the sources; `options.returnPredecessors: true` returns `{ distances, predecessors }`.
- An unreachable pair reports `Infinity`.

## Examples

### Basic Examples

```ts
const d = digraph([0, 1], [1, 2]);
johnson(d)[0]; // => [0,1,2]
```

## See Also

[`csgraphBellmanFord`](../c/csgraphBellmanFord.md), [`dijkstra`](../d/dijkstra.md), [`floydWarshall`](../f-2/floydWarshall.md).
