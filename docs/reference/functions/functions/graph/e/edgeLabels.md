# edgeLabels

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeLabels(input: GraphInput): (string | undefined)[]
```

**See Also:** [`edgeShapeFunction`](edgeShapeFunction.md) · [`edgeStyle`](edgeStyle.md) · [`graphHighlight`](../g-1/graphHighlight.md) · [`graphHighlightStyle`](../g-1/graphHighlightStyle.md) · [`setEdgeLabels`](../s/setEdgeLabels.md) · [`setEdgeShapeFunction`](../s/setEdgeShapeFunction.md) · [`setEdgeStyle`](../s/setEdgeStyle.md) · [`setGraphHighlight`](../s/setGraphHighlight.md)
<!-- END GENERATED -->

Labels of the edges.

## Details

- Returns one label per edge in stored order, and `undefined` for an edge without a label.
- An edge label set on the edge wins over the graph-wide rule that [`setEdgeLabels`](../s/setEdgeLabels.md) stores.
- A label is text, so a drawing shows it next to the edge.

## Examples

### Basic Examples

```ts
edgeLabels(cycleGraph(4)).every((l) => l === undefined); // => true
```

### Scope

```ts
edgeLabels(setEdgeLabels(pathGraph(2), [0, 1], 'road')); // => ["road"]
```

## See Also

[`setEdgeLabels`](../s/setEdgeLabels.md), [`vertexLabels`](../v-1/vertexLabels.md), [`edgeTags`](edgeTags.md).
