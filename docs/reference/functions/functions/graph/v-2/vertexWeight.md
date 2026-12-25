# vertexWeight

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexWeight(input: GraphInput): number[]
vertexWeight(input: GraphInput, vertex: GraphNodeRef): number
vertexWeight(input: GraphInput, vertex?: GraphNodeRef): number[] | number
```

**See Also:** [`hasVertex`](../h/hasVertex.md) · [`isVertexCover`](../i-2/isVertexCover.md) · [`isVertexWeightedGraph`](../i-2/isVertexWeightedGraph.md) · [`isWeightedGraph`](../i-2/isWeightedGraph.md) · [`setVertexCapacity`](../s/setVertexCapacity.md) · [`setVertexWeight`](../s/setVertexWeight.md) · [`vertexAdd`](../v-1/vertexAdd.md) · [`vertexCapacity`](../v-1/vertexCapacity.md)
<!-- END GENERATED -->

Weights of the vertices.

## Details

- A vertex without a weight has weight `1`.
- `vertexWeight(g, v)` returns one number, and `vertexWeight(g)` an array in vertex order.
- [`setVertexWeight`](../s/setVertexWeight.md) writes a weight, and [`isVertexWeightedGraph`](../i-2/isVertexWeightedGraph.md) tests for one.

## Examples

### Basic Examples

```ts
vertexWeight(cycleGraph(4)); // => [1,1,1,1]
vertexWeight(setVertexWeight(cycleGraph(4), [2, 1, 1, 1])); // => [2,1,1,1]
```

## See Also

[`setVertexWeight`](../s/setVertexWeight.md), [`isVertexWeightedGraph`](../i-2/isVertexWeightedGraph.md), [`edgeWeight`](../e/edgeWeight.md).
