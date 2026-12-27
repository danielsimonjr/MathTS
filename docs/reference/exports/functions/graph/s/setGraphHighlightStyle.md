# setGraphHighlightStyle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
setGraphHighlightStyle(input: GraphInput, style: GraphHighlightStyleSpec): Graph
```

**See Also:** [`edgeLabels`](../e/edgeLabels.md) · [`edgeShapeFunction`](../e/edgeShapeFunction.md) · [`edgeStyle`](../e/edgeStyle.md) · [`graphHighlight`](../g-1/graphHighlight.md) · [`graphHighlightStyle`](../g-1/graphHighlightStyle.md) · [`setEdgeLabels`](setEdgeLabels.md) · [`setEdgeShapeFunction`](setEdgeShapeFunction.md) · [`setEdgeStyle`](setEdgeStyle.md)
<!-- END GENERATED -->

Return a new graph with a style for the highlighted elements.

## Details

- The style holds only the properties that differ from the default red fill and the three-pixel red stroke.
- The accepted keys are `fill`, `stroke`, `strokeWidth` and `opacity`; any other key fails the style check.
- [`graphHighlightStyle`](../g-1/graphHighlightStyle.md) reads the merged result.

## Examples

### Basic Examples

```ts
graphHighlightStyle(setGraphHighlightStyle(cycleGraph(4), { fill: 'blue' })).fill; // => "blue"
```

## See Also

[`graphHighlightStyle`](../g-1/graphHighlightStyle.md), [`setGraphHighlight`](setGraphHighlight.md), [`setVertexStyle`](setVertexStyle.md).
