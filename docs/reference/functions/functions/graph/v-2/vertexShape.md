# vertexShape

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexShape(input: GraphInput): VertexShapeSpec[]
```

**See Also:** [`setVertexCoordinates`](../s/setVertexCoordinates.md) · [`setVertexLabels`](../s/setVertexLabels.md) · [`setVertexShape`](../s/setVertexShape.md) · [`setVertexShapeFunction`](../s/setVertexShapeFunction.md) · [`setVertexSize`](../s/setVertexSize.md) · [`setVertexStyle`](../s/setVertexStyle.md) · [`vertexCoordinates`](../v-1/vertexCoordinates.md) · [`vertexLabels`](../v-1/vertexLabels.md)
<!-- END GENERATED -->

Shapes of the vertices.

## Details

- Returns one shape per vertex, and the default shape is `'circle'`.
- A vertex shape function wins over the shape when both are stored.
- [`setVertexShape`](../s/setVertexShape.md) writes the shape.

## Examples

### Basic Examples

```ts
vertexShape(cycleGraph(4)); // => ["circle","circle","circle","circle"]
vertexShape(setVertexShape(cycleGraph(4), 'square')); // => ["square","square","square","square"]
```

## See Also

[`setVertexShape`](../s/setVertexShape.md), [`vertexShapeFunction`](vertexShapeFunction.md), [`vertexSize`](vertexSize.md).
