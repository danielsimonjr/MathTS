# edgeStyle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeStyle(input: GraphInput): EdgeStyleSpec[]
```

**See Also:** [`edgeLabels`](edgeLabels.md) · [`edgeShapeFunction`](edgeShapeFunction.md) · [`graphHighlight`](../g-1/graphHighlight.md) · [`graphHighlightStyle`](../g-1/graphHighlightStyle.md) · [`setEdgeLabels`](../s/setEdgeLabels.md) · [`setEdgeShapeFunction`](../s/setEdgeShapeFunction.md) · [`setEdgeStyle`](../s/setEdgeStyle.md) · [`setGraphHighlight`](../s/setGraphHighlight.md)
<!-- END GENERATED -->

Styles of the edges.

## Details

- Returns one style per edge: the graph-wide style with the properties of the edge on top.
- An edge without a stored style and without a graph-wide style reports an empty record.
- [`setEdgeStyle`](../s/setEdgeStyle.md) writes a style for all edges or for some of them.

## Examples

### Basic Examples

```ts
edgeStyle(cycleGraph(4)).length; // => 4
edgeStyle(cycleGraph(4))[0]; // => {}
```

## See Also

[`setEdgeStyle`](../s/setEdgeStyle.md), [`vertexStyle`](../v-2/vertexStyle.md), [`graphHighlightStyle`](../g-1/graphHighlightStyle.md).
