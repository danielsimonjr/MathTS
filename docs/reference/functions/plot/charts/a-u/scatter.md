# scatter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/marks2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/marks2d.ts)

**Surfaces:** package root

**Usage**

```ts
scatter(x: Layer2D['x'], y: Layer2D['y'], opts?: PlotOptions): string
```

**See Also:** [`area`](area.md) · [`bar`](bar.md) · [`errorbar`](errorbar.md) · [`line`](line.md) · [`quiver`](quiver.md) · [`step`](step.md)
<!-- END GENERATED -->

Scatter plot of one or many series.

## Details

- `scatter(x, y, opts?)` draws one 3-pixel point per `(x, y)` pair, without connecting lines.
- Pairs with a non-finite coordinate are omitted. The function warns when it drops a pair this way.
- The series data accepts number arrays, `Float64Array`, `Matrix` inputs and `Unit` value arrays. When `x` is omitted, the series index supplies the x-coordinates.
- The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
const svg = scatter([0, 1, 2], [1, 4, 9]);
(svg.match(/<circle/g) || []).length; // => 3
```

### Options

```ts
scatter([0, 1, 2], [1, 4, 9], { title: 'points' }).startsWith('<svg'); // => true
```

## See Also

[`line`](line.md) connects the same kind of series with a polyline, [`overlay`](overlay.md) mixes scatter layers with other marks, and [`scatter3d`](../../three/c-s/scatter3d.md) plots point triples in three dimensions.
