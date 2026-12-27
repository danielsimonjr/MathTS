# incidenceList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
incidenceList(input: GraphInput, vertex: GraphNodeRef | readonly GraphNodeRef[], distance = 1): GraphEdge[]
```

**See Also:** [`edgeContract`](../e/edgeContract.md) · [`edgeDelete`](../e/edgeDelete.md) · [`edgeIndex`](../e/edgeIndex.md) · [`edgeList`](../e/edgeList.md) · [`edgeRules`](../e/edgeRules.md) · [`edgeTaggedGraph`](../e/edgeTaggedGraph.md) · [`edgeTags`](../e/edgeTags.md) · [`edgeWeight`](../e/edgeWeight.md)
<!-- END GENERATED -->

Edges at or near a vertex.

## Details

- `distance` counts hops: the default `1` gives the edges at the vertex itself, `2` adds the edges at its neighbours, and `Infinity` gives every edge of its component.
- Edges are returned in stored order without repeats, and the direction is ignored.
- `distance` below `1` throws unless it is `Infinity`.
- `vertex` is one vertex or a list of vertices.

## Examples

### Basic Examples

```ts
incidenceList(cycleGraph(4), 1).map((e) => [e.from, e.to]); // => [[0,1],[1,2]]
```

## See Also

[`incidence`](incidence.md), [`edgeList`](../e/edgeList.md), [`neighbors`](../m-o/neighbors.md).
