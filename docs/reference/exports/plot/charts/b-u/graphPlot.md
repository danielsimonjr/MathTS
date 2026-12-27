# graphPlot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/graph-plot.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/graph-plot.ts)

**Surfaces:** package root

**Usage**

```ts
graphPlot(input: GraphInput, options?: GraphPlotOptions): string
```

<!-- END GENERATED -->

Drawing of a graph as SVG (default) or TikZ.

## Details

- `graphPlot(input, options?)` accepts a graph object or a square adjacency matrix. The drawing uses the presentation properties of the graph: `vertexCoordinates`, `vertexLabels`, `vertexShape`, `vertexShapeFunction`, `vertexSize`, `vertexStyle`, `edgeLabels`, `edgeStyle`, `edgeShapeFunction`, `graphHighlight` and `graphHighlightStyle`.
- Edges of a directed graph end in an arrowhead, parallel edges are drawn bent, and an edge from a vertex to itself is a circle at its vertex. A `layout` option replaces coordinates that the graph carries; `width` and `height` default to 420 × 420 pixels, and `theme`, `palette`, `format` and `tikz` behave as on every other plot function.
- The shapes `square`, `diamond`, `triangle`, `hexagon` and `star` are drawn as polygons; other shapes are ellipses fitted to the vertex size.
- The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
graphPlot([
  [0, 1],
  [1, 0],
]).startsWith('<svg'); // => true
```

### Size

```ts
graphPlot([
  [0, 1],
  [1, 0],
]).includes('viewBox="0 0 420 420"'); // => true
```

## See Also

Graph construction, layout and presentation live in `@danielsimonjr/mathts-functions`: [`vertexAdd`](../../../functions/graph/v-1/vertexAdd.md) builds a graph object from an adjacency matrix, and [`graphLayout`](../../../functions/graph/g-1/graphLayout.md) places the vertices the `layout` option uses.
