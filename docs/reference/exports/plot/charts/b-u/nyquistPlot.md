# nyquistPlot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/control-plots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/control-plots.ts)

**Surfaces:** package root

**Usage**

```ts
nyquistPlot(sys: FrequencyCurveInput, options?: NyquistPlotOptions): string
```

**See Also:** [`bodePlot`](bodePlot.md) · [`nicholsPlot`](nicholsPlot.md) · [`poleZeroPlot`](poleZeroPlot.md)
<!-- END GENERATED -->

Nyquist plot of a system as SVG (default) or TikZ.

## Details

- `nyquistPlot(sys, options?)` draws the response `nyquist(sys, w)` over positive and negative frequencies around the critical point. Large values near a pole on the imaginary axis are cut at the edge of the plot: the default region span is at most 10 times the median curve distance, and `span` sets it explicitly.
- The critical point is `-1` for a negative-feedback loop, `+1` for a positive one, and the options `feedbackType: 'none'` drops it. The axes carry equal scales, so circles of the closed-loop grid stay circles.
- The options `nyquistGridLines` (closed-loop magnitude contours), `feedbackSector` with `feedbackSectorStyle` (the critical region of a sector `[k1, k2]` nonlinearity), `stabilityMargins` with `stabilityMarginsStyle`, `w`, `output` / `input` and `feedbackType` come from `FrequencyPlotOptions`; the other options belong to [`PlotOptions`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/render/types.ts).

## Examples

### Basic Examples

```ts
nyquistPlot(tf([4], [1, 3, 3, 1])).includes('viewBox="0 0 520 460"'); // => true
```

### Grid Lines and Margins

```ts
nyquistPlot(tf([4], [1, 3, 3, 1]), { stabilityMargins: true, nyquistGridLines: true }).startsWith(
  '<svg'
); // => true
```

## See Also

[`bodePlot`](bodePlot.md) and [`nicholsPlot`](nicholsPlot.md) plot the same response over frequency, and [`poleZeroPlot`](poleZeroPlot.md) places the poles whose proximity to the imaginary axis moves the curve outward.
