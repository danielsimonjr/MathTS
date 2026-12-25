# vertexOutDegree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexOutDegree(input: GraphInput): number[]
vertexOutDegree(input: GraphInput, node: GraphNodeRef): number
```

**See Also:** [`hasVertex`](../h/hasVertex.md) · [`isVertexCover`](../i-2/isVertexCover.md) · [`isVertexWeightedGraph`](../i-2/isVertexWeightedGraph.md) · [`isWeightedGraph`](../i-2/isWeightedGraph.md) · [`setVertexCapacity`](../s/setVertexCapacity.md) · [`setVertexWeight`](../s/setVertexWeight.md) · [`vertexAdd`](vertexAdd.md) · [`vertexCapacity`](vertexCapacity.md)
<!-- END GENERATED -->

Number of edges that leave each vertex (the Mathematica name of [`outDegree`](../m-o/outDegree.md)).

## Details

- Counts the edges that start at the vertex; an undirected graph reports its degree.
- `vertexOutDegree(g, v)` returns one number, and `vertexOutDegree(g)` an array in vertex order.
- The function is the same object as `outDegree`.

## Examples

### Basic Examples

```ts
const d = digraph([0, 1, 2], [1, 2, 3]);
vertexOutDegree(d); // => [1,1,1,0]
```

## See Also

[`outDegree`](../m-o/outDegree.md), [`vertexInDegree`](vertexInDegree.md), [`vertexDegree`](vertexDegree.md).
