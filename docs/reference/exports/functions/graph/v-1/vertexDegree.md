# vertexDegree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexDegree(input: GraphInput): number[]
vertexDegree(input: GraphInput, node: GraphNodeRef): number
vertexDegree(input: GraphInput, node?: GraphNodeRef): number[] | number
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Return the degree of every vertex, or of one vertex (Mathematica `VertexDegree`).

## Details

- An undirected graph counts each incident edge, with a self-loop counted twice and a parallel edge once per copy.
- A directed graph counts each edge once in each direction it touches the vertex.
- The name avoids a collision with the polynomial `degree`; [`graphDegree`](../g-1/graphDegree.md) is the MATLAB alias.

## Examples

### Basic Examples

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
vertexDegree(g); // => [1,3,3,3]
```

## See Also

[`graphDegree`](../g-1/graphDegree.md), [`inDegree`](../i-1/inDegree.md), [`outDegree`](../m-o/outDegree.md).
