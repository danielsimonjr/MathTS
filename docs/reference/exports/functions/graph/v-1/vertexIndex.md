# vertexIndex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexIndex(input: GraphInput, ref: GraphNodeRef): number
vertexIndex(input: GraphInput, refs: readonly GraphNodeRef[]): number[]
```

**See Also:** [`hasVertex`](../h/hasVertex.md) · [`isVertexCover`](../i-2/isVertexCover.md) · [`isVertexWeightedGraph`](../i-2/isVertexWeightedGraph.md) · [`isWeightedGraph`](../i-2/isWeightedGraph.md) · [`setVertexCapacity`](../s/setVertexCapacity.md) · [`setVertexWeight`](../s/setVertexWeight.md) · [`vertexAdd`](vertexAdd.md) · [`vertexCapacity`](vertexCapacity.md)
<!-- END GENERATED -->

Index of a vertex (the Mathematica name of [`findNode`](../f-1/findNode.md)).

## Details

- Returns the 0-based index, and `-1` for a vertex the graph does not hold.
- An array of references returns an array of indices.
- The function is the same object as `findNode`.

## Examples

### Basic Examples

```ts
vertexIndex(cycleGraph(4), 2); // => 2
vertexIndex(cycleGraph(4), 'nope'); // => -1
```

## See Also

[`findNode`](../f-1/findNode.md), [`vertexList`](vertexList.md), [`hasVertex`](../h/hasVertex.md).
