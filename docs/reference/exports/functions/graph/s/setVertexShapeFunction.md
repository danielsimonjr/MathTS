# setVertexShapeFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
setVertexShapeFunction(input: GraphInput, shape: VertexShapeFunction): Graph
setVertexShapeFunction(input: GraphInput, vertices: GraphNodeRef | readonly GraphNodeRef[], shape: VertexShapeFunction): Graph
setVertexShapeFunction(input: GraphInput, first: VertexShapeFunction | GraphNodeRef | readonly GraphNodeRef[], shape?: VertexShapeFunction): Graph
```

**See Also:** [`setVertexCoordinates`](setVertexCoordinates.md) · [`setVertexLabels`](setVertexLabels.md) · [`setVertexShape`](setVertexShape.md) · [`setVertexSize`](setVertexSize.md) · [`setVertexStyle`](setVertexStyle.md) · [`vertexCoordinates`](../v-1/vertexCoordinates.md) · [`vertexLabels`](../v-1/vertexLabels.md) · [`vertexShape`](../v-2/vertexShape.md)
<!-- END GENERATED -->

Return a new graph with a vertex shape function.

## Details

- `setVertexShapeFunction(g, shape)` sets the function for every vertex that has none of its own, and the three-argument form sets it for some vertices.
- A shape function takes the center, the vertex and the size, and returns drawing elements.
- The function takes precedence over [`vertexShape`](../v-2/vertexShape.md).

## Examples

### Basic Examples

```ts
typeof vertexShapeFunction(setVertexShapeFunction(cycleGraph(4), (center) => center))[0]; // => "function"
```

## See Also

[`vertexShapeFunction`](../v-2/vertexShapeFunction.md), [`setVertexShape`](setVertexShape.md), [`setEdgeShapeFunction`](setEdgeShapeFunction.md).
