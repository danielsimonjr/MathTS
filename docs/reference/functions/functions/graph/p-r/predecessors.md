# predecessors

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
predecessors(input: GraphInput, node: GraphNodeRef): number[]
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Return the sorted unique predecessors of one vertex (MATLAB `predecessors`).

## Details

- A predecessor is a vertex `u` with an edge `u` → `node`; the list holds distinct indices in ascending order.
- An undirected graph reports the same list as [`successors`](../s/successors.md) and [`neighbors`](../m-o/neighbors.md).

## Examples

### Basic Examples

```ts
const d = digraph([0, 1, 1], [1, 2, 0]);
predecessors(d, 1); // => [0]
```

## See Also

[`successors`](../s/successors.md), [`inDegree`](../i-1/inDegree.md), [`inEdges`](../i-1/inEdges.md).
