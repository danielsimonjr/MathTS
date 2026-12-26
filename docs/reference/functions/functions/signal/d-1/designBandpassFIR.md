# designBandpassFIR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filter-responses/response-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filter-responses/response-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
designBandpassFIR(opts: FirResponseOptions): number[]
```

**See Also:** [`designBandpassIIR`](designBandpassIIR.md) · [`designBandstopFIR`](designBandstopFIR.md) · [`designBandstopIIR`](designBandstopIIR.md) · [`designHighpassFIR`](designHighpassFIR.md) · [`designHighpassIIR`](designHighpassIIR.md) · [`designLowpassFIR`](designLowpassFIR.md) · [`designLowpassIIR`](designLowpassIIR.md) · [`designNotchPeakIIR`](../d-2/designNotchPeakIIR.md)
<!-- END GENERATED -->

Bandpass FIR filter by the MATLAB one-call design.

## Details

- `designBandpassFIR(opts)` designs the FIR bandpass of the two `cutoffFrequency` edges, with the window-method options of `designLowpassFIR`.

## Examples

### Basic Examples

The center of the band is at 0.3 times Nyquist. Evaluate the response around the middle tap to check that this frequency has unit gain.

```ts
const taps = designBandpassFIR({ cutoffFrequency: [0.2, 0.4] });
const middle = (taps.length - 1) / 2;
const gain = taps.reduce((sum, t, i) => sum + t * Math.cos(0.3 * Math.PI * (i - middle)), 0);
gain; // => 1
```

## See Also

[`designBandstopFIR`](designBandstopFIR.md) removes the band instead.
