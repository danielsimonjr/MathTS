# polar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/polar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/polar.ts)

**Surfaces:** package root

**Usage**

```ts
polar(theta: PolarData, r: PolarData, opts?: PolarOptions): string
polar(fn: PolarFunction, opts?: PolarOptions): string
polar(series: readonly PolarSeries[], opts?: PolarOptions): string
```

<!-- END GENERATED -->

Polar plot of `r(θ)` as SVG (default) or TikZ.

## Details

- `polar(theta, r, opts?)` plots an explicit series; `polar(fn, opts?)` samples `r = fn(θ)` over `[thetaMin, thetaMax]` (default `[0, 2π]`); `polar(series, opts?)` overlays several series with per-series `label`, `color`, `lineWidth` and `markers` overrides. Angles accept radians or angle `Unit` values, and radii accept numbers or `Unit` values of a compatible base.
- The conversion `(x, y) = (r cos θ, r sin θ)` reflects negative radii through the origin: `r < 0` at `θ` plots at `|r|` along `θ + π`.
- The outer radial bound is the largest finite `|r|` across every series unless the option `rMax` sets it. The options `rings` (default 4) and `spokes` (default 8) size the concentric grid, `angleUnits` selects degrees or radians spoke labels, and `markers` draws the vertices.
- Series run over contiguous finite runs: a non-finite value breaks the polyline instead of joining a gap.
- The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
const svg = polar((t) => 1 + 0.5 * Math.cos(t));
(svg.match(/<polyline/g) || []).length; // => 1
```

### Options

```ts
polar([0, Math.PI / 2], [1, 2], { angleUnits: 'degrees' }).startsWith('<svg'); // => true
```

## See Also

[`PlotOptions`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/render/types.ts) lists the shared chart options, and [`surface`](../../three/c-s/surface.md) renders surfaces in three dimensions.
