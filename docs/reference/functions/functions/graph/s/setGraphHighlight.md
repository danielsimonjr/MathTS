# setGraphHighlight

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
setGraphHighlight(input: GraphInput, highlight: GraphHighlightInput): Graph
```

**See Also:** [`edgeLabels`](../e/edgeLabels.md) · [`edgeShapeFunction`](../e/edgeShapeFunction.md) · [`edgeStyle`](../e/edgeStyle.md) · [`graphHighlight`](../g-1/graphHighlight.md) · [`graphHighlightStyle`](../g-1/graphHighlightStyle.md) · [`setEdgeLabels`](setEdgeLabels.md) · [`setEdgeShapeFunction`](setEdgeShapeFunction.md) · [`setEdgeStyle`](setEdgeStyle.md)
<!-- END GENERATED -->

Return a new graph with the given vertices and edges highlighted.

## Details

- Elements that the input does not list lose their highlight.
- The highlight is a property of the element, so it follows the element when an operation renumbers vertices or edges.
- A vertex or edge that does not exist throws `RangeError`, and a highlight that is not an object throws `TypeError`.

## Examples

### Basic Examples

```ts
graphHighlight(setGraphHighlight(cycleGraph(4), { vertices: [0, 1] })); // => {"vertices":[0,1],"edges":[]}
```

## See Also

[`graphHighlight`](../g-1/graphHighlight.md), [`setGraphHighlightStyle`](setGraphHighlightStyle.md), [`setAnnotationValue`](setAnnotationValue.md).
