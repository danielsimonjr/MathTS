# viridis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/render/palette.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/render/palette.ts)

**Surfaces:** package root

**Usage**

```ts
viridis(t: number): string
```

<!-- END GENERATED -->

Color of the viridis colormap at a position, as `#rrggbb`.

## Details

- `viridis(t)` interpolates the 9 anchor stops of the perceptually uniform viridis colormap in sRGB. `t` is clamped to `[0, 1]`: values outside the range take the end colors.
- The result of the two end positions is `viridis(0) = "#440154"` (dark purple) and `viridis(1) = "#fde725"` (yellow). The function takes no option and returns a CSS-ready hex string in both the SVG and the TikZ backends.

## Examples

### Basic Examples

```ts
viridis(0); // => "#440154"
viridis(0.5); // => "#26828e"
viridis(1); // => "#fde725"
```

### Scope

Values outside the unit interval use the nearest endpoint color.

```ts
viridis(2); // => "#fde725"
viridis(-1); // => "#440154"
```

### Applications

Map temperatures to a common color scale spanning 10 to 30 degrees. The last reading exceeds the range and receives the warmest color.

```ts
const readings = [10, 20, 30, 35];
readings.map((value) => viridis((value - 10) / 20)); // => ["#440154", "#26828e", "#fde725", "#fde725"]
```

## See Also

[`heatmap`](../../charts/b-u/heatmap.md) and [`surface`](../../three/c-s/surface.md) use this colormap for the cell, color bar and surface shading; `palette` in [`PlotOptions`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/render/types.ts) overrides the series colors with any hex list.
