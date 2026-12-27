# edgeAdd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeAdd(input: GraphInput, edges: | GraphEdgeInput | readonly [GraphNodeRef, GraphNodeRef, number?] | readonly (GraphEdgeInput | readonly [GraphNodeRef, GraphNodeRef, number?])[]): Graph
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Add edges to a graph given as tuples or edge objects (Mathematica `EdgeAdd`).

## Details

- Accepts one tuple `[u, v, w?]`, one `{ from, to, weight?, capacity?, attributes? }` object, or an array of either.
- A tuple without a weight takes the weight `1`; a repeated endpoint pair becomes a parallel edge.
- The input graph is not modified; the new graph extends the vertex count when an endpoint is new.

## Examples

### Basic Examples

```ts
const g = graph([0], [1]);
numEdges(edgeAdd(g, [[1, 2, 3]])); // => 2
```

## See Also

[`addEdge`](../a-b/addEdge.md), [`rmEdge`](../p-r/rmEdge.md), [`directedEdge`](../d/directedEdge.md).
