# setVertexStyle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
setVertexStyle(input: GraphInput, style: VertexStyleSpec): Graph
setVertexStyle(input: GraphInput, vertices: GraphNodeRef | readonly GraphNodeRef[], style: VertexStyleSpec): Graph
setVertexStyle(input: GraphInput, first: VertexStyleSpec | GraphNodeRef | readonly GraphNodeRef[], style?: VertexStyleSpec): Graph
```

**See Also:** [`setVertexCoordinates`](setVertexCoordinates.md) · [`setVertexLabels`](setVertexLabels.md) · [`setVertexShape`](setVertexShape.md) · [`setVertexShapeFunction`](setVertexShapeFunction.md) · [`setVertexSize`](setVertexSize.md) · [`vertexCoordinates`](../v-1/vertexCoordinates.md) · [`vertexLabels`](../v-1/vertexLabels.md) · [`vertexShape`](../v-2/vertexShape.md)
<!-- END GENERATED -->

Return a new graph with a vertex style.

## Details

- `setVertexStyle(g, style)` sets the graph-wide style, and `setVertexStyle(g, vertices, style)` styles the given vertices.
- A style record holds drawing properties such as `fill` and `stroke`.
- [`vertexStyle`](../v-2/vertexStyle.md) reads the merged result.

## Examples

### Basic Examples

```ts
numNodes(setVertexStyle(cycleGraph(4), { fill: 'red' })); // => 4
```

## See Also

[`vertexStyle`](../v-2/vertexStyle.md), [`setEdgeStyle`](setEdgeStyle.md), [`setVertexSize`](setVertexSize.md).
