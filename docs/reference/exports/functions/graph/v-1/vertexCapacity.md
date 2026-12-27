# vertexCapacity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexCapacity(input: GraphInput): number[]
vertexCapacity(input: GraphInput, vertex: GraphNodeRef): number
vertexCapacity(input: GraphInput, vertex?: GraphNodeRef): number[] | number
```

**See Also:** [`hasVertex`](../h/hasVertex.md) · [`isVertexCover`](../i-2/isVertexCover.md) · [`isVertexWeightedGraph`](../i-2/isVertexWeightedGraph.md) · [`isWeightedGraph`](../i-2/isWeightedGraph.md) · [`setVertexCapacity`](../s/setVertexCapacity.md) · [`setVertexWeight`](../s/setVertexWeight.md) · [`vertexAdd`](vertexAdd.md) · [`vertexContract`](vertexContract.md)
<!-- END GENERATED -->

Capacities of the vertices: the largest flow that may pass through each.

## Details

- A vertex without a capacity has capacity `Infinity`.
- `vertexCapacity(g, v)` returns one number, and `vertexCapacity(g)` an array in vertex order.
- [`setVertexCapacity`](../s/setVertexCapacity.md) writes a capacity.
- The edge analogue is [`edgeCapacity`](../e/edgeCapacity.md).

## Examples

### Basic Examples

```ts
vertexCapacity(cycleGraph(4)).every((c) => c === Infinity); // => true
```

## See Also

[`setVertexCapacity`](../s/setVertexCapacity.md), [`edgeCapacity`](../e/edgeCapacity.md), [`maxFlow`](../m-o/maxFlow.md).
