# graphDegree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
graphDegree(input: GraphInput): number[]
graphDegree(input: GraphInput, node: GraphNodeRef): number
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Alias of [`vertexDegree`](../v-1/vertexDegree.md): the degree of every vertex, or of one vertex (MATLAB `degree`).

## Details

- `graphDegree(g)` returns one degree per vertex, in vertex order.
- `graphDegree(g, v)` returns the degree of `v`.
- In an undirected graph a self-loop adds two to the degree, and a parallel edge adds one per copy.

## Examples

### Basic Examples

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
graphDegree(g); // => [1,3,3,3]
```

## See Also

[`vertexDegree`](../v-1/vertexDegree.md), [`inDegree`](../i-1/inDegree.md), [`outDegree`](../m-o/outDegree.md).
