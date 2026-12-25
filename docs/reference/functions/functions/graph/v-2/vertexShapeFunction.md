# vertexShapeFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexShapeFunction(input: GraphInput): (VertexShapeFunction | undefined)[]
```

**See Also:** [`setVertexCoordinates`](../s/setVertexCoordinates.md) · [`setVertexLabels`](../s/setVertexLabels.md) · [`setVertexShape`](../s/setVertexShape.md) · [`setVertexShapeFunction`](../s/setVertexShapeFunction.md) · [`setVertexSize`](../s/setVertexSize.md) · [`setVertexStyle`](../s/setVertexStyle.md) · [`vertexCoordinates`](../v-1/vertexCoordinates.md) · [`vertexLabels`](../v-1/vertexLabels.md)
<!-- END GENERATED -->

Shape functions of the vertices.

## Details

- Returns one function per vertex, and `undefined` where [`vertexShape`](vertexShape.md) applies.
- The function takes the center, the vertex and the size, and returns drawing elements.
- [`setVertexShapeFunction`](../s/setVertexShapeFunction.md) stores the function.

## Examples

### Basic Examples

```ts
typeof vertexShapeFunction(cycleGraph(4))[0]; // => "undefined"
```

## See Also

[`setVertexShapeFunction`](../s/setVertexShapeFunction.md), [`vertexShape`](vertexShape.md), [`edgeShapeFunction`](../e/edgeShapeFunction.md).
