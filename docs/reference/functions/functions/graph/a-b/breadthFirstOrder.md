# breadthFirstOrder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/csgraph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/csgraph.ts)

**Surfaces:** functions export

**Usage**

```ts
breadthFirstOrder(input: GraphInput, iStart: number, options?: TraversalOrderOptions & { readonly returnPredecessors?: true }): TraversalOrderResult
breadthFirstOrder(input: GraphInput, iStart: number, options: TraversalOrderOptions & { readonly returnPredecessors: false }): number[]
breadthFirstOrder(input: GraphInput, iStart: number, options: TraversalOrderOptions = {}): TraversalOrderResult | number[]
```

**See Also:** [`breadthFirstTree`](breadthFirstTree.md) · [`constructDistMatrix`](../c/constructDistMatrix.md) · [`csgraphBellmanFord`](../c/csgraphBellmanFord.md) · [`csgraphConnectedComponents`](../c/csgraphConnectedComponents.md) · [`csgraphShortestPath`](../c/csgraphShortestPath.md) · [`depthFirstOrder`](../d/depthFirstOrder.md) · [`depthFirstTree`](../d/depthFirstTree.md) · [`dijkstra`](../d/dijkstra.md)
<!-- END GENERATED -->

Breadth-first traversal order and predecessor array from one start vertex.

## Details

- Returns `{ order, predecessors }`: the visit order and the predecessor of every vertex.
- A vertex the traversal does not reach keeps the sentinel `-9999` as its predecessor.
- `options.returnPredecessors: false` returns the order array alone.
- `options.directed` selects whether the edge direction is followed; the traversal reads the edges as directed by default, matching SciPy.

## Examples

### Basic Examples

```ts
const r = breadthFirstOrder(pathGraph(4), 0);
r.order; // => [0,1,2,3]
r.predecessors; // => [-9999,0,1,2]
```

## See Also

[`depthFirstOrder`](../d/depthFirstOrder.md), [`breadthFirstTree`](breadthFirstTree.md), [`csgraphShortestPath`](../c/csgraphShortestPath.md).
