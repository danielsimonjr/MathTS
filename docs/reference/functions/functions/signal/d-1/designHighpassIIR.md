# designHighpassIIR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filter-responses/response-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filter-responses/response-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
designHighpassIIR(opts: IirResponseOptions): DigitalFilter
```

**See Also:** [`designBandpassFIR`](designBandpassFIR.md) · [`designBandpassIIR`](designBandpassIIR.md) · [`designBandstopFIR`](designBandstopFIR.md) · [`designBandstopIIR`](designBandstopIIR.md) · [`designHighpassFIR`](designHighpassFIR.md) · [`designLowpassFIR`](designLowpassFIR.md) · [`designLowpassIIR`](designLowpassIIR.md) · [`designNotchPeakIIR`](../d-2/designNotchPeakIIR.md)
<!-- END GENERATED -->

Highpass IIR filter by the MATLAB one-call design.

## Details

- `designHighpassIIR(opts)` designs the IIR highpass of the `halfPowerFrequency` edge (Butterworth), returned as a `DigitalFilter`.

## Examples

### Basic Examples

```ts
designHighpassIIR({ filterOrder: 6, halfPowerFrequency: 0.4 }).filterOrder; // => 6
```

## See Also

[`designLowpassIIR`](designLowpassIIR.md) keeps the low band instead.
