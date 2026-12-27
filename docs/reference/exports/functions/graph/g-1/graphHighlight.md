# graphHighlight

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
graphHighlight(input: GraphInput): GraphHighlightSpec
```

**See Also:** [`edgeLabels`](../e/edgeLabels.md) · [`edgeShapeFunction`](../e/edgeShapeFunction.md) · [`edgeStyle`](../e/edgeStyle.md) · [`graphHighlightStyle`](graphHighlightStyle.md) · [`setEdgeLabels`](../s/setEdgeLabels.md) · [`setEdgeShapeFunction`](../s/setEdgeShapeFunction.md) · [`setEdgeStyle`](../s/setEdgeStyle.md) · [`setGraphHighlight`](../s/setGraphHighlight.md)
<!-- END GENERATED -->

The highlighted vertices and edges of a graph.

## Details

- Returns `{ vertices, edges }`, each an ascending array of indices of the elements that carry the highlight attribute.
- The highlight is a property of the element, so it moves with the element when an operation renumbers vertices or edges.
- [`setGraphHighlight`](../s/setGraphHighlight.md) writes the highlight.

## Examples

### Basic Examples

```ts
graphHighlight(cycleGraph(4)); // => {"vertices":[],"edges":[]}
```

### Scope

```ts
graphHighlight(setGraphHighlight(cycleGraph(4), { vertices: [0, 1] })); // => {"vertices":[0,1],"edges":[]}
```

## See Also

[`setGraphHighlight`](../s/setGraphHighlight.md), [`graphHighlightStyle`](graphHighlightStyle.md), [`edgeStyle`](../e/edgeStyle.md).
