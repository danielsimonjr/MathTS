# stabilityMargins

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency-analysis/stability-margins.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency-analysis/stability-margins.ts)

**Surfaces:** functions export

**Usage**

```ts
stabilityMargins(sys: LtiModelInput | DelayStateSpaceModel, options: MarginOptions = {}): StabilityMarginMarker[]
```

**See Also:** [`feedbackSector`](../e-h/feedbackSector.md) · [`gainMargins`](../e-h/gainMargins.md) · [`gainPhaseMargins`](../e-h/gainPhaseMargins.md) · [`nicholsGridLines`](../n-o/nicholsGridLines.md) · [`nyquistGridLines`](../n-o/nyquistGridLines.md) · [`phaseMargins`](../p-r/phaseMargins.md)
<!-- END GENERATED -->

Stability margins as markers in the Nyquist plane.

## Details

- Returns one marker per margin, with the response at the crossover and the critical point.
- Each marker names its `kind`, so a gain marker and a phase marker are distinguishable.
- Input, output and internal delays are exact, and `options.feedbackType` selects the feedback sign.
- This is the data behind the `StabilityMargins` plot option; [`margin`](../l-m/margin.md) reports the numeric margins.

## Examples

### Basic Examples

```ts
stabilityMargins(tf([4], [1, 3, 3, 1])).find((m) => m.kind === 'gain').response.re; // => -0.5
```

## See Also

[`margin`](../l-m/margin.md), [`allmargin`](../a-c/allmargin.md), [`nyquistGridLines`](../n-o/nyquistGridLines.md).
