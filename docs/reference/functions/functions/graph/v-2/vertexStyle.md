# vertexStyle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexStyle(input: GraphInput): VertexStyleSpec[]
```

**See Also:** [`setVertexCoordinates`](../s/setVertexCoordinates.md) · [`setVertexLabels`](../s/setVertexLabels.md) · [`setVertexShape`](../s/setVertexShape.md) · [`setVertexShapeFunction`](../s/setVertexShapeFunction.md) · [`setVertexSize`](../s/setVertexSize.md) · [`setVertexStyle`](../s/setVertexStyle.md) · [`vertexCoordinates`](../v-1/vertexCoordinates.md) · [`vertexLabels`](../v-1/vertexLabels.md)
<!-- END GENERATED -->

Styles of the vertices.

## Details

- Returns one style per vertex: the graph-wide style with the properties of the vertex on top.
- A vertex without a stored style and without a graph-wide style reports an empty record.
- [`setVertexStyle`](../s/setVertexStyle.md) writes a style for all vertices or for some of them.

## Examples

### Basic Examples

```ts
vertexStyle(cycleGraph(4))[0]; // => {}
```

### Scope

```ts
vertexStyle(setVertexStyle(cycleGraph(4), { fill: 'red' }))[0].fill; // => "red"
```

## See Also

[`setVertexStyle`](../s/setVertexStyle.md), [`edgeStyle`](../e/edgeStyle.md), [`graphHighlightStyle`](../g-1/graphHighlightStyle.md).
