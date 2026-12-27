# indexGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
indexGraph(input: GraphInput, start = 0): Graph
```

**See Also:** [`edgeContract`](../e/edgeContract.md) · [`edgeDelete`](../e/edgeDelete.md) · [`edgeIndex`](../e/edgeIndex.md) · [`edgeList`](../e/edgeList.md) · [`edgeRules`](../e/edgeRules.md) · [`edgeTaggedGraph`](../e/edgeTaggedGraph.md) · [`edgeTags`](../e/edgeTags.md) · [`edgeWeight`](../e/edgeWeight.md)
<!-- END GENERATED -->

Replace the vertex names by indices.

## Details

- The default `start` of `0` removes the names, because an unnamed vertex is already its 0-based index.
- Any other start names the vertices `String(start)`, `String(start + 1)`, and so on.
- Edges, weights and attributes stay; a start that is not an integer throws `RangeError`.

## Examples

### Basic Examples

```ts
indexGraph(pathGraph(['a', 'b', 'c']), 1).nodes.map((n) => n.name); // => ["1","2","3"]
```

## See Also

[`vertexReplace`](../v-2/vertexReplace.md), [`indexEdgeTaggedGraph`](indexEdgeTaggedGraph.md), [`findNode`](../f-1/findNode.md).
