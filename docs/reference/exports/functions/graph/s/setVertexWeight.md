# setVertexWeight

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
setVertexWeight(input: GraphInput, weights: readonly number[]): Graph
setVertexWeight(input: GraphInput, vertex: GraphNodeRef, weight: number): Graph
setVertexWeight(input: GraphInput, vertexOrWeights: GraphNodeRef | readonly number[], weight?: number): Graph
```

**See Also:** [`hasVertex`](../h/hasVertex.md) · [`isVertexCover`](../i-2/isVertexCover.md) · [`isVertexWeightedGraph`](../i-2/isVertexWeightedGraph.md) · [`isWeightedGraph`](../i-2/isWeightedGraph.md) · [`setVertexCapacity`](setVertexCapacity.md) · [`vertexAdd`](../v-1/vertexAdd.md) · [`vertexCapacity`](../v-1/vertexCapacity.md) · [`vertexContract`](../v-1/vertexContract.md)
<!-- END GENERATED -->

Return a new graph with vertex weights.

## Details

- `setVertexWeight(g, weights)` replaces every weight in vertex order, and `setVertexWeight(g, vertex, weight)` sets one.
- The weight is stored in the vertex attribute `weight` and read back by [`vertexWeight`](../v-2/vertexWeight.md).
- The input graph is not modified.

## Examples

### Basic Examples

```ts
vertexWeight(setVertexWeight(cycleGraph(4), [2, 1, 1, 1])); // => [2,1,1,1]
```

## See Also

[`vertexWeight`](../v-2/vertexWeight.md), [`setVertexCapacity`](setVertexCapacity.md), [`isVertexWeightedGraph`](../i-2/isVertexWeightedGraph.md).
