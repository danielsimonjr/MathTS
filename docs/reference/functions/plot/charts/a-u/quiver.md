# quiver

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/marks2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/marks2d.ts)

**Surfaces:** package root

**Usage**

```ts
quiver(x: Layer2D['x'], y: Layer2D['y'], u: Layer2D['u'], v: Layer2D['v'], opts?: PlotOptions): string
```

**See Also:** [`area`](area.md) · [`bar`](bar.md) · [`errorbar`](errorbar.md) · [`line`](line.md) · [`scatter`](scatter.md) · [`step`](step.md)
<!-- END GENERATED -->

2-D vector field of one or many series.

## Details

- `quiver(x, y, u, v, opts?)` draws one arrow per `(x, y, u, v)` entry: a line from `(x, y)` to `(x + u, y + v)` plus a two-line arrowhead at the tip.
- The four coordinate arrays are aligned by original index, and an entry is dropped only when at least one of its four components is non-finite. The remaining entries never shift onto a wrong vector.
- The series data accepts number arrays, `Float64Array` and `Matrix` inputs, and `Unit` value arrays. When `x` is omitted, the arrow positions come from `y` and the default index axis.
- The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
const svg = quiver([0, 1], [0, 0], [1, 1], [0, 1]);
svg.includes('<line'); // => true
```

### Options

```ts
quiver([0, 1], [0, 0], [1, 1], [0, 1], { title: 'flow' }).startsWith('<svg'); // => true
```

## See Also

[`scatter`](scatter.md) draws the vector origins as points, and [`contour`](contour.md) renders a scalar field over the same kind of grid.
