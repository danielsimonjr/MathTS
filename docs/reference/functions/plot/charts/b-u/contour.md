# contour

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/contour.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/contour.ts)

**Surfaces:** package root

**Usage**

```ts
contour(z: unknown, opts?: PlotOptions & { levels?: number; }): string
```

<!-- END GENERATED -->

Contour plot of a 2-D grid through marching squares.

## Details

- `contour(z, opts?)` renders a grid `z[row][col]` (default 520 × 320 pixels): every finite cell corner pair across a level line yields one interpolated line segment. The option `levels` sets the level count (default 10).
- The 11 level values (the count of `levels` plus 1) divide the finite data range, and each level keeps the viridis color of its fraction. The rendering walks the four cell corners of the grid and linearly interpolates the crossing points on the cell edges.
- A cell with a non-finite corner is skipped. A grid with fewer than 2 rows or 2 columns renders the shared empty-data chart, which prints `no data`.
- The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
const svg = contour([
  [0, 1, 2],
  [1, 2, 3],
  [2, 3, 4],
]);
(svg.match(/<line /g) || []).length; // => 22
```

### Options

```ts
contour(
  [
    [0, 1, 2],
    [1, 2, 3],
    [2, 3, 4],
  ],
  { title: 'plane', levels: 4 }
).includes('plane'); // => true
```

## See Also

[`heatmap`](heatmap.md) colors every grid cell instead of drawing level lines, and [`surface`](../../three/c-s/surface.md) renders the same grid in three dimensions.
