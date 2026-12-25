# depthFirstOrder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/csgraph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/csgraph.ts)

**Surfaces:** functions export

**Usage**

```ts
depthFirstOrder(input: GraphInput, iStart: number, options?: TraversalOrderOptions & { readonly returnPredecessors?: true }): TraversalOrderResult
depthFirstOrder(input: GraphInput, iStart: number, options: TraversalOrderOptions & { readonly returnPredecessors: false }): number[]
depthFirstOrder(input: GraphInput, iStart: number, options: TraversalOrderOptions = {}): TraversalOrderResult | number[]
```

**See Also:** [`breadthFirstOrder`](../a-b/breadthFirstOrder.md) · [`breadthFirstTree`](../a-b/breadthFirstTree.md) · [`constructDistMatrix`](../c/constructDistMatrix.md) · [`csgraphBellmanFord`](../c/csgraphBellmanFord.md) · [`csgraphConnectedComponents`](../c/csgraphConnectedComponents.md) · [`csgraphShortestPath`](../c/csgraphShortestPath.md) · [`depthFirstTree`](depthFirstTree.md) · [`dijkstra`](dijkstra.md)
<!-- END GENERATED -->

Depth-first traversal order and predecessor array from one start vertex.

## Details

- Returns `{ order, predecessors }`: the visit order and the predecessor of every vertex.
- A vertex the traversal does not reach keeps the sentinel `-9999` as its predecessor.
- `options.returnPredecessors: false` returns the order array alone.
- `options.directed` selects whether the edge direction is followed.

## Examples

### Basic Examples

```ts
depthFirstOrder(pathGraph(4), 0).order; // => [0,1,2,3]
```

## See Also

[`breadthFirstOrder`](../a-b/breadthFirstOrder.md), [`depthFirstTree`](depthFirstTree.md), [`dfs`](dfs.md).
