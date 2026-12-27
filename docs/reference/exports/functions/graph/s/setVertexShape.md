# setVertexShape

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
setVertexShape(input: GraphInput, shape: VertexShapeSpec): Graph
setVertexShape(input: GraphInput, vertices: GraphNodeRef | readonly GraphNodeRef[], shape: VertexShapeSpec): Graph
setVertexShape(input: GraphInput, first: VertexShapeSpec | GraphNodeRef | readonly GraphNodeRef[], shape?: VertexShapeSpec): Graph
```

**See Also:** [`setVertexCoordinates`](setVertexCoordinates.md) · [`setVertexLabels`](setVertexLabels.md) · [`setVertexShapeFunction`](setVertexShapeFunction.md) · [`setVertexSize`](setVertexSize.md) · [`setVertexStyle`](setVertexStyle.md) · [`vertexCoordinates`](../v-1/vertexCoordinates.md) · [`vertexLabels`](../v-1/vertexLabels.md) · [`vertexShape`](../v-2/vertexShape.md)
<!-- END GENERATED -->

Return a new graph with a vertex shape.

## Details

- `setVertexShape(g, shape)` sets the shape of every vertex, and `setVertexShape(g, vertices, shape)` sets it for some of them.
- The default shape is `'circle'`.
- A vertex shape function wins over the shape when both are stored.

## Examples

### Basic Examples

```ts
vertexShape(setVertexShape(cycleGraph(4), 'square')); // => ["square","square","square","square"]
```

## See Also

[`vertexShape`](../v-2/vertexShape.md), [`setVertexShapeFunction`](setVertexShapeFunction.md), [`setVertexSize`](setVertexSize.md).
