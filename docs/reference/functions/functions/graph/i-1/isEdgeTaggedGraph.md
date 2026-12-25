# isEdgeTaggedGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
isEdgeTaggedGraph(value: unknown): boolean
```

**See Also:** [`edgeContract`](../e/edgeContract.md) · [`edgeDelete`](../e/edgeDelete.md) · [`edgeIndex`](../e/edgeIndex.md) · [`edgeList`](../e/edgeList.md) · [`edgeRules`](../e/edgeRules.md) · [`edgeTaggedGraph`](../e/edgeTaggedGraph.md) · [`edgeTags`](../e/edgeTags.md) · [`edgeWeight`](../e/edgeWeight.md)
<!-- END GENERATED -->

Test whether every edge carries a distinct tag.

## Details

- Reports `true` only for a graph object in which every edge has a tag and no two parallel edges share one.
- A graph without edges is not edge-tagged, so it reports `false`.
- A value that is not a graph reports `false`.

## Examples

### Basic Examples

```ts
isEdgeTaggedGraph(edgeTaggedGraph([[0, 1]])); // => true
isEdgeTaggedGraph(cycleGraph(4)); // => false
```

## See Also

[`edgeTaggedGraph`](../e/edgeTaggedGraph.md), [`edgeTags`](../e/edgeTags.md), [`isGraph`](isGraph.md).
