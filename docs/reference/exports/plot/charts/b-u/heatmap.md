# heatmap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/heatmap.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/heatmap.ts)

**Surfaces:** package root

**Usage**

```ts
heatmap(z: unknown, opts?: PlotOptions): string
```

<!-- END GENERATED -->

Heatmap of a 2-D grid, colored by viridis over the data range.

## Details

- `heatmap(z, opts?)` renders a grid `z[row][col]` (default 520 × 320 pixels): every cell becomes one rectangle filled with the viridis color of `(v - lo) / span`. The option `colorbar` draws the vertical color bar, on by default when data is present.
- Cells with a non-finite value take the theme grid color instead of a viridis color. The default tick labels count columns and rows (1, 2, …); `xTickLabels` and `yTickLabels` write other ones.
- A grid with no rows or no columns renders the shared empty-data chart, which prints `no data`.
- The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
const svg = heatmap(
  [
    [1, 2],
    [3, 4],
  ],
  { colorbar: false }
);
(svg.match(/<rect /g) || []).length; // => 5
```

The count of 5 rectangles holds the four cells and the chart background frame.

### Options

```ts
heatmap(
  [
    [1, 2],
    [3, 4],
  ],
  { title: 'grid', colorbar: false }
).includes('grid'); // => true
```

## See Also

[`contour`](contour.md) draws level lines over the same grid form, and [`viridis`](../../render/v/viridis.md) is the colormap of the cells and the color bar.
