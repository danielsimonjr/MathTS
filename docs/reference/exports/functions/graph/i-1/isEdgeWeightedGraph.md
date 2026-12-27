# isEdgeWeightedGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
isEdgeWeightedGraph(value: unknown): boolean
```

**See Also:** [`edgeContract`](../e/edgeContract.md) · [`edgeDelete`](../e/edgeDelete.md) · [`edgeIndex`](../e/edgeIndex.md) · [`edgeList`](../e/edgeList.md) · [`edgeRules`](../e/edgeRules.md) · [`edgeTaggedGraph`](../e/edgeTaggedGraph.md) · [`edgeTags`](../e/edgeTags.md) · [`edgeWeight`](../e/edgeWeight.md)
<!-- END GENERATED -->

Test whether a graph carries an edge weight other than the default.

## Details

- Every stored edge has a weight and `1` is the default, so a graph counts as edge-weighted when at least one weight differs from `1`.
- A value that is not a graph reports `false`.
- [`setEdgeWeight`](../s/setEdgeWeight.md) sets a weight.

## Examples

### Basic Examples

```ts
isEdgeWeightedGraph(graph({ edges: [{ from: 0, to: 1, weight: 2 }] })); // => true
isEdgeWeightedGraph(cycleGraph(4)); // => false
```

## See Also

[`edgeWeight`](../e/edgeWeight.md), [`setEdgeWeight`](../s/setEdgeWeight.md), [`isGraph`](isGraph.md).
