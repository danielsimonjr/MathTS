# bodePlot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/control-plots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/control-plots.ts)

**Surfaces:** package root

**Usage**

```ts
bodePlot(sys: FrequencyCurveInput, options: BodePlotOptions & { plotLayout: 'list'; }): [string, string]
bodePlot(sys: FrequencyCurveInput, options?: BodePlotOptions): string
```

**See Also:** [`nicholsPlot`](nicholsPlot.md) · [`nyquistPlot`](nyquistPlot.md) · [`poleZeroPlot`](poleZeroPlot.md)
<!-- END GENERATED -->

Bode plot of a system as SVG (default) or TikZ.

## Details

- `bodePlot(sys, options?)` draws the magnitude panel over the wrapped phase panel (`plotLayout: 'verticalGrid'`, the default) or side by side (`'horizontalGrid'`). The magnitude uses a logarithmic frequency axis; `plotLayout: 'list'` returns `[magnitude, phase]` as two separate charts instead of one canvas, and `'magnitude'` / `'phase'` draw one panel alone.
- `sys` accepts an LTI, delay, descriptor or frequency-response model. The curves cover the positive frequencies of the automatic frequency grid unless `w` sets the frequencies.
- The options `feedbackType` (`'negative'` by default; `'positive'` and `'none'` are supported), `stabilityMargins` with `stabilityMarginsStyle`, `phaseRange` (an interval `[lo, hi)` of 360 degrees for wrapped phases) and `output` / `input` (MIMO channels) come from `FrequencyPlotOptions`; the other options belong to [`PlotOptions`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/render/types.ts).
- The call throws a `RangeError` when fewer than two positive frequencies are available.

## Examples

### Basic Examples

```ts
bodePlot(tf([1], [1, 1, 0])).includes('viewBox="0 0 520 480"'); // => true
```

### Layouts

```ts
bodePlot(tf([1], [1, 1, 0]), { plotLayout: 'magnitude' }).includes('Magnitude (dB)'); // => true
```

## See Also

[`nyquistPlot`](nyquistPlot.md) and [`nicholsPlot`](nicholsPlot.md) plot the same frequency response in the complex plane, [`poleZeroPlot`](poleZeroPlot.md) places the poles and zeros, and [`tf`](../../../functions/control/t-z/tf.md) builds the transfer-function models this plot takes.
