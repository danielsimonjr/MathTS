# gainPhaseMargins

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency-analysis/stability-margins.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency-analysis/stability-margins.ts)

**Surfaces:** functions export

**Usage**

```ts
gainPhaseMargins(sys: LtiModelInput | DelayStateSpaceModel, options: MarginOptions = {}): GainPhaseMarginsResult
```

**See Also:** [`feedbackSector`](feedbackSector.md) · [`gainMargins`](gainMargins.md) · [`nicholsGridLines`](../n-o/nicholsGridLines.md) · [`nyquistGridLines`](../n-o/nyquistGridLines.md) · [`phaseMargins`](../p-r/phaseMargins.md) · [`stabilityMargins`](../s-1/stabilityMargins.md)
<!-- END GENERATED -->

Gain margins and phase margins together.

## Details

- Returns `{ gain, phase }`, with the same entries as [`gainMargins`](gainMargins.md) and [`phaseMargins`](../p-r/phaseMargins.md).
- Input, output and internal delays are exact.
- `options.feedbackType` selects the feedback sign.
- The gain margin of `4 / (s + 1)^3` is `2`, half of the margin of the unscaled loop.

## Examples

### Basic Examples

```ts
Math.round(gainPhaseMargins(tf([4], [1, 3, 3, 1])).gain[0].margin * 1e6) / 1e6; // => 2
```

## See Also

[`gainMargins`](gainMargins.md), [`phaseMargins`](../p-r/phaseMargins.md), [`allmargin`](../a-c/allmargin.md).
