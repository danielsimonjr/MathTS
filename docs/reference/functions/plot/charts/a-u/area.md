# area

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/marks2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/marks2d.ts)

**Surfaces:** package root

**Usage**

```ts
area(x: Layer2D['x'], y: Layer2D['y'], opts?: PlotOptions): string
```

**See Also:** [`bar`](bar.md) · [`errorbar`](errorbar.md) · [`line`](line.md) · [`quiver`](quiver.md) · [`scatter`](scatter.md) · [`step`](step.md)
<!-- END GENERATED -->

Filled area under one or many series.

## Details

- `area(x, y, opts?)` fills the polygon between each series and the y-value 0 (or the lower axis bound when all values are positive) with a semi-transparent fill, and draws the series outline as a polyline.
- The fill color is the series color at 55/255 opacity. The series data accepts number arrays, `Float64Array`, `Matrix` inputs and `Unit` value arrays. When `x` is omitted, the series index supplies the x-coordinates.
- The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
area([0, 1, 2], [1, 4, 9]).includes('<polygon'); // => true
```

### Options

```ts
area([0, 1, 2], [1, 4, 9], { title: 'fill' }).startsWith('<svg'); // => true
```

## See Also

[`line`](line.md) draws the same series without the fill, and [`bar`](bar.md) shows the values as separate rectangles.
