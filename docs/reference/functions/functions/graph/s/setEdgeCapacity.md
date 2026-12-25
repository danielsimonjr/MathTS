# setEdgeCapacity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
setEdgeCapacity(input: GraphInput, u: GraphNodeRef, vOrCapacity: GraphNodeRef | number, capacityArg?: number): Graph
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Return a new graph with an explicit capacity on one edge.

## Details

- `setEdgeCapacity(g, u, v, capacity)` sets the capacity of the edge `u` → `v`.
- `setEdgeCapacity(g, edgeIndex, capacity)` sets the capacity of the edge at that 0-based index; an index outside the edge array throws `RangeError`.
- The capacity must be a finite number and is stored separately from the edge weight.
- In an undirected graph the capacity matrix holds both orientations, so the entry for `u` → `v` doubles in the matrix form.

## Examples

### Basic Examples

```ts
const d = digraph([0, 1], [1, 2]);
const c = setEdgeCapacity(d, 0, 1, 5);
edgeCapacity(c, 0, 1); // => 5
```

### Scope

```ts
const d = digraph([0, 1], [1, 2]);
const c = setEdgeCapacity(d, 0, 7);
edgeCapacity(c, 0, 1); // => 7
```

## See Also

[`edgeCapacity`](../e/edgeCapacity.md), [`maxFlow`](../m-o/maxFlow.md), [`setEdgeWeight`](setEdgeWeight.md).
