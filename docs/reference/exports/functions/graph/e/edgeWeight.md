# edgeWeight

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/edge-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/edge-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeWeight(input: GraphInput): number[]
edgeWeight(input: GraphInput, edge: GraphEdgeRef): number
edgeWeight(input: GraphInput, edge?: GraphEdgeRef): number[] | number
```

**See Also:** [`edgeContract`](edgeContract.md) · [`edgeDelete`](edgeDelete.md) · [`edgeIndex`](edgeIndex.md) · [`edgeList`](edgeList.md) · [`edgeRules`](edgeRules.md) · [`edgeTaggedGraph`](edgeTaggedGraph.md) · [`edgeTags`](edgeTags.md) · [`hasEdge`](../h/hasEdge.md)
<!-- END GENERATED -->

Weights of the edges.

## Details

- `edgeWeight(g)` returns one weight per edge in stored order, and `edgeWeight(g, edge)` the weight of that edge.
- An edge without an explicit weight has weight `1`.
- The weights of parallel edges between a given pair are added, so a doubled edge reports twice its weight.
- [`setEdgeWeight`](../s/setEdgeWeight.md) writes the weights.

## Examples

### Basic Examples

```ts
edgeWeight(cycleGraph(4)); // => [1,1,1,1]
```

## See Also

[`setEdgeWeight`](../s/setEdgeWeight.md), [`isEdgeWeightedGraph`](../i-1/isEdgeWeightedGraph.md), [`edgeCapacity`](edgeCapacity.md).
