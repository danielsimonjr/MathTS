# scatter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/marks2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/marks2d.ts)

**Surfaces:** package root

**Usage**

```ts
scatter(x: Layer2D['x'], y: Layer2D['y'], opts?: PlotOptions): string
```

**See Also:** [`bar`](bar.md) · [`errorbar`](errorbar.md) · [`line`](line.md) · [`quiver`](quiver.md)
<!-- END GENERATED -->

Scatter plot of one or many series.

## Details

- `scatter(x, y, opts?)` draws one point of radius 3 pixels per `(x, y)` pair, without connecting lines.
- Pairs with a non-finite coordinate are omitted. The function warns when it drops a pair this way.
- The series data accepts number arrays, `Float64Array`, `Matrix` inputs and `Unit` value arrays. Pass `undefined` for `x` to use the zero-based sample indices.
- The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
const svg = scatter([0, 1, 2], [1, 4, 9]);
(svg.match(/<circle/g) || []).length; // => 3
```

### Options

```ts
const svg = scatter(undefined, [1, 4, 9], { title: 'Squared values' });
svg.includes('Squared values'); // => true
(svg.match(/<circle/g) || []).length; // => 3
```

## See Also

[`line`](line.md) connects the same kind of series with a polyline, [`overlay`](overlay.md) mixes scatter layers with other marks, and [`scatter3d`](../../three/c-s/scatter3d.md) plots point triples in three dimensions.
