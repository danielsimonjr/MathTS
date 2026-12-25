# setEdgeLabels

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
setEdgeLabels(input: GraphInput, rule: EdgeLabelRule): Graph
setEdgeLabels(input: GraphInput, edges: GraphEdgeRef | readonly GraphEdgeRef[], label: string): Graph
setEdgeLabels(input: GraphInput, rule: EdgeLabelRule | GraphEdgeRef | readonly GraphEdgeRef[], label?: string): Graph
```

**See Also:** [`edgeLabels`](../e/edgeLabels.md) · [`edgeShapeFunction`](../e/edgeShapeFunction.md) · [`edgeStyle`](../e/edgeStyle.md) · [`graphHighlight`](../g-1/graphHighlight.md) · [`graphHighlightStyle`](../g-1/graphHighlightStyle.md) · [`setEdgeShapeFunction`](setEdgeShapeFunction.md) · [`setEdgeStyle`](setEdgeStyle.md) · [`setGraphHighlight`](setGraphHighlight.md)
<!-- END GENERATED -->

Return a new graph with edge labels.

## Details

- `setEdgeLabels(g, rule)` labels every edge without a label of its own, where the rule is `'weight'`, `'index'`, `'tag'` or a function.
- `setEdgeLabels(g, edges, text)` labels the given edges with that text.
- The input graph is not modified; [`edgeLabels`](../e/edgeLabels.md) reads the result.

## Examples

### Basic Examples

```ts
edgeLabels(setEdgeLabels(pathGraph(2), 'weight')); // => ["1"]
```

## See Also

[`edgeLabels`](../e/edgeLabels.md), [`setVertexLabels`](setVertexLabels.md), [`setEdgeStyle`](setEdgeStyle.md).
