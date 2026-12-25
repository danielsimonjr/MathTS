# vertexCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexCount(input: GraphInput): number
```

**See Also:** [`hasVertex`](../h/hasVertex.md) · [`isVertexCover`](../i-2/isVertexCover.md) · [`isVertexWeightedGraph`](../i-2/isVertexWeightedGraph.md) · [`isWeightedGraph`](../i-2/isWeightedGraph.md) · [`setVertexCapacity`](../s/setVertexCapacity.md) · [`setVertexWeight`](../s/setVertexWeight.md) · [`vertexAdd`](vertexAdd.md) · [`vertexCapacity`](vertexCapacity.md)
<!-- END GENERATED -->

Number of vertices (the Mathematica name of [`numNodes`](../m-o/numNodes.md)).

## Details

- Returns the vertex count of a graph, or the dimension of a square adjacency matrix.
- A non-square matrix throws, because it cannot be an adjacency matrix.
- The function is the same object as `numNodes`, so both names report one value.

## Examples

### Basic Examples

```ts
vertexCount(cycleGraph(4)); // => 4
vertexCount(pathGraph(4)); // => 4
```

## See Also

[`numNodes`](../m-o/numNodes.md), [`vertexList`](vertexList.md), [`numEdges`](../m-o/numEdges.md).
