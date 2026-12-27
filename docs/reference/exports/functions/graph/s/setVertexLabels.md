# setVertexLabels

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-presentation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-presentation.ts)

**Surfaces:** functions export

**Usage**

```ts
setVertexLabels(input: GraphInput, rule: VertexLabelRule): Graph
setVertexLabels(input: GraphInput, vertices: GraphNodeRef | readonly GraphNodeRef[], label: string): Graph
setVertexLabels(input: GraphInput, rule: VertexLabelRule | GraphNodeRef | readonly GraphNodeRef[], label?: string): Graph
```

**See Also:** [`setVertexCoordinates`](setVertexCoordinates.md) · [`setVertexShape`](setVertexShape.md) · [`setVertexShapeFunction`](setVertexShapeFunction.md) · [`setVertexSize`](setVertexSize.md) · [`setVertexStyle`](setVertexStyle.md) · [`vertexCoordinates`](../v-1/vertexCoordinates.md) · [`vertexLabels`](../v-1/vertexLabels.md) · [`vertexShape`](../v-2/vertexShape.md)
<!-- END GENERATED -->

Return a new graph with vertex labels.

## Details

- `setVertexLabels(g, rule)` labels every vertex without a label of its own, where the rule is `'name'`, `'index'`, `'weight'` or a function.
- `setVertexLabels(g, vertices, text)` labels the given vertices with that text.
- `'name'` on an unnamed vertex gives its index as text.

## Examples

### Basic Examples

```ts
vertexLabels(setVertexLabels(pathGraph(2), 'name')); // => ["0","1"]
```

## See Also

[`vertexLabels`](../v-1/vertexLabels.md), [`setEdgeLabels`](setEdgeLabels.md), [`indexGraph`](../i-1/indexGraph.md).
