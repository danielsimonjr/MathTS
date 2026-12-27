# isEmptyGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
isEmptyGraph(input: GraphInput): boolean
```

**See Also:** [`edgeContract`](../e/edgeContract.md) · [`edgeDelete`](../e/edgeDelete.md) · [`edgeIndex`](../e/edgeIndex.md) · [`edgeList`](../e/edgeList.md) · [`edgeRules`](../e/edgeRules.md) · [`edgeTaggedGraph`](../e/edgeTaggedGraph.md) · [`edgeTags`](../e/edgeTags.md) · [`edgeWeight`](../e/edgeWeight.md)
<!-- END GENERATED -->

Test whether a graph has no edges.

## Details

- Reports `true` for a graph with no edge, whatever its vertex count.
- A graph with an isolated vertex and one edge reports `false`.
- The argument may also be a square adjacency matrix.

## Examples

### Basic Examples

```ts
isEmptyGraph(graph(3)); // => true
isEmptyGraph(cycleGraph(4)); // => false
```

## See Also

[`numEdges`](../m-o/numEdges.md), [`isGraph`](isGraph.md), [`isLoopFreeGraph`](../i-2/isLoopFreeGraph.md).
