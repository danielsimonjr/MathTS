# phaseMargins

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency-analysis/stability-margins.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency-analysis/stability-margins.ts)

**Surfaces:** functions export

**Usage**

```ts
phaseMargins(sys: LtiModelInput | DelayStateSpaceModel, options: MarginOptions = {}): StabilityMargin[]
```

**See Also:** [`feedbackSector`](../e-h/feedbackSector.md) · [`gainMargins`](../e-h/gainMargins.md) · [`gainPhaseMargins`](../e-h/gainPhaseMargins.md) · [`nicholsGridLines`](../n-o/nicholsGridLines.md) · [`nyquistGridLines`](../n-o/nyquistGridLines.md) · [`stabilityMargins`](../s-1/stabilityMargins.md)
<!-- END GENERATED -->

Phase margins and their frequencies.

## Details

- Returns one `{ frequency, margin }` per gain crossover, where `margin` is in radians.
- Input, output and internal delays are exact.
- `options.feedbackType` selects the feedback sign.
- An integrator `1/s` has one gain crossover at `1` rad/s with a margin of `pi / 2`.

## Examples

### Basic Examples

```ts
Math.round(phaseMargins(tf([1], [1, 0]))[0].margin * 1e6) / 1e6; // => 1.570796
```

## See Also

[`gainMargins`](../e-h/gainMargins.md), [`allmargin`](../a-c/allmargin.md), [`margin`](../l-m/margin.md).
