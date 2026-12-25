# nicholsGridLines

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency-analysis/stability-margins.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency-analysis/stability-margins.ts)

**Surfaces:** functions export

**Usage**

```ts
nicholsGridLines(options: GridLineOptions = {}): ChartGridLine[]
```

**See Also:** [`feedbackSector`](../e-h/feedbackSector.md) · [`gainMargins`](../e-h/gainMargins.md) · [`gainPhaseMargins`](../e-h/gainPhaseMargins.md) · [`nyquistGridLines`](nyquistGridLines.md) · [`phaseMargins`](../p-r/phaseMargins.md) · [`stabilityMargins`](../s-1/stabilityMargins.md)
<!-- END GENERATED -->

Constant closed-loop magnitude and phase lines of the Nichols chart.

## Details

- Every point on a line satisfies `T = L/(1 + L)` for the given `|T|` or `arg T`.
- The open-loop phase is wrapped into `[-360, 0]` degrees.
- `options` sets the levels in decibels and degrees and the points per line, and the defaults hold the usual chart levels.
- Returns grid lines whose `x` is the open-loop phase in degrees and `y` the open-loop magnitude in decibels.

## Examples

### Basic Examples

```ts
nicholsGridLines({ magnitudes: [6], phases: [] })[0].level; // => 6
```

## See Also

[`nichols`](nichols.md), [`nyquistGridLines`](nyquistGridLines.md), [`bode`](../a-c/bode.md).
