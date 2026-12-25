# step

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/marks2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/marks2d.ts)

**Surfaces:** package root

**Usage**

```ts
step(x: Layer2D['x'], y: Layer2D['y'], opts?: PlotOptions): string
```

**See Also:** [`area`](area.md) · [`bar`](bar.md) · [`errorbar`](errorbar.md) · [`line`](line.md) · [`quiver`](quiver.md) · [`scatter`](scatter.md)
<!-- END GENERATED -->

Step chart of one or many series.

## Details

- `step(x, y, opts?)` connects the data points with horizontal-then-vertical segments: the path runs horizontally to the next x-value before it steps vertically.
- The series data accepts number arrays, `Float64Array`, `Matrix` inputs and `Unit` value arrays. When `x` is omitted, the series index supplies the x-coordinates.
- The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
step([0, 1, 2], [1, 4, 9]).includes('<polyline'); // => true
```

### Options

```ts
step([0, 1, 2], [1, 4, 9], { title: 'staircase' }).startsWith('<svg'); // => true
```

## See Also

[`line`](line.md) connects the same data points directly, and [`area`](area.md) fills the region under the series.
