# edgeIndex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeIndex(input: GraphInput, edge: Exclude<GraphEdgeRef, number>): number
```

**See Also:** [`edgeContract`](edgeContract.md) · [`edgeDelete`](edgeDelete.md) · [`edgeList`](edgeList.md) · [`edgeRules`](edgeRules.md) · [`edgeTaggedGraph`](edgeTaggedGraph.md) · [`edgeTags`](edgeTags.md) · [`edgeWeight`](edgeWeight.md) · [`hasEdge`](../h/hasEdge.md)
<!-- END GENERATED -->

Position of an edge in the edge list.

## Details

- Returns the 0-based index of the first edge between the two endpoints, or `-1` when the graph holds no such edge.
- The orientation matters only for a directed graph, so the two argument orders agree in an undirected graph.
- Of several parallel edges the first counts.
- [`edgeList`](edgeList.md) returns the edges in the same order.

## Examples

### Basic Examples

```ts
const g = cycleGraph(4);
edgeIndex(g, [1, 2]); // => 1
edgeIndex(g, [2, 1]); // => 1
```

## See Also

[`edgeList`](edgeList.md), [`findEdge`](../f-1/findEdge.md), [`hasEdge`](../h/hasEdge.md).
