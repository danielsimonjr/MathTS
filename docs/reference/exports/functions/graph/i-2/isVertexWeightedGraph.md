# isVertexWeightedGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
isVertexWeightedGraph(value: unknown): boolean
```

**See Also:** [`hasVertex`](../h/hasVertex.md) · [`isVertexCover`](isVertexCover.md) · [`isWeightedGraph`](isWeightedGraph.md) · [`setVertexCapacity`](../s/setVertexCapacity.md) · [`setVertexWeight`](../s/setVertexWeight.md) · [`vertexAdd`](../v-1/vertexAdd.md) · [`vertexCapacity`](../v-1/vertexCapacity.md) · [`vertexContract`](../v-1/vertexContract.md)
<!-- END GENERATED -->

Test whether a graph carries vertex weights.

## Details

- Reports `true` for a graph object in which at least one vertex has a numeric weight attribute.
- A value that is not a graph reports `false`.
- [`setVertexWeight`](../s/setVertexWeight.md) writes a weight.

## Examples

### Basic Examples

```ts
isVertexWeightedGraph(setVertexWeight(cycleGraph(4), [2, 1, 1, 1])); // => true
isVertexWeightedGraph(cycleGraph(4)); // => false
```

## See Also

[`vertexWeight`](../v-2/vertexWeight.md), [`isWeightedGraph`](isWeightedGraph.md), [`isEdgeWeightedGraph`](../i-1/isEdgeWeightedGraph.md).
