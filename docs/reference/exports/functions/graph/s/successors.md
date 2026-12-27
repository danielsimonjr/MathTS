# successors

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
successors(input: GraphInput, node: GraphNodeRef): number[]
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Return the sorted unique successors of one vertex (MATLAB `successors`).

## Details

- A successor is a vertex `v` with an edge `node` → `v`; the list holds distinct indices in ascending order.
- An undirected graph reports the same list as [`predecessors`](../p-r/predecessors.md) and [`neighbors`](../m-o/neighbors.md).

## Examples

### Basic Examples

```ts
const d = digraph([0, 1, 1], [1, 2, 0]);
successors(d, 1); // => [0,2]
```

## See Also

[`predecessors`](../p-r/predecessors.md), [`outDegree`](../m-o/outDegree.md), [`outEdges`](../m-o/outEdges.md).
