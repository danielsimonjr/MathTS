# neighbors

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
neighbors(input: GraphInput, node: GraphNodeRef): number[]
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Return the sorted unique neighbours of one vertex (MATLAB `neighbors`).

## Details

- A parallel edge is reported once, so the list holds distinct vertex indices in ascending order.
- In a directed graph the result is the union of the predecessors and the successors.
- A vertex outside the graph throws through the shared vertex resolver.

## Examples

### Basic Examples

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
neighbors(g, 1); // => [0,2]
```

## See Also

[`adjacencyList`](../a-b/adjacencyList.md), [`successors`](../s/successors.md), [`predecessors`](../p-r/predecessors.md).
