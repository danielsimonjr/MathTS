# flipEdge

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
flipEdge(input: GraphInput, sOrIndices?: number | readonly number[] | GraphNodeRef | readonly GraphNodeRef[], t?: GraphNodeRef | readonly GraphNodeRef[]): Graph
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Reverse edge directions in a directed graph (MATLAB `flipedge`).

## Details

- With no selection, every edge is reversed.
- A selection is an edge index, an array of edge indices, or an endpoint pair `(s, t)` / pair arrays.
- The input graph is not modified; the result keeps the vertex set and the edge order.

## Examples

### Basic Examples

```ts
const d = digraph([0, 1, 1], [1, 2, 0]);
flipEdge(d).edges.map((e) => [e.from, e.to]); // => [[1,0],[2,1],[0,1]]
```

## See Also

[`reverseGraph`](../p-r/reverseGraph.md), [`digraph`](../d/digraph.md), [`edgeAdd`](../e/edgeAdd.md).
