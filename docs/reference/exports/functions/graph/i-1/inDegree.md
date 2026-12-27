# inDegree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
inDegree(input: GraphInput): number[]
inDegree(input: GraphInput, node: GraphNodeRef): number
inDegree(input: GraphInput, node?: GraphNodeRef): number[] | number
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Return the in-degree of every vertex, or of one vertex, in a directed graph (MATLAB `indegree`).

## Details

- Counts the edges that end at the vertex; a self-loop adds one.
- An undirected graph reports the same value as [`vertexDegree`](../v-1/vertexDegree.md).
- `inDegree(g, v)` returns one number, and `inDegree(g)` an array in vertex order.

## Examples

### Basic Examples

```ts
const d = digraph([0, 1, 1], [1, 2, 0]);
inDegree(d); // => [1,1,1]
```

## See Also

[`outDegree`](../m-o/outDegree.md), [`vertexDegree`](../v-1/vertexDegree.md), [`predecessors`](../p-r/predecessors.md).
