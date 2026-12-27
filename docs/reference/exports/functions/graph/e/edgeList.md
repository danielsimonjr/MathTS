# edgeList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeList(input: GraphInput, filter?: (edge: GraphEdge, index: number) => boolean): GraphEdge[]
```

**See Also:** [`edgeContract`](edgeContract.md) · [`edgeDelete`](edgeDelete.md) · [`edgeIndex`](edgeIndex.md) · [`edgeRules`](edgeRules.md) · [`edgeTaggedGraph`](edgeTaggedGraph.md) · [`edgeTags`](edgeTags.md) · [`edgeWeight`](edgeWeight.md) · [`hasEdge`](../h/hasEdge.md)
<!-- END GENERATED -->

List the edges of a graph in stored order.

## Details

- Returns edge records with `from`, `to`, `weight` and any capacity or attribute field.
- Endpoints are 0-based vertex indices, and an undirected edge is stored with `from <= to`.
- `filter` takes `(edge, index)` and keeps the edges it accepts; a non-function filter throws `TypeError`.
- A parallel edge appears once per copy.

## Examples

### Basic Examples

```ts
edgeList(cycleGraph(4)).map((e) => [e.from, e.to]); // => [[0,1],[1,2],[2,3],[0,3]]
```

## See Also

[`edgeRules`](edgeRules.md), [`edgeIndex`](edgeIndex.md), [`numEdges`](../m-o/numEdges.md).
