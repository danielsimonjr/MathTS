# setAnnotationValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
setAnnotationValue(input: GraphInput, target: AnnotationTarget, key: string, value: unknown): Graph
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Return a new graph with an annotation set on the graph, a vertex, or an edge.

## Details

- `target` is `'graph'`, a vertex index or name, an edge tuple `[u, v]`, or `{ edgeIndex }`.
- The key must be a string; any other key throws `TypeError`.
- The input graph is not modified; [`annotationValue`](../a-b/annotationValue.md) reads the value back.
- A tuple that matches no edge throws rather than silently doing nothing.

## Examples

### Basic Examples

```ts
const g = graph([0, 1], [1, 0]);
const a = setAnnotationValue(g, 0, 'color', 'red');
annotationValue(a, 0, 'color'); // => "red"
```

## See Also

[`annotationValue`](../a-b/annotationValue.md), [`setEdgeStyle`](../s/setEdgeStyle.md), [`setVertexStyle`](setVertexStyle.md).
