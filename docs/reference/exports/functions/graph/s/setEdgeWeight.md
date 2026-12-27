# setEdgeWeight

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
setEdgeWeight(input: GraphInput, weights: readonly number[]): Graph
setEdgeWeight(input: GraphInput, edge: GraphEdgeRef, weight: number): Graph
setEdgeWeight(input: GraphInput, edgeOrWeights: GraphEdgeRef | readonly number[], weight?: number): Graph
```

**See Also:** [`edgeContract`](../e/edgeContract.md) · [`edgeDelete`](../e/edgeDelete.md) · [`edgeIndex`](../e/edgeIndex.md) · [`edgeList`](../e/edgeList.md) · [`edgeRules`](../e/edgeRules.md) · [`edgeTaggedGraph`](../e/edgeTaggedGraph.md) · [`edgeTags`](../e/edgeTags.md) · [`edgeWeight`](../e/edgeWeight.md)
<!-- END GENERATED -->

Return a new graph with new edge weights.

## Details

- `setEdgeWeight(g, weights)` replaces every weight in stored order, so the array length must match the edge count.
- `setEdgeWeight(g, edge, weight)` sets one edge, given as an index or an endpoint pair.
- The input graph is not modified; [`edgeWeight`](../e/edgeWeight.md) reads the result.

## Examples

### Basic Examples

```ts
const g = cycleGraph(4);
edgeWeight(setEdgeWeight(g, [5, 1, 1, 1])); // => [5,1,1,1]
edgeWeight(setEdgeWeight(g, [0, 1], 5), [0, 1]); // => 5
```

## See Also

[`edgeWeight`](../e/edgeWeight.md), [`setEdgeCapacity`](setEdgeCapacity.md), [`isEdgeWeightedGraph`](../i-1/isEdgeWeightedGraph.md).
