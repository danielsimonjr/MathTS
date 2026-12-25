# constructDistMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/csgraph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/csgraph.ts)

**Surfaces:** functions export

**Usage**

```ts
constructDistMatrix(input: GraphInput, predecessors: readonly number[], options?: ConstructDistMatrixOptions): number[]
constructDistMatrix(input: GraphInput, predecessors: readonly (readonly number[])[], options?: ConstructDistMatrixOptions): number[][]
constructDistMatrix(input: GraphInput, predecessors: readonly number[] | readonly (readonly number[])[], options: ConstructDistMatrixOptions = {}): number[] | number[][]
```

**See Also:** [`breadthFirstOrder`](../a-b/breadthFirstOrder.md) · [`breadthFirstTree`](../a-b/breadthFirstTree.md) · [`csgraphBellmanFord`](csgraphBellmanFord.md) · [`csgraphConnectedComponents`](csgraphConnectedComponents.md) · [`csgraphShortestPath`](csgraphShortestPath.md) · [`depthFirstOrder`](../d/depthFirstOrder.md) · [`depthFirstTree`](../d/depthFirstTree.md) · [`dijkstra`](../d/dijkstra.md)
<!-- END GENERATED -->

Build a distance vector or matrix from a graph and a predecessor array, as SciPy's `construct_dist_matrix` does.

## Details

- The one-dimensional form takes a predecessor array and returns the distance from the root to every vertex.
- The two-dimensional form takes one predecessor row per source and returns a distance matrix.
- A vertex with no predecessor reports its distance as reachable through the tree that the array describes.

## Examples

### Basic Examples

```ts
const p = breadthFirstOrder(pathGraph(4), 0).predecessors;
constructDistMatrix(pathGraph(4), p); // => [0,1,2,3]
```

## See Also

[`breadthFirstOrder`](../a-b/breadthFirstOrder.md), [`reconstructPath`](../p-r/reconstructPath.md), [`csgraphShortestPath`](csgraphShortestPath.md).
