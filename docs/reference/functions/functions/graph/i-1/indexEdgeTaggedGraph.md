# indexEdgeTaggedGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
indexEdgeTaggedGraph(input: GraphInput, start = 0): Graph
```

**See Also:** [`edgeContract`](../e/edgeContract.md) · [`edgeDelete`](../e/edgeDelete.md) · [`edgeIndex`](../e/edgeIndex.md) · [`edgeList`](../e/edgeList.md) · [`edgeRules`](../e/edgeRules.md) · [`edgeTaggedGraph`](../e/edgeTaggedGraph.md) · [`edgeTags`](../e/edgeTags.md) · [`edgeWeight`](../e/edgeWeight.md)
<!-- END GENERATED -->

Replace the edge tags by consecutive integers.

## Details

- Edge `i` is tagged `start + i`.
- The default `start` of `0` makes a tag equal to the edge index; Wolfram starts at `1` because its indices do.
- A start that is not an integer throws `RangeError`.

## Examples

### Basic Examples

```ts
edgeTags(
  indexEdgeTaggedGraph(
    edgeTaggedGraph([
      [0, 1],
      [1, 2],
    ])
  )
); // => [0,1]
```

## See Also

[`edgeTaggedGraph`](../e/edgeTaggedGraph.md), [`edgeTags`](../e/edgeTags.md), [`indexGraph`](indexGraph.md).
