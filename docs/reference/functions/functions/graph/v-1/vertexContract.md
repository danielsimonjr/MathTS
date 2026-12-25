# vertexContract

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexContract(input: GraphInput, vertices: readonly GraphNodeRef[] | readonly (readonly GraphNodeRef[])[], options: GraphContractOptions = {}): Graph
```

**See Also:** [`hasVertex`](../h/hasVertex.md) · [`isVertexCover`](../i-2/isVertexCover.md) · [`isVertexWeightedGraph`](../i-2/isVertexWeightedGraph.md) · [`isWeightedGraph`](../i-2/isWeightedGraph.md) · [`setVertexCapacity`](../s/setVertexCapacity.md) · [`setVertexWeight`](../s/setVertexWeight.md) · [`vertexAdd`](vertexAdd.md) · [`vertexCapacity`](vertexCapacity.md)
<!-- END GENERATED -->

Merge a set of vertices into one vertex.

## Details

- Edges between the merged vertices disappear, and the merged vertex takes the index, name and attributes of the member with the smallest index.
- The later vertices move down, so the vertex count drops by one per merged set.
- `vertices` is one set, or a list of sets; `options` selects how the parallel edges that the contraction creates are treated.
- [`edgeContract`](../e/edgeContract.md) contracts a single edge instead.

## Examples

### Basic Examples

```ts
numNodes(vertexContract(cycleGraph(4), [0, 1])); // => 3
```

## See Also

[`edgeContract`](../e/edgeContract.md), [`vertexDelete`](vertexDelete.md), [`simplifyGraph`](../s/simplifyGraph.md).
