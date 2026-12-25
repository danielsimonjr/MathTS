# bar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/marks2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/marks2d.ts)

**Surfaces:** package root

**Usage**

```ts
bar(x: Layer2D['x'], y: Layer2D['y'], opts?: PlotOptions): string
```

**See Also:** [`errorbar`](errorbar.md) · [`line`](line.md) · [`quiver`](quiver.md) · [`scatter`](scatter.md)
<!-- END GENERATED -->

Bar chart of one or many series.

## Details

- `bar(x, y, opts?)` draws one rectangle per `(x, y)` pair. The bar is centred on `x` and grows from the y-value 0 (or the lower axis bound when all values are positive).
- The bar width is 70 percent of the spacing between neighbouring bar centres, and 20 pixels for a single-point series.
- The series data accepts number arrays, `Float64Array`, `Matrix` inputs and `Unit` value arrays. When `x` is omitted, the series index supplies the x-coordinates.
- The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
const svg = bar([1, 2, 3], [4, 5, 6]);
(svg.match(/<rect /g) || []).length; // => 4
```

The count of 4 rectangles holds the three bars and the chart background frame.

### Options

```ts
bar([1, 2, 3], [4, 5, 6], { title: 'scores' }).startsWith('<svg'); // => true
```

## See Also

[`histogram`](../../../statistics/descriptive-measures/d-h/histogram.md) bins data first and draws the bin counts as bars, and [`area`](../../../geometry/shapes/a-n/area.md) fills the region under a series instead.
