# isVertexCover

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
isVertexCover(input: GraphInput, vertices: readonly GraphNodeRef[]): boolean
```

**See Also:** [`hasVertex`](../h/hasVertex.md) · [`isVertexWeightedGraph`](isVertexWeightedGraph.md) · [`isWeightedGraph`](isWeightedGraph.md) · [`setVertexCapacity`](../s/setVertexCapacity.md) · [`setVertexWeight`](../s/setVertexWeight.md) · [`vertexAdd`](../v-1/vertexAdd.md) · [`vertexCapacity`](../v-1/vertexCapacity.md) · [`vertexContract`](../v-1/vertexContract.md)
<!-- END GENERATED -->

Test whether a set of vertices touches every edge.

## Details

- Every reference must be a vertex of the graph, and every edge must have an end in the set.
- A vertex that does not exist makes the answer `false`.
- A value that is not an array throws `TypeError`.
- [`findVertexCover`](../f-1/findVertexCover.md) computes a minimum cover.

## Examples

### Basic Examples

```ts
isVertexCover(cycleGraph(4), [0, 2]); // => true
isVertexCover(cycleGraph(4), [0, 1]); // => false
```

## See Also

[`findVertexCover`](../f-1/findVertexCover.md), [`isEdgeCover`](../i-1/isEdgeCover.md), [`isIndependentVertexSet`](../i-1/isIndependentVertexSet.md).
