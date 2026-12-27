# nyquistGridLines

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency-analysis/stability-margins.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency-analysis/stability-margins.ts)

**Surfaces:** functions export

**Usage**

```ts
nyquistGridLines(options: GridLineOptions = {}): ChartGridLine[]
```

**See Also:** [`feedbackSector`](../e-h/feedbackSector.md) · [`gainMargins`](../e-h/gainMargins.md) · [`gainPhaseMargins`](../e-h/gainPhaseMargins.md) · [`nicholsGridLines`](nicholsGridLines.md) · [`phaseMargins`](../p-r/phaseMargins.md) · [`stabilityMargins`](../s-1/stabilityMargins.md)
<!-- END GENERATED -->

Constant-magnitude and constant-phase lines of the closed loop in the Nyquist plane.

## Details

- The M circle of magnitude `M` has centre `-M^2/(M^2 - 1)` and radius `M/|M^2 - 1|`; at `0` dB it is the vertical line `Re L = -0.5`.
- The phase line of `phi` is the circle through `0` and `-1` with centre `(-0.5, 1/(2 tan phi))`.
- `options` sets the levels and the points per line, and the defaults hold the usual chart levels.
- Returns grid lines with `x = Re L` and `y = Im L`.

## Examples

### Basic Examples

```ts
nyquistGridLines({ magnitudes: [0], phases: [] })[0].x[0]; // => -0.5
```

## See Also

[`nyquist`](nyquist.md), [`nicholsGridLines`](nicholsGridLines.md), [`stabilityMargins`](../s-1/stabilityMargins.md).
