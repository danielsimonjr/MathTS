# numEdges

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
numEdges(input: GraphInput): number
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Return the number of edges in a graph or a square adjacency matrix (MATLAB `numedges`).

## Details

- Counts every stored edge, so parallel edges count separately.
- For a matrix the count is the number of non-zero entries, which is twice the number of undirected edges in a symmetric matrix.
- [`edgeCount`](../e/edgeCount.md) with an endpoint pair narrows the count to one pair.

## Examples

### Basic Examples

```ts
numEdges(graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3])); // => 5
numEdges(completeGraph(4)); // => 6
```

## See Also

[`numNodes`](numNodes.md), [`edgeCount`](../e/edgeCount.md), [`edgeList`](../e/edgeList.md).
