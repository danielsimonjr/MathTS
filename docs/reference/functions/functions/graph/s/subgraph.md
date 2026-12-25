# subgraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
subgraph(input: GraphInput, nodes: readonly GraphNodeRef[]): Graph
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Extract the induced subgraph on a set of vertices (MATLAB `subgraph`).

## Details

- Keeps every edge whose two endpoints are both in `nodes`, so an edge to a vertex outside the set is dropped.
- The kept vertices are renumbered from `0` in the order given.
- A vertex outside the graph throws through the shared vertex resolver.

## Examples

### Basic Examples

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
numNodes(subgraph(g, [0, 1])); // => 2
numEdges(subgraph(g, [0, 1])); // => 1
```

## See Also

[`rmNode`](../p-r/rmNode.md), [`graphDifference`](../g-1/graphDifference.md), [`neighborhoodGraph`](../m-o/neighborhoodGraph.md).
