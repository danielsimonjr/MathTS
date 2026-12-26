# designBandstopFIR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filter-responses/response-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filter-responses/response-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
designBandstopFIR(opts: FirResponseOptions): number[]
```

**See Also:** [`designBandpassFIR`](designBandpassFIR.md) · [`designBandpassIIR`](designBandpassIIR.md) · [`designBandstopIIR`](designBandstopIIR.md) · [`designHighpassFIR`](designHighpassFIR.md) · [`designHighpassIIR`](designHighpassIIR.md) · [`designLowpassFIR`](designLowpassFIR.md) · [`designLowpassIIR`](designLowpassIIR.md) · [`designNotchPeakIIR`](../d-2/designNotchPeakIIR.md)
<!-- END GENERATED -->

Bandstop FIR filter by the MATLAB one-call design.

## Details

- `designBandstopFIR(opts)` designs the FIR bandstop of the two `cutoffFrequency` edges; `filterOrder` must be even.

## Examples

### Basic Examples

The center of the band is at 0.3 times Nyquist. Evaluate the response around the middle tap to check that this frequency has gain below 0.01.

```ts
const taps = designBandstopFIR({ cutoffFrequency: [0.2, 0.4] });
const middle = (taps.length - 1) / 2;
const gain = taps.reduce((sum, t, i) => sum + t * Math.cos(0.3 * Math.PI * (i - middle)), 0);
Math.abs(gain) < 0.01; // => true
```

## See Also

[`designBandpassFIR`](designBandpassFIR.md) keeps the band instead.
