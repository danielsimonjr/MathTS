# vertexList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexList(input: GraphInput, filter?: (vertex: GraphNodeRef, index: number) => boolean): GraphNodeRef[]
```

**See Also:** [`hasVertex`](../h/hasVertex.md) · [`isVertexCover`](../i-2/isVertexCover.md) · [`isVertexWeightedGraph`](../i-2/isVertexWeightedGraph.md) · [`isWeightedGraph`](../i-2/isWeightedGraph.md) · [`setVertexCapacity`](../s/setVertexCapacity.md) · [`setVertexWeight`](../s/setVertexWeight.md) · [`vertexAdd`](vertexAdd.md) · [`vertexCapacity`](vertexCapacity.md)
<!-- END GENERATED -->

Vertices of a graph, in index order.

## Details

- A named vertex is reported by its name and an unnamed vertex by its index.
- `filter` takes `(vertex, index)` and keeps the vertices it accepts.
- A non-function filter throws `TypeError`.
- [`numNodes`](../m-o/numNodes.md) returns the count instead of the list.

## Examples

### Basic Examples

```ts
vertexList(cycleGraph(4)); // => [0,1,2,3]
vertexList(pathGraph(['a', 'b'])); // => ["a","b"]
```

## See Also

[`numNodes`](../m-o/numNodes.md), [`findNode`](../f-1/findNode.md), [`edgeList`](../e/edgeList.md).
