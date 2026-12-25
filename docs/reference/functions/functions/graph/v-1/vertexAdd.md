# vertexAdd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexAdd(input: GraphInput, vertices: number | string | readonly string[]): Graph
```

**See Also:** [`hasVertex`](../h/hasVertex.md) · [`isVertexCover`](../i-2/isVertexCover.md) · [`isVertexWeightedGraph`](../i-2/isVertexWeightedGraph.md) · [`isWeightedGraph`](../i-2/isWeightedGraph.md) · [`setVertexCapacity`](../s/setVertexCapacity.md) · [`setVertexWeight`](../s/setVertexWeight.md) · [`vertexCapacity`](vertexCapacity.md) · [`vertexContract`](vertexContract.md)
<!-- END GENERATED -->

Return a new graph with vertices added.

## Details

- A number adds that many unnamed vertices after the existing ones.
- A name, or a list of names, adds named vertices; a name the graph already has adds nothing.
- The count must be a non-negative integer.

## Examples

### Basic Examples

```ts
numNodes(vertexAdd(cycleGraph(4), 2)); // => 6
numNodes(vertexAdd(cycleGraph(4), 'x')); // => 5
```

## See Also

[`addGraphNode`](../a-b/addGraphNode.md), [`vertexDelete`](vertexDelete.md), [`vertexList`](vertexList.md).
