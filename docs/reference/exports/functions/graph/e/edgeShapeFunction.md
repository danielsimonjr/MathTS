# edgeShapeFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeShapeFunction(input: GraphInput): (EdgeShapeFunction | undefined)[]
```

**See Also:** [`edgeLabels`](edgeLabels.md) · [`edgeStyle`](edgeStyle.md) · [`graphHighlight`](../g-1/graphHighlight.md) · [`graphHighlightStyle`](../g-1/graphHighlightStyle.md) · [`setEdgeLabels`](../s/setEdgeLabels.md) · [`setEdgeShapeFunction`](../s/setEdgeShapeFunction.md) · [`setEdgeStyle`](../s/setEdgeStyle.md) · [`setGraphHighlight`](../s/setGraphHighlight.md)
<!-- END GENERATED -->

Shape functions of the edges.

## Details

- Returns one function per edge, and `undefined` where the default line is drawn.
- A shape function maps the points of an edge to drawing elements.
- [`setEdgeShapeFunction`](../s/setEdgeShapeFunction.md) stores the function, and an edge function wins over a graph-wide one.

## Examples

### Basic Examples

```ts
typeof edgeShapeFunction(cycleGraph(4))[0]; // => "undefined"
```

## See Also

[`setEdgeShapeFunction`](../s/setEdgeShapeFunction.md), [`edgeStyle`](edgeStyle.md), [`vertexShapeFunction`](../v-2/vertexShapeFunction.md).
