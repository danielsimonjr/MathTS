# nichols

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency-analysis/response-curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency-analysis/response-curves.ts)

**Surfaces:** functions export

**Usage**

```ts
nichols(sys: FrequencyCurveInput, w?: ControlVectorInput, options: CurveOptions = {}): NicholsResult
```

**See Also:** [`nyquist`](nyquist.md) · [`sigma`](../s-1/sigma.md) · [`systemBandwidth`](../s-1/systemBandwidth.md)
<!-- END GENERATED -->

Nichols frequency response of one channel.

## Details

- Returns `{ mag, phase, w }`, with the magnitude in decibels and the unwrapped phase in degrees.
- `w` is in rad/s and defaults to an automatic grid.
- `options` selects the output and input channel and the number of points.
- A first-order lag reports `-45` degrees at its corner frequency.

## Examples

### Basic Examples

```ts
nichols(tf([1], [1, 1]), [1]).phase; // => [-45]
```

## See Also

[`nyquist`](nyquist.md), [`nicholsGridLines`](nicholsGridLines.md), [`bode`](../a-c/bode.md).
