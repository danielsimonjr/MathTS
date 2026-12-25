# designBandpassIIR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filter-responses/response-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filter-responses/response-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
designBandpassIIR(opts: IirResponseOptions): DigitalFilter
```

**See Also:** [`designBandpassFIR`](designBandpassFIR.md) · [`designBandstopFIR`](designBandstopFIR.md) · [`designBandstopIIR`](designBandstopIIR.md) · [`designHighpassFIR`](designHighpassFIR.md) · [`designHighpassIIR`](designHighpassIIR.md) · [`designLowpassFIR`](designLowpassFIR.md) · [`designLowpassIIR`](designLowpassIIR.md) · [`designNotchPeakIIR`](../d-2/designNotchPeakIIR.md)
<!-- END GENERATED -->

Bandpass IIR filter by the MATLAB one-call design.

## Details

- `designBandpassIIR(opts)` designs the IIR bandpass of the two band edges (for the Butterworth method under `halfPowerFrequency`), returned as a `DigitalFilter`; the band designs need an even `filterOrder`.

## Examples

### Basic Examples

```ts
designBandpassIIR({ filterOrder: 4, halfPowerFrequency: [0.2, 0.4] }).filterOrder; // => 4
```

## See Also

[`designBandstopIIR`](designBandstopIIR.md) removes the band instead.
