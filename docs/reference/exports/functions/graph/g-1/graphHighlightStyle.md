# graphHighlightStyle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
graphHighlightStyle(input: GraphInput): GraphHighlightStyleSpec
```

**See Also:** [`edgeLabels`](../e/edgeLabels.md) · [`edgeShapeFunction`](../e/edgeShapeFunction.md) · [`edgeStyle`](../e/edgeStyle.md) · [`graphHighlight`](graphHighlight.md) · [`setEdgeLabels`](../s/setEdgeLabels.md) · [`setEdgeShapeFunction`](../s/setEdgeShapeFunction.md) · [`setEdgeStyle`](../s/setEdgeStyle.md) · [`setGraphHighlight`](../s/setGraphHighlight.md)
<!-- END GENERATED -->

The style of the highlighted elements.

## Details

- Returns the stored style merged over the default, which is a red fill `#d62728` and a red stroke three pixels wide.
- A graph without a stored style reports the default.
- [`setGraphHighlightStyle`](../s/setGraphHighlightStyle.md) writes the style.

## Examples

### Basic Examples

```ts
graphHighlightStyle(cycleGraph(4)).fill; // => "#d62728"
graphHighlightStyle(cycleGraph(4)).strokeWidth; // => 3
```

## See Also

[`setGraphHighlightStyle`](../s/setGraphHighlightStyle.md), [`graphHighlight`](graphHighlight.md), [`vertexStyle`](../v-2/vertexStyle.md).
