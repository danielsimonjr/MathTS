# rmNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
rmNode(input: GraphInput, nodes: GraphNodeRef | readonly GraphNodeRef[]): Graph
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Return a new graph with vertices and their incident edges removed (MATLAB `rmnode`).

## Details

- `nodes` is one index or name, or an array of them.
- Every edge incident to a removed vertex is removed with it, and the remaining vertices are renumbered from `0`.
- [`vertexDelete`](../v-1/vertexDelete.md) is the same operation under the Mathematica name.

## Examples

### Basic Examples

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
numNodes(rmNode(g, 1)); // => 3
numEdges(rmNode(g, 1)); // => 2
```

## See Also

[`vertexDelete`](../v-1/vertexDelete.md), [`rmEdge`](rmEdge.md), [`subgraph`](../s/subgraph.md).
