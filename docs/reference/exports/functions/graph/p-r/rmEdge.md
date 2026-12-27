# rmEdge

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
rmEdge(input: GraphInput, sOrIndices: number | readonly number[] | GraphNodeRef | readonly GraphNodeRef[], t?: GraphNodeRef | readonly GraphNodeRef[]): Graph
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Return a new graph with edges removed (MATLAB `rmedge`).

## Details

- A selection is an edge index, an array of edge indices, an endpoint pair `(s, t)`, or pair arrays.
- Removing an endpoint pair removes every edge between the two vertices, parallel edges included.
- The vertices stay, so a vertex may be left with no edge.

## Examples

### Basic Examples

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
numEdges(rmEdge(g, 0, 1)); // => 4
numEdges(rmEdge(g, 1, 2)); // => 3
```

## See Also

[`edgeDelete`](../e/edgeDelete.md), [`rmNode`](rmNode.md), [`addEdge`](../a-b/addEdge.md).
