# findEdge

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
findEdge(input: GraphInput): EdgeEndpointsResult
findEdge(input: GraphInput, s: GraphNodeRef, t: GraphNodeRef): number[]
findEdge(input: GraphInput, s: readonly GraphNodeRef[], t: readonly GraphNodeRef[]): number[][]
findEdge(input: GraphInput, s?: GraphNodeRef | readonly GraphNodeRef[], t?: GraphNodeRef | readonly GraphNodeRef[]): EdgeEndpointsResult | number[] | number[][]
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Find the indices of the edges between two vertices, or enumerate every edge.

## Details

- `findEdge(g)` returns `{ s, t, weights }`: the source endpoints, the target endpoints and the weights, in edge order.
- `findEdge(g, s, t)` returns the 0-based indices of the edges between the two endpoints, and an empty array when none exists.
- With endpoint arrays, `findEdge(g, s, t)` returns one index array per pair.

## Examples

### Basic Examples

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
findEdge(g).s; // => [0,1,1,2,3]
findEdge(g, 1, 2); // => [1,2]
```

## See Also

[`findNode`](findNode.md), [`edgeIndex`](../e/edgeIndex.md), [`edgeList`](../e/edgeList.md).
