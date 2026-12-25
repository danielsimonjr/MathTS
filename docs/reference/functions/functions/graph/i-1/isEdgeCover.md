# isEdgeCover

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
isEdgeCover(input: GraphInput, edges: GraphEdgeRef | readonly GraphEdgeRef[]): boolean
```

**See Also:** [`edgeContract`](../e/edgeContract.md) · [`edgeDelete`](../e/edgeDelete.md) · [`edgeIndex`](../e/edgeIndex.md) · [`edgeList`](../e/edgeList.md) · [`edgeRules`](../e/edgeRules.md) · [`edgeTaggedGraph`](../e/edgeTaggedGraph.md) · [`edgeTags`](../e/edgeTags.md) · [`edgeWeight`](../e/edgeWeight.md)
<!-- END GENERATED -->

Test whether a set of edges covers every vertex.

## Details

- Every reference must be an edge of the graph, and every vertex must be an endpoint of one of them.
- A two-number array is read as one `[from, to]` pair.
- An isolated vertex makes the answer `false`, because no edge can reach it.

## Examples

### Basic Examples

```ts
isEdgeCover(cycleGraph(4), [
  [0, 1],
  [2, 3],
]); // => true
isEdgeCover(cycleGraph(4), [[0, 1]]); // => false
```

## See Also

[`findEdgeCover`](../f-1/findEdgeCover.md), [`isVertexCover`](../i-2/isVertexCover.md), [`isIndependentEdgeSet`](isIndependentEdgeSet.md).
