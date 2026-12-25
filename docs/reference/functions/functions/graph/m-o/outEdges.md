# outEdges

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
outEdges(input: GraphInput, node: GraphNodeRef): IncidentEdgesResult
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Return the edges that leave one vertex (MATLAB `outedges`).

## Details

- Returns `{ edgeIndices, nodes, edges }`: the 0-based edge indices, the target vertex of each edge, and the edge descriptors.
- In an undirected graph the call reports the incident edges, because every edge can be traversed in both directions.

## Examples

### Basic Examples

```ts
const d = digraph([0, 1, 1], [1, 2, 0]);
outEdges(d, 1).edgeIndices; // => [1,2]
```

## See Also

[`inEdges`](../i-1/inEdges.md), [`outDegree`](outDegree.md), [`successors`](../s/successors.md).
