# edgeCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeCount(input: GraphInput, s?: GraphNodeRef, t?: GraphNodeRef): number
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Count the edges of a graph, or the edges between one pair of endpoints (Mathematica `EdgeCount`).

## Details

- `edgeCount(g)` counts every edge, parallel edges included; it equals [`numEdges`](../m-o/numEdges.md).
- `edgeCount(g, s, t)` counts the edges between `s` and `t`; in an undirected graph the pair is unordered, so the two argument orders agree.
- Passing only one of `s` and `t` throws `TypeError`.

## Examples

### Basic Examples

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
edgeCount(g); // => 5
edgeCount(g, 1, 2); // => 2
```

## See Also

[`numEdges`](../m-o/numEdges.md), [`findEdge`](../f-1/findEdge.md), [`numNodes`](../m-o/numNodes.md).
