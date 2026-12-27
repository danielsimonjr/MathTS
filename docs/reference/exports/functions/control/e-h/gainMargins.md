# gainMargins

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency-analysis/stability-margins.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency-analysis/stability-margins.ts)

**Surfaces:** functions export

**Usage**

```ts
gainMargins(sys: LtiModelInput | DelayStateSpaceModel, options: MarginOptions = {}): StabilityMargin[]
```

**See Also:** [`feedbackSector`](feedbackSector.md) · [`gainPhaseMargins`](gainPhaseMargins.md) · [`nicholsGridLines`](../n-o/nicholsGridLines.md) · [`nyquistGridLines`](../n-o/nyquistGridLines.md) · [`phaseMargins`](../p-r/phaseMargins.md) · [`stabilityMargins`](../s-1/stabilityMargins.md)
<!-- END GENERATED -->

Gain margins and their frequencies.

## Details

- Returns one `{ frequency, margin }` per phase crossover, where `margin` is a gain ratio.
- Input, output and internal delays are exact.
- `options.feedbackType` selects the feedback sign.
- For `1 / (s + 1)^3` there is one margin of `8` at `sqrt(3)` rad/s.

## Examples

### Basic Examples

```ts
const r = gainMargins(tf([1], [1, 3, 3, 1]));
r.length; // => 1
Math.round(r[0].margin * 1e6) / 1e6; // => 8
```

## See Also

[`phaseMargins`](../p-r/phaseMargins.md), [`gainPhaseMargins`](gainPhaseMargins.md), [`margin`](../l-m/margin.md).
