# edgeTaggedGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeTaggedGraph(input: GraphInput | readonly TaggedEdgeSpec[], options: EdgeTaggedGraphOptions = {}): Graph
```

**See Also:** [`edgeContract`](edgeContract.md) · [`edgeDelete`](edgeDelete.md) · [`edgeIndex`](edgeIndex.md) · [`edgeList`](edgeList.md) · [`edgeRules`](edgeRules.md) · [`edgeTags`](edgeTags.md) · [`edgeWeight`](edgeWeight.md) · [`hasEdge`](../h/hasEdge.md)
<!-- END GENERATED -->

Graph whose edges carry distinct tags, so parallel edges can be told apart.

## Details

- An edge without a tag gets the smallest positive integer that no other edge between the same vertices uses.
- The tag is stored in the edge attribute `tag`; [`edgeTags`](edgeTags.md) reads them.
- `input` is a graph, or a list of `[from, to]` and `[from, to, tag]` edges with `options.directed` for an edge list.
- Two parallel edges with the same tag throw `RangeError`.

## Examples

### Basic Examples

```ts
edgeTags(
  edgeTaggedGraph([
    [0, 1],
    [0, 1, 'b'],
    [0, 1],
  ])
); // => [1,"b",2]
```

## See Also

[`edgeTags`](edgeTags.md), [`isEdgeTaggedGraph`](../i-1/isEdgeTaggedGraph.md), [`indexEdgeTaggedGraph`](../i-1/indexEdgeTaggedGraph.md).
