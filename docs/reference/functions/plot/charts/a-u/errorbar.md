# errorbar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/marks2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/marks2d.ts)

**Surfaces:** package root

**Usage**

```ts
errorbar(x: Layer2D['x'], y: Layer2D['y'], yerr: Layer2D['yerr'], opts?: PlotOptions): string
```

**See Also:** [`area`](area.md) · [`bar`](bar.md) · [`line`](line.md) · [`quiver`](quiver.md) · [`scatter`](scatter.md) · [`step`](step.md)
<!-- END GENERATED -->

Vertical error bars for one or many series.

## Details

- `errorbar(x, y, yerr, opts?)` draws one whisker and one point marker per `(x, y)` pair: a vertical line from `y - yerr` to `y + yerr`, with end caps 6 pixels wide at both ends.
- `yerr` is a per-point error aligned by original index. A non-finite `yerr` entry falls back to 0 instead of dropping the point, and a point with a non-finite `x` or `y` coordinate is dropped.
- The series data accepts number arrays, `Float64Array`, `Matrix` inputs and `Unit` value arrays. When `x` is omitted, the series index supplies the x-coordinates.
- The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
errorbar([1, 2], [1, 2], [0.1, 0.2]).includes('<circle'); // => true
```

### Options

```ts
errorbar([1, 2], [1, 2], [0.1, 0.2], { title: 'measurements' }).startsWith('<svg'); // => true
```

## See Also

[`scatter`](scatter.md) draws the same points without the whiskers, and [`line`](line.md) connects them.
