# line

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/marks2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/marks2d.ts)

**Surfaces:** package root

**Usage**

```ts
line(x: Layer2D['x'], y: Layer2D['y'], opts?: PlotOptions): string
```

**See Also:** [`bar`](bar.md) · [`errorbar`](errorbar.md) · [`quiver`](quiver.md) · [`scatter`](scatter.md)
<!-- END GENERATED -->

Line chart of one or many series.

## Details

- `line(x, y, opts?)` draws one polyline per series on shared axes. When `x` is omitted, the series index `0, 1, …` supplies the x-coordinates.
- The series data accepts plain number arrays, `Float64Array` and `Matrix` inputs, and `Unit` value arrays (the y-axis then carries the series unit). Non-finite coordinates break the polyline instead of plotting a point.
- The mark draws one point marker per vertex, so the polyline is always visible.
- Supported options include `title`, `xLabel`, `yLabel`, `width`, `height`, `theme`, `legend` and logarithmic axes through `x.scale: 'log'` and `y.scale: 'log'`. All of them belong to [`PlotOptions`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/render/types.ts).
- Each 2-D mark function (`line`, [`area`](../../../geometry/shapes/a-n/area.md), [`bar`](bar.md), [`scatter`](scatter.md), [`step`](../../../functions/control/s-1/step.md), [`errorbar`](errorbar.md) and [`quiver`](quiver.md)) builds its layer list and renders through the same core, so every mark shares the axes, options and output formats.
- The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
line([0, 1, 2], [1, 4, 9]).startsWith('<svg'); // => true
```

### Options

```ts
line([0, 1, 2], [1, 4, 9], { title: 'squares', xLabel: 'n' }).includes('squares'); // => true
```

## See Also

[`plot`](plot.md) is the generic entry point that auto-selects a line mark, [`overlay`](overlay.md) draws several mark types on shared axes, and [`update`](update.md) patches the mounted polyline of a line chart in place.
