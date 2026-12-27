# edgeCapacity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeCapacity(input: GraphInput): number[][]
edgeCapacity(input: GraphInput, u: GraphNodeRef, v: GraphNodeRef): number
edgeCapacity(input: GraphInput, u?: GraphNodeRef, v?: GraphNodeRef): number[][] | number
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Return the flow-capacity matrix of a graph, or the capacity of one edge.

## Details

- `edgeCapacity(g)` returns an `n` by `n` matrix; an entry is the capacity of the edge at that position and `0` where no edge runs.
- `edgeCapacity(g, u, v)` returns the capacity of the edge `u` → `v`; passing only one endpoint throws `TypeError`.
- An edge without an explicit capacity falls back to its weight.
- The capacity is the field read by [`maxFlow`](../m-o/maxFlow.md) and [`minCut`](../m-o/minCut.md).

## Examples

### Basic Examples

```ts
const d = digraph([0, 1], [1, 2]);
const c = setEdgeCapacity(d, 0, 1, 5);
edgeCapacity(c, 0, 1); // => 5
edgeCapacity(c, 1, 0); // => 0
```

### Scope

An edge without a capacity reports its weight:

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
edgeCapacity(g, 0, 1); // => 1
```

## See Also

[`setEdgeCapacity`](../s/setEdgeCapacity.md), [`maxFlow`](../m-o/maxFlow.md), [`minCut`](../m-o/minCut.md), [`edgeWeight`](../e/edgeWeight.md).
