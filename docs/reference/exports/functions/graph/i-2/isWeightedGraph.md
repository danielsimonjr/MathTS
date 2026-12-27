# isWeightedGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
isWeightedGraph(value: unknown): boolean
```

**See Also:** [`hasVertex`](../h/hasVertex.md) · [`isVertexCover`](isVertexCover.md) · [`isVertexWeightedGraph`](isVertexWeightedGraph.md) · [`setVertexCapacity`](../s/setVertexCapacity.md) · [`setVertexWeight`](../s/setVertexWeight.md) · [`vertexAdd`](../v-1/vertexAdd.md) · [`vertexCapacity`](../v-1/vertexCapacity.md) · [`vertexContract`](../v-1/vertexContract.md)
<!-- END GENERATED -->

Test whether a graph carries edge weights or vertex weights.

## Details

- Reports `true` when [`isEdgeWeightedGraph`](../i-1/isEdgeWeightedGraph.md) or [`isVertexWeightedGraph`](isVertexWeightedGraph.md) is `true`.
- An unweighted graph reports `false`, because every edge weight defaults to `1` and no vertex has a weight.
- A value that is not a graph reports `false`.

## Examples

### Basic Examples

```ts
isWeightedGraph(setVertexWeight(cycleGraph(4), [2, 1, 1, 1])); // => true
isWeightedGraph(cycleGraph(4)); // => false
```

## See Also

[`isEdgeWeightedGraph`](../i-1/isEdgeWeightedGraph.md), [`isVertexWeightedGraph`](isVertexWeightedGraph.md), [`setEdgeWeight`](../s/setEdgeWeight.md).
