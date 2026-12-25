# nicholsPlot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/control-plots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/control-plots.ts)

**Surfaces:** package root

**Usage**

```ts
nicholsPlot(sys: FrequencyCurveInput, options?: NicholsPlotOptions): string
```

**See Also:** [`bodePlot`](bodePlot.md) · [`nyquistPlot`](nyquistPlot.md) · [`poleZeroPlot`](poleZeroPlot.md)
<!-- END GENERATED -->

Nichols plot of a system as SVG (default) or TikZ.

## Details

- `nicholsPlot(sys, options?)` draws the log-magnitude `db` against the phase in degrees (`nichols(sys, w)`); magnitude and phase break together where the phase wraps. The option `phaseRange` (an interval `[lo, hi)` of 360 degrees) pins the wrapping to a fixed interval.
- The options `nicholsGridLines` (closed-loop magnitude and phase contours, an object with `magnitudes` and `phases` lists or `true` for the defaults), `feedbackType`, `stabilityMargins` with `stabilityMarginsStyle`, `w` and `output` / `input` come from `FrequencyPlotOptions`; the other options belong to [`PlotOptions`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/render/types.ts).
- The critical point is 180 degrees for a negative-feedback loop and 0 degrees for a positive one; `feedbackType: 'none'` draws the response alone.

## Examples

### Basic Examples

```ts
nicholsPlot(tf([4], [1, 3, 3, 1])).includes('viewBox="0 0 520 400"'); // => true
```

### Grid Lines

```ts
nicholsPlot(tf([4], [1, 3, 3, 1]), { nicholsGridLines: true }).startsWith('<svg'); // => true
```

## See Also

[`bodePlot`](bodePlot.md) plots magnitude and phase against frequency, and [`nyquistPlot`](nyquistPlot.md) plots the same response in the complex plane.
