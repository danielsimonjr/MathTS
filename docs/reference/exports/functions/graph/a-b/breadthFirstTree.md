# breadthFirstTree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/csgraph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/csgraph.ts)

**Surfaces:** functions export

**Usage**

```ts
breadthFirstTree(input: GraphInput, iStart: number, options: TraversalTreeOptions = {}): number[][]
```

**See Also:** [`breadthFirstOrder`](breadthFirstOrder.md) · [`constructDistMatrix`](../c/constructDistMatrix.md) · [`csgraphBellmanFord`](../c/csgraphBellmanFord.md) · [`csgraphConnectedComponents`](../c/csgraphConnectedComponents.md) · [`csgraphShortestPath`](../c/csgraphShortestPath.md) · [`depthFirstOrder`](../d/depthFirstOrder.md) · [`depthFirstTree`](../d/depthFirstTree.md) · [`dijkstra`](../d/dijkstra.md)
<!-- END GENERATED -->

Directed spanning tree produced by a breadth-first search from one vertex.

## Details

- Runs `scipy.sparse.csgraph.breadth_first_tree`: the result is an `n` by `n` weighted adjacency matrix holding the discovery edges.
- A vertex the search does not reach has no incoming tree edge.
- `options.directed` selects whether the edge direction is followed; it defaults to `true`.
- [`breadthFirstOrder`](breadthFirstOrder.md) returns the traversal itself.

## Examples

### Basic Examples

```ts
breadthFirstTree(pathGraph(4), 0); // => [[0,1,0,0],[0,0,1,0],[0,0,0,1],[0,0,0,0]]
```

## See Also

[`breadthFirstOrder`](breadthFirstOrder.md), [`depthFirstTree`](../d/depthFirstTree.md), [`shortestPathTree`](../s/shortestPathTree.md).
