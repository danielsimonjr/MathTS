# vertexSize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexSize(input: GraphInput): (VertexSizeSpec | undefined)[]
```

**See Also:** [`setVertexCoordinates`](../s/setVertexCoordinates.md) · [`setVertexLabels`](../s/setVertexLabels.md) · [`setVertexShape`](../s/setVertexShape.md) · [`setVertexShapeFunction`](../s/setVertexShapeFunction.md) · [`setVertexSize`](../s/setVertexSize.md) · [`setVertexStyle`](../s/setVertexStyle.md) · [`vertexCoordinates`](../v-1/vertexCoordinates.md) · [`vertexLabels`](../v-1/vertexLabels.md)
<!-- END GENERATED -->

Sizes of the vertices.

## Details

- Returns one size per vertex, and `undefined` where the default size of the drawing applies.
- A size is a fraction of the shortest distance between two vertices.
- [`setVertexSize`](../s/setVertexSize.md) writes the size.

## Examples

### Basic Examples

```ts
vertexSize(cycleGraph(4)).length; // => 4
vertexSize(setVertexSize(cycleGraph(4), 0.2))[0]; // => 0.2
```

## See Also

[`setVertexSize`](../s/setVertexSize.md), [`vertexShape`](vertexShape.md), [`vertexStyle`](vertexStyle.md).
