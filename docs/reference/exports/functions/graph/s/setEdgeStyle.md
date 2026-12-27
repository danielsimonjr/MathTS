# setEdgeStyle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
setEdgeStyle(input: GraphInput, style: EdgeStyleSpec): Graph
setEdgeStyle(input: GraphInput, edges: GraphEdgeRef | readonly GraphEdgeRef[], style: EdgeStyleSpec): Graph
setEdgeStyle(input: GraphInput, first: EdgeStyleSpec | GraphEdgeRef | readonly GraphEdgeRef[], style?: EdgeStyleSpec): Graph
```

**See Also:** [`edgeLabels`](../e/edgeLabels.md) · [`edgeShapeFunction`](../e/edgeShapeFunction.md) · [`edgeStyle`](../e/edgeStyle.md) · [`graphHighlight`](../g-1/graphHighlight.md) · [`graphHighlightStyle`](../g-1/graphHighlightStyle.md) · [`setEdgeLabels`](setEdgeLabels.md) · [`setEdgeShapeFunction`](setEdgeShapeFunction.md) · [`setGraphHighlight`](setGraphHighlight.md)
<!-- END GENERATED -->

Return a new graph with an edge style.

## Details

- `setEdgeStyle(g, style)` sets the graph-wide style, and `setEdgeStyle(g, edges, style)` styles the given edges.
- A style record holds drawing properties such as `stroke` and `strokeWidth`.
- The input graph is not modified; [`edgeStyle`](../e/edgeStyle.md) reads the merged result.

## Examples

### Basic Examples

```ts
numNodes(setEdgeStyle(cycleGraph(4), { stroke: 'red' })); // => 4
```

## See Also

[`edgeStyle`](../e/edgeStyle.md), [`setVertexStyle`](setVertexStyle.md), [`setEdgeLabels`](setEdgeLabels.md).
