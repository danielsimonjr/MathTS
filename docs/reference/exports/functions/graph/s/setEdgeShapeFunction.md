# setEdgeShapeFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
setEdgeShapeFunction(input: GraphInput, shape: EdgeShapeFunction): Graph
setEdgeShapeFunction(input: GraphInput, edges: GraphEdgeRef | readonly GraphEdgeRef[], shape: EdgeShapeFunction): Graph
setEdgeShapeFunction(input: GraphInput, first: EdgeShapeFunction | GraphEdgeRef | readonly GraphEdgeRef[], shape?: EdgeShapeFunction): Graph
```

**See Also:** [`edgeLabels`](../e/edgeLabels.md) · [`edgeShapeFunction`](../e/edgeShapeFunction.md) · [`edgeStyle`](../e/edgeStyle.md) · [`graphHighlight`](../g-1/graphHighlight.md) · [`graphHighlightStyle`](../g-1/graphHighlightStyle.md) · [`setEdgeLabels`](setEdgeLabels.md) · [`setEdgeStyle`](setEdgeStyle.md) · [`setGraphHighlight`](setGraphHighlight.md)
<!-- END GENERATED -->

Return a new graph with an edge shape function.

## Details

- `setEdgeShapeFunction(g, shape)` sets the function for every edge that has none of its own.
- `setEdgeShapeFunction(g, edges, shape)` sets it for the given edges.
- A shape function maps the points of an edge to drawing elements, and an edge function wins over a graph-wide one.

## Examples

### Basic Examples

```ts
numNodes(setEdgeShapeFunction(cycleGraph(4), (pts) => pts)); // => 4
```

## See Also

[`edgeShapeFunction`](../e/edgeShapeFunction.md), [`setVertexShapeFunction`](setVertexShapeFunction.md), [`setEdgeStyle`](setEdgeStyle.md).
