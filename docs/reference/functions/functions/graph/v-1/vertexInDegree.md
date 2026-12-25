# vertexInDegree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexInDegree(input: GraphInput): number[]
vertexInDegree(input: GraphInput, node: GraphNodeRef): number
```

**See Also:** [`hasVertex`](../h/hasVertex.md) · [`isVertexCover`](../i-2/isVertexCover.md) · [`isVertexWeightedGraph`](../i-2/isVertexWeightedGraph.md) · [`isWeightedGraph`](../i-2/isWeightedGraph.md) · [`setVertexCapacity`](../s/setVertexCapacity.md) · [`setVertexWeight`](../s/setVertexWeight.md) · [`vertexAdd`](vertexAdd.md) · [`vertexCapacity`](vertexCapacity.md)
<!-- END GENERATED -->

Number of edges that enter each vertex (the Mathematica name of [`inDegree`](../i-1/inDegree.md)).

## Details

- Counts the edges that end at the vertex; an undirected graph reports its degree.
- `vertexInDegree(g, v)` returns one number, and `vertexInDegree(g)` an array in vertex order.
- The function is the same object as `inDegree`.

## Examples

### Basic Examples

```ts
const d = digraph([0, 1, 2], [1, 2, 3]);
vertexInDegree(d); // => [0,1,1,1]
```

## See Also

[`inDegree`](../i-1/inDegree.md), [`vertexOutDegree`](vertexOutDegree.md), [`vertexDegree`](vertexDegree.md).
