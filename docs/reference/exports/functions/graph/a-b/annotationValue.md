# annotationValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
annotationValue(input: GraphInput, target: AnnotationTarget, key: string): unknown
```

**See Also:** [`addEdge`](addEdge.md) · [`addGraphNode`](addGraphNode.md) · [`addGraphVertex`](addGraphVertex.md) · [`adjacencyGraph`](adjacencyGraph.md) · [`adjacencyList`](adjacencyList.md) · [`booleanGraph`](booleanGraph.md) · [`directedGraph`](../d/directedGraph.md) · [`edgeAdd`](../e/edgeAdd.md)
<!-- END GENERATED -->

Read an annotation property of the graph, a vertex, or an edge.

## Details

- `target` is `'graph'`, a vertex index or name, an edge tuple `[u, v]`, or `{ edgeIndex }`.
- The key must be a string; any other key throws `TypeError`.
- An absent annotation, or an edge tuple that matches no edge, returns `undefined`.
- The write counterpart is [`setAnnotationValue`](../s/setAnnotationValue.md), which returns a new graph.

## Examples

### Basic Examples

```ts
const g = graph([0, 1], [1, 0]);
const a = setAnnotationValue(g, 'graph', 'name', 'demo');
annotationValue(a, 'graph', 'name'); // => "demo"
```

### Scope

```ts
const g = graph([0, 1], [1, 0]);
const a = setAnnotationValue(g, [0, 1], 'kind', 'edge');
annotationValue(a, [0, 1], 'kind'); // => "edge"
annotationValue(a, [0, 9], 'kind'); // => undefined
```

## See Also

[`setAnnotationValue`](../s/setAnnotationValue.md), [`edgeTags`](../e/edgeTags.md).
