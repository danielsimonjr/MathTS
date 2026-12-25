# vertexDelete

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexDelete(input: GraphInput, nodes: GraphNodeRef | readonly GraphNodeRef[]): Graph
```

**See Also:** [`hasVertex`](../h/hasVertex.md) · [`isVertexCover`](../i-2/isVertexCover.md) · [`isVertexWeightedGraph`](../i-2/isVertexWeightedGraph.md) · [`isWeightedGraph`](../i-2/isWeightedGraph.md) · [`setVertexCapacity`](../s/setVertexCapacity.md) · [`setVertexWeight`](../s/setVertexWeight.md) · [`vertexAdd`](vertexAdd.md) · [`vertexCapacity`](vertexCapacity.md)
<!-- END GENERATED -->

Delete vertices and their edges (the Mathematica name of [`rmNode`](../p-r/rmNode.md)).

## Details

- Every edge at a deleted vertex is deleted with it, and the remaining vertices move down.
- `vertices` is one reference or a list of references.
- The vertex count drops by the number of distinct vertices removed.
- The function is the same object as `rmNode`.

## Examples

### Basic Examples

```ts
vertexCount(vertexDelete(cycleGraph(4), 1)); // => 3
```

## See Also

[`rmNode`](../p-r/rmNode.md), [`vertexAdd`](vertexAdd.md), [`subgraph`](../s/subgraph.md).
