# depthFirstTree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/csgraph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/csgraph.ts)

**Surfaces:** functions export

**Usage**

```ts
depthFirstTree(input: GraphInput, iStart: number, options: TraversalTreeOptions = {}): number[][]
```

**See Also:** [`breadthFirstOrder`](../a-b/breadthFirstOrder.md) · [`breadthFirstTree`](../a-b/breadthFirstTree.md) · [`constructDistMatrix`](../c/constructDistMatrix.md) · [`csgraphBellmanFord`](../c/csgraphBellmanFord.md) · [`csgraphConnectedComponents`](../c/csgraphConnectedComponents.md) · [`csgraphShortestPath`](../c/csgraphShortestPath.md) · [`depthFirstOrder`](depthFirstOrder.md) · [`dijkstra`](dijkstra.md)
<!-- END GENERATED -->

Directed spanning tree produced by a depth-first search from one vertex.

## Details

- Runs `scipy.sparse.csgraph.depth_first_tree`: the result is an `n` by `n` weighted adjacency matrix holding the discovery edges.
- On a path the depth-first and breadth-first trees coincide.
- `options.directed` selects whether the edge direction is followed; it defaults to `true`.

## Examples

### Basic Examples

```ts
depthFirstTree(pathGraph(4), 0); // => [[0,1,0,0],[0,0,1,0],[0,0,0,1],[0,0,0,0]]
```

## See Also

[`depthFirstOrder`](depthFirstOrder.md), [`breadthFirstTree`](../a-b/breadthFirstTree.md), [`dfs`](dfs.md).
