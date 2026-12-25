# reorderNodes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
reorderNodes(input: GraphInput, order: readonly GraphNodeRef[]): Graph
```

**See Also:** [`addEdge`](../a-b/addEdge.md) · [`addGraphNode`](../a-b/addGraphNode.md) · [`addGraphVertex`](../a-b/addGraphVertex.md) · [`adjacencyGraph`](../a-b/adjacencyGraph.md) · [`adjacencyList`](../a-b/adjacencyList.md) · [`annotationValue`](../a-b/annotationValue.md) · [`booleanGraph`](../a-b/booleanGraph.md) · [`directedGraph`](../d/directedGraph.md)
<!-- END GENERATED -->

Reorder the vertices of a graph according to a permutation (MATLAB `reordernodes`).

## Details

- `order[newIndex]` names the original vertex that moves to `newIndex`, so `order` must be a permutation of the vertex set.
- The edges follow their endpoints, so the edge count and the weights are unchanged.
- The input graph is not modified.

## Examples

### Basic Examples

```ts
const g = graph([0, 1, 1, 2, 3], [1, 2, 2, 3, 3]);
const r = reorderNodes(g, [3, 2, 1, 0]);
r.edges.length; // => 5
r.edges[0].from; // => 2
```

## See Also

[`vertexReplace`](../v-2/vertexReplace.md), [`reorderNodes`](reorderNodes.md).
