# poleZeroPlot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/control-plots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/control-plots.ts)

**Surfaces:** package root

**Usage**

```ts
poleZeroPlot(sys: LtiModelInput, options?: PoleZeroPlotOptions): string
```

**See Also:** [`bodePlot`](bodePlot.md) · [`nicholsPlot`](nicholsPlot.md) · [`nyquistPlot`](nyquistPlot.md)
<!-- END GENERATED -->

Pole-zero plot of a system as SVG (default) or TikZ.

## Details

- `poleZeroPlot(sys, options?)` places the poles of `pole(sys)` and the zeros of `zero(sys)` as markers on one panel. Poles default to a cross, zeros to a ring; `poleZeroMarkers` is one shape for both (`'cross'`, `'ring'`, `'dot'` or `'none'`) or a `[poles, zeros]` pair. `poleZeroColors` is the `[poles, zeros]` color pair.
- The axes have equal scales. The imaginary axis is the stability boundary of a continuous-time system, and the unit circle is the boundary of a discrete-time system.
- The other options belong to [`PlotOptions`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/render/types.ts).

## Examples

### Basic Examples

```ts
poleZeroPlot(tf([1, 3], [1, 2, 5])).includes('viewBox="0 0 520 400"'); // => true
```

### Markers

```ts
poleZeroPlot(tf([1, 3], [1, 2, 5]), { poleZeroMarkers: ['dot', 'none'] }).startsWith('<svg'); // => true
```

## See Also

[`bodePlot`](bodePlot.md), [`nyquistPlot`](nyquistPlot.md) and [`nicholsPlot`](nicholsPlot.md) plot the response of the same models, and [`pole`](../../../functions/control/p-r/pole.md) and [`zero`](../../../functions/control/t-z/zero.md) compute the placements this plot draws.
