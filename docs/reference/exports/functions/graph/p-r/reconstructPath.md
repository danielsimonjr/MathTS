# reconstructPath

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/csgraph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/csgraph.ts)

**Surfaces:** functions export

**Usage**

```ts
reconstructPath(input: GraphInput, predecessors: readonly number[], directed?: boolean): number[][]
```

**See Also:** [`breadthFirstOrder`](../a-b/breadthFirstOrder.md) · [`breadthFirstTree`](../a-b/breadthFirstTree.md) · [`constructDistMatrix`](../c/constructDistMatrix.md) · [`csgraphBellmanFord`](../c/csgraphBellmanFord.md) · [`csgraphConnectedComponents`](../c/csgraphConnectedComponents.md) · [`csgraphShortestPath`](../c/csgraphShortestPath.md) · [`depthFirstOrder`](../d/depthFirstOrder.md) · [`depthFirstTree`](../d/depthFirstTree.md)
<!-- END GENERATED -->

Build the predecessor-tree matrix from a one-dimensional predecessor array.

## Details

- Each entry `predecessors[j]` becomes the edge `predecessors[j]` → `j`, with its weight read from the input graph.
- A negative entry means the vertex has no predecessor, so it contributes no edge.
- `directed` (default `true`) selects whether the edge direction is followed.
- A predecessor array whose length differs from the vertex count throws.

## Examples

### Basic Examples

```ts
reconstructPath(pathGraph(4), [-9999, 0, 1, 2]); // => [[0,1,0,0],[0,0,1,0],[0,0,0,1],[0,0,0,0]]
```

## See Also

[`constructDistMatrix`](../c/constructDistMatrix.md), [`shortestPathTree`](../s/shortestPathTree.md), [`findPath`](../f-1/findPath.md).
