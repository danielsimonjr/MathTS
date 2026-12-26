# hasVertex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
hasVertex(input: GraphInput, vertex: GraphNodeRef): boolean
```

**See Also:** [`isVertexCover`](../i-2/isVertexCover.md) · [`isVertexWeightedGraph`](../i-2/isVertexWeightedGraph.md) · [`isWeightedGraph`](../i-2/isWeightedGraph.md) · [`setVertexCapacity`](../s/setVertexCapacity.md) · [`setVertexWeight`](../s/setVertexWeight.md) · [`vertexAdd`](../v-1/vertexAdd.md) · [`vertexCapacity`](../v-1/vertexCapacity.md) · [`vertexContract`](../v-1/vertexContract.md)
<!-- END GENERATED -->

Test whether a graph holds a vertex.

## Details

- The reference may be an index or a name.
- A value that is neither a number nor a string reports `false` without touching the graph.
- An index outside the vertex set reports `false` rather than throwing.

## Examples

### Basic Examples

```ts
hasVertex(cycleGraph(4), 2); // => true
hasVertex(cycleGraph(4), 9); // => false
```

### Scope

Look up a vertex by its label or by its zero-based index.

```ts
const g = graph(
  [
    [0, 1],
    [1, 0],
  ],
  ['east', 'west']
);
hasVertex(g, 'west'); // => true
hasVertex(g, 1); // => true
hasVertex(g, 'north'); // => false
```

## See Also

[`findNode`](../f-1/findNode.md), [`vertexList`](../v-1/vertexList.md), [`hasEdge`](hasEdge.md).
