# edgeTags

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeTags(input: GraphInput, between?: readonly [GraphNodeRef, GraphNodeRef]): (EdgeTag | undefined)[]
```

**See Also:** [`edgeContract`](edgeContract.md) · [`edgeDelete`](edgeDelete.md) · [`edgeIndex`](edgeIndex.md) · [`edgeList`](edgeList.md) · [`edgeRules`](edgeRules.md) · [`edgeTaggedGraph`](edgeTaggedGraph.md) · [`edgeWeight`](edgeWeight.md) · [`hasEdge`](../h/hasEdge.md)
<!-- END GENERATED -->

Tags of the edges.

## Details

- Returns one tag per edge in stored order, and `undefined` for an edge without a tag.
- `between` restricts the read to the edges of one endpoint pair.
- A tag is a number or a string, and two parallel edges never share one in a tagged graph.

## Examples

### Basic Examples

```ts
edgeTags(cycleGraph(4)).every((t) => t === undefined); // => true
```

### Scope

```ts
edgeTags(
  edgeTaggedGraph([
    [0, 1],
    [0, 1, 'b'],
  ])
); // => [1,"b"]
```

## See Also

[`edgeTaggedGraph`](edgeTaggedGraph.md), [`isEdgeTaggedGraph`](../i-1/isEdgeTaggedGraph.md), [`edgeList`](edgeList.md).
